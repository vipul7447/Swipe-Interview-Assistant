import React, { useState, useEffect, useRef } from 'react'
import { extractTextFromPdf, parseFields } from '../utils/resumeUpload'
import { evaluateAnswer } from '../services/ai'
import { uuidv4 } from '../utils/uuid'
import { fallbackScorer } from '../utils/fallbackScorer'  // <-- import added

const STATIC_QUESTIONS = {
  Easy: [
    { q: "What is a variable in programming?" },
    { q: "Explain the difference between let and const in JavaScript." },
    { q: "What is an array?" },
    { q: "Explain the difference between == and === in JavaScript." },
    { q: "What is a function?" },
    { q: "What is the purpose of HTML?" },
    { q: "What is CSS used for?" },
    { q: "What is the difference between var and let?" },
    { q: "Explain the difference between block and inline elements in HTML." },
    { q: "What is a comment in code?" }
  ],
  Medium: [
    { q: "Explain closures in JavaScript." },
    { q: "What is the difference between REST and GraphQL?" },
    { q: "What is the virtual DOM in React?" },
    { q: "Explain event bubbling in JavaScript." },
    { q: "What is a promise in JavaScript?" },
    { q: "Explain the lifecycle methods of a React component." },
    { q: "Difference between SQL and NoSQL databases." },
    { q: "Explain async/await in JavaScript." },
    { q: "What is CORS and why is it needed?" },
    { q: "Difference between sessionStorage and localStorage." }
  ],
  Hard: [
    { q: "Explain the reconciliation process in React." },
    { q: "How would you optimize performance in a large React app?" },
    { q: "Explain memory leaks in JavaScript and how to prevent them." },
    { q: "What are web workers and how do you use them?" },
    { q: "Explain JWT authentication and token refresh." },
    { q: "What is a race condition? How can you prevent it?" },
    { q: "Explain server-side rendering vs client-side rendering." },
    { q: "How do you handle errors in async JavaScript code?" },
    { q: "Explain event loop and call stack in JS." },
    { q: "Difference between SQL transactions and isolation levels." }
  ]
}

function timerForLevel(level) {
  if (level === 'Easy') return 20
  if (level === 'Medium') return 60
  return 120
}

export default function Interviewee({ state, setState }) {
  const [file, setFile] = useState(null)
  const [fields, setFields] = useState({ name: '', email: '', phone: '' })
  const [error, setError] = useState('')
  const [sessionId, setSessionId] = useState(null)
  const [chat, setChat] = useState([])
  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [timeLeft, setTimeLeft] = useState(0)
  const timerRef = useRef(null)
  const [candidateId, setCandidateId] = useState(null)
  const [userInput, setUserInput] = useState("")
  const [evaluations, setEvaluations] = useState({})

  useEffect(() => () => clearInterval(timerRef.current), [])

  useEffect(() => {
    clearInterval(timerRef.current)
    if (questions.length > 0 && currentIndex < questions.length && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            clearInterval(timerRef.current)
            submitAnswer(true)
            return 0
          }
          return t - 1
        })
      }, 1000)
    }
    return () => clearInterval(timerRef.current)
  }, [currentIndex, timeLeft, questions])

  async function handlePdfUpload(e) {
    setError('')
    const f = e.target.files[0]
    if (!f) return
    if (f.type === 'application/pdf') {
      try {
        const text = await extractTextFromPdf(f)
        const parsed = parseFields(text)
        setFields(parsed)
      } catch {
        setError('Failed to parse PDF.')
      }
    } else {
      setError('Only PDF supported for now.')
    }
    setFile(f)
  }

  async function startInterview() {
    if (!fields.name || !fields.email || !fields.phone) {
      setError('Please fill Name, Email, Phone before starting.')
      return
    }
    const cid = 'cand_' + (Object.keys(state.candidates || {}).length + 1)
    setCandidateId(cid)
    setState(prev => ({ ...prev, candidates: { ...prev.candidates, [cid]: { id: cid, ...fields } } }))
    const pickRandom = (arr, n) => [...arr].sort(() => 0.5 - Math.random()).slice(0, n)
    const selectedQs = [
      ...pickRandom(STATIC_QUESTIONS.Easy, 2),
      ...pickRandom(STATIC_QUESTIONS.Medium, 2),
      ...pickRandom(STATIC_QUESTIONS.Hard, 2)
    ].map((q, i) => ({ ...q, level: ['Easy','Easy','Medium','Medium','Hard','Hard'][i], id: i + 1 }))
    setQuestions(selectedQs)
    setTimeLeft(timerForLevel(selectedQs[0].level))
    const sid = uuidv4()
    setSessionId(sid)
    setChat([{ from: 'ai', text: 'Welcome! Answer the following questions.' }, { from: 'ai', text: selectedQs[0].q, qid: selectedQs[0].id }])
    setCurrentIndex(0)
    setUserInput("")
    setEvaluations({})
  }

  async function submitAnswer(auto = false) {
    clearInterval(timerRef.current)
    const q = questions[currentIndex]
    if (!q) return
    const answer = userInput.trim()
    setChat(prev => [...prev, { from: 'user', text: answer, meta: { qid: q.id } }])
    setUserInput("")

    try {
      const evalText = await evaluateAnswer(q.q, answer)
      saveEvaluation(q.id, evalText)
    } catch {
      const score = fallbackScorer(q.q, answer)
      saveEvaluation(q.id, `${score}/10`)
    }
    moveNext()
  }

  function saveEvaluation(qid, evalText) {
    setEvaluations(prev => ({ ...prev, [qid]: evalText }))
    setState(prev => {
      const s = prev.sessions?.[sessionId] || {}
      return { ...prev, sessions: { ...prev.sessions, [sessionId]: { ...s, candidateId, questions, chat, evaluations: { ...s.evaluations, [qid]: evalText } } } }
    })
  }

  function moveNext() {
    const next = currentIndex + 1
    if (next >= questions.length) {
      setChat(prev => [...prev, { from: 'ai', text: 'Interview finished. Thank you!' }])
      setState(prev => ({ ...prev, sessions: { ...prev.sessions, [sessionId]: { ...prev.sessions[sessionId], finished: true } } }))
      return
    }
    setCurrentIndex(next)
    setChat(prev => [...prev, { from: 'ai', text: questions[next].q, qid: questions[next].id }])
    setTimeLeft(timerForLevel(questions[next].level))
  }

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr 380px',
      gap: 24,
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      padding: 20,
      background: '#eef2f7',
      minHeight: '100vh'
    }}>
      <div style={{
        background: '#fff',
        borderRadius: 16,
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        padding: 24,
        display: 'flex',
        flexDirection: 'column'
      }}>
        <h2 style={{ color: '#6a11cb', marginBottom: 24, textAlign: 'center' }}>
          Interviewee — Chat
        </h2>

        <label style={{ fontWeight: '600', marginBottom: 8 }}>Upload Resume (PDF):</label>
        <input type="file" accept=".pdf" onChange={handlePdfUpload} style={{
          padding: 6,
          border: '2px dashed #6a11cb',
          borderRadius: 12,
          cursor: 'pointer',
          marginBottom: 16
        }} />
        {error && (
          <div style={{ color: 'red', marginBottom: 16, fontWeight: '600' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          {['name', 'email', 'phone'].map(field => (
            <input key={field}
              placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
              value={fields[field]}
              onChange={e => setFields(f => ({ ...f, [field]: e.target.value }))}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 10,
                border: '1px solid #ccc',
                fontSize: 15,
                outlineColor: '#6a11cb'
              }} />
          ))}
        </div>

        <button onClick={startInterview} style={{
          padding: '14px 0',
          fontSize: 17,
          fontWeight: 'bold',
          color: '#fff',
          borderRadius: 14,
          border: 'none',
          background: 'linear-gradient(135deg, #6a11cb, #8e2de2)',
          cursor: 'pointer',
          boxShadow: '0 3px 12px rgba(106,17,203,0.5)',
          marginBottom: 24,
          userSelect: 'none',
          transition: 'background 0.3s',
        }}>
          🚀 Start Interview
        </button>

        <div style={{
          flex: '1',
          overflowY: 'auto',
          padding: 12,
          borderRadius: 12,
          background: '#f0eefd',
          boxShadow: 'inset 0 0 8px rgba(106,17,203,0.15)'
        }}>
          {chat.map((m, i) => (
            <div key={i} style={{
              alignSelf: m.from === 'ai' ? 'flex-start' : 'flex-end',
              maxWidth: '75%',
              margin: '6px 0',
              background: m.from === 'ai' ? '#fafafa' : '#c9baff',
              boxShadow: m.from === 'ai' ? '0 1px 3px rgba(0,0,0,0.12)' : '0 3px 10px rgba(106, 17, 203, 0.3)',
              borderRadius: 18,
              padding: 14,
              fontSize: 15,
              lineHeight: 1.4,
              userSelect: 'text',
              wordBreak: 'break-word'
            }}>
              <div style={{ fontWeight: '700', color: '#6a11cb', marginBottom: 6 }}>
                {m.from.toUpperCase()}
              </div>
              <div>{m.text}</div>
            </div>
          ))}
        </div>

        {questions.length > 0 && currentIndex < questions.length && (
          <div style={{ marginTop: 12, display: 'flex', gap: 12 }}>
            <input
              value={userInput}
              onChange={e => setUserInput(e.target.value)}
              placeholder="Type your answer..."
              style={{
                flex: 1,
                padding: 14,
                fontSize: 16,
                borderRadius: 14,
                border: '1.5px solid #6a11cb',
                outlineColor: '#6a11cb',
                boxShadow: '0 0 8px rgba(106,17,203,0.15)'
              }}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitAnswer(false) } }}
            />
            <button
              onClick={() => submitAnswer(false)}
              style={{
                padding: '14px 24px',
                borderRadius: 14,
                background: '#6a11cb',
                color: '#fff',
                fontWeight: '700',
                fontSize: 16,
                cursor: 'pointer'
              }}>
              Send
            </button>
          </div>
        )}
      </div>

      <div style={{
          background: 'linear-gradient(180deg, #6a11cb 0%, #8e2de2 100%)',
          borderRadius: 16,
          padding: 24,
          color: '#fff',
          fontWeight: '600',
          fontSize: 16,
          userSelect: 'none',
          display: 'flex',
          flexDirection: 'column'
        }}>
        <h3 style={{ marginBottom: 20, textAlign: 'center', fontWeight: '700' }}>Session Info</h3>
        <div style={{ fontSize: 18, marginBottom: 16, textAlign: 'center' }}>
          Question {currentIndex + 1} / {questions.length || 6}
        </div>
        <div style={{
          height: 10,
          borderRadius: 10,
          background: 'rgba(255,255,255,0.3)',
          overflow: 'hidden',
          marginBottom: 10,
          boxShadow: 'inset 0 0 3px rgba(0,0,0,0.1)'
        }}>
          {questions.length > 0 && questions[currentIndex] && (
            <div style={{
              height: '100%',
              width: `${100 * ((timerForLevel(questions[currentIndex].level) - timeLeft) / timerForLevel(questions[currentIndex].level))}%`,
              background: '#fff',
              borderRadius: 10,
              transition: 'width 1s linear'
            }} />
          )}
        </div>
        <div style={{ textAlign: 'center', fontSize: 16 }}>
          Time Left: <strong>{timeLeft}s</strong>
        </div>
      </div>
    </div>
  )
}