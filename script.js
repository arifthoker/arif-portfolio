(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Verified Project Metadata (used by the native detail <dialog>)
     ------------------------------------------------------------------------ */
  const PROJECTS = {
    kicks365: {
      category: 'E-commerce Platform',
      title: 'Kicks 365',
      image: 'assets/project-kicks365.webp',
      alt: 'Live screenshot of the Kicks 365 footwear store homepage showing a bold dark hero banner and featured black and grey sneakers',
      badge: 'Live Screenshot',
      badgeMuted: false,
      description:
        'A footwear storefront built for Kicks 365 (Srinagar, India), featuring a bold dark editorial hero, clear category navigation, product search, account icon, and shopping bag experience designed for desktop and mobile visitors.',
      stack: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Supabase'],
      note: '',
      links: [
        { label: 'Live Demo', url: 'https://thokerarif555.github.io/kicks365/', variant: 'primary' },
        { label: 'Source Code', url: 'https://github.com/thokerarif555/kicks365', variant: 'ghost' }
      ]
    },
    'kicks365-demo': {
      category: 'Reusable Storefront Demo',
      title: 'Kicks 365 – Reusable Demo',
      image: 'assets/project-kicks-365-demo.webp',
      alt: 'Live screenshot of the Kicks 365 reusable e-commerce demo storefront displaying a streetwear sneaker hero section with interactive sizing metrics',
      badge: 'Live Screenshot',
      badgeMuted: false,
      description:
        'A reusable client-side streetwear footwear demo created with HTML5, CSS3, and vanilla JavaScript. Demonstrates sneaker browsing, filtering, quick view, search, and a local shopping bag. Ordering is intentionally disabled in this preview demo.',
      stack: ['HTML5', 'CSS3', 'JavaScript'],
      note: 'Client-side demonstration only — real checkout and ordering are disabled.',
      links: [
        { label: 'Live Demo', url: 'https://thokerarif555.github.io/kicks-365-demo/', variant: 'primary' },
        { label: 'Source Code', url: 'https://github.com/thokerarif555/kicks-365-demo', variant: 'ghost' }
      ]
    },
    bazario: {
      category: 'Website Project',
      title: 'Bazario Website',
      image: 'assets/project-bazario.webp',
      alt: 'Conceptual dark glass storefront illustration representing the Bazario website project',
      badge: 'Concept Preview',
      badgeMuted: true,
      description:
        'Bazario is listed as a featured project connected to my developer profile. A standalone public repository and live deployment link are not currently published, so no unverified demo URL or tech stack is claimed here.',
      stack: [],
      note: 'Preview artwork is illustrative. Browse my GitHub profile for currently public repositories.',
      links: [
        { label: 'GitHub Profile', url: 'https://github.com/aariffthokerr-tech', variant: 'ghost' }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     2. Responsive Navbar Layout Switch (popover when narrow, inline when wide)
     ------------------------------------------------------------------------ */
  const header = document.getElementById('site-header');
  const headerInner = header?.querySelector('.header-inner');
  const siteMenu = document.getElementById('site-menu');
  const menuLinks = siteMenu ? Array.from(siteMenu.querySelectorAll('a')) : [];
  let lastCollapsedWidth = 0;

  // Feature-detect native popover support; close menu on link click in narrow mode
  const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');

  function updateHeaderLayout(force = false) {
    if (!header || !headerInner || !siteMenu) return;

    const wasWide = header.classList.contains('is-wide');
    const currentWidth = header.clientWidth;

    if (!force && !wasWide && currentWidth <= lastCollapsedWidth) {
      return;
    }

    const wasOpen = !wasWide && supportsPopover && siteMenu.matches(':popover-open');

    header.classList.add('is-measuring');
    header.classList.add('is-wide');
    siteMenu.removeAttribute('popover');

    const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth;

    if (fitsInline) {
      lastCollapsedWidth = 0;
    } else {
      header.classList.remove('is-wide');
      siteMenu.setAttribute('popover', 'auto');
      lastCollapsedWidth = currentWidth;
      if (wasOpen && supportsPopover) {
        try {
          siteMenu.showPopover();
        } catch {
          // Ignore if top-layer promotion is unavailable
        }
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove('is-measuring');
    });
  }

  if (header && headerInner && siteMenu) {
    // Re-evaluate on resize and after web fonts finish loading
    const resizeObserver = new ResizeObserver(() => updateHeaderLayout(false));
    resizeObserver.observe(header);
    updateHeaderLayout(true);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => updateHeaderLayout(true));
    }

    // Dismiss narrow popover when a navigation link is selected
    menuLinks.forEach((link) => {
      link.addEventListener('click', () => {
        if (!header.classList.contains('is-wide') && supportsPopover && siteMenu.matches(':popover-open')) {
          try {
            siteMenu.hidePopover();
          } catch {
            // Safe no-op
          }
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Shrinking Header Fallback (when CSS scroll-timeline is unsupported)
     ------------------------------------------------------------------------ */
  const supportsScrollTimeline = CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)');
  if (header && !supportsScrollTimeline) {
    const syncHeaderScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 36);
    };
    window.addEventListener('scroll', syncHeaderScroll, { passive: true });
    syncHeaderScroll();
  }

  /* ------------------------------------------------------------------------
     4. Scrollspy Active Link & aria-current Sync
     ------------------------------------------------------------------------ */
  const supportsScrollTargetGroup = CSS.supports('scroll-target-group: auto');
  const trackedSections = Array.from(document.querySelectorAll('main section[id]'));

  if (menuLinks.length && trackedSections.length) {
    if (supportsScrollTargetGroup) {
      const syncAriaCurrent = () => {
        const currentLink = siteMenu.querySelector('a:target-current');
        menuLinks.forEach((link) => {
          link.setAttribute('aria-current', link === currentLink ? 'true' : 'false');
        });
      };
      syncAriaCurrent();
      document.addEventListener('scrollend', syncAriaCurrent, { passive: true });
      window.addEventListener('hashchange', syncAriaCurrent);
    } else {
      const sectionObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.getAttribute('id');
              menuLinks.forEach((link) => {
                const isActive = link.getAttribute('href') === `#${id}`;
                link.classList.toggle('target-current', isActive);
                link.setAttribute('aria-current', isActive ? 'true' : 'false');
              });
            }
          });
        },
        { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
      );
      trackedSections.forEach((section) => sectionObserver.observe(section));
    }
  }

  /* ------------------------------------------------------------------------
     5. One-Shot Scroll Reveal (respects prefers-reduced-motion, never hides permanently)
     ------------------------------------------------------------------------ */
  const prefersNoMotion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const revealEls = Array.from(document.querySelectorAll('.reveal'));

  if (prefersNoMotion && 'IntersectionObserver' in window && revealEls.length) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('is-reveal-pending');
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.classList.add('is-visible');
      } else {
        el.classList.add('is-reveal-pending');
        revealObserver.observe(el);
      }
    });

    // Ensure elements jumped to via anchor links become visible immediately
    const revealNearViewport = () => {
      revealEls.forEach((el) => {
        if (el.classList.contains('is-reveal-pending')) {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 1.1) {
            el.classList.remove('is-reveal-pending');
            el.classList.add('is-visible');
            revealObserver.unobserve(el);
          }
        }
      });
    };
    window.addEventListener('hashchange', () => setTimeout(revealNearViewport, 120));
    window.addEventListener('scroll', revealNearViewport, { passive: true });
  }

  /* ------------------------------------------------------------------------
     6. Subtle Pointer Spotlight on Service / Skill / Project Cards
     ------------------------------------------------------------------------ */
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        card.style.setProperty('--my', `${event.clientY - rect.top}px`);
      }, { passive: true });
    });
  }

  /* ------------------------------------------------------------------------
     7. Native <dialog> Project Details Viewer
     ------------------------------------------------------------------------ */
  const dialog = document.getElementById('project-dialog');
  const dialogCloseBtn = document.getElementById('dialog-close-btn');
  const dialogCategory = document.getElementById('dialog-category');
  const dialogTitle = document.getElementById('dialog-title');
  const dialogImage = document.getElementById('dialog-image');
  const dialogBadge = document.getElementById('dialog-badge');
  const dialogDesc = document.getElementById('dialog-description');
  const dialogStackWrap = document.getElementById('dialog-stack-wrap');
  const dialogStack = document.getElementById('dialog-stack');
  const dialogNote = document.getElementById('dialog-note');
  const dialogActions = document.getElementById('dialog-actions');

  function openProjectDialog(projectKey) {
    const project = PROJECTS[projectKey];
    if (!project || !dialog) return;

    dialogCategory.textContent = project.category;
    dialogTitle.textContent = project.title;
    dialogImage.src = project.image;
    dialogImage.alt = project.alt;
    dialogBadge.textContent = project.badge;
    dialogBadge.classList.toggle('project-badge--muted', Boolean(project.badgeMuted));
    dialogDesc.textContent = project.description;

    // Verified tech stack
    dialogStack.innerHTML = '';
    if (project.stack.length) {
      dialogStackWrap.hidden = false;
      project.stack.forEach((tech) => {
        const li = document.createElement('li');
        li.textContent = tech;
        dialogStack.appendChild(li);
      });
    } else {
      dialogStackWrap.hidden = true;
    }

    // Optional honest note
    if (project.note) {
      dialogNote.hidden = false;
      dialogNote.textContent = project.note;
    } else {
      dialogNote.hidden = true;
      dialogNote.textContent = '';
    }

    // Action links
    dialogActions.innerHTML = '';
    project.links.forEach((link) => {
      const a = document.createElement('a');
      a.href = link.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = `btn btn--${link.variant} btn--sm`;
      a.textContent = link.label;
      dialogActions.appendChild(a);
    });

    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    }
  }

  document.querySelectorAll('.project-detail-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      openProjectDialog(btn.dataset.project);
    });
  });

  if (dialog && dialogCloseBtn) {
    dialogCloseBtn.addEventListener('click', () => dialog.close());
    // Light-dismiss fallback for browsers without closedby="any"
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  }

  /* ------------------------------------------------------------------------
     8. Contact Utilities: Copy Email & Placeholder WhatsApp Notice
     ------------------------------------------------------------------------ */
  const copyBtn = document.getElementById('copy-email-btn');
  const copyLabel = document.getElementById('copy-email-label');
  const statusEl = document.getElementById('contact-status');
  const whatsappBtn = document.getElementById('whatsapp-btn');

  let statusTimer;
  function announceStatus(message) {
    if (!statusEl) return;
    statusEl.textContent = message;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      statusEl.textContent = '';
    }, 4500);
  }

  if (copyBtn && copyLabel) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || 'programmingmail@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
        copyLabel.textContent = 'Email Copied';
        announceStatus(`Copied ${email} to clipboard.`);
      } catch {
        // Clipboard fallback
        const helper = document.createElement('textarea');
        helper.value = email;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        try {
          document.execCommand('copy');
          copyLabel.textContent = 'Email Copied';
          announceStatus(`Copied ${email} to clipboard.`);
        } catch {
          announceStatus(`Please copy manually: ${email}`);
        }
        document.body.removeChild(helper);
      }
      setTimeout(() => {
        copyLabel.textContent = 'Copy Email';
      }, 2800);
    });
  }

  if (whatsappBtn) {
    const rawNumber = (whatsappBtn.dataset.whatsappNumber || '').replace(/\D/g, '');
    if (rawNumber.length >= 8) {
      whatsappBtn.querySelector('span').textContent = 'Chat on WhatsApp';
      whatsappBtn.addEventListener('click', () => {
        const message = encodeURIComponent('Hi Arif, I would like to discuss a website or app project.');
        window.open(`https://wa.me/${rawNumber}?text=${message}`, '_blank', 'noopener,noreferrer');
      });
    } else {
      whatsappBtn.addEventListener('click', () => {
        announceStatus('WhatsApp number is not configured yet. Please email programmingmail@gmail.com or message @arif.thoker_ on Instagram.');
      });
    }
  }

  /* ------------------------------------------------------------------------
     9. Dynamic Copyright Year
     ------------------------------------------------------------------------ */
  const yearEl = document.getElementById('copyright-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
