(() => {
  'use strict';

  const WA_NUMBER = '6282199687709';
  const INTRO_EVENT = 'serenade:intro';
  const READY_EVENT = 'serenade:ready';
  const TWO_PI = Math.PI * 2;

  // Shared real-time 3D stage store (mirrors KVART stage/cup state for cup3d.js WebGL renderer)
  const stageStore = {
    INTRO_EVENT,
    READY_EVENT,
    intro: 0,
    velocity: 0,
    spin: 0,
    ready: false,
    webglActive: false,
    light: { r: 1, g: 0.86, b: 0.7 },
    cup: { x: 0, y: -0.06, s: 0.46, rx: 0.28, ry: -0.35, rz: -0.06, saucer: 0, steam: 1 },
    spinCup(turns = 0.5) {
      stageStore.spin += turns * TWO_PI;
    }
  };
  window.__SERENADE_STAGE = stageStore;

  let activeCategory = 'all';
  let submitTimer = null;
  let lenisInstance = null;

  const preloader = document.getElementById('preloader');
  const preCount = document.getElementById('pre-count');
  const preLevel = document.getElementById('pre-level');
  const preWave = document.getElementById('pre-wave');

  const menuToggle = document.getElementById('menu-toggle');
  const mobileDrawer = document.getElementById('mobile-nav');
  const drawerLinks = mobileDrawer ? Array.from(mobileDrawer.querySelectorAll('a')) : [];
  const witClockEl = document.getElementById('wit-clock');
  const navWitTimeEl = document.getElementById('nav-wit-time');
  const navOpenDotEl = document.getElementById('nav-open-dot');

  const cupEl = document.getElementById('cup');
  const cupIntroEl = document.getElementById('cup-intro');
  const heroCupImg = document.getElementById('hero-cup-3d');

  const tickerBand = document.getElementById('ticker-band');
  const marqueeToggle = document.getElementById('marquee-toggle');

  const tabs = Array.from(document.querySelectorAll('.menu-tabs [role="tab"]'));
  const menuPanel = document.getElementById('menu-panel');
  const menuItems = Array.from(document.querySelectorAll('#menu-list .menu-row'));
  const menuSearch = document.getElementById('menu-search');
  const menuEmpty = document.getElementById('menu-empty');
  const menuResetBtn = document.getElementById('menu-reset-btn');

  const form = document.getElementById('visit-form');
  const errorSummary = document.getElementById('error-summary');
  const submitBtn = document.getElementById('form-submit-btn');
  const formLoading = document.getElementById('form-loading');
  const formResult = document.getElementById('form-result');
  const generatedMessage = document.getElementById('generated-message');
  const sendWaBtn = document.getElementById('send-wa-btn');
  const copyMsgBtn = document.getElementById('copy-msg-btn');
  const copyStatus = document.getElementById('copy-status');

  const prefersReducedMotion = () =>
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const hasGsap = () => Boolean(window.gsap && window.ScrollTrigger);

  function updateWitClock() {
    try {
      const now = new Date();
      const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jayapura',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      const hourFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Jayapura',
        hour: 'numeric',
        hour12: false
      });
      const timeStr = formatter.format(now);
      const hour = Number(hourFormatter.format(now));
      const isOpen = hour >= 17 && hour < 23;
      const statusText = isOpen
        ? `Banda Neira ${timeStr} WIT · Open now (17:00 - 23:00 WIT)`
        : `Banda Neira ${timeStr} WIT · Opens tonight 17:00 - 23:00 WIT`;
      if (witClockEl) witClockEl.textContent = statusText;
      if (navWitTimeEl) navWitTimeEl.textContent = `${timeStr} WIT`;
      if (navOpenDotEl && navOpenDotEl.classList) {
        navOpenDotEl.classList.toggle('is-open', isOpen);
      }
    } catch {
      if (witClockEl) witClockEl.textContent = 'Banda Neira · Daily 17:00 - 23:00 WIT';
      if (navWitTimeEl) navWitTimeEl.textContent = 'WIT';
    }
  }

  function setDrawerOpen(open, returnFocus = false) {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.textContent = open ? 'Close' : 'Menu';
    mobileDrawer.hidden = !open;
    if (open && drawerLinks.length > 0) {
      drawerLinks[0].focus();
    } else if (!open && returnFocus) {
      menuToggle.focus();
    }
  }

  // KVART-style wavy preloader SVG path & reveal sequence (waits for 3D GLB ready or safe timeout)
  function initPreloader() {
    if (!preloader) {
      stageStore.intro = 1;
      if (typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new Event(INTRO_EVENT));
      }
      return;
    }

    if (preWave) {
      let d = 'M0 0';
      for (let x = 0; x < 1200; x += 100) {
        d += ` Q${x + 25} -16 ${x + 50} 0 T${x + 100} 0`;
      }
      preWave.setAttribute('d', `${d} V320 H0 Z`);
    }

    const reduced = prefersReducedMotion();
    if (reduced || !hasGsap()) {
      if (preCount) preCount.textContent = '100';
      preloader.hidden = true;
      stageStore.intro = 1;
      if (typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new Event(INTRO_EVENT));
      }
      return;
    }

    const { gsap } = window;
    const state = { p: 0 };
    const renderProgress = () => {
      if (preCount) preCount.textContent = String(Math.round(state.p * 100)).padStart(3, '0');
      if (preLevel) preLevel.setAttribute('transform', `translate(0 ${(210 - 240 * state.p).toFixed(1)})`);
    };
    renderProgress();

    const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    gsap.to(state, { p: 0.84, duration: 1.4, ease: 'power2.inOut', onUpdate: renderProgress });

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const elapsed = ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt) / 1000;
      const wait = Math.max(0, 0.9 - elapsed);
      gsap
        .timeline({ delay: wait })
        .to(state, { p: 1, duration: 0.45, ease: 'power2.out', onUpdate: renderProgress, overwrite: true })
        .to('[data-pre-fade]', { y: -22, autoAlpha: 0, duration: 0.4, ease: 'power2.in', stagger: 0.05 }, '+=0.08')
        .add(() => {
          window.dispatchEvent(new Event(INTRO_EVENT));
        }, '-=0.14')
        .to(preloader, { yPercent: -100, duration: 1.05, ease: 'expo.inOut' }, '<')
        .add(() => {
          preloader.hidden = true;
        });
    };

    if (stageStore.ready) {
      finish();
    } else {
      window.addEventListener(READY_EVENT, finish, { once: true });
    }
    setTimeout(finish, 3200);
  }

  // Lenis smooth wheel scroll synced to GSAP ticker, ScrollTrigger, and 3D mug velocity
  function initSmoothScroll() {
    if (prefersReducedMotion() || !window.Lenis || !hasGsap()) return;
    const { gsap, ScrollTrigger, Lenis } = window;

    lenisInstance = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      respectReducedMotion: true
    });

    lenisInstance.on('scroll', (e) => {
      stageStore.velocity = e && typeof e.velocity === 'number' ? e.velocity : 0;
      ScrollTrigger.update();
    });
    gsap.ticker.add((time) => {
      lenisInstance.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (!href || href.length <= 1) return;
        const target = document.getElementById(href.slice(1));
        if (!target) return;
        e.preventDefault();
        lenisInstance.scrollTo(target, { offset: 0 });
      });
    });
  }

  // KVART scroll choreography: real 3D WebGL mug poses + 2D fallback, pinned horizontal evening, reveals
  function initScrollChoreography() {
    if (!hasGsap()) return;
    const { gsap, ScrollTrigger, SplitText } = window;
    const plugins = [ScrollTrigger];
    if (SplitText) plugins.push(SplitText);
    gsap.registerPlugin(...plugins);

    if (prefersReducedMotion()) return;

    // Intro reveal setup
    gsap.set('[data-hero-letter]', { y: 240 });
    gsap.set('[data-hero-fade]', { autoAlpha: 0, y: 18 });
    gsap.set('[data-nav]', { autoAlpha: 0, y: -14 });
    if (cupIntroEl) gsap.set(cupIntroEl, { y: 90, scale: 0.86, autoAlpha: 0 });
    stageStore.intro = 0;

    const runIntro = () => {
      const tl = gsap.timeline();
      tl.to('[data-hero-letter]', {
        y: 0,
        duration: 1.5,
        ease: 'expo.out',
        stagger: { each: 0.06, from: 'center' }
      }, 0.04)
        .to(stageStore, { intro: 1, duration: 2.6, ease: 'expo.out' }, 0.25);
      if (cupIntroEl) {
        tl.to(cupIntroEl, { y: 0, scale: 1, autoAlpha: 1, duration: 2.0, ease: 'expo.out' }, 0.22);
      }
      tl.to('[data-hero-fade]', { autoAlpha: 1, y: 0, duration: 1.0, ease: 'power3.out', stagger: 0.06 }, 0.65)
        .to('[data-nav]', { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0.8);
    };

    window.addEventListener(INTRO_EVENT, runIntro, { once: true });

    // Exact KVART 3D WebGL mug keyframe poses (continuous 360-degree spin + travel across all sections)
    const DESKTOP_3D = {
      hero:     { x: 0,     y: -0.08, s: 0.46, rx: 0.28, ry: -0.35,             rz: -0.06, saucer: 0, steam: 1.0  },
      manifest: { x: 0.58,  y: -0.02, s: 0.42, rx: 0.82, ry: TWO_PI + 0.45,     rz: 0.16,  saucer: 0, steam: 0.5  },
      day:      { x: -0.48, y: -0.04, s: 0.46, rx: 0.26, ry: 2 * TWO_PI - 0.35, rz: -0.1,  saucer: 0, steam: 0.85 },
      dayEnd:   { x: -0.46, y: -0.02, s: 0.46, rx: 0.34, ry: 3 * TWO_PI - 0.35, rz: 0.08,  saucer: 0, steam: 0.85 },
      menu:     { x: 0.62,  y: -0.08, s: 0.42, rx: 0.4,  ry: 3.5 * TWO_PI + 0.5, rz: 0.14, saucer: 0, steam: 0.5  },
      stmtIn:   { x: 1.15,  y: 0.16,  s: 0.44, rx: 0.2,  ry: 4 * TWO_PI,        rz: -0.38, saucer: 0, steam: 0.2  },
      stmtOut:  { x: -1.15, y: -0.16, s: 0.44, rx: 0.2,  ry: 5.25 * TWO_PI,     rz: 0.38,  saucer: 0, steam: 0.2  },
      visit:    { x: 0.6,   y: -0.06, s: 0.4,  rx: 0.3,  ry: 6 * TWO_PI - 0.35, rz: -0.08, saucer: 0, steam: 0.8  },
      footer:   { x: 0,     y: 0.12,  s: 0.36, rx: 0.4,  ry: 7 * TWO_PI - 0.3,  rz: 0,     saucer: 1, steam: 1.0  }
    };

    const MOBILE_3D = {
      hero:     { x: 0,     y: -0.06, s: 0.48, rx: 0.28, ry: -0.35,             rz: -0.06, saucer: 0, steam: 1.0 },
      manifest: { x: 0.52,  y: 0.58,  s: 0.36, rx: 0.82, ry: TWO_PI + 0.45,     rz: 0.16,  saucer: 0, steam: 0.4 },
      day:      { x: 0,     y: 0.28,  s: 0.5,  rx: 0.26, ry: 2 * TWO_PI - 0.35, rz: -0.1,  saucer: 0, steam: 0.8 },
      dayEnd:   { x: 0,     y: 0.28,  s: 0.5,  rx: 0.34, ry: 3 * TWO_PI - 0.35, rz: 0.08,  saucer: 0, steam: 0.8 },
      menu:     { x: 0.64,  y: 0.6,   s: 0.32, rx: 0.4,  ry: 3.5 * TWO_PI + 0.5, rz: 0.14, saucer: 0, steam: 0.4 },
      stmtIn:   { x: 1.4,   y: 0.28,  s: 0.48, rx: 0.2,  ry: 4 * TWO_PI,        rz: -0.38, saucer: 0, steam: 0.2 },
      stmtOut:  { x: -1.4,  y: -0.28, s: 0.48, rx: 0.2,  ry: 5.25 * TWO_PI,     rz: 0.38,  saucer: 0, steam: 0.2 },
      visit:    { x: 0.58,  y: 0.58,  s: 0.34, rx: 0.3,  ry: 6 * TWO_PI - 0.35, rz: -0.08, saucer: 0, steam: 0.7 },
      footer:   { x: 0,     y: 0.02,  s: 0.42, rx: 0.4,  ry: 7 * TWO_PI - 0.3,  rz: 0,     saucer: 1, steam: 1.0 }
    };

    // 2D fallback poses (used only if WebGL is unavailable)
    const DESKTOP_2D = {
      hero:     { xPercent: -50, yPercent: -50, x: '0vw',   y: '-2vh',  scale: 1.0,  rotateZ: -5  },
      manifest: { xPercent: -50, yPercent: -50, x: '29vw',  y: '2vh',   scale: 0.9,  rotateZ: 12  },
      day:      { xPercent: -50, yPercent: -50, x: '-23vw', y: '-2vh',  scale: 0.96, rotateZ: -8  },
      dayEnd:   { xPercent: -50, yPercent: -50, x: '-22vw', y: '0vh',   scale: 0.96, rotateZ: 7   },
      menu:     { xPercent: -50, yPercent: -50, x: '34vw',  y: '-4vh',  scale: 0.84, rotateZ: 11  },
      stmtIn:   { xPercent: -50, yPercent: -50, x: '68vw',  y: '14vh',  scale: 1.0,  rotateZ: -20 },
      stmtOut:  { xPercent: -50, yPercent: -50, x: '-68vw', y: '-14vh', scale: 1.0,  rotateZ: 20  },
      visit:    { xPercent: -50, yPercent: -50, x: '32vw',  y: '28vh',  scale: 0.72, rotateZ: -7  },
      footer:   { xPercent: -50, yPercent: -50, x: '0vw',   y: '6vh',   scale: 0.84, rotateZ: 0   }
    };

    // 4 WCAG AA verified Banda Neira evening palettes + dynamic 3D key light tint
    const PHASE_PALETTE = [
      { bg: '#A4441D', fg: '#FFF0DF', navBg: 'rgba(164, 68, 29, 0.84)',   light: { r: 1.0,  g: 0.62, b: 0.38 } },
      { bg: '#EBDCC5', fg: '#1A110B', navBg: 'rgba(235, 220, 197, 0.88)', light: { r: 1.0,  g: 0.97, b: 0.93 } },
      { bg: '#0B1A24', fg: '#E8DAC5', navBg: 'rgba(11, 26, 36, 0.86)',    light: { r: 0.58, g: 0.68, b: 1.0  } },
      { bg: '#2A190F', fg: '#F0E2CD', navBg: 'rgba(42, 25, 15, 0.86)',    light: { r: 1.0,  g: 0.78, b: 0.52 } }
    ];
    const DEFAULT_LIGHT = { r: 1.0, g: 0.86, b: 0.7 };

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktop: '(min-width: 768px)',
        mobile: '(max-width: 767px)'
      },
      (context) => {
        const { desktop } = context.conditions;
        const poses3D = desktop ? DESKTOP_3D : MOBILE_3D;

        gsap.set(stageStore.cup, poses3D.hero);
        if (cupEl) gsap.set(cupEl, DESKTOP_2D.hero);

        // 1. Pinned Horizontal Evening Section (KVART #dan)
        const dayEl = document.querySelector('[data-day]');
        const trackEl = document.querySelector('[data-day-track]');
        let horizontalAnim = null;
        let maxPan = () => 0;
        let endPan = () => '+=0';

        if (dayEl && trackEl) {
          maxPan = () => Math.max(0, trackEl.scrollWidth - window.innerWidth);
          endPan = () => `+=${maxPan()}`;

          horizontalAnim = gsap.to(trackEl, {
            x: () => -maxPan(),
            ease: 'none',
            scrollTrigger: {
              trigger: dayEl,
              start: 'top top',
              end: endPan,
              pin: true,
              scrub: true,
              anticipatePin: 1,
              invalidateOnRefresh: true
            }
          });

          const progressTl = gsap.timeline({
            scrollTrigger: {
              trigger: dayEl,
              start: 'top top',
              end: endPan,
              scrub: true,
              invalidateOnRefresh: true
            }
          });

          progressTl.fromTo('[data-day-fill]', { scaleX: 0 }, { scaleX: 1, duration: 3, ease: 'none' }, 0);

          const rootEl = document.documentElement;
          for (let i = 1; i < PHASE_PALETTE.length; i += 1) {
            progressTl
              .to(
                dayEl,
                { '--day-bg': PHASE_PALETTE[i].bg, '--day-fg': PHASE_PALETTE[i].fg, duration: 0.6, ease: 'none' },
                i - 0.8
              )
              .to(
                rootEl,
                { '--nav-fg': PHASE_PALETTE[i].fg, '--nav-bg': PHASE_PALETTE[i].navBg, duration: 0.6, ease: 'none' },
                i - 0.8
              )
              .to(stageStore.light, { ...PHASE_PALETTE[i].light, duration: 0.6, ease: 'none' }, i - 0.8);
          }

          ScrollTrigger.create({
            trigger: dayEl,
            start: 'top 64px',
            end: endPan,
            onEnter: () => {
              gsap.to(rootEl, { '--nav-fg': PHASE_PALETTE[0].fg, '--nav-bg': PHASE_PALETTE[0].navBg, duration: 0.3 });
              gsap.to(stageStore.light, { ...PHASE_PALETTE[0].light, duration: 0.4 });
            },
            onLeave: () => {
              gsap.to(rootEl, { '--nav-fg': '#EADCC7', '--nav-bg': 'rgba(13, 9, 7, 0.78)', duration: 0.35 });
              gsap.to(stageStore.light, { ...DEFAULT_LIGHT, duration: 0.4 });
            },
            onLeaveBack: () => {
              gsap.to(rootEl, { '--nav-fg': '#EADCC7', '--nav-bg': 'rgba(13, 9, 7, 0.78)', duration: 0.35 });
              gsap.to(stageStore.light, { ...DEFAULT_LIGHT, duration: 0.4 });
            }
          });

          gsap.utils.toArray('[data-day-panel]').forEach((panel, idx) => {
            const timeEl = panel.querySelector('[data-day-time]');
            const copyEl = panel.querySelector('[data-day-copy]');
            if (timeEl) {
              gsap.fromTo(
                timeEl,
                { xPercent: -12 },
                {
                  xPercent: 12,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: panel,
                    containerAnimation: horizontalAnim,
                    start: 'left right',
                    end: 'right left',
                    scrub: true
                  }
                }
              );
            }
            if (copyEl && copyEl.children.length > 0) {
              if (idx === 0) {
                gsap.fromTo(
                  copyEl.children,
                  { y: 48, autoAlpha: 0 },
                  {
                    y: 0,
                    autoAlpha: 1,
                    duration: 1.0,
                    stagger: 0.08,
                    ease: 'power3.out',
                    scrollTrigger: { trigger: dayEl, start: 'top 60%' }
                  }
                );
              } else {
                gsap.fromTo(
                  copyEl.children,
                  { x: desktop ? 140 : 72, autoAlpha: 0 },
                  {
                    x: 0,
                    autoAlpha: 1,
                    stagger: 0.06,
                    ease: 'power2.out',
                    scrollTrigger: {
                      trigger: panel,
                      containerAnimation: horizontalAnim,
                      start: 'left 80%',
                      end: 'left 30%',
                      scrub: true
                    }
                  }
                );
              }
            }
          });
        }

        // 2. Traveling 3D WebGL Cup Choreography (exact KVART segment legs)
        const leg3D = (fromPose, toPose, triggerSel, start, end, ease = 'power1.inOut') => {
          const target = typeof triggerSel === 'string' ? document.querySelector(triggerSel) : triggerSel;
          if (!target) return;
          gsap.fromTo(
            stageStore.cup,
            { ...fromPose },
            {
              ...toPose,
              ease,
              immediateRender: false,
              scrollTrigger: {
                trigger: target,
                start,
                end,
                scrub: true,
                invalidateOnRefresh: true
              }
            }
          );
        };

        leg3D(poses3D.hero, poses3D.manifest, '#story', 'top bottom', 'top 15%');
        if (dayEl) {
          leg3D(poses3D.manifest, poses3D.day, dayEl, 'top bottom', 'top top');
          leg3D(poses3D.day, poses3D.dayEnd, dayEl, 'top top', endPan, 'none');
        }
        leg3D(poses3D.dayEnd, poses3D.menu, '#menu', 'top bottom', 'top 20%');
        leg3D(poses3D.menu, poses3D.stmtIn, '[data-statement]', 'top bottom', 'top top');
        leg3D(poses3D.stmtIn, poses3D.stmtOut, '[data-statement]', 'top top', 'bottom bottom', 'none');
        leg3D(poses3D.stmtOut, poses3D.visit, '#visit', 'top bottom', 'top 15%');
        leg3D(poses3D.visit, poses3D.footer, '[data-footer]', 'top bottom', 'bottom bottom');

        // 2D fallback leg animations (only visible if WebGL fails to init)
        if (cupEl) {
          const leg2D = (fromP, toP, triggerSel, start, end, ease = 'power1.inOut') => {
            const target = typeof triggerSel === 'string' ? document.querySelector(triggerSel) : triggerSel;
            if (!target) return;
            gsap.fromTo(
              cupEl,
              { ...fromP },
              {
                ...toP,
                ease,
                immediateRender: false,
                scrollTrigger: { trigger: target, start, end, scrub: true, invalidateOnRefresh: true }
              }
            );
          };
          leg2D(DESKTOP_2D.hero, DESKTOP_2D.manifest, '#story', 'top bottom', 'top 15%');
          if (dayEl) {
            leg2D(DESKTOP_2D.manifest, DESKTOP_2D.day, dayEl, 'top bottom', 'top top');
            leg2D(DESKTOP_2D.day, DESKTOP_2D.dayEnd, dayEl, 'top top', endPan, 'none');
          }
          leg2D(DESKTOP_2D.dayEnd, DESKTOP_2D.menu, '#menu', 'top bottom', 'top 20%');
          leg2D(DESKTOP_2D.menu, DESKTOP_2D.stmtIn, '[data-statement]', 'top bottom', 'top top');
          leg2D(DESKTOP_2D.stmtIn, DESKTOP_2D.stmtOut, '[data-statement]', 'top top', 'bottom bottom', 'none');
          leg2D(DESKTOP_2D.stmtOut, DESKTOP_2D.visit, '#visit', 'top bottom', 'top 15%');
          leg2D(DESKTOP_2D.visit, DESKTOP_2D.footer, '[data-footer]', 'top bottom', 'bottom bottom');
        }

        // 3. Hero Parallax Scrub Out
        gsap
          .timeline({
            scrollTrigger: {
              trigger: '[data-hero]',
              start: 'top top',
              end: 'bottom top',
              scrub: true
            }
          })
          .to('[data-hero-logo]', { yPercent: -35, scale: 0.9, autoAlpha: 0.1, ease: 'none' }, 0)
          .to('.hero__top, .hero__bottom', { y: -90, autoAlpha: 0, ease: 'power1.in' }, 0)
          .to('.hero__glow', { scale: 1.4, autoAlpha: 0, ease: 'none' }, 0);

        // 4. Footer Wordmark Scrub Rise
        gsap.fromTo(
          '[data-footer-letter]',
          { y: 240 },
          {
            y: 0,
            ease: 'none',
            stagger: 0.06,
            scrollTrigger: {
              trigger: '[data-footer]',
              start: 'top 65%',
              end: 'bottom bottom',
              scrub: true
            }
          }
        );

        // 5. Typography & Section Reveals
        if (SplitText) {
          const wordsEl = document.querySelector('[data-words]');
          if (wordsEl) {
            SplitText.create(wordsEl, {
              type: 'words',
              wordsClass: 'word',
              autoSplit: true,
              onSplit: (self) =>
                gsap.fromTo(
                  self.words,
                  { opacity: 0.14 },
                  {
                    opacity: 1,
                    stagger: 0.1,
                    ease: 'none',
                    scrollTrigger: {
                      trigger: wordsEl,
                      start: 'top 82%',
                      end: 'bottom 52%',
                      scrub: true
                    }
                  }
                )
            });
          }

          gsap.utils.toArray('[data-reveal="lines"]').forEach((el) => {
            SplitText.create(el, {
              type: 'lines',
              mask: 'lines',
              autoSplit: true,
              onSplit: (self) =>
                gsap.from(self.lines, {
                  yPercent: 110,
                  duration: 1.2,
                  ease: 'expo.out',
                  stagger: 0.1,
                  scrollTrigger: {
                    trigger: el,
                    start: 'top 86%',
                    toggleActions: 'play none none reverse'
                  }
                })
            });
          });

          const stmtText = document.querySelector('[data-statement-text]');
          if (stmtText) {
            SplitText.create(stmtText, {
              type: 'words,chars',
              mask: 'chars',
              autoSplit: true,
              onSplit: (self) =>
                gsap.from(self.chars, {
                  yPercent: 110,
                  duration: 1.15,
                  ease: 'expo.out',
                  stagger: 0.022,
                  scrollTrigger: {
                    trigger: '[data-statement]',
                    start: 'top 48%',
                    toggleActions: 'play none none reverse'
                  }
                })
            });
          }
        }

        gsap.utils.toArray('[data-reveal="up"]').forEach((el) => {
          gsap.fromTo(
            el,
            { y: 38, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 1.0,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 92%',
                toggleActions: 'play none none reverse'
              }
            }
          );
        });

        gsap.fromTo(
          '[data-menu-row]',
          { yPercent: 40, autoAlpha: 0 },
          {
            yPercent: 0,
            autoAlpha: 1,
            duration: 0.85,
            ease: 'power3.out',
            stagger: 0.05,
            scrollTrigger: {
              trigger: '[data-menu-list]',
              start: 'top 86%'
            }
          }
        );
      }
    );

    const refresh = () => ScrollTrigger.refresh();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refresh);
    }
    window.addEventListener(INTRO_EVENT, refresh, { once: true });
  }

  // Progressive trailing cursor ring + 2D fallback tilt (never hides OS cursor)
  function initPointerInteractions() {
    if (prefersReducedMotion()) return;
    const finePointer = Boolean(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    if (!finePointer) return;

    const ring = document.querySelector('.cursor-ring');
    const ringLabel = ring ? ring.querySelector('span') : null;
    const dot = document.querySelector('.cursor-dot');

    let rx = -100;
    let ry = -100;
    let tx = -100;
    let ty = -100;
    let rafActive = false;

    const tick = () => {
      rx += (tx - rx) * 0.16;
      ry += (ty - ry) * 0.16;
      if (ring) ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      if (dot) dot.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      if (Math.abs(tx - rx) > 0.2 || Math.abs(ty - ry) > 0.2) {
        window.requestAnimationFrame(tick);
      } else {
        rafActive = false;
      }
    };

    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        tx = e.clientX;
        ty = e.clientY;
        if (document.body && document.body.classList) {
          document.body.classList.add('cursor-visible');
        }
        if (!rafActive && typeof window.requestAnimationFrame === 'function') {
          rafActive = true;
          window.requestAnimationFrame(tick);
        }

        if (heroCupImg && !stageStore.webglActive && window.innerWidth >= 768) {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          heroCupImg.style.transform = `rotateY(${(nx * 10).toFixed(2)}deg) rotateX(${(-ny * 8).toFixed(2)}deg)`;
        }
      },
      { passive: true }
    );

    document.addEventListener('pointerover', (e) => {
      const target = e.target && e.target.closest ? e.target.closest('[data-cursor]') : null;
      if (target && document.body && document.body.classList) {
        if (ringLabel) ringLabel.textContent = target.getAttribute('data-cursor') || '';
        document.body.classList.add('cursor-label');
      }
    });

    document.addEventListener('pointerout', (e) => {
      const target = e.target && e.target.closest ? e.target.closest('[data-cursor]') : null;
      if (target && document.body && document.body.classList) {
        document.body.classList.remove('cursor-label');
      }
    });

    document.documentElement.addEventListener('pointerleave', () => {
      if (document.body && document.body.classList) {
        document.body.classList.remove('cursor-visible', 'cursor-label');
      }
    });
  }

  function initMagneticButtons() {
    if (prefersReducedMotion()) return;
    const magnets = Array.from(document.querySelectorAll('[data-magnetic="true"]'));
    magnets.forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const rect = btn.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * 0.22;
        const y = (e.clientY - rect.top - rect.height / 2) * 0.22;
        btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  function filterMenu() {
    const query = (menuSearch ? menuSearch.value : '').trim().toLowerCase();
    let visibleCount = 0;

    menuItems.forEach((item) => {
      const cat = item.dataset.cat || '';
      const keywords = (item.dataset.keywords || '').toLowerCase();
      const text = (item.textContent || '').toLowerCase();
      const matchesCat = activeCategory === 'all' || cat === activeCategory;
      const matchesQuery = !query || keywords.includes(query) || text.includes(query);
      const show = matchesCat && matchesQuery;
      item.hidden = !show;
      if (show) visibleCount += 1;
    });

    if (menuEmpty) {
      menuEmpty.hidden = visibleCount > 0;
    }

    if (hasGsap() && typeof window.ScrollTrigger.refresh === 'function') {
      window.ScrollTrigger.refresh();
    }
  }

  function selectTab(targetTab, triggerSpin = false) {
    if (!targetTab) return;
    activeCategory = targetTab.dataset.category || 'all';
    tabs.forEach((tab) => {
      const isSelected = tab === targetTab;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
    });
    if (menuPanel && targetTab.id) {
      menuPanel.setAttribute('aria-labelledby', targetTab.id);
    }
    if (triggerSpin) stageStore.spinCup(0.5);
    filterMenu();
  }

  function setFieldError(inputId, message) {
    const input = document.getElementById(inputId);
    const errEl = document.getElementById(`${inputId}-error`);
    if (!input || !errEl) return;
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', errEl.id);
      errEl.textContent = message;
      errEl.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      errEl.textContent = '';
      errEl.hidden = true;
    }
  }

  function validateForm() {
    const nameInput = document.getElementById('visitor-name');
    const guestsInput = document.getElementById('party-size');
    const timeInput = document.getElementById('visit-time');

    const errors = [];
    const nameVal = (nameInput ? nameInput.value : '').trim();
    const guestsNum = Number(guestsInput ? guestsInput.value : '');
    const timeVal = timeInput ? timeInput.value : '';

    if (nameVal.length < 2) {
      setFieldError('visitor-name', 'Check: please enter your name or group name.');
      errors.push(nameInput);
    } else {
      setFieldError('visitor-name', '');
    }

    if (!Number.isInteger(guestsNum) || guestsNum < 1 || guestsNum > 40) {
      setFieldError('party-size', 'Check: enter a group size between 1 and 40.');
      errors.push(guestsInput);
    } else {
      setFieldError('party-size', '');
    }

    if (!timeVal) {
      setFieldError('visit-time', 'Check: select an estimated arrival time (WIT).');
      errors.push(timeInput);
    } else {
      setFieldError('visit-time', '');
    }

    if (errorSummary) {
      if (errors.length > 0) {
        errorSummary.textContent = `Please fix ${errors.length} highlighted field(s) before preparing the message.`;
        errorSummary.hidden = false;
      } else {
        errorSummary.textContent = '';
        errorSummary.hidden = true;
      }
    }

    return { valid: errors.length === 0, firstInvalid: errors[0] || null };
  }

  function buildMessage() {
    const nameVal = (document.getElementById('visitor-name')?.value || '').trim();
    const guestsVal = (document.getElementById('party-size')?.value || '').trim();
    const timeVal = document.getElementById('visit-time')?.value || '';
    const noteRaw = (document.getElementById('visit-note')?.value || '').trim();
    const notePart = noteRaw ? ` Note: ${noteRaw}` : '';
    return `Hi Serenade Banda Neira (@official.serenade), I am ${nameVal} with a group of ${guestsVal} planning to drop by around ${timeVal}. Are you open and is seating available?${notePart}`;
  }

  // Event bindings
  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!isOpen, false);
    });
  }

  drawerLinks.forEach((link) => {
    link.addEventListener('click', () => setDrawerOpen(false, false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuToggle && menuToggle.getAttribute('aria-expanded') === 'true') {
      setDrawerOpen(false, true);
    }
  });

  if (marqueeToggle && tickerBand) {
    marqueeToggle.addEventListener('click', () => {
      const nextPaused = marqueeToggle.getAttribute('aria-pressed') !== 'true';
      marqueeToggle.setAttribute('aria-pressed', String(nextPaused));
      if (tickerBand.classList) {
        tickerBand.classList.toggle('is-paused', nextPaused);
      }
      marqueeToggle.textContent = nextPaused ? 'Resume Motion' : 'Pause Motion';
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab, true));
    tab.addEventListener('keydown', (e) => {
      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (index + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        selectTab(tabs[nextIdx], true);
        tabs[nextIdx].focus();
      }
    });
  });

  if (menuSearch) {
    menuSearch.addEventListener('input', filterMenu);
  }

  if (menuResetBtn) {
    menuResetBtn.addEventListener('click', () => {
      if (menuSearch) menuSearch.value = '';
      selectTab(tabs[0], false);
      if (menuSearch) menuSearch.focus();
    });
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (copyStatus) copyStatus.textContent = '';

      const { valid, firstInvalid } = validateForm();
      if (!valid) {
        if (formResult) formResult.hidden = true;
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute('aria-busy', 'true');
      }
      if (formLoading) formLoading.hidden = false;
      if (formResult) formResult.hidden = true;

      if (submitTimer) clearTimeout(submitTimer);
      submitTimer = setTimeout(() => {
        const msg = buildMessage();
        if (generatedMessage) generatedMessage.textContent = msg;
        if (sendWaBtn) {
          sendWaBtn.setAttribute('href', `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`);
        }
        if (formLoading) formLoading.hidden = true;
        if (formResult) formResult.hidden = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.removeAttribute('aria-busy');
        }
      }, 180);
    });
  }

  if (copyMsgBtn) {
    copyMsgBtn.addEventListener('click', async () => {
      const text = generatedMessage ? generatedMessage.textContent : '';
      if (!text) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          if (copyStatus) {
            copyStatus.textContent = 'Message copied. Paste it into WhatsApp or @official.serenade Instagram DM.';
          }
          return;
        }
        throw new Error('Clipboard unavailable');
      } catch {
        if (copyStatus) {
          copyStatus.textContent = 'Clipboard permission blocked. Please select and copy the draft text above.';
        }
      }
    });
  }

  // Initialize
  updateWitClock();
  filterMenu();
  initSmoothScroll();
  initScrollChoreography();
  initPreloader();
  initPointerInteractions();
  initMagneticButtons();
  setInterval(updateWitClock, 60000);
})();
