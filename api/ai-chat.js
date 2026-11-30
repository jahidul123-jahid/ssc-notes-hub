// Vercel Serverless Function — AI study assistant proxy.
// API keys stay on the server (Vercel → Project → Settings → Environment
// Variables). They are never sent to the browser.
//   OPENAI_API_KEY  (preferred)  — optional OPENAI_MODEL, default gpt-4.1-mini
//   GEMINI_API_KEY  (fallback)   — optional GEMINI_MODEL, default gemini-2.5-flash

const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const MAX_MESSAGES = 20;
const MAX_CHARS = 4000;

function readBody(req) {
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return null;
    }
  }
  return body || {};
}

// Client sends Gemini-style turns: { role: 'user' | 'model', parts: [{ text }] }
function normalizeTurns(body) {
  const messages = Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : [];
  return messages
    .map(m => ({
      role: m?.role === 'model' || m?.role === 'assistant' ? 'assistant' : 'user',
      text: String(m?.parts?.[0]?.text ?? m?.text ?? m?.content ?? '').slice(0, MAX_CHARS)
    }))
    .filter(m => m.text.trim());
}

async function askOpenAI(apiKey, system, turns) {
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        ...turns.map(t => ({ role: t.role, content: t.text }))
      ],
      max_completion_tokens: 1500
    })
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = data?.error?.message || `status ${r.status}`;
    throw Object.assign(new Error(`OpenAI: ${msg}`), { status: r.status, code: data?.error?.code });
  }
  return (data?.choices?.[0]?.message?.content || '').trim();
}

async function askGemini(apiKey, system, turns) {
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        ...(system ? { system_instruction: { parts: [{ text: system }] } } : {}),
        contents: turns.map(t => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.text }] })),
        generationConfig: { temperature: 0.4, maxOutputTokens: 2048 }
      })
    }
  );
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(`Gemini: status ${r.status}`), { status: r.status });
  return (data?.candidates?.[0]?.content?.parts || []).map(p => p?.text || '').join('').trim();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (req.headers['x-exam-active'] === 'true') {
    return res.status(403).json({ error: 'AI is disabled during exams.' });
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!openaiKey && !geminiKey) {
    return res.status(503).json({ error: 'AI is not configured on the server.' });
  }

  const body = readBody(req);
  if (!body) return res.status(400).json({ error: 'Invalid JSON' });

  const turns = normalizeTurns(body);
  if (turns.length === 0 || turns[turns.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'A user message is required.' });
  }
  const system = String(body.systemInstruction || '').slice(0, 6000);

  try {
    const reply = openaiKey ? await askOpenAI(openaiKey, system, turns) : await askGemini(geminiKey, system, turns);
    if (!reply) return res.status(502).json({ error: 'Empty AI response' });
    return res.status(200).json({ reply });
  } catch (err) {
    console.error('AI proxy failure', err?.message);
    // Fall back to Gemini if OpenAI failed and Gemini is configured
    if (openaiKey && geminiKey) {
      try {
        const reply = await askGemini(geminiKey, system, turns);
        if (reply) return res.status(200).json({ reply });
      } catch (e2) {
        console.error('Gemini fallback failure', e2?.message);
      }
    }
    const billing = err?.code === 'insufficient_quota' || /credit|quota/i.test(err?.message || '');
    return res.status(502).json({ error: billing ? 'AI account has no credits.' : 'AI request failed' });
  }
}
