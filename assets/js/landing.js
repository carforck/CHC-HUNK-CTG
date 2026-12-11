/* Club Hunk Cartagena · Landing: animaciones e interacción (vanilla, sin dependencias) */
(() => {
  'use strict';

  const doc = document.documentElement;
  doc.classList.add('js');

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqFino = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = () => mqReduce.matches;
  const hasIO = 'IntersectionObserver' in window;
  const passive = { passive: true };

  /* ---------- 1. Reveal al scroll ----------
     Nunca oculta contenido (el CSS solo desplaza 18px lo marcado .reveal-pend).
     Solo se marca lo que está bajo el pliegue; IO lo suelta y, por si IO no se dispara,
     el listener de scroll (initScrollUI) llama a revisarReveal(). */
  let pendientes = [];
  function revisarReveal() {
    if (!pendientes.length) return;
    const lim = window.innerHeight * 0.95;
    pendientes = pendientes.filter((el) => {
      if (el.getBoundingClientRect().top < lim) { el.classList.add('is-visible'); return false; }
      return true;
    });
  }
  function initReveal() {
    if (reduce()) return;
    const vh = window.innerHeight;
    pendientes = $$('[data-reveal]').filter((el) => el.getBoundingClientRect().top > vh);
    pendientes.forEach((el) => {
      const d = parseInt(el.dataset.delay, 10);
      if (d > 0) el.style.transitionDelay = d + 'ms';
      el.classList.add('reveal-pend');
    });
    if (!hasIO || !pendientes.length) return;
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        obs.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0 });
    pendientes.forEach((el) => io.observe(el));
  }

  /* ---------- 1b. Hero: respaldo JS del momento de scroll ----------
     Con soporte de animation-timeline lo hace CSS. Sin él, se calcula --p aquí,
     dentro del único listener rAF de initScrollUI. Con reduced-motion no se hace nada. */
  // Video del hero: en reduced-motion se queda en el póster; se pausa fuera de pantalla.
  (() => {
    document.querySelectorAll('.ed-hero__video, .ed-real__video').forEach((v) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { v.removeAttribute('autoplay'); v.pause(); return; }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([e]) => {
          if (e.isIntersecting) { if (v.preload === 'none') { v.preload = 'auto'; v.load(); } v.play().catch(() => {}); } else v.pause();
        }, { rootMargin: '200px' }).observe(v);
      }
    });
  })();
  let heroUpdate = null;
  function initHero() {
    const hero = $('.ed-hero');
    if (!hero || reduce()) return;
    return; // Hero con video de fondo fijo: sin efecto de scroll.
    if (window.CSS && CSS.supports && CSS.supports('animation-timeline: view()')) return;
    doc.classList.add('hero-js');
    heroUpdate = () => {
      const r = hero.getBoundingClientRect();
      const recorrido = (r.height - window.innerHeight) * 0.8;
      const p = recorrido > 0 ? Math.min(Math.max(-r.top / recorrido, 0), 1) : 0;
      hero.style.setProperty('--p', p.toFixed(4));
    };
  }

  /* ---------- 2. Contadores ---------- */
  function initCounters() {
    const els = $$('[data-count]');
    if (!els.length) return;
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const render = (el, value, decimals) => {
      el.textContent = value.toLocaleString('es-CO', {
        useGrouping: !el.hasAttribute('data-sin-miles'),
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }) + (el.dataset.suffix || '');
    };

    const animate = (el) => {
      const raw = String(el.dataset.count).trim().replace(',', '.');
      const target = parseFloat(raw);
      if (!isFinite(target)) return;
      const decimals = (raw.split('.')[1] || '').length;
      if (reduce()) return render(el, target, decimals);
      const dur = 1600;
      let start = null;
      const step = (ts) => {
        if (start === null) start = ts;
        const p = Math.min((ts - start) / dur, 1);
        render(el, target * easeOutCubic(p), decimals);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if (!hasIO) return els.forEach(animate);
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        animate(e.target);
        obs.unobserve(e.target);
      });
    }, { threshold: 0.4 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- 3. Header: .is-scrolled / .is-hidden + 4. barra de progreso ---------- */
  function initScrollUI() {
    const nav = $('#top-nav');
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.prepend(bar);

    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      ticking = false;
      if (heroUpdate) heroUpdate();
      revisarReveal();
      const y = window.scrollY;
      const max = doc.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';

      if (nav) {
        nav.classList.toggle('is-scrolled', y > 40);
        const delta = y - lastY;
        const menuAbierto = document.body.classList.contains('nav-open');
        const focoDentro = nav.contains(document.activeElement);
        if (y < 120 || menuAbierto || focoDentro) nav.classList.remove('is-hidden');
        else if (delta > 6) nav.classList.add('is-hidden');
        else if (delta < -6) nav.classList.remove('is-hidden');
      }
      lastY = y;
    };

    const onScroll = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', onScroll, passive);
    window.addEventListener('resize', onScroll, passive);
    if (nav) nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));
    update();
  }

  /* ---------- 5. Menú móvil ---------- */
  function initMenu() {
    const toggle = $('.nav-toggle');
    const menu = $('#nav-menu');
    if (!toggle) return;

    const set = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('nav-open', open);
    };
    set(false);

    toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
    if (menu) {
      menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        set(false);
        toggle.focus();
      }
    });
    const mqDesk = window.matchMedia('(min-width: 1024px)');
    const onDesk = (e) => { if (e.matches) set(false); };
    if (mqDesk.addEventListener) mqDesk.addEventListener('change', onDesk);
    else if (mqDesk.addListener) mqDesk.addListener(onDesk);
  }

  /* ---------- 6. Scroll-spy ---------- */
  function initScrollSpy() {
    const menu = $('#nav-menu');
    if (!menu || !hasIO) return;
    const pares = [];
    $$('a[href^="#"]', menu).forEach((a) => {
      const id = decodeURIComponent(a.getAttribute('href').slice(1));
      const sec = id && document.getElementById(id);
      if (sec) pares.push([sec, a]);
    });
    if (!pares.length) return;
    // Orden documental: así "la sección visible más arriba" es la primera del Map
    pares.sort(([a], [b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    const map = new Map(pares);

    const visibles = new Set();
    const marcar = () => {
      let activo = null;
      // La sección visible más arriba en el documento gana
      map.forEach((a, sec) => { if (!activo && visibles.has(sec)) activo = a; });
      map.forEach((a) => {
        const on = a === activo;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visibles.add(e.target) : visibles.delete(e.target)));
      marcar();
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    map.forEach((a, sec) => io.observe(sec));
  }

  /* ---------- 7. Parallax ---------- */
  function initParallax() {
    const els = $$('[data-parallax]');
    if (!els.length) return;
    const mqAncho = window.matchMedia('(min-width: 768px)');
    let ticking = false;
    let activos = new Set(els);

    if (hasIO) {
      activos = new Set();
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => (e.isIntersecting ? activos.add(e.target) : activos.delete(e.target)));
      }, { rootMargin: '200px 0px' });
      els.forEach((el) => io.observe(el));
    }

    const update = () => {
      ticking = false;
      const on = mqAncho.matches && !reduce();
      const vh = window.innerHeight;
      els.forEach((el) => {
        if (!on) { el.style.transform = ''; return; }
        if (!activos.has(el)) return;
        const speed = parseFloat(el.dataset.parallax) || 0.2;
        const r = el.getBoundingClientRect();
        const offset = (r.top + r.height / 2 - vh / 2) * -speed;
        el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
      });
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, passive);
    window.addEventListener('resize', onScroll, passive);
    els.forEach((el) => { el.style.willChange = 'transform'; });
    requestAnimationFrame(update);
  }

  /* ---------- 8. Tilt 3D [data-tilt] y magnético [data-magnetic] (solo puntero fino) ---------- */
  function initPointerFx() {
    if (reduce() || !mqFino.matches) return;

    $$('[data-tilt]').forEach((el) => {
      const max = parseFloat(el.dataset.tilt) || 8; // grados máximos
      let raf = 0;
      el.style.transformStyle = 'preserve-3d';
      el.style.transition = 'transform .4s var(--ease, ease)';
      el.addEventListener('pointermove', (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          el.style.transition = 'transform .08s linear';
          el.style.transform = 'perspective(900px) rotateX(' + (-y * max).toFixed(2) +
            'deg) rotateY(' + (x * max).toFixed(2) + 'deg) translateZ(0)';
          el.style.setProperty('--tilt-x', ((x + 0.5) * 100).toFixed(1) + '%');
          el.style.setProperty('--tilt-y', ((y + 0.5) * 100).toFixed(1) + '%');
        });
      }, passive);
      el.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        el.style.transition = 'transform .5s var(--ease, ease)';
        el.style.transform = '';
      });
    });

    $$('[data-magnetic]').forEach((el) => {
      const fuerza = parseFloat(el.dataset.magnetic) || 0.3;
      let raf = 0;
      el.addEventListener('pointermove', (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width / 2)) * fuerza;
          const dy = (e.clientY - (r.top + r.height / 2)) * fuerza;
          el.style.transition = 'transform .15s ease-out';
          el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
        });
      }, passive);
      el.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        el.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1)';
        el.style.transform = '';
      });
    });
  }

  /* ---------- 9. Carrusel horizontal [data-carrusel] (scroll-snap + botones + teclado + arrastre) ---------- */
  function initCarrusel() {
    $$('[data-carrusel]').forEach((raiz) => {
      const vista = $('[data-carrusel-vista]', raiz);
      const prev = $('[data-carrusel-prev]', raiz);
      const next = $('[data-carrusel-next]', raiz);
      if (!vista) return;
      const conducta = () => (reduce() ? 'auto' : 'smooth');
      const paso = () => {
        const item = vista.querySelector('li');
        if (!item) return vista.clientWidth * 0.8;
        const gap = parseFloat(getComputedStyle(item.parentElement).columnGap) || 0;
        return item.getBoundingClientRect().width + gap;
      };
      const mover = (dir) => vista.scrollBy({ left: dir * paso(), behavior: conducta() });

      const estado = () => {
        const max = vista.scrollWidth - vista.clientWidth - 2;
        if (prev) prev.disabled = vista.scrollLeft <= 2;
        if (next) next.disabled = vista.scrollLeft >= max;
      };
      if (prev) prev.addEventListener('click', () => mover(-1));
      if (next) next.addEventListener('click', () => mover(1));
      vista.addEventListener('scroll', () => requestAnimationFrame(estado), passive);
      window.addEventListener('resize', estado, passive);
      estado();

      // Teclado: flechas, Inicio y Fin cuando la vista tiene el foco
      vista.addEventListener('keydown', (e) => {
        if (e.target !== vista) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); mover(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); mover(-1); }
        else if (e.key === 'Home') { e.preventDefault(); vista.scrollTo({ left: 0, behavior: conducta() }); }
        else if (e.key === 'End') { e.preventDefault(); vista.scrollTo({ left: vista.scrollWidth, behavior: conducta() }); }
      });

      // Arrastre con mouse (táctil ya desplaza de forma nativa)
      let x0 = 0, s0 = 0, activo = false, movido = false;
      vista.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        activo = true; movido = false; x0 = e.clientX; s0 = vista.scrollLeft;
      });
      vista.addEventListener('pointermove', (e) => {
        if (!activo) return;
        const dx = e.clientX - x0;
        if (!movido && Math.abs(dx) > 5) {
          movido = true;
          vista.classList.add('is-drag');
          try { vista.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ }
        }
        if (movido) vista.scrollLeft = s0 - dx;
      });
      const soltar = (e) => {
        if (!activo) return;
        activo = false;
        if (!movido) return;
        try { vista.releasePointerCapture(e.pointerId); } catch (_) { /* nada */ }
        // Restaurar el snap y alinear a la tarjeta más cercana
        const sl = vista.scrollLeft;
        vista.classList.remove('is-drag');
        vista.scrollLeft = sl;
        const p = paso();
        vista.scrollTo({ left: Math.round(sl / p) * p, behavior: conducta() });
      };
      vista.addEventListener('pointerup', soltar);
      vista.addEventListener('pointercancel', soltar);
      // Evita que un arrastre termine abriendo un enlace
      vista.addEventListener('click', (e) => { if (movido) { e.preventDefault(); movido = false; } }, true);
      vista.addEventListener('dragstart', (e) => e.preventDefault());
    });
  }

  /* ---------- 10. Ideas Shaft (2026-12-11): cortina roja en los H2 de sección ----------
     Sin JS, sin IO o con reduced-motion no se hace nada: el título se ve tal cual.
     El texto se envuelve en .cortina__caja > .cortina__txt (el id y aria del h2 no cambian). */
  function initCortina() {
    if (reduce() || !hasIO) return;
    const titulos = $$('main section h2').filter((h) =>
      !h.closest('#maquinas, .ed-hero') && !h.classList.contains('rc-placa'));
    titulos.forEach((h) => {
      const caja = document.createElement('span');
      const txt = document.createElement('span');
      caja.className = 'cortina__caja';
      txt.className = 'cortina__txt';
      while (h.firstChild) txt.appendChild(h.firstChild);
      caja.appendChild(txt);
      h.appendChild(caja);
      h.classList.add('cortina');
    });
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('cortina--ok');
        obs.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.2 });
    titulos.forEach((h) => io.observe(h));
  }

  /* ---------- 11. Scroll suave ligero (solo puntero fino, sin reduced-motion) ----------
     Solo suaviza la rueda del mouse: teclado, barra, anclas y táctil siguen nativos.
     Sigue disparando 'scroll' real, así el header que se oculta y el scroll-spy no cambian. */
  function initScrollSuave() {
    if (reduce() || !mqFino.matches) return;
    let objetivo = 0, actual = 0, raf = 0, activo = false;
    const parar = () => {
      if (!activo) return;
      activo = false; cancelAnimationFrame(raf); doc.style.scrollBehavior = '';
    };
    const paso = () => {
      actual += (objetivo - actual) * 0.16;
      if (Math.abs(objetivo - actual) < 0.6) actual = objetivo;
      window.scrollTo(0, actual);
      if (actual === objetivo) parar(); else raf = requestAnimationFrame(paso);
    };
    // ¿Hay un contenedor con scroll vertical propio bajo el cursor? Entonces no se toca.
    const scrollPropio = (el, dy) => {
      for (; el && el !== document.body && el !== doc; el = el.parentElement) {
        const oy = getComputedStyle(el).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
          if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
        }
      }
      return false;
    };
    window.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (getComputedStyle(document.body).overflowY === 'hidden') return; // intro de carga o menú abierto
      if (scrollPropio(e.target, e.deltaY)) return;
      const d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (!activo) { actual = objetivo = window.scrollY; }
      objetivo = Math.max(0, Math.min(doc.scrollHeight - window.innerHeight, objetivo + d));
      e.preventDefault();
      if (!activo) { activo = true; doc.style.scrollBehavior = 'auto'; raf = requestAnimationFrame(paso); }
    }, { passive: false });
    // Cualquier otra forma de desplazarse (teclado, clic en ancla, barra) cancela la inercia
    ['keydown', 'mousedown', 'touchstart'].forEach((t) => window.addEventListener(t, parar, passive));
  }

  /* ---------- 12. CTA magnéticos sutiles (máx. 6 px, solo puntero fino) ---------- */
  function initCtaMagnetico() {
    if (reduce() || !mqFino.matches) return;
    const MAX = 6;
    $$('.btn-cta, .btn-primario, .cta-final .btn').forEach((el) => {
      if (el.hasAttribute('data-magnetic')) return;
      let raf = 0;
      el.addEventListener('pointermove', (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const dx = ((e.clientX - r.left) / r.width - 0.5) * 2 * MAX;
          const dy = ((e.clientY - r.top) / r.height - 0.5) * 2 * (MAX * 0.6);
          el.style.transition = 'transform .15s ease-out, background-color .2s';
          el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
        });
      }, passive);
      el.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        el.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1), background-color .2s';
        el.style.transform = '';
      });
    });
  }

  let iniciado = false;
  function init() {
    if (iniciado) return;
    iniciado = true;
    initReveal();
    initHero();
    initCounters();
    initScrollUI();
    initMenu();
    initScrollSpy();
    initParallax();
    initPointerFx();
    initCarrusel();
    initCortina();
    initScrollSuave();
    initCtaMagnetico();
  }

  // Con defer, esperamos a DOMContentLoaded para que feed.js ya haya montado su DOM
  // (sus botones usan data-magnetic). 'load' es solo una red de seguridad.
  if (document.readyState === 'complete') init();
  else {
    document.addEventListener('DOMContentLoaded', init, { once: true });
    window.addEventListener('load', init, { once: true });
  }
})();
