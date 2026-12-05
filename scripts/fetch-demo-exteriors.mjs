// Fetches openly licensed Wikimedia Commons exterior photographs for the academic demonstration
// and records source, creator and licence for each. Output is committed; this script only needs
// re-running to refresh or replace a photo.
//   node scripts/fetch-demo-exteriors.mjs [aircraft-id ...]
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const OUT_DIR = 'public/demo-media/exterior';
const MANIFEST = 'src/lib/demo-media-manifest.json';
const WIDTH = 1500;
const USER_AGENT = 'AltivelorAcademicDemo/1.0 (private academic demonstration; openly licensed media only)';
const ALLOWED = /^(CC BY(-SA)? [0-9.]+( [a-z]+)?|CC0.*|Public domain)$/i;

// matchLevel: exact = the depicted type is the catalog model; variant = same type family, noted in the caption.
const SELECTION = {
  'pc-12-ngx': ['Pilatus PC-12-47E NGX (N438TW, cn 2352) (2-15-2026).jpg', 'Pilatus PC-12 NGX', 'exact'],
  'phenom-300e': ['Embraer EMB-505 Phenom 300E (N356EE, cn 50500657) (10-20-2022).jpg', 'Embraer Phenom 300E', 'exact'],
  'citation-latitude': ['Cessna 680A Citation Latitude (N544QS, cn 680A0093) (2-19-2023).jpg', 'Cessna Citation Latitude', 'exact'],
  'challenger-3500': ['Bombardier BD-100-1A10 Challenger 3500 (N339CM, cn 20940) (3-18-2023).jpg', 'Bombardier Challenger 3500', 'exact'],
  g280: ['Gulfstream G280 (N300R, cn 2012) (1-12-2023).jpg', 'Gulfstream G280', 'exact'],
  g500: ['Gulfstream G500 (N399) at Wagga Wagga Airport.jpg', 'Gulfstream G500', 'exact'],
  g600: ['Gulfstream G600 N715VM IAD VA1.jpg', 'Gulfstream G600', 'exact'],
  g650er: ['Gulfstream 650ER N585GS FDK MD1.jpg', 'Gulfstream G650ER', 'exact'],
  g700: ['Gulfstream GVI-G700 G700 (N702GD, cn 87002) (10-20-2022).jpg', 'Gulfstream G700', 'exact'],
  g800: ['Gulfstream GVI-G800 G800 (N800G, cn 88001) (10-20-2022).jpg', 'Gulfstream G800', 'exact'],
  'global-7500': ['Bombardier BD-700-2A12 Global 7500 (9H-VIG, cn 70086) (1-19-2023).jpg', 'Bombardier Global 7500', 'exact'],
  'global-8000': ['FRBR 240726 Bombardier Global 8000 N100BD 01.jpg', 'Bombardier Global 8000', 'exact'],
  'falcon-8x': ['Dassault Falcon 8X (M-WAFA, cn 486) (1-19-2023).jpg', 'Dassault Falcon 8X', 'exact'],
  // falcon-10x intentionally has no photograph: the type is not yet delivered and the only open image is a dim scale-model exhibit.
  'king-air-360': ['Beechcraft B300 King Air 360 (N568RT, cn FL-1325) (4-9-2024).jpg', 'Beechcraft King Air 360', 'exact'],
  'king-air-260': ['Wettenhall Air Services (VH-YDQ) Beechcraft King Air 260 taxiing at Wagga Wagga Airport.jpg', 'Beechcraft King Air 260', 'exact'],
  'king-air-360er': ['Beechcraft 350ER Super King Air ‘N350ER’ (35676498112).jpg', 'Beechcraft King Air 350ER', 'variant'],
  'tbm-960': ['Daher TBM 960 (N960DH, cn 1468) (7-29-2023).jpg', 'Daher TBM 960', 'exact'],
  'vision-jet-sf50': ['Cirrus SF50 Vision Jet G2+ -ID unknown- (54478411005).jpg', 'Cirrus Vision Jet SF50 G2+', 'exact'],
  'piper-m600': ['Piper PA-46-600TP M600-SLS (N146PM, cn 4698146) (4-12-2024).jpg', 'Piper M600 SLS', 'exact'],
  'hondajet-elite-ii': ['HondaJet Elite II Aero Friedrichshafen 2025-0700.jpg', 'HondaJet Elite II', 'exact'],
  'citation-cj4-gen2': ['Cessna 525C CitationJet CJ4 (N482MP, cn 525C0406) (2-15-2025).jpg', 'Cessna Citation CJ4', 'exact'],
  'citation-xls-gen2': ['Avcon Jet Cessna Citation XLS+.jpg', 'Cessna Citation XLS+', 'exact'],
  'learjet-75-liberty': ['Bombardier Learjet 75 ‘G-USHA’.jpg', 'Learjet 75', 'exact'],
  'hawker-900xp': ['Hawker 900XP (N799AG, cn HA-0027) (2-17-2023).jpg', 'Hawker 900XP', 'exact'],
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const strip = (html = '') => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, ' ').trim();

async function fetchWithRetry(url, asBuffer = false) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (response.ok) return asBuffer ? Buffer.from(await response.arrayBuffer()) : response.json();
    if (response.status !== 429 && response.status < 500) throw new Error(`${response.status} for ${url}`);
    await sleep(6000 * (attempt + 1));
  }
  throw new Error(`gave up on ${url}`);
}

const wanted = process.argv.slice(2);
const existing = JSON.parse(await readFile(MANIFEST, 'utf8').catch(() => '{"entries":{}}'));
await mkdir(OUT_DIR, { recursive: true });

for (const [id, [file, depicts, matchLevel]] of Object.entries(SELECTION)) {
  if (wanted.length && !wanted.includes(id)) continue;
  const title = `File:${file}`;
  const query = new URLSearchParams({
    action: 'query', format: 'json', titles: title, prop: 'imageinfo',
    iiprop: 'url|size|extmetadata|mime', iiurlwidth: String(WIDTH),
  });
  const data = await fetchWithRetry(`https://commons.wikimedia.org/w/api.php?${query}`);
  const page = Object.values(data.query.pages)[0];
  const info = page.imageinfo?.[0];
  if (!info) throw new Error(`${id}: ${title} not found`);
  const meta = info.extmetadata ?? {};
  const license = strip(meta.LicenseShortName?.value);
  if (!ALLOWED.test(license) || info.mime !== 'image/jpeg') throw new Error(`${id}: unacceptable licence "${license}" / ${info.mime}`);

  const buffer = await fetchWithRetry(info.thumburl, true);
  await writeFile(`${OUT_DIR}/${id}.jpg`, buffer);
  existing.entries[id] = {
    file: `/demo-media/exterior/${id}.jpg`,
    depicts,
    matchLevel,
    title: page.title,
    sourceUrl: info.descriptionurl,
    creator: strip(meta.Artist?.value) || 'Unknown (see source page)',
    license,
    licenseUrl: strip(meta.LicenseUrl?.value) || null,
    attributionRequired: strip(meta.AttributionRequired?.value) !== 'false',
    modified: 'Resized and recompressed; no other changes',
    retrievedAt: new Date().toISOString().slice(0, 10),
  };
  console.log(`${id}: ${license} · ${existing.entries[id].creator.slice(0, 40)} · ${Math.round(buffer.length / 1024)} kB`);
  await sleep(2500);
}

existing.source = 'Wikimedia Commons';
existing.note = 'Academic demonstration media only. Openly licensed photographs; creators and licences recorded per entry.';
await writeFile(MANIFEST, `${JSON.stringify(existing, null, 2)}\n`);
