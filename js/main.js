/* =========================================================
   MAISON GOURMANDE — Interactions & animations
   ---------------------------------------------------------
   Vanilla JS + GSAP + ScrollTrigger.
   Le site reste entièrement utilisable si GSAP ne se charge
   pas ou si l'utilisateur préfère un mouvement réduit.
   ========================================================= */
(() => {
  'use strict';

  /* ---------- Raccourcis & environnement ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  const root = document.documentElement;
  const body = document.body;
  root.classList.remove('no-js');

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReduced = reducedMotionQuery.matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isSmallScreen = () => window.innerWidth < 768;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.defaults({ ease: 'power3.out', duration: 1 });
  } else {
    body.classList.add('no-gsap');
  }

  /* =========================================================
     1. VIDÉOS — chargement différé et adapté à l'écran
     ========================================================= */
  const loadVideo = (video) => {
    if (video.dataset.loaded) return;
    const src = isSmallScreen() ? video.dataset.srcMobile : video.dataset.srcDesktop;
    if (!src) return;
    video.src = src;
    video.dataset.loaded = 'true';
  };

  const safePlay = (video) => {
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => { /* lecture auto bloquée : le poster reste affiché */ });
  };

  // Vidéo du hero : chargée immédiatement (sauf mouvement réduit)
  const heroVideo = $('.hero__video');
  const heroToggle = $('.hero__video-toggle');

  const setHeroPaused = (paused) => {
    heroToggle.setAttribute('aria-pressed', String(paused));
    heroToggle.setAttribute('aria-label', paused ? 'Lire la vidéo' : 'Mettre la vidéo en pause');
  };

  if (heroVideo) {
    if (prefersReduced) {
      heroVideo.autoplay = false;
      heroVideo.removeAttribute('autoplay');
      setHeroPaused(true);
    } else {
      loadVideo(heroVideo);
      safePlay(heroVideo);
    }

    heroToggle.addEventListener('click', () => {
      loadVideo(heroVideo);
      if (heroVideo.paused) {
        safePlay(heroVideo);
        setHeroPaused(false);
      } else {
        heroVideo.pause();
        setHeroPaused(true);
      }
    });
  }

  // Autres vidéos : chargées et lues uniquement lorsqu'elles sont visibles
  const lazyVideos = $$('video[data-src-desktop]').filter((v) => v !== heroVideo);
  if (!prefersReduced && 'IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          loadVideo(target);
          safePlay(target);
        } else if (!target.paused) {
          target.pause();
        }
      });
    }, { rootMargin: '200px 0px' });
    lazyVideos.forEach((v) => videoObserver.observe(v));
  }

  /* =========================================================
     2. EN-TÊTE — état « scrollé », masquage, lien actif
     ========================================================= */
  const header = $('.site-header');
  let lastScrollY = window.scrollY;
  let ticking = false;

  const updateHeader = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 40);

    // Masque l'en-tête quand on descend, le réaffiche quand on remonte
    if (!body.classList.contains('menu-open')) {
      if (y > 400 && y > lastScrollY + 6) header.classList.add('is-hidden');
      else if (y < lastScrollY - 6 || y < 400) header.classList.remove('is-hidden');
    }
    lastScrollY = y;
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateHeader);
      ticking = true;
    }
  }, { passive: true });
  updateHeader();

  // Le header réapparaît si un lien y reçoit le focus clavier
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));

  // Mise en évidence du lien de la section visible
  const navLinks = $$('.main-nav__link');
  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((link) => {
          const active = link.getAttribute('href') === `#${id}`;
          link.classList.toggle('is-current', active);
          if (active) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach((s) => sectionObserver.observe(s));
  }

  /* ---------- Défilement doux vers les ancres internes ---------- */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href');
    const target = id === '#' ? null : document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const top = id === '#accueil' ? 0 : target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
    // Accessibilité : le focus suit la navigation
    if (target.id === 'contenu' || target.tagName === 'SECTION') {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
    history.replaceState(null, '', id);
  });

  /* =========================================================
     3. MENU MOBILE — ouverture animée (CSS), clavier, focus
     ========================================================= */
  const burger = $('.burger');
  const mobileMenu = $('.mobile-menu');
  const mobileLinks = $$('.mobile-menu__link');
  mobileMenu.inert = true;

  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    mobileMenu.inert = !open;
    body.classList.toggle('menu-open', open);
    header.classList.remove('is-hidden');
    if (open) setTimeout(() => mobileLinks[0].focus({ preventScroll: true }), 450);
  };

  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  mobileLinks.forEach((link) => link.addEventListener('click', () => setMenu(false)));

  document.addEventListener('keydown', (e) => {
    if (!mobileMenu.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      setMenu(false);
      burger.focus();
    }
    // Piège de focus simple entre le burger et les liens du menu
    if (e.key === 'Tab') {
      const focusables = [burger, ...$$('a', mobileMenu)];
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Referme le menu si l'on repasse en affichage bureau
  window.matchMedia('(min-width: 1025px)').addEventListener('change', (e) => {
    if (e.matches) setMenu(false);
  });

  /* =========================================================
     4. FILTRES DES CRÉATIONS
     ========================================================= */
  const filterButtons = $$('.filters__btn');
  const productsGrid = $('.products');
  const products = $$('.product');
  const filterStatus = $('.filters__status');
  const moreBtn = $('.js-more');
  const moreLabel = $('.btn__label', moreBtn);
  const extras = products.filter((p) => p.classList.contains('product--extra'));
  let filtering = false;
  let expanded = false;
  let currentCategory = 'all';
  const animate = hasGSAP && !prefersReduced;

  // Une carte est visible si elle appartient à la catégorie choisie ;
  // pour « Toutes », les 12 cartes supplémentaires n'apparaissent qu'après « Voir toutes ».
  const isVisibleFor = (p, category) => (category === 'all'
    ? expanded || !p.classList.contains('product--extra')
    : p.dataset.category === category);

  const setVisible = (category, label) => {
    const toShow = products.filter((p) => isVisibleFor(p, category));
    products.forEach((p) => p.classList.toggle('is-hidden', !toShow.includes(p)));
    productsGrid.classList.toggle('is-filtered', category !== 'all');
    moreBtn.style.display = category === 'all' ? '' : 'none';
    if (label) {
      filterStatus.textContent = `${toShow.length} création${toShow.length > 1 ? 's' : ''} affichée${toShow.length > 1 ? 's' : ''} : ${label}`;
    }
    return toShow;
  };
  setVisible('all'); // état initial : 12 créations

  const applyFilter = (category, label) => {
    currentCategory = category;
    if (!animate) {
      setVisible(category, label);
      if (hasGSAP) ScrollTrigger.refresh();
      return;
    }

    // Un clic rapide sur un autre filtre interrompt proprement l'animation en cours
    gsap.killTweensOf(products);
    filtering = true;
    const visible = products.filter((p) => !p.classList.contains('is-hidden'));
    gsap.to(visible, {
      autoAlpha: 0, y: 24, scale: .98, duration: .35, stagger: .02, ease: 'power2.in', overwrite: 'auto',
      onComplete: () => {
        const toShow = setVisible(category, label);
        gsap.fromTo(toShow,
          { autoAlpha: 0, y: 40, scale: .98 },
          {
            autoAlpha: 1, y: 0, scale: 1, duration: .8, stagger: .06, ease: 'power3.out', overwrite: 'auto',
            clearProps: 'transform',
            onComplete: () => { filtering = false; },
          });
        ScrollTrigger.refresh();
      },
    });
  };

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('is-active')) return;
      filterButtons.forEach((b) => {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      applyFilter(btn.dataset.filter, btn.textContent.trim());
    });
  });

  // Afficher / masquer les 12 créations supplémentaires
  moreBtn.addEventListener('click', () => {
    if (filtering || currentCategory !== 'all') return;
    expanded = !expanded;
    moreBtn.setAttribute('aria-expanded', String(expanded));
    moreLabel.textContent = expanded ? 'Afficher moins de créations' : `Voir toutes les créations (${products.length})`;

    if (expanded) {
      setVisible('all', 'Toutes');
      if (animate) {
        gsap.fromTo(extras,
          { autoAlpha: 0, y: 80, rotationX: -14, scale: .94, transformPerspective: 900 },
          { autoAlpha: 1, y: 0, rotationX: 0, scale: 1, duration: 1.1, stagger: .07, ease: 'power3.out', clearProps: 'transform' });
        ScrollTrigger.refresh();
      }
      extras[0].querySelector('a').focus({ preventScroll: true });
      return;
    }

    const collapse = () => {
      setVisible('all', 'Toutes');
      window.scrollTo({ top: productsGrid.getBoundingClientRect().top + window.scrollY - 140, behavior: animate ? 'smooth' : 'auto' });
      if (hasGSAP) ScrollTrigger.refresh();
    };
    if (animate) {
      filtering = true;
      gsap.to(extras, {
        autoAlpha: 0, y: 30, duration: .3, stagger: .015, ease: 'power2.in',
        onComplete: () => { gsap.set(extras, { clearProps: 'all' }); collapse(); filtering = false; },
      });
    } else {
      collapse();
    }
  });

  /* =========================================================
     5. LIGHTBOX DE LA GALERIE
     ========================================================= */
  const lightbox = $('.lightbox');
  const lbImg = $('.lightbox__img');
  const lbCaption = $('.lightbox__caption');
  const galleryItems = $$('.mosaic__item');
  let lbIndex = 0;
  let lbOpener = null;

  const showImage = (index) => {
    lbIndex = (index + galleryItems.length) % galleryItems.length;
    const item = galleryItems[lbIndex];
    const thumb = $('img', item);
    const update = () => {
      lbImg.src = item.dataset.full;
      lbImg.alt = thumb.alt;
      lbCaption.textContent = `${thumb.alt} — ${lbIndex + 1} / ${galleryItems.length}`;
    };
    if (hasGSAP && !prefersReduced && !lightbox.hidden) {
      gsap.to(lbImg, {
        autoAlpha: 0, scale: .97, duration: .25, ease: 'power2.in',
        onComplete: () => {
          update();
          const reveal = () => gsap.to(lbImg, { autoAlpha: 1, scale: 1, duration: .5 });
          if (lbImg.complete) reveal(); else lbImg.addEventListener('load', reveal, { once: true });
        },
      });
    } else {
      update();
    }
  };

  const openLightbox = (index, opener) => {
    lbOpener = opener;
    lightbox.hidden = false;
    body.classList.add('lightbox-open');
    showImage(index);
    if (hasGSAP && !prefersReduced) {
      gsap.fromTo(lightbox, { opacity: 0 }, { opacity: 1, duration: .45, ease: 'power2.out' });
      gsap.fromTo(lbImg, { scale: .92, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .8, delay: .1 });
    }
    $('.lightbox__close').focus();
  };

  const closeLightbox = () => {
    const done = () => {
      lightbox.hidden = true;
      body.classList.remove('lightbox-open');
      if (lbOpener) lbOpener.focus({ preventScroll: true });
    };
    if (hasGSAP && !prefersReduced) gsap.to(lightbox, { opacity: 0, duration: .35, onComplete: done });
    else done();
  };

  galleryItems.forEach((item, i) => item.addEventListener('click', () => openLightbox(i, item)));
  $('.lightbox__close').addEventListener('click', closeLightbox);
  $('.lightbox__nav--prev').addEventListener('click', () => showImage(lbIndex - 1));
  $('.lightbox__nav--next').addEventListener('click', () => showImage(lbIndex + 1));
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });

  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') showImage(lbIndex + 1);
    if (e.key === 'ArrowLeft') showImage(lbIndex - 1);
    if (e.key === 'Tab') {
      const focusables = $$('button', lightbox);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* =========================================================
     6. FORMULAIRE DE CONTACT — validation côté client
     ========================================================= */
  const form = $('.contact-form');
  const successBox = $('.form-success', form);
  const submitBtn = $('.contact-form__submit', form);
  const messageField = $('#message', form);
  const charCount = $('.js-char-count', form);
  const objetSelect = $('#objet', form);

  // Règles de validation : chaque fonction renvoie un message d'erreur ou ''
  const validators = {
    nom: (v) => {
      if (!v.trim()) return 'Merci d\'indiquer votre nom.';
      if (v.trim().length < 2) return 'Votre nom doit contenir au moins 2 caractères.';
      if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' .-]+$/.test(v.trim())) return 'Votre nom ne doit contenir que des lettres.';
      return '';
    },
    email: (v) => {
      if (!v.trim()) return 'Merci d\'indiquer votre adresse e-mail.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) return 'Cette adresse e-mail ne semble pas valide (ex. : nom@domaine.fr).';
      return '';
    },
    telephone: (v) => {
      if (!v.trim()) return ''; // facultatif
      const digits = v.replace(/[\s.\-()]/g, '');
      if (!/^(\+\d{2,3}|0)\d{8,12}$/.test(digits)) return 'Numéro invalide (ex. : 07 07 12 34 56 ou +225 07 07 12 34 56).';
      return '';
    },
    objet: (v) => (v ? '' : 'Merci de choisir l\'objet de votre demande.'),
    message: (v) => {
      const len = v.trim().length;
      if (!len) return 'Merci d\'écrire votre message.';
      if (len < 20) return `Votre message est un peu court (${len} / 20 caractères minimum).`;
      return '';
    },
    consentement: (_, el) => (el.checked ? '' : 'Votre accord est nécessaire pour que nous puissions vous répondre.'),
  };

  const validateField = (el) => {
    const rule = validators[el.name];
    if (!rule) return true;
    const error = rule(el.value, el);
    const wrapper = el.closest('.field');
    const errorEl = $(`#${el.id}-erreur`, form);
    wrapper.classList.toggle('has-error', Boolean(error));
    wrapper.classList.toggle('is-valid', !error && (el.type === 'checkbox' ? el.checked : el.value.trim() !== ''));
    el.setAttribute('aria-invalid', String(Boolean(error)));
    errorEl.textContent = error;
    return !error;
  };

  const fields = $$('input, select, textarea', form);
  fields.forEach((el) => {
    el.addEventListener('blur', () => { el.dataset.touched = 'true'; validateField(el); });
    el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
      if (el.dataset.touched || el.type === 'checkbox' || el.tagName === 'SELECT') validateField(el);
    });
  });

  objetSelect.addEventListener('change', () => objetSelect.closest('.field').classList.toggle('is-filled', !!objetSelect.value));
  messageField.addEventListener('input', () => { charCount.textContent = messageField.value.length; });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const results = fields.map((el) => { el.dataset.touched = 'true'; return validateField(el); });
    const firstInvalid = fields[results.indexOf(false)];

    if (firstInvalid) {
      firstInvalid.focus();
      if (hasGSAP && !prefersReduced) gsap.fromTo(form, { x: -8 }, { x: 0, duration: .6, ease: 'elastic.out(1, .35)' });
      return;
    }

    // Aucun backend : on simule l'envoi pour la démonstration
    submitBtn.classList.add('is-loading');
    $('.btn__label', submitBtn).textContent = 'Envoi en cours…';
    setTimeout(() => {
      $('.js-success-name', form).textContent = $('#nom', form).value.trim().split(' ')[0];
      successBox.hidden = false;
      if (hasGSAP && !prefersReduced) {
        // `opacity` (et non autoAlpha) pour que le bouton reste focalisable pendant l'animation
        gsap.fromTo(successBox, { opacity: 0 }, { opacity: 1, duration: .6 });
        gsap.from($$('.form-success > *', form), { y: 24, opacity: 0, stagger: .08, duration: .8, delay: .15 });
      }
      $('.js-form-reset', form).focus();
      submitBtn.classList.remove('is-loading');
      $('.btn__label', submitBtn).textContent = 'Envoyer le message';
    }, 1200);
  });

  $('.js-form-reset', form).addEventListener('click', () => {
    form.reset();
    fields.forEach((el) => {
      delete el.dataset.touched;
      el.removeAttribute('aria-invalid');
      el.closest('.field').classList.remove('has-error', 'is-valid', 'is-filled');
      $(`#${el.id}-erreur`, form).textContent = '';
    });
    charCount.textContent = '0';
    successBox.hidden = true;
    $('#nom', form).focus();
  });

  /* =========================================================
     6 bis. HERO — poudre de sucre et pétales roses (canvas)
     ========================================================= */
  const initParticles = () => {
    const canvas = $('.hero__particles');
    const hero = $('.hero');
    if (!canvas || !canvas.getContext || prefersReduced) return;

    const ctx = canvas.getContext('2d');
    const colors = ['244,205,211', '232,170,180', '201,164,106', '255,246,242'];
    const mouse = { x: -999, y: -999 };
    let w = 0; let h = 0; let parts = []; let rafId = null; let tick = 0;

    const make = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 12,
      r: Math.random() * 2.1 + .5,
      vy: Math.random() * .45 + .12,
      drift: Math.random() * .6 + .2,
      phase: Math.random() * Math.PI * 2,
      alpha: Math.random() * .5 + .25,
      color: colors[Math.floor(Math.random() * colors.length)],
      petal: Math.random() < .2,        // ~20 % de pétales, le reste en poudre de sucre
      rot: Math.random() * Math.PI,
      push: 0,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = hero.clientWidth; h = hero.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = Array.from({ length: w < 768 ? 28 : 64 }, () => make(true));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      tick += .01;
      parts.forEach((p) => {
        // Les particules s'écartent doucement du curseur
        const dx = p.x - mouse.x; const dy = p.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 110) { p.x += (dx / dist) * 1.6; p.y += (dy / dist) * 1.6; }
        p.y -= p.vy;
        p.x += Math.sin(tick * 2 + p.phase) * p.drift * .4;
        p.rot += .012;
        if (p.y < -14 || p.x < -20 || p.x > w + 20) Object.assign(p, make(false));

        ctx.fillStyle = `rgba(${p.color},${p.alpha})`;
        ctx.beginPath();
        if (p.petal) ctx.ellipse(p.x, p.y, p.r * 2.6, p.r * 1.2, p.rot, 0, Math.PI * 2);
        else ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      rafId = requestAnimationFrame(draw);
    };

    const start = () => { if (!rafId) rafId = requestAnimationFrame(draw); };
    const stop = () => { cancelAnimationFrame(rafId); rafId = null; };

    resize();
    let resizeTimer;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 200); });
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    hero.addEventListener('mouseleave', () => { mouse.x = -999; mouse.y = -999; });

    // L'animation ne tourne que lorsque le hero est visible (économie de batterie)
    new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop())).observe(hero);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  };
  initParticles();

  /* ---------- Âge de la maison : calculé depuis l'année de fondation ---------- */
  $$('[data-since]').forEach((el) => {
    const years = new Date().getFullYear() - parseInt(el.dataset.since, 10);
    el.dataset.target = years;
    el.textContent = years;
  });

  /* ---------- Année du footer ---------- */
  $('.js-year').textContent = new Date().getFullYear();

  /* =========================================================
     7. CURSEUR PERSONNALISÉ (souris uniquement)
     ========================================================= */
  if (finePointer && !prefersReduced && hasGSAP) {
    body.classList.add('has-cursor');
    const cursor = $('.cursor');
    const dot = $('.cursor__dot');
    const ring = $('.cursor__ring');
    const label = $('.cursor__label');

    gsap.set([dot, ring], { x: -100, y: -100 });
    const dotX = gsap.quickTo(dot, 'x', { duration: .12, ease: 'power3' });
    const dotY = gsap.quickTo(dot, 'y', { duration: .12, ease: 'power3' });
    const ringX = gsap.quickTo(ring, 'x', { duration: .55, ease: 'power3' });
    const ringY = gsap.quickTo(ring, 'y', { duration: .55, ease: 'power3' });

    window.addEventListener('mousemove', (e) => {
      dotX(e.clientX); dotY(e.clientY);
      ringX(e.clientX); ringY(e.clientY);
    }, { passive: true });

    document.addEventListener('mouseover', (e) => {
      const media = e.target.closest('[data-cursor]');
      const interactive = e.target.closest('a, button, label, select, input, textarea');
      cursor.classList.toggle('is-media', Boolean(media));
      cursor.classList.toggle('is-link', Boolean(interactive) && !media);
      label.textContent = media ? media.dataset.cursor : '';
    });
    document.documentElement.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));
    document.documentElement.addEventListener('mouseenter', () => cursor.classList.remove('is-hidden'));

    // Cartes produits : inclinaison 3D et reflet rose qui suit la souris
    products.forEach((card) => {
      const art = $('article', card);
      const media = $('.product__media', card);
      gsap.set(art, { transformPerspective: 900 });
      const rotX = gsap.quickTo(art, 'rotationX', { duration: .6, ease: 'power3' });
      const rotY = gsap.quickTo(art, 'rotationY', { duration: .6, ease: 'power3' });
      card.addEventListener('mousemove', (e) => {
        const r = art.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        rotY((px - .5) * 9);
        rotX((.5 - py) * 7);
        const m = media.getBoundingClientRect();
        media.style.setProperty('--mx', `${((e.clientX - m.left) / m.width) * 100}%`);
        media.style.setProperty('--my', `${((e.clientY - m.top) / m.height) * 100}%`);
      });
      card.addEventListener('mouseleave', () => { rotX(0); rotY(0); });
    });

    // Hero : la vidéo suit légèrement la souris
    const heroX = gsap.quickTo('.hero__video', 'x', { duration: 1.2, ease: 'power3' });
    const heroY = gsap.quickTo('.hero__video', 'y', { duration: 1.2, ease: 'power3' });
    $('.hero').addEventListener('mousemove', (e) => {
      heroX((e.clientX / window.innerWidth - .5) * -30);
      heroY((e.clientY / window.innerHeight - .5) * -20);
    });

    // Boutons « magnétiques » : légère attraction vers le curseur
    $$('.btn, .socials a, .hero__video-toggle, .product__order').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: .6, ease: 'elastic.out(1, .4)' });
      const yTo = gsap.quickTo(el, 'y', { duration: .6, ease: 'elastic.out(1, .4)' });
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * .25);
        yTo((e.clientY - (r.top + r.height / 2)) * .35);
      });
      el.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });
  }

  /* =========================================================
     8. ANIMATIONS GSAP
     ========================================================= */
  const preloader = $('.preloader');

  // Sans GSAP : on retire simplement le préchargeur
  if (!hasGSAP) {
    preloader.remove();
    body.classList.remove('is-loading');
    return;
  }

  /* ---------- Découpage des titres en mots ---------- */
  const splitWords = (el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const line = document.createElement('span');
            line.className = 'split-line';
            const word = document.createElement('span');
            word.className = 'split-word';
            word.textContent = part;
            line.appendChild(word);
            frag.appendChild(line);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      });
    };
    walk(el);
    return $$('.split-word', el);
  };

  const mm = gsap.matchMedia();

  /* ---------- Barre de progression de lecture ---------- */
  gsap.to('.scroll-progress__bar', {
    scaleX: 1, ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: .3 },
  });

  /* ---------- Préchargeur + introduction du hero ---------- */
  const heroTitleWords = $$('.hero__title-word');
  const counterEl = $('.js-count', preloader);

  const introTimeline = () => {
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.to('.preloader__inner', { autoAlpha: 0, y: -30, duration: .6, ease: 'power2.in' })
      .to(preloader, { yPercent: -100, duration: 1.1, ease: 'power4.inOut' }, '-=.1')
      .add(() => { body.classList.remove('is-loading'); preloader.remove(); })
      .from(heroVideo, { scale: 1.3, duration: 2.4, ease: 'power3.out' }, '-=.9')
      .from('.site-header__inner', { yPercent: -100, autoAlpha: 0, duration: 1, clearProps: 'all' }, '-=1.9')
      .from('.hero__eyebrow .line', { scaleX: 0, duration: 1.2 }, '-=1.6')
      .from('.hero__eyebrow', { autoAlpha: 0, x: -20, duration: 1 }, '<')
      .from(heroTitleWords, { yPercent: 110, rotate: 3, duration: 1.4, stagger: .14 }, '-=1.4')
      .from('.hero__subtitle', { autoAlpha: 0, y: 30, duration: 1.1 }, '-=1')
      .from('.hero__actions', { autoAlpha: 0, y: 30, duration: 1.1 }, '-=.9')
      .from(['.hero__video-toggle', '.scroll-indicator'], { autoAlpha: 0, duration: 1 }, '-=.8');
    return tl;
  };

  if (prefersReduced) {
    preloader.remove();
    body.classList.remove('is-loading');
  } else {
    // Compteur de chargement : avance avec le chargement des polices et dure au moins 1,4 s
    const progress = { value: 0 };
    const counterTween = gsap.to(progress, {
      value: 100, duration: 1.4, ease: 'power2.inOut',
      onUpdate: () => {
        counterEl.textContent = Math.round(progress.value);
        gsap.set('.preloader__progress', { scaleX: progress.value / 100 });
      },
      paused: true,
    });
    gsap.from(['.preloader__logo', '.preloader__name', '.preloader__bar', '.preloader__count'], {
      autoAlpha: 0, y: 16, stagger: .1, duration: .8,
    });
    counterTween.play();

    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    const minDelay = new Promise((r) => setTimeout(r, 1500));
    const maxDelay = new Promise((r) => setTimeout(r, 4000)); // sécurité réseau lent
    Promise.race([Promise.all([fontsReady, minDelay]), maxDelay]).then(() => {
      counterTween.progress(1);
      introTimeline();
    });
  }

  /* ---------- Animations au scroll (désactivées si mouvement réduit) ---------- */
  mm.add('(prefers-reduced-motion: no-preference)', () => {

    /* Hero : parallaxe en sortie d'écran */
    gsap.to('.hero__content', {
      yPercent: 25, autoAlpha: 0, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
    gsap.to('.hero__media', {
      yPercent: 18, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });

    /* Double bandeau : sens inversé, accélère et change de sens avec le scroll */
    const marqueeEl = $('.marquee');
    marqueeEl.classList.add('is-js');
    const loops = $$('.marquee__track').map((track) => {
      const reverse = track.classList.contains('marquee__track--reverse');
      return gsap.fromTo(track,
        { xPercent: reverse ? -50 : 0 },
        { xPercent: reverse ? 0 : -50, duration: reverse ? 32 : 40, ease: 'none', repeat: -1 });
    });
    const skews = $$('.marquee__row').map((row) => gsap.quickTo(row, 'skewX', { duration: .5, ease: 'power3' }));
    ScrollTrigger.create({
      trigger: marqueeEl, start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => {
        const v = self.getVelocity();
        const boost = 1 + Math.min(Math.abs(v) / 300, 5);
        loops.forEach((loop) => {
          gsap.to(loop, {
            timeScale: self.direction * boost, duration: .2, overwrite: true,
            onComplete: () => gsap.to(loop, { timeScale: self.direction, duration: 1.2, overwrite: true }),
          });
        });
        skews.forEach((skewTo, i) => skewTo(gsap.utils.clamp(-7, 7, (v / -280) * (i ? -1 : 1))));
      },
    });

    /* Sur-titres : la ligne dorée se dessine à l'apparition */
    root.classList.add('js-anim');
    ScrollTrigger.batch('.eyebrow', {
      start: 'top 92%', once: true,
      onEnter: (batch) => batch.forEach((el) => el.classList.add('is-inview')),
    });

    /* Badge circulaire : rotation continue, accélérée par le scroll */
    const badgeSpin = gsap.to('.badge-rotate__text', { rotation: 360, transformOrigin: '50% 50%', duration: 22, ease: 'none', repeat: -1 });
    gsap.from('.badge-rotate', {
      scale: 0, rotation: -120, duration: 1.4, ease: 'back.out(1.6)',
      scrollTrigger: { trigger: '.maison__img--main', start: 'top 75%' },
    });
    ScrollTrigger.create({
      trigger: '.maison', start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => {
        gsap.to(badgeSpin, {
          timeScale: self.direction * (1 + Math.min(Math.abs(self.getVelocity()) / 150, 10)), duration: .2, overwrite: true,
          onComplete: () => gsap.to(badgeSpin, { timeScale: 1, duration: 1.5, overwrite: true }),
        });
      },
    });

    /* Saveurs de Côte d'Ivoire : les mots s'allument au fil du scroll */
    const manifesteText = $('[data-scrub-words]');
    const mWords = manifesteText.textContent.trim().split(/\s+/).map((word) => {
      const span = document.createElement('span');
      span.className = 'mw';
      span.textContent = word;
      return span;
    });
    manifesteText.textContent = '';
    mWords.forEach((span, i) => {
      manifesteText.appendChild(span);
      if (i < mWords.length - 1) manifesteText.appendChild(document.createTextNode(' '));
    });
    gsap.fromTo(mWords, { opacity: .14 }, {
      opacity: 1, ease: 'none', stagger: .1,
      scrollTrigger: { trigger: manifesteText, start: 'top 80%', end: 'bottom 45%', scrub: true },
    });
    gsap.from('.manifeste__chips li', {
      y: 30, autoAlpha: 0, scale: .8, stagger: .08, duration: .9, ease: 'back.out(1.7)',
      scrollTrigger: { trigger: '.manifeste__chips', start: 'top 92%' },
    });
    [[1, 110, -20], [2, -130, 18], [3, 80, 30]].forEach(([n, y, r]) => {
      const el = `.manifeste__float--${n}`;
      gsap.fromTo(el, { y: -y, rotation: -r }, {
        y, rotation: r, ease: 'none',
        scrollTrigger: { trigger: '.manifeste', start: 'top bottom', end: 'bottom top', scrub: true },
      });
      gsap.from(el, {
        scale: 0, duration: 1.3, ease: 'back.out(1.5)', delay: n * .12,
        scrollTrigger: { trigger: '.manifeste', start: 'top 70%' },
      });
    });

    /* Titres éditoriaux : révélation mot par mot */
    $$('[data-split]').forEach((title) => {
      const words = splitWords(title);
      gsap.from(words, {
        yPercent: 110, rotate: 2, duration: 1.2, stagger: .06, ease: 'power4.out',
        scrollTrigger: { trigger: title, start: 'top 85%' },
      });
    });

    /* Textes et blocs : apparition progressive par lots */
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => gsap.from(batch, { autoAlpha: 0, y: 40, duration: 1.1, stagger: .12 }),
    });

    /* Images : rideau qui se lève + léger dézoom */
    $$('.img-reveal').forEach((wrap) => {
      const img = $('img', wrap);
      const tl = gsap.timeline({ scrollTrigger: { trigger: wrap, start: 'top 85%' } });
      tl.from(wrap, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.5, ease: 'power4.inOut' })
        .from(img, { scale: 1.35, duration: 2, ease: 'power3.out' }, 0);
    });

    /* Parallaxe sur les images marquées data-speed */
    $$('.maison [data-speed]').forEach((img) => {
      const speed = parseFloat(img.dataset.speed);
      gsap.fromTo(img, { yPercent: -speed * 50 }, {
        yPercent: speed * 50, ease: 'none',
        scrollTrigger: { trigger: img.closest('figure'), start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    /* Compteurs chiffrés */
    $$('.js-counter').forEach((el) => {
      const target = parseInt(el.dataset.target, 10);
      const obj = { v: 0 };
      gsap.to(obj, {
        v: target, duration: 2, ease: 'power2.out',
        onUpdate: () => { el.textContent = Math.round(obj.v); },
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
    });

    /* Transition entre sections : les sections sombres s'ouvrent comme un rideau */
    $$('.creations, .contact').forEach((section) => {
      gsap.fromTo(section,
        { clipPath: 'inset(5% 4% 0% 4% round 24px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
          scrollTrigger: { trigger: section, start: 'top bottom', end: 'top 25%', scrub: true },
        });
    });

    /* Cartes des créations : apparition en cascade */
    ScrollTrigger.batch('.product', {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => {
        if (filtering) return;
        gsap.from(batch, { autoAlpha: 0, y: 70, duration: 1.2, stagger: .1, clearProps: 'transform' });
      },
    });
    gsap.from('.filters__btn', {
      autoAlpha: 0, y: 20, stagger: .05, duration: .8,
      scrollTrigger: { trigger: '.filters', start: 'top 90%' },
    });

    /* Savoir-faire : scène épinglée, étapes synchronisées au scroll */
    const steps = $$('.savoir__step');
    const savoirTl = gsap.timeline({
      scrollTrigger: {
        trigger: '.savoir__stage',
        start: 'top top',
        end: () => `+=${window.innerHeight * 3}`,
        pin: true,
        scrub: .6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const index = Math.min(steps.length - 1, Math.floor(self.progress * steps.length));
          steps.forEach((s, i) => s.classList.toggle('is-active', i === index));
        },
        onEnter: () => safePlay($('.savoir__video')),
      },
    });
    savoirTl
      .fromTo('.savoir__video', { scale: 1.25 }, { scale: 1, ease: 'none' }, 0)
      .fromTo('.savoir__progress span', { scaleX: 0 }, { scaleX: 1, ease: 'none' }, 0);

    gsap.from('.savoir__title', {
      yPercent: 30, autoAlpha: 0, duration: 1.4,
      scrollTrigger: { trigger: '.savoir__stage', start: 'top 70%' },
    });

    /* Gros plans : décalage vertical (parallaxe) */
    [['.gesture--1', -40], ['.gesture--2', 60], ['.gesture--3', -20]].forEach(([sel, y]) => {
      gsap.fromTo(sel, { y: -y }, {
        y, ease: 'none',
        scrollTrigger: { trigger: '.gestures', start: 'top bottom', end: 'bottom top', scrub: true },
      });
      gsap.from(`${sel} .gesture__media`, {
        clipPath: 'inset(0% 0% 100% 0%)', duration: 1.6, ease: 'power4.inOut',
        scrollTrigger: { trigger: sel, start: 'top 85%' },
      });
    });

    /* Galerie : parallaxe différenciée par image */
    $$('.mosaic__item').forEach((item) => {
      const speed = parseFloat(item.dataset.speed) || 0;
      const img = $('img', item);
      gsap.fromTo(item, { y: -speed * 120 }, {
        y: speed * 120, ease: 'none',
        scrollTrigger: { trigger: '.mosaic', start: 'top bottom', end: 'bottom top', scrub: true },
      });
      gsap.fromTo(img, { yPercent: -7 }, {
        yPercent: 7, ease: 'none',
        scrollTrigger: { trigger: item, start: 'top bottom', end: 'bottom top', scrub: true },
      });
      gsap.from(item, {
        autoAlpha: 0, scale: .92, duration: 1.4,
        scrollTrigger: { trigger: item, start: 'top 92%' },
      });
    });

    /* Footer : le grand logotype se dévoile lettre par lettre, en vague */
    const big = $('.site-footer__big');
    const chars = [...big.textContent.trim()].map((ch) => {
      const span = document.createElement('span');
      span.className = 'ch';
      span.textContent = ch === ' ' ? '\u00a0' : ch;
      return span;
    });
    big.textContent = '';
    chars.forEach((c) => big.appendChild(c));
    gsap.from(chars, {
      yPercent: 110, rotation: 8, duration: 1.3, ease: 'power4.out',
      stagger: { each: .045, from: 'start' },
      scrollTrigger: { trigger: '.site-footer', start: 'top 85%' },
    });
  });

  /* ---------- Signatures : défilement horizontal épinglé (bureau) ---------- */
  mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
    const track = $('.signatures__track');
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);

    const horizontal = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: '.signatures__pin',
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: .8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    // Parallaxe interne des images pendant le défilement horizontal
    $$('.signature').forEach((card) => {
      gsap.fromTo($('img', card), { xPercent: -5 }, {
        xPercent: 5, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: horizontal, start: 'left right', end: 'right left', scrub: true },
      });
      gsap.from($('.signature__info', card), {
        autoAlpha: 0, x: 60, duration: 1.2,
        scrollTrigger: { trigger: card, containerAnimation: horizontal, start: 'left 70%' },
      });
    });
  });

  /* ---------- Signatures : apparition simple (mobile / tablette) ---------- */
  mm.add('(max-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    $$('.signature').forEach((card) => {
      gsap.from(card, {
        autoAlpha: 0, y: 60, duration: 1.2,
        scrollTrigger: { trigger: card, start: 'top 85%' },
      });
    });
  });

  // Les déclencheurs sont triés dans l'ordre de la page (prise en compte des sections épinglées)
  ScrollTrigger.sort();
  ScrollTrigger.refresh();

  // Recalcule les positions une fois toutes les images chargées
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
