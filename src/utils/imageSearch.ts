export interface SuggestedImage {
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

async function searchWikimediaDirect(query: string): Promise<SuggestedImage[]> {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '12',
    gsrsearch: `${query} filetype:bitmap`,
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '640',
    format: 'json',
    origin: '*',
  });

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      headers: { Accept: 'application/json' },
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

      const rawTitle = (page.title ?? '')
        .replace(/^File:/i, '')
        .replace(/\.[^.]+$/, '')
        .replace(/_/g, ' ')
        .trim();
      const lowerTitle = rawTitle.toLowerCase();
      if (BANNED_TITLE_TERMS.some((term) => lowerTitle.includes(term))) continue;

      const width = info.width ?? 0;
      const height = info.height ?? 0;
      if (width < 320 || height < 240) continue;
      const ratio = width / height;
      if (ratio < 0.5 || ratio > 2.2) continue;

      const candidate = isSafeWikimediaUrl(info.thumburl) ? info.thumburl : info.url;
      if (!isSafeWikimediaUrl(candidate)) continue;

      results.push({
        id: String(page.pageid ?? candidate),
        url: candidate,
        thumbUrl: candidate,
        title: rawTitle.slice(0, 64) || query,
        credit: stripHtml(info.extmetadata?.Artist?.value).slice(0, 48) || 'Wikimedia Commons',
        license: stripHtml(info.extmetadata?.LicenseShortName?.value).slice(0, 32) || 'Commons license',
      });
    }

    return results;
  } finally {
    window.clearTimeout(timeout);
  }
}

async function tryServerSuggest(query: string, category: string): Promise<SuggestedImage[] | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch('/api/suggest-images', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, category }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const data = (await res.json()) as { images?: SuggestedImage[] };
    if (!Array.isArray(data.images) || data.images.length === 0) return null;
    return data.images;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Tries the server endpoint first (Gemini-refined queries when available),
 * and seamlessly falls back to direct browser Wikimedia Commons CORS search
 * so image suggestions work on static hosts like Vercel and inside Android APKs.
 */
export async function suggestProductImages(
  rawQuery: string,
  rawCategory = ''
): Promise<SuggestedImage[]> {
  const query = rawQuery.trim().slice(0, 80);
  const category = rawCategory.trim().slice(0, 40);

  const serverImages = await tryServerSuggest(query, category);
  if (serverImages && serverImages.length > 0) {
    return serverImages.slice(0, 6);
  }

  const seen = new Set<string>();
  const collected: SuggestedImage[] = [];
  const pushUnique = (items: SuggestedImage[]) => {
    for (const item of items) {
      if (seen.has(item.thumbUrl)) continue;
      seen.add(item.thumbUrl);
      collected.push(item);
      if (collected.length >= 6) break;
    }
  };

  const primary = await searchWikimediaDirect(query);
  pushUnique(primary);

  if (collected.length < 3) {
    const fallbackTerms: string[] = [];
    const words = query.split(/\s+/).filter((w) => w.length >= 2);
    if (words.length >= 2) {
      fallbackTerms.push(words.slice(0, 2).join(' '));
      fallbackTerms.push(words[words.length - 1]);
    } else if (category && category.toLowerCase() !== 'general') {
      fallbackTerms.push(`${query} ${category}`);
    }

    for (const term of fallbackTerms) {
      if (collected.length >= 6) break;
      const batch = await searchWikimediaDirect(term);
      pushUnique(batch);
    }
  }

  return collected;
}
