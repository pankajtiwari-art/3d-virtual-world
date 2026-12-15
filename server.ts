import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_DESTINATIONS = [
  'home',
  'work',
  'park',
  'bank',
  'hospital',
  'police_station',
  'media_house',
  'mansion',
  'cremation_ground',
  'avenue',
] as const;

const ALLOWED_MOODS = [
  'Happy',
  'Focused',
  'Stressed',
  'Excited',
  'Mischievous',
  'Grateful',
  'Tired',
  'Alert',
] as const;

function cleanStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen) || fallback;
}

function cleanMemories(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .slice(0, 6)
    .map((m) => cleanStr(m, 140))
    .filter(Boolean);
}

let cachedAi: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

async function createInteractionWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    if (status && status >= 500 && status < 600) {
      await new Promise((r) => setTimeout(r, 450));
      return await fn();
    }
    throw err;
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '64kb' }));

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  // Individual Citizen Gemini Brain Endpoint (Think & Chat)
  app.post('/api/citizen-brain', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }

    const mode = body.mode === 'chat' ? 'chat' : body.mode === 'think' ? 'think' : null;
    if (!mode) {
      res.status(400).json({ error: 'mode must be "think" or "chat".' });
      return;
    }

    const rawCitizen = body.citizen;
    if (!rawCitizen || typeof rawCitizen !== 'object') {
      res.status(400).json({ error: 'citizen profile is required.' });
      return;
    }

    const name = cleanStr(rawCitizen.displayName || rawCitizen.username, 48, 'Citizen');
    const username = cleanStr(rawCitizen.username, 36, '@citizen');
    const gender = rawCitizen.gender === 'Female' ? 'Female' : 'Male';
    const jobTitle = cleanStr(rawCitizen.jobTitle, 80, 'Resident');
    const jobCategory = cleanStr(rawCitizen.jobCategory, 60, 'City');
    const isEvil = Boolean(rawCitizen.isEvil);
    const isVip = Boolean(rawCitizen.isVip);
    const bankBalance = typeof rawCitizen.bankBalance === 'number' && Number.isFinite(rawCitizen.bankBalance)
      ? Math.max(0, Math.round(rawCitizen.bankBalance))
      : 0;
    const hasBankAccount = Boolean(rawCitizen.hasBankAccount);
    const illness = cleanStr(rawCitizen.illness, 48, 'Healthy');
    const mateName = cleanStr(rawCitizen.mateName, 40, 'Single');
    const personality = cleanStr(rawCitizen.personality, 140, 'Curious, observant city resident');
    const currentMood = cleanStr(rawCitizen.mood, 32, 'Happy');
    const currentZone = cleanStr(rawCitizen.zone, 64, 'Live City');
    const memories = cleanMemories(rawCitizen.memories);

    const rawCtx = body.cityContext && typeof body.cityContext === 'object' ? body.cityContext : {};
    const weather = cleanStr(rawCtx.weather, 16, 'clear');
    const timeOfDay = rawCtx.isNight ? 'Nighttime (lamps glowing)' : 'Daytime';
    const population = typeof rawCtx.population === 'number' ? Math.max(0, Math.round(rawCtx.population)) : 1;
    const recentNews = Array.isArray(rawCtx.recentNews)
      ? rawCtx.recentNews.slice(0, 4).map((n: unknown) => cleanStr(n, 140)).filter(Boolean)
      : [];

    const citizenBio = [
      `Identity: ${name} (${username}), ${gender}${isVip ? ', VIP Founder living in Tiwari Grand Mansion' : ''}.`,
      `Profession: ${jobTitle} [${jobCategory}]${isEvil ? ' (Underworld criminal role)' : ''}.`,
      `Personality: ${personality}. Current Mood: ${currentMood}.`,
      `Finances: ${hasBankAccount ? `₹${bankBalance.toLocaleString('en-IN')} in City Bank` : 'No bank account yet'}.`,
      `Health: ${illness}. Mate/Partner: ${mateName}. Current Location: ${currentZone}.`,
      `City Environment: ${timeOfDay}, Weather: ${weather}, Alive Population: ${population}.`,
      recentNews.length > 0 ? `Recent City Headlines: ${recentNews.join(' | ')}` : '',
      memories.length > 0 ? `Personal Memories: ${memories.join(' ; ')}` : 'Personal Memories: Just moved into Live City.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      if (mode === 'think') {
        const systemInstruction =
          'You are the individual autonomous brain of one 3D resident in the Indian-flavored isometric simulator "LIVE CITY BUILD". ' +
          'Stay strictly in character with their exact job, finances, illness, personality, and recent city news. ' +
          'Keep thought natural, vivid, and concise (1 short sentence under 120 chars, light Hinglish flavor welcome). ' +
          'Choose the most logical city destination for what they want to do next (e.g. hospital if sick, bank if worried about money or robbing, police_station if cop, park if stressed, mansion if VIP, work if focused).';

        const interaction = await createInteractionWithRetry(() =>
          ai.interactions.create({
            model: 'gemini-4-hydrogen',
            system_instruction: systemInstruction,
            input: `${citizenBio}\n\nDecide your next autonomous thought, mood, short activity label (under 48 chars), destination, and 1 concise personal memory.`,
            generation_config: { thinking_level: 'low' },
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  thought: { type: 'string', description: 'Short first-person inner thought under 120 chars.' },
                  mood: { type: 'string', enum: [...ALLOWED_MOODS] },
                  activity: { type: 'string', description: 'Short present-participle activity under 48 chars.' },
                  destination: { type: 'string', enum: [...ALLOWED_DESTINATIONS] },
                  memory: { type: 'string', description: 'Concise 1-line personal memory under 90 chars.' },
                },
                required: ['thought', 'mood', 'activity', 'destination', 'memory'],
              },
            },
          })
        );

        const rawJson = interaction.output_text?.trim();
        if (!rawJson) {
          res.status(502).json({ error: 'Gemini returned an empty brain response.' });
          return;
        }

        const parsed = JSON.parse(rawJson);
        res.json({
          mode: 'think',
          thought: cleanStr(parsed.thought, 150, 'Taking in the busy sights of Live City.'),
          mood: ALLOWED_MOODS.includes(parsed.mood) ? parsed.mood : 'Focused',
          activity: cleanStr(parsed.activity, 54, 'Exploring Live City'),
          destination: ALLOWED_DESTINATIONS.includes(parsed.destination) ? parsed.destination : 'avenue',
          memory: cleanStr(parsed.memory, 110, 'Strolled through Live City.'),
        });
        return;
      }

      // mode === 'chat'
      const userMessage = cleanStr(body.userMessage, 300);
      if (!userMessage) {
        res.status(400).json({ error: 'Please type a message to talk to this citizen.' });
        return;
      }

      const chatSystem =
        'You are the individual Gemini-powered brain of a 3D resident in "LIVE CITY BUILD". ' +
        'The Mayor/player is speaking directly to you. Reply warmly or sharply in character (1-2 short sentences, max 200 chars, natural English or light Hinglish). ' +
        'Reference your real job, bank balance, illness, mate, or city news when relevant. Also decide your updated mood, next destination, and a 1-line memory of this chat.';

      const interaction = await createInteractionWithRetry(() =>
        ai.interactions.create({
          model: 'gemini-4-hydrogen',
          system_instruction: chatSystem,
          input: `${citizenBio}\n\nMayor says to you: "${userMessage}"\n\nRespond in character as JSON.`,
          generation_config: { thinking_level: 'low' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                reply: { type: 'string', description: 'In-character spoken reply to the Mayor, max 200 chars.' },
                mood: { type: 'string', enum: [...ALLOWED_MOODS] },
                activity: { type: 'string', description: 'Short activity label under 48 chars.' },
                destination: { type: 'string', enum: [...ALLOWED_DESTINATIONS] },
                memory: { type: 'string', description: 'Short memory of talking to the Mayor, max 90 chars.' },
              },
              required: ['reply', 'mood', 'activity', 'destination', 'memory'],
            },
          },
        })
      );

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Gemini returned an empty reply.' });
        return;
      }

      const parsed = JSON.parse(rawJson);
      res.json({
        mode: 'chat',
        reply: cleanStr(parsed.reply, 240, 'Namaste Mayor! Good to see you around the city.'),
        mood: ALLOWED_MOODS.includes(parsed.mood) ? parsed.mood : 'Happy',
        activity: cleanStr(parsed.activity, 54, 'Chatting with the Mayor'),
        destination: ALLOWED_DESTINATIONS.includes(parsed.destination) ? parsed.destination : 'avenue',
        memory: cleanStr(parsed.memory, 110, `Chatted with Mayor about "${userMessage.slice(0, 40)}"`),
      });
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      const message =
        err instanceof Error ? err.message : 'Unexpected error calling Gemini API.';
      const httpStatus = status && status >= 400 && status < 600 ? status : 500;
      res.status(httpStatus).json({ error: message });
    }
  });

  const httpServer = createServer(app);

  // Vite middleware in dev; static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`LIVE CITY BUILD server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
