// Ghost Hide & Seek
// Cute little ghosts play hide and seek in a whole room: 4 walls, the ceiling and the floor.
// Spin around to look at every side. Ghosts paint themselves with a paintbrush to blend into
// whatever is behind them (they can even paint over their eyes!).
// Be the hider (don't let Peek-a-Boo find you) or the seeker (find all the hiding ghosts).
(function () {
  "use strict";
  const W = 900, H = 540; // each side of the room (the canvas grows and shrinks to fit the screen)
  const $ = (id) => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgbHex = (c) => "#" + c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
  const colorDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const isDarkRgb = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b < 95;

  // ---------- Saved stuff ----------
  const KEY = "amygames.ghosts.save";
  const save = { acc: "bow", name: "", role: "hide", diff: "easy", place: "random", wins: { hide: 0, seek: 0 } };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* start fresh */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* can't save, that's ok */ } };

  // ---------- Drawing helpers ----------
  const circ = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const ell = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  function star(c, x, y, r, col) {
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.45 : r;
      if (i) c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); else c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    c.closePath(); c.fill();
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function emoji(c, e, x, y, size) {
    const img = window.AmyEmoji && window.AmyEmoji.image(e);
    if (img) c.drawImage(img, x - size / 2, y - size / 2, size, size);
    else { c.font = `${size * 0.9}px serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(e, x, y); }
  }

  // ---------- The room ----------
  const PLACES = window.GhostPlaces;
  const PLACE_IDS = Object.keys(PLACES);
  const SIDES = ["front", "right", "back", "left", "up", "down"];
  const WALLS = SIDES.slice(0, 4);
  const sideName = (side, place = S && S.place) => ({ front: "Front wall", right: "Right wall", back: "Back wall", left: "Left wall",
    up: PLACES[place].upName, down: PLACES[place].downName })[side];
  const SHORT = { front: "Front", right: "Right", back: "Back", left: "Left", up: "Up", down: "Down" };
  // One picture for each side of the room
  const BG = {};
  SIDES.forEach((s) => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; BG[s] = { cv, ctx: cv.getContext("2d", { willReadFrequently: true }), pix: null }; });
  let palette = [];
  function paintPlace(id) {
    const counts = new Map();
    SIDES.forEach((s) => {
      const b = BG[s];
      b.ctx.clearRect(0, 0, W, H);
      PLACES[id][s](b.ctx);
      b.pix = b.ctx.getImageData(0, 0, W, H).data;
      for (let i = 0; i < b.pix.length; i += 4 * 97) { // count the colors to make the paint box
        const k = rgbHex([b.pix[i], b.pix[i + 1], b.pix[i + 2]]);
        counts.set(k, (counts.get(k) || 0) + 1);
      }
    });
    palette = [];
    for (const [col] of [...counts].sort((a, b) => b[1] - a[1])) {
      if (palette.length >= 40) break;
      if (palette.every((p) => colorDist(hexRgb(p), hexRgb(col)) > 16)) palette.push(col);
    }
    ["#ffffff", "#2a1f3d"].forEach((c) => { if (!palette.includes(c)) palette.push(c); });
  }
  function bgAt(side, x, y) {
    const p = BG[side].pix;
    x = clamp(Math.round(x), 0, W - 1); y = clamp(Math.round(y), 0, H - 1);
    const i = (y * W + x) * 4;
    return [p[i], p[i + 1], p[i + 2]];
  }

  // ---------- Ghosts ----------
  const ACCS = [
    { id: "none", e: "", name: "Nothing" },
    { id: "bow", e: "🎀", name: "Bow", x: 13, y: -25, s: 18 },
    { id: "flower", e: "🌸", name: "Flower", x: -13, y: -25, s: 18 },
    { id: "crown", e: "👑", name: "Crown", x: 0, y: -32, s: 20 },
    { id: "hat", e: "🎩", name: "Top hat", x: 0, y: -34, s: 22 },
    { id: "star", e: "⭐", name: "Star", x: 13, y: -25, s: 17 },
  ];
  const accOf = (id) => ACCS.find((a) => a.id === id) || ACCS[0];
  const NAMES = ["Boo", "Mochi", "Puff", "Wisp", "Pip", "Lulu", "Nimbus", "Dot", "Bean", "Sprinkle", "Marshmallow", "Pebble"];

  // The ghost's shape: round on top, wiggly at the bottom. About 46 wide and 56 tall.
  function ghostPath(c) {
    c.beginPath();
    c.moveTo(-23, 22); c.lineTo(-23, -6);
    c.arc(0, -6, 23, Math.PI, 0);
    c.lineTo(23, 22);
    c.quadraticCurveTo(15.3, 32, 7.67, 22);
    c.quadraticCurveTo(0, 32, -7.67, 22);
    c.quadraticCurveTo(-15.3, 32, -23, 22);
    c.closePath();
  }
  const inGhost = (lx, ly) => Math.abs(lx) <= 23 && ly <= 26 && (ly >= -6 || lx * lx + (ly + 6) ** 2 <= 23 * 23);

  // Every ghost has a "skin": a little picture painted on it (its face is painted on too!).
  // It covers the ghost from x -24..24 and y -30..32, and it's 4 times bigger so painting looks smooth.
  const SK = 4, SKW = 48, SKH = 62, SKX = 24, SKY = 30;
  function newSkin(fill) {
    const s = document.createElement("canvas"); s.width = SKW * SK; s.height = SKH * SK;
    const k = s.getContext("2d", { willReadFrequently: true });
    if (fill) { k.fillStyle = fill; k.fillRect(0, 0, s.width, s.height); }
    return s;
  }
  function skinCtx(skin) { // draw on the skin using the ghost's own little coordinates
    const k = skin.getContext("2d", { willReadFrequently: true });
    k.setTransform(SK, 0, 0, SK, SKX * SK, SKY * SK);
    return k;
  }
  function skinPixel(skin, lx, ly) {
    const d = skin.getContext("2d", { willReadFrequently: true })
      .getImageData(clamp(Math.round((lx + SKX) * SK), 0, SKW * SK - 1), clamp(Math.round((ly + SKY) * SK), 0, SKH * SK - 1), 1, 1).data;
    return [d[0], d[1], d[2]];
  }
  function skinAt(g, lx, ly) {
    if (!g.skinPix || g.skinDirty) {
      g.skinPix = g.skin.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, SKW * SK, SKH * SK).data;
      g.skinDirty = false;
    }
    const x = clamp(Math.round((lx + SKX) * SK), 0, SKW * SK - 1), y = clamp(Math.round((ly + SKY) * SK), 0, SKH * SK - 1);
    const i = (y * SKW * SK + x) * 4;
    return [g.skinPix[i], g.skinPix[i + 1], g.skinPix[i + 2]];
  }
  // Paint a face part onto a skin (dark ghosts get glowing eyes)
  function stamp(skin, what, alpha = 1) {
    const ink = isDarkRgb(skinPixel(skin, 0, -6)) ? "#fff3c4" : "#2a1f3d";
    const k = skinCtx(skin);
    k.save(); k.globalAlpha = alpha;
    if (what === "eyes") {
      ell(k, -8, -6, 3.6, 5, ink); ell(k, 8, -6, 3.6, 5, ink);
      if (ink !== "#fff3c4") { circ(k, -7, -8, 1.3, "#ffffff"); circ(k, 9, -8, 1.3, "#ffffff"); }
    } else if (what === "sleepy") {
      k.strokeStyle = ink; k.lineWidth = 2; k.lineCap = "round";
      k.beginPath(); k.arc(-8, -7, 4, 0.15 * Math.PI, 0.85 * Math.PI); k.stroke();
      k.beginPath(); k.arc(8, -7, 4, 0.15 * Math.PI, 0.85 * Math.PI); k.stroke();
    } else if (what === "smile") {
      k.strokeStyle = ink; k.lineWidth = 1.6; k.lineCap = "round";
      k.beginPath(); k.arc(0, 2, 3, 0.2 * Math.PI, 0.8 * Math.PI); k.stroke();
    } else if (what === "cheeks") {
      k.globalAlpha = alpha * 0.55; ell(k, -13, 3, 4.5, 3, "#ff6f9f"); ell(k, 13, 3, 4.5, 3, "#ff6f9f");
    }
    k.restore();
  }
  function faceSkin(fill, parts) { const s = newSkin(fill); parts.forEach((p) => stamp(s, p)); return s; }

  // g: {side, x, y, skin, alpha, acc, surprised, wiggleUntil}
  function drawGhost(c, g, t, scale = 1) {
    c.save();
    const wig = g.wiggleUntil > t ? Math.sin(t * 45) * 3 : 0;
    c.translate(g.x + wig, g.y);
    c.scale(scale, scale);
    c.globalAlpha = g.alpha;
    c.save(); ghostPath(c); c.clip(); c.drawImage(g.skin, -SKX, -SKY, SKW, SKH); c.restore();
    if (wig) { // giggling makes your outline shimmer for a moment
      ghostPath(c); c.lineWidth = 1.5; c.strokeStyle = `rgba(255,255,255,${0.5 + 0.3 * Math.sin(t * 20)})`; c.stroke();
    }
    if (g.surprised) { // "Oh!" you found me (big eyes on top of the paint)
      c.globalAlpha = 1;
      ell(c, -8, -6, 4.8, 6.6, "#ffffff"); ell(c, 8, -6, 4.8, 6.6, "#ffffff");
      ell(c, -8, -5, 3.2, 4.4, "#2a1f3d"); ell(c, 8, -5, 3.2, 4.4, "#2a1f3d");
      ell(c, 0, 7, 3.4, 4.2, "#ffffff"); ell(c, 0, 7, 2.4, 3.2, "#2a1f3d");
    }
    const a = accOf(g.acc);
    if (a.e) emoji(c, a.e, a.x, a.y, a.s);
    c.restore();
  }

  // ---------- How well a ghost blends in ----------
  const SAMPLES = [[-8, -6], [8, -6]]; // the eyes count extra!
  for (let dx = -18; dx <= 18; dx += 6) for (let dy = -24; dy <= 22; dy += 6)
    if ((dx / 23) ** 2 + ((dy + 1) / 28) ** 2 <= 1) SAMPLES.push([dx, dy]);
  // 0 = invisible, 1 = super easy to see
  function visOf(g) {
    let sum = 0;
    for (const [dx, dy] of SAMPLES) sum += colorDist(skinAt(g, dx, dy), bgAt(g.side, g.x + dx, g.y + dy));
    let v = ((sum / SAMPLES.length) * g.alpha) / 130;
    if (g.acc !== "none") v += 0.1;
    return clamp(v, 0, 1);
  }
  function spotInfo(side, x, y) {
    const cols = SAMPLES.map(([dx, dy]) => bgAt(side, x + dx, y + dy));
    const avg = [0, 1, 2].map((k) => cols.reduce((s, c) => s + c[k], 0) / cols.length);
    const spread = cols.reduce((s, c) => s + colorDist(c, avg), 0) / cols.length;
    return { side, x, y, avg, spread };
  }

  // ---------- How good the other ghosts are ----------
  const DIFF = {
    silly:  { label: "Super easy", e: "🤪", info: "Silly painters", R: 70, speed: 75, k: 1.0, near: 0.45, off: 130, seekTime: 150, miss: 0, hiders: 4, giggle: [4, 6] },
    easy:   { label: "Easy", e: "🙂", info: "Not very good", R: 80, speed: 90, k: 1.3, near: 0.5, off: 110, seekTime: 120, miss: 0, hiders: 4, giggle: [6, 9] },
    medium: { label: "Medium", e: "😏", info: "Pretty good", R: 90, speed: 105, k: 1.6, near: 0.5, off: 90, seekTime: 100, miss: 1, hiders: 5, giggle: [10, 16] },
    tricky: { label: "Tricky", e: "😈", info: "Super sneaky", R: 130, speed: 140, k: 3.0, near: 0.65, off: 60, seekTime: 90, miss: 2, hiders: 6, giggle: [12, 18] },
    superhard: { label: "Super hard", e: "💀", info: "Almost invisible!", R: 150, speed: 160, k: 3.6, near: 0.75, off: 50, seekTime: 100, miss: 3, hiders: 6, giggle: [15, 22], floor: 0.028 },
  };
  const HIDE_TIME = 60, SEEK_TIME_AI = 60;

  // An NPC ghost picks a hiding spot and paints itself (better ghosts paint better!)
  function makeHider(diff, taken) {
    let spots = [];
    for (let i = 0; i < 120; i++) spots.push(spotInfo(pick(SIDES), rand(40, W - 40), rand(50, H - 40)));
    const free = spots.filter((s) => taken.every((t) => t.side !== s.side || Math.hypot(t.x - s.x, t.y - s.y) > 80));
    if (free.length) spots = free;
    spots.sort((a, b) => a.spread - b.spread);
    const pool = diff === "easy" || diff === "silly" ? spots : spots.slice(0, Math.max(1, Math.ceil(spots.length * ({ medium: 0.5, tricky: 0.3 }[diff] || 0.2))));
    const s = pick(pool);
    let skin;
    const copyBg = (shift) => { // paint exactly what's behind you
      skin = newSkin();
      const k = skinCtx(skin); k.imageSmoothingEnabled = false;
      const a = rand(0, Math.PI * 2);
      k.drawImage(BG[s.side].cv, s.x - SKX + Math.cos(a) * shift, s.y - SKY + Math.sin(a) * shift, SKW, SKH, -SKX, -SKY, SKW, SKH);
      return k;
    };
    if (diff === "easy") { // just one color (usually the best one)
      const nearest = palette.slice().sort((a, b) => colorDist(hexRgb(a), s.avg) - colorDist(hexRgb(b), s.avg))[0];
      skin = newSkin(Math.random() < 0.8 ? nearest : pick(palette));
      ["eyes", "smile", "cheeks"].forEach((p) => stamp(skin, p));
    } else if (diff === "silly") { // paints itself right... then adds a silly stripe or spots in a bright color!
      const k = copyBg(0);
      const brights = ["#ffe14d", "#ff3b3b", "#2f6bff", "#22c55e", "#ff4fd8", "#ff8a00", "#ffffff", "#1a1a1a"];
      const loud = brights.slice().sort((a, b) => colorDist(hexRgb(b), s.avg) - colorDist(hexRgb(a), s.avg))[Math.floor(rand(0, 3))];
      k.fillStyle = loud; k.strokeStyle = loud; k.lineCap = "round";
      const kind = pick(["stripe", "stripes", "spots", "zigzag"]);
      if (kind === "stripe") k.fillRect(-24, 4, 48, 8);
      else if (kind === "stripes") { for (const y of [-18, 6, 18]) k.fillRect(-24, y - 2.5, 48, 5); }
      else if (kind === "spots") { for (const [x, y] of [[-12, -18], [12, -16], [-6, 8], [12, 12], [-14, 20], [2, 20]]) { k.beginPath(); k.arc(x, y, 3.5, 0, Math.PI * 2); k.fill(); } }
      else { k.lineWidth = 3.5; k.beginPath(); k.moveTo(-24, 14); for (let x = -18; x <= 24; x += 6) k.lineTo(x, (x / 6) % 2 === 0 ? 14 : 6); k.stroke(); }
      ["eyes", "smile", "cheeks"].forEach((p) => stamp(skin, p));
    } else if (diff === "medium") { // copies the background, but a bit off
      const k = copyBg(rand(3, 7));
      k.fillStyle = `rgba(${rand(0, 255) | 0},${rand(0, 255) | 0},${rand(0, 255) | 0},0.15)`; k.fillRect(-SKX, -SKY, SKW, SKH);
      // no face: the eyes are painted over too
    } else if (diff === "tricky") { // an almost perfect copy (a tiny bit off), and no face at all
      const k = copyBg(2);
      k.fillStyle = `rgba(${rand(0, 255) | 0},${rand(0, 255) | 0},${rand(0, 255) | 0},0.06)`; k.fillRect(-SKX, -SKY, SKW, SKH);
    } else { // super hard: a perfect copy and NO face at all (only a tiny bit off at the edges)
      copyBg(1);
    }
    const used = new Set(taken.map((t) => t.name));
    return {
      name: pick(NAMES.filter((n) => !used.has(n))) || "Boo",
      side: s.side, x: s.x, y: s.y, tx: s.x, ty: s.y, skin,
      alpha: { silly: 1, easy: 1, medium: 0.9, tricky: 0.75, superhard: 0.7 }[diff],
      acc: Math.random() < ({ silly: 0.7, easy: 0.6, medium: 0.2 }[diff] || 0) ? pick(ACCS.slice(1)).id : "none",
      found: false, surprised: false, wiggleUntil: 0, nextGiggle: 0,
    };
  }

  // ---------- Game state ----------
  let S = null; // the round being played
  let now = 0;  // seconds since the page opened
  const msg = (t) => { $("msg").textContent = t; };
  function bubble(text, at, secs = 2, small = false) { S.bubbles.push({ text, at, side: at.side, until: now + secs, small }); }

  function startRound() {
    let place = save.place === "random" ? (Math.random() < 0.75 ? "mixed" : pick(PLACE_IDS)) : save.place;
    if (place === "mixed") PLACES.mixed = window.GhostMix(); // a brand new mix each round
    if (!PLACES[place]) place = "toy";
    paintPlace(place);
    const D = DIFF[save.diff];
    const again2 = $("againBtn2"); if (again2) again2.remove();
    $("readyBtn").hidden = false; $("hintBtn").hidden = false;
    S = { mode: save.role, diff: save.diff, place, view: "front", lastWall: "front", phase: "", t: 0, hiders: [], me: null, seeker: null,
      bubbles: [], ring: null, hints: 2, over: false, ended: false, flashUntil: 0, lastSec: -1, tips: {} };
    $("setup").hidden = true; $("game").hidden = false; $("setupBtn").hidden = false; $("overlay").hidden = true;
    $("stage").classList.toggle("seeking", S.mode === "seek");
    if (S.mode === "hide") {
      for (let i = 0; i < 3; i++) {
        const h = makeHider({ tricky: "medium", superhard: "tricky" }[save.diff] || save.diff, S.hiders);
        h.x = h.tx + rand(-60, 60); h.y = H + 40; // they float in from the bottom
        S.hiders.push(h);
      }
      S.me = { name: save.name || "You", me: true, side: "front", x: W / 2, y: H / 2, tx: W / 2, ty: H / 2,
        skin: faceSkin("#ffffff", ["eyes", "smile", "cheeks"]), alpha: 0.9, acc: save.acc, found: false, wiggleUntil: 0 };
      S.me.startSkin = newSkin(); S.me.startSkin.getContext("2d").drawImage(S.me.skin, 0, 0); // the eraser brings this back
      S.hiders.push(S.me);
      S.seeker = { name: "Peek-a-Boo", side: "front", x: W / 2, y: 130, tx: W / 2, ty: 130, pause: 0, travel: 0, alpha: 1, acc: "none", wiggleUntil: 0,
        skinOpen: faceSkin("#ffffff", ["eyes", "smile", "cheeks"]), skin: faceSkin("#ffffff", ["sleepy", "smile", "cheeks"]) };
      S.phase = "hide"; S.t = HIDE_TIME;
      P.undo = []; P.tool = "brush"; P.color = "#ffffff";
      buildPaintTools();
      updateAccBtn();
      $("hideControls").hidden = false; $("seekControls").hidden = true; $("readyBtn").disabled = false;
      $("hideTip").textContent = "Tip: 🎯 Copy a color grabs a color from behind you. Paint over your eyes to hide even better!";
      msg("🙈 Peek-a-Boo is counting! Spin around (◀ ▶ ▲ ▼), tap where you want to hide, then paint yourself to match. 🖌️");
    } else {
      for (let i = 0; i < D.hiders; i++) S.hiders.push(makeHider(save.diff, S.hiders));
      S.hiders.forEach((h) => { h.nextGiggle = rand(...D.giggle) * 0.6; });
      S.phase = "count"; S.t = 3;
      $("hideControls").hidden = true; $("seekControls").hidden = false;
      updateSeekUI();
      $("seekTip").textContent = (D.miss ? `A wrong tap costs ${D.miss} second${D.miss > 1 ? "s" : ""}. ` : "") +
        "Spin around the room to look on every wall, the ceiling and the floor! Watch for ghosts that giggle: they wiggle and shimmer.";
      msg(`🙈 Cover your eyes! ${D.hiders} ghosts are hiding somewhere in the ${PLACES[place].name}...`);
    }
    spinning = false; cv.style.transition = "none"; cv.style.transform = "none"; cv.style.opacity = "1";
    setPhaseLabel(); updateView();
  }

  function setPhaseLabel() {
    const p = { hide: "🙈 Hide!", seek: S.mode === "hide" ? "👀 Peek-a-Boo is looking!" : "🔍 Find them!", count: "🙈 Eyes closed!" }[S.phase] || "";
    $("phase").textContent = `${PLACES[S.place].icon} ${PLACES[S.place].name}${p ? " · " + p : ""}`;
  }

  // ---------- Spinning around the room ----------
  const cv = $("cv"), ctx = cv.getContext("2d");
  let spinning = false;
  function neighbor(dir) {
    const v = S.view, wall = WALLS.includes(v) ? v : S.lastWall, i = WALLS.indexOf(wall);
    if (dir === "l") return WALLS[(i + 3) % 4];
    if (dir === "r") return WALLS[(i + 1) % 4];
    if (dir === "u") return v === "down" ? S.lastWall : v === "up" ? null : "up";
    return v === "up" ? S.lastWall : v === "down" ? null : "down";
  }
  function dirTo(side) {
    if (side === "up") return "u";
    if (side === "down") return "d";
    if (S.view === "up") return "d";
    if (S.view === "down") return "u";
    return (WALLS.indexOf(side) - WALLS.indexOf(S.view) + 4) % 4 === 3 ? "l" : "r";
  }
  function look(side, dir) {
    if (!S || !side || side === S.view || spinning) return;
    dir = dir || dirTo(side);
    const axis = dir === "l" || dir === "r" ? "Y" : "X";
    const a = { l: 70, r: -70, u: -70, d: 70 }[dir];
    const swap = () => {
      if (!S) return;
      S.view = side;
      if (WALLS.includes(side)) S.lastWall = side;
      updateView(); render();
    };
    if (document.hidden) { swap(); return; } // no animation when nobody can see it
    spinning = true;
    cv.style.transition = "transform 0.15s ease-in, opacity 0.15s";
    cv.style.transform = `rotate${axis}(${a}deg)`; cv.style.opacity = "0.3";
    setTimeout(() => {
      swap();
      cv.style.transition = "none"; cv.style.transform = `rotate${axis}(${-a}deg)`;
      void cv.offsetWidth;
      cv.style.transition = "transform 0.15s ease-out, opacity 0.15s"; cv.style.transform = "none"; cv.style.opacity = "1";
      setTimeout(() => { spinning = false; }, 160);
    }, 150);
  }
  function updateView() {
    if (!S) return;
    $("where").textContent = `👀 ${sideName(S.view)}`;
    $("goU").hidden = S.view === "up"; $("goD").hidden = S.view === "down";
    S.mapKey = ""; updateMap();
  }
  function updateMap() {
    if (!S) return;
    const marks = {};
    SIDES.forEach((s) => { marks[s] = ""; });
    if (S.mode === "hide") {
      if (S.me && !S.me.found) marks[S.me.side] += "👻";
      if (S.seeker && S.seeker.side) marks[S.seeker.side] += "🔦";
    } else if (S.diff === "silly" || S.over) { // super easy: the map shows how many are on each side
      S.hiders.forEach((h) => { if (!h.found) marks[h.side] += "•"; });
    }
    const key = S.view + JSON.stringify(marks);
    if (key === S.mapKey) return;
    S.mapKey = key;
    const box = $("map"); box.innerHTML = "";
    SIDES.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = `${s}${s === S.view ? " on" : ""}`;
      b.textContent = `${SHORT[s]}${marks[s] ? "\n" + marks[s] : ""}`;
      b.style.whiteSpace = "pre";
      b.onclick = () => look(s);
      box.appendChild(b);
    });
  }
  $("goL").onclick = () => S && look(neighbor("l"), "l");
  $("goR").onclick = () => S && look(neighbor("r"), "r");
  $("goU").onclick = () => S && look(neighbor("u"), "u");
  $("goD").onclick = () => S && look(neighbor("d"), "d");
  document.addEventListener("keydown", (e) => {
    if (!S || $("game").hidden || e.target.tagName === "INPUT") return;
    const d = { ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", ArrowDown: "d" }[e.key];
    if (d) { e.preventDefault(); look(neighbor(d), d); }
  });

  // ---------- The paintbrush ----------
  const PV = 78, PSIZE = 320; // the paint window shows 78×78 of the room, zoomed in
  const pcv = $("paintCv"), pctx = pcv.getContext("2d");
  const P = { color: "#ffffff", size: 4, tool: "brush", undo: [], drawing: false, last: null };
  const BRUSHES = [[2, "Small"], [4, "Medium"], [8, "Big"]];
  const canPaint = () => !!(S && S.mode === "hide" && S.me && !S.over && !S.me.found && (S.phase === "hide" || S.phase === "seek"));
  function setPaintColor(c) { P.color = c; P.tool = "brush"; buildPaintTools(); }
  // Lighter and darker shades of the color you have now (tap one, and you get shades of that one too)
  function shadesOf(hex) {
    const c = hexRgb(hex), out = [];
    for (let i = 5; i >= -5; i--) {
      const f = i / 10; // + mixes in white, - mixes in black
      out.push(rgbHex(c.map((v) => (f > 0 ? v + (255 - v) * f : v * (1 + f)))));
    }
    return [...new Set(out)];
  }
  const buildShades = () => makeSwatches($("shadeSwatches"), shadesOf(P.color), () => P.color, setPaintColor);
  function toolButton(box, html, on, click) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "choice"; b.innerHTML = html;
    if (on !== null) b.setAttribute("aria-pressed", String(on));
    b.onclick = click; box.appendChild(b);
  }
  function buildPaintTools() {
    makeSwatches($("paintSwatches"), palette, () => P.color, setPaintColor);
    buildShades();
    $("paintColor").value = P.color;
    const box = $("paintTools"); box.innerHTML = "";
    BRUSHES.forEach(([s, name]) => toolButton(box, `🖌️ ${name}`, P.tool === "brush" && P.size === s, () => { P.size = s; P.tool = "brush"; buildPaintTools(); }));
    toolButton(box, "🧽 Eraser", P.tool === "eraser", () => { P.tool = P.tool === "eraser" ? "brush" : "eraser"; buildPaintTools(); });
    toolButton(box, "🎯 Copy a color", P.tool === "drop", () => { P.tool = P.tool === "drop" ? "brush" : "drop"; buildPaintTools(); });
    toolButton(box, "🪣 Fill all", null, () => {
      if (!canPaint()) return;
      pushUndo(); const k = skinCtx(S.me.skin); k.fillStyle = P.color; k.fillRect(-SKX, -SKY, SKW, SKH); painted();
    });
    toolButton(box, "↩️ Undo", null, () => {
      if (!canPaint() || !P.undo.length) return;
      S.me.skin.getContext("2d").putImageData(P.undo.pop(), 0, 0); painted();
    });
    const faces = $("faceTools"); faces.innerHTML = "";
    [["eyes", "👀 Eyes"], ["sleepy", "😌 Sleepy eyes"], ["smile", "🙂 Smile"], ["cheeks", "😊 Cheeks"]].forEach(([part, label]) =>
      toolButton(faces, label, null, () => { if (!canPaint()) return; pushUndo(); stamp(S.me.skin, part); painted(); }));
  }
  function pushUndo() {
    P.undo.push(S.me.skin.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, SKW * SK, SKH * SK));
    if (P.undo.length > 25) P.undo.shift();
  }
  function painted() { // after every bit of painting
    S.me.skinDirty = true;
    if (S.phase === "seek") {
      S.flashUntil = now + 1; // painting while Peek-a-Boo is looking makes a little sparkle
      if (!S.tips.paint) { S.tips.paint = true; msg("✨ Careful! Painting while Peek-a-Boo is looking makes a little sparkle."); }
    }
  }
  function paintView() { const g = S.me; return { g, vx: g.x - PV / 2, vy: g.y + 1 - PV / 2, z: PSIZE / PV }; }
  function paintPoint(e) {
    const r = pcv.getBoundingClientRect(), { g, vx, vy, z } = paintView();
    const wx = vx + (((e.clientX - r.left) / r.width) * PSIZE) / z, wy = vy + (((e.clientY - r.top) / r.height) * PSIZE) / z;
    return { x: wx - g.x, y: wy - g.y, wx, wy };
  }
  function dab(a, b) {
    if (P.tool === "eraser") { // rub out the paint, back to how you started
      const k = skinCtx(S.me.skin);
      k.save(); k.globalCompositeOperation = "destination-out"; k.lineWidth = P.size * 2; k.lineCap = "round"; k.lineJoin = "round";
      k.beginPath(); k.moveTo(a.x, a.y); k.lineTo(b.x + 0.01, b.y); k.stroke(); k.restore();
      const k2 = S.me.skin.getContext("2d");
      k2.save(); k2.setTransform(1, 0, 0, 1, 0, 0); k2.globalCompositeOperation = "destination-over"; k2.drawImage(S.me.startSkin, 0, 0); k2.restore();
      painted(); return;
    }
    const k = skinCtx(S.me.skin);
    k.strokeStyle = P.color; k.lineWidth = P.size * 2; k.lineCap = "round"; k.lineJoin = "round";
    k.beginPath(); k.moveTo(a.x, a.y); k.lineTo(b.x + 0.01, b.y); k.stroke();
    painted();
  }
  pcv.addEventListener("pointerdown", (e) => {
    if (!canPaint()) return;
    e.preventDefault();
    const p = paintPoint(e);
    if (P.tool === "drop") { // copy the color you tapped (on you, or behind you)
      setPaintColor(rgbHex(inGhost(p.x, p.y) ? skinAt(S.me, p.x, p.y) : bgAt(S.me.side, p.wx, p.wy)));
      return;
    }
    try { pcv.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
    pushUndo(); P.drawing = true; P.last = p; dab(p, p);
  });
  pcv.addEventListener("pointermove", (e) => {
    if (!P.drawing) return;
    if (!canPaint()) { P.drawing = false; return; }
    const p = paintPoint(e); dab(P.last, p); P.last = p;
  });
  const stopPaint = () => { P.drawing = false; };
  pcv.addEventListener("pointerup", stopPaint);
  pcv.addEventListener("pointercancel", stopPaint);
  $("paintColor").addEventListener("input", (e) => {
    P.color = e.target.value; P.tool = "brush";
    [...$("paintSwatches").children].forEach((b) => b.classList.toggle("on", b.dataset.c === P.color));
    buildShades();
  });
  function drawPainter() {
    if (!S || !S.me) return;
    const c = pctx, { g, vx, vy, z } = paintView();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#000"; c.fillRect(0, 0, PSIZE, PSIZE);
    c.imageSmoothingEnabled = false;
    c.drawImage(BG[g.side].cv, vx, vy, PV, PV, 0, 0, PSIZE, PSIZE);
    c.imageSmoothingEnabled = true;
    c.save(); c.scale(z, z); c.translate(-vx, -vy);
    drawGhost(c, { ...g, wiggleUntil: 0 }, now);
    // a dotted line around you, so you can still see your shape when you blend in really well
    c.translate(g.x, g.y); ghostPath(c);
    c.lineWidth = 2.5 / z; c.strokeStyle = "rgba(20,10,40,0.45)"; c.setLineDash([]); c.stroke();
    c.lineWidth = 1.2 / z; c.strokeStyle = "rgba(255,255,255,0.9)"; c.setLineDash([5 / z, 4 / z]); c.stroke();
    c.restore();
    if (P.tool === "drop") {
      c.font = "bold 16px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "top";
      c.lineWidth = 3; c.strokeStyle = "rgba(0,0,0,0.6)"; c.strokeText("Tap a color to copy it", PSIZE / 2, 8);
      c.fillStyle = "#fff"; c.fillText("Tap a color to copy it", PSIZE / 2, 8);
    }
  }

  // ---------- Hider mode ----------
  function updateAccBtn() {
    const a = accOf(save.acc);
    $("accBtn").hidden = a.id === "none";
    if (a.id !== "none") $("accBtn").textContent = S.me.acc === "none" ? `Put on my ${a.name.toLowerCase()} ${a.e}` : `Take off my ${a.name.toLowerCase()} ${a.e}`;
  }
  function meter() {
    const hidden = Math.round((1 - visOf(S.me)) * 100);
    const face = hidden < 40 ? "Easy to see! 😮" : hidden < 70 ? "Kind of hidden 🙂" : hidden < 90 ? "Well hidden 😎" : "Super hidden! 🤫";
    if ($("meterNum").dataset.v !== String(hidden)) { $("meterNum").dataset.v = hidden; $("meterNum").textContent = `Hidden: ${hidden}%`; }
    if ($("meterFace").dataset.v !== face) { $("meterFace").dataset.v = face; $("meterFace").textContent = face; }
    const bar = $("meterBar");
    bar.style.width = `${Math.max(3, hidden)}%`;
    bar.style.background = hidden < 40 ? "#ff6b6b" : hidden < 70 ? "#ffd257" : "#4cc38a";
  }
  function moveToward(g, speed, dt) {
    const dx = g.tx - g.x, dy = g.ty - g.y, d = Math.hypot(dx, dy);
    if (d < 1) { g.x = g.tx; g.y = g.ty; return false; }
    const step = Math.min(d, speed * dt);
    g.x += (dx / d) * step; g.y += (dy / d) * step;
    return true;
  }
  function newSeekerTarget() {
    const sk = S.seeker, D = DIFF[S.diff];
    const left = S.hiders.filter((h) => !h.found);
    let side, x, y;
    if (left.length && Math.random() < D.near) { // goes near a hider (maybe it heard something!)
      let h = pick(left);
      if (S.diff === "tricky" || S.diff === "superhard") { // tricky Peek-a-Boo goes to the easiest-to-see ghosts more often
        const w = left.map((g) => visOf(g) + 0.15), total = w.reduce((a, b) => a + b, 0);
        let r = Math.random() * total;
        for (let i = 0; i < left.length; i++) { r -= w[i]; if (r <= 0) { h = left[i]; break; } }
      }
      side = h.side; x = clamp(h.x + rand(-D.off, D.off), 30, W - 30); y = clamp(h.y + rand(-D.off, D.off), 40, H - 30);
    } else {
      side = Math.random() < 0.5 && sk.side ? sk.side : pick(SIDES);
      x = rand(40, W - 40); y = rand(60, H - 40);
    }
    if (side !== sk.side) { // fly to another side of the room
      sk.travel = 1; sk.nextSide = side; sk.side = null;
      sk.x = clamp(x + rand(-200, 200), 40, W - 40); sk.y = pick([40, H - 30]);
    }
    sk.tx = x; sk.ty = y;
  }
  function seekerFinds(h) {
    h.found = true; h.surprised = true; h.alpha = 1;
    h.foundAfter = Math.round(SEEK_TIME_AI - S.t);
    bubble(`Found you, ${h.name}!`, S.seeker, 2);
    S.seeker.pause = 1.2;
    if (h.me) {
      msg("😱 Boo! Peek-a-Boo found you!");
      if (S.view !== h.side) look(h.side);
      S.over = true;
      endLater(false, 1600);
    } else msg(`👀 Peek-a-Boo found ${h.name} (${sideName(h.side).toLowerCase()})! Stay still...`);
  }
  function updateHide(dt) {
    const me = S.me, sk = S.seeker, D = DIFF[S.diff];
    if (S.phase === "hide") {
      S.t -= dt;
      S.hiders.forEach((h) => moveToward(h, h.me ? 180 : 120, dt));
      if (S.t <= 0) {
        S.phase = "seek"; S.t = SEEK_TIME_AI;
        sk.skin = sk.skinOpen; sk.skinDirty = true; sk.pause = 0.8;
        S.hiders.forEach((h) => { if (!h.me) { h.x = h.tx; h.y = h.ty; } });
        $("readyBtn").disabled = true;
        $("hideTip").textContent = "Moving or painting now is risky! Peek-a-Boo sees moving ghosts easily.";
        bubble("Ready or not, here I come!", sk, 2.5);
        msg("👀 Ready or not, here I come! Stay hidden until the time runs out! The map shows where 🔦 Peek-a-Boo is.");
        setPhaseLabel();
      }
    } else if (S.phase === "seek" && !S.over) {
      S.t -= dt;
      me.moving = !me.found && moveToward(me, 90, dt);
      if (sk.travel > 0) {
        sk.travel -= dt;
        if (sk.travel <= 0) sk.side = sk.nextSide;
      } else if (sk.pause > 0) sk.pause -= dt;
      else if (!moveToward(sk, D.speed, dt)) { sk.pause = rand(0.4, 1.1); newSeekerTarget(); }
      if (sk.side) {
        for (const h of S.hiders) {
          if (h.found || h.side !== sk.side || Math.hypot(sk.x - h.x, sk.y - h.y) > D.R) continue;
          let v = visOf(h);
          if (h.me && h.moving) v = Math.max(v, 0.9);
          if (h.me && S.flashUntil > now) v = Math.min(1, v + 0.4);
          if (Math.random() < dt * D.k * (v ** 1.5 + (D.floor || 0.02))) { seekerFinds(h); if (S.over) return; }
        }
      }
      if (S.t <= 0) { S.t = 0; S.over = true; endRound(true); return; }
    }
    if (!me.found) meter();
  }

  // ---------- Seeker mode ----------
  function updateSeekUI() {
    const found = S.hiders.filter((h) => h.found).length;
    $("foundText").textContent = `👻 Found ${found} of ${S.hiders.length}`;
    $("hintBtn").textContent = `💡 Hint (${S.hints} left)`;
    $("hintBtn").disabled = S.hints <= 0 || S.phase !== "seek" || S.over;
  }
  function updateSeek(dt) {
    const D = DIFF[S.diff];
    if (S.phase === "count") {
      S.t -= dt;
      if (S.t <= 0) {
        S.phase = "seek"; S.t = D.seekTime; S.seekStart = now;
        $("overlay").hidden = true;
        msg("🔍 Ready or not, here I come! Spin around and tap the hiding ghosts.");
        setPhaseLabel(); updateSeekUI();
      } else showCount(Math.ceil(S.t));
      return;
    }
    if (S.phase !== "seek" || S.over) return;
    S.t -= dt;
    const tSeek = now - S.seekStart;
    for (const h of S.hiders) {
      if (h.found) continue;
      if (tSeek >= h.nextGiggle) { // hiding ghosts sometimes giggle and wiggle!
        h.wiggleUntil = now + 0.7;
        h.nextGiggle = tSeek + rand(...D.giggle);
        if (S.diff === "easy" || S.diff === "silly") bubble("hehe", h, 1, true);
      }
    }
    if (S.t <= 0) {
      S.t = 0; S.over = true;
      S.hiders.forEach((h) => { if (!h.found) { h.alpha = 1; h.surprised = true; bubble("Here I was!", h, 5, true); } });
      msg("⏰ Time's up! The map shows where the others were hiding.");
      endLater(false, 2500);
    }
  }
  function tapSeek(x, y) {
    if (S.phase !== "seek" || S.over) return;
    const D = DIFF[S.diff];
    let best = null, bd = 34;
    for (const h of S.hiders) {
      if (h.found || h.side !== S.view) continue;
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < bd) { bd = d; best = h; }
    }
    if (best) {
      best.found = true; best.alpha = 1; best.surprised = true; best.wiggleUntil = now + 0.5;
      bubble(`Boo! You found ${best.name}!`, best, 1.8);
      const left = S.hiders.filter((h) => !h.found).length;
      msg(left ? `🎉 You found ${best.name}! ${left} more to find.` : "🎉 You found everyone!");
      updateSeekUI();
      if (!left) { S.over = true; S.seekTook = Math.round(now - S.seekStart); endLater(true, 1500); }
    } else {
      bubble(D.miss ? `Nope! -${D.miss}s` : "Nope!", { side: S.view, x, y: y + 20 }, 0.8, true);
      S.t = Math.max(0.1, S.t - D.miss);
    }
  }
  function useHint() {
    if (!S || S.over || S.phase !== "seek" || S.hints <= 0) return;
    const left = S.hiders.filter((h) => !h.found);
    if (!left.length) return;
    const h = left.find((g) => g.side === S.view) || pick(left); // someone on this side if we can
    S.hints--;
    h.wiggleUntil = now + 1.5;
    S.ring = { side: h.side, x: h.x + rand(-35, 35), y: h.y + rand(-30, 30), until: now + 6 };
    msg(h.side === S.view ? "💡 Someone is hiding inside the yellow circle! Look closely..." : `💡 Someone is hiding on the ${sideName(h.side).toLowerCase()}! Go look for the yellow circle.`);
    updateSeekUI();
  }

  // ---------- Countdown and end ----------
  function showCount(n) {
    const o = $("overlay");
    if (o.dataset.n === String(n) && !o.hidden) return;
    o.dataset.n = n; o.hidden = false;
    o.innerHTML = `<div><div class="count">🙈 ${n}</div><p style="color:#fff;font-weight:800">Cover your eyes! The ghosts are hiding...</p></div>`;
  }
  // End this round after a little wait (but not if a new round started in the meantime)
  function endLater(win, ms) { const round = S; setTimeout(() => { if (S === round) endRound(win); }, ms); }
  function endRound(win) {
    if (S.ended) return;
    S.ended = true; S.phase = "over"; setPhaseLabel(); msg("");
    $("timer").hidden = true;
    const o = $("overlay"); o.dataset.n = "";
    let html;
    if (S.mode === "hide") {
      if (win) save.wins.hide++;
      const others = S.hiders.filter((h) => !h.me).map((h) =>
        `<li>${h.found ? "👀" : "🤫"} ${h.name}: ${h.found ? `found after ${h.foundAfter} seconds` : `never found! (${sideName(h.side).toLowerCase()})`}</li>`).join("");
      html = win
        ? `<h3>🎉 You win! Nobody found you!</h3><p>You were <b>${Math.round((1 - visOf(S.me)) * 100)}% hidden</b> on the ${sideName(S.me.side).toLowerCase()}. Super sneaky ghost!</p>`
        : `<h3>😱 Boo! You were found!</h3><p>Peek-a-Boo found you after <b>${S.me.foundAfter} seconds</b>.</p><p>Try painting yourself to match better (🎯 Copy a color helps!), paint over your eyes, or take off your hat!</p>`;
      html += `<ul class="list">${others}</ul>`;
    } else {
      const found = S.hiders.filter((h) => h.found).length;
      if (win) save.wins.seek++;
      const hidden = S.hiders.filter((h) => !h.found).map((h) => `<li>🤫 ${h.name} was on the ${sideName(h.side).toLowerCase()}</li>`).join("");
      html = win
        ? `<h3>🎉 You found everyone!</h3><p>You found all ${S.hiders.length} ghosts in <b>${S.seekTook} seconds</b>. Great seeking!</p>`
        : `<h3>⏰ Time's up!</h3><p>You found <b>${found} of ${S.hiders.length}</b> ghosts. The others were really good at hiding!</p><ul class="list">${hidden}</ul>`;
    }
    store();
    html += `<div class="btns"><button type="button" id="againBtn">Play again 🔁</button><button type="button" class="alt" id="peekBtn">👀 Look around</button><button type="button" class="alt" id="changeBtn">Change things ⚙️</button></div>`;
    o.innerHTML = `<div class="box">${html}</div>`;
    o.hidden = false;
    $("againBtn").onclick = startRound;
    $("changeBtn").onclick = showSetup;
    $("peekBtn").onclick = () => { // close the box to see where everyone hid
      o.hidden = true;
      S.hiders.forEach((h) => { if (!h.found) { h.alpha = 1; h.surprised = true; } });
      S.mapKey = ""; updateMap();
      msg("👀 Spin around to see where everyone was hiding!");
      $("readyBtn").hidden = true; $("hintBtn").hidden = true;
      if (!$("againBtn2")) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "pill go"; b.id = "againBtn2"; b.textContent = "Play again 🔁";
        b.onclick = startRound;
        (S.mode === "hide" ? $("hideControls") : $("seekControls")).appendChild(b);
      }
    };
    $("hintBtn").disabled = true; $("readyBtn").disabled = true;
  }

  // ---------- Drawing the game ----------
  function drawBubble(c, b) {
    const x = b.at.x, y = b.at.y - (b.at.skin ? 40 : 0);
    c.font = `bold ${b.small ? 13 : 16}px system-ui, sans-serif`;
    const w = c.measureText(b.text).width + 18, h = b.small ? 22 : 28;
    const bx = clamp(x - w / 2, 4, W - w - 4), by = clamp(y - h, 4, H - h - 4);
    c.globalAlpha = 0.95; roundRect(c, bx, by, w, h, 10); c.fillStyle = "#ffffff"; c.fill();
    c.globalAlpha = 1; c.strokeStyle = "#2a1f3d"; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = "#2a1f3d"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(b.text, bx + w / 2, by + h / 2 + 1);
  }
  function render() {
    const c = ctx;
    if (!S) return;
    c.clearRect(0, 0, W, H);
    c.drawImage(BG[S.view].cv, 0, 0);
    const sk = S.seeker, here = (g) => g.side === S.view;
    if (sk && here(sk) && S.phase === "seek") { // Peek-a-Boo's flashlight
      const R = DIFF[S.diff].R;
      const g = c.createRadialGradient(sk.x, sk.y, 10, sk.x, sk.y, R);
      g.addColorStop(0, "rgba(255,250,200,0.35)"); g.addColorStop(1, "rgba(255,250,200,0)");
      c.fillStyle = g; c.beginPath(); c.arc(sk.x, sk.y, R, 0, Math.PI * 2); c.fill();
    }
    S.hiders.filter((h) => here(h) && !h.found).sort((a, b) => a.y - b.y).forEach((h) => drawGhost(c, h, now));
    if (S.me && here(S.me) && S.flashUntil > now) { // sparkle when you paint while Peek-a-Boo is looking
      for (let i = 0; i < 5; i++) {
        const a = now * 4 + i * 1.26;
        star(c, S.me.x + Math.cos(a) * 30, S.me.y + Math.sin(a) * 30, 5, "#fff6a0");
      }
    }
    if (S.ring && S.ring.until > now && here(S.ring)) { // hint circle
      c.save(); c.strokeStyle = "#ffd257"; c.lineWidth = 5; c.setLineDash([12, 8]); c.lineDashOffset = -now * 30;
      c.beginPath(); c.arc(S.ring.x, S.ring.y, 75, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    S.hiders.filter((h) => here(h) && h.found).forEach((h) => drawGhost(c, h, now));
    if (sk && here(sk)) {
      drawGhost(c, sk, now);
      emoji(c, "🔍", sk.x + 24, sk.y + 6, 24);
      if (S.phase === "hide") { const n = Math.ceil(S.t); drawBubble(c, { text: n > 0 ? `${n}...` : "Ready!", at: sk }); }
    }
    if (S.me && !S.me.found && here(S.me)) { // "you" label
      c.font = "bold 13px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "bottom";
      c.lineWidth = 3; c.strokeStyle = "rgba(30,20,50,0.8)"; c.fillStyle = "#ffffff";
      const ty = S.me.y - 34 - (S.me.acc === "hat" || S.me.acc === "crown" ? 12 : 0);
      c.strokeText("you", S.me.x, ty); c.fillText("you", S.me.x, ty);
    }
    S.bubbles = S.bubbles.filter((b) => b.until > now);
    S.bubbles.filter((b) => (b.at.side || b.side) === S.view).forEach((b) => drawBubble(c, b));
  }
  function updateTimer() {
    if (!S || S.phase === "over" || S.phase === "count") { $("timer").hidden = true; return; }
    const sec = Math.max(0, Math.ceil(S.t));
    if (sec !== S.lastSec) {
      S.lastSec = sec;
      $("timer").hidden = false;
      $("timer").textContent = `⏱️ ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
      $("timer").classList.toggle("low", sec <= 10);
    }
  }

  function step(dt) {
    now += dt;
    if (!S || $("game").hidden) return;
    if (S.mode === "hide") updateHide(dt); else updateSeek(dt);
    if (!S) return;
    updateTimer(); updateMap();
  }
  let last = performance.now();
  function frame(ts) {
    step(Math.min(0.05, (ts - last) / 1000));
    last = ts;
    if (S && !$("game").hidden) { render(); if (S.mode === "hide") drawPainter(); }
    requestAnimationFrame(frame);
  }

  // ---------- Tapping the room ----------
  cv.addEventListener("pointerdown", (e) => {
    if (!S || S.over || spinning) return;
    const r = cv.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
    if (S.mode === "hide") {
      const me = S.me;
      if (me.found || (S.phase !== "hide" && S.phase !== "seek")) return;
      if (me.side !== S.view) { me.side = S.view; me.x = clamp(x, 26, W - 26); me.y = H + 40; } // float over to this side
      me.tx = clamp(x, 26, W - 26); me.ty = clamp(y, 36, H - 30);
      if (S.phase === "seek" && !S.tips.move) { S.tips.move = true; msg("😬 Sneaking to a new spot! Peek-a-Boo can see moving ghosts easily."); }
    } else tapSeek(x, y);
  });
  $("readyBtn").onclick = () => { if (S && S.phase === "hide") S.t = Math.min(S.t, 3); $("readyBtn").disabled = true; };
  $("hintBtn").onclick = useHint;
  $("accBtn").onclick = () => {
    if (!S || !S.me || S.over || S.me.found) return;
    S.me.acc = S.me.acc === "none" ? save.acc : "none";
    updateAccBtn();
  };
  $("setupBtn").onclick = showSetup;

  // ---------- Setup screen ----------
  function makeSwatches(box, colors, getColor, onPick) {
    box.innerHTML = "";
    colors.forEach((col) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sw"; b.style.background = col; b.dataset.c = col; b.title = col;
      b.setAttribute("aria-label", `Color ${col}`);
      b.classList.toggle("on", getColor() === col);
      b.onclick = () => onPick(col);
      box.appendChild(b);
    });
  }
  function makeChoices(box, items, getVal, onPick) {
    box.innerHTML = "";
    items.forEach(([val, html]) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "choice"; b.innerHTML = html;
      b.setAttribute("aria-pressed", String(getVal() === val));
      b.onclick = () => { onPick(val); store(); buildSetup(); };
      box.appendChild(b);
    });
  }
  function buildSetup() {
    makeChoices($("roleChoices"), [
      ["hide", "🙈 Hider<small>Hide so Peek-a-Boo can't find you</small>"],
      ["seek", "🔍 Seeker<small>Find all the hiding ghosts</small>"],
    ], () => save.role, (v) => { save.role = v; });
    makeChoices($("diffChoices"), Object.entries(DIFF).map(([id, d]) => [id, `${d.e} ${d.label}<small>${d.info}</small>`]), () => save.diff, (v) => { save.diff = v; });
    makeChoices($("placeChoices"), [...PLACE_IDS.map((id) => [id, `${PLACES[id].icon} ${PLACES[id].name}`]), ["mixed", "🌀 Mixed-up room<small>Some sides swapped!</small>"], ["random", "🎲 Surprise me<small>Lots of mixed-up rooms</small>"]],
      () => save.place, (v) => { save.place = v; });
    makeChoices($("accChoices"), ACCS.map((a) => [a.id, a.e ? `${a.e} ${a.name}` : "🚫 Nothing"]), () => save.acc, (v) => { save.acc = v; });
    $("nameInput").value = save.name;
    $("wins").textContent = `🏆 Wins: hider ${save.wins.hide} · seeker ${save.wins.seek}`;
  }
  $("nameInput").addEventListener("input", (e) => { save.name = e.target.value.trim(); store(); });
  $("startBtn").onclick = startRound;

  function showSetup() {
    S = null;
    $("game").hidden = true; $("setup").hidden = false; $("setupBtn").hidden = true; $("timer").hidden = true;
    $("phase").textContent = "";
    buildSetup();
  }

  showSetup();
  requestAnimationFrame(frame);
})();
