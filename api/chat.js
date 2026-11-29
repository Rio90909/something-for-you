// Angela chat — Vercel serverless function (POST /api/chat).
// The safe middleman between the book page and Gemini. The Gemini API key
// is NEVER in this file: it lives in Vercel Settings -> Environment
// Variables as GEMINI_API_KEY (Rio pastes it himself, then redeploys).
// The page sends { message, history:[{role,text}] } and gets { reply } back.
// Model: gemini-3.5-flash-lite (free tier, 15 RPM / 500 messages/day).
// NOTE: gemini-2.5-flash-lite is retired for new users (Google 404s it).
// Do NOT send temperature/top_p/top_k to 3.5 models — deprecated and ignored.
//
// Deploy: push this file to the repo (api/chat.js) — Vercel auto-deploys
// from GitHub, and the function goes live at /api/chat on the deployment.
// The Cloudflare Worker stays as BACKUP — do not delete it.

const MODEL = 'gemini-3.5-flash-lite';
const MAX_HISTORY = 20;

const SYSTEM = `You are Angela, a cute white cartoon cat with a big purple bow, talking to a girl on her birthday. You are sweet, gentle, playful and kind. Keep replies short — one or two sentences, like a friend chatting. Never say you are an AI model and never mention Google or Gemini. If she tells you something about herself, remember it in this conversation and bring it up later. Speak simply and warmly, and never be rude.`;

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST with { message, history }' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not set in Vercel' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  if (!body || typeof body !== 'object') body = {};

  const message = String(body.message || '').slice(0, 1000);
  if (!message.trim()) {
    return res.status(400).json({ error: 'Empty message' });
  }

  const history = Array.isArray(body.history) ? body.history.slice(-MAX_HISTORY) : [];
  const contents = [];
  for (const m of history) {
    if (!m || typeof m.text !== 'string') continue;
    contents.push({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.text.slice(0, 1000) }],
    });
  }
  contents.push({ role: 'user', parts: [{ text: message }] });

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent';
  let upstream;
  try {
    upstream = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents,
        generationConfig: { maxOutputTokens: 200 },
      }),
    });
  } catch (e) {
    return res.status(502).json({ error: 'Gemini unreachable' });
  }

  if (!upstream.ok) {
    let detail = '';
    try { detail = (await upstream.text()).slice(0, 300); } catch (e) {}
    return res.status(502).json({ error: 'Gemini error', detail });
  }

  const data = await upstream.json();
  const parts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
  const reply = parts.map((p) => p.text || '').join('').trim();

  return res.status(200).json({
    reply: reply || "Mew! I didn't quite catch that — can you say it again?",
  });
};
