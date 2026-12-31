(() => {
  'use strict';

  const SKILLS = [
    { title: 'HTML5', cat: 'MARKUP & SEMANTICS', desc: 'Semantic document structure, accessible landmarks, SEO metadata, and modern native elements across every web build.' },
    { title: 'CSS3', cat: 'STYLING & LAYOUT', desc: 'Custom design systems, Flexbox & Grid architecture, 3D transforms, fluid typography, and smooth motion.' },
    { title: 'JavaScript', cat: 'LOGIC & INTERACTION', desc: 'Clean client-side logic, DOM interaction, filtering, modals, animations, and interactive 3D/WebGL experiences.' },
    { title: 'Responsive Web Design', cat: 'MULTI-DEVICE UI', desc: 'Fluid interfaces tuned carefully for Android phones, iPhones, tablets, laptops, and wide desktop screens.' },
    { title: 'GitHub', cat: 'VERSION CONTROL & HOSTING', desc: 'Organized repositories, clean commit workflows, branch management, and public deployments via GitHub Pages.' },
    { title: 'Firebase', cat: 'BACKEND & CLOUD', desc: 'Cloud services, authentication flows, and real-time database integration for modern web and mobile applications.' },
    { title: 'Android Development', cat: 'MOBILE APPLICATIONS', desc: 'Purpose-built Android apps designed around smooth touch interaction, clean UI, and dependable daily performance.' }
  ];

  const PROJECTS = {
    kicks365: {
      cat: 'E-COMMERCE PLATFORM',
      title: 'Kicks 365',
      img: 'assets/project-kicks365.webp',
      alt: 'Live screenshot of Kicks 365 footwear store homepage',
      badge: 'Live Storefront',
      muted: false,
      desc: 'Footwear storefront for Kicks 365 (Srinagar, India) featuring bold editorial photography, structured navigation, category browsing, search, account icon, and shopping bag experience across desktop and mobile.',
      stack: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Supabase'],
      note: '',
      links: [
        { label: 'Live Demo', url: 'https://thokerarif555.github.io/kicks365/', variant: 'primary' },
        { label: 'Source Code', url: 'https://github.com/thokerarif555/kicks365', variant: 'ghost' }
      ]
    },
    'kicks365-demo': {
      cat: 'REUSABLE DEMO',
      title: 'Kicks 365 Demo',
      img: 'assets/project-kicks-365-demo.webp',
      alt: 'Live screenshot of Kicks 365 reusable streetwear demo website',
      badge: 'Live Demo',
      muted: false,
      desc: 'Zero-framework client-side sneaker store demo built with HTML5, CSS3, and vanilla JavaScript — showcasing browsing, filtering, quick view, search, and a local shopping bag. Ordering is disabled for demo preview.',
      stack: ['HTML5', 'CSS3', 'JavaScript'],
      note: 'Client-side demonstration only — checkout and ordering are disabled.',
      links: [
        { label: 'Live Demo', url: 'https://thokerarif555.github.io/kicks-365-demo/', variant: 'primary' },
        { label: 'Source Code', url: 'https://github.com/thokerarif555/kicks-365-demo', variant: 'ghost' }
      ]
    },
    bazario: {
      cat: 'WEBSITE PROJECT',
      title: 'Bazario',
      img: 'assets/project-bazario.webp',
      alt: 'Conceptual dark 3D glass preview representing Bazario',
      badge: 'Concept Preview',
      muted: true,
      desc: 'Featured website listing connected to my developer profile. A standalone public repository and live deployment URL are not currently published, so no unverified stack or demo link is claimed.',
      stack: [],
      note: 'Preview artwork is illustrative. Browse GitHub for currently public repositories.',
      links: [
        { label: 'GitHub Profile', url: 'https://github.com/aariffthokerr-tech', variant: 'ghost' }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     Toast Feedback Helper
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById('live-toast');
  let toastTimer;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), 3200);
  }

  /* ------------------------------------------------------------------------
     Floating Nav Active Section & Popover Auto-Close
     ------------------------------------------------------------------------ */
  const navLinksPopover = document.getElementById('nav-links-popover');
  const navAnchors = Array.from(document.querySelectorAll('.nav-links a'));
  const sections = Array.from(document.querySelectorAll('body#home, main section[id]'));

  navAnchors.forEach((a) => {
    a.addEventListener('click', () => {
      if (navLinksPopover && typeof navLinksPopover.hidePopover === 'function' && window.innerWidth < 820) {
        try { navLinksPopover.hidePopover(); } catch { /* ignore */ }
      }
    });
  });

  if ('IntersectionObserver' in window) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id') || 'home';
            navAnchors.forEach((a) => {
              const active = a.getAttribute('href') === `#${id}`;
              a.classList.toggle('is-active', active);
              if (active) a.setAttribute('aria-current', 'true');
              else a.removeAttribute('aria-current');
            });
          }
        });
      },
      { rootMargin: '-40% 0px -45% 0px', threshold: 0 }
    );
    sections.forEach((s) => navObs.observe(s));
  }

  /* ------------------------------------------------------------------------
     Playground HUD Controls (wired to window.ARIF_SCENE)
     ------------------------------------------------------------------------ */
  const modeBtns = Array.from(document.querySelectorAll('[data-mode]'));
  const shatterBtn = document.getElementById('hud-shatter');
  const dropBtn = document.getElementById('hud-drop');
  const gravityBtn = document.getElementById('hud-gravity');
  const resetBtn = document.getElementById('hud-reset');
  const qualityBtn = document.getElementById('hud-quality');
  const qualityLabel = document.getElementById('hud-quality-label');
  const pauseBtn = document.getElementById('hud-pause');
  const pauseLabel = document.getElementById('hud-pause-label');
  const mobileLockBtn = document.getElementById('hud-mobile-lock');
  const mobileLockLabel = document.getElementById('hud-mobile-lock-label');

  // Sync initial quality label once scene module mounts
  setTimeout(() => {
    const api = window.ARIF_SCENE;
    if (api?.webgl && api.getState && qualityLabel) {
      qualityLabel.textContent = api.getState().lite ? 'Lite' : 'Full';
    }
    if (api && !api.webgl) {
      document.getElementById('playground-hud')?.setAttribute('hidden', '');
    }
  }, 450);

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      modeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      window.ARIF_SCENE?.setMode?.(btn.dataset.mode);
    });
  });

  shatterBtn?.addEventListener('click', () => window.ARIF_SCENE?.shatterOrRebuild?.());
  dropBtn?.addEventListener('click', () => window.ARIF_SCENE?.dropObject?.());
  gravityBtn?.addEventListener('click', () => {
    const on = window.ARIF_SCENE?.toggleGravity?.();
    gravityBtn.setAttribute('aria-pressed', String(Boolean(on)));
    gravityBtn.classList.toggle('is-active', !on);
  });
  resetBtn?.addEventListener('click', () => window.ARIF_SCENE?.reset?.());
  qualityBtn?.addEventListener('click', () => {
    const isLite = window.ARIF_SCENE?.toggleQuality?.();
    if (qualityLabel) qualityLabel.textContent = isLite ? 'Lite' : 'Full';
  });
  pauseBtn?.addEventListener('click', () => {
    const paused = window.ARIF_SCENE?.togglePause?.();
    if (pauseLabel) pauseLabel.textContent = paused ? 'Play' : 'Pause';
    pauseBtn.setAttribute('aria-label', paused ? 'Resume 3D animation' : 'Pause 3D animation');
  });
  mobileLockBtn?.addEventListener('click', () => {
    const next = mobileLockBtn.getAttribute('aria-pressed') !== 'true';
    mobileLockBtn.setAttribute('aria-pressed', String(next));
    if (mobileLockLabel) mobileLockLabel.textContent = next ? 'Exit 3D' : 'Play 3D';
    window.ARIF_SCENE?.setMobileSandbox?.(next);
  });

  /* ------------------------------------------------------------------------
     Skills Chip Inspector synced with 3D Scissor Cubes
     ------------------------------------------------------------------------ */
  const skillChips = Array.from(document.querySelectorAll('.skill-chip'));
  const skCat = document.getElementById('skill-readout-cat');
  const skTitle = document.getElementById('skill-readout-title');
  const skDesc = document.getElementById('skill-readout-desc');

  function updateSkillUI(idx) {
    const item = SKILLS[idx];
    if (!item) return;
    skillChips.forEach((chip, i) => {
      const active = i === idx;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-selected', String(active));
    });
    if (skCat) skCat.textContent = item.cat;
    if (skTitle) skTitle.textContent = item.title;
    if (skDesc) skDesc.textContent = item.desc;
  }

  skillChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const idx = Number(chip.dataset.skill);
      updateSkillUI(idx);
      window.ARIF_SCENE?.focusSkill?.(idx);
    });
  });

  window.addEventListener('arif:skillchange', (e) => {
    if (e.detail && typeof e.detail.index === 'number') {
      updateSkillUI(e.detail.index);
    }
  });

  /* ------------------------------------------------------------------------
     3D Perspective Tilt Cards (desktop fine pointers only)
     ------------------------------------------------------------------------ */
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (finePointer && !reducedMotion) {
    document.querySelectorAll('.tilt-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const ry = (px - 0.5) * 9;
        const rx = (0.5 - py) * 8;
        card.style.setProperty('--gx', `${e.clientX - r.left}px`);
        card.style.setProperty('--gy', `${e.clientY - r.top}px`);
        card.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(14px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     Custom Magnetic Cursor (desktop pointer: fine only)
     ------------------------------------------------------------------------ */
  const cursorRing = document.getElementById('cursor-ring');
  const cursorDot = document.getElementById('cursor-dot');
  const cursorLabel = document.getElementById('cursor-label');

  if (finePointer && !reducedMotion && cursorRing && cursorDot) {
    let tx = -100, ty = -100, rx = -100, ry = -100;
    let sceneLabel = '';
    let domLabel = '';

    const syncLabel = () => {
      const active = domLabel || sceneLabel;
      if (cursorLabel) cursorLabel.textContent = active;
      cursorRing.classList.toggle('has-label', Boolean(active));
    };

    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      cursorDot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      const hovered = e.target.closest?.('[data-cursor]');
      domLabel = hovered ? hovered.getAttribute('data-cursor') || '' : '';
      syncLabel();
    }, { passive: true });

    window.addEventListener('arif:cursorlabel', (e) => {
      sceneLabel = e.detail || '';
      syncLabel();
    });

    const tickCursor = () => {
      rx += (tx - rx) * 0.16;
      ry += (ty - ry) * 0.16;
      cursorRing.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      requestAnimationFrame(tickCursor);
    };
    tickCursor();
  }

  /* ------------------------------------------------------------------------
     GSAP + ScrollTrigger Cinematic Reveals & Timeline Spine Progress
     ------------------------------------------------------------------------ */
  if (window.gsap && !reducedMotion) {
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);

    // Hero entrance choreography (never stalls buttons at opacity 0)
    window.gsap.from('.hero-copy > *', {
      y: 16,
      opacity: 0.35,
      duration: 0.45,
      stagger: 0.05,
      ease: 'power2.out',
      clearProps: 'transform,opacity'
    });

    // Section reveals (safe once:true, starts cleanly readable!)
    if (window.ScrollTrigger) {
      document.querySelectorAll('.gsap-reveal').forEach((el) => {
        window.gsap.from(el, {
          y: 22,
          opacity: 0.45,
          duration: 0.45,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 95%',
            once: true
          }
        });
      });

      // Timeline spine draw + step pop-ins
      const spine = document.getElementById('timeline-spine-progress');
      const wrap = document.getElementById('timeline-3d-wrap');
      if (spine && wrap) {
        window.gsap.to(spine, {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: wrap,
            start: 'top 80%',
            end: 'bottom 65%',
            scrub: 0.35
          }
        });
      }

      document.querySelectorAll('.gsap-timeline-step').forEach((step, idx) => {
        window.gsap.from(step, {
          x: window.innerWidth >= 820 ? (idx % 2 === 0 ? -22 : 22) : 16,
          opacity: 0.45,
          duration: 0.45,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: step,
            start: 'top 94%',
            once: true
          }
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     Project Expanded Modal (<dialog>)
     ------------------------------------------------------------------------ */
  const dialog = document.getElementById('project-dialog');
  const dClose = document.getElementById('dialog-close');
  const dCat = document.getElementById('dialog-category');
  const dTitle = document.getElementById('dialog-title');
  const dImg = document.getElementById('dialog-img');
  const dBadge = document.getElementById('dialog-badge');
  const dDesc = document.getElementById('dialog-desc');
  const dStackWrap = document.getElementById('dialog-stack-wrap');
  const dStack = document.getElementById('dialog-stack');
  const dNote = document.getElementById('dialog-note');
  const dActions = document.getElementById('dialog-actions');

  function openProject(key) {
    const p = PROJECTS[key];
    if (!p || !dialog) return;
    dCat.textContent = p.cat;
    dTitle.textContent = p.title;
    dImg.src = p.img;
    dImg.alt = p.alt;
    dBadge.textContent = p.badge;
    dBadge.classList.toggle('panel-badge--muted', Boolean(p.muted));
    dDesc.textContent = p.desc;

    dStack.innerHTML = '';
    if (p.stack.length) {
      dStackWrap.hidden = false;
      p.stack.forEach((s) => {
        const li = document.createElement('li');
        li.textContent = s;
        dStack.appendChild(li);
      });
    } else {
      dStackWrap.hidden = true;
    }

    if (p.note) {
      dNote.hidden = false;
      dNote.textContent = p.note;
    } else {
      dNote.hidden = true;
      dNote.textContent = '';
    }

    dActions.innerHTML = '';
    p.links.forEach((l) => {
      const a = document.createElement('a');
      a.href = l.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = `btn btn--${l.variant} btn--sm`;
      a.textContent = l.label;
      dActions.appendChild(a);
    });

    if (typeof dialog.showModal === 'function') dialog.showModal();
  }

  document.querySelectorAll('.project-modal-btn').forEach((btn) => {
    btn.addEventListener('click', () => openProject(btn.dataset.project));
  });
  dClose?.addEventListener('click', () => dialog?.close());
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  /* ------------------------------------------------------------------------
     Contact: Copy Email & Functional mailto: Brief Launcher
     ------------------------------------------------------------------------ */
  const copyBtn = document.getElementById('copy-email-btn');
  const copyLabel = document.getElementById('copy-email-label');

  copyBtn?.addEventListener('click', async () => {
    const email = 'programmingmail@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      if (copyLabel) copyLabel.textContent = 'Copied!';
      showToast(`Copied ${email} to clipboard.`);
    } catch {
      showToast(`Copy manually: ${email}`);
    }
    setTimeout(() => { if (copyLabel) copyLabel.textContent = 'Copy Email'; }, 2600);
  });

  const briefForm = document.getElementById('brief-form');
  briefForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('sender-name')?.value.trim() || '';
    const type = document.getElementById('project-type')?.value || 'Website Project';
    const msg = document.getElementById('project-msg')?.value.trim() || '';

    if (!name || !msg) {
      showToast('Please enter your name and a brief project message.');
      return;
    }

    const subject = encodeURIComponent(`[Portfolio Inquiry] ${type} — ${name}`);
    const body = encodeURIComponent(`Hi Arif,\n\nMy name is ${name}.\nProject Type: ${type}\n\n${msg}\n`);
    window.location.href = `mailto:programmingmail@gmail.com?subject=${subject}&body=${body}`;
    showToast('Opening your email app with your project brief...');
  });

  /* ------------------------------------------------------------------------
     Dynamic Copyright Year
     ------------------------------------------------------------------------ */
  const yearEl = document.getElementById('copyright-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
