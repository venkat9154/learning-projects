import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { franc } from 'franc-min';
import OpenAI from 'openai';

const app = express();
const port = process.env.PORT || 8787;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const languageMap = {
  eng: 'english',
  tel: 'telugu'
};

function detectLanguage(text, forcedLanguage) {
  if (forcedLanguage && forcedLanguage !== 'auto') {
    return forcedLanguage;
  }

  const teluguRegex = /[\u0C00-\u0C7F]/;
  if (teluguRegex.test(text)) {
    return 'telugu';
  }

  const code = franc(text || '', { minLength: 3 });
  return languageMap[code] || 'english';
}

function sanitizeMistakes(mistakes, originalText) {
  if (!Array.isArray(mistakes)) {
    return [];
  }

  return mistakes
    .map((mistake) => {
      const start = Number(mistake?.index_range?.[0]);
      const end = Number(mistake?.index_range?.[1]);

      return {
        type: ['spelling', 'grammar', 'style'].includes(mistake?.type) ? mistake.type : 'grammar',
        original: mistake?.original || originalText.slice(start, end),
        correction: mistake?.correction || '',
        explanation: mistake?.explanation || 'Suggested by AI assistant.',
        start: Number.isFinite(start) ? start : 0,
        end: Number.isFinite(end) ? end : 0
      };
    })
    .filter((mistake) => mistake.end > mistake.start);
}

app.post('/api/check', async (req, res) => {
  const { text = '', language = 'auto', mode = 'correct_only', englishVariant = 'us' } = req.body;

  if (!text.trim()) {
    return res.status(400).json({ error: 'Text is required.' });
  }

  const detectedLanguage = detectLanguage(text, language);

  const systemPrompt = `You are a professional grammar and spelling corrector. Preserve meaning, do not add information. You support English and Telugu Unicode text.\nReturn strict JSON with keys: original_text, corrected_text, mistakes.\nFor each mistake include: type (spelling|grammar|style), original, correction, explanation, index_range [start,end).\nIf language is Telugu, include basic sandhi/vibhakti and sentence structure fixes while preserving meaning.\nMode: ${mode}. English spelling variant: ${englishVariant}.`;

  const userPrompt = `Language: ${detectedLanguage}\nText:\n${text}`;

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    });

    const content = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);

    return res.json({
      original_text: parsed.original_text || text,
      corrected_text: parsed.corrected_text || text,
      mistakes: sanitizeMistakes(parsed.mistakes, text),
      detected_language: detectedLanguage
    });
  } catch (error) {
    return res.status(500).json({
      error: 'AI request failed.',
      details: error.message
    });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.listen(port, () => {
  console.log(`Grammar API server running at http://localhost:${port}`);
});
