# 🛡️ CyberGuard – Cybersecurity Awareness Chatbot

Single-page chatbot that answers cybersecurity awareness questions using the **OpenRouter free-tier API**.

## Features
- API key–based authentication with OpenRouter (key stays on the server, never exposed to the browser)
- **Fallback model logic** – tries models in order until one responds
- Cybersecurity-focused system prompt (defensive guidance only)
- Responsive chat UI: typing indicator, suggestion chips, dark/light theme, chat history saved locally
- Basic rate limiting, input validation, request timeout

## Tech Stack
Node.js, Express, HTML, CSS, Vanilla JS, OpenRouter API

## Run locally
```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
# open .env and paste your OPENROUTER_API_KEY
npm start
```
Open http://localhost:3000

## Project structure
```
├── server.js          # Express proxy + fallback logic
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── .env.example
└── package.json
```

## Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: Cybersecurity awareness chatbot"
git branch -M main
git remote add origin https://github.com/<your-username>/cyber-awareness-chatbot.git
git push -u origin main
```
`.env` is git-ignored, so your API key will not be uploaded.

## Notes
Free model IDs on OpenRouter change often. If a model stops working, update `MODELS` in `.env` using https://openrouter.ai/models?max_price=0
