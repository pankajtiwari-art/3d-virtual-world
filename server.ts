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
  'city_station',
  'village_station',
  'village_chaupal',
  'kisan_mandi',
  'farmlands',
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

const ALLOWED_ACTIONS = [
  'working',
  'farming',
  'commuting_train',
  'socializing',
  'shopping',
  'resting',
  'patrolling',
  'roaming',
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

const BRAIN_MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'] as const;

async function createInteractionWithFallback<T>(
  fn: (model: (typeof BRAIN_MODELS)[number]) => Promise<T>
): Promise<T> {
  let lastErr: unknown = null;
  for (const model of BRAIN_MODELS) {
    try {
      return await fn(model);
    } catch (err: unknown) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      if (status && status >= 500 && status < 600) {
        await new Promise((r) => setTimeout(r, 350));
        try {
          return await fn(model);
        } catch (retryErr: unknown) {
          lastErr = retryErr;
        }
      }
      // On 429 rate-limit or unavailable model, automatically try the next model alias
      if (status === 429 || status === 404 || status === 503) {
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '96kb' }));

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  // Multi-Citizen Autonomous Free-Will & CityGram Social Pulse Endpoint
  app.post('/api/world-pulse', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || !Array.isArray(body.citizens) || body.citizens.length === 0) {
      res.status(400).json({ error: 'citizens array (1-4 residents) is required.' });
      return;
    }

    const rawCitizens = body.citizens.slice(0, 4);
    const validIds = new Set<string>();
    const citizenLines: string[] = [];

    for (const rc of rawCitizens) {
      if (!rc || typeof rc !== 'object' || typeof rc.id !== 'string') continue;
      const cid = cleanStr(rc.id, 48);
      if (!cid) continue;
      validIds.add(cid);
      const name = cleanStr(rc.displayName || rc.username, 48, 'Citizen');
      const handle = cleanStr(rc.username, 36, '@citizen');
      const job = cleanStr(rc.jobTitle, 64, 'Resident');
      const region = rc.region === 'village' || rc.region === 'farmland' ? 'Kisanpur Village/Farmlands' : 'Live City (Shahar)';
      const personality = cleanStr(rc.personality, 120, 'Observant resident');
      const mood = cleanStr(rc.mood, 24, 'Happy');
      const bal = typeof rc.bankBalance === 'number' ? Math.max(0, Math.round(rc.bankBalance)) : 0;
      const illness = cleanStr(rc.illness, 40, 'Healthy');
      const zone = cleanStr(rc.zone, 64, region);
      const mems = cleanMemories(rc.memories).slice(0, 2).join('; ');
      citizenLines.push(
        `[id=${cid}] ${name} (${handle}) | Job: ${job}${rc.isEvil ? ' (Underworld)' : ''}${rc.isVip ? ' (VIP Founder)' : ''} | Home Region: ${region} | Now at: ${zone} | Balance: ₹${bal.toLocaleString('en-IN')} | Health: ${illness} | Mood: ${mood} | Personality: ${personality}${mems ? ` | Recent: ${mems}` : ''}`
      );
    }

    if (validIds.size === 0) {
      res.status(400).json({ error: 'No valid citizen objects provided.' });
      return;
    }

    const rawPosts = Array.isArray(body.recentPosts) ? body.recentPosts.slice(0, 5) : [];
    const validPostIds = new Set<string>();
    const postLines: string[] = [];
    for (const rp of rawPosts) {
      if (!rp || typeof rp !== 'object' || typeof rp.id !== 'string') continue;
      const pid = cleanStr(rp.id, 48);
      if (!pid) continue;
      validPostIds.add(pid);
      postLines.push(
        `[postId=${pid}] ${cleanStr(rp.authorUsername, 32)} (${cleanStr(rp.authorJobTitle, 40)}): "${cleanStr(rp.text, 160)}"`
      );
    }

    const rawCtx = body.cityContext && typeof body.cityContext === 'object' ? body.cityContext : {};
    const weather = cleanStr(rawCtx.weather, 16, 'clear');
    const timeOfDay = rawCtx.isNight ? 'Nighttime' : 'Daytime';
    const population = typeof rawCtx.population === 'number' ? Math.max(1, Math.round(rawCtx.population)) : 24;
    const recentNews = Array.isArray(rawCtx.recentNews)
      ? rawCtx.recentNews.slice(0, 4).map((n: unknown) => cleanStr(n, 120)).filter(Boolean)
      : [];

    const systemInstruction =
      'You simulate TRUE INDIVIDUAL FREE WILL for residents of the open-world 3D Indian simulator "LIVE CITY BUILD" containing two distinct worlds: urban Live City (Shahar) and rural Kisanpur Village + 6 Farmlands (Gaon), connected by 3 highways and an Intercity Express Train stopping at City Central Junction & Kisanpur Gram Station. ' +
      'For EACH citizen provided, generate an authentic, independent decision matching their exact job, home region, health, bank balance, and personality. ' +
      'Farmers naturally tend farmlands, bring crops to kisan_mandi, or ride the train from village_station to Live City. City dwellers work their jobs, socialize, visit bank/hospital/park, or ride the train from city_station to Kisanpur Village! ' +
      'Also simulate their in-world social network "CityGram": at least 1 citizen in the batch should publish a vivid, natural socialPost (under 180 chars, natural English or light Hinglish), and at least 1 other citizen should write a genuine replyText to one of the recent CityGram postIds so residents actually talk to each other! ' +
      'Keep every thought under 115 chars and every activity label under 48 chars.';

    const prompt = [
      `World State: ${timeOfDay}, Weather: ${weather}, Population: ${population}.`,
      recentNews.length > 0 ? `Recent Headlines: ${recentNews.join(' | ')}` : '',
      postLines.length > 0 ? `Current CityGram Feed (citizens can reply to these postIds):\n${postLines.join('\n')}` : 'CityGram Feed: Quiet right now.',
      `Citizens exercising Free Will right now:\n${citizenLines.join('\n')}`,
      'Return JSON with a "decisions" array containing exactly 1 unique decision per citizen id listed above.',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const interaction = await createInteractionWithFallback((model) =>
        ai.interactions.create({
          model,
          system_instruction: systemInstruction,
          input: prompt,
          generation_config: { thinking_level: 'low' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                decisions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      citizenId: { type: 'string' },
                      thought: { type: 'string' },
                      mood: { type: 'string', enum: [...ALLOWED_MOODS] },
                      activity: { type: 'string' },
                      destination: { type: 'string', enum: [...ALLOWED_DESTINATIONS] },
                      actionKind: { type: 'string', enum: [...ALLOWED_ACTIONS] },
                      memory: { type: 'string' },
                      socialPost: { type: 'string', description: 'Optional new CityGram post, or empty string if not posting now.' },
                      replyToPostId: { type: 'string', description: 'Optional existing postId from CityGram feed to reply to, or empty string.' },
                      replyText: { type: 'string', description: 'Optional in-character comment replying to replyToPostId, or empty string.' },
                    },
                    required: ['citizenId', 'thought', 'mood', 'activity', 'destination', 'actionKind', 'memory'],
                  },
                },
              },
              required: ['decisions'],
            },
          },
        })
      );

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Gemini returned an empty world pulse.' });
        return;
      }

      const parsed = JSON.parse(rawJson);
      const list = Array.isArray(parsed.decisions) ? parsed.decisions : [];
      const sanitized = list
        .filter((d: unknown): d is Record<string, unknown> => Boolean(d && typeof d === 'object' && validIds.has(String((d as Record<string, unknown>).citizenId))))
        .map((d: Record<string, unknown>) => {
          const replyTo = typeof d.replyToPostId === 'string' && validPostIds.has(d.replyToPostId) ? d.replyToPostId : null;
          const replyText = replyTo ? cleanStr(d.replyText, 180) : '';
          const socialPost = cleanStr(d.socialPost, 220);
          return {
            citizenId: String(d.citizenId),
            thought: cleanStr(d.thought, 140, 'Enjoying life across Live City and Kisanpur.'),
            mood: ALLOWED_MOODS.includes(d.mood as (typeof ALLOWED_MOODS)[number]) ? d.mood : 'Happy',
            activity: cleanStr(d.activity, 52, 'Exploring the world'),
            destination: ALLOWED_DESTINATIONS.includes(d.destination as (typeof ALLOWED_DESTINATIONS)[number])
              ? d.destination
              : 'work',
            actionKind: ALLOWED_ACTIONS.includes(d.actionKind as (typeof ALLOWED_ACTIONS)[number])
              ? d.actionKind
              : 'working',
            memory: cleanStr(d.memory, 100, 'Made an independent decision today.'),
            socialPost: socialPost.length > 5 ? socialPost : null,
            replyToPostId: replyTo && replyText.length > 2 ? replyTo : null,
            replyText: replyTo && replyText.length > 2 ? replyText : null,
          };
        });

      res.json({ decisions: sanitized });
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      const message = err instanceof Error ? err.message : 'Unexpected error calling Gemini World Pulse.';
      const httpStatus = status && status >= 400 && status < 600 ? status : 500;
      res.status(httpStatus).json({ error: message });
    }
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
    const personality = cleanStr(rawCitizen.personality, 140, 'Curious, observant resident');
    const currentMood = cleanStr(rawCitizen.mood, 32, 'Happy');
    const currentZone = cleanStr(rawCitizen.zone, 64, 'Live City');
    const memories = cleanMemories(rawCitizen.memories);

    const rawCtx = body.cityContext && typeof body.cityContext === 'object' ? body.cityContext : {};
    const weather = cleanStr(rawCtx.weather, 16, 'clear');
    const timeOfDay = rawCtx.isNight ? 'Nighttime (lamps glowing)' : 'Daytime';
    const population = typeof rawCtx.population === 'number' ? Math.max(0, Math.round(rawCtx.population)) : 24;
    const recentNews = Array.isArray(rawCtx.recentNews)
      ? rawCtx.recentNews.slice(0, 4).map((n: unknown) => cleanStr(n, 140)).filter(Boolean)
      : [];

    const citizenBio = [
      `Identity: ${name} (${username}), ${gender}${isVip ? ', VIP Founder living in Tiwari Grand Mansion' : ''}.`,
      `Profession: ${jobTitle} [${jobCategory}]${isEvil ? ' (Underworld criminal role)' : ''}.`,
      `Personality: ${personality}. Current Mood: ${currentMood}.`,
      `Finances: ${hasBankAccount ? `₹${bankBalance.toLocaleString('en-IN')} in City Bank` : 'No bank account yet'}.`,
      `Health: ${illness}. Mate/Partner: ${mateName}. Current Location: ${currentZone}.`,
      `World Geography: Urban Live City (Shahar) & Rural Kisanpur Village + 6 Farmlands (Gaon), linked by 3 Express Highways & Intercity Rail (city_station <-> village_station).`,
      `Environment: ${timeOfDay}, Weather: ${weather}, Alive Population: ${population}.`,
      recentNews.length > 0 ? `Recent Headlines: ${recentNews.join(' | ')}` : '',
      memories.length > 0 ? `Personal Memories: ${memories.join(' ; ')}` : 'Personal Memories: Living freely in Live City & Kisanpur.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      if (mode === 'think') {
        const systemInstruction =
          'You are the autonomous free-will brain of one 3D resident in the open-world Indian simulator "LIVE CITY BUILD" (Live City + Kisanpur Village & Farmlands + Intercity Train + CityGram social media). ' +
          'Stay strictly in character with their exact job, finances, illness, personality, and region. ' +
          'Choose where you want to go next (including farmlands, kisan_mandi, village_chaupal, village_station, city_station, work, home, bank, hospital, park, police_station, media_house, mansion), and optionally write a vivid CityGram socialPost.';

        const interaction = await createInteractionWithFallback((model) =>
          ai.interactions.create({
            model,
            system_instruction: systemInstruction,
            input: `${citizenBio}\n\nExercise your free will: choose your next thought, mood, activity, actionKind, destination, memory, and an optional CityGram socialPost.`,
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
                  actionKind: { type: 'string', enum: [...ALLOWED_ACTIONS] },
                  destination: { type: 'string', enum: [...ALLOWED_DESTINATIONS] },
                  memory: { type: 'string', description: 'Concise 1-line personal memory under 90 chars.' },
                  socialPost: { type: 'string', description: 'Optional CityGram post under 180 chars, or empty string.' },
                },
                required: ['thought', 'mood', 'activity', 'actionKind', 'destination', 'memory'],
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
        const socialPost = cleanStr(parsed.socialPost, 220);
        res.json({
          mode: 'think',
          thought: cleanStr(parsed.thought, 150, 'Taking in the sights across Live City & Kisanpur.'),
          mood: ALLOWED_MOODS.includes(parsed.mood) ? parsed.mood : 'Focused',
          activity: cleanStr(parsed.activity, 54, 'Exploring the world'),
          actionKind: ALLOWED_ACTIONS.includes(parsed.actionKind) ? parsed.actionKind : 'working',
          destination: ALLOWED_DESTINATIONS.includes(parsed.destination) ? parsed.destination : 'work',
          memory: cleanStr(parsed.memory, 110, 'Made an autonomous plan today.'),
          socialPost: socialPost.length > 5 ? socialPost : null,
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
        'You are the individual Gemini-powered brain of a 3D resident in "LIVE CITY BUILD" (Live City + Kisanpur Village & Farmlands). ' +
        'The Mayor/player is speaking directly to you. Reply warmly or sharply in character (1-2 short sentences, max 200 chars, natural English or light Hinglish). ' +
        'Reference your real job, bank balance, illness, village/city life, train rides, or CityGram when relevant. Also decide your updated mood, next destination, and a 1-line memory of this chat.';

      const interaction = await createInteractionWithFallback((model) =>
        ai.interactions.create({
          model,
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
        reply: cleanStr(parsed.reply, 240, 'Namaste Mayor! Good to see you around the world.'),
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
