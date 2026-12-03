/**
 * GeerSoft IT Solutions — Bespoke Quantum Reticle & Neural Ribbon Cursor
 * Global across all pages (Desktop fine-pointer only)
 * Zero interference with clicks, modals, inputs, or existing 3D card tilt.
 */
(function () {
  'use strict';

  function initQuantumCursor() {
    const canHover =
      window.matchMedia &&
      window.matchMedia('(pointer: fine)').matches &&
      window.matchMedia('(hover: hover)').matches;
    const reducedMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!canHover || reducedMotion) return;

    // -----------------------------------------------------------------------
    // 1. Theme & Mode Color Palette Reader
    // -----------------------------------------------------------------------
    const CURSOR_THEMES = {
      'cyber-blue': {
        dark: { primary: '56, 189, 248', secondary: '59, 130, 246', core: '224, 242, 254' },
        light: { primary: '37, 99, 235', secondary: '2, 132, 199', core: '37, 99, 235' },
      },
      'quantum-violet': {
        dark: { primary: '192, 132, 252', secondary: '139, 92, 246', core: '243, 232, 255' },
        light: { primary: '109, 40, 217', secondary: '79, 70, 229', core: '109, 40, 217' },
      },
      'matrix-emerald': {
        dark: { primary: '52, 211, 153', secondary: '16, 185, 129', core: '209, 250, 229' },
        light: { primary: '5, 150, 105', secondary: '13, 148, 136', core: '5, 150, 105' },
      },
      'solar-amber': {
        dark: { primary: '251, 191, 36', secondary: '249, 115, 22', core: '254, 243, 199' },
        light: { primary: '234, 88, 12', secondary: '217, 119, 6', core: '234, 88, 12' },
      },
    };

    function getCursorPalette() {
      const themeId =
        document.body.getAttribute('data-theme') ||
        document.documentElement.getAttribute('data-theme') ||
        'cyber-blue';
      const isLight =
        document.body.getAttribute('data-mode') === 'light' ||
        document.documentElement.getAttribute('data-mode') === 'light';
      const set = CURSOR_THEMES[themeId] || CURSOR_THEMES['cyber-blue'];
      return { isLight: isLight, colors: isLight ? set.light : set.dark };
    }

    let palette = getCursorPalette();
    window.addEventListener('geersoft:themechange', function () {
      palette = getCursorPalette();
    });
    window.addEventListener('geersoft:modechange', function () {
      palette = getCursorPalette();
    });

    // -----------------------------------------------------------------------
    // 2. Build Overlay Canvas & Precision SVG Reticle DOM
    // -----------------------------------------------------------------------
    const canvas = document.createElement('canvas');
    canvas.id = 'gs-cursor-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');

    const root = document.createElement('div');
    root.className = 'gs-cursor-root';
    root.setAttribute('aria-hidden', 'true');

    const reticleEl = document.createElement('div');
    reticleEl.className = 'gs-cursor-reticle';
    reticleEl.innerHTML =
      '<svg class="gs-cursor-svg" viewBox="0 0 48 48">' +
      '<circle class="gs-reticle-ring-outer" cx="24" cy="24" r="19" />' +
      '<circle class="gs-reticle-ring-inner" cx="24" cy="24" r="13" />' +
      '<g class="gs-reticle-ticks">' +
      '<line x1="24" y1="1.5" x2="24" y2="5.5" />' +
      '<line x1="24" y1="42.5" x2="24" y2="46.5" />' +
      '<line x1="1.5" y1="24" x2="5.5" y2="24" />' +
      '<line x1="42.5" y1="24" x2="46.5" y2="24" />' +
      '</g>' +
      '</svg>' +
      '<span class="gs-cursor-label" id="gsCursorLabel">VIEW</span>';

    const coreEl = document.createElement('div');
    coreEl.className = 'gs-cursor-core';
    coreEl.innerHTML = '<span class="gs-cursor-core-gem"></span>';

    root.appendChild(reticleEl);
    root.appendChild(coreEl);
    document.body.appendChild(canvas);
    document.body.appendChild(root);

    const labelEl = document.getElementById('gsCursorLabel');

    // -----------------------------------------------------------------------
    // 3. High-DPI Canvas Resize
    // -----------------------------------------------------------------------
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = 1;

    function resizeCursorCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
    }
    resizeCursorCanvas();
    window.addEventListener('resize', resizeCursorCanvas, { passive: true });

    // -----------------------------------------------------------------------
    // 4. Physics State: Core, Reticle, Neural Ribbon, Sparks & Click Waves
    // -----------------------------------------------------------------------
    let isActive = false;
    let isVisible = false;
    let mx = vw * 0.5;
    let my = vh * 0.5;
    let rx = mx;
    let ry = my;
    let prevRx = rx;
    let prevRy = ry;
    let lastMoveTime = 0;

    // 14-node trailing ribbon
    const RIBBON_LEN = 14;
    const ribbon = [];
    for (let i = 0; i < RIBBON_LEN; i++) {
      ribbon.push({ x: mx, y: my });
    }

    const sparks = [];
    const waves = [];
    let rafId = null;

    function ensureLoop() {
      if (!rafId && isActive) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function activateCursor(x, y) {
      if (!isActive) {
        isActive = true;
        document.documentElement.classList.add('gs-cursor-enabled');
        mx = rx = prevRx = x;
        my = ry = prevRy = y;
        for (let i = 0; i < RIBBON_LEN; i++) {
          ribbon[i].x = x;
          ribbon[i].y = y;
        }
      }
      if (!isVisible) {
        isVisible = true;
        root.classList.add('is-visible');
        canvas.classList.add('is-visible');
      }
    }

    // -----------------------------------------------------------------------
    // 5. Context-Aware Hover State & Magnetic CTA Pull
    // -----------------------------------------------------------------------
    const TEXT_SELECTOR =
      'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable="true"]';
    const CTA_SELECTOR =
      '.btn-ai-primary, .btn-cta-quote, .btn-header-wa-pill, .btn-header-email-pill, .btn-copilot-run, .btn-modal-next, .btn-drawer-quote, button:not(.port-filter-btn):not(.tech-pill-tab)';
    const CARD_SELECTOR =
      '.browser-mockup-card, .service-card, .portfolio-card, [onclick*="openPortfolioModal"], [onclick*="openServiceModal"]';
    const LINK_SELECTOR =
      'a, [role="button"], .port-filter-btn, .tech-pill-tab, .sprint-tab-btn, .lifecycle-step-pill, .copilot-preset-chip, .estimator-option-label, .process-step-item, label';
    const MAGNETIC_SELECTOR =
      '.btn-ai-primary, .btn-cta-quote, .btn-header-wa-pill, .btn-header-email-pill, .btn-copilot-run';

    let activeMagneticEl = null;

    function clearMagnetic() {
      if (activeMagneticEl) {
        activeMagneticEl.style.translate = '';
        activeMagneticEl = null;
      }
    }

    function updateHoverContext(target) {
      root.classList.remove('is-cta', 'is-link', 'is-card', 'is-text');
      if (!target || !target.closest) return;

      if (target.closest(TEXT_SELECTOR)) {
        root.classList.add('is-text');
        clearMagnetic();
        return;
      }

      const ctaEl = target.closest(CTA_SELECTOR);
      if (ctaEl) {
        root.classList.add('is-cta');
        return;
      }

      const linkEl = target.closest(LINK_SELECTOR);
      if (linkEl) {
        const cardParent = target.closest(CARD_SELECTOR);
        if (cardParent && (linkEl === cardParent || cardParent.contains(linkEl))) {
          // If hovering a direct button/link inside a card, use link state; otherwise card badge
          if (linkEl.tagName === 'A' || linkEl.tagName === 'BUTTON') {
            root.classList.add('is-link');
            return;
          }
        } else {
          root.classList.add('is-link');
          return;
        }
      }

      const cardEl = target.closest(CARD_SELECTOR);
      if (cardEl) {
        root.classList.add('is-card');
        if (labelEl) {
          if (
            cardEl.classList.contains('browser-mockup-card') ||
            cardEl.classList.contains('portfolio-card') ||
            (cardEl.getAttribute('onclick') || '').indexOf('Portfolio') !== -1
          ) {
            labelEl.textContent = 'CASE STUDY';
          } else if (
            cardEl.classList.contains('service-card') ||
            (cardEl.getAttribute('onclick') || '').indexOf('Service') !== -1
          ) {
            labelEl.textContent = 'EXPLORE';
          } else {
            labelEl.textContent = 'VIEW';
          }
        }
      }
    }

    function updateMagneticPull(target, x, y) {
      if (!target || !target.closest) {
        clearMagnetic();
        return;
      }
      const magEl = target.closest(MAGNETIC_SELECTOR);
      if (!magEl) {
        clearMagnetic();
        return;
      }
      if (activeMagneticEl && activeMagneticEl !== magEl) {
        activeMagneticEl.style.translate = '';
      }
      activeMagneticEl = magEl;
      magEl.classList.add('gs-magnetic');
      const rect = magEl.getBoundingClientRect();
      const dx = (x - (rect.left + rect.width / 2)) / (rect.width / 2);
      const dy = (y - (rect.top + rect.height / 2)) / (rect.height / 2);
      const pullX = Math.max(-6, Math.min(6, dx * 6));
      const pullY = Math.max(-5, Math.min(5, dy * 5));
      magEl.style.translate = pullX.toFixed(1) + 'px ' + pullY.toFixed(1) + 'px';
    }

    // -----------------------------------------------------------------------
    // 6. Event Listeners
    // -----------------------------------------------------------------------
    window.addEventListener(
      'mousemove',
      function (e) {
        const x = e.clientX;
        const y = e.clientY;
        activateCursor(x, y);

        const speed = Math.hypot(x - mx, y - my);
        mx = x;
        my = y;
        lastMoveTime = performance.now();

        // 0ms-lag core positioning
        coreEl.style.transform =
          'translate3d(' + mx.toFixed(1) + 'px, ' + my.toFixed(1) + 'px, 0)';

        // Emit subtle micro-photon sparks on brisk movement
        if (speed > 8 && sparks.length < 28) {
          const count = speed > 24 ? 2 : 1;
          for (let s = 0; s < count; s++) {
            const angle = Math.random() * Math.PI * 2;
            const vel = 0.4 + Math.random() * 1.1;
            sparks.push({
              x: mx + (Math.random() - 0.5) * 6,
              y: my + (Math.random() - 0.5) * 6,
              vx: Math.cos(angle) * vel,
              vy: Math.sin(angle) * vel,
              life: 1,
              size: 1.1 + Math.random() * 1.1,
            });
          }
        }

        updateHoverContext(e.target);
        updateMagneticPull(e.target, x, y);
        ensureLoop();
      },
      { passive: true }
    );

    window.addEventListener(
      'mousedown',
      function (e) {
        if (e.button !== 0) return;
        activateCursor(e.clientX, e.clientY);
        root.classList.add('is-pressed');
        lastMoveTime = performance.now();

        // Emit Quantum Click Shockwave
        waves.push({
          x: e.clientX,
          y: e.clientY,
          r: 6,
          maxR: 38,
          alpha: 0.9,
          angleOffset: Math.random() * Math.PI,
        });
        ensureLoop();
      },
      { passive: true }
    );

    window.addEventListener(
      'mouseup',
      function () {
        root.classList.remove('is-pressed');
      },
      { passive: true }
    );

    document.addEventListener(
      'mouseleave',
      function () {
        isVisible = false;
        root.classList.remove('is-visible');
        canvas.classList.remove('is-visible');
        clearMagnetic();
      },
      { passive: true }
    );

    // Disable gracefully if touch interaction occurs (hybrid laptops)
    window.addEventListener(
      'touchstart',
      function () {
        isActive = false;
        isVisible = false;
        document.documentElement.classList.remove('gs-cursor-enabled');
        root.classList.remove('is-visible');
        canvas.classList.remove('is-visible');
        clearMagnetic();
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { passive: true }
    );

    // -----------------------------------------------------------------------
    // 7. 60fps Animation Frame Loop (Reticle Spring + Neural Ribbon + Waves)
    // -----------------------------------------------------------------------
    function tick(now) {
      // Smooth spring lerp for outer reticle
      prevRx = rx;
      prevRy = ry;
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;

      const vx = rx - prevRx;
      const vy = ry - prevRy;
      const vel = Math.hypot(vx, vy);
      const stretch = Math.min(vel * 0.016, 0.24);
      const moveAngle = vel > 0.35 ? Math.atan2(vy, vx) : 0;

      // Apply position + velocity squash/stretch only when not showing text/card pill
      if (
        !root.classList.contains('is-card') &&
        !root.classList.contains('is-text') &&
        stretch > 0.01
      ) {
        const deg = (moveAngle * 180) / Math.PI;
        reticleEl.style.transform =
          'translate3d(' +
          rx.toFixed(1) +
          'px, ' +
          ry.toFixed(1) +
          'px, 0) rotate(' +
          deg.toFixed(1) +
          'deg) scale(' +
          (1 + stretch).toFixed(3) +
          ', ' +
          (1 - stretch * 0.42).toFixed(3) +
          ')';
      } else {
        reticleEl.style.transform =
          'translate3d(' + rx.toFixed(1) + 'px, ' + ry.toFixed(1) + 'px, 0)';
      }

      // Update 14-node trailing ribbon physics
      ribbon[0].x += (mx - ribbon[0].x) * 0.55;
      ribbon[0].y += (my - ribbon[0].y) * 0.55;
      for (let i = 1; i < RIBBON_LEN; i++) {
        ribbon[i].x += (ribbon[i - 1].x - ribbon[i].x) * 0.42;
        ribbon[i].y += (ribbon[i - 1].y - ribbon[i].y) * 0.42;
      }

      // Render Canvas Layer
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      const c = palette.colors;
      const isLight = palette.isLight;

      // A) Luminous Tapered Neural Ribbon
      const ribbonDist = Math.hypot(
        ribbon[0].x - ribbon[RIBBON_LEN - 1].x,
        ribbon[0].y - ribbon[RIBBON_LEN - 1].y
      );
      if (isVisible && ribbonDist > 1.2) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 0; i < RIBBON_LEN - 1; i++) {
          const p1 = ribbon[i];
          const p2 = ribbon[i + 1];
          const t = 1 - i / (RIBBON_LEN - 1);
          const alpha = t * t * (isLight ? 0.38 : 0.58);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle =
            'rgba(' + c.primary + ', ' + alpha.toFixed(3) + ')';
          ctx.lineWidth = Math.max(0.5, t * 3.2);
          ctx.stroke();
        }
      }

      // B) Micro-Photon Sparks
      for (let s = sparks.length - 1; s >= 0; s--) {
        const sp = sparks[s];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.96;
        sp.vy *= 0.96;
        sp.life -= 0.042;
        if (sp.life <= 0) {
          sparks.splice(s, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
        ctx.fillStyle =
          'rgba(' +
          c.core +
          ', ' +
          (sp.life * (isLight ? 0.65 : 0.88)).toFixed(3) +
          ')';
        ctx.fill();
      }

      // C) Quantum Click Shockwaves
      for (let w = waves.length - 1; w >= 0; w--) {
        const wv = waves[w];
        wv.r += (wv.maxR - wv.r) * 0.18 + 0.8;
        wv.alpha *= 0.87;
        if (wv.alpha <= 0.03 || wv.r >= wv.maxR) {
          waves.splice(w, 1);
          continue;
        }

        // Primary outer ring
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.strokeStyle =
          'rgba(' + c.primary + ', ' + wv.alpha.toFixed(3) + ')';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Inner echo ring
        if (wv.r > 10) {
          ctx.beginPath();
          ctx.arc(wv.x, wv.y, wv.r * 0.58, 0, Math.PI * 2);
          ctx.strokeStyle =
            'rgba(' + c.secondary + ', ' + (wv.alpha * 0.65).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // 6 radial micro-burst ticks
        for (let k = 0; k < 6; k++) {
          const ang = wv.angleOffset + (k * Math.PI) / 3;
          const r1 = wv.r * 0.88;
          const r2 = wv.r + 4.5;
          ctx.beginPath();
          ctx.moveTo(wv.x + Math.cos(ang) * r1, wv.y + Math.sin(ang) * r1);
          ctx.lineTo(wv.x + Math.cos(ang) * r2, wv.y + Math.sin(ang) * r2);
          ctx.strokeStyle =
            'rgba(' + c.core + ', ' + (wv.alpha * 0.85).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // Auto-pause RAF when idle and settled
      const idleMs = now - lastMoveTime;
      const settled =
        Math.hypot(mx - rx, my - ry) < 0.25 &&
        ribbonDist < 0.6 &&
        sparks.length === 0 &&
        waves.length === 0;

      if (idleMs > 1200 && settled) {
        ctx.clearRect(0, 0, vw, vh);
        rafId = null;
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initQuantumCursor);
  } else {
    initQuantumCursor();
  }
})();
