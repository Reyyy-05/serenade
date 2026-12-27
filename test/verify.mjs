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
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8'
};

function runStaticChecks() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  const svg = fs.readFileSync(path.join(ROOT, 'assets/banda-dusk-illustration.svg'), 'utf8');
  const design = fs.readFileSync(path.join(ROOT, 'DESIGN.md'), 'utf8');
  const seoDoc = fs.readFileSync(path.join(ROOT, 'SEO_IG_STRATEGY.md'), 'utf8');

  for (const [name, content] of [
    ['index.html', html],
    ['styles.css', css],
    ['app.js', js],
    ['banda-dusk-illustration.svg', svg],
    ['DESIGN.md', design],
    ['SEO_IG_STRATEGY.md', seoDoc]
  ]) {
    assert.ok(!content.includes('—'), `${name} must not contain em dash (—)`);
    assert.ok(!content.includes('–'), `${name} must not contain en dash (–)`);
    assert.ok(!content.includes(' -- '), `${name} must not contain spaced double hyphen ( -- )`);
  }

  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<meta charset="utf-8">/i);
  assert.match(html, /<html lang="id">/);
  assert.ok(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1/i.test(html), 'Zoom must stay enabled');
  assert.match(
    html,
    /<img[^>]+src="assets\/banda-dusk-illustration\.svg"[^>]+width="760"[^>]+height="560"[^>]+fetchpriority="high"/
  );
  assert.ok(!/<img[^>]+src="assets\/banda-dusk-illustration\.svg"[^>]+loading="lazy"/.test(html));
  assert.ok(
    !/<script\b(?![^>]*\bdefer\b)(?![^>]*type="application\/ld\+json")/i.test(html),
    'No blocking scripts in HTML'
  );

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
    'robots.txt',
    'sitemap.xml',
    'manifest.webmanifest',
    'DESIGN.md',
    'SEO_IG_STRATEGY.md'
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, requiredFile)), `Missing ${requiredFile}`);
  }
  JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));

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
      ['/assets/banda-dusk-illustration.svg', 'image/svg+xml'],
      ['/robots.txt', 'text/plain'],
      ['/sitemap.xml', 'application/xml'],
      ['/manifest.webmanifest', 'application/manifest+json']
    ];
    for (const [p, expectedType] of paths) {
      const res = await fetch(`${url}${p}`);
      assert.equal(res.status, 200, `Expected 200 for ${p}`);
      assert.ok((res.headers.get('content-type') || '').includes(expectedType), `Wrong MIME for ${p}`);
      const body = await res.text();
      assert.ok(body.length > 0, `Empty response for ${p}`);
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
  const mockDocument = {
    documentElement: new MockElement('html', '', { lang: 'id' }),
    title: '',
    activeElement: null,
    addEventListener: docTarget.addEventListener.bind(docTarget),
    dispatchEvent: docTarget.dispatchEvent.bind(docTarget),
    getElementById: (id) => elementsById.get(id) || null,
    querySelectorAll: () => []
  };

  const makeEl = (tag, id = '', attrs = {}, text = '') => {
    const el = new MockElement(tag, id, attrs);
    el._doc = mockDocument;
    el.textContent = text;
    if (attrs['data-i18n']) el.attrs['data-i18n'] = attrs['data-i18n'];
    if (attrs['data-lang']) el.dataset.lang = attrs['data-lang'];
    if (attrs['data-category']) el.dataset.category = attrs['data-category'];
    if (attrs['data-cat']) el.dataset.cat = attrs['data-cat'];
    if (attrs['data-keywords']) el.dataset.keywords = attrs['data-keywords'];
    if (id) elementsById.set(id, el);
    return el;
  };

  const menuToggle = makeEl('button', 'menu-toggle', { 'aria-expanded': 'false', 'data-i18n': 'mobile_menu_btn' }, 'Menu');
  const drawerLink = makeEl('a', '', { href: '#menu' }, 'Menu');
  const mobileNav = makeEl('div', 'mobile-nav', { hidden: true });
  mobileNav.querySelectorAll = (sel) => (sel === 'a' ? [drawerLink] : []);

  const langId = makeEl('button', '', { 'data-lang': 'id', 'aria-pressed': 'true' }, 'ID');
  const langEn = makeEl('button', '', { 'data-lang': 'en', 'aria-pressed': 'false' }, 'EN');
  makeEl('p', 'wit-clock', {}, '');
  const navWitTime = makeEl('span', 'nav-wit-time', {}, '');
  makeEl('span', 'nav-open-dot', {}, '');
  const heroTitle = makeEl('h1', '', { 'data-i18n': 'hero_title' }, 'Kopi yang hangat.');

  const tickerBand = makeEl('section', 'ticker-band', {});
  const marqueeToggle = makeEl('button', 'marquee-toggle', { 'aria-pressed': 'false', 'data-i18n': 'marquee_pause' }, 'Jeda Gerak');

  const daySection = makeEl('section', 'malam', { 'data-phase': '0' });
  const chapterPanelWrap = makeEl('div', 'chapter-panel', { 'aria-labelledby': 'chapter-tab-0' });
  const chapterFill = makeEl('span', 'chapter-fill', {});
  const chapterPrev = makeEl('button', 'chapter-prev', {}, 'Sebelumnya');
  const chapterNext = makeEl('button', 'chapter-next', {}, 'Berikutnya');
  const chapterTabs = [0, 1, 2, 3].map((i) =>
    makeEl('button', `chapter-tab-${i}`, { role: 'tab', 'aria-selected': String(i === 0) }, `${i}`)
  );
  const chapterPanels = [0, 1, 2, 3].map((i) => makeEl('article', '', { hidden: i !== 0 }, `Phase ${i}`));

  const tabAll = makeEl('button', 'tab-all', { role: 'tab', 'aria-selected': 'true', 'data-category': 'all' }, 'Semua');
  const tabCoffee = makeEl('button', 'tab-coffee', { role: 'tab', 'aria-selected': 'false', 'data-category': 'coffee' }, 'Kopi');
  const tabBistro = makeEl('button', 'tab-bistro', { role: 'tab', 'aria-selected': 'false', 'data-category': 'bistro' }, 'Bistro');
  const tabSnacks = makeEl('button', 'tab-snacks', { role: 'tab', 'aria-selected': 'false', 'data-category': 'snacks' }, 'Camilan');
  const tabs = [tabAll, tabCoffee, tabBistro, tabSnacks];

  const menuPanel = makeEl('div', 'menu-panel', { 'aria-labelledby': 'tab-all' });
  const menuItems = [
    makeEl('li', '', { 'data-cat': 'coffee', 'data-keywords': 'caffe latte kopi susu espresso' }, 'Caffe Latte'),
    makeEl('li', '', { 'data-cat': 'coffee', 'data-keywords': 'espresso kopi hitam' }, 'Espresso'),
    makeEl('li', '', { 'data-cat': 'bistro', 'data-keywords': 'spaghetti aglio e olio udang' }, 'Spaghetti Aglio e Olio'),
    makeEl('li', '', { 'data-cat': 'bistro', 'data-keywords': 'ayam goreng sambal pedas' }, 'Ayam Goreng Sambal Pedas'),
    makeEl('li', '', { 'data-cat': 'snacks', 'data-keywords': 'camilan ringan' }, 'Minuman Penyegar & Kudapan Malam')
  ];
  const menuSearch = makeEl('input', 'menu-search', {}, '');
  const menuEmpty = makeEl('div', 'menu-empty', { hidden: true }, '');
  const menuResetBtn = makeEl('button', 'menu-reset-btn', {}, 'Tampilkan Semua Menu');

  const visitForm = makeEl('form', 'visit-form', {});
  const errorSummary = makeEl('div', 'error-summary', { hidden: true }, '');
  const visitorName = makeEl('input', 'visitor-name', {}, '');
  makeEl('p', 'visitor-name-error', { hidden: true }, '');
  const partySize = makeEl('input', 'party-size', {}, '');
  makeEl('p', 'party-size-error', { hidden: true }, '');
  const visitTime = makeEl('select', 'visit-time', {}, '');
  makeEl('p', 'visit-time-error', { hidden: true }, '');
  const visitNote = makeEl('textarea', 'visit-note', {}, '');
  const formSubmitBtn = makeEl('button', 'form-submit-btn', {}, 'Susun Pesan');
  const formLoading = makeEl('div', 'form-loading', { hidden: true }, '');
  const formResult = makeEl('div', 'form-result', { hidden: true }, '');
  const generatedMessage = makeEl('pre', 'generated-message', {}, '');
  const sendWaBtn = makeEl('a', 'send-wa-btn', { href: 'https://wa.me/6282199687709' }, 'Kirim via WhatsApp');
  const copyMsgBtn = makeEl('button', 'copy-msg-btn', {}, 'Salin Pesan');
  const copyStatus = makeEl('p', 'copy-status', {}, '');

  for (const id of elementsById.keys()) {
    assert.ok(html.includes(`id="${id}"`), `Mocked id #${id} must exist in index.html`);
  }

  mockDocument.querySelectorAll = (sel) => {
    if (sel === '.lang-btn') return [langId, langEn];
    if (sel === '.chapter-tab') return chapterTabs;
    if (sel === '.day__panel') return chapterPanels;
    if (sel === '.menu-tabs [role="tab"]') return tabs;
    if (sel === '#menu-list .menu-row') return menuItems;
    if (sel === '[data-i18n]') return [menuToggle, heroTitle, marqueeToggle];
    return [];
  };

  let copiedText = '';
  let clipboardFail = false;

  const sandbox = {
    document: mockDocument,
    window: { matchMedia: () => ({ matches: false }) },
    navigator: {
      clipboard: {
        writeText: async (txt) => {
          if (clipboardFail) throw new Error('Denied');
          copiedText = txt;
        }
      }
    },
    Intl,
    Date,
    Number,
    String,
    Boolean,
    Array,
    encodeURIComponent,
    setTimeout,
    clearTimeout,
    setInterval: () => 0
  };

  vm.runInNewContext(js, sandbox, { filename: 'app.js' });

  // Live WIT clock populated in header
  assert.ok(navWitTime.textContent.includes('WIT'));

  // Mobile drawer open -> Escape closes + returns focus -> link click closes
  menuToggle.click();
  assert.equal(menuToggle.getAttribute('aria-expanded'), 'true');
  assert.equal(mobileNav.hidden, false);
  const escEv = new Event('keydown', { bubbles: true });
  escEv.key = 'Escape';
  mockDocument.dispatchEvent(escEv);
  assert.equal(menuToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(mobileNav.hidden, true);
  assert.equal(mockDocument.activeElement, menuToggle);

  menuToggle.click();
  drawerLink.click();
  assert.equal(menuToggle.getAttribute('aria-expanded'), 'false');

  // Marquee Pause/Play toggle (R-39)
  marqueeToggle.click();
  assert.equal(marqueeToggle.getAttribute('aria-pressed'), 'true');
  assert.equal(tickerBand.classList.contains('is-paused'), true);
  marqueeToggle.click();
  assert.equal(marqueeToggle.getAttribute('aria-pressed'), 'false');
  assert.equal(tickerBand.classList.contains('is-paused'), false);

  // Evening 4-chapter timeline navigation (click, Next/Prev, ArrowRight)
  chapterNext.click();
  assert.equal(daySection.getAttribute('data-phase'), '1');
  assert.equal(chapterPanels[1].hidden, false);
  assert.equal(chapterPanels[0].hidden, true);
  assert.equal(chapterFill.style.width, '50%');

  const chRightEv = new Event('keydown', { bubbles: true, cancelable: true });
  chRightEv.key = 'ArrowRight';
  chapterTabs[1].dispatchEvent(chRightEv);
  assert.equal(daySection.getAttribute('data-phase'), '2');
  assert.equal(chapterPanelWrap.getAttribute('aria-labelledby'), 'chapter-tab-2');

  chapterPrev.click();
  assert.equal(daySection.getAttribute('data-phase'), '1');

  // Language toggle EN <-> ID
  langEn.click();
  assert.equal(mockDocument.documentElement.lang, 'en');
  assert.ok(heroTitle.innerHTML.includes('Warm <em>espresso.</em>'));
  langId.click();
  assert.equal(mockDocument.documentElement.lang, 'id');
  assert.ok(heroTitle.innerHTML.includes('Kopi yang <em>hangat.</em>'));

  // Menu tabs click + ArrowRight keyboard + search empty state + reset
  tabCoffee.click();
  assert.equal(menuItems.filter((m) => !m.hidden).length, 2);
  const rightEv = new Event('keydown', { bubbles: true, cancelable: true });
  rightEv.key = 'ArrowRight';
  tabCoffee.dispatchEvent(rightEv);
  assert.equal(tabBistro.getAttribute('aria-selected'), 'true');
  assert.equal(menuPanel.getAttribute('aria-labelledby'), 'tab-bistro');
  assert.equal(menuItems.filter((m) => !m.hidden).length, 2);

  tabAll.click();
  menuSearch.value = 'zzzznonexistent';
  menuSearch.dispatchEvent(new Event('input', { bubbles: true }));
  assert.equal(menuItems.filter((m) => !m.hidden).length, 0);
  assert.equal(menuEmpty.hidden, false);

  menuResetBtn.click();
  assert.equal(menuItems.filter((m) => !m.hidden).length, 5);
  assert.equal(menuEmpty.hidden, true);

  // Form validation error state -> loading state -> result + WhatsApp link + clipboard success & error state
  visitForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  assert.equal(errorSummary.hidden, false);
  assert.equal(visitorName.getAttribute('aria-invalid'), 'true');
  assert.equal(mockDocument.activeElement, visitorName);

  visitorName.value = 'Raka';
  partySize.value = '3';
  visitTime.value = '19:00 WIT';
  visitNote.value = 'Meja luar';
  visitForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  assert.equal(formLoading.hidden, false);
  assert.equal(formSubmitBtn.getAttribute('aria-busy'), 'true');

  await new Promise((r) => setTimeout(r, 220));
  assert.equal(formLoading.hidden, true);
  assert.equal(formResult.hidden, false);
  assert.ok(generatedMessage.textContent.includes('Raka'));
  assert.ok(generatedMessage.textContent.includes('19:00 WIT'));
  assert.ok(generatedMessage.textContent.includes('@official.serenade'));
  assert.ok(sendWaBtn.getAttribute('href').includes('Raka'));

  copyMsgBtn.click();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(copiedText, generatedMessage.textContent);
  assert.ok(copyStatus.textContent.includes('disalin'));

  clipboardFail = true;
  copyMsgBtn.click();
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(copyStatus.textContent.includes('memblokir'));

  console.log('Interactive DOM & app.js state checks: PASS');
}

runStaticChecks();
await runHttpServingChecks();
await runAppBehaviorTests();
