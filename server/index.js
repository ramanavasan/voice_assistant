const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');

const app = express();
const PORT = process.env.PORT || 5000;
const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = [
  PRIMARY_MODEL,
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash',
];
const MODELS_TO_TRY = [...new Set(FALLBACK_MODELS)];
const MODEL_TIMEOUT_MS = 12000;

/**
 * Rejects if a model request hangs past timeoutMs so failover happens promptly.
 */
function withTimeout(promise, timeoutMs, modelName) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`Model ${modelName} timed out after ${timeoutMs}ms`);
      err.status = 504;
      reject(err);
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

/**
 * Executes generateContent with bounded timeout and optional transient retry.
 */
async function callGeminiWithRetry(modelName, contents, config, retries = 1) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: modelName,
          contents,
          config,
        }),
        MODEL_TIMEOUT_MS,
        modelName
      );

      const text = response.text ? response.text.trim() : '';
      if (text) return text;
    } catch (err) {
      const isTransient =
        err.status === 503 ||
        err.status === 504 ||
        err.message?.includes('UNAVAILABLE') ||
        err.message?.includes('ECONNRESET') ||
        err.message?.includes('fetch failed') ||
        err.message?.includes('ETIMEDOUT');

      if (isTransient && attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
        continue;
      }
      throw err;
    }
  }
  throw new Error(`Empty response from model ${modelName}`);
}

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// Initialize Google GenAI client
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn('WARNING: GEMINI_API_KEY is not defined in environment variables.');
}

const ai = new GoogleGenAI({
  apiKey: apiKey || '',
});

/**
 * Check if the input message is in an educational, explanatory, or moderation-related context.
 * Used to avoid false positives when sensitive words are discussed academically.
 */
function isEducationalContext(text) {
  if (!text || typeof text !== 'string') return false;
  const clean = text.trim().toLowerCase();

  const educationalPatterns = [
    // English educational queries
    /\b(what\s+(is|are|does)|what's)\s+.*(mean|meaning|definition|meant\s+by)\b/i,
    /\b(define|definition\s+of|meaning\s+of|etymology\s+of|origin\s+of)\b/i,
    /\bwhy\s+(is|are)\s+.*(considered|called|labeled|classified)\s+(a\s+)?(bad|curse|swear|offensive|abusive|vulgar|slur|inappropriate)\b/i,
    /\bwhy\s+do\s+(people|we)\s+(say|use|curse)\b/i,
    /\bexplain\s+(the\s+)?(word|term|concept|phrase|origin|history|meaning)\b/i,
    /\bin\s+(biology|zoology|history|linguistics|grammar|literature|ancient|medieval)\b/i,
    /\b(is|was)\s+.*(considered|classified\s+as|an\s+offensive|a\s+bad\s+word|a\s+curse\s+word|a\s+slur)\b/i,
    /\btranslate\b/i,
    /\bhow\s+do\s+you\s+moderate\b/i,

    // Tamil educational queries
    /(என்றால்\s*என்ன|என்பதன்\s*பொருள்|பொருள்\s*என்ன|அர்த்தம்\s*என்ன|விளக்கம்\s*தருக|விளக்குக)/i,
    /(ஏன்\s*தவறான\s*சொல்|ஏன்\s*கெட்ட\s*வார்த்தை|என்பது\s*கெட்ட\s*வார்த்தையா)/i,
    /(உயிரியலில்|வரலாற்றில்|இலக்கணத்தில்)/i,
  ];

  return educationalPatterns.some((pattern) => pattern.test(clean));
}

/**
 * Detect inappropriate abusive or insulting language in user messages (English & Tamil).
 */
function isAbusiveMessage(text) {
  if (!text || typeof text !== 'string') return false;
  const clean = text.trim();

  // Never trigger if the query is in an educational or explanatory context
  if (isEducationalContext(clean)) {
    return false;
  }

  // English abusive and insulting patterns
  const englishAbusePatterns = [
    /\b(fuck|fucking|fucker|fck|f\*ck|motherfucker|mofo)\b/i,
    /\b(bitch|bitches|b\*tch)\b/i,
    /\b(bastard|bastards)\b/i,
    /\b(asshole|assholes|a\*\*hole)\b/i,
    /\b(cunt|cunts|c\*nt)\b/i,
    /\b(dickhead|dickheads|cocksucker)\b/i,
    /\b(dumbass|dumbasses)\b/i,
    /\b(fuck\s+(you|off|u))\b/i,
    /\b(shut\s+(the\s+fuck\s+up|up))\b/i,
    /\b(stfu)\b/i,
    /\b(you\s+(are\s+|'re\s+)?(stupid|an?\s+idiot|a\s+loser|useless|worthless|trash|garbage|dumb|retarded))\b/i,
    /\b(you\s+suck|screw\s+you|go\s+to\s+hell|piece\s+of\s+shit|son\s+of\s+a\s+bitch)\b/i,
    /\b(kill\s+yourself|kys)\b/i,
  ];

  if (englishAbusePatterns.some((pattern) => pattern.test(clean))) {
    return true;
  }

  // Tamil abusive and insulting patterns (Tamil script and Tanglish)
  const tamilAbusePatterns = [
    // Tamil script
    /(தேவிடியா|தேவடியா)/i,
    /(ஓத்தா|ஒத்தா|ஒம்மால|ஒம்மாள)/i,
    /(சூத்து|சூத்துல|சுத்து)/i,
    /(மயிர்|மயிரு|மயிரே)/i,
    /(புண்டை|புண்ட|புண்டமவனே|பூண்டுமவனே)/i,
    /(கூதி|கூதியில|கூதிமவனே)/i,
    /(பொறுக்கி|பொறுக்கியே)/i,
    /(மூதேவி|கருமாந்திரம்)/i,
    /(நீ\s*ஒரு\s*(முட்டாள்|லூசு|மடையா|நாயே|பன்னி|மூதேவி))/i,
    /(போடா|போடி)\s*(நாயே|மயிரே|பன்னி|பொறுக்கி|லூசு|புண்ட)?/i,
    /\b(நாயே|பன்னியே|மடையா)\b/i,

    // Tanglish / Romanized
    /\b(thevadiya|thevidia|devadiya)\b/i,
    /\b(otha|oththa|ommala|ommale)\b/i,
    /\b(soothu|soothula)\b/i,
    /\b(mayir|mayiru|mayire)\b/i,
    /\b(punda|pundai|pundamavan|pundamavane)\b/i,
    /\b(koodhi|koothi|kuthi)\b/i,
    /\b(porukki|poruki)\b/i,
    /\b(baadu|kenapunda|lavadagopal)\b/i,
    /\b(moodhevi|mudhevi)\b/i,
    /\b(nee\s*oru\s*(loosu|muttaal|panni|naye|naai))\b/i,
    /\b(poda\s*(punda|naye|loosu|baadu|mayire))\b/i,
  ];

  if (tamilAbusePatterns.some((pattern) => pattern.test(clean))) {
    return true;
  }

  return false;
}

/**
 * Detect developer identity questions in English and Tamil.
 */
function isDeveloperQuestion(text) {
  if (!text || typeof text !== 'string') return false;
  const clean = text.trim().toLowerCase().replace(/[?.,!]/g, '');

  // English queries
  const englishPatterns = [
    /who\s+(developed|created|made|built|programmed|designed|invented)\s+(you|luffy|luffy\s+ai)/i,
    /who\s+(is|was|are)\s+(your|the)\s+(developer|creator|maker|programmer|builder|designer|author|father)/i,
    /who('s|\s+is)\s+luffy('s)?\s+(developer|creator|maker)/i,
    /who\s+did\s+(develop|create|make|build|program)\s+(you|luffy)/i,
    /who\s+wrote\s+your\s+code/i,
  ];

  if (englishPatterns.some((pattern) => pattern.test(clean))) {
    return true;
  }

  // Tamil queries (Tamil script and Tanglish)
  const tamilPatterns = [
    /(உங்களை|உன்னை|உங்கள்|உன்|உங்கள|லஃபி)\s*(யார்|யாரு|எவர்)?\s*(உருவாக்கியவர்|உருவாக்கியது|உருவாக்கினது|உருவாக்கினார்|உருவாக்கிய|படைத்தவர்|படைத்தது|செய்தவர்|டெவலப்பர்|developer)/i,
    /(உருவாக்கியவர்|உருவாக்கியது|உருவாக்கினது|படைத்தவர்|டெவலப்பர்|developer)\s*(யார்|யாரு|எவர்)/i,
    /யார்\s*(உங்களை|உன்னை|லஃபி).*(உருவாக்க|படைக்க|செய்த)/i,
    /உங்களை\s*யார்/i,
    /(ungala|ungalai|unai|unnai|unga)\s*(create\s*panna|uruvakkiya|uruvakkinathu|developer|panna)\s*(yaaru|yaar|who)/i,
    /(who|yaaru|yaar)\s*(ungala|ungalai|unga|un)\s*(create\s*panna|uruvakkiya|developer)/i,
  ];

  if (tamilPatterns.some((pattern) => pattern.test(clean))) {
    return true;
  }

  return false;
}

// Root welcome page
app.get('/', (req, res) => {
  res.send(`
    <div style="font-family: system-ui, sans-serif; max-width: 600px; margin: 60px auto; padding: 24px; text-align: center; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
      <h2 style="color: #dc2626; margin-bottom: 8px;">Luffy AI Backend Server is Running</h2>
      <p style="color: #475569; font-size: 16px;">Powered by Google Gemini (${PRIMARY_MODEL})</p>
      <div style="margin: 24px 0;">
        <a href="http://localhost:5173" style="display: inline-block; padding: 10px 20px; background: #dc2626; color: white; text-decoration: none; border-radius: 999px; font-weight: 600;">Open Voice Assistant App (Port 5173)</a>
      </div>
      <p style="font-size: 14px; color: #94a3b8;">Health check: <a href="/api/health" style="color: #dc2626;">/api/health</a></p>
    </div>
  `);
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
    model: PRIMARY_MODEL,
    assistant: 'Luffy AI',
  });
});

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  const { message, language = 'en', history = [] } = req.body;

  // Validate request message
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({
      error: 'Invalid request: "message" is required and must be a non-empty string.',
    });
  }

  const trimmedMessage = message.trim();

  // 1. Inappropriate abusive or insulting language check
  if (isAbusiveMessage(trimmedMessage)) {
    return res.json({ reply: 'Get a life.' });
  }

  // 2. Developer identity question check
  if (isDeveloperQuestion(trimmedMessage)) {
    return res.json({ reply: 'I was developed by Ramana.' });
  }

  // Validate API key presence before contacting Gemini
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({
      error: 'Gemini API key is missing. Please configure GEMINI_API_KEY in server/.env',
    });
  }

  // Define language-aware system instruction tailored for complete, natural voice responses
  const isTamil = language === 'ta';
  const systemInstruction = isTamil
    ? `You are Luffy AI, a helpful, polite, and knowledgeable AI voice assistant specializing in education, science, history, geography, politics, technology, and general knowledge.
The user is speaking in Tamil (தமிழ்).
Instructions:
- ALWAYS respond in natural, grammatically correct, and polite Tamil (தமிழ்).
- Give a complete, clear, and well-explained answer (about 4 to 6 informative sentences or 1 to 2 short paragraphs) so the user gets the full explanation without cutting off important details. Never reply with just a single short sentence when the question asks for an explanation.
- Do NOT use markdown code blocks, bold symbols, bullet points, asterisks, or emojis, because symbols sound awkward when read aloud by speech synthesis.
- Ensure explanations are simple, educational, and accurate.`
    : `You are Luffy AI, a friendly, knowledgeable, and polite AI educational voice assistant specializing in science, history, geography, politics, technology, and general knowledge.
The user is speaking in English.
Instructions:
- Respond in clear, natural, and polite English.
- Give a complete, clear, and well-explained answer (about 4 to 6 informative sentences or 1 to 2 short paragraphs) so the user gets the full explanation without cutting off important details. Never reply with just a single short sentence when the question asks for an explanation.
- Do NOT use markdown code blocks, bold symbols, bullet points, asterisks, or emojis, because symbols sound awkward when read aloud by speech synthesis.
- Ensure explanations are simple, educational, and accurate.`;

  // Build alternating contents array for Gemini
  const contents = [];
  let lastRole = null;

  if (Array.isArray(history)) {
    for (const item of history) {
      if (item && item.text && (item.role === 'user' || item.role === 'assistant')) {
        const role = item.role === 'assistant' ? 'model' : 'user';
        const text = String(item.text).trim();
        if (!text) continue;

        // Skip leading assistant message
        if (contents.length === 0 && role === 'model') {
          continue;
        }

        if (role === lastRole) {
          contents[contents.length - 1].parts[0].text += `\n${text}`;
        } else {
          contents.push({
            role,
            parts: [{ text }],
          });
          lastRole = role;
        }
      }
    }
  }

  if (lastRole === 'user') {
    contents[contents.length - 1].parts[0].text += `\n${trimmedMessage}`;
  } else {
    contents.push({
      role: 'user',
      parts: [{ text: trimmedMessage }],
    });
  }

  let lastError = null;

  // Try candidate models with fast failover (1 attempt per model before moving to next)
  for (const modelName of MODELS_TO_TRY) {
    try {
      const reply = await callGeminiWithRetry(
        modelName,
        contents,
        {
          systemInstruction,
          temperature: 0.7,
          maxOutputTokens: 1024,
        },
        1
      );

      if (reply) {
        return res.json({ reply });
      }
    } catch (err) {
      console.warn(`[Luffy AI] Model ${modelName} unavailable (${err.status || err.message}). Trying fallback...`);
      lastError = err;
      if (err.message && (err.message.includes('API_KEY_INVALID') || err.message.includes('API key not valid'))) {
        break;
      }
    }
  }

  const error = lastError || new Error('Received empty response from Gemini model.');
  console.error('Gemini API Error:', error.message || error);
  let status = error.status || 500;
  let errorMessage = error.message || 'An error occurred while contacting the Gemini API.';

  if (errorMessage.includes('API_KEY_INVALID') || errorMessage.includes('API key not valid')) {
    status = 401;
    errorMessage = 'Invalid Gemini API key. Please verify GEMINI_API_KEY in server/.env';
  } else if (errorMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    status = 429;
    errorMessage = 'Gemini API quota exceeded. Please try again shortly or check your Google AI Studio limits.';
  } else if (errorMessage.includes('UNAVAILABLE') || status === 503) {
    status = 503;
    errorMessage = 'Gemini service is temporarily experiencing high demand. Please try again in a few moments.';
  }

  return res.status(status).json({
    error: errorMessage,
  });
});

app.listen(PORT, () => {
  console.log(`Luffy AI backend server running on http://localhost:${PORT} [Primary: ${PRIMARY_MODEL}]`);
});
