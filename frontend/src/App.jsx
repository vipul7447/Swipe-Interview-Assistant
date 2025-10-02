
import React, {useEffect, useState} from 'react'
import Interviewee from './components/Interviewee'
import Interviewer from './components/Interviewer'
import { loadState, saveState, clearState } from './utils/persistence'

export default function App(){
  const [tab, setTab] = useState('interviewee')
  const [state, setState] = useState(() => loadState() || { candidates: {}, sessions: {} })

  useEffect(()=>{ saveState(state) }, [state])

  const updateState = (updater) => setState(prev => { const n = typeof updater === 'function' ? updater(prev) : updater; saveState(n); return n })

  return (
    <div className="app">
      <div className="header">
        <h2>Swipe — AI Interview Assistant (MVP)</h2>
        <div className="tabs">
          <div className={`tab ${tab==='interviewee'?'active':''}`} onClick={()=>setTab('interviewee')}>Interviewee</div>
          <div className={`tab ${tab==='interviewer'?'active':''}`} onClick={()=>setTab('interviewer')}>Interviewer</div>
        </div>
      </div>
      {tab==='interviewee' ? <Interviewee state={state} setState={updateState}/> : <Interviewer state={state} setState={updateState}/>}
    </div>
  )
}
