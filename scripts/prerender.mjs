import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const ROOT_DIR = process.cwd();
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const SSR_DIR = path.join(ROOT_DIR, '.ssr-dist');
const CANONICAL_BASE = 'https://www.srtsathy.in';

const PUBLIC_ROUTES = [
  {
    route: '/',
    title: 'SRT Universal School, Sathyamangalam | Best School in Sathyamangalam · Admissions Open',
    description:
      'SRT Universal School in Sathyamangalam, Erode, Tamil Nadu (Est. 1999) offers English-medium Nursery / Pre-KG to Class 12 education with smart classrooms, Atal Tinkering Lab, residential boarding, and online admissions.'
  },
  {
    route: '/about',
    title: 'About Us & Correspondent Message | SRT Universal School, Sathyamangalam',
    description:
      'Learn about SRT Universal Matriculation Higher Secondary School (Est. 1999, UDISE: 33101601003) in Sathyamangalam, Erode District, our vision, Correspondent PRANAV.J, and holistic day-cum-residential education.'
  },
  {
    route: '/admissions',
    title: 'Admissions Open 2026–2027 | SRT Universal School, Sathyamangalam',
    description:
      'Apply online for Nursery / Pre-KG to Class 12 admissions at SRT Universal School, Sathyamangalam. View admission steps, eligibility criteria, required documents, and download the prospectus & application form.'
  },
  {
    route: '/facilities',
    title: 'Academics & Campus Facilities | SRT Universal School, Sathyamangalam',
    description:
      'Explore digital smart classrooms, Atal Tinkering Lab, science & computer labs, reading library, residential boarding homes, and outdoor sports facilities at SRT Universal School, Sathyamangalam.'
  },
  {
    route: '/gallery',
    title: 'Campus Photo Gallery & Events | SRT Universal School, Sathyamangalam',
    description:
      'View campus photos, Annual Day celebrations, Sports Day highlights, Atal Tinkering Lab exhibitions, and upcoming school events at SRT Universal School, Sathyamangalam.'
  },
  {
    route: '/contact',
    title: 'Contact Us & Campus Location | SRT Universal School, Sathyamangalam',
    description:
      'Contact SRT Universal School at SRT Gardens, SH-15, Mettupalayam Road, Sathyamangalam, Erode District, Tamil Nadu 638402. Call +91 94433 23000 or send an admission enquiry online.'
  }
];

function escapeHtmlAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function applyRouteHead(templateHtml, { route, title, description, noindex = false }) {
  const canonicalUrl = route === '/' ? `${CANONICAL_BASE}/` : `${CANONICAL_BASE}${route}`;
  const safeTitle = escapeHtmlAttr(title);
  const safeDesc = escapeHtmlAttr(description);

  let html = templateHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/i,
    `<link rel="canonical" href="${canonicalUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:url" content="${canonicalUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  if (noindex) {
    html = html.replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/i,
      `<meta name="robots" content="noindex, nofollow" />`
    );
    html = html.replace(
      /<meta\s+name="googlebot"\s+content="[^"]*"\s*\/>/i,
      `<meta name="googlebot" content="noindex, nofollow" />`
    );
    html = html.replace(/<link\s+rel="preload"[^>]*as="image"[^>]*>\s*/gi, '');
  }

  return html;
}

async function runPrerender() {
  console.log('[prerender] Building SSR entry...');
  await build({
    root: ROOT_DIR,
    logLevel: 'silent',
    build: {
      ssr: path.join(ROOT_DIR, 'src', 'entry-server.tsx'),
      outDir: SSR_DIR,
      emptyOutDir: true
    }
  });

  const entryPath = path.join(SSR_DIR, 'entry-server.js');
  const { render } = await import(pathToFileURL(entryPath).href);
  const appHtml = render();

  if (!appHtml || !appHtml.includes('<main')) {
    throw new Error('[prerender] Rendered SSR HTML was empty or missing <main>.');
  }

  const templateHtml = await fs.readFile(path.join(DIST_DIR, 'index.html'), 'utf8');

  for (const routeMeta of PUBLIC_ROUTES) {
    let outHtml = applyRouteHead(templateHtml, routeMeta);
    outHtml = outHtml.replace(
      /<div\s+id="root"([^>]*)><\/div>/i,
      `<div id="root"$1>${appHtml}</div>`
    );

    const outFile =
      routeMeta.route === '/'
        ? path.join(DIST_DIR, 'index.html')
        : path.join(DIST_DIR, routeMeta.route.slice(1), 'index.html');

    await fs.mkdir(path.dirname(outFile), { recursive: true });
    await fs.writeFile(outFile, outHtml, 'utf8');
    console.log(`[prerender] Wrote ${path.relative(ROOT_DIR, outFile)}`);
  }

  // Keep /admin strictly client-only (empty #root + noindex)
  const adminHtml = applyRouteHead(templateHtml, {
    route: '/admin',
    title: 'Admin Control Center | SRT Universal School',
    description: 'SRT Universal School Administration Portal.',
    noindex: true
  });
  const adminOutFile = path.join(DIST_DIR, 'admin', 'index.html');
  await fs.mkdir(path.dirname(adminOutFile), { recursive: true });
  await fs.writeFile(adminOutFile, adminHtml, 'utf8');
  console.log(`[prerender] Wrote ${path.relative(ROOT_DIR, adminOutFile)} (client-only)`);

  await fs.rm(SSR_DIR, { recursive: true, force: true });
  console.log('[prerender] Static prerendering complete.');
}

runPrerender().catch((err) => {
  console.error(err);
  process.exit(1);
});
