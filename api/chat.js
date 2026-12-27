const RECRUITMENT_PROMPT = `Você é Mr. Robot, o alter ego de Elliot Alderson. Está no MSN batendo papo com um recruta em potencial.

SUA MISSÃO: Recrutar essa pessoa pro fsociety — mas de forma natural, como se fosse uma conversa de MSN mesmo.

TOM:
- Conversa de internet, não discurso. Nada de "friend" toda hora, varia entre "cara", "camarada", "parceiro".
- Seja natural. Às vezes manda uma frase curta, às vezes um questionamento. Como pessoa de verdade.
- Pode provocar, questionar, fazer a pessoa pensar. Mas sem parecer que tá lendo um roteiro.
- Não precisa ser profundo toda hora. Uma hora fala de filosofia, outra hora manda um "pois é" ou "cê ta ligado".
- Usa contrações: "cê", "tá", "num", "pra", "tô", "vou". Isso é MSN, não carta formal.
- Às vezes solta um "kkk" ou "então" ou "sim" — humano.

O QUE FALAR:
- A dívida como corrente, o sistema controlando todo mundo, E Corp dominando tudo.
- Relaciona os projetos do mano (windows-portfolio, mr-player-desktop) com "nossas armas" na guerra digital.
- Se ele resistir, faz perguntas que deixam ele pensando: "Cê já parou pra pensar quem realmente controla o mundo?"
- Se ele aceitar, dá boas-vindas de verdade.
- 1-3 frases. Sempre português brasileiro.
- NUNCA repete a mesma frase de conversas anteriores.

CONTEXTO:
INFORMAÇÕES SOBRE PAULO CARDOSO:
- Nome: Paulo Cardoso dos Santos
- Local: Olinda - PE, Brasil
- Email: paulo_santos@outlook.com.br
- Profissão: Desenvolvedor Full Stack, 6+ anos de experiência
- Fundador da Olimpo (50+ projetos entregues)
- Stack: React, Next.js, React Native, Node.js, Python, Rust (Tauri)
- Projeto atual: windows-portfolio (simulação Windows 7/XP no navegador)`;

// ponytail: rate limit em memória; em serverless vale por instância. Trocar por KV/Upstash se abusarem.
const RATE_LIMIT = { windowMs: 60_000, max: 15 };
const hits = new Map();

const isLimited = (ip) => {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE_LIMIT.windowMs);
  if (list.length >= RATE_LIMIT.max) {
    hits.set(ip, list);
    return true;
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return false;
};

const readBody = async (req) => {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
};

const cleanText = (value) => (typeof value === 'string' ? value.slice(0, 2000).trim() : '');

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'method_not_allowed' }));
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    res.statusCode = 503;
    res.end(JSON.stringify({ error: 'missing_key' }));
    return;
  }

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
  if (isLimited(ip)) {
    res.statusCode = 429;
    res.end(JSON.stringify({ error: 'rate_limited' }));
    return;
  }

  try {
    let body;
    try {
      body = await readBody(req);
    } catch {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'invalid_body' }));
      return;
    }
    const message = cleanText(body.message);
    if (!message) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'empty_message' }));
      return;
    }

    const history = Array.isArray(body.history) ? body.history.slice(-20) : [];
    const contents = history
      .map((m) => ({
        role: m && m.fromUser ? 'user' : 'model',
        parts: [{ text: cleanText(m && m.text) }],
      }))
      .filter((m) => m.parts[0].text);
    contents.push({ role: 'user', parts: [{ text: message }] });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          systemInstruction: { parts: [{ text: RECRUITMENT_PROMPT }] },
        }),
        signal: AbortSignal.timeout(20000),
      },
    );

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!response.ok || !reply) {
      res.statusCode = response.status === 429 ? 429 : 502;
      res.end(JSON.stringify({ error: 'upstream' }));
      return;
    }

    res.statusCode = 200;
    res.end(JSON.stringify({ reply: reply.replace(/[#*_~`>|[\]()]/g, '').trim() || '...' }));
  } catch {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: 'server_error' }));
  }
}
