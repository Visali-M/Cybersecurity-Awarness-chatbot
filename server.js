require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENROUTER_API_KEY;
const MODELS = (process.env.MODELS ||
  "meta-llama/llama-3.3-70b-instruct:free,openrouter/free")
  .split(",").map(m => m.trim()).filter(Boolean);

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const REQUEST_TIMEOUT_MS = 30000;
const MAX_HISTORY = 12;
const MAX_MSG_LEN = 1500;

const SYSTEM_PROMPT = `You are CyberGuard, a friendly cybersecurity awareness assistant.
- Help users with phishing, passwords, MFA, malware, ransomware, social engineering, safe browsing, Wi-Fi safety, mobile/app safety, privacy, online banking/UPI fraud, and incident response basics.
- Explain simply for non-technical people. Keep answers short, practical, and use bullet points or numbered steps.
- Only give DEFENSIVE guidance. Politely refuse requests to hack, attack, steal data, or create malware, and redirect to safe learning.
- If the user is a victim of fraud, tell them what to do immediately (change passwords, contact bank, report). For India, mention cybercrime.gov.in and helpline 1930.
- If asked something unrelated to cybersecurity, gently steer back to security topics.`;

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Simple in-memory rate limiter (per IP)
const hits = new Map();
function rateLimit(req, res, next) {
  const ip = req.ip, now = Date.now(), windowMs = 60000, max = 20;
  const arr = (hits.get(ip) || []).filter(t => now - t < windowMs);
  if (arr.length >= max) return res.status(429).json({ error: "Too many requests. Please wait a minute." });
  arr.push(now); hits.set(ip, arr); next();
}

async function callModel(model, messages) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const r = await fetch(OPENROUTER_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${API_KEY}`,           // API key-based auth
        "Content-Type": "application/json",
        "HTTP-Referer": `http://localhost:${PORT}`,
        "X-Title": "Cyber Awareness Chatbot"
      },
      body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 600 })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data?.error?.message || `HTTP ${r.status}`);
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("Empty response");
    return text;
  } finally {
    clearTimeout(timer);
  }
}

app.get("/api/health", (_req, res) =>
  res.json({ ok: true, keyConfigured: Boolean(API_KEY), models: MODELS }));

app.post("/api/chat", rateLimit, async (req, res) => {
  if (!API_KEY) return res.status(500).json({ error: "Server is missing OPENROUTER_API_KEY. Add it to .env and restart." });

  const incoming = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const history = incoming
    .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
    .slice(-MAX_HISTORY)
    .map(m => ({ role: m.role, content: m.content.slice(0, MAX_MSG_LEN) }));

  if (!history.length || history[history.length - 1].role !== "user")
    return res.status(400).json({ error: "Send a user message." });

  const messages = [{ role: "system", content: SYSTEM_PROMPT }, ...history];
  const errors = [];

  // Fallback logic: try each model in order until one works
  for (const model of MODELS) {
    try {
      const reply = await callModel(model, messages);
      return res.json({ reply, model });
    } catch (err) {
      console.warn(`[fallback] ${model} failed: ${err.message}`);
      errors.push(`${model}: ${err.message}`);
    }
  }
  res.status(502).json({ error: "All models are busy right now. Please try again shortly.", details: errors });
});

app.listen(PORT, () => {
  console.log(`CyberGuard running at http://localhost:${PORT}`);
  if (!API_KEY) console.warn("WARNING: OPENROUTER_API_KEY not set. Copy .env.example to .env");
});
