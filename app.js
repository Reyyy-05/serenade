(() => {
  'use strict';

  const WA_NUMBER = '6282199687709';
  const INTRO_EVENT = 'serenade:intro';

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

  // KVART-style wavy preloader SVG path & reveal sequence
  function initPreloader() {
    if (!preloader) {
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
    gsap.to(state, { p: 0.84, duration: 1.15, ease: 'power2.inOut', onUpdate: renderProgress });

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const elapsed = ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt) / 1000;
      const wait = Math.max(0, 0.75 - elapsed);
      gsap
        .timeline({ delay: wait })
        .to(state, { p: 1, duration: 0.42, ease: 'power2.out', onUpdate: renderProgress, overwrite: true })
        .to('[data-pre-fade]', { y: -22, autoAlpha: 0, duration: 0.4, ease: 'power2.in', stagger: 0.05 }, '+=0.08')
        .add(() => {
          window.dispatchEvent(new Event(INTRO_EVENT));
        }, '-=0.14')
        .to(preloader, { yPercent: -100, duration: 1.05, ease: 'expo.inOut' }, '<')
        .add(() => {
          preloader.hidden = true;
        });
    };

    const onReady = () => finish();
    if (heroCupImg && heroCupImg.complete) {
      onReady();
    } else if (heroCupImg) {
      heroCupImg.addEventListener('load', onReady, { once: true });
      heroCupImg.addEventListener('error', onReady, { once: true });
    } else {
      onReady();
    }
    setTimeout(finish, 2600);
  }

  // Lenis smooth wheel scroll synced to GSAP ticker & ScrollTrigger
  function initSmoothScroll() {
    if (prefersReducedMotion() || !window.Lenis || !hasGsap()) return;
    const { gsap, ScrollTrigger, Lenis } = window;

    lenisInstance = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      respectReducedMotion: true
    });

    lenisInstance.on('scroll', ScrollTrigger.update);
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

  // KVART scroll choreography: traveling 3D cup, pinned horizontal evening, reveals, footer rise
  function initScrollChoreography() {
    if (!hasGsap()) return;
    const { gsap, ScrollTrigger, SplitText } = window;
    const plugins = [ScrollTrigger];
    if (SplitText) plugins.push(SplitText);
    gsap.registerPlugin(...plugins);

    const reduced = prefersReducedMotion();
    if (reduced) return;

    // Intro reveal setup
    gsap.set('[data-hero-letter]', { y: 240 });
    gsap.set('[data-hero-fade]', { autoAlpha: 0, y: 18 });
    gsap.set('[data-nav]', { autoAlpha: 0, y: -14 });
    if (cupIntroEl) gsap.set(cupIntroEl, { y: 90, scale: 0.86, autoAlpha: 0 });

    const runIntro = () => {
      const tl = gsap.timeline();
      tl.to('[data-hero-letter]', {
        y: 0,
        duration: 1.5,
        ease: 'expo.out',
        stagger: { each: 0.06, from: 'center' }
      }, 0.04);
      if (cupIntroEl) {
        tl.to(cupIntroEl, { y: 0, scale: 1, autoAlpha: 1, duration: 2.0, ease: 'expo.out' }, 0.22);
      }
      tl.to('[data-hero-fade]', { autoAlpha: 1, y: 0, duration: 1.0, ease: 'power3.out', stagger: 0.06 }, 0.65)
        .to('[data-nav]', { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0.8);
    };

    window.addEventListener(INTRO_EVENT, runIntro, { once: true });

    // Keyframe poses for the single fixed 3D cup travelling through every section
    const DESKTOP_POSES = {
      hero:     { xPercent: -50, yPercent: -50, x: '0vw',   y: '-2vh',  scale: 1.02, rotateZ: -5,  rotateY: -10, rotateX: 6  },
      manifest: { xPercent: -50, yPercent: -50, x: '29vw',  y: '2vh',   scale: 0.92, rotateZ: 12,  rotateY: 16,  rotateX: 10 },
      day:      { xPercent: -50, yPercent: -50, x: '-23vw', y: '-2vh',  scale: 0.98, rotateZ: -8,  rotateY: -14, rotateX: 5  },
      dayEnd:   { xPercent: -50, yPercent: -50, x: '-22vw', y: '0vh',   scale: 0.98, rotateZ: 7,   rotateY: 14,  rotateX: 7  },
      menu:     { xPercent: -50, yPercent: -50, x: '34vw',  y: '-4vh',  scale: 0.86, rotateZ: 11,  rotateY: 15,  rotateX: 8  },
      stmtIn:   { xPercent: -50, yPercent: -50, x: '68vw',  y: '14vh',  scale: 1.04, rotateZ: -20, rotateY: -18, rotateX: 4  },
      stmtOut:  { xPercent: -50, yPercent: -50, x: '-68vw', y: '-14vh', scale: 1.04, rotateZ: 20,  rotateY: 18,  rotateX: 4  },
      visit:    { xPercent: -50, yPercent: -50, x: '32vw',  y: '28vh',  scale: 0.72, rotateZ: -7,  rotateY: -10, rotateX: 6  },
      footer:   { xPercent: -50, yPercent: -50, x: '0vw',   y: '6vh',   scale: 0.84, rotateZ: 0,   rotateY: 0,   rotateX: 8  }
    };

    const MOBILE_POSES = {
      hero:     { xPercent: -50, yPercent: -50, x: '0vw',   y: '12vh',  scale: 0.88, rotateZ: -4,  rotateY: -8,  rotateX: 5  },
      manifest: { xPercent: -50, yPercent: -50, x: '34vw',  y: '34vh',  scale: 0.62, rotateZ: 10,  rotateY: 12,  rotateX: 6  },
      day:      { xPercent: -50, yPercent: -50, x: '0vw',   y: '-16vh', scale: 0.78, rotateZ: -6,  rotateY: -10, rotateX: 5  },
      dayEnd:   { xPercent: -50, yPercent: -50, x: '0vw',   y: '-16vh', scale: 0.78, rotateZ: 6,   rotateY: 10,  rotateX: 5  },
      menu:     { xPercent: -50, yPercent: -50, x: '44vw',  y: '38vh',  scale: 0.52, rotateZ: 12,  rotateY: 12,  rotateX: 6  },
      stmtIn:   { xPercent: -50, yPercent: -50, x: '78vw',  y: '18vh',  scale: 0.82, rotateZ: -16, rotateY: -12, rotateX: 4  },
      stmtOut:  { xPercent: -50, yPercent: -50, x: '-78vw', y: '-18vh', scale: 0.82, rotateZ: 16,  rotateY: 12,  rotateX: 4  },
      visit:    { xPercent: -50, yPercent: -50, x: '46vw',  y: '42vh',  scale: 0.5,  rotateZ: -6,  rotateY: -8,  rotateX: 4  },
      footer:   { xPercent: -50, yPercent: -50, x: '0vw',   y: '0vh',   scale: 0.72, rotateZ: 0,   rotateY: 0,   rotateX: 6  }
    };

    // 4 WCAG AA verified Banda Neira evening palettes for the pinned horizontal chapter track
    const PHASE_PALETTE = [
      { bg: '#A4441D', fg: '#FFF0DF', navBg: 'rgba(164, 68, 29, 0.84)' },   // 17h Banda Dusk
      { bg: '#EBDCC5', fg: '#1A110B', navBg: 'rgba(235, 220, 197, 0.88)' }, // 19h Warm Bistro Lantern
      { bg: '#0B1A24', fg: '#E8DAC5', navBg: 'rgba(11, 26, 36, 0.86)' },    // 21h Deep Banda Sea Night
      { bg: '#2A190F', fg: '#F0E2CD', navBg: 'rgba(42, 25, 15, 0.86)' }     // 22h Espresso Last Call
    ];

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktop: '(min-width: 768px)',
        mobile: '(max-width: 767px)'
      },
      (context) => {
        const { desktop } = context.conditions;
        const poses = desktop ? DESKTOP_POSES : MOBILE_POSES;

        if (cupEl) gsap.set(cupEl, poses.hero);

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
              );
          }

          // Restore espresso nav colors when leaving #evening above or below
          ScrollTrigger.create({
            trigger: dayEl,
            start: 'top 64px',
            end: endPan,
            onEnter: () => gsap.to(rootEl, { '--nav-fg': PHASE_PALETTE[0].fg, '--nav-bg': PHASE_PALETTE[0].navBg, duration: 0.3 }),
            onLeave: () => gsap.to(rootEl, { '--nav-fg': '#EADCC7', '--nav-bg': 'rgba(13, 9, 7, 0.78)', duration: 0.35 }),
            onLeaveBack: () => gsap.to(rootEl, { '--nav-fg': '#EADCC7', '--nav-bg': 'rgba(13, 9, 7, 0.78)', duration: 0.35 })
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

        // 2. Traveling 3D Cup Choreography (exact KVART segment transitions)
        if (cupEl) {
          const leg = (fromPose, toPose, triggerSel, start, end, ease = 'power1.inOut') => {
            const target = typeof triggerSel === 'string' ? document.querySelector(triggerSel) : triggerSel;
            if (!target) return;
            gsap.fromTo(
              cupEl,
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

          leg(poses.hero, poses.manifest, '#story', 'top bottom', 'top 15%');
          if (dayEl) {
            leg(poses.manifest, poses.day, dayEl, 'top bottom', 'top top');
            leg(poses.day, poses.dayEnd, dayEl, 'top top', endPan, 'none');
          }
          leg(poses.dayEnd, poses.menu, '#menu', 'top bottom', 'top 20%');
          leg(poses.menu, poses.stmtIn, '[data-statement]', 'top bottom', 'top top');
          leg(poses.stmtIn, poses.stmtOut, '[data-statement]', 'top top', 'bottom bottom', 'none');
          leg(poses.stmtOut, poses.visit, '#visit', 'top bottom', 'top 15%');
          leg(poses.visit, poses.footer, '[data-footer]', 'top bottom', 'bottom bottom');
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

  // Subtle pointer tilt on cup & progressive trailing cursor ring (never hides OS cursor)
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

        if (heroCupImg && window.innerWidth >= 768) {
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

  function selectTab(targetTab) {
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
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (e) => {
      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (index + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        selectTab(tabs[nextIdx]);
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
      selectTab(tabs[0]);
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
