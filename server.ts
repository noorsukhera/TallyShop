import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

interface SuggestedImage {
  id: string;
  url: string;
  thumbUrl: string;
  title: string;
  credit: string;
  license: string;
}

const BANNED_TITLE_TERMS = [
  'logo',
  'icon',
  'flag',
  'map',
  'diagram',
  'chart',
  'stamp',
  'seal',
  'coat of arms',
  'coat_of_arms',
  'signature',
  'manuscript',
  'book cover',
  'newspaper',
  'poster',
  'plaque',
  'grave',
  'statue',
  'drawing',
  'sketch',
  'cartoon',
  'screenshot',
  'svg',
];

function stripHtml(input: string | undefined): string {
  if (!input) return '';
  return input.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function isSafeWikimediaUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && parsed.hostname === 'upload.wikimedia.org';
  } catch {
    return false;
  }
}

async function refineSearchQueries(productName: string, category: string): Promise<string[]> {
  const fallback = [productName];
  if (!ai) return fallback;

  try {
    const prompt = [
      `Convert this shop product name into 3 short, clean English photo search queries for finding a clear real photograph of the product on Wikimedia Commons.`,
      `Avoid brand names, quantities, prices, or packaging numbers unless essential.`,
      `Product name: "${productName}"`,
      category ? `Category: "${category}"` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            queries: {
              type: 'array',
              items: { type: 'string' },
              description: 'Up to 3 concise English visual search phrases (1-4 words each).',
            },
          },
          required: ['queries'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as { queries?: unknown };
    if (!Array.isArray(parsed.queries)) return fallback;
    const cleaned = parsed.queries
      .filter((q): q is string => typeof q === 'string')
      .map((q) => q.trim().slice(0, 60))
      .filter((q) => q.length >= 2)
      .slice(0, 3);
    return cleaned.length > 0 ? cleaned : fallback;
  } catch {
    return fallback;
  }
}

interface WikimediaPage {
  pageid?: number;
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    width?: number;
    height?: number;
    mime?: string;
    extmetadata?: {
      Artist?: { value?: string };
      LicenseShortName?: { value?: string };
    };
  }>;
}

async function searchWikimediaImages(query: string): Promise<SuggestedImage[]> {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '10',
    gsrsearch: `${query} filetype:bitmap`,
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '640',
    format: 'json',
    origin: '*',
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      headers: {
        'User-Agent': 'TallyShop/1.0 (Product Image Suggestions; offline-first seller app)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { query?: { pages?: Record<string, WikimediaPage> } };
    const pages = Object.values(data.query?.pages ?? {});
    const results: SuggestedImage[] = [];

    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = info.mime ?? '';
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) continue;

      const rawTitle = (page.title ?? '').replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
      const lowerTitle = rawTitle.toLowerCase();
      if (BANNED_TITLE_TERMS.some((term) => lowerTitle.includes(term))) continue;

      const width = info.width ?? 0;
      const height = info.height ?? 0;
      if (width < 320 || height < 240) continue;
      const ratio = width / height;
      if (ratio < 0.5 || ratio > 2.2) continue;

      const candidateThumb = isSafeWikimediaUrl(info.thumburl) ? info.thumburl : info.url;
      const candidateFull = isSafeWikimediaUrl(info.thumburl) ? info.thumburl : info.url;
      if (!isSafeWikimediaUrl(candidateThumb) || !isSafeWikimediaUrl(candidateFull)) continue;

      results.push({
        id: String(page.pageid ?? candidateThumb),
        url: candidateFull,
        thumbUrl: candidateThumb,
        title: rawTitle.slice(0, 64) || query,
        credit: stripHtml(info.extmetadata?.Artist?.value).slice(0, 48) || 'Wikimedia Commons',
        license: stripHtml(info.extmetadata?.LicenseShortName?.value).slice(0, 32) || 'Commons license',
      });
    }

    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.post('/api/suggest-images', async (req, res) => {
    const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const rawCategory = typeof req.body?.category === 'string' ? req.body.category.trim() : '';

    if (rawQuery.length < 2) {
      res.status(400).json({ error: 'Enter at least 2 characters for the product name.' });
      return;
    }

    const query = rawQuery.slice(0, 80);
    const category = rawCategory.slice(0, 40);

    try {
      const searchQueries = await refineSearchQueries(query, category);
      const uniqueQueries = Array.from(new Set(searchQueries));

      const batches = await Promise.all(uniqueQueries.map((q) => searchWikimediaImages(q)));
      const seen = new Set<string>();
      const images: SuggestedImage[] = [];

      for (const batch of batches) {
        for (const item of batch) {
          if (seen.has(item.thumbUrl)) continue;
          seen.add(item.thumbUrl);
          images.push(item);
          if (images.length >= 6) break;
        }
        if (images.length >= 6) break;
      }

      // If refined queries returned nothing and differed from raw query, try raw query once
      if (images.length === 0 && !uniqueQueries.some((q) => q.toLowerCase() === query.toLowerCase())) {
        const fallbackBatch = await searchWikimediaImages(query);
        for (const item of fallbackBatch) {
          if (seen.has(item.thumbUrl)) continue;
          seen.add(item.thumbUrl);
          images.push(item);
          if (images.length >= 6) break;
        }
      }

      res.json({ images, queriesUsed: uniqueQueries });
    } catch {
      res.status(502).json({ error: 'Could not search online images right now. You can still upload a photo from your device.' });
    }
  });

  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: true,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`TallyShop server running on http://localhost:${PORT}`);
  });
}

startServer();
