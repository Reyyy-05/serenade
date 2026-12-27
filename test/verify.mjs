import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.jpeg': 'image/jpeg',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8'
};

function runStaticChecks() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  const design = fs.readFileSync(path.join(ROOT, 'DESIGN.md'), 'utf8');

  for (const [name, content] of [
    ['index.html', html],
    ['styles.css', css],
    ['app.js', js],
    ['DESIGN.md', design]
  ]) {
    assert.ok(!content.includes('—'), `${name} must not contain em dash`);
    assert.ok(!content.includes('–'), `${name} must not contain en dash`);
    assert.ok(!content.includes(' -- '), `${name} must not contain spaced double hyphen`);
  }

  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<meta charset="utf-8">/i);
  assert.match(html, /<html lang="en">/);
  assert.ok(!html.includes('lang-switch'), 'Single-language English mode should omit ID/EN switcher');
  assert.ok(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1/i.test(html), 'Zoom must stay enabled');
  assert.match(
    html,
    /<img[^>]+src="assets\/serenade-cup-3d\.webp"[^>]+width="680"[^>]+height="965"[^>]+fetchpriority="high"/
  );
  assert.ok(!/<img[^>]+src="assets\/serenade-cup-3d\.webp"[^>]+loading="lazy"/.test(html));
  assert.ok(
    !/<script\b(?![^>]*\bdefer\b)(?![^>]*type="application\/ld\+json")(?![^>]*type="module")/i.test(html),
    'No blocking scripts in HTML'
  );

  // Verify KVART scroll choreography hooks exist in markup
  for (const hook of [
    'id="preloader"',
    'class="cup-stage"',
    'data-hero-letter',
    'data-words',
    'data-day',
    'data-day-track',
    'data-day-panel',
    'data-day-fill',
    'data-statement',
    'data-statement-text',
    'data-footer-letter',
    'vendor/gsap.min.js',
    'vendor/ScrollTrigger.min.js',
    'vendor/SplitText.min.js',
    'vendor/lenis.min.js',
    'cup3d.js'
  ]) {
    assert.ok(html.includes(hook), `Missing KVART scroll hook ${hook}`);
  }

  for (const landmark of ['<header', '<nav', '<main', '<footer']) {
    assert.ok(html.includes(landmark), `Missing semantic landmark ${landmark}`);
  }

  const h1Matches = html.match(/<h1\b/g) || [];
  assert.equal(h1Matches.length, 1, 'Document must contain exactly one <h1>');

  const headings = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  for (let i = 1; i < headings.length; i += 1) {
    assert.ok(
      headings[i] <= headings[i - 1] + 1,
      `Skipped heading level: h${headings[i - 1]} -> h${headings[i]}`
    );
  }

  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch, 'JSON-LD script must exist');
  const jsonLd = JSON.parse(ldMatch[1]);
  const cafeNode = jsonLd['@graph'].find((item) => item['@type'] === 'CafeOrCoffeeShop');
  const faqNode = jsonLd['@graph'].find((item) => item['@type'] === 'FAQPage');
  assert.ok(cafeNode, 'CafeOrCoffeeShop node required in JSON-LD');
  assert.equal(cafeNode.address.postalCode, '97593');
  assert.equal(cafeNode.aggregateRating.ratingValue, '4.4');
  assert.ok(faqNode && faqNode.mainEntity.length === 4, 'FAQPage with 4 questions required in JSON-LD');
  assert.ok(cafeNode.sameAs.includes('https://www.instagram.com/official.serenade/'));

  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const anchorLinks = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  for (const target of anchorLinks) {
    assert.ok(ids.has(target), `Anchor #${target} missing target id`);
  }

  const labels = new Set([...html.matchAll(/<label\b[^>]*for="([^"]+)"/g)].map((m) => m[1]));
  const controls = [...html.matchAll(/<(?:input|select|textarea)\b[^>]*id="([^"]+)"/g)].map((m) => m[1]);
  for (const controlId of controls) {
    assert.ok(labels.has(controlId), `Form control #${controlId} missing <label for="${controlId}">`);
  }

  const blankLinks = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)].map((m) => m[0]);
  assert.ok(blankLinks.length > 0);
  for (const tag of blankLinks) {
    assert.match(tag, /rel="[^"]*\bnoopener\b[^"]*\bnoreferrer\b[^"]*"/);
  }

  assert.match(css, /cursor:\s*pointer/);
  assert.ok(!/cursor:\s*none/.test(css), 'Never hide native OS cursor');
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important;/);
  assert.ok(!/outline:\s*(none|0)\b/.test(css), 'Never strip focus outline without replacement');

  for (const requiredFile of [
    'assets/serenade-mug.glb',
    'assets/serenade-cup-3d.webp',
    'cup3d.js',
    'vendor/three.module.min.js',
    'vendor/GLTFLoader.js',
    'vendor/BufferGeometryUtils.js',
    'vendor/gsap.min.js',
    'vendor/ScrollTrigger.min.js',
    'vendor/SplitText.min.js',
    'vendor/lenis.min.js',
    'robots.txt',
    'sitemap.xml',
    'manifest.webmanifest',
    'DESIGN.md'
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, requiredFile)), `Missing ${requiredFile}`);
  }
  const glbHead = fs.readFileSync(path.join(ROOT, 'assets/serenade-mug.glb')).subarray(0, 4).toString('ascii');
  assert.equal(glbHead, 'glTF', 'serenade-mug.glb must have valid glTF binary header');
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.lang, 'en');
  assert.equal(manifest.theme_color, '#0D0907');

  console.log('Static HTML/CSS/SEO/a11y assertions: PASS');
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const safeRel = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
      const filePath = path.join(ROOT, safeRel === '/' ? 'index.html' : safeRel);
      if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

async function runHttpServingChecks() {
  const { server, url } = await startStaticServer();
  try {
    const paths = [
      ['/', 'text/html'],
      ['/styles.css', 'text/css'],
      ['/app.js', 'text/javascript'],
      ['/cup3d.js', 'text/javascript'],
      ['/vendor/three.module.min.js', 'text/javascript'],
      ['/vendor/GLTFLoader.js', 'text/javascript'],
      ['/vendor/BufferGeometryUtils.js', 'text/javascript'],
      ['/vendor/gsap.min.js', 'text/javascript'],
      ['/vendor/ScrollTrigger.min.js', 'text/javascript'],
      ['/vendor/SplitText.min.js', 'text/javascript'],
      ['/vendor/lenis.min.js', 'text/javascript'],
      ['/assets/serenade-mug.glb', 'model/gltf-binary'],
      ['/assets/serenade-cup-3d.webp', 'image/webp'],
      ['/robots.txt', 'text/plain'],
      ['/sitemap.xml', 'application/xml'],
      ['/manifest.webmanifest', 'application/manifest+json']
    ];
    for (const [p, expectedType] of paths) {
      const res = await fetch(`${url}${p}`);
      assert.equal(res.status, 200, `Expected 200 for ${p}`);
      assert.ok((res.headers.get('content-type') || '').includes(expectedType), `Wrong MIME for ${p}`);
      const buf = await res.arrayBuffer();
      assert.ok(buf.byteLength > 0, `Empty response for ${p}`);
    }
    const missing = await fetch(`${url}/nonexistent-route`);
    assert.equal(missing.status, 404);
    console.log('Local HTTP serving checks: PASS');
  } finally {
    server.close();
  }
}

class MockClassList {
  constructor() {
    this.set = new Set();
  }
  add(...names) {
    names.forEach((n) => this.set.add(n));
  }
  remove(...names) {
    names.forEach((n) => this.set.delete(n));
  }
  contains(name) {
    return this.set.has(name);
  }
  toggle(name, force) {
    if (force === undefined) {
      if (this.set.has(name)) this.set.delete(name);
      else this.set.add(name);
      return this.set.has(name);
    }
    if (force) this.set.add(name);
    else this.set.delete(name);
    return force;
  }
}

class MockElement extends EventTarget {
  constructor(tagName, id = '', attrs = {}) {
    super();
    this.tagName = tagName.toUpperCase();
    this.id = id;
    this.attrs = { ...attrs };
    this.dataset = {};
    this.hidden = Boolean(attrs.hidden);
    this.textContent = '';
    this.innerHTML = '';
    this.value = '';
    this.placeholder = '';
    this.tabIndex = 0;
    this.style = {};
    this.complete = true;
    this.classList = new MockClassList();
    this._doc = null;
  }

  getAttribute(name) {
    return Object.prototype.hasOwnProperty.call(this.attrs, name) ? String(this.attrs[name]) : null;
  }

  setAttribute(name, value) {
    this.attrs[name] = String(value);
  }

  removeAttribute(name) {
    delete this.attrs[name];
  }

  getBoundingClientRect() {
    return { left: 0, top: 0, width: 600, height: 400 };
  }

  focus() {
    if (this._doc) this._doc.activeElement = this;
  }

  click() {
    this.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
  }

  querySelector() {
    return null;
  }

  querySelectorAll() {
    return [];
  }
}

async function runAppBehaviorTests() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

  const elementsById = new Map();
  const docTarget = new EventTarget();
  const winTarget = new EventTarget();
  const mockDocument = {
    documentElement: new MockElement('html', '', { lang: 'en' }),
    body: new MockElement('body', '', {}),
    title: '',
    activeElement: null,
    addEventListener: docTarget.addEventListener.bind(docTarget),
    dispatchEvent: docTarget.dispatchEvent.bind(docTarget),
    getElementById: (id) => elementsById.get(id) || null,
    querySelector: () => null,
    querySelectorAll: () => []
  };

  const makeEl = (tag, id = '', attrs = {}, text = '') => {
    const el = new MockElement(tag, id, attrs);
    el._doc = mockDocument;
    el.textContent = text;
    if (attrs['data-category']) el.dataset.category = attrs['data-category'];
    if (attrs['data-cat']) el.dataset.cat = attrs['data-cat'];
    if (attrs['data-keywords']) el.dataset.keywords = attrs['data-keywords'];
    if (id) elementsById.set(id, el);
    return el;
  };

  const preloader = makeEl('div', 'preloader', {});
  const preCount = makeEl('span', 'pre-count', {}, '000');
  makeEl('g', 'pre-level', {});
  const preWave = makeEl('path', 'pre-wave', {});

  const menuToggle = makeEl('button', 'menu-toggle', { 'aria-expanded': 'false' }, 'Menu');
  const drawerLink = makeEl('a', '', { href: '#menu' }, 'Menu');
  const mobileNav = makeEl('div', 'mobile-nav', { hidden: true });
  mobileNav.querySelectorAll = (sel) => (sel === 'a' ? [drawerLink] : []);

  const witClock = makeEl('span', 'wit-clock', {}, '');
  const navWitTime = makeEl('span', 'nav-wit-time', {}, '');
  makeEl('span', 'nav-open-dot', {}, '');

  makeEl('div', 'cup', {});
  makeEl('div', 'cup-intro', {});
  const heroCupImg = makeEl('img', 'hero-cup-3d', {});

  const tickerBand = makeEl('section', 'ticker-band', {});
  const marqueeToggle = makeEl('button', 'marquee-toggle', { 'aria-pressed': 'false' }, 'Pause Motion');

  const tabAll = makeEl('button', 'tab-all', { role: 'tab', 'aria-selected': 'true', 'data-category': 'all' }, 'All');
  const tabCoffee = makeEl('button', 'tab-coffee', { role: 'tab', 'aria-selected': 'false', 'data-category': 'coffee' }, 'Coffee');
  const tabNutmeg = makeEl('button', 'tab-nutmeg', { role: 'tab', 'aria-selected': 'false', 'data-category': 'nutmeg' }, 'Nutmeg & Tea');
  const tabBistro = makeEl('button', 'tab-bistro', { role: 'tab', 'aria-selected': 'false', 'data-category': 'bistro' }, 'Bistro & Bites');
  const tabs = [tabAll, tabCoffee, tabNutmeg, tabBistro];

  const menuPanel = makeEl('div', 'menu-panel', { 'aria-labelledby': 'tab-all' });
  const menuItems = [
    makeEl('li', '', { 'data-cat': 'coffee', 'data-keywords': 'caffe latte espresso' }, 'Caffe Latte'),
    makeEl('li', '', { 'data-cat': 'coffee', 'data-keywords': 'butterscotch coffee' }, 'Butterscotch Coffee'),
    makeEl('li', '', { 'data-cat': 'coffee', 'data-keywords': 'kopi neira' }, 'Kopi Neira'),
    makeEl('li', '', { 'data-cat': 'coffee', 'data-keywords': 'espresso black coffee' }, 'Espresso & Black Coffee'),
    makeEl('li', '', { 'data-cat': 'nutmeg', 'data-keywords': 'nutmeg creamy pala' }, 'Nutmeg Creamy'),
    makeEl('li', '', { 'data-cat': 'nutmeg', 'data-keywords': 'nutmeg float pala' }, 'Nutmeg Float'),
    makeEl('li', '', { 'data-cat': 'nutmeg', 'data-keywords': 'matcha green tea' }, 'Matcha'),
    makeEl('li', '', { 'data-cat': 'nutmeg', 'data-keywords': 'cinnamon tea' }, 'Cinnamon Tea'),
    makeEl('li', '', { 'data-cat': 'bistro', 'data-keywords': 'spaghetti aglio e olio prawns' }, 'Spaghetti Aglio e Olio (Prawns)'),
    makeEl('li', '', { 'data-cat': 'bistro', 'data-keywords': 'tuna fried rice nasi goreng' }, 'Tuna Fried Rice'),
    makeEl('li', '', { 'data-cat': 'bistro', 'data-keywords': 'chicken sambal matah' }, 'Chicken Sambal Matah'),
    makeEl('li', '', { 'data-cat': 'bistro', 'data-keywords': 'spicy sambal fried chicken' }, 'Spicy Sambal Fried Chicken'),
    makeEl('li', '', { 'data-cat': 'bistro', 'data-keywords': 'cheese ball croquettes' }, 'Cheese Ball Croquettes')
  ];
  const menuSearch = makeEl('input', 'menu-search', {}, '');
  const menuEmpty = makeEl('div', 'menu-empty', { hidden: true }, '');
  const menuResetBtn = makeEl('button', 'menu-reset-btn', {}, 'Show All Menu Items');

  const visitForm = makeEl('form', 'visit-form', {});
  const errorSummary = makeEl('div', 'error-summary', { hidden: true }, '');
  const visitorName = makeEl('input', 'visitor-name', {}, '');
  makeEl('p', 'visitor-name-error', { hidden: true }, '');
  const partySize = makeEl('input', 'party-size', {}, '');
  makeEl('p', 'party-size-error', { hidden: true }, '');
  const visitTime = makeEl('select', 'visit-time', {}, '');
  makeEl('p', 'visit-time-error', { hidden: true }, '');
  const visitNote = makeEl('textarea', 'visit-note', {}, '');
  const formSubmitBtn = makeEl('button', 'form-submit-btn', {}, 'Prepare Inquiry Message');
  const formLoading = makeEl('div', 'form-loading', { hidden: true }, '');
  const formResult = makeEl('div', 'form-result', { hidden: true }, '');
  const generatedMessage = makeEl('pre', 'generated-message', {}, '');
  const sendWaBtn = makeEl('a', 'send-wa-btn', { href: 'https://wa.me/6282199687709' }, 'Send via WhatsApp');
  const copyMsgBtn = makeEl('button', 'copy-msg-btn', {}, 'Copy Message');
  const copyStatus = makeEl('p', 'copy-status', {}, '');

  for (const id of elementsById.keys()) {
    assert.ok(html.includes(`id="${id}"`), `Mocked id #${id} must exist in index.html`);
  }

  mockDocument.querySelectorAll = (sel) => {
    if (sel === '.menu-tabs [role="tab"]') return tabs;
    if (sel === '#menu-list .menu-row') return menuItems;
    return [];
  };

  let copiedText = '';
  let clipboardFail = false;

  const mockWindow = {
    innerWidth: 1280,
    innerHeight: 800,
    matchMedia: (q) => ({ matches: q.includes('pointer: fine') }),
    addEventListener: winTarget.addEventListener.bind(winTarget),
    dispatchEvent: winTarget.dispatchEvent.bind(winTarget),
    requestAnimationFrame: (cb) => {
      cb();
      return 1;
    }
  };

  const sandbox = {
    document: mockDocument,
    window: mockWindow,
    navigator: {
      clipboard: {
        writeText: async (txt) => {
          if (clipboardFail) throw new Error('Denied');
          copiedText = txt;
        }
      }
    },
    Event,
    Intl,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Math,
    encodeURIComponent,
    setTimeout,
    clearTimeout,
    setInterval: () => 0
  };

  vm.runInNewContext(js, sandbox, { filename: 'app.js' });

  // Preloader generates wave path & gracefully hides without GSAP
  assert.ok((preWave.getAttribute('d') || '').startsWith('M0 0 Q'));
  assert.equal(preCount.textContent, '100');
  assert.equal(preloader.hidden, true);

  // Live WIT clock populated in English
  assert.ok(navWitTime.textContent.includes('WIT'));
  assert.ok(witClock.textContent.includes('Banda Neira'));

  // Pointer tilt updates cup image cleanly
  const moveEv = new Event('pointermove', { bubbles: true });
  moveEv.pointerType = 'mouse';
  moveEv.clientX = 960;
  moveEv.clientY = 200;
  mockWindow.dispatchEvent(moveEv);
  assert.ok(heroCupImg.style.transform.includes('rotateY'));
  assert.equal(mockDocument.body.classList.contains('cursor-visible'), true);

  // Mobile drawer open -> Escape closes + returns focus -> link click closes
  menuToggle.click();
  assert.equal(menuToggle.getAttribute('aria-expanded'), 'true');
  assert.equal(menuToggle.textContent, 'Close');
  assert.equal(mobileNav.hidden, false);
  const escEv = new Event('keydown', { bubbles: true });
  escEv.key = 'Escape';
  mockDocument.dispatchEvent(escEv);
  assert.equal(menuToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(menuToggle.textContent, 'Menu');
  assert.equal(mobileNav.hidden, true);
  assert.equal(mockDocument.activeElement, menuToggle);

  menuToggle.click();
  drawerLink.click();
  assert.equal(menuToggle.getAttribute('aria-expanded'), 'false');

  // Marquee Pause/Play toggle
  marqueeToggle.click();
  assert.equal(marqueeToggle.getAttribute('aria-pressed'), 'true');
  assert.equal(marqueeToggle.textContent, 'Resume Motion');
  assert.equal(tickerBand.classList.contains('is-paused'), true);
  marqueeToggle.click();
  assert.equal(marqueeToggle.getAttribute('aria-pressed'), 'false');
  assert.equal(marqueeToggle.textContent, 'Pause Motion');
  assert.equal(tickerBand.classList.contains('is-paused'), false);

  // Menu tabs (13 items) + ArrowRight + search + reset + 3D mug spin trigger
  const spinBefore = mockWindow.__SERENADE_STAGE.spin;
  tabCoffee.click();
  assert.equal(menuItems.filter((m) => !m.hidden).length, 4);
  assert.ok(mockWindow.__SERENADE_STAGE.spin > spinBefore, 'Switching menu tabs should spin 3D mug');
  const rightEv = new Event('keydown', { bubbles: true, cancelable: true });
  rightEv.key = 'ArrowRight';
  tabCoffee.dispatchEvent(rightEv);
  assert.equal(tabNutmeg.getAttribute('aria-selected'), 'true');
  assert.equal(menuPanel.getAttribute('aria-labelledby'), 'tab-nutmeg');
  assert.equal(menuItems.filter((m) => !m.hidden).length, 4);

  tabBistro.click();
  assert.equal(menuItems.filter((m) => !m.hidden).length, 5);

  tabAll.click();
  menuSearch.value = 'nutmeg';
  menuSearch.dispatchEvent(new Event('input', { bubbles: true }));
  assert.equal(menuItems.filter((m) => !m.hidden).length, 2);

  menuSearch.value = 'zzzznonexistent';
  menuSearch.dispatchEvent(new Event('input', { bubbles: true }));
  assert.equal(menuItems.filter((m) => !m.hidden).length, 0);
  assert.equal(menuEmpty.hidden, false);

  menuResetBtn.click();
  assert.equal(menuItems.filter((m) => !m.hidden).length, 13);
  assert.equal(menuEmpty.hidden, true);

  // Form validation -> loading -> result + WhatsApp href + clipboard success & error
  visitForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  assert.equal(errorSummary.hidden, false);
  assert.equal(visitorName.getAttribute('aria-invalid'), 'true');
  assert.equal(mockDocument.activeElement, visitorName);

  visitorName.value = 'Maya';
  partySize.value = '4';
  visitTime.value = '19:00 WIT';
  visitNote.value = 'Nutmeg Creamy and Prawn Spaghetti';
  visitForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  assert.equal(formLoading.hidden, false);
  assert.equal(formSubmitBtn.getAttribute('aria-busy'), 'true');

  await new Promise((r) => setTimeout(r, 220));
  assert.equal(formLoading.hidden, true);
  assert.equal(formResult.hidden, false);
  assert.ok(generatedMessage.textContent.includes('Maya'));
  assert.ok(generatedMessage.textContent.includes('Nutmeg Creamy'));
  assert.ok(sendWaBtn.getAttribute('href').includes('Maya'));

  copyMsgBtn.click();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(copiedText, generatedMessage.textContent);
  assert.ok(copyStatus.textContent.includes('Message copied'));

  clipboardFail = true;
  copyMsgBtn.click();
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(copyStatus.textContent.includes('Clipboard permission blocked'));

  console.log('Interactive DOM & app.js state checks: PASS');
}

runStaticChecks();
await runHttpServingChecks();
await runAppBehaviorTests();
