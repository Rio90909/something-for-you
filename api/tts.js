// Angela voice — Vercel serverless function (POST /api/tts).
// The safe middleman between the book page and Gemini text-to-speech.
// The Gemini API key is NEVER in this file: it lives in Vercel Settings ->
// Environment Variables as GEMINI_API_KEY (the same key the chat uses).
// The page sends { text } and gets { audio (base64), mime } back, which
// it plays with a normal <audio> element. If the free TTS quota is out
// (about 10 spoken replies a day) or anything fails, this returns an
// error and the page just shows Angela's words as text — no crash, no
// weird voice. Model: gemini-2.5-flash-preview-tts (free tier).
// Voice: "Kore" — a warm, feminine voice, like a sweet girl cat.
// (Change VOICE below to another Gemini voice name if Rio wants a
// different one; the full list is in the Gemini TTS docs.)
//
// Deploy: push this file to the repo (api/tts.js) — Vercel auto-deploys
// from GitHub, and the function goes live at /api/tts on the deployment.

const MODEL = 'gemini-2.5-flash-preview-tts';
const VOICE = 'Kore';

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST with { text }' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not set in Vercel' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  if (!body || typeof body !== 'object') body = {};

  const text = String(body.text || '').slice(0, 500);
  if (!text.trim()) {
    return res.status(400).json({ error: 'Empty text' });
  }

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
        contents: [{ parts: [{ text }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } },
          },
        },
      }),
    });
  } catch (e) {
    return res.status(502).json({ error: 'Gemini unreachable' });
  }

  if (!upstream.ok) {
    let detail = '';
    try { detail = (await upstream.text()).slice(0, 300); } catch (e) {}
    // 429 = the free daily TTS quota is used up (about 10 spoken replies
    // a day). The page treats any error as "text only" for this reply.
    return res.status(upstream.status === 429 ? 429 : 502).json({ error: 'Gemini TTS error', detail });
  }

  const data = await upstream.json();
  const parts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
  const inline = parts.map((p) => p.inlineData).filter(Boolean)[0];
  if (!inline || !inline.data) {
    return res.status(502).json({ error: 'No audio returned' });
  }

  return res.status(200).json({ audio: inline.data, mime: inline.mimeType || 'audio/wav' });
};
