import { parseGoogleMapsInput } from '../src/utils/schoolUtils.ts';

export default async function handler(req: any, res: any) {
  const rawUrl = String(req.query?.url || '').trim();
  if (!rawUrl) {
    res.status(400).json({ error: 'Missing url parameter' });
    return;
  }

  try {
    let currentUrl = rawUrl;

    // Follow up to 3 redirect hops manually for shortened Google Maps links
    if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(currentUrl)) {
      for (let hop = 0; hop < 3; hop++) {
        const response = await fetch(currentUrl, {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
        });

        const locationHeader = response.headers.get('location');
        if (!locationHeader) {
          break;
        }

        const nextUrl = new URL(locationHeader, currentUrl).toString();

        if (nextUrl.includes('google.com/sorry') && nextUrl.includes('continue=')) {
          try {
            const sorryObj = new URL(nextUrl);
            const cont = sorryObj.searchParams.get('continue');
            if (cont) {
              currentUrl = decodeURIComponent(cont);
            }
          } catch {
            // keep currentUrl
          }
          break;
        }

        currentUrl = nextUrl;

        if (currentUrl.includes('/maps/place/') || /@-?\d+\.\d+,-?\d+\.\d+/.test(currentUrl)) {
          break;
        }
      }
    }

    const parsed = parseGoogleMapsInput(currentUrl);
    res.status(200).json({
      originalUrl: rawUrl,
      expandedUrl: currentUrl,
      embedUrl: parsed.embedUrl,
      shareUrl: rawUrl.startsWith('http') ? rawUrl : parsed.shareUrl,
      label: parsed.label,
      coordinates: parsed.coordinates || null,
    });
  } catch {
    const fallback = parseGoogleMapsInput(rawUrl);
    res.status(200).json({
      originalUrl: rawUrl,
      expandedUrl: rawUrl,
      embedUrl: fallback.embedUrl,
      shareUrl: fallback.shareUrl,
      label: fallback.label,
      coordinates: fallback.coordinates || null,
    });
  }
}
