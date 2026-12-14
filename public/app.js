// Visor de la cartilla: inicio (selector de líneas) + páginas.
// Rutas: ""  -> inicio  |  "#hogar/5" -> página 5 de la línea Hogar.
// Modos de ayuda: ?hotspots=1 muestra las zonas clicables;
//                 ?editor=1 permite arrastrar sobre la página para medir
//                 una zona nueva (se imprime en consola y se copia).
(() => {
  "use strict";

  const C = window.CATALOG;
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const fullSrc = (p) => `pages/p${pad(p)}.webp`;
  const thumbSrc = (p) => `thumbs/p${pad(p)}.webp`;
  const params = new URLSearchParams(location.search);
  const EDITOR = params.has("editor");
  if (EDITOR || params.has("hotspots")) document.body.classList.add("show-hotspots");

  const el = {
    home: $("home"), cards: $("lineCards"), btnAll: $("btnAll"),
    viewer: $("viewer"), tabs: $("tabs"), counter: $("counter"),
    stage: $("stage"), sheet: $("sheet"), img: $("pageImg"), hotspots: $("hotspots"),
    prev: $("btnPrev"), next: $("btnNext"), btnHome: $("btnHome"),
    btnZoom: $("btnZoom"), btnGrid: $("btnGrid"),
    grid: $("gridPanel"), gridBody: $("gridBody"), gridClose: $("btnGridClose"),
  };

  let current = null; // página global actual (1..totalPages) o null en inicio

  // ---------- Datos ----------
  const lineOf = (p) => C.lines.find((l) => p >= l.start && p <= l.end);
  const toHash = (p) => { const l = lineOf(p); return `#${l.id}/${p - l.start + 1}`; };
  const fromHash = () => {
    const m = location.hash.match(/^#([a-z-]+)(?:\/(\d+))?$/);
    if (!m) return null;
    const l = C.lines.find((x) => x.id === m[1]);
    if (!l) return null;
    const n = Math.min(Math.max(parseInt(m[2] || "1", 10), 1), l.end - l.start + 1);
    return l.start + n - 1;
  };

  // ---------- Construcción de la interfaz ----------
  const ICONS = {
    facebook: '<path d="M14 8.5V6.8c0-.8.5-1.3 1.3-1.3H17V2.6h-2.4C11.9 2.6 11 4.3 11 6.5v2H8.6v3H11v9.9h3v-9.9h2.6l.4-3z" class="fill"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" class="fill"/>',
    tienda: '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  };
  const socialHTML = () => C.brand.social.map((s) =>
    `<a href="${s.href}" target="_blank" rel="noopener" aria-label="${s.label}" title="${s.label}">
      <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[s.id] || ""}</svg></a>`).join("");

  function buildHome() {
    $("edition").textContent = C.edition;
    $("tagline").textContent = C.brand.tagline;
    $("socialTop").innerHTML = $("socialFoot").innerHTML = socialHTML();
    $("footText").innerHTML = `© ${new Date().getFullYear()} <a href="${C.brand.website}" target="_blank" rel="noopener">${C.brand.name}</a> · ${C.brand.tagline}`;
    // Descarga del PDF (inicio y barra del visor).
    const dl = C.download;
    ["btnDownload", "btnDownloadBar"].forEach((id) => {
      const a = $(id);
      if (!dl) { a.hidden = true; return; }
      a.href = dl.href;
      a.setAttribute("download", dl.filename);
      a.title = `Descargar PDF (${dl.size})`;
      a.setAttribute("aria-label", `Descargar catálogo en PDF, ${dl.size}`);
    });
    if (dl) $("downloadSize").textContent = dl.size;

    $("logoLink").addEventListener("click", (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); });

    el.cards.innerHTML = C.lines.map((l) => {
      const n = l.end - l.start + 1;
      return `<button class="card" type="button" data-page="${l.start}" aria-label="Línea ${l.name}, ${n} páginas">
        <span class="card-cover"><img src="${thumbSrc(l.start)}" alt="" width="480" height="596"></span>
        <span class="card-body">
          <span class="card-kicker">Línea</span>
          <span class="card-name">${l.name}</span>
          <span class="card-foot"><span class="card-count">${n} páginas</span><span class="card-more">Ver catálogo ›</span></span>
        </span>
      </button>`;
    }).join("");
    el.cards.addEventListener("click", (e) => {
      const b = e.target.closest(".card");
      if (b) open(+b.dataset.page);
    });
    // Abre el panel sobre el inicio, sin entrar al visor: al cerrarlo se
    // sigue en el inicio y al elegir una página se abre el visor en ella.
    el.btnAll.addEventListener("click", openGrid);
  }

  function buildTabs() {
    el.tabs.innerHTML = C.lines.map((l) =>
      `<button class="tab" type="button" data-page="${l.start}" data-line="${l.id}">${l.name}</button>`
    ).join("");
    el.tabs.addEventListener("click", (e) => {
      const b = e.target.closest(".tab");
      if (b) go(+b.dataset.page);
    });
  }

  function buildGrid() {
    el.gridBody.innerHTML = C.lines.map((l) => {
      let thumbs = "";
      for (let p = l.start; p <= l.end; p++) {
        thumbs += `<button class="thumb" type="button" data-page="${p}" aria-label="${l.name}, página ${p - l.start + 1}">
          <img src="${thumbSrc(p)}" alt="" loading="lazy" width="480" height="596">${p - l.start + 1}</button>`;
      }
      return `<section class="grid-section"><h3>Línea <strong>${l.name}</strong></h3><div class="thumbs">${thumbs}</div></section>`;
    }).join("");
    el.gridBody.addEventListener("click", (e) => {
      const b = e.target.closest(".thumb");
      if (!b) return;
      const p = +b.dataset.page;
      closeGrid();
      // Desde el inicio se abre el visor (Atrás vuelve al inicio); dentro del
      // visor solo se cambia de página.
      if (current == null) open(p); else go(p);
    });
  }

  // ---------- Navegación ----------
  function open(p) {
    // Desde el inicio: nueva entrada de historial, así "Atrás" vuelve al inicio.
    history.pushState({ fromHome: true }, "", toHash(p));
    render();
  }

  function go(p) {
    p = Math.min(Math.max(p, 1), C.totalPages);
    if (p === current) return;
    // Pasar páginas no llena el historial.
    // Conserva el estado (fromHome) de la entrada actual.
    history.replaceState(history.state, "", toHash(p));
    render();
  }

  function goHome() {
    // Si se entró desde el inicio, volver en el historial: así el botón y el
    // "Atrás" del navegador hacen lo mismo y no se acumulan entradas.
    if (history.state && history.state.fromHome) { history.back(); return; }
    // Enlace directo a una página (#hogar/5): se crea la entrada del inicio.
    history.pushState(null, "", location.pathname + location.search);
    render();
  }

  function render() {
    const p = fromHash();
    if (p == null) {
      current = null;
      closeGrid();
      el.viewer.hidden = true;
      el.home.hidden = false;
      document.title = C.title;
      return;
    }
    el.home.hidden = true;
    el.viewer.hidden = false;
    showPage(p);
  }

  function showPage(p) {
    const prev = current;
    current = p;
    setZoom(false);
    if (prev != null && prev !== p) turnLeaf(prev, p);
    const l = lineOf(p);
    const n = p - l.start + 1;
    const total = l.end - l.start + 1;

    el.sheet.style.backgroundImage = `url("${thumbSrc(p)}")`;
    el.img.classList.remove("loaded");
    el.img.dataset.page = p;
    el.img.onload = () => { if (+el.img.dataset.page === p) el.img.classList.add("loaded"); };
    el.img.src = fullSrc(p);
    if (el.img.complete && el.img.naturalWidth) el.img.classList.add("loaded");
    el.img.alt = `Línea ${l.name}, página ${n} de ${total}`;

    el.counter.textContent = `${n} / ${total}`;
    el.tabs.querySelectorAll(".tab").forEach((t) => {
      const on = t.dataset.line === l.id;
      t.setAttribute("aria-current", on ? "true" : "false");
      if (on) t.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    el.prev.disabled = p <= 1;
    el.next.disabled = p >= C.totalPages;
    document.title = `${l.name} · ${n}/${total} — ${C.title}`;

    renderHotspots(p);
    [p + 1, p - 1, p + 2].forEach((q) => {
      if (q >= 1 && q <= C.totalPages) new Image().src = fullSrc(q);
    });
  }

  // ---------- Animación: doblez de hoja desde la esquina ----------
  // Solo decora la transición: capas temporales sobre la hoja que se borran
  // al terminar. En reposo siempre queda la imagen original (pixel perfect).
  //
  // Geometría: la esquina inferior derecha C se lleva hasta un punto P que
  // recorre la página hacia la izquierda. La línea de doblez es la mediatriz
  // de C–P. Lo que queda del lado de C se levanta: debajo asoma la página
  // siguiente y encima se ve el reverso de la hoja (la "solapa"), que es el
  // reflejo de esa zona sobre la línea de doblez.
  //  - Adelante: la página actual se dobla y descubre la nueva.
  //  - Atrás: la misma animación al revés, con la página de destino.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const TURN_MS = 650;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let turning = null;

  // Recorta un polígono con el semiplano f(X) >= 0 (Sutherland–Hodgman).
  function clipHalf(poly, f) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) {
        const t = fa / (fa - fb);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }
  const toClip = (poly) => poly.length < 3 ? "polygon(0 0, 0 0, 0 0)"
    : `polygon(${poly.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;

  function turnLeaf(from, to) {
    if (turning) turning.end();
    if (reduceMotion.matches) return;
    const fwd = to > from;
    const W = el.sheet.clientWidth, H = el.sheet.clientHeight;
    if (!W || !H) return;
    const face = (p) => `url("${fullSrc(p)}"), url("${thumbSrc(p)}")`;
    const layer = (cls, bg) => {
      const d = document.createElement("div");
      d.className = cls;
      if (bg) d.style.backgroundImage = bg;
      return d;
    };

    // Capas: [debajo] · sombra en la página de abajo · hoja que se dobla · solapa.
    const under = fwd ? null : layer("turn-under", face(from));
    const shade = layer("turn-shade");
    const top = layer("turn-top", face(fwd ? from : to));
    const flapWrap = layer("turn-flap-wrap");
    const flap = layer("turn-flap");
    flapWrap.appendChild(flap);
    el.sheet.append(...[under, shade, top, flapWrap].filter(Boolean));

    const page = [[0, 0], [W, 0], [W, H], [0, H]];
    const C = [W, H];
    const center = [W / 2, H / 2];

    function frame(t) {
      if (t <= 0.001) {           // hoja plana: nada doblado
        top.style.clipPath = "none";
        flap.style.clipPath = shade.style.clipPath = toClip([]);
        return;
      }
      // Trayectoria de la esquina: hacia la izquierda, subiendo un poco a mitad.
      const P = [W - t * 2.05 * W, H - 0.3 * H * Math.sin(Math.PI * t)];
      const d = [C[0] - P[0], C[1] - P[1]];
      const d2 = d[0] * d[0] + d[1] * d[1];
      const k = P[0] * P[0] + P[1] * P[1] - C[0] * C[0] - C[1] * C[1];
      // f > 0: lado de C (se levanta) · f < 0: lado de P (queda plano).
      const f = (X) => 2 * (X[0] * d[0] + X[1] * d[1]) + k;
      const keep = clipHalf(page, (X) => -f(X));
      const lifted = clipHalf(page, f);
      const reflect = (X) => { const s = f(X) / d2; return [X[0] - s * d[0], X[1] - s * d[1]]; };

      top.style.clipPath = toClip(keep);
      flap.style.clipPath = toClip(lifted.map(reflect));
      shade.style.clipPath = toClip(lifted);

      // Degradados alineados con la línea de doblez (u apunta hacia la solapa).
      const len = Math.sqrt(d2);
      const u = [-d[0] / len, -d[1] / len];
      const ang = Math.atan2(u[0], -u[1]);
      const L = Math.abs(W * Math.sin(ang)) + Math.abs(H * Math.cos(ang));
      const M = [(C[0] + P[0]) / 2, (C[1] + P[1]) / 2];
      const sFold = (M[0] - center[0]) * u[0] + (M[1] - center[1]) * u[1] + L / 2;
      const deg = (ang * 180 / Math.PI).toFixed(2);
      const at = (s) => `${s.toFixed(1)}px`;
      // Reverso del papel: leve sombra en el pliegue, blanco y un gris suave al borde.
      flap.style.background = `linear-gradient(${deg}deg, #dedede ${at(sFold)}, #fbfbfb ${at(sFold + len * 0.12)}, #ffffff ${at(sFold + len * 0.3)}, #efefef ${at(sFold + len / 2)})`;
      // Sombra corta sobre la página de abajo, junto al pliegue.
      const a = (0.16 * Math.sin(Math.PI * Math.min(t, 1))).toFixed(3);
      shade.style.background = `linear-gradient(${deg}deg, rgb(0 0 0 / 0) ${at(sFold - 46)}, rgb(0 0 0 / ${a}) ${at(sFold)})`;
      // Al final, la hoja doblada se desvanece fuera de la página.
      flapWrap.style.opacity = t > 0.8 ? ((1 - t) / 0.2).toFixed(3) : "1";
    }

    const t0 = performance.now();
    let raf = 0;
    const tick = (now) => {
      const k = Math.min((now - t0) / TURN_MS, 1);
      const e = easeInOut(k);
      frame(fwd ? e : 1 - e);
      if (k < 1) raf = requestAnimationFrame(tick); else t.end();
    };
    const t = {
      end() {
        cancelAnimationFrame(raf);
        [under, shade, top, flapWrap].forEach((n) => n && n.remove());
        if (turning === t) turning = null;
      },
    };
    turning = t;
    frame(fwd ? 0 : 1);
    raf = requestAnimationFrame(tick);
  }

  function renderHotspots(p) {
    el.hotspots.innerHTML = C.hotspots
      .filter((h) => h.page === p)
      .map((h) => {
        const ext = /^https?:/.test(h.href) ? ' target="_blank" rel="noopener"' : "";
        return `<a href="${h.href}"${ext} aria-label="${h.label}" title="${h.label}"
          style="left:${h.x}%;top:${h.y}%;width:${h.w}%;height:${h.h}%"></a>`;
      }).join("");
  }

  // ---------- Panel de páginas ----------
  let lastFocus = null;
  function openGrid() {
    lastFocus = document.activeElement;
    el.grid.hidden = false;
    el.gridBody.querySelectorAll(".thumb").forEach((t) =>
      t.setAttribute("aria-current", +t.dataset.page === current ? "true" : "false"));
    const cur = el.gridBody.querySelector('.thumb[aria-current="true"]');
    if (cur) cur.scrollIntoView({ block: "center" }); else el.gridBody.scrollTop = 0;
    el.gridClose.focus();
  }
  function closeGrid() {
    if (el.grid.hidden) return;
    el.grid.hidden = true;
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  // ---------- Ampliar ----------
  function setZoom(on, atX, atY) {
    const was = el.stage.classList.contains("zoomed");
    if (on === was) return;
    if (on) {
      const r = el.sheet.getBoundingClientRect();
      // Al menos el doble del tamaño ajustado, o el tamaño real en píxeles.
      const w = Math.max(r.width * 2.2, C.pageWidth / (window.devicePixelRatio || 1));
      const rx = atX == null ? 0.5 : (atX - r.left) / r.width;
      const ry = atY == null ? 0 : (atY - r.top) / r.height;
      el.stage.style.setProperty("--zoom-w", `${Math.round(w)}px`);
      el.stage.classList.add("zoomed");
      const h = w * C.pageHeight / C.pageWidth;
      el.stage.scrollLeft = rx * w - el.stage.clientWidth / 2;
      el.stage.scrollTop = ry * h - el.stage.clientHeight / 2;
    } else {
      el.stage.classList.remove("zoomed");
      el.stage.scrollTop = el.stage.scrollLeft = 0;
    }
    el.btnZoom.setAttribute("aria-pressed", on ? "true" : "false");
  }
  const zoomed = () => el.stage.classList.contains("zoomed");

  // ---------- Gestos: deslizar / arrastrar para mover ----------
  let start = null;
  el.stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest("button, a")) return;
    start = { x: e.clientX, y: e.clientY, sl: el.stage.scrollLeft, st: el.stage.scrollTop, id: e.pointerId };
  });
  el.stage.addEventListener("pointermove", (e) => {
    // Ampliado con ratón: arrastrar desplaza la página.
    if (!start || !zoomed() || e.pointerType !== "mouse" || EDITOR) return;
    el.stage.scrollLeft = start.sl - (e.clientX - start.x);
    el.stage.scrollTop = start.st - (e.clientY - start.y);
  });
  el.stage.addEventListener("pointerup", (e) => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    start = null;
    if (zoomed() || EDITOR) return;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(current + (dx < 0 ? 1 : -1));
  });
  el.stage.addEventListener("pointercancel", () => { start = null; });
  el.sheet.addEventListener("dblclick", (e) => { if (!EDITOR) setZoom(!zoomed(), e.clientX, e.clientY); });

  // ---------- Botones y teclado ----------
  el.prev.addEventListener("click", () => go(current - 1));
  el.next.addEventListener("click", () => go(current + 1));
  el.btnHome.addEventListener("click", goHome);
  $("btnBack").addEventListener("click", goHome);
  el.btnGrid.addEventListener("click", openGrid);
  el.gridClose.addEventListener("click", closeGrid);
  el.btnZoom.addEventListener("click", () => setZoom(!zoomed()));

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!el.grid.hidden) { if (e.key === "Escape") closeGrid(); return; }
    if (current == null) return;
    const k = e.key;
    if (k === "ArrowRight" || k === "PageDown" || (k === " " && !zoomed())) go(current + 1);
    else if (k === "ArrowLeft" || k === "PageUp") go(current - 1);
    else if (k === "Home") go(lineOf(current).start);
    else if (k === "End") go(lineOf(current).end);
    else if (k === "+" || k === "=" || k === "z") setZoom(!zoomed());
    else if (k === "Escape") zoomed() ? setZoom(false) : goHome();
    else return;
    e.preventDefault();
  });

  window.addEventListener("popstate", render);

  // ---------- Editor de zonas (?editor=1) ----------
  if (EDITOR) {
    let box = null, o = null;
    const pct = (e) => {
      const r = el.sheet.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100 };
    };
    el.sheet.addEventListener("pointerdown", (e) => {
      o = pct(e);
      box = document.createElement("a");
      el.hotspots.appendChild(box);
      el.sheet.setPointerCapture(e.pointerId);
    });
    el.sheet.addEventListener("pointermove", (e) => {
      if (!o) return;
      const q = pct(e);
      Object.assign(box.style, {
        left: Math.min(o.x, q.x) + "%", top: Math.min(o.y, q.y) + "%",
        width: Math.abs(q.x - o.x) + "%", height: Math.abs(q.y - o.y) + "%",
      });
    });
    el.sheet.addEventListener("pointerup", (e) => {
      if (!o) return;
      const q = pct(e), r = (v) => Math.round(v * 10) / 10;
      const h = { page: current, x: r(Math.min(o.x, q.x)), y: r(Math.min(o.y, q.y)),
        w: r(Math.abs(q.x - o.x)), h: r(Math.abs(q.y - o.y)), label: "", href: "" };
      o = null;
      const txt = JSON.stringify(h) + ",";
      console.log(txt);
      navigator.clipboard?.writeText(txt).catch(() => {});
    });
  }

  // ---------- Arranque ----------
  buildHome();
  buildTabs();
  buildGrid();
  render();
})();
