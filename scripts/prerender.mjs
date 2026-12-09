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
    breadcrumbName: 'Home',
    changefreq: 'weekly',
    priority: '1.0',
    title: 'SRT Universal School, Sathyamangalam | Best School in Sathyamangalam · Admissions Open',
    description:
      'SRT Universal School in Sathyamangalam, Erode, Tamil Nadu (Est. 1999) offers English-medium Nursery / Pre-KG to Class 12 education with smart classrooms, Atal Tinkering Lab, residential boarding, and online admissions.',
    images: [
      {
        loc: `${CANONICAL_BASE}/assets/images/hero_campus_main_1794568487684.jpg`,
        title: 'SRT Universal School Main Campus, Sathyamangalam'
      },
      {
        loc: `${CANONICAL_BASE}/assets/images/hero_smart_classroom_1794568487956.jpg`,
        title: 'Digital Smart Classrooms at SRT Universal School'
      }
    ]
  },
  {
    route: '/admissions',
    breadcrumbName: 'Admissions 2026–2027',
    changefreq: 'weekly',
    priority: '0.9',
    title: 'Admissions Open 2026–2027 | SRT Universal School, Sathyamangalam',
    description:
      'Apply online for Nursery / Pre-KG to Class 12 admissions at SRT Universal School, Sathyamangalam. View admission steps, eligibility criteria, required documents, and download the prospectus & application form.'
  },
  {
    route: '/apply',
    breadcrumbName: 'Apply Online',
    changefreq: 'weekly',
    priority: '0.9',
    title: 'Online Student Admission Application | SRT Universal School, Sathyamangalam',
    description:
      'Submit your online student admission registration form for Nursery / Pre-KG to Class 12 at SRT Universal School, Sathyamangalam, Erode District.'
  },
  {
    route: '/alumni',
    breadcrumbName: 'Alumni & Toppers',
    changefreq: 'weekly',
    priority: '0.9',
    title: 'Alumni of SRTians & Recent 5 Years Toppers | SRT Universal School, Sathyamangalam',
    description:
      'Explore Doctors of SRT, Engineers of SRT, and Recent 5 Years Class 10 & Class 12 Board Exam Toppers from SRT Universal School, Sathyamangalam.'
  },
  {
    route: '/gallery',
    breadcrumbName: 'Campus Gallery',
    changefreq: 'weekly',
    priority: '0.85',
    title: 'Campus Photo Gallery & Events | SRT Universal School, Sathyamangalam',
    description:
      'View campus photos, Annual Day celebrations, Sports Day highlights, Atal Tinkering Lab exhibitions, and upcoming school events at SRT Universal School, Sathyamangalam.',
    images: [
      {
        loc: `${CANONICAL_BASE}/assets/images/sports_athletics_complex_1794568490686.jpg`,
        title: 'Outdoor Sports and Athletics Complex at SRT Universal School'
      }
    ]
  },
  {
    route: '/facilities',
    breadcrumbName: 'Academics & Facilities',
    changefreq: 'monthly',
    priority: '0.85',
    title: 'Academics & Campus Facilities | SRT Universal School, Sathyamangalam',
    description:
      'Explore digital smart classrooms, Atal Tinkering Lab, science & computer labs, reading library, residential boarding homes, and outdoor sports facilities at SRT Universal School, Sathyamangalam.',
    images: [
      {
        loc: `${CANONICAL_BASE}/assets/images/science_robotics_lab_1794568491080.jpg`,
        title: 'Atal Tinkering Lab and STEM Robotics Center at SRT Universal School'
      }
    ]
  },
  {
    route: '/about',
    breadcrumbName: 'About Us',
    changefreq: 'monthly',
    priority: '0.8',
    title: 'About Us & Campus Showcase | SRT Universal School, Sathyamangalam',
    description:
      'Learn about SRT Universal Matriculation Higher Secondary School (Est. 1999, UDISE: 33101601003) in Sathyamangalam, Erode District, our vision, campus showcase tour, and holistic day-cum-residential education.'
  },
  {
    route: '/contact',
    breadcrumbName: 'Contact Us',
    changefreq: 'monthly',
    priority: '0.8',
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

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildBreadcrumbScript(route, breadcrumbName) {
  if (route === '/') return '';
  const breadcrumbJson = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${CANONICAL_BASE}/`
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: breadcrumbName,
        item: `${CANONICAL_BASE}${route}`
      }
    ]
  };
  return `    <script type="application/ld+json">${JSON.stringify(breadcrumbJson)}</script>\n`;
}

function applyRouteHead(
  templateHtml,
  { route, breadcrumbName = '', title, description, noindex = false }
) {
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
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/>/i,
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
  } else {
    if (route === '/apply' || route === '/alumni') {
      html = html.replace(/<link\s+rel="preload"[^>]*as="image"[^>]*>\s*/gi, '');
    }
    if (route !== '/' && breadcrumbName) {
      html = html.replace('</head>', `${buildBreadcrumbScript(route, breadcrumbName)}  </head>`);
    }
  }

  return html;
}

function buildSitemapXml(routes, lastmodDate) {
  const entries = routes
    .map((r) => {
      const loc = r.route === '/' ? `${CANONICAL_BASE}/` : `${CANONICAL_BASE}${r.route}`;
      const imageTags = (r.images || [])
        .map(
          (img) => `    <image:image>
      <image:loc>${escapeXml(img.loc)}</image:loc>
      <image:title>${escapeXml(img.title)}</image:title>
    </image:image>`
        )
        .join('\n');
      return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${lastmodDate}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>${imageTags ? `\n${imageTags}` : ''}
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
>
${entries}
</urlset>
`;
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
  const templateHtml = await fs.readFile(path.join(DIST_DIR, 'index.html'), 'utf8');

  for (const routeMeta of PUBLIC_ROUTES) {
    const appHtml = render(routeMeta.route);
    if (!appHtml || (!appHtml.includes('<main') && !appHtml.includes('<form') && !appHtml.includes('id="page-adm'))) {
      throw new Error(`[prerender] Rendered SSR HTML for ${routeMeta.route} was empty.`);
    }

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

  // Keep /admin strictly client-only (empty #root + noindex + strip unused preloads)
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

  // Write fresh dist/sitemap.xml with build date
  const today = new Date().toISOString().slice(0, 10);
  const sitemapXml = buildSitemapXml(PUBLIC_ROUTES, today);
  await fs.writeFile(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  await fs.writeFile(path.join(ROOT_DIR, 'public', 'sitemap.xml'), sitemapXml, 'utf8');
  console.log(`[prerender] Updated sitemap.xml (${PUBLIC_ROUTES.length} URLs, lastmod=${today})`);

  await fs.rm(SSR_DIR, { recursive: true, force: true });
  console.log('[prerender] Static prerendering complete.');
}

runPrerender().catch((err) => {
  console.error(err);
  process.exit(1);
});
