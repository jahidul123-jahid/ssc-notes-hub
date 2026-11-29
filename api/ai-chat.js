// Vercel Serverless Function — AI study assistant proxy.
// The Gemini API key stays on the server (set GEMINI_API_KEY in
// Vercel → Project → Settings → Environment Variables). It is never
// sent to the browser.

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const MAX_MESSAGES = 20;
const MAX_CHARS = 4000;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (req.headers['x-exam-active'] === 'true') {
    return res.status(403).json({ error: 'AI is disabled during exams.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'AI is not configured on the server.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
  }

  const messages = Array.isArray(body?.messages) ? body.messages.slice(-MAX_MESSAGES) : [];
  const contents = messages
    .map(m => ({
      role: m?.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(m?.parts?.[0]?.text ?? m?.text ?? '').slice(0, MAX_CHARS) }]
    }))
    .filter(m => m.parts[0].text.trim());

  if (contents.length === 0 || contents[contents.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'A user message is required.' });
  }

  const systemInstruction = String(body?.systemInstruction || '').slice(0, 6000);

  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          ...(systemInstruction ? { system_instruction: { parts: [{ text: systemInstruction }] } } : {}),
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 2048 }
        })
      }
    );

    if (!r.ok) {
      const detail = await r.text();
      console.error('Gemini error', r.status, detail.slice(0, 500));
      return res.status(502).json({ error: `AI service error (${r.status})` });
    }

    const data = await r.json();
    const reply = (data?.candidates?.[0]?.content?.parts || [])
      .map(p => p?.text || '')
      .join('')
      .trim();

    if (!reply) return res.status(502).json({ error: 'Empty AI response' });
    return res.status(200).json({ reply });
  } catch (err) {
    console.error('AI proxy failure', err);
    return res.status(500).json({ error: 'AI request failed' });
  }
}
