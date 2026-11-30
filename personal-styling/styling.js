/* Personal styling: hair and makeup app for /personal-styling/.
   Seed data comes from _data/personal_styling.json (embedded in the page as #ps-seed).
   Everything the visitor edits stays in this browser, under localStorage keys that start with "ps:". */
(function () {
  "use strict";

  var D = document, R = D.documentElement;
  var root = D.getElementById("ps");
  if (!root) return;
  var SEED = JSON.parse(D.getElementById("ps-seed").textContent);
  var DATA_VERSION = 1;

  /* ================= helpers ================= */
  function $(s, r) { return (r || D).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function ico(id) { return '<svg class="ico" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function pic(name) { return '<svg class="ps-pi" aria-hidden="true"><use href="#pi-' + esc(name) + '"/></svg>'; }
  function reduced() { return R.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function live(msg) { var l = $("#ps-live"); l.textContent = ""; setTimeout(function () { l.textContent = msg; }, 30); }
  function safeUrl(u) { return /^https:\/\//i.test(u) || /^data:image\/(jpeg|png|webp);base64,/i.test(u) ? u : ""; }

  /* ================= storage ================= */
  var mem = {};
  function load(k, d) {
    if (k in mem) return mem[k];
    try { var v = localStorage.getItem("ps:" + k); if (v != null) { mem[k] = JSON.parse(v); return mem[k]; } } catch (e) {}
    mem[k] = d; return d;
  }
  function save(k, v) {
    mem[k] = v;
    try { localStorage.setItem("ps:" + k, JSON.stringify(v)); return true; }
    catch (e) { live("Couldn’t save in this browser. Storage may be full."); return false; }
  }
  try {
    var ver = localStorage.getItem("ps:v");
    if (ver !== String(DATA_VERSION)) {
      // Data from an older shape (or none): start from the seed. Future versions migrate here.
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf("ps:") === 0) localStorage.removeItem(k); });
      localStorage.setItem("ps:v", String(DATA_VERSION));
    }
  } catch (e) {}

  /* ================= technique animations ================= */
  var STR = '<g class="s"><path d="M70 14c-10 18 10 28 0 46s10 28 0 46"/><path d="M100 14c-10 18 10 28 0 46s10 28 0 46"/><path d="M130 14c-10 18 10 28 0 46s10 28 0 46"/></g>';
  var CHEEK = '<path class="o" d="M30 112q70-80 140 0"/>';
  var EYE = '<path class="o" d="M40 92q60-44 120 0q-60 30-120 0z"/><circle class="o" cx="100" cy="88" r="10"/>';
  var DOTS3 = '<circle class="d" cx="60" cy="86" r="4"/><circle class="d" cx="100" cy="73" r="4"/><circle class="d" cx="140" cy="86" r="4"/>';
  var TECH = {
    /* hair */
    glide: { c: "Palms flat. Glide down each section.", s: STR + '<g class="a-glide"><rect class="ft" x="44" y="36" width="16" height="38" rx="8"/><rect class="ft" x="140" y="36" width="16" height="38" rx="8"/></g>' },
    massage: { c: "Fingertips, small circles, scalp only.", s: '<path class="o" d="M36 128q64-150 128 0"/><circle class="ft a-orbit" cx="72" cy="66" r="9"/><circle class="ft a-orbit" cx="100" cy="52" r="9"/><circle class="ft a-orbit" cx="128" cy="66" r="9"/>' },
    cap: { c: "Root to tip, cap on, then wait.", s: '<path class="o" d="M40 136q60-120 120 0"/><path class="ft" d="M46 104q54-98 108 0q-7 6-13 0q-7 6-14 0q-7 6-14 0q-7 6-13 0q-7 6-14 0q-7 6-13 0q-7 6-14 0q-7 6-13 0z"/><circle class="o" cx="170" cy="26" r="16"/><path class="k a-hand" d="M170 26v-10"/>' },
    comb: { c: "Start at the ends. Work up.", s: STR + '<g transform="translate(0 70)"><g class="a-comb"><path class="k" d="M62 0h76M68 0v12M82 0v12M96 0v12M110 0v12M124 0v12"/></g></g>' },
    rinse: { c: "Pour cool water over the lengths.", s: STR + '<g class="a-pour"><path class="fl" d="M30 8h30v24a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6z"/></g><path class="s a-stream" style="opacity:.6" d="M84 30v100M100 26v104M116 30v100"/>' },
    towel: { c: "Cup and squeeze up. Never rub.", s: '<g class="a-squash">' + STR + '</g><g class="a-lift"><rect class="ft" x="48" y="112" width="104" height="22" rx="6"/><path class="k" d="M60 118v10M140 118v10"/></g>' },
    spray: { c: "Mist lightly through damp hair.", s: '<g transform="translate(40 0)">' + STR + '</g><path class="fl" d="M14 60h22v56a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6zM20 60V46h14l8 4"/><circle class="f a-mist" cx="50" cy="44" r="3"/><circle class="f a-mist" cx="56" cy="54" r="3"/><circle class="f a-mist" cx="52" cy="64" r="3"/><circle class="f a-mist" cx="62" cy="48" r="2"/><circle class="f a-mist" cx="64" cy="60" r="2"/>' },
    brush: { c: "Wet hair only, after the leave-in.", s: STR + '<g class="a-brush"><ellipse class="fl" cx="100" cy="40" rx="30" ry="14"/><circle class="fb" cx="86" cy="36" r="2"/><circle class="fb" cx="100" cy="34" r="2"/><circle class="fb" cx="114" cy="36" r="2"/><circle class="fb" cx="92" cy="44" r="2"/><circle class="fb" cx="108" cy="44" r="2"/><rect class="fl" x="128" y="36" width="44" height="8" rx="4"/></g>' },
    drops: { c: "Tap the bottle. Damp ends first, then up.", s: '<g transform="translate(0 28)">' + STR + '</g><g class="a-tap"><path class="fl" d="M88 2h24v28a6 6 0 0 1-6 6h-12a6 6 0 0 1-6-6z"/><path class="o" d="M96 36v8h8v-8"/></g><circle class="f a-drop" cx="100" cy="52" r="4"/><circle class="f a-drop" cx="100" cy="52" r="4"/><circle class="f a-drop" cx="100" cy="52" r="4"/><path class="k a-glow" d="M66 134h8M96 134h8M126 134h8"/>' },
    diffuse: { c: "Cup, lift, hold. Hands off.", s: '<g class="a-dsq">' + STR + '</g><g class="a-dif"><path class="k" d="M50 132q50-36 100 0"/><path class="o" d="M100 116v28"/></g>' },
    airdry: { c: "Clip the roots up. Let it dry.", s: '<g class="a-sway">' + STR + '</g><path class="k" d="M62 12h76"/>' },
    sotc: { c: "Dry hands. Scrunch up until soft.", s: '<g class="a-squash">' + STR + '</g><g class="a-fade"><path class="k" d="M58 50l6-5 6 5M92 72l6-5 6 5M122 56l6-5 6 5"/></g><g class="a-lift"><path class="k" d="M52 128q48 26 96 0"/></g>' },
    sleep: { c: "Loose pineapple. Satin pillowcase.", s: '<path class="o" d="M40 136q60-120 120 0"/><circle class="ft a-pulse" cx="100" cy="40" r="16"/><path class="k a-moon" d="M164 14a14 14 0 1 0 10 24a12 12 0 0 1-10-24z"/>' },
    wait: { c: "Wait. Touch test before the next step.", s: '<path class="o" d="M80 20h40M80 124h40M84 20c0 30 32 40 32 52s-32 22-32 52M116 20c0 30-32 40-32 52s32 22 32 52"/><g style="transform-origin:100px 64px" class="a-sand"><path class="ft" d="M89 30h22c0 14-11 22-11 34c0-12-11-20-11-34z"/></g><path class="ft" d="M91 120h18c0-10-9-16-9-24c0 8-9 14-9 24z"/>' },
    /* makeup */
    pat: { c: "Press and pat. Don’t rub.", s: CHEEK + '<ellipse class="ft a-pat" cx="78" cy="64" rx="10" ry="13"/><ellipse class="ft a-pat" cx="122" cy="64" rx="10" ry="13"/>' },
    buff: { c: "Small circles. Press in, buff out.", s: CHEEK + '<ellipse class="d" cx="104" cy="74" rx="26" ry="8"/><g class="a-buff"><path class="fl" d="M78 62a13 11 0 0 1 26 0v4H78z"/><rect class="fl" x="85" y="24" width="12" height="38" rx="5"/></g>' },
    dab: { c: "Tap with a fingertip to blend.", s: CHEEK + DOTS3 + '<ellipse class="ft a-dab" cx="60" cy="68" rx="10" ry="12"/>' },
    bounce: { c: "Bounce a damp sponge. Don’t drag.", s: CHEEK + DOTS3 + '<path class="ft a-dab fast" d="M60 46c8 0 13 9 13 16s-6 12-13 12-13-5-13-12 5-16 13-16z"/>' },
    stipple: { c: "Tap, tap, tap. Thin layer.", s: CHEEK + '<circle class="f a-dot" cx="90" cy="78" r="2.5"/><circle class="f a-dot" cx="100" cy="74" r="2.5"/><circle class="f a-dot" cx="110" cy="78" r="2.5"/><circle class="f a-dot" cx="95" cy="84" r="2.5"/><circle class="f a-dot" cx="106" cy="84" r="2.5"/><g class="a-stip"><path class="fl" d="M95 50h10l-5 16z"/><rect class="fl" x="97" y="14" width="6" height="36" rx="3"/></g>' },
    sweep: { c: "Sweep up and out.", s: CHEEK + '<path class="k a-draw" pathLength="100" d="M52 96l74-36"/><g class="a-sweep"><path class="k" d="M52 96l-22 30"/><ellipse class="ft" cx="52" cy="94" rx="10" ry="7"/></g>' },
    press: { c: "Press the puff. Don’t sweep.", s: CHEEK + '<circle class="d" cx="88" cy="74" r="3"/><circle class="d" cx="112" cy="74" r="3"/><circle class="d" cx="100" cy="80" r="3"/><path class="ft a-puff" d="M84 70l16-32l16 32z"/>' },
    pack: { c: "Pat onto the lid. Blend the edge.", s: EYE + '<path class="ft a-fill" d="M46 88q54-42 108 0q-54-22-108 0z"/><g class="a-pack"><rect class="fl" x="62" y="38" width="24" height="14" rx="3"/><rect class="fl" x="70" y="6" width="8" height="32" rx="4"/></g>' },
    wing: { c: "Along the lash line, then flick out.", s: EYE + '<path class="k a-draw" pathLength="100" d="M44 90q56-40 112 0l24-16"/>' },
    line: { c: "Outline first, then fill.", s: '<path class="ft" style="opacity:.6" d="M40 76q30-26 60-10q30-16 60 10q-60 44-120 0z"/><path class="k a-draw" pathLength="100" d="M40 76q30-26 60-10q30-16 60 10q-60 44-120 0z"/>' },
    strokes: { c: "Fine hair strokes, only in the gaps.", s: '<path class="o" d="M36 96q60-56 128-16"/><path class="k a-str" pathLength="20" d="M54 90l7-12"/><path class="k a-str" pathLength="20" d="M70 82l7-12"/><path class="k a-str" pathLength="20" d="M86 76l7-12"/><path class="k a-str" pathLength="20" d="M102 72l8-11"/><path class="k a-str" pathLength="20" d="M120 70l9-9"/><path class="k a-str" pathLength="20" d="M138 72l9-7"/>' },
    mist: { c: "Arm’s length. A few mists.", s: '<ellipse class="o" cx="150" cy="72" rx="34" ry="44"/><path class="fl" d="M14 60h22v56a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6zM20 60V46h14l8 4"/><circle class="f a-mist" cx="50" cy="44" r="3"/><circle class="f a-mist" cx="56" cy="54" r="3"/><circle class="f a-mist" cx="52" cy="64" r="3"/><circle class="f a-mist" cx="62" cy="48" r="2"/><circle class="f a-mist" cx="64" cy="60" r="2"/>' },
    wipe: { c: "Alcohol on the nose pads, then powder.", s: '<rect class="o" x="26" y="46" width="60" height="44" rx="12"/><rect class="o" x="114" y="46" width="60" height="44" rx="12"/><path class="o" d="M86 60q14-12 28 0"/><path class="k" d="M90 84l-4 12M110 84l4 12"/><g class="a-wipe"><rect class="ft" x="86" y="96" width="28" height="20" rx="5"/></g><path class="k a-spark" d="M100 124v10M95 129h10"/>' }
  };
  var HAIR_TECH = ["glide", "massage", "cap", "comb", "rinse", "towel", "spray", "brush", "drops", "diffuse", "airdry", "sotc", "sleep", "wait"];
  var MAKEUP_TECH = ["pat", "buff", "dab", "bounce", "stipple", "sweep", "press", "pack", "wing", "line", "strokes", "mist", "wipe", "wait"];
  var TECH_NAME = { glide: "Glide (palms)", massage: "Massage", cap: "Cap and wait", comb: "Comb", rinse: "Pour and rinse", towel: "Towel squeeze", spray: "Mist", brush: "Brush", drops: "Drops", diffuse: "Diffuse", airdry: "Air-dry", sotc: "Scrunch out", sleep: "Sleep", wait: "Wait", pat: "Pat (fingers)", buff: "Buff (brush)", dab: "Dab (fingertip)", bounce: "Bounce (sponge)", stipple: "Stipple", sweep: "Sweep (brush)", press: "Press (puff)", pack: "Pack (lid)", wing: "Wing", line: "Line (lips)", strokes: "Hair strokes", mist: "Spray", wipe: "Wipe (glasses)" };
  function aide(t, label) {
    var a = TECH[t] || TECH.wait;
    return '<svg class="ps-aide" viewBox="0 0 200 144" role="img" aria-label="' + esc(label || a.c) + '">' + a.s + "</svg>";
  }

  /* ================= face map (traced outline) ================= */
  var ZONES = { none: "No zone", face: "Whole face", undereye: "Under eyes", lowerlash: "Lower lash line", lids: "Lids", liner: "Lash line", brows: "Brows", forehead: "Hairline corners", hollows: "Cheek hollows", cheeks: "Cheeks", highlight: "Cheekbones", tzone: "Forehead and nose", nosebridge: "Nose bridge", shadow: "Upper lip and chin", lips: "Lips" };
  var FACE_PATH = "M120 26C166 26 206 48 214 96C222 132 222 172 212 204C202 240 176 268 146 280C134 285 106 285 94 280C64 268 38 240 28 204C18 172 18 132 26 96C34 48 74 26 120 26Z";
  var LIPS_PATH = "M88 204C100 197 112 196 120 200C128 196 140 197 152 204C140 220 100 220 88 204Z";
  var ZONE_SVG = {
    face: '<path class="z" d="' + FACE_PATH + '"/>',
    undereye: '<ellipse class="z" cx="87" cy="133" rx="18" ry="6.5"/><ellipse class="z" cx="153" cy="133" rx="18" ry="6.5"/>',
    lowerlash: '<path class="zs" stroke-width="4" d="M72 124Q87 130 102 124M138 124Q153 130 168 124"/>',
    lids: '<ellipse class="z" cx="87" cy="109" rx="17" ry="6"/><ellipse class="z" cx="153" cy="109" rx="17" ry="6"/>',
    liner: '<path class="zs" stroke-width="3.5" d="M70 117Q86 110 104 116L112 110M170 117Q154 110 136 116L128 110"/>',
    brows: '<path class="zs" stroke-width="7" d="M66 98C78 90 96 90 106 96M134 96C144 90 162 90 174 98"/>',
    forehead: '<path class="zs" stroke-width="10" d="M40 86Q46 50 78 36M200 86Q194 50 162 36"/>',
    hollows: '<ellipse class="z" cx="52" cy="172" rx="24" ry="7" transform="rotate(24 52 172)"/><ellipse class="z" cx="188" cy="172" rx="24" ry="7" transform="rotate(-24 188 172)"/>',
    cheeks: '<ellipse class="z" cx="72" cy="164" rx="20" ry="13"/><ellipse class="z" cx="168" cy="164" rx="20" ry="13"/>',
    highlight: '<ellipse class="z" cx="68" cy="146" rx="18" ry="5" transform="rotate(-16 68 146)"/><ellipse class="z" cx="172" cy="146" rx="18" ry="5" transform="rotate(16 172 146)"/>',
    tzone: '<ellipse class="z" cx="120" cy="62" rx="40" ry="17"/><path class="z" d="M110 104h20l4 64h-28z"/>',
    nosebridge: '<ellipse class="z" cx="120" cy="124" rx="11" ry="8"/>',
    shadow: '<ellipse class="z" cx="120" cy="189" rx="28" ry="8"/><ellipse class="z" cx="120" cy="256" rx="40" ry="17"/>',
    lips: '<path class="z" d="' + LIPS_PATH + '"/>'
  };
  // Outline traced from three reference photos and averaged: a round, full face with soft cheeks and a rounded chin.
  var FACE_LINES =
    '<path class="ol" d="' + FACE_PATH + '"/>' +
    '<path class="ol" d="M215 112C226 108 232 124 229 140C227 154 221 162 214 160M25 112C14 108 8 124 11 140C13 154 19 162 26 160"/>' +
    '<path class="ft" d="M66 98C78 90 96 90 106 96M134 96C144 90 162 90 174 98"/>' +
    '<path class="ft" d="M70 118C80 110 96 110 104 118C96 123 80 123 70 118ZM136 118C144 110 160 110 170 118C160 123 144 123 136 118Z"/>' +
    '<path class="ft" d="M112 122C111 140 108 152 104 162M128 122C129 140 132 152 136 162M100 166C104 174 112 176 120 175C128 176 136 174 140 166"/>' +
    '<path class="ft" d="' + LIPS_PATH + 'M90 205C105 209 135 209 150 205"/>';
  function face(now, on, small) {
    var z = "";
    Object.keys(ZONE_SVG).forEach(function (k) {
      var cls = k === now ? " now" : (on && on.indexOf(k) >= 0 ? " on" : "");
      z += ZONE_SVG[k].replace(/class="(zs?)"/g, 'class="$1' + cls + '"');
    });
    var label = now && now !== "none" ? "Face map: " + ZONES[now] : "Face map";
    return '<svg class="ps-face' + (small ? " ps-face-sm" : "") + '" viewBox="0 0 240 300" role="img" aria-label="' + esc(label) + '">' + z + FACE_LINES + "</svg>";
  }

  /* ================= modal ================= */
  var dlg = $("#ps-dlg"), opener = null;
  function modal(html) {
    if (!dlg.open) opener = D.activeElement;
    dlg.innerHTML = '<button class="ps-round ps-x" type="button" aria-label="Close" data-close>' + ico("close") + "</button>" + html;
    dlg.classList.remove("out");
    if (!dlg.open) dlg.showModal();
    var first = $("input:not([type=hidden]):not(.ps-vh), textarea, select", dlg);
    if (first) first.focus();
    return dlg;
  }
  function closeModal() {
    if (!dlg.open) return;
    dlg.classList.add("out");
    setTimeout(function () {
      dlg.close(); dlg.classList.remove("out"); dlg.innerHTML = "";
      if (opener && D.body.contains(opener)) opener.focus();
    }, reduced() ? 0 : 160);
  }
  dlg.addEventListener("click", function (e) {
    if (e.target.closest("[data-close]")) { closeModal(); return; }
    if (e.target !== dlg) return;
    var r = dlg.getBoundingClientRect(); // only a click on the backdrop, outside the box, closes it
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeModal();
  });
  dlg.addEventListener("cancel", function (e) { e.preventDefault(); closeModal(); });
  function confirmBox(title, text, yes, fn) {
    modal('<h2 id="ps-dlg-title">' + esc(title) + '</h2><p class="ps-note">' + esc(text) + '</p><div class="ps-mact"><button class="ps-btn danger" type="button" id="cf-yes">' + esc(yes) + '</button><button class="ps-btn ghost" type="button" data-close>Cancel</button></div>');
    $("#cf-yes").onclick = function () { fn(); closeModal(); };
    $("#cf-yes").focus();
  }

  /* ================= combobox ================= */
  // inp: text input inside .ps-fld. source(): [[value, tag]]. onPick(value) optional.
  var comboN = 0;
  function combo(inp, source, onPick) {
    var id = "cb" + (++comboN), ul = D.createElement("ul"), items = [], act = -1;
    ul.className = "ps-sug"; ul.id = id; ul.setAttribute("role", "listbox"); ul.hidden = true;
    inp.parentNode.appendChild(ul);
    inp.setAttribute("role", "combobox"); inp.setAttribute("aria-autocomplete", "list");
    inp.setAttribute("aria-expanded", "false"); inp.setAttribute("aria-controls", id); inp.setAttribute("autocomplete", "off");
    function close() { ul.hidden = true; act = -1; inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); }
    function mark() {
      $$("li", ul).forEach(function (li, i) { li.setAttribute("aria-selected", i === act ? "true" : "false"); });
      if (act >= 0) { inp.setAttribute("aria-activedescendant", id + "-" + act); var li = D.getElementById(id + "-" + act); if (li) li.scrollIntoView({ block: "nearest" }); }
      else inp.removeAttribute("aria-activedescendant");
    }
    function open() {
      var q = inp.value.trim().toLowerCase(), seen = {};
      items = source().filter(function (x) { var k = x[0].toLowerCase(); if (!x[0] || seen[k]) return false; seen[k] = 1; return !q || k.indexOf(q) >= 0; }).slice(0, 8);
      var exact = items.some(function (x) { return x[0].toLowerCase() === q; });
      if (q && !exact) items.push([inp.value.trim(), "new, saved to your list", true]);
      ul.innerHTML = items.map(function (x, i) { return '<li role="option" id="' + id + "-" + i + '" data-i="' + i + '">' + (x[2] ? "Use “" + esc(x[0]) + "”" : esc(x[0])) + "<span>" + esc(x[1] || "") + "</span></li>"; }).join("");
      act = -1; ul.hidden = !items.length; inp.setAttribute("aria-expanded", items.length ? "true" : "false"); mark();
    }
    function pick(i) { var x = items[i]; if (!x) return; inp.value = x[0]; close(); if (onPick) onPick(x[0]); inp.dispatchEvent(new Event("change")); }
    inp.addEventListener("focus", open);
    inp.addEventListener("input", open);
    inp.addEventListener("blur", function () { setTimeout(close, 150); });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (ul.hidden) open(); act = Math.min(items.length - 1, act + 1); mark(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); act = Math.max(-1, act - 1); mark(); }
      else if (e.key === "Enter" && !ul.hidden && act >= 0) { e.preventDefault(); pick(act); }
      else if (e.key === "Escape" && !ul.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
    });
    ul.addEventListener("mousedown", function (e) { var li = e.target.closest("li"); if (li) { e.preventDefault(); pick(+li.dataset.i); } });
  }

  /* ================= theme, motion, menu, install, backup ================= */
  var sysLight = matchMedia("(prefers-color-scheme: light)"), sysReduce = matchMedia("(prefers-reduced-motion: reduce)");
  function curTheme() { return R.dataset.theme || (sysLight.matches ? "light" : "dark"); }
  var swTheme = $("#set-theme"), swMotion = $("#set-motion");
  function paintSettings() {
    var dark = curTheme() === "dark";
    swTheme.setAttribute("aria-checked", dark ? "true" : "false");
    swMotion.setAttribute("aria-checked", reduced() ? "true" : "false");
    swMotion.disabled = sysReduce.matches; // the system setting wins; the switch can only add to it
    swMotion.title = sysReduce.matches ? "Your system asks for reduced motion." : "";
  }
  swTheme.onclick = function () {
    var next = curTheme() === "dark" ? "light" : "dark";
    R.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    $$('meta[name="theme-color"]').forEach(function (m) { m.content = next === "light" ? "#f6f3ec" : "#0a0e13"; });
    paintSettings();
  };
  swMotion.onclick = function () {
    var on = R.dataset.motion !== "reduce";
    if (on) R.dataset.motion = "reduce"; else delete R.dataset.motion;
    try { localStorage.setItem("motion", on ? "reduce" : "full"); } catch (e) {}
    paintSettings();
  };
  sysLight.addEventListener("change", paintSettings);
  sysReduce.addEventListener("change", paintSettings);

  var fab = $("#ps-fab"), menu = $("#ps-menu");
  fab.hidden = false;
  function setMenu(open) {
    menu.hidden = !open; fab.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) { paintSettings(); var f = $("button", menu); if (f) f.focus(); }
  }
  fab.onclick = function () { setMenu(menu.hidden); };
  D.addEventListener("click", function (e) { if (!menu.hidden && !e.target.closest("#ps-menu,#ps-fab")) setMenu(false); });
  D.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden && !dlg.open) { setMenu(false); fab.focus(); } });

  var installEvt = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvt = e; $("#set-install").hidden = false; $("#set-install-note").hidden = true; });
  $("#set-install").onclick = function () { if (installEvt) { installEvt.prompt(); installEvt = null; $("#set-install").hidden = true; } };
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("/personal-styling/sw.js", { scope: "/personal-styling/" }).catch(function () {});

  $("#set-export").onclick = function () {
    var out = { app: "personal-styling", version: DATA_VERSION, exported: new Date().toISOString(), data: {} };
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("ps:") === 0) out.data[k] = localStorage.getItem(k); }); } catch (e) {}
    Object.keys(mem).forEach(function (k) { if (!out.data["ps:" + k]) out.data["ps:" + k] = JSON.stringify(mem[k]); });
    var a = D.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
    a.download = "personal-styling-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    D.body.appendChild(a); a.click(); a.remove();
    $("#set-msg").textContent = "Backup saved to your downloads.";
  };
  $("#set-import").onchange = function () {
    var f = this.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var o = JSON.parse(rd.result);
        if (!o || o.app !== "personal-styling" || typeof o.data !== "object") throw new Error("bad");
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf("ps:") === 0) localStorage.removeItem(k); });
        Object.keys(o.data).forEach(function (k) { if (k.indexOf("ps:") === 0) localStorage.setItem(k, String(o.data[k])); });
        localStorage.setItem("ps:v", String(o.version || DATA_VERSION));
        location.reload();
      } catch (e) { $("#set-msg").textContent = "That file isn’t a personal styling backup."; }
    };
    rd.readAsText(f); this.value = "";
  };

  /* ================= tabs ================= */
  var TOC = { hair: [["kit", "What I use"], ["week", "My week"], ["wash", "Wash night"], ["dry", "Drying and after"], ["fix", "Troubleshooting"]], makeup: [["inventory", "Inventory"], ["routines", "Routines"]] };
  var SUB = { hair: "Thick, coarse, wavy, highlighted. Frizz lives at the ends.", makeup: "Inventory, routines, timers." };
  var tabs = $$('.ps-seg [role="tab"]');
  $(".ps-seg").hidden = false;
  function setView(v, focus) {
    if (v !== "makeup") v = "hair";
    root.dataset.view = v;
    tabs.forEach(function (t) {
      var on = t.getAttribute("aria-controls") === v;
      t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1;
      D.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      if (on && focus) t.focus();
    });
    $("#ps-sub").textContent = SUB[v];
    $("#ps-toc").innerHTML = TOC[v].map(function (t, i) { return '<li><button type="button" data-go="' + t[0] + '"><span>0' + (i + 1) + "</span>" + t[1] + "</button></li>"; }).join("");
    try { history.replaceState(null, "", "#" + v); } catch (e) {}
  }
  tabs.forEach(function (t, i) {
    t.onclick = function () { setView(t.getAttribute("aria-controls")); };
    t.onkeydown = function (e) {
      var n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (n) { e.preventDefault(); var nt = tabs[(i + n + tabs.length) % tabs.length]; setView(nt.getAttribute("aria-controls"), true); }
    };
  });
  $("#ps-toc").onclick = function (e) {
    var b = e.target.closest("[data-go]"); if (!b) return;
    setMenu(false);
    var el = D.getElementById(b.dataset.go);
    if (el) { el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" }); var h = $("h2", el); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  };
  window.addEventListener("hashchange", function () { var h = location.hash.slice(1); if (h === "hair" || h === "makeup") setView(h); });

  /* =============================================================
     HAIR
     ============================================================= */
  $$("#hair [data-js]").forEach(function (el) { el.hidden = false; });
  var H = SEED.hair;
  var kit = load("kit", clone(H.kit));
  var week = load("week", clone(H.week));
  var steps = load("steps", clone(H.steps));
  var dryM = load("dry", clone(H.dry));
  var afterM = load("after", clone(H.after));
  var fixes = load("fixes", clone(H.fixes));
  var wash = load("wash", { kind: "repair", done: {} });
  var dryIdx = load("dryi", 0), fixIdx = 0;
  var KINDS = H.kinds, WASH_KINDS = ["repair", "regular", "nizoral"];
  function kitItem(id) { for (var i = 0; i < kit.length; i++) if (kit[i].id === id) return kit[i]; return null; }

  /* --- 01 kit --- */
  function renderKit() {
    $("#kit-list").innerHTML = kit.map(function (k, i) {
      return '<div class="ps-row">' + pic(k.icon) + '<p class="eyebrow ps-tag">' + esc(k.tag) + '</p><p class="ps-nm">' + esc(k.name) + '</p><p class="ps-us">' + esc(k.use) + '</p><button class="ps-round" type="button" data-edit="' + i + '" aria-label="Edit ' + esc(k.name) + '">' + ico("pencil") + "</button></div>";
    }).join("") || '<p class="ps-empty">No products yet. Add one.</p>';
  }
  var ICONS = ["tube", "jar", "spray", "pump", "drop", "towel", "duo", "can", "scalp", "comb", "brush"];
  function kitModal(i) {
    var k = i < 0 ? { id: uid("k"), icon: "tube", tag: "", name: "", use: "" } : kit[i];
    modal('<h2 id="ps-dlg-title">' + (i < 0 ? "Add a product" : "Edit product") + '</h2><p class="ps-note">Wash-night steps that use this product update when you save.</p><form>' +
      '<div class="ps-fld"><label class="eyebrow" for="k-tag">Role</label><input class="ps-inp" id="k-tag" type="text" value="' + esc(k.tag) + '" placeholder="Leave-in, gel, mask"></div>' +
      '<div class="ps-fld"><label class="eyebrow" for="k-name">Product</label><input class="ps-inp" id="k-name" type="text" required value="' + esc(k.name) + '"></div>' +
      '<div class="ps-fld"><label class="eyebrow" for="k-use">How I use it</label><textarea class="ps-inp" id="k-use" rows="2">' + esc(k.use) + "</textarea></div>" +
      '<div class="ps-fld"><fieldset><legend class="eyebrow">Icon</legend><div class="ps-icons">' + ICONS.map(function (n) { return '<label><input type="radio" name="k-icon" value="' + n + '"' + (n === k.icon ? " checked" : "") + '><span class="ps-vh">' + n + "</span>" + pic(n) + "</label>"; }).join("") + "</div></fieldset></div>" +
      '<div class="ps-mact"><button class="ps-btn">Save</button>' + (i < 0 ? "" : '<button class="ps-btn danger" type="button" id="k-del">Remove</button>') + "</div></form>");
    $("form", dlg).onsubmit = function (e) {
      e.preventDefault();
      k.tag = $("#k-tag").value.trim(); k.name = $("#k-name").value.trim(); k.use = $("#k-use").value.trim();
      k.icon = ($("input[name=k-icon]:checked", dlg) || {}).value || "tube";
      if (!k.name) return;
      if (i < 0) kit.push(k);
      save("kit", kit); renderKit(); renderWash(); closeModal();
    };
    var del = $("#k-del");
    if (del) del.onclick = function () { confirmBox("Remove " + k.name + "?", "Steps that use it will read “No product set.”", "Remove", function () { kit.splice(i, 1); save("kit", kit); renderKit(); renderWash(); }); };
  }
  $("#kit-list").onclick = function (e) { var b = e.target.closest("[data-edit]"); if (b) kitModal(+b.dataset.edit); };
  $("#kit-add").onclick = function () { kitModal(-1); };
  $("#kit-reset").onclick = function () { confirmBox("Reset the product list?", "Your edits to this list are replaced with the defaults.", "Reset", function () { kit = clone(H.kit); save("kit", kit); renderKit(); renderWash(); }); };

  /* --- 02 week --- */
  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], DAYL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  function todayIdx() { return (new Date().getDay() + 6) % 7; }
  function renderWeek() {
    var today = todayIdx();
    $("#cal").innerHTML = week.map(function (t, i) {
      var kd = KINDS[t] || KINDS.off, w = WASH_KINDS.indexOf(t) >= 0;
      var ev = w
        ? '<button type="button" class="ps-ev ' + t + '" data-open="' + t + '" style="animation-delay:' + i * 60 + 'ms"><b>' + esc(kd.label) + "</b><span>" + esc(kd.note) + "</span><em>Open checklist</em></button>"
        : '<div class="ps-ev ' + t + '" style="animation-delay:' + i * 60 + 'ms"><b>' + esc(kd.label) + "</b><span>" + esc(kd.note) + "</span></div>";
      return '<div class="ps-day' + (i === today ? " today" : "") + '"><p class="ps-dn">' + DAYS[i] + (i === today ? "<span>today</span>" : "") + "</p>" + ev +
        '<label><span class="ps-vh">Change ' + DAYL[i] + '</span><select class="ps-sel" data-day="' + i + '">' + Object.keys(KINDS).map(function (k) { return '<option value="' + k + '"' + (k === t ? " selected" : "") + ">" + esc(KINDS[k].label) + "</option>"; }).join("") + "</select></label></div>";
    }).join("");
    var n = {}; week.forEach(function (t) { n[t] = (n[t] || 0) + 1; });
    var washes = (n.repair || 0) + (n.regular || 0) + (n.nizoral || 0);
    $("#cal-sum").textContent = Object.keys(KINDS).filter(function (k) { return n[k]; }).map(function (k) { return n[k] + "× " + KINDS[k].label.toLowerCase(); }).join(" · ") +
      ". " + (washes > 3 ? "More than 3 shampoos a week dries lightened ends. " : washes < 2 ? "Fewer than 2 washes: watch for buildup and flakes. " : "") + H.weekNote;
  }
  $("#cal").onchange = function (e) { var s = e.target.closest("[data-day]"); if (s) { week[+s.dataset.day] = s.value; save("week", week); renderWeek(); } };
  $("#cal").onclick = function (e) {
    var b = e.target.closest("[data-open]"); if (!b) return;
    setKind(b.dataset.open);
    $("#wash").scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  };
  var lastDay = todayIdx();
  setInterval(function () { if (todayIdx() !== lastDay) { lastDay = todayIdx(); renderWeek(); } }, 60000);

  /* --- 03 wash night checklist --- */
  var hairTimer = null; // { id, end, left, running }
  function kindSteps() { return steps.filter(function (s) { return (s.kinds || []).indexOf(wash.kind) >= 0; }); }
  function stepProduct(s) {
    if (s.product) { var k = kitItem(s.product); return k ? k.name : "No product set"; }
    return s.tool || "";
  }
  function setKind(k) { wash = { kind: k, done: {} }; save("wash", wash); stopHairTimer(); renderWash(); }
  function renderKindPills() {
    var p = $("#wash-kind"); p.hidden = false;
    p.innerHTML = WASH_KINDS.map(function (k) { return '<button type="button" role="tab" aria-selected="' + (k === wash.kind) + '" tabindex="' + (k === wash.kind ? 0 : -1) + '" data-kind="' + k + '">' + esc(KINDS[k].short) + "</button>"; }).join("");
  }
  $("#wash-kind").onclick = function (e) { var b = e.target.closest("[data-kind]"); if (b && b.dataset.kind !== wash.kind) setKind(b.dataset.kind); };
  $("#wash-kind").onkeydown = function (e) {
    var n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!n) return;
    e.preventDefault(); var i = WASH_KINDS.indexOf(wash.kind); setKind(WASH_KINDS[(i + n + 3) % 3]); var b = $('#wash-kind [aria-selected="true"]'); if (b) b.focus();
  };
  function timerLabel(s) {
    if (hairTimer && hairTimer.id === s.id) { var left = hairTimer.running ? (hairTimer.end - Date.now()) / 1000 : hairTimer.left; return left <= 0 ? "Done" : fmt(left) + (hairTimer.running ? " · pause" : " · resume"); }
    return "Start " + fmt(s.secs);
  }
  function renderWash() {
    renderKindPills();
    var list = kindSteps();
    $("#checks").innerHTML = list.map(function (s, i) {
      var on = !!wash.done[s.id];
      return '<li data-id="' + esc(s.id) + '" class="' + (on ? "done" : "") + '"><label><input type="checkbox" data-step="' + esc(s.id) + '"' + (on ? " checked" : "") + '><span class="ps-box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>' +
        '<span class="ps-tx"><b>' + esc(s.title) + "</b><em>" + esc(stepProduct(s)) + "</em><small>" + esc(s.text) + (s.tips ? '<span class="ps-tip">' + esc(s.tips) + "</span>" : "") + "</small></span></label>" +
        '<button class="ps-round" type="button" data-sedit="' + esc(s.id) + '" aria-label="Edit step: ' + esc(s.title) + '">' + ico("pencil") + "</button>" +
        (s.secs ? '<div class="ps-chiprow"><button type="button" class="ps-tchip" data-timer="' + esc(s.id) + '" aria-label="Timer for ' + esc(s.title) + '">' + ico("timer") + "<span>" + timerLabel(s) + "</span></button></div>" : "") + "</li>";
    }).join("") || '<li class="ps-empty">No steps for this wash. Add one.</li>';
    updateWash(true);
  }
  function updateWash(first) {
    var list = kindSteps(), done = list.filter(function (s) { return wash.done[s.id]; }).length, cur = null;
    for (var i = 0; i < list.length; i++) if (!wash.done[list[i].id]) { cur = list[i]; break; }
    $$("#checks > li[data-id]").forEach(function (li) { var d = !!wash.done[li.dataset.id]; li.classList.toggle("done", d); li.classList.toggle("cur", !!cur && li.dataset.id === cur.id); });
    $("#wash-bar").style.width = (list.length ? (done / list.length) * 100 : 0) + "%";
    $("#wash-count").textContent = done + " of " + list.length + " done · " + KINDS[wash.kind].label;
    var box = $("#wash-aide"), key = cur ? cur.id : "_done";
    if (box.dataset.k === key && !first) return;
    box.dataset.k = key;
    box.innerHTML = '<div class="ps-swap">' + (cur
      ? '<p class="eyebrow">Now · how to</p>' + aide(cur.tech) + "<h3>" + esc(cur.title) + '</h3><p class="ps-cap">' + esc((TECH[cur.tech] || TECH.wait).c) + "</p>"
      : '<p class="eyebrow">Done</p>' + aide("airdry") + '<h3>All steps checked.</h3><p class="ps-cap">Hands off until dry.</p>') + "</div>";
  }
  $("#checks").onchange = function (e) {
    var c = e.target.closest("[data-step]"); if (!c) return;
    if (c.checked) wash.done[c.dataset.step] = true; else delete wash.done[c.dataset.step];
    save("wash", wash); updateWash();
  };
  $("#checks").onclick = function (e) {
    var t = e.target.closest("[data-timer]");
    if (t) { toggleHairTimer(t.dataset.timer); return; }
    var b = e.target.closest("[data-sedit]"); if (b) stepModal(b.dataset.sedit);
  };
  $("#wash-reset").onclick = function () { wash.done = {}; save("wash", wash); stopHairTimer(); renderWash(); };
  $("#wash-add").onclick = function () { stepModal(null); };

  var hairTick = null;
  function stopHairTimer() { hairTimer = null; clearInterval(hairTick); hairTick = null; }
  function toggleHairTimer(id) {
    var s = steps.filter(function (x) { return x.id === id; })[0]; if (!s) return;
    if (!hairTimer || hairTimer.id !== id) hairTimer = { id: id, left: s.secs, running: false };
    if (hairTimer.running) { hairTimer.left = (hairTimer.end - Date.now()) / 1000; hairTimer.running = false; }
    else if (hairTimer.left > 0) { hairTimer.end = Date.now() + hairTimer.left * 1000; hairTimer.running = true; }
    else hairTimer = null;
    clearInterval(hairTick);
    if (hairTimer && hairTimer.running) hairTick = setInterval(paintHairTimer, 250);
    paintHairTimer();
  }
  function paintHairTimer() {
    $$("[data-timer]").forEach(function (b) {
      var s = steps.filter(function (x) { return x.id === b.dataset.timer; })[0]; if (!s) return;
      b.classList.toggle("run", !!hairTimer && hairTimer.id === s.id && hairTimer.running);
      $("span", b).textContent = timerLabel(s);
    });
    if (hairTimer && hairTimer.running && hairTimer.end - Date.now() <= 0) {
      hairTimer.running = false; hairTimer.left = 0; clearInterval(hairTick);
      var s = steps.filter(function (x) { return x.id === hairTimer.id; })[0];
      live((s ? s.title : "Timer") + ": time’s up.");
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      paintHairTimer();
    }
  }

  function techOptions(list, cur) { return list.map(function (t) { return '<option value="' + t + '"' + (t === cur ? " selected" : "") + ">" + esc(TECH_NAME[t] || t) + "</option>"; }).join(""); }
  function stepModal(id) {
    var idx = -1;
    steps.forEach(function (s, i) { if (s.id === id) idx = i; });
    var s = idx < 0 ? { id: uid("h"), title: "", product: "", tool: "", text: "", tips: "", tech: "glide", secs: 0, kinds: [wash.kind] } : steps[idx];
    modal('<h2 id="ps-dlg-title">' + (idx < 0 ? "Add a step" : "Edit step") + "</h2><form>" +
      '<div class="ps-fld"><label class="eyebrow" for="s-title">Step</label><input class="ps-inp" id="s-title" type="text" required value="' + esc(s.title) + '"></div>' +
      '<div class="ps-grid2"><div class="ps-fld"><label class="eyebrow" for="s-prod">Product</label><select class="ps-sel" id="s-prod"><option value="">None</option>' + kit.map(function (k) { return '<option value="' + esc(k.id) + '"' + (k.id === s.product ? " selected" : "") + ">" + esc(k.name) + "</option>"; }).join("") + "</select></div>" +
      '<div class="ps-fld"><label class="eyebrow" for="s-tool">Or a tool or note</label><input class="ps-inp" id="s-tool" type="text" value="' + esc(s.tool) + '" placeholder="Diffuser"></div></div>' +
      '<div class="ps-fld"><label class="eyebrow" for="s-text">How</label><textarea class="ps-inp" id="s-text" rows="2">' + esc(s.text) + "</textarea></div>" +
      '<div class="ps-fld"><label class="eyebrow" for="s-tips">Tips</label><textarea class="ps-inp" id="s-tips" rows="2">' + esc(s.tips) + "</textarea></div>" +
      '<div class="ps-grid2"><div class="ps-fld"><label class="eyebrow" for="s-tech">Animation</label><select class="ps-sel" id="s-tech">' + techOptions(HAIR_TECH, s.tech) + "</select></div>" +
      '<div class="ps-fld"><label class="eyebrow" for="s-min">Timer (minutes, 0 for none)</label><input class="ps-inp" id="s-min" type="number" min="0" max="60" step="0.5" value="' + (s.secs / 60) + '"></div></div>' +
      '<div class="ps-fld"><fieldset><legend class="eyebrow">Used on</legend><div class="ps-checkrow">' + WASH_KINDS.map(function (k) { return '<label><input type="checkbox" name="s-kind" value="' + k + '"' + ((s.kinds || []).indexOf(k) >= 0 ? " checked" : "") + ">" + esc(KINDS[k].label) + "</label>"; }).join("") + "</div></fieldset></div>" +
      '<div class="ps-mact"><button class="ps-btn">Save</button>' + (idx < 0 ? "" : '<button class="ps-round" type="button" id="s-up" aria-label="Move up"' + (idx === 0 ? " disabled" : "") + ">" + ico("chev-up") + '</button><button class="ps-round" type="button" id="s-dn" aria-label="Move down"' + (idx === steps.length - 1 ? " disabled" : "") + ">" + ico("chev-down") + '</button><button class="ps-btn danger" type="button" id="s-del">Remove</button>') + "</div></form>");
    function collect() {
      s.title = $("#s-title").value.trim(); s.product = $("#s-prod").value; s.tool = $("#s-tool").value.trim();
      s.text = $("#s-text").value.trim(); s.tips = $("#s-tips").value.trim(); s.tech = $("#s-tech").value;
      s.secs = Math.max(0, Math.min(3600, Math.round((parseFloat($("#s-min").value) || 0) * 60)));
      s.kinds = $$("input[name=s-kind]:checked", dlg).map(function (x) { return x.value; });
    }
    $("form", dlg).onsubmit = function (e) { e.preventDefault(); collect(); if (!s.title) return; if (idx < 0) steps.push(s); save("steps", steps); renderWash(); closeModal(); };
    function move(d) { collect(); var j = idx + d; steps.splice(idx, 1); steps.splice(j, 0, s); save("steps", steps); renderWash(); closeModal(); }
    if (idx >= 0) {
      $("#s-up").onclick = function () { move(-1); };
      $("#s-dn").onclick = function () { move(1); };
      $("#s-del").onclick = function () { confirmBox("Remove “" + s.title + "”?", "It comes off every wash type.", "Remove", function () { steps.splice(idx, 1); save("steps", steps); renderWash(); }); };
    }
  }

  /* --- 04 drying and after --- */
  function editBtn(attr, label) { return '<button class="ps-round" type="button" ' + attr + ' aria-label="' + esc(label) + '">' + ico("pencil") + "</button>"; }
  function renderDry() {
    if (dryIdx >= dryM.length) dryIdx = 0;
    var d = dryM[dryIdx];
    $("#dry-box").innerHTML = '<div class="ps-pills" role="tablist" aria-label="Drying method">' + dryM.map(function (m, i) { return '<button type="button" role="tab" aria-selected="' + (i === dryIdx) + '" data-dry="' + i + '">' + esc(m.title) + "</button>"; }).join("") + "</div>" +
      (d ? '<div class="ps-dry ps-swap"><div><div class="ps-edit-row"><div><p class="eyebrow">' + esc(d.label) + "</p><h3>" + esc(d.title) + "</h3></div>" + editBtn('data-dedit="' + dryIdx + '"', "Edit " + d.title) + '</div><p class="ps-d">' + esc(d.text) + "</p></div>" + aide(d.tech) + "</div>" : "");
    $("#after-box").innerHTML = afterM.map(function (a, i) { return '<div><div class="ps-edit-row"><div><p class="eyebrow">' + esc(a.label) + "</p><h3>" + esc(a.title) + "</h3></div>" + editBtn('data-aedit="' + i + '"', "Edit " + a.title) + '</div><p class="ps-d">' + esc(a.text) + "</p></div>"; }).join("");
  }
  $("#dry-box").onclick = function (e) {
    var b = e.target.closest("[data-dry]"); if (b) { dryIdx = +b.dataset.dry; save("dryi", dryIdx); renderDry(); var nb = $('#dry-box [data-dry="' + dryIdx + '"]'); if (nb) nb.focus(); return; }
    var ed = e.target.closest("[data-dedit]"); if (ed) textModal(dryM, +ed.dataset.dedit, "dry", true);
  };
  $("#after-box").onclick = function (e) { var ed = e.target.closest("[data-aedit]"); if (ed) textModal(afterM, +ed.dataset.aedit, "after", false); };
  function textModal(arr, i, key, withTech) {
    var it = arr[i];
    modal('<h2 id="ps-dlg-title">Edit ' + esc(it.title) + "</h2><form>" +
      '<div class="ps-grid2"><div class="ps-fld"><label class="eyebrow" for="t-label">Label</label><input class="ps-inp" id="t-label" type="text" value="' + esc(it.label) + '"></div>' +
      '<div class="ps-fld"><label class="eyebrow" for="t-title">Title</label><input class="ps-inp" id="t-title" type="text" required value="' + esc(it.title) + '"></div></div>' +
      '<div class="ps-fld"><label class="eyebrow" for="t-text">Text</label><textarea class="ps-inp" id="t-text" rows="4">' + esc(it.text) + "</textarea></div>" +
      (withTech ? '<div class="ps-fld"><label class="eyebrow" for="t-tech">Animation</label><select class="ps-sel" id="t-tech">' + techOptions(HAIR_TECH, it.tech) + "</select></div>" : "") +
      '<div class="ps-mact"><button class="ps-btn">Save</button><button class="ps-btn ghost" type="button" id="t-reset">Restore default</button></div></form>');
    $("form", dlg).onsubmit = function (e) {
      e.preventDefault(); it.label = $("#t-label").value.trim(); it.title = $("#t-title").value.trim() || it.title; it.text = $("#t-text").value.trim();
      if (withTech) it.tech = $("#t-tech").value;
      save(key, arr); renderDry(); closeModal();
    };
    $("#t-reset").onclick = function () {
      var def = (key === "dry" ? H.dry : H.after).filter(function (x) { return x.id === it.id; })[0];
      if (def) { arr[i] = clone(def); save(key, arr); if (key === "dry") dryM = arr; else afterM = arr; renderDry(); }
      closeModal();
    };
  }

  /* --- 05 troubleshooting --- */
  function renderFix() {
    if (fixIdx >= fixes.length) fixIdx = 0;
    var f = fixes[fixIdx];
    $("#fix-box").innerHTML = '<label class="eyebrow" for="fix-sel">What went wrong</label><div class="ps-selwrap"><select class="ps-sel" id="fix-sel">' +
      fixes.map(function (x, i) { return '<option value="' + i + '"' + (i === fixIdx ? " selected" : "") + ">" + esc(x.q) + "</option>"; }).join("") + "</select></div>" +
      (f ? '<div class="ps-card ps-detail" id="fix-out"><div class="ps-swap"><div class="ps-edit-row"><div><p class="eyebrow">Fix</p><h3>' + esc(f.q) + "</h3></div>" + editBtn('data-fedit="' + fixIdx + '"', "Edit fix: " + f.q) + '</div><p class="ps-d">' + esc(f.a) + "</p></div></div>" : '<p class="ps-empty">No fixes yet. Add one.</p>');
  }
  $("#fix-box").onchange = function (e) { if (e.target.id === "fix-sel") { fixIdx = +e.target.value; renderFix(); $("#fix-sel").focus(); } };
  $("#fix-box").onclick = function (e) { var b = e.target.closest("[data-fedit]"); if (b) fixModal(+b.dataset.fedit); };
  $("#fix-add").onclick = function () { fixModal(-1); };
  function fixModal(i) {
    var f = i < 0 ? { id: uid("f"), q: "", a: "" } : fixes[i];
    modal('<h2 id="ps-dlg-title">' + (i < 0 ? "Add a fix" : "Edit fix") + "</h2><form>" +
      '<div class="ps-fld"><label class="eyebrow" for="f-q">Problem</label><input class="ps-inp" id="f-q" type="text" required value="' + esc(f.q) + '"></div>' +
      '<div class="ps-fld"><label class="eyebrow" for="f-a">Fix</label><textarea class="ps-inp" id="f-a" rows="3">' + esc(f.a) + "</textarea></div>" +
      '<div class="ps-mact"><button class="ps-btn">Save</button>' + (i < 0 ? "" : '<button class="ps-btn danger" type="button" id="f-del">Remove</button>') + "</div></form>");
    $("form", dlg).onsubmit = function (e) { e.preventDefault(); f.q = $("#f-q").value.trim(); f.a = $("#f-a").value.trim(); if (!f.q) return; if (i < 0) { fixes.push(f); fixIdx = fixes.length - 1; } save("fixes", fixes); renderFix(); closeModal(); };
    var del = $("#f-del"); if (del) del.onclick = function () { confirmBox("Remove this fix?", f.q, "Remove", function () { fixes.splice(i, 1); fixIdx = 0; save("fixes", fixes); renderFix(); }); };
  }

  renderKit(); renderWeek(); renderWash(); renderDry(); renderFix();

  /* =============================================================
     MAKEUP
     ============================================================= */
  var M = SEED.makeup;
  var inv = load("inv", clone(M.inventory));
  var routines = load("rts", clone(M.routines));
  var extraBrands = load("xb", []);
  var extraTypes = load("xt", {}); // type -> group
  var rid = load("rid", routines[0] ? routines[0].id : "");
  var rMode = "run", fGroup = "All", fStatus = "all";
  var STATUS = M.statuses;
  var AUTO = { Prep: "#cfd8dc", Base: "#e7c6aa", Cheeks: "#d98f8f", Eyes: "#8f7aa3", Lips: "#b56b6b", Tools: "#b9c2ca", Other: "#c9c3d6" };
  function typeMap() { var m = clone(M.types); Object.keys(extraTypes).forEach(function (k) { m[k] = extraTypes[k]; }); return m; }
  function groupOf(type) { return typeMap()[type] || "Other"; }
  function swatch(it) { return it.hex || AUTO[groupOf(it.type)] || "#c9c3d6"; }
  function invItem(id) { for (var i = 0; i < inv.length; i++) if (inv[i].id === id) return inv[i]; return null; }
  function itemName(it) { return (it.brand ? it.brand + " " : "") + it.product + (it.shade ? " (" + it.shade + ")" : ""); }

  /* --- 01 inventory --- */
  function renderFilters() {
    var counts = { All: inv.length };
    inv.forEach(function (it) { var g = groupOf(it.type); counts[g] = (counts[g] || 0) + 1; });
    var groups = ["All"].concat(M.groups.filter(function (g) { return counts[g]; }));
    if (groups.indexOf(fGroup) < 0) fGroup = "All";
    $("#inv-filters").innerHTML = groups.map(function (g) { return '<button type="button" class="ps-chip" aria-pressed="' + (g === fGroup) + '" data-g="' + esc(g) + '">' + esc(g) + " <span>" + counts[g] + "</span></button>"; }).join("");
    var sc = { all: inv.length }; inv.forEach(function (it) { sc[it.status] = (sc[it.status] || 0) + 1; });
    $("#inv-status").innerHTML = [["all", "Any status"]].concat(Object.keys(STATUS).map(function (k) { return [k, STATUS[k]]; })).map(function (s) {
      return '<button type="button" class="ps-chip sm" aria-pressed="' + (s[0] === fStatus) + '" data-s="' + s[0] + '">' + esc(s[1]) + " <span>" + (sc[s[0]] || 0) + "</span></button>";
    }).join("");
  }
  function renderInv() {
    renderFilters();
    var list = inv.filter(function (it) { return (fGroup === "All" || groupOf(it.type) === fGroup) && (fStatus === "all" || it.status === fStatus); });
    var box = $("#inv");
    box.innerHTML = list.map(function (it, i) {
      return '<article class="ps-item" style="animation-delay:' + Math.min(i, 12) * 40 + 'ms" data-id="' + esc(it.id) + '"><div class="ps-ph">' + (it.photo ? "" : "Your photo") +
        '<label class="ps-swl" style="background:' + esc(swatch(it)) + '"><span class="ps-vh">Swatch color for ' + esc(itemName(it)) + '</span><input type="color" data-sw="' + esc(it.id) + '" value="' + esc(swatch(it)) + '"></label></div>' +
        '<div class="ps-itx"><p class="eyebrow">' + esc(it.brand || "No brand") + "</p><h3>" + esc(it.product) + '</h3><p class="ps-m">' + esc([it.type, it.shade].filter(Boolean).join(" · ")) + "</p>" + (it.notes ? '<p class="ps-n">' + esc(it.notes) + "</p>" : "") + "</div>" +
        '<div class="ps-ft"><span class="ps-st ' + esc(it.status) + '">' + esc(STATUS[it.status] || "") + '</span><button class="ps-round" type="button" data-iedit="' + esc(it.id) + '" aria-label="Edit ' + esc(itemName(it)) + '">' + ico("pencil") + "</button></div></article>";
    }).join("") || '<p class="ps-empty">Nothing here. Change the filters or add a product.</p>';
    // Photos are set through the DOM, never through markup.
    list.forEach(function (it) {
      var url = safeUrl(it.photo || ""); if (!url) return;
      var ph = $('.ps-item[data-id="' + CSS.escape(it.id) + '"] .ps-ph', box); if (!ph) return;
      var img = D.createElement("img"); img.alt = ""; img.loading = "lazy"; img.src = url; ph.insertBefore(img, ph.firstChild);
    });
  }
  $("#inv-filters").onclick = function (e) { var b = e.target.closest("[data-g]"); if (b) { fGroup = b.dataset.g; renderInv(); } };
  $("#inv-status").onclick = function (e) { var b = e.target.closest("[data-s]"); if (b) { fStatus = b.dataset.s; renderInv(); } };
  $("#inv").addEventListener("input", function (e) {
    var c = e.target.closest("[data-sw]"); if (!c) return;
    var it = invItem(c.dataset.sw); if (!it) return;
    it.hex = c.value; c.parentNode.style.background = c.value;
  });
  $("#inv").addEventListener("change", function (e) { if (e.target.closest("[data-sw]")) { save("inv", inv); if (rMode === "run") renderRoutine(); } });
  $("#inv").onclick = function (e) { var b = e.target.closest("[data-iedit]"); if (b) invModal(b.dataset.iedit); };
  $("#inv-add").onclick = function () { invModal(null); };

  function allBrands() {
    var b = {}; inv.forEach(function (it) { if (it.brand) b[it.brand] = 1; }); extraBrands.forEach(function (x) { b[x] = 1; });
    return Object.keys(b).sort(function (a, c) { return a.localeCompare(c); }).map(function (x) { return [x, "from your cards"]; });
  }
  function downscale(file, cb) {
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 480, w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h));
        var cv = D.createElement("canvas"); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        cb(cv.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = function () { cb(""); };
      img.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  function invModal(id) {
    var it = id ? invItem(id) : null, isNew = !it;
    var d = it ? clone(it) : { id: uid("i"), status: "main", brand: "", product: "", type: "", shade: "", hex: "", notes: "", photo: "" };
    modal('<h2 id="ps-dlg-title">' + (isNew ? "Add a product" : "Edit product") + "</h2><form autocomplete=\"off\">" +
      '<div class="ps-fld"><label class="eyebrow" for="i-brand">Brand</label><input class="ps-inp" id="i-brand" type="text" value="' + esc(d.brand) + '"></div>' +
      '<div class="ps-fld"><label class="eyebrow" for="i-prod">Product</label><input class="ps-inp" id="i-prod" type="text" required value="' + esc(d.product) + '"></div>' +
      '<div class="ps-grid2"><div class="ps-fld"><label class="eyebrow" for="i-shade">Shade</label><input class="ps-inp" id="i-shade" type="text" value="' + esc(d.shade) + '"></div>' +
      '<div class="ps-fld"><label class="eyebrow" for="i-type">Type</label><input class="ps-inp" id="i-type" type="text" value="' + esc(d.type) + '"></div></div>' +
      '<div class="ps-grid2"><div class="ps-fld" id="i-group-f" hidden><label class="eyebrow" for="i-group">Group for this new type</label><select class="ps-sel" id="i-group">' + M.groups.map(function (g) { return "<option>" + esc(g) + "</option>"; }).join("") + "</select></div>" +
      '<div class="ps-fld"><label class="eyebrow" for="i-status">Status</label><select class="ps-sel" id="i-status">' + Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (k === d.status ? " selected" : "") + ">" + esc(STATUS[k]) + "</option>"; }).join("") + "</select></div></div>" +
      '<div class="ps-fld"><span class="eyebrow">Swatch color</span><div class="ps-swrow"><label class="ps-swl" id="i-swl"><span class="ps-vh">Swatch color</span><input type="color" id="i-hex"></label><span class="ps-note" id="i-hexnote"></span><button class="ps-btn ghost" type="button" id="i-auto">Auto</button></div></div>' +
      '<div class="ps-fld"><span class="eyebrow">Photo</span><div class="ps-drop" id="i-drop"><span id="i-thumb"></span><span>Drop a photo here or</span><label class="ps-btn ghost" for="i-file">' + ico("upload") + ' Choose a file<input type="file" id="i-file" accept="image/*" class="ps-vh"></label></div>' +
      '<div class="ps-link-row"><label class="ps-vh" for="i-url">Or paste an image link</label><input class="ps-inp" id="i-url" type="url" placeholder="Or paste an https image link" value="' + esc(/^https:/.test(d.photo) ? d.photo : "") + '"><button class="ps-btn ghost" type="button" id="i-clear">Clear</button></div></div>' +
      '<div class="ps-fld"><label class="eyebrow" for="i-notes">Notes</label><textarea class="ps-inp" id="i-notes" rows="2">' + esc(d.notes) + "</textarea></div>" +
      '<div class="ps-mact"><button class="ps-btn">' + (isNew ? "Add to inventory" : "Save") + "</button>" + (isNew ? "" : '<button class="ps-btn danger" type="button" id="i-del">Remove</button>') + '</div><p class="ps-note" id="i-msg" role="status"></p></form>');
    var bI = $("#i-brand"), pI = $("#i-prod"), sI = $("#i-shade"), tI = $("#i-type");
    combo(bI, allBrands);
    combo(pI, function () { var b = bI.value.trim().toLowerCase(); return inv.filter(function (x) { return x.brand.toLowerCase() === b; }).map(function (x) { return [x.product, x.type || ""]; }); });
    combo(sI, function () { var b = bI.value.trim().toLowerCase(), p = pI.value.trim().toLowerCase(); return inv.filter(function (x) { return x.brand.toLowerCase() === b && x.product.toLowerCase() === p && x.shade; }).map(function (x) { return [x.shade, "from your cards"]; }); });
    combo(tI, function () { var m = typeMap(); return Object.keys(m).map(function (k) { return [k, m[k]]; }); });
    function typeCheck() { var t = tI.value.trim(); $("#i-group-f").hidden = !t || !!typeMap()[t]; }
    tI.addEventListener("input", typeCheck); tI.addEventListener("change", typeCheck); typeCheck();
    function paintHex() {
      var auto = !d.hex, col = d.hex || AUTO[groupOf(tI.value.trim())] || "#c9c3d6";
      $("#i-hex").value = col; $("#i-swl").style.background = col;
      $("#i-hexnote").textContent = auto ? "Auto: default swatch" : "Custom " + d.hex;
    }
    $("#i-hex").addEventListener("input", function () { d.hex = this.value; paintHex(); });
    $("#i-auto").onclick = function () { d.hex = ""; paintHex(); };
    tI.addEventListener("change", paintHex); paintHex();
    function paintThumb() {
      var th = $("#i-thumb"); th.innerHTML = "";
      var u = safeUrl(d.photo || ""); if (!u) return;
      var img = D.createElement("img"); img.alt = "Current photo"; img.src = u; th.appendChild(img);
    }
    paintThumb();
    function takeFile(f) {
      if (!f || !/^image\//.test(f.type)) { $("#i-msg").textContent = "That isn’t an image."; return; }
      downscale(f, function (u) { if (u) { d.photo = u; $("#i-url").value = ""; paintThumb(); } else $("#i-msg").textContent = "Couldn’t read that image."; });
    }
    var drop = $("#i-drop");
    ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("over"); }); });
    ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("over"); }); });
    drop.addEventListener("drop", function (e) { takeFile(e.dataTransfer.files[0]); });
    $("#i-file").onchange = function () { takeFile(this.files[0]); };
    $("#i-url").addEventListener("change", function () {
      var v = this.value.trim();
      if (!v) return;
      if (!/^https:\/\//i.test(v)) { $("#i-msg").textContent = "Image links must start with https://"; return; }
      d.photo = v; $("#i-msg").textContent = ""; paintThumb();
    });
    $("#i-clear").onclick = function () { d.photo = ""; $("#i-url").value = ""; paintThumb(); };
    $("form", dlg).onsubmit = function (e) {
      e.preventDefault();
      d.brand = bI.value.trim(); d.product = pI.value.trim(); d.shade = sI.value.trim(); d.type = tI.value.trim();
      d.status = $("#i-status").value; d.notes = $("#i-notes").value.trim();
      var u = $("#i-url").value.trim(); if (u && /^https:\/\//i.test(u)) d.photo = u;
      if (!d.product) { pI.focus(); return; }
      if (d.brand && !allBrands().some(function (x) { return x[0].toLowerCase() === d.brand.toLowerCase(); })) { extraBrands.push(d.brand); save("xb", extraBrands); }
      if (d.type && !typeMap()[d.type]) { extraTypes[d.type] = $("#i-group").value; save("xt", extraTypes); }
      if (isNew) inv.push(d); else inv[inv.indexOf(it)] = d;
      if (!save("inv", inv)) { $("#i-msg").textContent = "Saved for now, but this browser’s storage is full. Remove a photo or export a backup."; }
      renderInv(); renderRoutine(); closeModal();
    };
    var del = $("#i-del");
    if (del) del.onclick = function () { confirmBox("Remove " + itemName(it) + "?", "Routine steps that use it keep running without a linked product.", "Remove", function () { inv.splice(inv.indexOf(it), 1); save("inv", inv); renderInv(); renderRoutine(); }); };
  }

  /* --- 02 routines --- */
  var run = { idx: 0, running: false, end: 0, left: null, wake: null };
  function curR() { for (var i = 0; i < routines.length; i++) if (routines[i].id === rid) return routines[i]; return routines[0] || null; }
  function total(r) { return r.steps.reduce(function (a, s) { return a + (s.secs || 0); }, 0); }
  function renderRtList() {
    $("#rt-list").innerHTML = routines.map(function (r) {
      return '<button type="button" class="ps-chip" aria-pressed="' + (r.id === (curR() || {}).id) + '" data-rid="' + esc(r.id) + '">' + esc(r.name || "Untitled") + " <span>" + (r.steps.length ? fmt(total(r)) : "draft") + "</span></button>";
    }).join("") + '<button type="button" class="ps-chip" id="rt-new">' + ico("plus") + " New routine</button>";
    $("#rt-mode").innerHTML = [["run", "Run"], ["edit", "Edit"]].map(function (m) { return '<button type="button" role="tab" aria-selected="' + (m[0] === rMode) + '" tabindex="' + (m[0] === rMode ? 0 : -1) + '" data-mode="' + m[0] + '">' + m[1] + "</button>"; }).join("");
  }
  $("#rt-list").onclick = function (e) {
    if (e.target.closest("#rt-new")) {
      var r = { id: uid("r"), name: "New routine", steps: [] }; routines.push(r); save("rts", routines);
      rid = r.id; save("rid", rid); rMode = "edit"; resetRun(); renderRoutine(); var n = $("#rt-name"); if (n) { n.focus(); n.select(); } return;
    }
    var b = e.target.closest("[data-rid]"); if (b) { rid = b.dataset.rid; save("rid", rid); resetRun(); renderRoutine(); }
  };
  $("#rt-mode").onclick = function (e) { var b = e.target.closest("[data-mode]"); if (b) { rMode = b.dataset.mode; if (rMode === "edit") pauseRun(); renderRoutine(); } };
  $("#rt-mode").onkeydown = function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault(); rMode = rMode === "run" ? "edit" : "run"; if (rMode === "edit") pauseRun(); renderRoutine(); var b = $('#rt-mode [aria-selected="true"]'); if (b) b.focus();
  };

  function resetRun() { pauseRun(); run.idx = 0; run.left = null; }
  function stepLeft(r) {
    var s = r.steps[run.idx]; if (!s) return 0;
    if (run.running) return Math.max(0, (run.end - Date.now()) / 1000);
    return run.left == null ? s.secs : run.left;
  }
  function wake(on) {
    try {
      if (on && "wakeLock" in navigator && !run.wake) navigator.wakeLock.request("screen").then(function (w) { run.wake = w; }).catch(function () {});
      if (!on && run.wake) { run.wake.release(); run.wake = null; }
    } catch (e) {}
  }
  var tick = null;
  function startRun() {
    var r = curR(); if (!r || !r.steps.length) return;
    if (run.idx >= r.steps.length) run.idx = 0;
    var left = stepLeft(r); if (left <= 0) left = r.steps[run.idx].secs;
    run.end = Date.now() + left * 1000; run.running = true; run.left = null;
    clearInterval(tick); tick = setInterval(onTick, 250); wake(true); paintRun();
  }
  function pauseRun() {
    if (run.running) { var r = curR(); run.left = r ? stepLeft(r) : null; }
    run.running = false; clearInterval(tick); tick = null; wake(false);
    if ($("#rt-ring")) paintRun();
  }
  function goStep(i, keepRunning) {
    var r = curR(); if (!r) return;
    var was = run.running && keepRunning;
    pauseRun(); run.idx = Math.max(0, Math.min(r.steps.length - 1, i)); run.left = null;
    renderRunCard(true);
    live("Step " + (run.idx + 1) + ": " + r.steps[run.idx].title);
    if (was) startRun();
  }
  function onTick() {
    var r = curR(); if (!r) return;
    if (stepLeft(r) <= 0) {
      if (navigator.vibrate) navigator.vibrate(150);
      if (run.idx < r.steps.length - 1) goStep(run.idx + 1, true);
      else { pauseRun(); run.left = 0; live("Routine finished."); paintRun(); }
      return;
    }
    paintRun();
  }
  function paintRun() {
    var r = curR(), ring = $("#rt-ring"); if (!r || !ring) return;
    var s = r.steps[run.idx], left = stepLeft(r), C = 2 * Math.PI * 75;
    $("b", ring).textContent = fmt(left);
    $(".fg", ring).style.strokeDashoffset = String(C * (1 - (s && s.secs ? left / s.secs : 0)));
    ring.classList.toggle("go", run.running);
    var b = $("#rt-play");
    if (b) b.innerHTML = run.running ? ico("pause") + " Pause" : ico("play") + (run.left != null && run.left > 0 && run.left < s.secs ? " Resume" : " Start");
  }
  function linkPill(id, label) {
    var it = id ? invItem(id) : null; if (!it) return "";
    return '<span class="ps-linked"><i style="background:' + esc(swatch(it)) + '"></i><span><span class="ps-vh">' + esc(label) + ": </span>" + esc(itemName(it)) + "</span></span>";
  }
  function renderRunCard(swap) {
    var r = curR(), box = $("#rt-now"); if (!r || !box) return;
    var s = r.steps[run.idx];
    var on = r.steps.slice(0, run.idx).map(function (x) { return x.zone; });
    var C = 2 * Math.PI * 75;
    box.innerHTML = '<div class="' + (swap ? "ps-swap" : "") + '">' +
      '<div class="ps-ring" id="rt-ring"><svg width="170" height="170" viewBox="0 0 170 170" aria-hidden="true"><circle class="bg" cx="85" cy="85" r="75"/><circle class="fg" cx="85" cy="85" r="75" stroke-dasharray="' + C + '" stroke-dashoffset="0"/></svg><b>' + fmt(s.secs) + "</b></div>" +
      "<h3>" + esc(s.title) + (s.optional ? ' <span class="ps-st">Optional</span>' : "") + "</h3>" + (s.note ? '<p class="ps-d">' + esc(s.note) + "</p>" : "") +
      (s.tips ? '<p class="ps-tipline"><b>Tip.</b> ' + esc(s.tips) + "</p>" : "") +
      "<div>" + linkPill(s.product, "Product") + linkPill(s.tool, "Tool") + "</div>" +
      '<div class="ps-stage"><div>' + face(s.zone, on) + '<p class="ps-cap">' + esc(ZONES[s.zone] || "") + "</p></div><div>" + aide(s.tech) + '<p class="ps-cap">' + esc((TECH[s.tech] || TECH.wait).c) + "</p></div></div>" +
      '<div class="ps-controls"><button class="ps-btn" type="button" id="rt-play"></button><button class="ps-btn ghost" type="button" id="rt-back"' + (run.idx === 0 ? " disabled" : "") + ">" + ico("chev-left") + ' Back</button><button class="ps-btn ghost" type="button" id="rt-skip"' + (run.idx >= r.steps.length - 1 ? " disabled" : "") + ">Skip " + ico("chev-right") + '</button><button class="ps-btn ghost" type="button" id="rt-restart">' + ico("restart") + " Restart</button></div></div>";
    $$("#rt-rail li").forEach(function (li, i) { li.className = i === run.idx ? "on" : i < run.idx ? "past" : ""; });
    $("#rt-play").onclick = function () { if (run.running) pauseRun(); else startRun(); };
    $("#rt-back").onclick = function () { goStep(run.idx - 1, true); };
    $("#rt-skip").onclick = function () { goStep(run.idx + 1, true); };
    $("#rt-restart").onclick = function () { resetRun(); renderRunCard(true); };
    paintRun();
  }
  function renderRoutine() {
    renderRtList();
    var r = curR(), body = $("#rt-body");
    if (!r) { body.innerHTML = '<div class="ps-card ps-empty-card"><p>No routines yet.</p><button class="ps-btn" type="button" id="rt-make">' + ico("plus") + " New routine</button></div>"; $("#rt-make").onclick = function () { $("#rt-new").click(); }; return; }
    if (rMode === "run") {
      if (!r.steps.length) { body.innerHTML = '<div class="ps-card ps-empty-card"><p>This routine has no steps yet.</p><button class="ps-btn" type="button" id="rt-toedit">Add steps</button></div>'; $("#rt-toedit").onclick = function () { rMode = "edit"; renderRoutine(); }; return; }
      if (run.idx >= r.steps.length) run.idx = 0;
      body.innerHTML = '<div class="ps-run"><div class="ps-card"><p class="eyebrow">' + esc(r.name) + " · " + fmt(total(r)) + '</p><ol class="ps-rail" id="rt-rail">' +
        r.steps.map(function (s, i) { return '<li><button type="button" data-go-step="' + i + '"><b>' + (i + 1) + "</b><span>" + esc(s.title) + (s.optional ? '<span class="opt">optional</span>' : "") + "</span><small>" + fmt(s.secs) + "</small></button></li>"; }).join("") +
        '</ol></div><div class="ps-card ps-now" id="rt-now"></div></div>';
      $("#rt-rail").onclick = function (e) { var b = e.target.closest("[data-go-step]"); if (b) goStep(+b.dataset.goStep, false); };
      renderRunCard(false);
    } else renderEdit(r);
  }

  /* edit mode */
  function prodOptions(cur, tools) {
    var list = inv.filter(function (it) { return (groupOf(it.type) === "Tools") === tools; });
    return '<option value="">None</option>' + list.map(function (it) { return '<option value="' + esc(it.id) + '"' + (it.id === cur ? " selected" : "") + ">" + esc(itemName(it)) + "</option>"; }).join("");
  }
  function renderEdit(r) {
    var tt = total(r);
    $("#rt-body").innerHTML = '<div class="ps-name-row"><label class="ps-vh" for="rt-name">Routine name</label><input class="ps-inp" id="rt-name" type="text" value="' + esc(r.name) + '"><span class="ps-note" id="rt-sum">' + r.steps.length + " steps · " + fmt(tt) + "</span></div>" +
      '<div class="ps-flow" aria-hidden="true">' + r.steps.map(function (s) { return '<i style="flex:' + Math.max(1, s.secs) + '"></i>'; }).join("") + "</div>" +
      r.steps.map(function (s, i) {
        return '<div class="ps-card ps-stepc" data-i="' + i + '" style="animation-delay:' + Math.min(i, 10) * 30 + 'ms"><div class="ps-ord"><b>' + (i + 1) + '</b><button class="ps-round" type="button" data-act="up" aria-label="Move step ' + (i + 1) + ' up"' + (i === 0 ? " disabled" : "") + ">" + ico("chev-up") + '</button><button class="ps-round" type="button" data-act="down" aria-label="Move step ' + (i + 1) + ' down"' + (i === r.steps.length - 1 ? " disabled" : "") + ">" + ico("chev-down") + "</button></div>" +
          '<div class="ps-g">' +
          '<label class="half">Step<input class="ps-inp" type="text" data-f="title" value="' + esc(s.title) + '"></label>' +
          '<label class="half">Note<input class="ps-inp" type="text" data-f="note" value="' + esc(s.note) + '"></label>' +
          '<label class="wide">Tips<textarea class="ps-inp" rows="2" data-f="tips">' + esc(s.tips) + "</textarea></label>" +
          '<label>Product<select class="ps-sel" data-f="product">' + prodOptions(s.product, false) + "</select></label>" +
          '<label>Tool<select class="ps-sel" data-f="tool">' + prodOptions(s.tool, true) + "</select></label>" +
          '<label>Technique<select class="ps-sel" data-f="tech">' + techOptions(MAKEUP_TECH, s.tech) + "</select></label>" +
          '<label>Face zone<select class="ps-sel" data-f="zone">' + Object.keys(ZONES).map(function (z) { return '<option value="' + z + '"' + (z === s.zone ? " selected" : "") + ">" + esc(ZONES[z]) + "</option>"; }).join("") + "</select></label>" +
          '<div class="wide ps-step-foot"><div class="ps-tm"><button class="ps-round" type="button" data-act="minus" aria-label="15 seconds less">' + ico("minus") + "</button><b>" + fmt(s.secs) + '</b><button class="ps-round" type="button" data-act="plus" aria-label="15 seconds more">' + ico("plus") + "</button></div>" +
          '<label class="ps-inline"><input type="checkbox" data-f="optional"' + (s.optional ? " checked" : "") + "> Optional</label>" +
          '<button class="ps-btn danger" type="button" data-act="remove">Remove</button></div></div></div>';
      }).join("") +
      '<div class="ps-acts"><button class="ps-btn" type="button" id="rt-addstep">' + ico("plus") + ' Add a step</button><button class="ps-btn ghost" type="button" id="rt-run">Run it</button><button class="ps-btn danger" type="button" id="rt-del">Delete routine</button></div>';
    $("#rt-name").addEventListener("input", function () { r.name = this.value; save("rts", routines); var chip = $('#rt-list [data-rid="' + CSS.escape(r.id) + '"]'); if (chip) chip.firstChild.textContent = (r.name || "Untitled") + " "; });
    var body = $("#rt-body");
    body.oninput = function (e) {
      var f = e.target.dataset.f; if (!f || f === "optional") return;
      var c = e.target.closest("[data-i]"); var s = r.steps[+c.dataset.i];
      if (e.target.tagName === "SELECT") return;
      s[f] = e.target.value; save("rts", routines); // typing never re-renders, so focus stays put
    };
    body.onchange = function (e) {
      var f = e.target.dataset.f, c = e.target.closest("[data-i]"); if (!f || !c) return;
      var s = r.steps[+c.dataset.i];
      s[f] = f === "optional" ? e.target.checked : e.target.value; save("rts", routines);
    };
    body.onclick = function (e) {
      var b = e.target.closest("[data-act]");
      if (b) {
        var i = +b.closest("[data-i]").dataset.i, s = r.steps[i], a = b.dataset.act;
        if (a === "up" || a === "down") { var j = a === "up" ? i - 1 : i + 1; r.steps.splice(i, 1); r.steps.splice(j, 0, s); save("rts", routines); renderRoutine(); var nb = $('[data-i="' + j + '"] [data-act="' + a + '"]'); if (nb && !nb.disabled) nb.focus(); else { nb = $('[data-i="' + j + '"] [data-f="title"]'); if (nb) nb.focus(); } }
        else if (a === "plus" || a === "minus") { s.secs = Math.max(15, Math.min(1800, s.secs + (a === "plus" ? 15 : -15))); save("rts", routines); $("b", b.parentNode).textContent = fmt(s.secs); paintEditTotals(r); }
        else if (a === "remove") confirmBox("Remove “" + (s.title || "this step") + "”?", "From " + r.name + ".", "Remove", function () { r.steps.splice(i, 1); save("rts", routines); renderRoutine(); });
        return;
      }
      if (e.target.closest("#rt-addstep")) { r.steps.push({ id: uid("s"), title: "New step", note: "", tips: "", product: "", tool: "", secs: 60, zone: "none", tech: "dab", optional: false }); save("rts", routines); renderRoutine(); var last = $$("#rt-body [data-f=title]").pop(); if (last) { last.focus(); last.select(); } }
      else if (e.target.closest("#rt-run")) { rMode = "run"; resetRun(); renderRoutine(); }
      else if (e.target.closest("#rt-del")) confirmBox("Delete " + (r.name || "this routine") + "?", "Its steps go with it.", "Delete", function () { routines.splice(routines.indexOf(r), 1); save("rts", routines); rid = routines[0] ? routines[0].id : ""; save("rid", rid); rMode = "run"; resetRun(); renderRoutine(); });
    };
  }
  function paintEditTotals(r) {
    $("#rt-sum").textContent = r.steps.length + " steps · " + fmt(total(r));
    $$(".ps-flow i").forEach(function (el, i) { el.style.flex = String(Math.max(1, r.steps[i].secs)); });
    var chip = $('#rt-list [data-rid="' + CSS.escape(r.id) + '"] span'); if (chip) chip.textContent = fmt(total(r));
  }
  document.addEventListener("visibilitychange", function () { if (!D.hidden && run.running) { wake(false); wake(true); onTick(); } });

  renderInv(); renderRoutine();

  /* ================= start ================= */
  var h0 = location.hash.slice(1);
  setView(h0 === "makeup" ? "makeup" : "hair");
  paintSettings();
})();
