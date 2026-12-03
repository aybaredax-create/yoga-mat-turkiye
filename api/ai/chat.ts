import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  buildPlixieSystemInstruction,
  buildVerifiedPlixieReply,
} from '../../src/utils/plixieAdvisor.ts';

type ReqLike = IncomingMessage & { body?: unknown; method?: string };
type ResLike = ServerResponse & {
  status?: (code: number) => ResLike;
  json?: (body: unknown) => void;
};

async function readJsonBody(req: ReqLike): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > 2 * 1024 * 1024) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export default async function handler(req: ReqLike, res: ResLike) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Yalnızca POST istekleri desteklenmektedir.' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const history = Array.isArray(body.history) ? body.history : [];
    const mode = body.mode === 'fast' || body.mode === 'deep' ? body.mode : 'standard';

    if (!message) {
      sendJson(res, 400, { error: 'Lütfen bir mesaj yazın.' });
      return;
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      sendJson(res, 200, {
        reply: buildVerifiedPlixieReply(message),
        model: 'catalog-verified',
        mode,
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = buildPlixieSystemInstruction();

    const rawHistory = history
      .filter(
        (h): h is { role: 'user' | 'model'; text: string } =>
          Boolean(h) &&
          typeof h === 'object' &&
          ((h as { role?: unknown }).role === 'user' || (h as { role?: unknown }).role === 'model') &&
          typeof (h as { text?: unknown }).text === 'string' &&
          ((h as { text: string }).text.trim().length > 0)
      )
      .slice(-16);

    const cleanHistory: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
    for (const item of rawHistory) {
      const text = item.text.trim();
      if (cleanHistory.length === 0 && item.role !== 'user') continue;
      const prev = cleanHistory[cleanHistory.length - 1];
      if (prev && prev.role === item.role) {
        prev.parts[0].text += `\n${text}`;
      } else {
        cleanHistory.push({ role: item.role, parts: [{ text }] });
      }
    }
    if (cleanHistory.length > 0 && cleanHistory[cleanHistory.length - 1].role === 'user') {
      cleanHistory.pop();
    }

    const selectedModel = mode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

    const callModel = async (modelName: string, useThinking: boolean) => {
      const config: Record<string, unknown> = { systemInstruction };
      if (useThinking) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
      }
      const chat = ai.chats.create({
        model: modelName,
        config,
        history: cleanHistory,
      });
      return chat.sendMessage({ message });
    };

    try {
      let result;
      let usedModel = selectedModel;
      try {
        result = await callModel(selectedModel, mode === 'deep');
      } catch (primaryErr) {
        if (selectedModel !== 'gemini-3.1-flash-lite') {
          usedModel = 'gemini-3.1-flash-lite';
          result = await callModel(usedModel, false);
        } else {
          throw primaryErr;
        }
      }
      const reply = result.text || buildVerifiedPlixieReply(message);
      sendJson(res, 200, { reply, model: usedModel, mode });
    } catch (apiErr) {
      console.warn('[VERCEL PLIXIE GEMINI FALLBACK]', apiErr instanceof Error ? apiErr.message : apiErr);
      sendJson(res, 200, {
        reply: buildVerifiedPlixieReply(message),
        model: 'catalog-verified',
        mode,
      });
    }
  } catch (err) {
    console.error('[VERCEL /api/ai/chat ERROR]', err);
    sendJson(res, 500, { error: 'Mesaj işlenirken beklenmeyen bir hata oluştu.' });
  }
}
