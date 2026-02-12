# AI Grammar + Spelling Assistant (English + Telugu)

Modern dark-theme web app for grammar/spelling correction with explainable suggestions.

## Stack
- **Frontend:** React + TailwindCSS (Vite)
- **Backend:** Node.js + Express
- **AI:** OpenAI Chat Completions API
- **Language Detection:** `franc-min` + Telugu Unicode detection

## Features
- Auto detect English/Telugu, with manual override
- Large text box, dark UI, responsive layout
- Character counter and support for long text (5,000+)
- Correction modes:
  - ✏️ Correct only
  - 🎓 Correct + Explain mistakes
  - 💼 Professional rewrite
  - 🪶 Simplify sentence
- Mistake highlighting in original text
  - 🔴 spelling
  - 🟡 grammar
  - 🔵 style
- Click highlight or suggestion to apply replacement
- Corrected text panel with copy/download actions
- Side-by-side or inline result view
- Telugu Unicode support with basic sandhi/vibhakti-aware prompt guidance
- English US/UK spelling variant toggle

## Setup
### 1) Install dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2) Configure backend env
Create `server/.env`:
```bash
OPENAI_API_KEY=your_api_key
OPENAI_MODEL=gpt-4o-mini
PORT=8787
```

### 3) Run
In terminal 1:
```bash
cd server
npm run dev
```

In terminal 2:
```bash
cd client
npm run dev
```

Open `http://localhost:5173`.

## API contract
`POST /api/check`
```json
{
  "text": "input text",
  "language": "auto | english | telugu",
  "mode": "correct_only | correct_explain | professional_rewrite | simplify",
  "englishVariant": "us | uk"
}
```

Response:
```json
{
  "original_text": "...",
  "corrected_text": "...",
  "mistakes": [
    {
      "type": "spelling",
      "original": "teh",
      "correction": "the",
      "explanation": "Spelling mistake",
      "start": 10,
      "end": 13
    }
  ],
  "detected_language": "english"
}
```
