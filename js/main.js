/* ==========================================================================
   Portafolio · Alejandro Villafuerte Díaz Leal · main.js
   - Funciona sin GSAP (versión estática completa).
   - Con GSAP 3.13 + ScrollTrigger + SplitText activa la narrativa de scroll.
   - Cada bloque de animación va dentro de safe(): si uno falla, el resto sigue.
   ========================================================================== */
(() => {
  "use strict";
  window.__avReady = true;
  clearTimeout(window.__avT);

  /* ───── Utilidades ───── */
  const H = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const safe = (fn, name) => { try { return fn(); } catch (e) { console.warn("[AV] " + name, e); } };
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MOB = H.classList.contains("mob");
  const HOVER = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const FX = H.classList.contains("js") && !RM && !!(window.gsap && window.ScrollTrigger && window.SplitText);
  if (FX) H.classList.add("fx");
  else { H.classList.remove("intro", "fxp"); H.classList.add("static"); }

  /* Curva de la marca (cubic-bezier(.22,1,.36,1)) como función para GSAP */
  const bezier = (x1, y1, x2, y2) => {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t;
    const dx = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-6 || !d) break; t -= e / d; }
      return sy(clamp(t, 0, 1));
    };
  };
  const EASE = bezier(.22, 1, .36, 1);

  /* Orden de secciones y nombres que muestra la píldora del menú */
  const ORDER = ["inicio", "enfoque", "sobre", "proyectos", "stack", "experiencia", "servicios", "proceso", "paquetes", "contacto", "faq", "cierre"];
  const NAMES = { inicio: "Inicio", enfoque: "Enfoque", sobre: "Sobre mí", proyectos: "Proyectos", stack: "Stack", experiencia: "Experiencia", servicios: "Servicios", proceso: "Proceso", paquetes: "Paquetes", contacto: "Contacto", faq: "Preguntas", cierre: "Contacto" };

  /* Estado compartido */
  const S = {
    jumping: false,       // true mientras se salta desde el menú
    arrived: null,        // sección a la que se llegó por el menú
    enfST: null,          // ScrollTrigger de Enfoque
    targets: {},          // funciones que devuelven la posición de scroll de cada sección
    gestures: {},         // gesto propio al llegar a cada sección
    titles: new Map(),    // líneas de cada título
    gallery: null,
    menuOpen: false,
    lastScroll: 0,
  };

  /* ==========================================================================
     A. Siempre activos (con o sin GSAP)
     ========================================================================== */
  safe(() => { const y = $("#year"); if (y) y.textContent = new Date().getFullYear(); }, "año");

  /* Numeración: en celular "Sobre mí" se fusiona con Enfoque y sale del menú */
  safe(() => {
    const ids = ORDER.filter(id => id !== "cierre" && !(MOB && id === "sobre"));
    $$("[data-num]").forEach(el => {
      const id = el.dataset.num === "sobre" && MOB ? "enfoque" : el.dataset.num;
      const i = ids.indexOf(id);
      if (i >= 0) el.textContent = String(i + 1).padStart(2, "0");
    });
    if (MOB) { const li = $('#menuList li[data-sec="sobre"]'); if (li) li.hidden = true; }
  }, "numeración");

  /* Barra de progreso + sección actual (píldora Menú y color de la cabecera) */
  const isle = $("#isle"), secLabel = $("#secLabel"), progress = $("#progress");
  let curSec = "inicio";
  function sectionAt() {
    const y = 44;
    const st = S.enfST;
    if (FX && st) {
      const sy = scrollY;
      if (sy >= st.start - 2 && sy <= st.end + 1) {
        if (MOB) return st.progress < .9 ? "enfoque" : "sobre";
        const p = st.progress;
        return p < .5 ? "enfoque" : p < .84 ? "sobre" : "proyectos";
      }
    }
    for (const id of ORDER) {
      if (FX && !MOB && (id === "sobre" || id === "proyectos")) continue;
      const el = document.getElementById(id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) {
        if (FX && !MOB && id === "enfoque" && st && scrollY > st.end) return "proyectos";
        if (MOB && id === "sobre") return "enfoque";
        return id;
      }
    }
    return scrollY < 10 ? "inicio" : curSec;
  }
  function setLabel(id) {
    if (id === curSec) return;
    curSec = id;
    const name = NAMES[id] || "";
    const el = document.getElementById(id);
    if (isle && el) isle.dataset.tone = (el.closest("[data-hdr]") || el).dataset.hdr || "dark";
    $$("#menuList li").forEach(li => li.toggleAttribute("aria-current", li.dataset.sec === (id === "cierre" ? "contacto" : id)));
    $$("#menuList li[aria-current]").forEach(li => li.setAttribute("aria-current", "true"));
    if (!secLabel) return;
    const sp = secLabel.firstElementChild;
    if (!sp) return;
    if (FX) {
      gsap.killTweensOf(sp);
      gsap.timeline()
        .to(sp, { yPercent: -110, duration: .2, ease: "power2.in" })
        .add(() => { sp.textContent = name; })
        .fromTo(sp, { yPercent: 110 }, { yPercent: 0, duration: .45, ease: EASE });
    } else sp.textContent = name;
  }
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      safe(() => {
        const max = document.documentElement.scrollHeight - innerHeight;
        if (progress) progress.style.transform = "scaleX(" + (max > 0 ? clamp(scrollY / max, 0, 1) : 0) + ")";
        setLabel(sectionAt());
      }, "scroll");
    });
  }
  addEventListener("scroll", () => { S.lastScroll = performance.now(); onScroll(); }, { passive: true });
  onScroll();

  /* ───── Menú (isla que se despliega) ───── */
  const menuBtn = $("#menuBtn"), menu = $("#menuPanel"), menuClose = $("#menuClose"), isleBar = $("#isleBar");
  function menuLinks() { return $$("#menuList li:not([hidden]) a"); }
  function openMenu() {
    if (S.menuOpen || !menu) return;
    S.menuOpen = true;
    menu.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    if (FX) safe(() => {
      const b = isleBar.getBoundingClientRect(), m = menu.getBoundingClientRect();
      gsap.killTweensOf([menu, isleBar]);
      gsap.to(isleBar, { opacity: 0, duration: .2 });
      gsap.fromTo(menu, { scaleX: b.width / m.width, scaleY: b.height / m.height, autoAlpha: .6 },
        { scaleX: 1, scaleY: 1, autoAlpha: 1, duration: .75, ease: "back.out(1.45)" });
      gsap.fromTo(menuLinks().concat($$(".menu-hd > *", menu)), { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5, ease: "power3.out", stagger: .035, delay: .12 });
    }, "abrir menú");
    else menu.style.opacity = "1";
    const cur = $('#menuList li[aria-current] a') || menuLinks()[0];
    setTimeout(() => cur && cur.focus({ preventScroll: true }), FX ? 120 : 0);
    document.addEventListener("keydown", menuKeys);
    document.addEventListener("pointerdown", menuOutside, true);
  }
  function closeMenu(fast, refocus = true) {
    if (!S.menuOpen) return Promise.resolve();
    S.menuOpen = false;
    menuBtn.setAttribute("aria-expanded", "false");
    document.removeEventListener("keydown", menuKeys);
    document.removeEventListener("pointerdown", menuOutside, true);
    if (refocus) menuBtn.focus({ preventScroll: true });
    return new Promise(res => {
      const done = () => { menu.hidden = true; res(); };
      if (!FX) { done(); return; }
      safe(() => {
        const b = isleBar.getBoundingClientRect(), m = menu.getBoundingClientRect();
        gsap.to(menu, { scaleX: b.width / m.width, scaleY: b.height / m.height, autoAlpha: 0, duration: fast ? .2 : .4, ease: "power3.in", onComplete: done });
        gsap.to(isleBar, { opacity: 1, duration: .3, delay: fast ? 0 : .2 });
      }, "cerrar menú") === undefined && false;
      if (!gsap.isTweening(menu)) done();
    });
  }
  function menuKeys(e) {
    if (e.key === "Escape") { e.preventDefault(); closeMenu(); return; }
    if (e.key === "Tab") {
      const f = [menuClose].concat(menuLinks()), i = f.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const f = menuLinks(), i = f.indexOf(document.activeElement);
      if (i >= 0) { e.preventDefault(); f[(i + (e.key === "ArrowDown" ? 1 : -1) + f.length) % f.length].focus(); }
    }
  }
  function menuOutside(e) { if (!menu.contains(e.target) && !menuBtn.contains(e.target)) closeMenu(false, false); }
  if (menuBtn) menuBtn.addEventListener("click", () => S.menuOpen ? closeMenu() : openMenu());
  if (menuClose) menuClose.addEventListener("click", () => closeMenu());

  /* ───── Navegación: menú, botones y enlaces internos ───── */
  function targetY(id) {
    if (S.targets[id]) { const v = S.targets[id](); if (v != null) return v; }
    const el = document.getElementById(id);
    if (!el) return 0;
    return Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY));
  }
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href^='#'], [data-go]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.dataset.go || (a.getAttribute("href") || "").slice(1);
    if (!id || !document.getElementById(id) || id === "main") return;
    e.preventDefault();
    safe(() => {
      if (a.dataset.paquete) prefill("paquete", a.dataset.paquete);
      if (a.dataset.motivo) prefill("motivo", a.dataset.motivo);
    }, "prellenar");
    goTo(id);
  });

  async function goTo(id) {
    const fromMenu = S.menuOpen;
    if (S.menuOpen) await closeMenu(true, false);
    if (S.gallery && S.gallery.isOpen()) await S.gallery.close(true);
    S.arrived = id;
    if (!FX) {
      window.scrollTo({ top: targetY(id), behavior: RM ? "auto" : "smooth" });
      focusSection(id);
      return;
    }
    const dist = Math.abs(targetY(id) - scrollY);
    if (!fromMenu && dist < innerHeight * 1.2) {   // salto corto: desplazamiento suave
      smoothTo(targetY(id), () => focusSection(id));
      return;
    }
    await windowJump(id);
  }
  function smoothTo(y, done) {
    const o = { y: scrollY };
    gsap.to(o, { y, duration: .9, ease: EASE, onUpdate: () => window.scrollTo(0, o.y), onComplete: done });
  }
  function focusSection(id) {
    const el = document.getElementById(id === "cierre" ? "contacto" : id);
    if (!el) return;
    const h = $("h2, h1", el) || el;
    if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
  }

  /* ───── Transición de ventana: copia congelada + rectángulo que crece ───── */
  const CLIP_OK = !!(window.CSS && CSS.supports && CSS.supports("clip-path", 'path(evenodd, "M0 0H1V1Z")'));
  function rr(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
  }
  function makeWin(withCopy) {
    const win = document.createElement("div");
    win.className = "win";
    win.setAttribute("aria-hidden", "true");
    if (withCopy) {
      const inner = document.createElement("div");
      inner.className = "win-in";
      const sy = scrollY;
      inner.style.transform = `translateY(${-sy}px)`;
      [$("#main"), $(".foot")].forEach(src => {
        if (!src) return;
        const c = src.cloneNode(true);
        c.removeAttribute("id");
        $$("[id]", c).forEach(n => n.removeAttribute("id"));
        $$("*", c).forEach(n => {   // elementos fijados por ScrollTrigger: se corrigen al sistema de la copia
          if (n.style && n.style.position === "fixed") n.style.top = (parseFloat(n.style.top) || 0) + sy + "px";
        });
        // elementos sticky: en la copia se colocan donde se ven ahora
        const os = $$(".hero-stick, .svc-word", src), cs = $$(".hero-stick, .svc-word", c);
        os.forEach((o, i) => {
          if (!cs[i] || getComputedStyle(o).position !== "sticky") return;
          const d = o.getBoundingClientRect().top - o.parentElement.getBoundingClientRect().top - o.offsetTop;
          cs[i].style.position = "relative"; cs[i].style.top = d + "px";
        });
        const oc = $$("canvas", src), cc = $$("canvas", c);
        cc.forEach((cv, i) => { try { cv.getContext("2d").drawImage(oc[i], 0, 0); } catch (e) { /* lienzo vacío */ } });
        c.setAttribute("inert", "");
        inner.appendChild(c);
      });
      win.appendChild(inner);
    }
    document.body.appendChild(win);
    return win;
  }
  function grow(win, r, dur = 1.1) {
    return new Promise(res => {
      const end = () => { win.remove(); res(); };
      if (!CLIP_OK) { gsap.to(win, { autoAlpha: 0, duration: .55, ease: "power2.out", onComplete: end }); return; }
      const W = innerWidth, Hh = innerHeight;
      const o = { x: r.left, y: r.top, w: r.width, h: r.height, rad: r.height / 2 };
      const apply = () => { win.style.clipPath = `path(evenodd, "M0 0H${W}V${Hh}H0Z ${rr(o.x, o.y, o.w, o.h, o.rad)}")`; };
      apply();
      gsap.to(o, { x: -2, y: -2, w: W + 4, h: Hh + 4, rad: 0, duration: dur, ease: EASE, onUpdate: apply, onComplete: end });
    });
  }
  async function windowJump(id) {
    S.jumping = true;
    let win = null;
    try {
      const r = isleBar.getBoundingClientRect();
      win = makeWin(true);
      window.scrollTo(0, targetY(id));
      ScrollTrigger.update();
      safe(() => S.sync && S.sync(true), "sincronizar escenas");
      onScroll();
      await new Promise(requestAnimationFrame);
      ScrollTrigger.update();
      await grow(win, r);
    } catch (e) {
      console.warn("[AV] salto", e);
      if (win) win.remove();
      window.scrollTo(0, targetY(id));
    } finally {
      S.jumping = false;
    }
    safe(() => (S.gestures[id] || S.gestures._default)(id), "gesto");
    focusSection(id);
  }

  /* ───── Pestañas accesibles (niveles y paquetes) ───── */
  function tabs(list, onChange) {
    const ts = $$("[role=tab]", list);
    const select = (t, focus, byUser) => {
      ts.forEach(x => {
        const on = x === t;
        x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute("aria-controls"));
        if (p) p.hidden = !on;
      });
      if (focus) t.focus();
      onChange && onChange(t, byUser);
    };
    ts.forEach((t, i) => {
      t.addEventListener("click", () => select(t, false, true));
      t.addEventListener("keydown", e => {
        let j = null;
        if (e.key === "ArrowRight") j = (i + 1) % ts.length;
        else if (e.key === "ArrowLeft") j = (i - 1 + ts.length) % ts.length;
        else if (e.key === "Home") j = 0; else if (e.key === "End") j = ts.length - 1;
        if (j !== null) { e.preventDefault(); select(ts[j], true, true); }
      });
    });
    return { select: (i, byUser) => select(ts[i], false, byUser), tabs: ts, index: () => ts.findIndex(t => t.getAttribute("aria-selected") === "true") };
  }
  safe(() => {
    tabs($(".levels [role=tablist]"), t => {
      if (!FX) return;
      const p = document.getElementById(t.getAttribute("aria-controls"));
      gsap.fromTo($$("li", p), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5, ease: "power3.out", stagger: .015 });
    });
  }, "pestañas de niveles");

  /* ───── Experiencia: ver detalle ───── */
  safe(() => {
    $$(".tl-more").forEach(b => b.addEventListener("click", () => {
      const x = document.getElementById(b.getAttribute("aria-controls"));
      const open = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", open);
      $("span", b).textContent = open ? "Ocultar detalle" : "Ver detalle";
      if (!FX) { x.hidden = !open; return; }
      if (open) {
        x.hidden = false;
        gsap.fromTo(x, { height: 0, autoAlpha: 0 }, { height: "auto", autoAlpha: 1, duration: .6, ease: EASE, onComplete: () => { x.style.height = ""; ScrollTrigger.refresh(); } });
      } else {
        gsap.to(x, { height: 0, autoAlpha: 0, duration: .45, ease: "power3.inOut", onComplete: () => { x.hidden = true; x.style.height = ""; ScrollTrigger.refresh(); } });
      }
    }));
  }, "experiencia");

  /* ───── Preguntas frecuentes ───── */
  safe(() => {
    const grid = $(".faq-grid"), panel = $("#faqPanel"), list = $("#faqList");
    if (!grid) return;
    const qs = $$(".faq-q", list);
    const hoverMode = HOVER && !MOB && innerWidth >= 900;
    if (hoverMode) {
      grid.classList.add("faq-hover");
      $$(".faq-a", list).forEach(a => a.hidden = false);
      const tag = $(".faq-ptag", panel), ans = $(".faq-pans", panel);
      let cur = -1;
      const show = i => {
        if (i === cur) return;
        cur = i;
        qs.forEach((q, j) => { q.closest(".faq-it").classList.toggle("on", j === i); q.setAttribute("aria-expanded", j === i); });
        const row = qs[i].closest(".faq-it");
        const y = row.offsetTop - list.offsetTop;
        const fill = () => { tag.textContent = $(".faq-tag", qs[i]).textContent; ans.innerHTML = $(".faq-a p", row).innerHTML; };
        if (FX) {
          gsap.to(panel, { y: clamp(y, 0, Math.max(0, list.offsetHeight - panel.offsetHeight)), duration: .6, ease: EASE });
          gsap.to([tag, ans], { autoAlpha: 0, y: -6, filter: "blur(4px)", duration: .16, onComplete: () => { fill(); gsap.fromTo([tag, ans], { autoAlpha: 0, y: 8, filter: "blur(6px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: .45, stagger: .05, ease: "power3.out" }); } });
        } else { fill(); panel.style.transform = `translateY(${clamp(y, 0, Math.max(0, list.offsetHeight - panel.offsetHeight))}px)`; }
      };
      qs.forEach((q, i) => {
        q.addEventListener("mouseenter", () => show(i));
        q.addEventListener("focus", () => show(i));
        q.addEventListener("click", () => show(i));
      });
      show(0);
    } else {
      qs.forEach(q => q.addEventListener("click", () => {
        const a = document.getElementById(q.getAttribute("aria-controls"));
        const open = q.getAttribute("aria-expanded") !== "true";
        q.setAttribute("aria-expanded", open);
        if (!FX) { a.hidden = !open; return; }
        if (open) { a.hidden = false; gsap.fromTo(a, { height: 0, autoAlpha: 0 }, { height: "auto", autoAlpha: 1, duration: .5, ease: EASE, onComplete: () => { a.style.height = ""; ScrollTrigger.refresh(); } }); }
        else gsap.to(a, { height: 0, autoAlpha: 0, duration: .4, ease: "power3.inOut", onComplete: () => { a.hidden = true; a.style.height = ""; ScrollTrigger.refresh(); } });
      }));
    }
  }, "preguntas");

  /* ───── Formulario: arma el mensaje para correo o WhatsApp ───── */
  const EMAIL = "alejovdl1225@gmail.com", PHONE = "527221387725";
  function prefill(field, value) {
    const sel = $(field === "paquete" ? "#fPaq" : "#fMot");
    if (!sel) return;
    const opt = $$("option", sel).find(o => o.textContent.trim() === value);
    if (opt) sel.value = opt.value || opt.textContent;
  }
  safe(() => {
    const f = $("#cForm"); if (!f) return;
    const status = $("#fStatus");
    const fields = { nombre: $("#fName"), correo: $("#fMail"), mensaje: $("#fMsg") };
    const errs = { nombre: $("#eName"), correo: $("#eMail"), mensaje: $("#eMsg") };
    const check = () => {
      const v = k => fields[k].value.trim();
      const bad = {
        nombre: v("nombre").length < 2 ? "Escribe tu nombre." : "",
        correo: !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("correo")) ? "Escribe un correo válido." : "",
        mensaje: v("mensaje").length < 10 ? "Cuéntame un poco más (mínimo 10 caracteres)." : "",
      };
      let first = null;
      Object.keys(bad).forEach(k => {
        errs[k].textContent = bad[k];
        fields[k].setAttribute("aria-invalid", bad[k] ? "true" : "false");
        if (bad[k] && !first) first = fields[k];
      });
      return first;
    };
    // Se revalida mientras se escribe (no al salir del campo) para que el formulario no se mueva bajo el cursor
    Object.keys(fields).forEach(k => fields[k].addEventListener("input", () => {
      if (fields[k].getAttribute("aria-invalid") !== "true") return;
      const v = fields[k].value.trim();
      const good = k === "correo" ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) : v.length >= (k === "mensaje" ? 10 : 2);
      if (good) { errs[k].textContent = ""; fields[k].setAttribute("aria-invalid", "false"); }
    }));
    f.addEventListener("submit", e => {
      e.preventDefault();
      status.textContent = "";
      if ($("#fWeb").value) { status.textContent = "Gracias. Tu mensaje quedó listo."; f.reset(); return; } // trampa anti-spam
      const first = check();
      if (first) { first.focus(); status.textContent = "Revisa los campos marcados."; return; }
      const d = {
        nombre: fields.nombre.value.trim(), correo: fields.correo.value.trim(), mensaje: fields.mensaje.value.trim(),
        motivo: $("#fMot").value || "Sin especificar", paquete: $("#fPaq").value || "Sin especificar",
      };
      const via = (f.querySelector("input[name=via]:checked") || {}).value || "correo";
      const body = `${d.mensaje}\n\nMotivo: ${d.motivo}\nPaquete: ${d.paquete}\n\n${d.nombre}\n${d.correo}`;
      if (via === "whatsapp") {
        const url = `https://wa.me/${PHONE}?text=${encodeURIComponent(`Hola Alejandro, soy ${d.nombre} (${d.correo}).\nMotivo: ${d.motivo} · Paquete: ${d.paquete}\n\n${d.mensaje}`)}`;
        const a = document.createElement("a");
        a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
        document.body.appendChild(a); a.click(); a.remove();
        status.innerHTML = `Se abrió WhatsApp con tu mensaje listo. Si no se abrió, usa <a href="${url}" target="_blank" rel="noopener noreferrer">este enlace</a>.`;
      } else {
        location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`[Portafolio] ${d.motivo}: ${d.nombre}`)}&body=${encodeURIComponent(body)}`;
        status.innerHTML = `Se abrió tu app de correo con el mensaje listo. Si no se abrió, escríbeme a <a href="mailto:${EMAIL}">${EMAIL}</a>.`;
      }
    });
  }, "formulario");

  /* Paquetes: pestañas (el avance automático solo existe con animación) */
  const paqTabs = safe(() => tabs($(".ftabs"), (t, byUser) => {
    if (byUser && S.paqUser) S.paqUser();
    if (!FX) return;
    const p = document.getElementById(t.getAttribute("aria-controls"));
    gsap.fromTo($$(".fp-info > *, .fp-img", p), { y: 22, autoAlpha: 0, filter: MOB ? "none" : "blur(6px)" }, { y: 0, autoAlpha: 1, filter: MOB ? "none" : "blur(0px)", duration: .6, ease: "power3.out", stagger: .05 });
  }), "pestañas de paquetes");

  if (!FX) return; // ─────────── Versión estática: aquí termina ───────────

  /* ==========================================================================
     B. Con GSAP: narrativa de scroll
     ========================================================================== */
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true, autoRefreshEvents: "visibilitychange,DOMContentLoaded,load" });
  if (MOB) safe(() => ScrollTrigger.normalizeScroll({ allowNestedScroll: true }), "normalizeScroll");
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  /* Solo se recalcula cuando cambia el ancho (girar el teléfono, redimensionar la ventana) */
  let lastW = innerWidth, rT = 0;
  addEventListener("resize", () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      const w = innerWidth;
      if (w === lastW) return;
      if ((w < 900) !== (lastW < 900)) { location.reload(); return; } // cambia de escritorio a celular
      lastW = w;
      ScrollTrigger.refresh();
    }, 250);
  });

  /* ───── Velo en forma de colina con borde naranja (canvas) ───── */
  class Veil {
    constructor(canvas, color) {
      this.c = canvas; this.ctx = canvas.getContext("2d"); this.color = color; this.p = 0;
      this.resize = this.resize.bind(this);
      new ResizeObserver(this.resize).observe(canvas);
      this.resize();
    }
    resize() {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      this.w = this.c.clientWidth; this.h = this.c.clientHeight;
      this.c.width = Math.max(1, Math.round(this.w * dpr)); this.c.height = Math.max(1, Math.round(this.h * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw(this.p);
    }
    draw(p) {
      this.p = p;
      const { ctx, w: W, h: Hh } = this;
      ctx.clearRect(0, 0, W, Hh);
      if (p <= .012) return;
      if (p >= .999) { ctx.fillStyle = this.color; ctx.fillRect(0, 0, W, Hh); return; }
      const c = Math.min(1, p * 1.3);                    // el centro sube primero
      const s = Math.max(0, (p - .22) / .78);            // los lados lo alcanzan después
      const top = Hh * 1.08;
      const hc = c * top, hs = Math.pow(s, 1.2) * top;
      const spread = W * (.16 + .55 * p) * (MOB ? 1.45 : 1); // se ensancha mientras sube
      const yAt = x => { const d = (x - W / 2) / spread; return Hh - (hs + (hc - hs) * Math.exp(-d * d)); };
      ctx.beginPath(); ctx.moveTo(0, Hh);
      for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, yAt(x));
      ctx.lineTo(W, Hh); ctx.closePath();
      ctx.fillStyle = this.color; ctx.fill();
      // borde brillante: naranja al centro, se funde hacia los lados
      const fade = (1 - clamp((p - .82) / .17, 0, 1)) * clamp((p - .012) / .06, 0, 1);
      if (fade <= 0) return;
      const g = ctx.createLinearGradient(0, 0, W, 0);
      const k = clamp(spread / W, .05, .9);
      g.addColorStop(0, "rgba(255,122,26,0)");
      g.addColorStop(clamp(.5 - k * 1.2, 0, .49), "rgba(255,122,26,0)");
      g.addColorStop(clamp(.5 - k * .45, 0, .49), `rgba(255,122,26,${.85 * fade})`);
      g.addColorStop(.5, `rgba(255,145,66,${fade})`);
      g.addColorStop(clamp(.5 + k * .45, .51, 1), `rgba(255,122,26,${.85 * fade})`);
      g.addColorStop(clamp(.5 + k * 1.2, .51, 1), "rgba(255,122,26,0)");
      g.addColorStop(1, "rgba(255,122,26,0)");
      const edge = () => { ctx.beginPath(); for (let x = 0; x <= W + 8; x += 8) x ? ctx.lineTo(x, yAt(x)) : ctx.moveTo(x, yAt(x)); };
      ctx.save();
      ctx.strokeStyle = g; ctx.lineCap = "round";
      const layers = MOB ? [[70, .10], [36, .16], [14, .3], [3, .9]] : [[48, .12], [22, .22], [8, .45], [2, 1]];
      layers.forEach(([lw, a]) => { ctx.globalAlpha = a; ctx.lineWidth = lw; edge(); ctx.stroke(); });
      ctx.restore();
    }
  }
  const BG = "#08090a", INK = "#030304";

  /* ───── Títulos: cada línea en su máscara, sube inclinada ~4° ───── */
  function maskTitle(el) {
    const lines = $$(".tln", el);
    $$("br", el).forEach(b => b.remove());
    lines.forEach(l => { const m = document.createElement("span"); m.className = "lm"; l.before(m); m.appendChild(l); });
    return lines;
  }
  const lineIn = (lines, o = {}) => gsap.fromTo(lines, { yPercent: 112, rotate: 4, transformOrigin: "0% 100%" },
    Object.assign({ yPercent: 0, rotate: 0, duration: .9, ease: "power4.out", stagger: .09 }, o));
  function revealOnEnter(trigger, tween, start = "top 82%") {
    tween.pause(0);
    ScrollTrigger.create({ trigger, start, once: true, onEnter: () => S.jumping ? tween.progress(1) : tween.play() });
    return tween;
  }
  function splitLines(el, opts, build) {
    const st = { tw: null, done: false, lines: [] };
    SplitText.create(el, Object.assign({ type: "lines", linesClass: "ln", autoSplit: true, aria: "none" }, opts, {
      onSplit(self) {
        (self.masks || []).forEach(m => { m.style.paddingTop = ".36em"; m.style.marginTop = "-.36em"; m.style.paddingBottom = ".08em"; m.style.marginBottom = "-.08em"; });
        st.lines = self.lines;
        if (st.tw) st.tw.kill();
        st.tw = build(self.lines);
        st.tw.pause(0);
        if (st.done) st.tw.progress(1);
      },
    }));
    return st;
  }
  function textLines(el, start = "top 88%") {
    const st = splitLines(el, {}, lines => gsap.fromTo(lines, { y: 26, autoAlpha: 0, filter: MOB ? "none" : "blur(10px)" },
      { y: 0, autoAlpha: 1, filter: MOB ? "none" : "blur(0px)", duration: .9, ease: "power3.out", stagger: .08 }));
    ScrollTrigger.create({ trigger: el, start, once: true, onEnter: () => { st.done = true; S.jumping ? st.tw.progress(1) : st.tw.play(); } });
    return st;
  }

  /* ───── Botones: rollover letra a letra + flecha que se intercambia ───── */
  function buildRoll(el) {
    const t = el.textContent;
    el.textContent = "";
    const sr = document.createElement("span"); sr.className = "sr-only"; sr.textContent = t;
    const vis = document.createElement("span"); vis.className = "roll"; vis.setAttribute("aria-hidden", "true");
    for (const ch of t) {
      const c = document.createElement("span"); c.className = "rc";
      const s = document.createElement("span"); s.className = "rs";
      const a = document.createElement("span"); a.textContent = ch === " " ? " " : ch;
      const b = a.cloneNode(true); b.className = "rb";
      s.append(a, b); c.append(s); vis.append(c);
    }
    el.append(sr, vis);
    return { stacks: $$(".rs", vis), bottoms: $$(".rb", vis) };
  }
  function arrowSwap(arr) {
    let cur = $(".a1", arr), nxt = $(".a2", arr);
    gsap.set([cur, nxt], { x: 0 });
    gsap.set(cur, { xPercent: 0 }); gsap.set(nxt, { xPercent: -120 });
    return () => {
      gsap.to(cur, { xPercent: 120, duration: .42, ease: "power3.in", overwrite: true });
      gsap.fromTo(nxt, { xPercent: -120 }, { xPercent: 0, duration: .55, delay: .14, ease: "power3.out", overwrite: true });
      [cur, nxt] = [nxt, cur];
    };
  }
  function initRolls(list) {
    list.forEach(el => {
      const host = el.closest(".btn, .pill") || el;
      const r = buildRoll(el);
      const arr = $(".arr", host);
      const swap = arr ? arrowSwap(arr) : null;
      host._swap = swap;
      const flash = host.classList.contains("btn-o") ? "#ffffff" : "#ff9142";
      const rise = () => {
        const color = getComputedStyle(host).color;
        gsap.fromTo(r.stacks, { yPercent: 0 }, { yPercent: -50, duration: .7, ease: "back.out(1.07)", stagger: { each: .03, from: "center" }, overwrite: true, onComplete: () => gsap.set(r.stacks, { yPercent: 0 }) });
        gsap.fromTo(r.bottoms, { color: flash }, { color, duration: .3, stagger: { each: .03, from: "center" }, overwrite: true, onComplete: () => gsap.set(r.bottoms, { clearProps: "color" }) });
      };
      if (HOVER) {
        host.addEventListener("mouseenter", () => { rise(); swap && swap(); });
        host.addEventListener("mouseleave", () => { swap && swap(); });
      }
      host.addEventListener("focus", e => { if (host.matches(":focus-visible")) { rise(); swap && swap(); } });
    });
  }
  safe(() => initRolls($$(".isle [data-roll]")), "botón contacto");

  /* ───── Contadores ───── */
  safe(() => {
    const fmt = new Intl.NumberFormat("es-MX");
    $$("[data-count]").forEach(el => {
      const end = +el.dataset.count, o = { v: 0 };
      el.textContent = "0";
      const tw = gsap.to(o, { v: end, duration: end > 100 ? 1.8 : 1.1, ease: "power2.out", paused: true, onUpdate: () => el.textContent = fmt.format(Math.round(o.v)) });
      ScrollTrigger.create({ trigger: el, start: "top 88%", once: true, onEnter: () => S.jumping ? tw.progress(1) : tw.play() });
    });
  }, "contadores");

  /* Movimiento genérico al llegar desde el menú */
  S.gestures._default = id => {
    const el = document.getElementById(id);
    const t = S.titles.get(id) || (el && $$(".lm > .tln", el));
    if (t && t.length) gsap.fromTo(t, { yPercent: 45, rotate: 3 }, { yPercent: 0, rotate: 0, duration: .85, ease: "power4.out", stagger: .07 });
  };

  /* ==========================================================================
     C. Arranque: espera fuentes (para dividir líneas bien) y construye escenas
     ========================================================================== */
  const ready = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(1400)]);
  const yieldTask = () => new Promise(r => (window.scheduler && scheduler.yield) ? scheduler.yield().then(r) : setTimeout(r, 0));
  ready.then(async () => {
    window.scrollTo(0, 0);
    // Primero lo que se ve al abrir (y las escenas fijadas de arriba), luego la intro
    safe(initHero, "inicio");
    safe(initEnfoque, "enfoque");
    safe(initProjects, "proyectos");
    safe(intro, "intro");
    // El resto se arma en partes pequeñas para no bloquear el navegador
    const rest = [[() => initRolls($$("main [data-roll]").filter(el => !el.closest("#projList"))), "botones"], [initStack, "stack"], [initExperience, "experiencia"], [initServices, "servicios"], [initProcess, "proceso"], [initPackages, "paquetes"], [initContact, "contacto"], [initFaq, "faq"], [initClose, "cierre"], [initDonut, "donut"]];
    for (const [fn, name] of rest) { await yieldTask(); safe(fn, name); }
    await wait(1300);
    ScrollTrigger.refresh();
    // Si se abrió con #seccion en la dirección, se salta ahí después de la intro
    const h = location.hash.slice(1);
    if (h && document.getElementById(h) && h !== "main") goTo(h);
  }).catch(e => { console.warn("[AV] arranque", e); H.classList.remove("intro"); });

  /* ───── Intro: la ventana nace donde va la barra del menú ───── */
  function intro() {
    // La ventana de la intro es CSS (empieza sola al cargar). Aquí entran el nombre y las píldoras.
    const pills = $$(".isle-bar .pill");
    gsap.set(pills, { y: -26, autoAlpha: 0 });
    gsap.set([".hero-body", isleBar], { visibility: "visible" });
    const left = Math.max(0, 1300 - performance.now()) / 1000; // lo que falta para que la ventana termine
    gsap.delayedCall(left + .2, () => H.classList.remove("intro"));
    const name = S.heroName;
    if (name) gsap.delayedCall(Math.max(0, left - .7), () => { name.done = true; name.tw.play(); });
    gsap.from([".avail", ".hero-roles p", ".hero-links li", ".hero-year", ".hero-brand", ".hero-scroll"], { y: 20, autoAlpha: 0, duration: .8, ease: "power3.out", stagger: .05, delay: Math.max(0, left - .4) });
    gsap.to(pills, { y: 0, autoAlpha: 1, duration: .8, ease: "back.out(1.7)", stagger: .08, delay: left + .05, onStart: () => {
      const cta = $(".pill-cta");
      if (cta) { const a2 = $(".a2", cta), a1 = $(".a1", cta); gsap.set(a1, { xPercent: -120 }); gsap.to(a1, { xPercent: 0, duration: .6, delay: .25, ease: "power3.out" }); gsap.set(a2, { xPercent: -120 }); }
    } });
  }

  /* ───── 01 Inicio: nombre, parallax y velo de salida ───── */
  function initHero() {
    // Las líneas del nombre ya vienen marcadas en el HTML: máscaras propias, sin SplitText (arranque más ligero)
    const nameLines = maskTitle($(".hero-name"));
    S.heroName = { lines: nameLines, done: false, tw: lineIn(nameLines, { duration: 1.05, stagger: .1, paused: true }) };
    S.titles.set("inicio", nameLines);
    S.gestures.inicio = () => lineIn(S.heroName.lines, { duration: .8 });
    const veil = new Veil($('[data-veil="hero"]'), BG);
    // Sin pin: el contenido del hero es sticky (no se mueve en el DOM y la foto pinta desde el inicio)
    const tl = gsap.timeline({
      scrollTrigger: { trigger: "#inicio", start: "top top", end: "bottom bottom", scrub: true,
        onUpdate: self => veil.draw(self.progress) },
    });
    tl.to(".hero-media img", { yPercent: 6, scale: 1.06, ease: "none" }, 0)
      .to(".hero-body", { y: -70, ease: "none" }, 0)
      .to(".hero-scroll, .hero-year", { autoAlpha: 0, ease: "none", duration: .3 }, 0);
    S.targets.inicio = () => 0;
  }

  /* ───── 02 Enfoque (+03 Sobre mí y 04 Proyectos en escritorio): una sola línea de tiempo ───── */
  function initEnfoque() {
    const stage = $("#enfStage"), frame = $("#frame"), phrase = $(".enf-phrase"), text = $("#enfText");
    const dl = $(".door-l"), dr = $(".door-r"), sobre = $("#sobre"), proj = $("#proyectos");
    if (!MOB) { frame.appendChild(sobre); stage.appendChild(proj); }
    else { const im = $(".door-l img"); if (im) { im.src = "/assets/img/codigo-campo-m.webp"; im.width = 900; im.height = 1600; } } // versión vertical para celular
    const words = SplitText.create(text, { type: "words", wordsClass: "w", aria: "none" }).words;
    gsap.set(phrase.querySelectorAll(".enf-labels > span"), { autoAlpha: 0, y: 12 });

    // Geometría de la miniatura (C) y de pantalla completa (D)
    const geo = () => {
      const W = stage.clientWidth, Hh = stage.clientHeight;
      const pr = phrase.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const tw = Math.min(W * (MOB ? .62 : .26), 440), sc = tw / W, th = Hh * sc;
      let y = pr.bottom - sr.top + Hh * .05;
      if (y + th > Hh - 24) y = Hh - th - 24;
      return { x: (W - tw) / 2, y, sc, r: 14 / sc };
    };
    let state = -1;
    function setState(n, instant) {
      if (n === state && !instant) return;
      state = n;
      const g = geo(), d = instant ? 0 : 1.1;
      const opt = { duration: d, ease: EASE, overwrite: "auto" };
      if (n === 0) {
        gsap.to(frame, Object.assign({}, opt, { x: g.x, y: g.y + 26, scale: g.sc, clipPath: `inset(100% 0% 0% 0% round ${g.r}px)`, duration: instant ? 0 : .7 }));
        gsap.to(phrase, Object.assign({}, opt, { autoAlpha: 1, y: 0, duration: instant ? 0 : .6 }));
      } else if (n === 1) {
        gsap.to(frame, Object.assign({}, opt, { x: g.x, y: g.y, scale: g.sc, clipPath: `inset(0% 0% 0% 0% round ${g.r}px)`, duration: instant ? 0 : .9 }));
        gsap.to(phrase, Object.assign({}, opt, { autoAlpha: 1, y: 0, duration: instant ? 0 : .6 }));
      } else {
        gsap.to(frame, Object.assign({}, opt, { x: 0, y: 0, scale: 1, clipPath: "inset(0% 0% 0% 0% round 0px)" }));
        gsap.to(phrase, Object.assign({}, opt, { autoAlpha: 0, y: -50, duration: instant ? 0 : .6 }));
      }
    }
    const P_C = MOB ? .76 : .32, P_D = MOB ? .9 : .43; // umbrales por scroll (C y D entran por tiempo)
    const stateFor = p => p < P_C ? 0 : p < P_D ? 1 : 2;

    // Palabras de 15 % a 100 %: el 15 % se aplica cuando la escena se acerca (fuera de pantalla)
    const wordsTw = gsap.fromTo(words, { opacity: .15 }, { opacity: 1, duration: .5, ease: "none", stagger: { amount: MOB ? 2.4 : 2.6 }, paused: true, immediateRender: false });
    const wordsProxy = { v: 0 };
    let wordsOn = false;
    const wordsActivate = () => { if (wordsOn) return; wordsOn = true; wordsTw.progress(wordsProxy.v); };
    const tl = gsap.timeline({ defaults: { ease: "none" } });
    tl.to(phrase.querySelectorAll(".enf-labels > span"), { autoAlpha: 1, y: 0, duration: .4, stagger: .1 }, 0)
      .to(wordsProxy, { v: 1, duration: wordsTw.duration(), onUpdate: () => { if (wordsOn) wordsTw.progress(wordsProxy.v); } }, 0);
    let projTitle = [];
    if (!MOB) {
      projTitle = maskTitle($("#projTitle"));
      S.titles.set("proyectos", projTitle);
      const sobreTitle = maskTitle($("#sobreTitle"));
      S.titles.set("sobre", sobreTitle);
      const vw = () => stage.clientWidth;
      gsap.set(proj, { autoAlpha: 0, scale: .7 });
      gsap.set(projTitle, { yPercent: 112, rotate: 4, transformOrigin: "0% 100%" });
      gsap.set([".stack-hint"], { autoAlpha: 0 });
      gsap.set(sobreTitle, { yPercent: 112, rotate: 4, transformOrigin: "0% 100%" });
      gsap.set($$(".sobre-in > :not(h2)"), { autoAlpha: 0, y: 24 });
      // E · la imagen se abre como dos puertas, con un giro 3D mínimo, alejándose un poco
      tl.to(dl, { xPercent: -104, rotationY: 8, scale: .94, transformPerspective: 1600, transformOrigin: "0% 50%", duration: 2.2, ease: "power2.inOut" }, 5.2)
        .to(dr, { x: () => vw() * .32, rotationY: -8, scale: .94, transformPerspective: 1600, transformOrigin: "100% 50%", duration: 2.2, ease: "power2.inOut" }, 5.2)
        .to(sobre, { x: () => vw() * .32, duration: 2.2, ease: "power2.inOut" }, 5.2)
        .to(sobreTitle, { yPercent: 0, rotate: 0, duration: .8, stagger: .1, ease: "power3.out" }, 6.1)
        .to($$(".sobre-in > :not(h2)"), { autoAlpha: 1, y: 0, duration: .8, stagger: .12, ease: "power3.out" }, 6.3)
        .to(proj, { autoAlpha: 1, scale: .82, duration: 2.2, ease: "power2.out" }, 5.6)
        // pausa para leer "Sobre mí"
        .to({}, { duration: 1.2 }, 7.4)
        // la puerta derecha sale con el texto y la pila de proyectos se acerca
        .to([dr, sobre], { x: () => vw() * 1.08, duration: 1.8, ease: "power2.in" }, 8.6)
        .to(proj, { scale: 1, duration: 1.9, ease: "power2.out" }, 8.6)
        .to(projTitle, { yPercent: 0, rotate: 0, duration: .8, stagger: .1, ease: "power3.out" }, 9.6)
        .to(".stack-hint", { autoAlpha: 1, duration: .5 }, 10.1)
        .set({}, {}, 10.6);
    } else tl.set({}, {}, 4);

    S.enfST = ScrollTrigger.create({
      trigger: stage, start: "top top", end: MOB ? "+=260%" : "+=640%", pin: true, scrub: MOB ? .6 : 1, anticipatePin: 1,
      animation: tl, invalidateOnRefresh: true,
      onUpdate: self => { const n = stateFor(self.progress); if (n !== state) setState(n, S.jumping); },
      onRefresh: self => setState(stateFor(self.progress), true),
    });
    ScrollTrigger.create({ trigger: stage, start: "top bottom", onEnter: wordsActivate });
    setState(0, true);
    S.sync = instant => setState(stateFor(S.enfST.progress), instant);
    const at = p => { const st = S.enfST; return Math.round(st.start + (st.end - st.start) * p); };
    S.targets.enfoque = () => at(0);
    if (!MOB) {
      S.targets.sobre = () => at(7.6 / tl.duration());
      S.targets.proyectos = () => S.enfST.end;
      S.gestures.sobre = () => gsap.fromTo(".sobre-in", { y: 24 }, { y: 0, duration: .8, ease: "power3.out" });
    }
    S.gestures.enfoque = () => gsap.fromTo(words, { opacity: .15 }, { opacity: 1, duration: .9, stagger: .02, ease: "power1.out" });
    if (MOB) {
      S.titles.set("sobre", maskTitle($("#sobreTitle")));
      revealOnEnter("#sobre", lineIn(S.titles.get("sobre")));
      $$("#sobre .txt").forEach(p => textLines(p));
      gsap.from("#sobre .facts li", { y: 16, autoAlpha: 0, stagger: .06, duration: .6, ease: "power3.out", scrollTrigger: { trigger: "#sobre .facts", start: "top 92%", once: true } });
    }
  }

  /* ───── 04 Proyectos: pila de tarjetas y galería ───── */
  function initProjects() {
    const stack = $("#cardStack"), cards = $$(".card", stack), gallery = $("#gallery"), fiche = $("#fiche");
    const data = JSON.parse($("#projData").textContent);
    const ROT = [-2, 4, -5, 6, -3, 5, -6], DX = [0, 14, -16, 20, -10, 12, -18], DY = [0, -8, 6, -12, 10, -6, 8];
    const base = i => ({ rotate: ROT[i % 7], x: DX[i % 7], y: DY[i % 7], scale: 1, zIndex: 50 - i });
    cards.forEach((c, i) => gsap.set(c, base(i)));
    if (MOB) {
      S.titles.set("proyectos", maskTitle($("#projTitle")));
      revealOnEnter("#proyectos", lineIn(S.titles.get("proyectos")));
      gsap.from(cards, { y: 60, autoAlpha: 0, rotate: 0, duration: .9, ease: "power3.out", stagger: .06, scrollTrigger: { trigger: stack, start: "top 85%", once: true } });
    }
    S.gestures.proyectos = () => gsap.fromTo(cards, { rotate: i => ROT[i] + (i % 2 ? 8 : -8) }, { rotate: i => ROT[i], duration: .9, ease: "back.out(1.8)", stagger: .03 });
    if (HOVER) {
      stack.addEventListener("mouseenter", () => { if (!open) gsap.to(cards, { rotate: i => ROT[i] * 1.6, x: i => DX[i] * 1.8, duration: .6, ease: "power3.out" }); });
      stack.addEventListener("mouseleave", () => { if (!open) gsap.to(cards, { rotate: i => ROT[i], x: i => DX[i], duration: .6, ease: "power3.out" }); });
    }
    let open = false, sel = 0, opener = null, busy = false;
    const count = $("#gCount");
    const fill = (i, animate) => {
      const src = $(`#p-${data[i].id} .fiche-src`);
      const put = () => {
        fiche.innerHTML = "";
        const c = src.cloneNode(true);
        $$("[id]", c).forEach(n => n.removeAttribute("id"));
        fiche.appendChild(c);
        fiche.scrollTop = 0;
        count.textContent = `${String(i + 1).padStart(2, "0")} / ${String(data.length).padStart(2, "0")}`;
        const parts = $$(".fiche-src > *", fiche);
        gsap.fromTo(parts, { y: 18, autoAlpha: 0, filter: MOB ? "none" : "blur(8px)" }, { y: 0, autoAlpha: 1, filter: MOB ? "none" : "blur(0px)", duration: .55, ease: "power3.out", stagger: .045 });
      };
      const old = $$(".fiche-src > *", fiche);
      if (animate && old.length) gsap.to(old, { autoAlpha: 0, y: -10, filter: MOB ? "none" : "blur(8px)", duration: .22, stagger: .01, onComplete: put });
      else put();
    };
    const fan = i => {
      if (MOB) return;
      const zone = stack.getBoundingClientRect();
      const avail = innerWidth - gallery.offsetWidth - (parseFloat(getComputedStyle(gallery).right) || 0) - 24, cx = avail / 2;
      const scale = clamp((avail - 40) / (zone.width * 1.75), .5, .95);
      gsap.to(stack, { x: cx - (zone.left + zone.width / 2 - (gsap.getProperty(stack, "x") || 0)), y: (innerHeight + 76) / 2 - (zone.top + zone.height / 2 - (gsap.getProperty(stack, "y") || 0)) + 30, scale, duration: .9, ease: EASE });
      cards.forEach((c, j) => {
        const d = j - i;
        gsap.to(c, { rotate: d * 7.5, x: d * 6, y: Math.abs(d) * 4, scale: d === 0 ? 1.06 : .94, zIndex: 100 - Math.abs(d), transformOrigin: "50% 260%", duration: .9, ease: EASE });
        c.classList.toggle("dim", d !== 0);
      });
    };
    const lockScroll = on => {
      H.classList.toggle("lock", on);
      if (MOB) safe(() => on ? ScrollTrigger.normalizeScroll(false) : ScrollTrigger.normalizeScroll({ allowNestedScroll: true }), "normalize");
    };
    function trap(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); return; }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); return; }
      if (e.key === "Tab") {
        const f = $$("a[href], button:not([disabled])", gallery).filter(x => x.offsetParent !== null);
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    }
    function outside(e) { if (!gallery.contains(e.target) && !e.target.closest(".card") && !e.target.closest(".isle")) close(); }
    async function openAt(i) {
      if (busy) return;
      if (open) { select(i); return; }
      busy = true; open = true; sel = i; opener = document.activeElement;
      if (!MOB && S.enfST) {   // la página se coloca siempre igual: al final de la escena
        const y = S.enfST.end;
        if (Math.abs(scrollY - y) > 2) await new Promise(res => smoothTo(y, res));
      }
      lockScroll(true);
      gallery.hidden = false;
      if (!MOB) {
        const t = S.titles.get("proyectos") || [];
        gsap.to(t, { yPercent: -112, duration: .6, ease: "power3.in", stagger: .06 });
        gsap.to([".proj-head .num", ".stack-hint"], { autoAlpha: 0, duration: .3 });
        gsap.fromTo(gallery, { x: 60, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .8, ease: EASE });
        fan(i);
      } else gsap.fromTo(gallery, { yPercent: 6, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: .5, ease: EASE });
      cards.forEach(c => c.tabIndex = -1);
      fill(i, false);
      fiche.focus({ preventScroll: true });
      document.addEventListener("keydown", trap);
      setTimeout(() => document.addEventListener("pointerdown", outside, true), 50);
      busy = false;
    }
    function select(i) { sel = (i + data.length) % data.length; fill(sel, true); fan(sel); }
    function go(d) { select(sel + d); }
    function close(fast) {
      if (!open) return Promise.resolve();
      open = false;
      document.removeEventListener("keydown", trap);
      document.removeEventListener("pointerdown", outside, true);
      cards.forEach(c => { c.tabIndex = 0; c.classList.remove("dim"); });
      return new Promise(res => {
        const end = () => { gallery.hidden = true; lockScroll(false); fiche.innerHTML = ""; res(); };
        const d = fast ? .25 : .7;
        if (!MOB) {
          gsap.to(gallery, { x: 60, autoAlpha: 0, duration: d * .7, ease: "power3.in", onComplete: end });
          gsap.to(stack, { x: 0, y: 0, scale: 1, duration: d, ease: EASE });
          cards.forEach((c, j) => gsap.to(c, Object.assign(base(j), { transformOrigin: "50% 100%", duration: d, ease: EASE })));
          const t = S.titles.get("proyectos") || [];
          gsap.fromTo(t, { yPercent: 112, rotate: 4 }, { yPercent: 0, rotate: 0, duration: .9, delay: d * .4, ease: "power4.out", stagger: .09 });
          gsap.to([".proj-head .num", ".stack-hint"], { autoAlpha: 1, duration: .4, delay: d * .5 });
        } else gsap.to(gallery, { yPercent: 6, autoAlpha: 0, duration: d * .6, ease: "power3.in", onComplete: end });
        if (!fast && opener && opener.focus) opener.focus({ preventScroll: true });
      });
    }
    cards.forEach((c, i) => c.addEventListener("click", () => open ? select(i) : openAt(i)));
    $("#gPrev").addEventListener("click", () => go(-1));
    $("#gNext").addEventListener("click", () => go(1));
    $("#gClose").addEventListener("click", () => close());
    S.gallery = { isOpen: () => open, close };
  }

  /* ───── Títulos y textos genéricos de cada sección ───── */
  function sectionTitle(id, start) {
    const el = $(`#${id} .sh .ttl`);
    if (!el) return;
    const lines = maskTitle(el);
    S.titles.set(id, lines);
    revealOnEnter(el, lineIn(lines), start);
    const num = $(`#${id} .sh .num`);
    if (num) gsap.from(num, { y: 14, autoAlpha: 0, duration: .7, ease: "power3.out", scrollTrigger: { trigger: num, start: "top 90%", once: true } });
  }

  /* ───── 05 Stack y cifras ───── */
  function initStack() {
    sectionTitle("stack");
    $$(".stat").forEach(s => gsap.from(s, { y: 40, autoAlpha: 0, duration: .9, ease: "power3.out", scrollTrigger: { trigger: s, start: "top 90%", once: true } }));
    gsap.from(".levels .lv-head, .levels .lv-legend", { y: 20, autoAlpha: 0, duration: .7, stagger: .08, ease: "power3.out", scrollTrigger: { trigger: ".levels", start: "top 85%", once: true } });
  }

  /* ───── 06 Experiencia: la línea se llena con el scroll ───── */
  function initExperience() {
    sectionTitle("experiencia");
    gsap.fromTo(".tl-fill", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".tl", start: "top 70%", end: "bottom 70%", scrub: true } });
    $$(".tl-it").forEach(it => {
      const kids = $$(":scope > :not(.tl-x)", it);
      gsap.fromTo(kids, { y: 30, autoAlpha: 0, filter: MOB ? "none" : "blur(8px)" }, { y: 0, autoAlpha: 1, filter: MOB ? "none" : "blur(0px)", duration: .8, ease: "power3.out", stagger: .06,
        scrollTrigger: { trigger: it, start: "top 70%", toggleActions: "play none none reverse" } });
    });
    gsap.from(".edu-h, .edu-main > *, .certs li", { y: 24, autoAlpha: 0, duration: .7, ease: "power3.out", stagger: .05, scrollTrigger: { trigger: ".edu", start: "top 85%", once: true } });
  }

  /* ───── 07 Servicios: la palabra se queda fija y las tarjetas suben encima ───── */
  function initServices() {
    const big = $("#svcTitle"), lines = maskTitle(big);
    S.titles.set("servicios", lines);
    revealOnEnter(big, lineIn(lines, { duration: 1.1 }), "top 85%");
    $$(".svc-card").forEach(c => gsap.fromTo(c, { y: 140, rotate: MOB ? 0 : 2 }, { y: 0, rotate: 0, ease: "none", scrollTrigger: { trigger: c, start: "top bottom", end: "top 55%", scrub: true } }));
  }

  /* ───── 08 Proceso: barra horizontal que se llena; tarjetas en orden ───── */
  function initProcess() {
    sectionTitle("proceso", "top 80%");
    const cards = $$(".pr-card"), dot = $(".pr-dot"), fillEl = $(".pr-fill");
    gsap.set(fillEl, { scaleX: 0 });
    gsap.set(cards, { y: 60, autoAlpha: 0 });
    if (!MOB) {
      const tl = gsap.timeline({ defaults: { ease: "none" } });
      tl.to(fillEl, { scaleX: 1, duration: 5 }, 0);
      cards.forEach((c, i) => tl.to(c, { y: 0, autoAlpha: 1, duration: .6, ease: "power2.out" }, i + .35));
      const st = ScrollTrigger.create({ trigger: ".pro-in", start: "top top", end: "+=180%", pin: true, scrub: .8, animation: tl, anticipatePin: 1,
        onUpdate: self => dot.classList.toggle("on", self.progress > .97) });
      S.targets.proceso = () => st.start;
    } else {
      gsap.to(fillEl, { scaleX: 1, ease: "none", scrollTrigger: { trigger: ".pr-cards", start: "top 80%", end: "bottom 60%", scrub: true, onUpdate: s => dot.classList.toggle("on", s.progress > .97) } });
      cards.forEach(c => gsap.to(c, { y: 0, autoAlpha: 1, duration: .8, ease: "power3.out", scrollTrigger: { trigger: c, start: "top 88%", once: true } }));
    }
  }

  /* ───── 09 Paquetes: imagen entre dos palabras, carpeta con pestañas y velo de salida ───── */
  function initPackages() {
    const img = $(".paq-img"), w1 = $(".pw1"), w2 = $(".pw2");
    if (!MOB) {
      const tl = gsap.timeline({ defaults: { ease: "none" } });
      tl.to(img, { width: () => innerWidth, height: () => innerHeight, borderRadius: 0, duration: 1 }, 0)
        .to(".paq-words", { columnGap: 0, paddingLeft: 0, paddingRight: 0, duration: 1 }, 0)
        .to([w1, w2], { autoAlpha: 0, duration: .9 }, .1);
      const st = ScrollTrigger.create({ trigger: "#paqIntro", start: "top top", end: "+=140%", pin: true, scrub: .8, animation: tl, invalidateOnRefresh: true, anticipatePin: 1 });
      S.targets.paquetes = () => st.start;
      gsap.from([w1, w2], { yPercent: 40, autoAlpha: 0, duration: 1, ease: "power4.out", stagger: .1, scrollTrigger: { trigger: "#paqIntro", start: "top 75%", once: true } });
    } else {
      gsap.from([w1, img, w2], { y: 50, autoAlpha: 0, duration: .9, ease: "power3.out", stagger: .1, scrollTrigger: { trigger: "#paqIntro", start: "top 80%", once: true } });
    }
    gsap.from(".folder", { y: 60, autoAlpha: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".folder", start: "top 85%", once: true } });

    // Avance automático: solo mientras la sección está quieta y no se llegó desde el menú
    if (paqTabs) {
      const folder = $(".folder"), bars = $$(".ftab-bar");
      let inView = false, paused = false, userStop = false, t0 = performance.now(), wasArrived = false;
      const DUR = 5500;
      S.paqUser = () => { userStop = true; bars.forEach(b => gsap.set(b, { scaleX: 0 })); };
      new IntersectionObserver(es => {
        inView = es[0].isIntersecting;
        if (inView) { t0 = performance.now(); wasArrived = S.arrived === "paquetes"; }
        else { userStop = false; S.arrived = S.arrived === "paquetes" ? null : S.arrived; }
      }, { threshold: .55 }).observe(folder);
      ["mouseenter", "focusin"].forEach(ev => folder.addEventListener(ev, () => paused = true));
      ["mouseleave", "focusout"].forEach(ev => folder.addEventListener(ev, () => { paused = false; t0 = performance.now(); }));
      gsap.ticker.add(() => {
        const i = paqTabs.index(), bar = bars[i];
        const still = performance.now() - S.lastScroll > 1500;
        if (!inView || paused || userStop || wasArrived || !still) { t0 = performance.now(); if (bar) gsap.set(bar, { scaleX: 0 }); return; }
        const k = (performance.now() - t0) / DUR;
        if (bar) gsap.set(bar, { scaleX: Math.min(1, k) });
        if (k >= 1) { gsap.set(bar, { scaleX: 0 }); paqTabs.select((i + 1) % paqTabs.tabs.length, false); t0 = performance.now(); }
      });
    }
    // Velo de salida hacia el fondo de Contacto
    const veil = new Veil($('[data-veil="paq"]'), BG);
    ScrollTrigger.create({ trigger: "#paquetes", start: "bottom 85%", end: "bottom top", scrub: true, onUpdate: s => veil.draw(s.progress) });
  }

  /* ───── 10 Contacto ───── */
  function initContact() {
    sectionTitle("contacto");
    gsap.from(".cto-sub", { y: 24, autoAlpha: 0, filter: MOB ? "none" : "blur(10px)", duration: .9, ease: "power3.out", scrollTrigger: { trigger: ".cto-sub", start: "top 90%", once: true } });
    gsap.from(".cto-links li, .form", { y: 40, autoAlpha: 0, duration: .9, ease: "power3.out", stagger: .06, scrollTrigger: { trigger: ".cto-grid", start: "top 85%", once: true } });
  }

  /* ───── 11 Preguntas frecuentes ───── */
  function initFaq() {
    sectionTitle("faq");
    gsap.from(".faq-it", { y: 30, autoAlpha: 0, duration: .7, ease: "power3.out", stagger: .05, scrollTrigger: { trigger: "#faqList", start: "top 85%", once: true } });
  }

  /* ───── Cierre: frase grande y velo hacia el negro del footer ───── */
  function initClose() {
    const st = splitLines($(".close-t"), { mask: "lines" }, lines => lineIn(lines, { duration: 1 }));
    ScrollTrigger.create({ trigger: ".close-t", start: "top 80%", once: true, onEnter: () => { st.done = true; S.jumping ? st.tw.progress(1) : st.tw.play(); } });
    S.gestures.cierre = () => lineIn(st.lines, { duration: .8 });
    gsap.from(".close-actions > *", { y: 30, autoAlpha: 0, duration: .8, ease: "power3.out", stagger: .08, scrollTrigger: { trigger: ".close-actions", start: "top 90%", once: true } });
    const veil = new Veil($('[data-veil="close"]'), INK);
    ScrollTrigger.create({ trigger: "#cierre", start: "bottom bottom", end: "max", scrub: true, onUpdate: s => veil.draw(s.progress) });
  }

  /* ───── 05 · Donut 3D de logos (Three.js, solo cuando está visible) ───── */
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement("script"); s.src = src; s.async = true; s.crossOrigin = "anonymous";
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  function initDonut() {
    const wrap = $(".donut-wrap"), canvas = $("#donut");
    if (!wrap || !canvas) return;
    const LOGOS = ["html5", "css3", "javascript", "typescript", "react", "nextjs", "tailwindcss", "vite", "threejs", "nodejs", "supabase", "postgresql", "stripe", "mysql", "php", "java", "python", "git", "github", "vercel", "netlify", "vscode", "figma", "docker", "aws", "excel", "powerbi", "claude", "openai", "cisco"];
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      const go = window.THREE ? Promise.resolve() : loadScript("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js");
      go.then(build).catch(e => console.warn("[AV] three.js no cargó; se queda la cuadrícula de logos", e));
    }, { rootMargin: "900px 0px" });
    io.observe(wrap);

    async function logoCanvas(name) {
      const txt = await (await fetch(`/assets/img/logos/${name}.svg`)).text();
      const svg = /<svg[^>]*\swidth=/.test(txt.slice(0, txt.indexOf(">") + 1)) ? txt.replace(/<svg([^>]*?)\swidth="[^"]*"([^>]*?)\sheight="[^"]*"/, '<svg$1 width="128"$2 height="128"') : txt.replace("<svg", '<svg width="128" height="128"');
      const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      try {
        const img = new Image(); img.decoding = "async"; img.src = url;
        await img.decode();
        const c = document.createElement("canvas"); c.width = c.height = 128;
        const x = c.getContext("2d");
        const s = 92 / Math.max(img.naturalWidth || 128, img.naturalHeight || 128);
        const w = (img.naturalWidth || 128) * s, h = (img.naturalHeight || 128) * s;
        x.drawImage(img, (128 - w) / 2, (128 - h) / 2, w, h);   // colores originales del logotipo
        return c;
      } finally { URL.revokeObjectURL(url); }
    }

    async function build() {
      const T = window.THREE;
      let renderer;
      try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }); }
      catch (e) { console.warn("[AV] WebGL no disponible", e); return; }
      const canv = (await Promise.all(LOGOS.map(n => logoCanvas(n).catch(() => null)))).filter(Boolean);
      if (!canv.length) return;
      wrap.classList.add("donut-ready");
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOB ? 1.5 : 2));
      const scene = new T.Scene();
      scene.fog = new T.Fog(0x08090a, 7, 15);
      const camera = new T.PerspectiveCamera(40, 1, .1, 60);
      const outer = new T.Group(), spin = new T.Group();
      outer.rotation.x = -1.02; outer.add(spin); scene.add(outer);
      const mats = canv.map(c => { const t = new T.CanvasTexture(c); t.anisotropy = 4; return new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .3, side: T.FrontSide }); });
      const NU = MOB ? 20 : 28, NV = MOB ? 9 : 11, R = 2.75, r = 1.08, size = MOB ? .5 : .44;
      const geo = new T.PlaneGeometry(size, size);
      const v3 = new T.Vector3();
      for (let u = 0; u < NU; u++) for (let v = 0; v < NV; v++) {
        const U = (u + (v % 2) * .5) / NU * Math.PI * 2, V = v / NV * Math.PI * 2;
        const m = new T.Mesh(geo, mats[(u * 7 + v * 3) % mats.length]);
        const cx = Math.cos(U), sx = Math.sin(U), cv = Math.cos(V), sv = Math.sin(V);
        m.position.set((R + r * cv) * cx, (R + r * cv) * sx, r * sv);
        v3.set(cv * cx, cv * sx, sv).add(m.position);
        m.lookAt(v3);
        spin.add(m);
      }
      const fit = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        const halfW = 4.15, halfH = 2.9, t = Math.tan(T.MathUtils.degToRad(20));
        const z = Math.max(halfH / t, halfW / (t * camera.aspect)) + 1.2;
        camera.position.z = z;
        // la niebla sigue a la cámara: en celular la cámara queda más lejos y antes la dona quedaba oculta por completo
        scene.fog.near = z - 2.4; scene.fog.far = z + 6;
        camera.updateProjectionMatrix();
      };
      new ResizeObserver(fit).observe(canvas); fit();
      // Gira según el último sentido del scroll; acelera con la velocidad del scroll o del dedo
      let dir = 1, extra = 0, lastY = scrollY, visible = false, raf = 0;
      addEventListener("scroll", () => { const d = scrollY - lastY; lastY = scrollY; if (d) { dir = Math.sign(d); extra = Math.min(extra + Math.abs(d) * .00045, .09); } }, { passive: true });
      let px = null;
      canvas.addEventListener("pointerdown", e => { px = e.clientX; });
      addEventListener("pointerup", () => { px = null; });
      canvas.addEventListener("pointermove", e => { if (px === null) return; const d = e.clientX - px; px = e.clientX; if (d) { dir = Math.sign(d); extra = Math.min(extra + Math.abs(d) * .0012, .12); } });
      const loop = () => {
        raf = requestAnimationFrame(loop);
        spin.rotation.z += (.0032 + extra) * dir;
        extra *= .94;
        renderer.render(scene, camera);
      };
      new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
        cancelAnimationFrame(raf);
        if (visible) loop();
      }).observe(canvas);
      renderer.render(scene, camera);
      gsap.from(canvas, { autoAlpha: 0, scale: .92, duration: 1.2, ease: EASE });
      ScrollTrigger.refresh();
    }
  }
})();
