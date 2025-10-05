// server.js
require('dotenv').config({ path: __dirname + '/.env' });
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();

// FRONTEND kökenine CORS izni (CRA default 3000)
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:3000';
app.use(cors({ origin: FRONTEND_ORIGIN }));
app.use(express.json());

// ---- LOG HELPERS ----
const logBanner = () => {
  console.log('--------------------------------------');
  console.log('Server starting...');
  console.log('PORT              :', process.env.PORT || '(default 3003)');
  const key = process.env.GOOGLE_API_KEY;
  console.log('GOOGLE_API_KEY    :', key ? `${key.slice(0,6)}...${key.slice(-4)} (len=${key.length})` : 'BULUNAMADI!');
  console.log('MODEL_OVERRIDE    :', process.env.MODEL_OVERRIDE || '(yok)');
  console.log('NODE_ENV          :', process.env.NODE_ENV || '(yok)');
  console.log('FRONTEND_ORIGIN   :', FRONTEND_ORIGIN);
  console.log('--------------------------------------');
};

logBanner();

// Sağlık
app.get('/health', (_req, res) => res.json({ ok: true }));

// Hesabında hangi modeller var? Hızlı liste (v1 + v1beta)
app.get('/api/models', async (_req, res) => {
  try {
    const key = process.env.GOOGLE_API_KEY;
    if (!key) return res.status(500).json({ error: 'GOOGLE_API_KEY yok' });

    const [v1, v1beta] = await Promise.allSettled([
      axios.get('https://generativelanguage.googleapis.com/v1/models', { params: { key } }),
      axios.get('https://generativelanguage.googleapis.com/v1beta/models', { params: { key } }),
    ]);

    const out = {};
    if (v1.status === 'fulfilled') out.v1 = v1.value.data;
    else out.v1 = { error: v1.reason?.response?.data || v1.reason?.message };

    if (v1beta.status === 'fulfilled') out.v1beta = v1beta.value.data;
    else out.v1beta = { error: v1beta.reason?.response?.data || v1beta.reason?.message };

    res.json(out);
  } catch (err) {
    res.status(500).json({ error: err?.message || 'ListModels failed' });
  }
});

// Gemini öneri endpointi
app.post('/api/gemini', async (req, res) => {
  try {
    const { prompt } = req.body || {};
    console.log('[POST /api/gemini] body:', req.body);
    if (!prompt) return res.status(400).json({ error: 'prompt gerekli' });

    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'API key yok (GOOGLE_API_KEY)' });

    // İstersen .env ile sabitle:
    // MODEL_OVERRIDE=gemini-1.0-pro  gibi.
    const override = (process.env.MODEL_OVERRIDE || '').trim();

    // En geniş fallback listesi
const CANDIDATES = override
  ? [override]
  : [
      // Ücretsiz ve en yaygın olan
      'gemini-1.5-flash',
      'gemini-1.5-flash-latest',
      'gemini-1.5-pro',
      'gemini-pro',
    ];

    const genAI = new GoogleGenerativeAI(apiKey);

    // Tek tek dene; 404/permission dahi olsa sıradakine düş
    let lastErr = null;
    for (const modelName of CANDIDATES) {
      try {
        console.log(`[try] model="${modelName}"`);
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
        });
        const text = result?.response?.text?.();
        if (text && typeof text === 'string') {
          console.log(`[ok]  model="${modelName}"`);
          return res.json({ model: modelName, text });
        }
        // SDK bazen empty döndürebilir
        throw new Error('Boş yanıt geldi.');
      } catch (err) {
        const status = err?.response?.status || err?.status || 'unknown';
        const data = err?.response?.data || err?.message;
        console.warn(`[fail] model="${modelName}" status=${status}`, data);
        lastErr = err;
        // 404/403/400 vs fark etmeksizin sıradakine geçiyoruz
        continue;
      }
    }

    // Hiçbiri çalışmadı
    throw lastErr || new Error('Uygun model bulunamadı / erişim yok.');
  } catch (err) {
    console.error('[POST /api/gemini] ERROR:', err?.response?.data || err?.message || err);
    res.status(500).json({ error: err?.response?.data || err?.message || 'Sunucu hatası' });
  }
});

const PORT = Number(process.env.PORT || 3001);
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  console.log('Health check  -> GET /health');
  console.log('List models   -> GET /api/models');
  console.log('Gemini route  -> POST /api/gemini');
});
