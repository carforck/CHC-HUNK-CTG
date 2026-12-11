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
    document.querySelectorAll('.ed-hero__video, .ed-real__video, .rc-statement__video').forEach((v) => {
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

  /* ---------- 9b. Máquinas (2026-12-11): renders oficiales, colores, giro 360 y entrada ----------
     Sin JS: cada tarjeta muestra su <img> estático. Aquí se añaden:
     - Colores (bolitas, aria-pressed) con fundido cruzado entre renders del mismo encuadre.
     - Giro 360: secuencia cargada en perezoso (IO) cuando la tarjeta está cerca, primero el frame inicial.
       Escritorio: mover el mouse o arrastrar sobre la moto. Táctil: arrastre horizontal sobre la moto
       y un giro lento automático la primera vez que la tarjeta entra en pantalla. Teclado: flechas con foco en la moto.
       Entre frames hay fundido cruzado (posición continua), así 8 frames no se ven a saltos.
       Arco (loop:false) = ida y vuelta (150 XT media vuelta; 4V frames 1-14, sin la vista trasera con la placa).
     - Entrada: la moto llega deslizándose con desenfoque y estela.
     Reduced-motion: sin giro por hover, sin giro automático y sin entrada; colores y arrastre manual siguen. */
  const MOTOS = {
    '125r': { nombre: 'Hunk 125R', frames: 8, loop: true, inicio: 1, giro: 'roja',
      colores: [['roja', 'Roja', '#d62a2a', '#c9c9cc'], ['negra', 'Negra', '#151316'], ['azul', 'Azul', '#1f63d8', '#c9c9cc']] },
    '150xt': { nombre: 'Hunk 150 XT', frames: 5, loop: false, inicio: 0, giro: 'negra',
      colores: [['roja', 'Roja', '#d62a2a'], ['negra', 'Negra', '#151316'], ['azul', 'Azul', '#1d8ae0']] },
    '160r': { nombre: 'Hunk 160R', frames: 8, loop: true, inicio: 0, giro: 'gris con rojo',
      colores: [['roja', 'Roja', '#d62a2a'], ['negra', 'Negra', '#151316'], ['azul', 'Azul', '#1f6fe0'], ['blanca', 'Blanca', '#eeeef0']] },
    '160r-4v': { nombre: 'Hunk 160R 4V', frames: 14, loop: false, inicio: 1, giro: 'negra',
      colores: [['negro-rojo', 'Negro y rojo', '#151316', '#d62a2a'], ['pro-negro-rojo', 'Pro negro y rojo', '#2a2a2e', '#b8231f'],
        ['pro-negro-lima', 'Pro negro y lima', '#151316', '#c8e23a'], ['pro-verde-neon', 'Pro verde neón', '#c8f03c', '#1c2330']] }
  };
  const ICO_360 = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 4 0 0 0 15.5 2.8"/><path d="M21 12a9 4 0 0 0-15.5-2.8"/><path d="M16 15.5l2.6-.7-.6-2.7"/><path d="M8 8.5l-2.6.7.6 2.7"/></svg>';

  function initMaquinas() {
    const seccion = $('#maquinas');
    if (!seccion) return;
    const figs = $$('.maq__foto[data-maq]', seccion);
    if (!figs.length) return;
    const tactil = !mqFino.matches;
    if (hasIO && !reduce()) seccion.classList.add('maq-fx');

    figs.forEach((fig) => {
      const cfg = MOTOS[fig.dataset.maq];
      const escena = $('.maq__escena', fig);
      const base = $('.maq__render', escena);
      if (!cfg || !escena || !base) return;
      const dir = base.getAttribute('src').replace(/[^/]+$/, '');
      const N = cfg.frames;
      const maxP = cfg.loop ? N : N - 1;

      /* --- Estela de entrada --- */
      const estela = document.createElement('span');
      estela.className = 'maq__estela';
      estela.setAttribute('aria-hidden', 'true');
      fig.appendChild(estela);

      /* --- Colores --- */
      const capas = {};                       // id -> <img>
      const idBase = base.getAttribute('src').replace(/^.*\/|\.webp$/g, '');
      capas[idBase] = base;
      base.classList.add('is-capa', 'is-on');
      const altBase = base.alt;
      const altDe = (nombre) => `${cfg.nombre}, versión ${nombre.toLowerCase()}` + altBase.replace(/^.*?(, vista.*)$/, '$1');
      let actual = idBase;
      const grupo = document.createElement('div');
      grupo.className = 'maq__colores';
      grupo.setAttribute('role', 'group');
      grupo.setAttribute('aria-label', `Colores de la ${cfg.nombre}`);
      const rotulo = document.createElement('span');
      rotulo.className = 'maq__color-nombre';
      rotulo.setAttribute('aria-live', 'polite');
      const colorPorId = Object.fromEntries(cfg.colores.map((c) => [c[0], c]));
      rotulo.textContent = colorPorId[idBase] ? colorPorId[idBase][1] : '';
      cfg.colores.forEach(([id, nombre, c1, c2]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'maq__color';
        b.style.setProperty('--c1', c1);
        if (c2) b.style.setProperty('--c2', c2);
        b.setAttribute('aria-label', `Color ${nombre}`);
        b.setAttribute('aria-pressed', String(id === idBase));
        b.dataset.color = id;
        grupo.appendChild(b);
      });
      const capa = (id) => {
        if (capas[id]) return capas[id];
        const im = document.createElement('img');
        im.className = 'maq__render is-capa';
        im.width = 960; im.height = 600;
        im.decoding = 'async';
        im.alt = '';
        im.draggable = false;
        im.src = `${dir}${id}.webp`;
        escena.insertBefore(im, giroCapa);
        capas[id] = im;
        return im;
      };
      const elegir = (id) => {
        if (id === actual) return;
        const nuevo = capa(id), viejo = capas[actual];
        actual = id;
        $$('.maq__color', grupo).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === id)));
        rotulo.textContent = colorPorId[id][1];
        const mostrar = () => {
          if (actual !== id) return;
          Object.values(capas).forEach((im) => { im.classList.toggle('is-on', im === nuevo); im.alt = ''; });
          nuevo.alt = altDe(colorPorId[id][1]);
          viejo.removeAttribute('aria-hidden');
        };
        salirGiro(true);
        if (nuevo.complete && nuevo.naturalWidth) mostrar();
        else nuevo.addEventListener('load', mostrar, { once: true });
      };
      grupo.addEventListener('click', (e) => {
        const b = e.target.closest('.maq__color');
        if (b) elegir(b.dataset.color);
      });
      // Precarga los otros colores al acercarse al selector (son ~70-100 KB cada uno)
      grupo.addEventListener('pointerenter', () => cfg.colores.forEach(([id]) => capa(id)), { once: true });
      fig.appendChild(grupo);
      fig.appendChild(rotulo);

      /* --- Giro 360 --- */
      const giroCapa = document.createElement('div');
      giroCapa.className = 'maq__giro';
      giroCapa.setAttribute('aria-hidden', 'true');
      escena.appendChild(giroCapa);
      const frames = [];
      let cargado = false;
      const cargar = () => {
        if (cargado) return;
        cargado = true;
        const orden = [cfg.inicio, ...Array.from({ length: N }, (_, i) => i).filter((i) => i !== cfg.inicio)];
        for (let i = 0; i < N; i++) {
          const im = document.createElement('img');
          im.alt = ''; im.width = 960; im.height = 600; im.decoding = 'async'; im.draggable = false;
          frames[i] = im;
          giroCapa.appendChild(im);
        }
        orden.forEach((i) => { frames[i].src = `${dir}360-${String(i + 1).padStart(2, '0')}.webp`; });
      };

      fig.dataset.giro = '';
      const insignia = document.createElement('span');
      insignia.className = 'maq__360';
      insignia.setAttribute('aria-hidden', 'true');
      insignia.innerHTML = `${ICO_360}360°`;
      fig.appendChild(insignia);
      const hint = document.createElement('span');
      hint.className = 'maq__hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = tactil ? 'Desliza sobre la moto para girarla' : 'Mueve el mouse o arrastra para girar';
      fig.appendChild(hint);
      if (tactil) fig.classList.add('is-tactil');
      escena.tabIndex = 0;
      escena.setAttribute('role', 'group');
      escena.setAttribute('aria-roledescription', 'vista 360');
      escena.setAttribute('aria-label', `${cfg.nombre}: vista 360 (versión ${cfg.giro}). Usa las flechas izquierda y derecha para girarla`);

      let p = cfg.inicio, girando = false, anim = 0, tSalir = 0;
      const pintar = () => {
        let q = cfg.loop ? ((p % N) + N) % N : Math.max(0, Math.min(N - 1, p));
        const a = Math.floor(q), f = q - a;
        const b = cfg.loop ? (a + 1) % N : Math.min(a + 1, N - 1);
        // Fundido cruzado sin "agujero": ambos opacos en la mitad
        const oa = Math.min(1, 2 * (1 - f)), ob = Math.min(1, 2 * f);
        frames.forEach((im, i) => {
          const o = i === a ? oa : (i === b && b !== a ? ob : 0);
          im.style.opacity = o ? o.toFixed(3) : '0';
          im.style.zIndex = i === b ? 2 : 1;
        });
      };
      const entrarGiro = () => {
        clearTimeout(tSalir);
        cargar();
        if (girando) return;
        girando = true;
        pintar();
        escena.classList.add('is-giro');
      };
      // Vuelve al frame inicial y luego al render de color
      function salirGiro(inmediato) {
        clearTimeout(tSalir);
        cancelAnimationFrame(anim);
        if (!girando) return;
        if (inmediato || reduce()) { girando = false; p = cfg.inicio; escena.classList.remove('is-giro'); return; }
        let destino = cfg.inicio;
        if (cfg.loop) destino = p + ((((cfg.inicio - p) % N) + N + N / 2) % N) - N / 2; // camino más corto
        animar(p, destino, Math.min(700, 120 + Math.abs(destino - p) * 90), () => {
          girando = false; p = cfg.inicio; escena.classList.remove('is-giro');
        });
      }
      const animar = (desde, hasta, ms, fin) => {
        cancelAnimationFrame(anim);
        const t0 = performance.now();
        const paso = (t) => {
          const k = Math.min(1, (t - t0) / ms);
          const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          p = desde + (hasta - desde) * e;
          pintar();
          if (k < 1) anim = requestAnimationFrame(paso);
          else if (fin) fin();
        };
        anim = requestAnimationFrame(paso);
      };
      const mover = (dx) => {
        const w = escena.clientWidth || 300;
        p += (dx / w) * maxP * (cfg.loop ? 1 : 1.15);
        if (!cfg.loop) p = Math.max(0, Math.min(N - 1, p));
        fig.classList.add('is-girado');
        pintar();
      };

      // Mouse: hover (sin reduced-motion) y arrastre; táctil: arrastre horizontal (touch-action:pan-y)
      let ultX = null, arrastre = false, auto = false;
      escena.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse' || reduce()) return;
        ultX = e.clientX; entrarGiro();
      });
      escena.addEventListener('pointermove', (e) => {
        if (ultX === null) return;
        if (e.pointerType === 'mouse' && reduce() && !arrastre) return;
        const dx = e.clientX - ultX;
        ultX = e.clientX;
        if (dx) { cancelAnimationFrame(anim); auto = false; mover(dx); }
      });
      escena.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse' || arrastre) return;
        ultX = null; salirGiro();
      });
      escena.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.stopPropagation();               // el carrusel no arrastra desde la moto
        arrastre = true; ultX = e.clientX; auto = false;
        cancelAnimationFrame(anim);
        entrarGiro();
        try { escena.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ }
      });
      const soltar = (e) => {
        if (!arrastre) return;
        arrastre = false;
        try { escena.releasePointerCapture(e.pointerId); } catch (_) { /* nada */ }
        if (e.pointerType === 'mouse' && !reduce() && escena.matches(':hover')) return;
        ultX = null;
        tSalir = setTimeout(() => salirGiro(), e.pointerType === 'mouse' ? 0 : 1400);
      };
      escena.addEventListener('pointerup', soltar);
      escena.addEventListener('pointercancel', soltar);
      escena.addEventListener('dragstart', (e) => e.preventDefault());
      escena.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault(); e.stopPropagation();
        entrarGiro();
        const paso = cfg.loop ? 1 : 1;
        const hasta = cfg.loop ? Math.round(p) + (e.key === 'ArrowRight' ? paso : -paso)
          : Math.max(0, Math.min(N - 1, Math.round(p) + (e.key === 'ArrowRight' ? paso : -paso)));
        if (reduce()) { p = hasta; pintar(); } else animar(p, hasta, 260);
        fig.classList.add('is-girado');
      });
      escena.addEventListener('blur', () => salirGiro());

      // Giro automático una vez (táctil, sin reduced-motion) al entrar en pantalla
      const giroAuto = () => {
        if (reduce() || girando) return;
        entrarGiro();
        auto = true;
        const ini = cfg.inicio;
        const tramos = cfg.loop ? [[ini, ini + N, 3400]] : [[ini, N - 1, 260 * (N - 1 - ini)], [N - 1, 0, 260 * (N - 1)], [0, ini, 260 * Math.max(1, ini)]];
        const sig = (k) => {
          if (!auto) return;
          if (k >= tramos.length) { auto = false; p = ini; salirGiro(true); return; }
          const [a, b, ms] = tramos[k];
          animar(a, b, Math.max(ms, 500), () => sig(k + 1));
        };
        const primero = frames[ini];
        if (primero && primero.complete) sig(0);
        else if (primero) primero.addEventListener('load', () => sig(0), { once: true });
      };

      if (hasIO) {
        // Carga perezosa: cuando la tarjeta está cerca (también en horizontal dentro del carrusel)
        const ioCerca = new IntersectionObserver((ents, obs) => {
          ents.forEach((en) => { if (en.isIntersecting) { cargar(); obs.disconnect(); } });
        }, { rootMargin: '300px 600px 300px 600px' });
        ioCerca.observe(fig);
        // Entrada (y giro automático en táctil)
        const ioEntra = new IntersectionObserver((ents, obs) => {
          ents.forEach((en) => {
            if (!en.isIntersecting) return;
            fig.classList.add('is-in');
            obs.disconnect();
            if (tactil && !reduce()) setTimeout(giroAuto, 900);
          });
        }, { threshold: 0.55 });
        ioEntra.observe(fig);
      } else {
        fig.classList.add('is-in');
      }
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
        // Se repite cada vez que el título vuelve a entrar en pantalla.
        e.target.classList.toggle('cortina--ok', e.isIntersecting);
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
    initPiloto();
    initFondosVivos();
    initHeroRepite();
    initMaquinas();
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

/* Escena del piloto: sección alta con la escena fijada; el progreso del scroll elige la pose y el texto. */
function initPiloto() {
  const sec = document.getElementById('piloto');
  if (!sec) return;
  const imgs = [...sec.querySelectorAll('.rc-piloto__img')];
  const pasos = [...sec.querySelectorAll('.rc-piloto__paso')];
  const n = pasos.length;
  sec.classList.add('js-on');
  let actual = -1, pendiente = false;
  const pintar = () => {
    pendiente = false;
    const r = sec.getBoundingClientRect();
    const recorrido = Math.max(1, r.height - innerHeight);
    const p = Math.min(1, Math.max(0, -r.top / recorrido));
    sec.style.setProperty('--p', p.toFixed(4));
    const i = Math.min(n - 1, Math.floor(p * n));
    if (i === actual) return;
    actual = i;
    imgs.forEach((el, k) => el.classList.toggle('is-on', k === i));
    pasos.forEach((el, k) => { el.classList.toggle('is-on', k === i); el.classList.toggle('is-fuera', k < i); el.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
  };
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  // Precarga las demás poses cuando la sección está cerca
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { imgs.forEach(pi => { const im = pi.querySelector('img'); im.loading = 'eager'; }); o.disconnect(); } }, { rootMargin: '600px' }).observe(sec);
  pintar();
}

/* Título y lema del inicio: la animación se repite cada vez que el hero vuelve a verse. */
function initHeroRepite() {
  const hero = document.querySelector('.ed-hero');
  if (!hero || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let fuera = false;
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) { fuera = true; hero.classList.add('hero-pausa'); return; }
    if (fuera) { hero.classList.add('hero-pausa'); void hero.offsetWidth; hero.classList.remove('hero-pausa'); fuera = false; }
  }, { threshold: 0.05 }).observe(hero);
}

/* Fondos vivos: capa decorativa animada detrás del contenido; solo corre en pantalla. */
function initFondosVivos() {
  const sel = '.rc-oscuro:not(.rc-statement):not(.rc-pista), .rc-piloto, .tema-claro.seccion, .ed-comunidad, .faq';
  const secs = [...document.querySelectorAll(sel)];
  if (!secs.length) return;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach(e => e.target.classList.toggle('fx-on', e.isIntersecting)), { rootMargin: '100px' }) : null;
  secs.forEach((sec) => {
    const capa = document.createElement('span');
    capa.className = 'fx-fondo ' + (sec.matches('.tema-claro, .faq') ? 'fx-fondo--claro' : 'fx-fondo--oscuro');
    capa.setAttribute('aria-hidden', 'true');
    sec.classList.add('fx-sec');
    sec.prepend(capa);
    if (io) io.observe(sec); else sec.classList.add('fx-on');
  });
}
