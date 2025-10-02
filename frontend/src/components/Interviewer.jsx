import React, { useState } from 'react'
import { saveAs } from 'file-saver'
import { fallbackScorer } from '../utils/fallbackScorer'  // import your fallback scorer util

export default function Interviewer({ state, setState }) {
  const [selected, setSelected] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')

  function select(c) {
    setSelected(c)
  }

  function clearAllData() {
    if (window.confirm('Are you sure you want to clear all candidates and sessions?')) {
      setState(prev => ({ ...prev, candidates: {}, sessions: {} }))
      setSelected(null)
    }
  }

  function exportCandidate(c) {
    const data = JSON.stringify(c, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    saveAs(blob, `${c.id}.json`)
  }

  const candidates = Object.values(state.candidates || {})
    .filter(c => {
      if (!searchTerm) return true
      return (
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.email.toLowerCase().includes(searchTerm.toLowerCase())
      )
    })
    .map(c => {
      const session = Object.values(state.sessions || {}).find(s => s.candidateId === c.id)
      let finalScore = 0
      let summary = ''

      if (session) {
        let total = 0, count = 0
        session.questions?.forEach(q => {
          let evalText = session.evaluations?.[q.id]
          const ans = session.chat?.find(m => m.meta?.qid === q.id && m.from === 'user')?.text || '-'

          let score
          if (!evalText || !evalText.match(/\d+\/10/)) {
            score = fallbackScorer(q.q, ans)
            evalText = `${score}/10`
          } else {
            const match = evalText.match(/(\d+)/)
            score = match ? parseInt(match[1], 10) : 0
          }

          total += score
          count++
          summary += `Q${q.id}: ${q.q}\nAnswer: ${ans}\nScore: ${score}/10\n\n`
        })
        finalScore = total
      }

      return { ...c, finalScore, summary }
    })
    .sort((a, b) => (b.finalScore || 0) - (a.finalScore || 0))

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
      {/* Left Panel */}
      <div style={{
        background: '#fff',
        borderRadius: 16,
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        padding: 24,
        display: 'flex',
        flexDirection: 'column'
      }}>
        <h2 style={{ color: '#6a11cb', marginBottom: 24, textAlign: 'center' }}>
          Interviewer — Dashboard
        </h2>

        <div style={{ marginBottom: 20, display: 'flex', gap: 12, alignItems: 'center' }}>
          <input
            type="search"
            placeholder="Search by name or email"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{
              flex: 1,
              padding: 12,
              fontSize: 16,
              borderRadius: 14,
              border: '1.5px solid #6a11cb',
              outlineColor: '#6a11cb',
              boxShadow: '0 0 8px rgba(106,17,203,0.15)'
            }}
          />
          <button
            onClick={clearAllData}
            style={{
              padding: '10px 20px',
              fontWeight: 'bold',
              fontSize: 16,
              color: '#fff',
              background: '#e53935',
              border: 'none',
              borderRadius: 14,
              cursor: 'pointer',
              boxShadow: '0 4px 20px rgba(229,57,53,0.6)',
              transition: 'background 0.3s'
            }}
            onMouseDown={e => e.currentTarget.style.background = '#b32b27'}
            onMouseUp={e => e.currentTarget.style.background = '#e53935'}
            onMouseLeave={e => e.currentTarget.style.background = '#e53935'}
          >
            Clear All
          </button>
        </div>

        <div style={{
          overflowY: 'auto',
          borderRadius: 14,
          boxShadow: 'inset 0 0 10px rgba(0,0,0,0.05)',
          flexGrow: 1
        }}>
          {candidates.length === 0 ? (
            <p style={{ padding: 16, color: '#888', textAlign: 'center' }}>
              No candidates found.
            </p>
          ) : (
            candidates.map(c => (
              <div
                key={c.id}
                onClick={() => select(c)}
                style={{
                  cursor: 'pointer',
                  padding: 12,
                  borderBottom: '1px solid #eee',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: selected?.id === c.id ? 'rgba(106,17,203,0.1)' : 'transparent',
                  transition: 'background 0.3s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(106,17,203,0.05)'}
                onMouseLeave={e => e.currentTarget.style.background = selected?.id === c.id ? 'rgba(106,17,203,0.1)' : 'transparent'}
              >
                <div>
                  <strong style={{ fontSize: 17, color: '#4a148c' }}>{c.name}</strong>
                  <div style={{ color: '#666', fontSize: 14, marginTop: 4 }}>
                    {c.email} • {c.phone}
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 14, color: '#3c1361' }}>
                  <div>Score: <strong>{c.finalScore || '-'}</strong></div>
                  <div style={{ fontStyle: 'italic', marginTop: 2 }}>
                    {c.summary ? 'Has summary' : 'No summary'}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Panel */}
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
        <h3 style={{ marginBottom: 20, textAlign: 'center', fontWeight: '700' }}>Candidate Details</h3>
        {selected ? (
          <>
            <div style={{ fontSize: 20, fontWeight: '800', textAlign: 'center', marginBottom: 4 }}>
              {selected.name}
            </div>
            <div style={{ textAlign: 'center', fontSize: 14, opacity: 0.9, marginBottom: 16 }}>
              {selected.email} • {selected.phone}
            </div>

            <div style={{ marginBottom: 10, fontSize: 16 }}>
              Final Score: <strong>{selected.finalScore || 'N/A'}</strong>
            </div>

            <div style={{ marginBottom: 8, fontWeight: '700' }}>Summary:</div>
            <div style={{
              whiteSpace: 'pre-wrap',
              maxHeight: 400,
              overflowY: 'auto',
              backgroundColor: 'rgba(255,255,255,0.15)',
              borderRadius: 12,
              padding: 16,
              fontSize: 14,
              lineHeight: 1.4,
              boxShadow: 'inset 0 0 8px rgba(255,255,255,0.3)'
            }}>
              {selected.summary || 'No summary available'}
            </div>

            <div style={{ marginTop: 20, textAlign: 'center' }}>
              <button onClick={() => exportCandidate(selected)} style={{
                backgroundColor: '#fff',
                color: '#6a11cb',
                padding: '12px 24px',
                borderRadius: 20,
                border: 'none',
                fontWeight: 'bold',
                fontSize: 16,
                cursor: 'pointer',
                boxShadow: '0 8px 15px rgba(106,17,203,0.4)',
                transition: 'background-color 0.3s, color 0.3s'
              }}
                onMouseEnter={e => {
                  e.currentTarget.style.backgroundColor = '#6a11cb'
                  e.currentTarget.style.color = '#fff'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.backgroundColor = '#fff'
                  e.currentTarget.style.color = '#6a11cb'
                }}>
                Export Candidate Data
              </button>
            </div>
          </>
        ) : (
          <div style={{ fontSize: 14, opacity: 0.7, textAlign: 'center' }}>
            Select a candidate to view details
          </div>
        )}
      </div>
    </div>
  )
}