
# Swipe — AI Interview Assistant (MVP)

This repository is a **minimal** React + Vite scaffold implementing the core features described in the Swipe Internship assignment:
- Interviewee (chat) and Interviewer (dashboard) tabs (synced in local state)
- Resume PDF upload with naive text extraction (pdfjs) + regex extraction for Name/Email/Phone
- Timed interview flow: 6 questions (2 Easy, 2 Medium, 2 Hard) with timers and auto-submission
- Local persistence (localStorage) and "Welcome Back" modal for unfinished sessions
- Mock AI service for question generation and auto-scoring (replace with real API for production)

## What is included
- `src/` — React source
  - `components/Interviewee.jsx` — candidate-facing chat and flow
  - `components/Interviewer.jsx` — dashboard to view candidates & summaries
  - `services/ai.js` — mock AI generator + scorer
  - `utils/resumeParser.js` — PDF text extraction using pdfjs-dist
  - `utils/persistence.js` — localStorage persistence helper
- `index.html`, `vite.config.js`, `package.json`

## To run locally
1. Ensure Node 18+ installed.
2. Install dependencies:
```bash
cd swipe-interview-assistant
npm install
```
3. Start dev server:
```bash
npm run dev
```
4. Open the printed dev URL (usually http://localhost:5173)

## Notes & Next steps
- This project uses a **mock AI** for generating questions and scoring. To integrate a real AI (e.g. OpenAI):
  - Implement an API wrapper in `src/services/ai.js` that calls the OpenAI API for `generateQuestions` and `scoreAnswer`.
  - Move heavy or sensitive parsing to a backend if desired.
- DOCX parsing in-browser is **not implemented**; recommend server-side parsing or use libraries like `mammoth`.
- The resume parser is intentionally simple — for production use an accurate parser.
- Persistence uses `localStorage`. For more robust persistence consider `IndexedDB` or a backend.

Good luck! If you want, I can:
- Replace the mock AI with an OpenAI integration (you'll need to provide an API key),
- Expand the interviewer dashboard (search, sort),
- Add export of full chat history.

