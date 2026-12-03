/**
 * GeerSoft IT Solutions — Enterprise Homepage Animation Controller
 * Scoped strictly to body.is-home-page (index.php)
 * Zero interference with existing ai-home.js handlers, modals, or 3D card tilt.
 */
(function () {
  'use strict';

  function initHomeAnimations() {
    if (!document.body || !document.body.classList.contains('is-home-page')) {
      return;
    }

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      document.documentElement.classList.remove('gs-anim-ready');
      return;
    }

    document.documentElement.classList.add('gs-anim-ready');

    const isFinePointer =
      window.matchMedia && window.matchMedia('(pointer: fine)').matches;

    // -----------------------------------------------------------------------
    // 1. Subtle Top Scroll Progress Hairline
    // -----------------------------------------------------------------------
    const progressWrap = document.createElement('div');
    progressWrap.className = 'gs-scroll-progress';
    progressWrap.setAttribute('aria-hidden', 'true');
    const progressBar = document.createElement('div');
    progressBar.className = 'gs-scroll-progress-bar';
    progressWrap.appendChild(progressBar);
    document.body.appendChild(progressWrap);

    let scrollTicking = false;
    function updateScrollProgress() {
      scrollTicking = false;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        progressBar.style.transform = 'scaleX(0)';
        return;
      }
      const ratio = Math.min(Math.max(window.scrollY / docHeight, 0), 1);
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }

    window.addEventListener(
      'scroll',
      function () {
        if (!scrollTicking) {
          scrollTicking = true;
          requestAnimationFrame(updateScrollProgress);
        }
      },
      { passive: true }
    );
    window.addEventListener('resize', updateScrollProgress, { passive: true });
    updateScrollProgress();

    // -----------------------------------------------------------------------
    // 2. Hero Visual Subtle Pointer Parallax (Desktop Fine Pointer)
    // -----------------------------------------------------------------------
    const heroSection = document.getElementById('hero');
    const heroStage = document.querySelector('#hero .hero-seamless-stage');
    if (heroSection && heroStage && isFinePointer) {
      let targetX = 0;
      let targetY = 0;
      let currentX = 0;
      let currentY = 0;
      let parallaxRaf = null;

      function animateParallax() {
        currentX += (targetX - currentX) * 0.08;
        currentY += (targetY - currentY) * 0.08;
        heroStage.style.transform =
          'translate3d(' +
          currentX.toFixed(2) +
          'px, ' +
          currentY.toFixed(2) +
          'px, 0)';

        if (
          Math.abs(targetX - currentX) > 0.05 ||
          Math.abs(targetY - currentY) > 0.05
        ) {
          parallaxRaf = requestAnimationFrame(animateParallax);
        } else {
          parallaxRaf = null;
        }
      }

      heroSection.addEventListener(
        'mousemove',
        function (e) {
          if (window.innerWidth < 992) return;
          const rect = heroSection.getBoundingClientRect();
          const relX = (e.clientX - rect.left) / rect.width - 0.5;
          const relY = (e.clientY - rect.top) / rect.height - 0.5;
          targetX = relX * 14;
          targetY = relY * 10;
          if (!parallaxRaf) {
            parallaxRaf = requestAnimationFrame(animateParallax);
          }
        },
        { passive: true }
      );

      heroSection.addEventListener('mouseleave', function () {
        targetX = 0;
        targetY = 0;
        if (!parallaxRaf) {
          parallaxRaf = requestAnimationFrame(animateParallax);
        }
      });
    }

    // -----------------------------------------------------------------------
    // 3. Scroll-Triggered Reveal Choreography (IntersectionObserver)
    // -----------------------------------------------------------------------
    const revealTargets = [];

    function registerReveal(elements, options) {
      const opts = options || {};
      const stagger = opts.stagger || 0;
      const modulo = opts.modulo || 0;
      const variant = opts.variant || '';

      Array.prototype.forEach.call(elements, function (el, idx) {
        if (!el || el.classList.contains('gs-reveal')) return;
        el.classList.add('gs-reveal');
        if (variant) el.classList.add(variant);
        const stepIdx = modulo > 0 ? idx % modulo : idx;
        const delayMs = stepIdx * stagger;
        if (delayMs > 0) {
          el.style.setProperty('--gs-delay', delayMs + 'ms');
        }
        revealTargets.push(el);
      });
    }

    // Section headers (excluding hero)
    registerReveal(
      document.querySelectorAll(
        'section:not(#hero) .section-tagline, section:not(#hero) .section-heading, section:not(#hero) .section-description, section:not(#hero) .hero-badge'
      ),
      { stagger: 60, modulo: 3 }
    );

    // Trust metrics & pills
    registerReveal(document.querySelectorAll('#trust .row > [class*="col-"]'), {
      stagger: 80,
      modulo: 4,
    });
    registerReveal(document.querySelectorAll('#trust .expertise-pill'), {
      stagger: 55,
      modulo: 5,
    });
    registerReveal(document.querySelectorAll('#trust .client-marquee-container'));

    // Services (animate column wrappers so .tilt-3d inline transform is untouched)
    registerReveal(
      document.querySelectorAll('#services .row > [class*="col-"]'),
      { stagger: 85, modulo: 3 }
    );

    // AI & Business Automation
    registerReveal(
      document.querySelectorAll(
        '#ai-automation .automation-showcase-box > .row:first-child > [class*="col-"]'
      ),
      { stagger: 80, modulo: 4 }
    );
    const aiPipelineRowCols = document.querySelectorAll(
      '#ai-automation .automation-showcase-box > .row:nth-of-type(2) > [class*="col-"]'
    );
    if (aiPipelineRowCols[0]) {
      registerReveal([aiPipelineRowCols[0]], { variant: 'gs-reveal-left' });
    }
    if (aiPipelineRowCols[1]) {
      registerReveal([aiPipelineRowCols[1]], {
        variant: 'gs-reveal-right',
        stagger: 90,
      });
    }
    registerReveal(
      document.querySelectorAll('#ai-automation .workflow-sim-container'),
      { variant: 'gs-reveal-scale' }
    );

    // Portfolio
    registerReveal(document.querySelectorAll('#portfolio .portfolio-filter-bar'));
    registerReveal(document.querySelectorAll('#portfolio .portfolio-col-item'), {
      stagger: 85,
      modulo: 3,
    });

    // Engineering Lifecycle
    const lifecycleCols = document.querySelectorAll(
      '#lifecycle-hub > .row > [class*="col-"]'
    );
    if (lifecycleCols[0]) {
      registerReveal([lifecycleCols[0]], { variant: 'gs-reveal-left' });
    }
    if (lifecycleCols[1]) {
      registerReveal([lifecycleCols[1]], { variant: 'gs-reveal-right' });
    }
    registerReveal(
      document.querySelectorAll(
        '#process .process-timeline-wrap .row > [class*="col-"]'
      ),
      { stagger: 70, modulo: 4 }
    );

    // Live Sprint Telemetry
    registerReveal(
      document.querySelectorAll('#sprint-telemetry .sprint-nav-tabs')
    );
    registerReveal(
      document.querySelectorAll('#sprint-telemetry .sprint-display-card'),
      { variant: 'gs-reveal-scale' }
    );

    // Cost Estimator
    const estimatorCols = document.querySelectorAll(
      '#cost-estimator .row.align-items-stretch > [class*="col-"]'
    );
    if (estimatorCols[0]) {
      registerReveal([estimatorCols[0]], { variant: 'gs-reveal-left' });
    }
    if (estimatorCols[1]) {
      registerReveal([estimatorCols[1]], { variant: 'gs-reveal-right' });
    }

    // AI Architect Copilot
    registerReveal(document.querySelectorAll('#ai-architect .copilot-box'), {
      variant: 'gs-reveal-scale',
    });

    // Tech Stack
    registerReveal(document.querySelectorAll('#tech-stack .tech-category-pills'));
    registerReveal(document.querySelectorAll('#tech-stack .tech-card-item'), {
      stagger: 40,
      modulo: 8,
    });

    // Before vs After Matrix
    const matrixCols = document.querySelectorAll(
      '#engineering-matrix .row.align-items-stretch > [class*="col-"]'
    );
    if (matrixCols[0]) {
      registerReveal([matrixCols[0]], { variant: 'gs-reveal-left' });
    }
    if (matrixCols[1]) {
      registerReveal([matrixCols[1]], { variant: 'gs-reveal-right' });
    }
    registerReveal(document.querySelectorAll('#engineering-matrix .compare-row'), {
      stagger: 50,
      modulo: 5,
    });

    // Why Choose Us (column wrappers keep .tilt-3d untouched)
    registerReveal(
      document.querySelectorAll('#why-choose-us .row > [class*="col-"]'),
      { stagger: 85, modulo: 3 }
    );

    // Speed Audit
    registerReveal(document.querySelectorAll('#speed-audit .audit-card'), {
      variant: 'gs-reveal-scale',
    });

    // Verified Standards & SLA Strip
    registerReveal(document.querySelectorAll('#standards .standards-box'));
    registerReveal(document.querySelectorAll('#standards .standard-item-row'), {
      stagger: 75,
      modulo: 4,
    });
    registerReveal(
      document.querySelectorAll('.sla-guarantee-strip .row > [class*="col-"]'),
      { stagger: 70, modulo: 4 }
    );

    // Final CTA
    registerReveal(document.querySelectorAll('#cta .final-cta-card'), {
      variant: 'gs-reveal-scale',
    });

    // Immediately reveal anything already in or above current viewport
    const viewportThreshold = window.innerHeight * 0.95;
    const deferredTargets = [];

    revealTargets.forEach(function (el) {
      const rect = el.getBoundingClientRect();
      if (rect.top <= viewportThreshold) {
        el.classList.add('is-visible');
      } else {
        deferredTargets.push(el);
      }
    });

    if ('IntersectionObserver' in window && deferredTargets.length) {
      const revealObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        {
          rootMargin: '0px 0px -50px 0px',
          threshold: 0.06,
        }
      );

      deferredTargets.forEach(function (el) {
        revealObserver.observe(el);
      });

      // Scroll safety fallback in case fast-jump scrolling skips an intersection tick
      window.addEventListener(
        'scroll',
        function () {
          const checkLimit = window.innerHeight * 1.05;
          deferredTargets.forEach(function (el) {
            if (el.classList.contains('is-visible')) return;
            const rect = el.getBoundingClientRect();
            if (rect.top <= checkLimit) {
              el.classList.add('is-visible');
              revealObserver.unobserve(el);
            }
          });
        },
        { passive: true }
      );
    } else {
      deferredTargets.forEach(function (el) {
        el.classList.add('is-visible');
      });
    }

    // -----------------------------------------------------------------------
    // 4. Cursor-Tracked Radial Spotlight on Enterprise Cards
    // -----------------------------------------------------------------------
    const spotlightSelectors = [
      '.service-card',
      '.why-card',
      '.automation-pillar',
      '.tech-card',
      '.trust-metric-card',
      '.compare-card',
      '.sla-badge-box',
      '.estimator-card',
      '.audit-card',
    ].join(', ');

    const spotlightCards = document.querySelectorAll(spotlightSelectors);
    spotlightCards.forEach(function (card) {
      card.classList.add('gs-spotlight');
    });

    if (isFinePointer && spotlightCards.length) {
      let activeSpotCard = null;
      let spotRaf = null;
      let spotEvent = null;

      function updateSpotlight() {
        spotRaf = null;
        if (!activeSpotCard || !spotEvent) return;
        const rect = activeSpotCard.getBoundingClientRect();
        const x = spotEvent.clientX - rect.left;
        const y = spotEvent.clientY - rect.top;
        activeSpotCard.style.setProperty('--spot-x', x.toFixed(1) + 'px');
        activeSpotCard.style.setProperty('--spot-y', y.toFixed(1) + 'px');
      }

      document.addEventListener(
        'mousemove',
        function (e) {
          const card = e.target.closest('.gs-spotlight');
          if (!card) {
            activeSpotCard = null;
            return;
          }
          activeSpotCard = card;
          spotEvent = e;
          if (!spotRaf) {
            spotRaf = requestAnimationFrame(updateSpotlight);
          }
        },
        { passive: true }
      );
    }

    // -----------------------------------------------------------------------
    // 5. Smooth Filter Entrance for Portfolio & Tech Stack Tabs
    // -----------------------------------------------------------------------
    function animateFilteredItems(selector) {
      setTimeout(function () {
        const items = document.querySelectorAll(selector);
        let visibleIdx = 0;
        items.forEach(function (item) {
          if (item.style.display === 'none') return;
          item.classList.add('is-visible');
          item.classList.remove('gs-filter-pop');
          void item.offsetWidth;
          item.style.animationDelay = (visibleIdx % 8) * 40 + 'ms';
          item.classList.add('gs-filter-pop');
          visibleIdx++;
        });
      }, 35);
    }

    document.querySelectorAll('.port-filter-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        animateFilteredItems('#portfolio .portfolio-col-item');
      });
    });

    document.querySelectorAll('.tech-pill-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        animateFilteredItems('#tech-stack .tech-card-item');
      });
    });

    // -----------------------------------------------------------------------
    // 6. Dynamic Content Observers (Lifecycle, Sprint Terminal, Estimator)
    // -----------------------------------------------------------------------
    function observeAnimatedLines(containerId) {
      const container = document.getElementById(containerId);
      if (!container || !('MutationObserver' in window)) return;

      const obs = new MutationObserver(function () {
        Array.prototype.forEach.call(container.children, function (child, idx) {
          child.style.animationDelay = idx * 45 + 'ms';
          child.classList.remove('gs-line-animate');
          void child.offsetWidth;
          child.classList.add('gs-line-animate');
        });
      });

      obs.observe(container, { childList: true });
    }

    observeAnimatedLines('sprintTerminalLogs');
    observeAnimatedLines('sprintChecklist');
    observeAnimatedLines('lifecycle-deliverables-list');

    function observeValuePulse(elementId) {
      const el = document.getElementById(elementId);
      if (!el || !('MutationObserver' in window)) return;

      const obs = new MutationObserver(function () {
        el.classList.remove('gs-value-updated');
        void el.offsetWidth;
        el.classList.add('gs-value-updated');
      });

      obs.observe(el, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }

    observeValuePulse('estPriceDisplay');
    observeValuePulse('estTimeDisplay');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHomeAnimations);
  } else {
    initHomeAnimations();
  }
})();
