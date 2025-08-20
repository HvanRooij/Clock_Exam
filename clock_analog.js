/**
 * Exam Clock — draggable notes + advanced color settings.
 * - Tight drag hitbox equals actual rendered bullet block size.
 * - Settings: title, bullets, highlight times, band thickness/alpha,
 *             and colors (bg, face, accent, ring, ticks, numerals, hands, text).
 * - Continuous hands, clear annular highlight with markers.
 */

(() => {
  const canvas = document.getElementById("exam-clock") || document.getElementById("clock_analog");
  if (!canvas) { return; }
  const ctx = canvas.getContext("2d");

  // Settings DOM
  const panel = document.getElementById("settings-panel");
  const btnToggle = document.getElementById("settings-toggle");
  const btnClose = document.getElementById("settings-close");
  const form = document.getElementById("settings-form");
  const titleInput = document.getElementById("title-input");
  const notesInput = document.getElementById("notes-input");
  const startInput = document.getElementById("start-input");
  const endInput = document.getElementById("end-input");
  const thickInput = document.getElementById("thickness-input");
  const alphaInput = document.getElementById("alpha-input");
  const resetBtn = document.getElementById("settings-reset");

  // Color inputs
  const colorInputs = {
    bg: document.getElementById("color-bg"),
    fg: document.getElementById("color-fg"),
    face: document.getElementById("color-face"),
    accent: document.getElementById("color-accent"),
    ring: document.getElementById("color-ring"),
    tick: document.getElementById("color-tick"),
    numerals: document.getElementById("color-numerals"),
    hands: document.getElementById("color-hands"),
  };

  const DEFAULTS = {
    info: {
      title: "Examen — Systeemtheorie & Regeltechniek",
      notes: [
        "Leg studentenkaart zichtbaar op tafel.",
        "Rugzak aan de voorkant van de zaal.",
        "Toegelaten: rekenmachine, open boek.",
        "Niet toegelaten: communicatiemiddelen.",
      ],
    },
    highlight: { fromHour: 9, fromMinute: 0, toHour: 14, toMinute: 20 },
    highlightBandPx: 16,
    highlightAlphaPct: 28,
    notesPos: { xFrac: 0.08, yFrac: 0.30 },
    colors: {
      bg: "#0b0b0c",
      fg: "#e8e8ea",
      face: "#0f0f12",   // clock face (slightly lighter than bg by default)
      accent: "#6cc08a",
      ring: "#1a1a1d",
      tick: "#3a3a3f",
      numerals: "#d0d0d3",
      hands: "#dcdcdf",
      muted: "#a9a9af",
    },
    layout: {
      topInfoH: 0.22,
      bottomTimeH: 0.18,
      sidePad: 0.08,
      lineH: 1.15,
    },
  };

  const LS_KEY = "examClockConfig.v5";
  let CONFIG = deepMerge(structuredClone(DEFAULTS), loadLS(LS_KEY) || {});

  // Prefill UI
  if (titleInput) titleInput.value = CONFIG.info.title || "";
  if (notesInput) notesInput.value = (CONFIG.info.notes || []).join("\n");
  if (startInput) startInput.value = toTimeInputValue(CONFIG.highlight.fromHour, CONFIG.highlight.fromMinute);
  if (endInput)   endInput.value   = toTimeInputValue(CONFIG.highlight.toHour,   CONFIG.highlight.toMinute);
  if (thickInput) thickInput.value = Math.round(CONFIG.highlightBandPx);
  if (alphaInput) alphaInput.value = Math.round(CONFIG.highlightAlphaPct);
  for (const key in colorInputs){
    if (colorInputs[key]) colorInputs[key].value = normalizeHex(CONFIG.colors[key] || DEFAULTS.colors[key]);
  }

  // Toggle / close / reset
  if (btnToggle) btnToggle.addEventListener("click", () => togglePanel());
  if (btnClose)  btnClose.addEventListener("click", () => togglePanel(false));
  if (resetBtn)  resetBtn.addEventListener("click", () => {
    CONFIG = structuredClone(DEFAULTS);
    saveLS(LS_KEY, CONFIG);
    syncUIFromConfig();
  });

  // Live preview on color change
  for (const key in colorInputs){
    const el = colorInputs[key];
    if (!el) continue;
    el.addEventListener("input", () => {
      CONFIG.colors[key] = normalizeHex(el.value);
      saveLS(LS_KEY, CONFIG);
    });
  }

  // Save on submit
  if (form) form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = (titleInput?.value || "").trim();
    const notes = (notesInput?.value || "").split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const [fh,fm] = parseTimeFlexible(startInput?.value || "09:00");
    const [th,tm] = parseTimeFlexible(endInput?.value || "14:20");
    const thick = clamp(parseInt(thickInput?.value || "16", 10), 2, 40);
    const alpha = clamp(parseInt(alphaInput?.value || "28", 10), 5, 60);

    CONFIG.info.title = title || DEFAULTS.info.title;
    CONFIG.info.notes = notes.length ? notes : DEFAULTS.info.notes;
    CONFIG.highlight = { fromHour: fh, fromMinute: fm, toHour: th, toMinute: tm };
    CONFIG.highlightBandPx = thick;
    CONFIG.highlightAlphaPct = alpha;

    // Colors (ensure all are saved)
    for (const key in colorInputs){
      const el = colorInputs[key];
      if (el && el.value) CONFIG.colors[key] = normalizeHex(el.value);
    }

    saveLS(LS_KEY, CONFIG);
    togglePanel(false);
  });

  // Keyboard shortcuts — ignore when typing
  document.addEventListener("keydown", (e) => {
    const key = (e.key || "").toLowerCase();
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    const editable = (e.target && (e.target.isContentEditable || tag === "input" || tag === "textarea" || tag === "select"));
    if (editable) return;
    if (key === "h") document.body.classList.toggle("hide-cursor");
    if (key === "s") togglePanel();
    if (key === "escape") togglePanel(false);
  });

  function togglePanel(force){
    if (!panel) return;
    const willOpen = (force === true) || (!panel.classList.contains("open") && force !== false);
    panel.classList.toggle("open", willOpen);
    panel.setAttribute("aria-hidden", willOpen ? "false" : "true");
    if (willOpen) syncUIFromConfig();
  }

  function syncUIFromConfig(){
    if (titleInput) titleInput.value = CONFIG.info.title || "";
    if (notesInput) notesInput.value = (CONFIG.info.notes || []).join("\n");
    if (startInput) startInput.value = toTimeInputValue(CONFIG.highlight.fromHour, CONFIG.highlight.fromMinute);
    if (endInput)   endInput.value   = toTimeInputValue(CONFIG.highlight.toHour,   CONFIG.highlight.toMinute);
    if (thickInput) thickInput.value = Math.round(CONFIG.highlightBandPx);
    if (alphaInput) alphaInput.value = Math.round(CONFIG.highlightAlphaPct);
    for (const key in colorInputs){
      if (colorInputs[key]) colorInputs[key].value = normalizeHex(CONFIG.colors[key] || DEFAULTS.colors[key]);
    }
  }

  // Canvas utils
  function normalizeHex(v){
    let s = String(v || "").trim();
    if (!s) return "#000000";
    if (s[0] !== "#") s = "#" + s;
    if (s.length === 4){ // #rgb -> #rrggbb
      s = "#" + s[1]+s[1] + s[2]+s[2] + s[3]+s[3];
    }
    return s.slice(0,7);
  }
  function loadLS(key){
    try{ return JSON.parse(localStorage.getItem(key) || "null"); }catch{ return null; }
  }
  function saveLS(key, value){
    try{ localStorage.setItem(key, JSON.stringify(value)); }catch{}
  }
  function deepMerge(base, patch){
    if (typeof base !== "object" || base === null) return patch;
    if (typeof patch !== "object" || patch === null) return base;
    const out = Array.isArray(base) ? [...base] : { ...base };
    for (const k of Object.keys(patch)){
      out[k] = deepMerge(base[k], patch[k]);
    }
    return out;
  }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function parseTimeFlexible(s){
    if (!s) return [9,0];
    let t = String(s).trim().toLowerCase();
    t = t.replace(/[u\. ]/g, ":");
    if (/^\d{4}$/.test(t)) t = t.slice(0,2) + ":" + t.slice(2);
    const m = /^\s*(\d{1,2}):(\d{1,2})\s*$/.exec(t);
    if (!m) return [9,0];
    const hh = clamp(parseInt(m[1],10), 0, 23);
    const mm = clamp(parseInt(m[2],10), 0, 59);
    return [hh, mm];
  }
  function toTimeInputValue(hh, mm){
    const h = String(clamp(hh,0,23)).padStart(2,"0");
    const m = String(clamp(mm,0,59)).padStart(2,"0");
    return `${h}:${m}`;
  }
  function fitCanvas() {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Drag state for notes block
  let lastNotesRect = null;
  let dragging = false;
  let dragDx = 0, dragDy = 0;

  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (lastNotesRect && hitRect(lastNotesRect, px, py)) {
      dragging = true;
      canvas.setPointerCapture(e.pointerId);
      dragDx = px - lastNotesRect.x;
      dragDy = py - lastNotesRect.y;
      canvas.style.cursor = "grabbing";
      e.preventDefault();
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (dragging) {
      const W = canvas.clientWidth, H = canvas.clientHeight;
      // Propose new top-left in CSS pixels
      let nx = px - dragDx;
      let ny = py - dragDy;
      // Clamp horizontally using actual rect width if known
      const rectW = lastNotesRect ? lastNotesRect.w : 280;
      nx = clamp(nx, 4, Math.max(4, W - rectW - 4));
      // Vertical clamping will adjust after measuring height
      ny = clamp(ny, 4, H - 4);
      CONFIG.notesPos.xFrac = nx / W;
      CONFIG.notesPos.yFrac = ny / H;
      requestAnimationFrame(() => { fitCanvas(); draw(); });
      e.preventDefault();
    } else {
      if (lastNotesRect && hitRect(lastNotesRect, px, py)) {
        canvas.style.cursor = "grab";
      } else {
        canvas.style.cursor = "";
      }
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (dragging) {
      dragging = false;
      canvas.releasePointerCapture(e.pointerId);
      canvas.style.cursor = "";
      saveLS(LS_KEY, CONFIG);
      e.preventDefault();
    }
  });
  canvas.addEventListener("pointercancel", () => { dragging = false; canvas.style.cursor = ""; });

  function hitRect(r, x, y){
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  // Text helpers
  function wrapText(text, maxWidth){
    const words = text.split(/\s+/);
    const lines = [];
    let line = "";
    for (const w of words){
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line){
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  // Geometry helpers
  function toAngle(hour24, minute){
    const frac12h = ((hour24 % 12) + (minute || 0)/60) / 12;
    return frac12h * Math.PI*2 - Math.PI/2;
  }
  function drawAnnularSector(ctx, rIn, rOut, a0, a1){
    ctx.beginPath();
    ctx.arc(0, 0, rOut, a0, a1, false);
    ctx.arc(0, 0, rIn,  a1, a0, true);
    ctx.closePath();
  }

  function draw(){
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    const S = Math.min(W, H);

    const topH = CONFIG.layout.topInfoH * H;
    const bottomH = CONFIG.layout.bottomTimeH * H;
    const centerH = H - topH - bottomH;

    // background
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = CONFIG.colors.bg;
    ctx.fillRect(0, 0, W, H);

    // time
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    const ms = now.getMilliseconds();

    // sizes
    const titleSize = Math.max(18, S * 0.034);
    const noteSize = Math.max(14, S * 0.022);
    const digitalSize = Math.max(22, S * 0.10);
    const lineGap = noteSize * (CONFIG.layout.lineH - 1);
    const padX = CONFIG.layout.sidePad * W;

    // --- Title ---
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = CONFIG.colors.fg;
    ctx.font = `600 ${titleSize}px Inter, Arial, Helvetica, sans-serif`;
    ctx.fillText(CONFIG.info.title, W/2, topH * 0.35);

    // --- Draggable Notes Block ---
    ctx.textAlign = "left";
    ctx.fillStyle = CONFIG.colors.muted;
    ctx.font = `400 ${noteSize}px Inter, Arial, Helvetica, sans-serif`;

    // Desired maximum width for wrapping (not hitbox)
    const blockMaxW = Math.min(Math.max(280, W * 0.38), W - padX*2);
    const dotR = Math.max(3, noteSize * 0.25);
    const indent = dotR*2 + noteSize * 0.4;

    // Position from stored fractions
    let notesX = clamp(CONFIG.notesPos?.xFrac ?? 0.08, 0, 1) * W;
    let notesY = clamp(CONFIG.notesPos?.yFrac ?? 0.30, 0, 1) * H;

    // Measure actual used width/height
    let maxLineWidth = 0;
    let yCursor = notesY;
    const linesCache = [];
    for (const note of (CONFIG.info.notes || [])){
      const lines = wrapText(note, blockMaxW - indent);
      linesCache.push(lines);
      for (const ln of lines){
        const w = ctx.measureText(ln).width;
        if (w > maxLineWidth) maxLineWidth = w;
      }
      yCursor += lines.length * (noteSize + lineGap) + noteSize * 0.5;
    }
    const usedW = indent + maxLineWidth; // actual content width
    const usedH = yCursor - notesY;

    // Clamp X with actual width
    notesX = clamp(notesX, 4, Math.max(4, W - usedW - 4));
    // Clamp Y based on used height
    notesY = clamp(notesY, 4, Math.max(4, H - usedH - 4));
    // Update fractions if clamped (so it persists)
    CONFIG.notesPos.xFrac = notesX / W;
    CONFIG.notesPos.yFrac = notesY / H;

    // Draw bullets using cached wrapping
    yCursor = notesY;
    let idx = 0;
    for (const note of (CONFIG.info.notes || [])){
      const lines = linesCache[idx++] || [];
      // dot
      ctx.beginPath();
      ctx.fillStyle = CONFIG.colors.accent;
      ctx.arc(notesX + dotR, yCursor + dotR*0.6, dotR, 0, Math.PI*2);
      ctx.fill();
      // text
      ctx.fillStyle = CONFIG.colors.muted;
      const textX = notesX + indent;
      for (let i=0;i<lines.length;i++){
        ctx.fillText(lines[i], textX, yCursor + i * (noteSize + lineGap));
      }
      yCursor += lines.length * (noteSize + lineGap) + noteSize * 0.5;
    }
    lastNotesRect = { x: notesX, y: notesY, w: usedW, h: usedH };

    // --- Analog clock (center) ---
    const cx = W/2;
    const cy = topH + centerH/2;
    const radius = Math.min(centerH * 0.42, W * 0.32);

    ctx.save();
    ctx.translate(cx, cy);

    // Face fill
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI*2);
    ctx.fillStyle = CONFIG.colors.face;
    ctx.fill();

    // Highlight band
    const bandThickness = clamp(CONFIG.highlightBandPx, 2, 40) * (radius / 160);
    const rOuter = radius * 0.97;
    const rInner = Math.max(radius * 0.97 - bandThickness, radius * 0.80);
    const alpha = clamp(CONFIG.highlightAlphaPct, 5, 60) / 100;
    const aStart = toAngle(CONFIG.highlight.fromHour, CONFIG.highlight.fromMinute);
    let aEnd = toAngle(CONFIG.highlight.toHour, CONFIG.highlight.toMinute);
    const EPS = 1e-6;
    if (Math.abs(aEnd - aStart) > EPS){
      if (aEnd < aStart) aEnd += Math.PI*2;
      ctx.fillStyle = applyAlpha(CONFIG.colors.accent, alpha);
      drawAnnularSector(ctx, rInner, rOuter, aStart, aEnd);
      ctx.fill();
      // edges
      ctx.lineWidth = Math.max(1, radius*0.006);
      ctx.strokeStyle = CONFIG.colors.accent;
      ctx.beginPath(); ctx.arc(0, 0, rOuter, aStart, aEnd); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, rInner, aStart, aEnd); ctx.stroke();
      // start/end ticks
      const markLen = Math.max(6, radius*0.05);
      ctx.beginPath();
      ctx.moveTo(Math.cos(aStart)*(rInner-markLen), Math.sin(aStart)*(rInner-markLen));
      ctx.lineTo(Math.cos(aStart)*(rOuter+markLen*0.6), Math.sin(aStart)*(rOuter+markLen*0.6));
      ctx.moveTo(Math.cos(aEnd)*(rInner-markLen), Math.sin(aEnd)*(rInner-markLen));
      ctx.lineTo(Math.cos(aEnd)*(rOuter+markLen*0.6), Math.sin(aEnd)*(rOuter+markLen*0.6));
      ctx.strokeStyle = CONFIG.colors.accent;
      ctx.stroke();
    }

    // Base ring
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI*2);
    ctx.strokeStyle = CONFIG.colors.ring;
    ctx.lineWidth = Math.max(2, radius*0.02);
    ctx.stroke();

    // Ticks
    ctx.strokeStyle = CONFIG.colors.tick;
    for (let i=0;i<60;i++){
      const major = i % 5 === 0;
      const ang = (i * Math.PI) / 30;
      const inner = radius * (major ? 0.84 : 0.90);
      const outer = radius * 0.97;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang)*inner, Math.sin(ang)*inner);
      ctx.lineTo(Math.cos(ang)*outer, Math.sin(ang)*outer);
      ctx.lineWidth = major ? Math.max(1.5, radius*0.008) : Math.max(1, radius*0.004);
      ctx.stroke();
    }

    // Numerals
    ctx.fillStyle = CONFIG.colors.numerals;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${Math.max(14, radius*0.16)}px Inter, Arial, Helvetica, sans-serif`;
    for (let num=1; num<=12; num++){
      const ang = (num * Math.PI) / 6 - Math.PI/2;
      const tx = Math.cos(ang) * radius * 0.70;
      const ty = Math.sin(ang) * radius * 0.70;
      ctx.fillText(String(num), tx, ty);
    }

    // Hands (continuous)
    const hr = h % 12;
    const hourAng = ((hr) + (m + (s + ms/1000)/60)/60) * (Math.PI * 2 / 12) - Math.PI/2;
    const minAng  = (m + (s + ms/1000)/60) * (Math.PI * 2 / 60) - Math.PI/2;

    drawHand(hourAng, radius*0.52, Math.max(3, radius*0.024), CONFIG.colors.hands);
    drawHand(minAng,  radius*0.78, Math.max(2, radius*0.016), CONFIG.colors.hands);

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(3, radius*0.03), 0, Math.PI*2);
    ctx.fillStyle = CONFIG.colors.hands;
    ctx.fill();

    ctx.restore();

    // --- Digital time (bottom) ---
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = CONFIG.colors.fg;
    ctx.font = `700 ${digitalSize}px Inter, Arial, Helvetica, sans-serif`;
    const hh = String(h).padStart(2, "0");
    const mm = String(m).padStart(2, "0");
    ctx.fillText(`${hh}:${mm}`, W/2, H - bottomH * 0.45);
  }

  function applyAlpha(hex, alpha){
    const h = normalizeHex(hex).slice(1);
    const num = parseInt(h,16);
    const r = (num>>16)&255, g=(num>>8)&255, b=num&255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function drawHand(angle, length, width, color){
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.restore();
  }

  // Render loop
  function render(){
    fitCanvas();
    draw();
    requestAnimationFrame(render);
  }
  render();
})();