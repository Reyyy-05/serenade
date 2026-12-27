(() => {
  'use strict';

  const WA_NUMBER = '6282199687709';

  let activeCategory = 'all';
  let activeChapter = 0;
  let submitTimer = null;

  const menuToggle = document.getElementById('menu-toggle');
  const mobileDrawer = document.getElementById('mobile-nav');
  const drawerLinks = mobileDrawer ? Array.from(mobileDrawer.querySelectorAll('a')) : [];
  const witClockEl = document.getElementById('wit-clock');
  const navWitTimeEl = document.getElementById('nav-wit-time');
  const navOpenDotEl = document.getElementById('nav-open-dot');

  const cupStage = document.getElementById('cup-stage');
  const heroCupImg = document.getElementById('hero-cup-3d');

  const tickerBand = document.getElementById('ticker-band');
  const marqueeToggle = document.getElementById('marquee-toggle');

  const daySection = document.getElementById('evening');
  const chapterTabs = Array.from(document.querySelectorAll('.chapter-tab'));
  const chapterPanels = Array.from(document.querySelectorAll('.day__panel'));
  const chapterPanelWrap = document.getElementById('chapter-panel');
  const chapterFill = document.getElementById('chapter-fill');
  const chapterPrev = document.getElementById('chapter-prev');
  const chapterNext = document.getElementById('chapter-next');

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
        ? `Banda Neira ${timeStr} WIT · Open now (17:00 - 23:00 WIT; last order 22:00 WIT).`
        : `Banda Neira ${timeStr} WIT · Opens tonight at 17:00 - 23:00 WIT.`;
      if (witClockEl) witClockEl.textContent = statusText;
      if (navWitTimeEl) navWitTimeEl.textContent = `${timeStr} WIT`;
      if (navOpenDotEl && navOpenDotEl.classList) {
        navOpenDotEl.classList.toggle('is-open', isOpen);
      }
    } catch {
      if (witClockEl) witClockEl.textContent = 'Banda Neira operates in Eastern Indonesian Time (WIT / UTC+9).';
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

  // KVART-inspired 3D cup pointer tilt & gentle scroll parallax (motion-safe, zero idle loop)
  function initCupParallax() {
    if (!cupStage || !heroCupImg || prefersReducedMotion()) return;

    let tiltX = 0;
    let tiltY = 0;
    let scrollYOffset = 0;
    let scrollRot = 0;
    let rafId = 0;

    const applyTransform = () => {
      rafId = 0;
      heroCupImg.style.transform =
        `translate3d(0, ${scrollYOffset.toFixed(1)}px, 0) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) rotateZ(${scrollRot.toFixed(2)}deg)`;
    };

    const scheduleRender = () => {
      if (rafId || prefersReducedMotion()) return;
      if (typeof window.requestAnimationFrame === 'function') {
        rafId = window.requestAnimationFrame(applyTransform);
      } else {
        applyTransform();
      }
    };

    cupStage.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || prefersReducedMotion()) return;
      if (typeof cupStage.getBoundingClientRect !== 'function') return;
      const rect = cupStage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      tiltY = nx * 12;
      tiltX = -ny * 9;
      scheduleRender();
    });

    cupStage.addEventListener('pointerleave', () => {
      tiltX = 0;
      tiltY = 0;
      scheduleRender();
    });

    if (typeof window.addEventListener === 'function') {
      window.addEventListener(
        'scroll',
        () => {
          if (prefersReducedMotion()) return;
          const y = Math.min(window.scrollY || 0, 520);
          scrollYOffset = y * 0.09;
          scrollRot = -y * 0.012;
          scheduleRender();
        },
        { passive: true }
      );
    }
  }

  function selectChapter(index) {
    const count = chapterPanels.length;
    if (count === 0) return;
    activeChapter = ((index % count) + count) % count;

    if (daySection) {
      daySection.setAttribute('data-phase', String(activeChapter));
    }

    chapterPanels.forEach((panel, idx) => {
      panel.hidden = idx !== activeChapter;
    });

    chapterTabs.forEach((tab, idx) => {
      const selected = idx === activeChapter;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && chapterPanelWrap) {
        chapterPanelWrap.setAttribute('aria-labelledby', tab.id);
      }
    });

    if (chapterFill) {
      const pct = ((activeChapter + 1) / count) * 100;
      chapterFill.style.width = `${pct}%`;
    }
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

  chapterTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => selectChapter(idx));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const nextIdx = (idx + 1) % chapterTabs.length;
        selectChapter(nextIdx);
        chapterTabs[nextIdx].focus();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prevIdx = (idx - 1 + chapterTabs.length) % chapterTabs.length;
        selectChapter(prevIdx);
        chapterTabs[prevIdx].focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        selectChapter(0);
        chapterTabs[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        const last = chapterTabs.length - 1;
        selectChapter(last);
        chapterTabs[last].focus();
      }
    });
  });

  if (chapterPrev) {
    chapterPrev.addEventListener('click', () => selectChapter(activeChapter - 1));
  }

  if (chapterNext) {
    chapterNext.addEventListener('click', () => selectChapter(activeChapter + 1));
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

  // Initial render
  updateWitClock();
  selectChapter(0);
  filterMenu();
  initCupParallax();
  initMagneticButtons();
  setInterval(updateWitClock, 60000);
})();
