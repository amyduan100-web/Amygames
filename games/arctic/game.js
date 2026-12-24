// Lost in the Arctic: a HARD survival game by Amy.
// Your plane crashed on the frozen Arctic coast. Stay warm, find food and water, build an igloo,
// watch out for polar bears, thin ice and blizzards, and have your signal fire burning when the rescue plane comes.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const canvas = $("game");
  const ctx = canvas.getContext("2d");
  const SAVE_KEY = "amygames.arctic.save";

  // ---------- Settings ----------
  const WW = 3000, WH = 2200;            // the world
  const DAY = 150, NIGHT_AT = 100;       // a day is 150 seconds, night starts at 100
  const SPEED = 150;
  const REACH = 70;                      // how close you have to be to use something
  const FIRST_PLANE = 4;                 // the rescue plane first comes on day 4
  const coastX = (y) => 1900 + 110 * Math.sin(y / 320) + 50 * Math.sin(y / 97);
  const OCEAN_X = 2850;                  // past here it's open sea

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  const ITEMS = {
    wood:   { e: "🪵", name: "Wood" },
    stone:  { e: "🪨", name: "Stone" },
    willow: { e: "🌿", name: "Green willow branch" },
    snow:   { e: "🧊", name: "Snow block" },
    fur:    { e: "🧶", name: "Fur" },
    fish:   { e: "🐟", name: "Raw fish", eat: true },
    meat:   { e: "🥩", name: "Raw meat", eat: true },
    cfish:  { e: "🍣", name: "Cooked fish", eat: true },
    cmeat:  { e: "🍖", name: "Cooked meat", eat: true },
    can:    { e: "🥫", name: "Can of beans", eat: true },
    water:  { e: "💧", name: "Melted water", eat: true },
    match:  { e: "🔥", name: "Matches" },
    flint:  { e: "💎", name: "Flint stone" },
    torch:  { e: "🔦", name: "Torch" },
  };
  const TOOLS = { saw: ["🪚", "Snow saw"], pot: ["🍳", "Metal pot"], line: ["🧵", "Fishing line"], rod: ["🎣", "Fishing rod"], spear: ["🔱", "Spear"], striker: ["⚡", "Fire striker"] };
  const RECIPES = [
    { id: "fire",    e: "🔥", name: "Campfire", need: { wood: 3, stone: 3 }, light: true, desc: "Warms you up fast. Melt snow and cook food on it. Keep adding wood!" },
    { id: "igloo",   e: "🏠", name: "Igloo", need: { snow: 10 }, desc: "Snow blocks the wind. Inside, you stay warm and can sleep at night." },
    { id: "spear",   e: "🔱", name: "Spear", need: { wood: 2, stone: 1 }, tool: true, desc: "Hunt arctic hares and poke polar bears so they run away." },
    { id: "rod",     e: "🎣", name: "Fishing rod", need: { wood: 1 }, needTool: "line", tool: true, desc: "Catch fish in the holes in the sea ice." },
    { id: "torch",   e: "🔦", name: "Torch", need: { wood: 2 }, desc: "Light it at a fire. Polar bears are scared of fire, and it lights up the night." },
    { id: "mittens", e: "🧤", name: "Fur mittens", need: { fur: 2 }, clothes: true, desc: "Warmer hands! You get cold more slowly." },
    { id: "hat",     e: "🧢", name: "Fur hat", need: { fur: 2 }, clothes: true, desc: "Lots of body heat escapes from your head!" },
    { id: "striker", e: "⚡", name: "Fire striker", need: { flint: 1, stone: 1 }, tool: true, desc: "Strike flint on stone to make sparks. Light fires without matches, forever!" },
    { id: "signal",  e: "📣", name: "Signal fire", need: { wood: 5, willow: 3 }, desc: "A big pile with green branches. When it burns it makes tall smoke the rescue plane can see!" },
  ];
  const FACTS = [
    "In the Arctic winter, the sun doesn't rise for weeks. People call it the polar night.",
    "Eating snow makes your body colder. It's safer to melt it first!",
    "Polar bears can smell a seal from more than a kilometer away.",
    "Polar bears are the biggest meat-eating animals that live on land.",
    "Cold water takes heat away from your body about 25 times faster than cold air.",
    "Inside an igloo it can be about 20°C warmer than outside, because snow is full of tiny pockets of air that hold heat in.",
    "Arctic hares turn white in winter so they blend in with the snow.",
    "The northern lights happen when tiny bits from the sun crash into the air high above the Earth and make it glow.",
    "Arctic foxes follow polar bears to eat their leftovers!",
    "Ringed seals make breathing holes in the ice and keep them open all winter.",
  ];

  // ---------- The world (always the same, so your saved game fits) ----------
  const isLand = (x, y) => x < coastX(y);
  let NODES = [], HOLES = [], THIN = [], DOTS = [], CRACKS = [], WRECK = { x: 700, y: 1100 };
  function makeWorld() {
    const r = seeded(4242);
    NODES = []; HOLES = []; THIN = []; DOTS = []; CRACKS = [];
    const free = (x, y, gap) => ![...NODES, ...HOLES].some((n) => Math.hypot(n.x - x, n.y - y) < gap) && Math.hypot(x - WRECK.x, y - WRECK.y) > 160;
    for (let i = 0, t = 0; i < 46 && t < 4000; t++) { const x = 80 + r() * 1800, y = 80 + r() * (WH - 160); if (isLand(x - 80, y) && free(x, y, 120)) { NODES.push({ type: "rock", x, y, left: 3, flint: r() < 0.1 }); i++; } }
    for (let i = 0, t = 0; i < 26 && t < 4000; t++) { const y = 80 + r() * (WH - 160), x = coastX(y) - 20 - r() * 70; if (free(x, y, 140)) { NODES.push({ type: "wood", x, y, left: 3 }); i++; } }
    for (let i = 0, t = 0; i < 14 && t < 4000; t++) { const x = 100 + r() * 1700, y = 80 + r() * (WH - 160); if (isLand(x - 60, y) && free(x, y, 160)) { NODES.push({ type: "wood", x, y, left: 2 }); i++; } }
    for (let i = 0, t = 0; i < 30 && t < 4000; t++) { const x = 100 + r() * 1650, y = 900 + r() * (WH - 980); if (isLand(x + 60, y) && free(x, y, 130)) { NODES.push({ type: "willow", x, y, left: 2 }); i++; } }
    for (let i = 0, t = 0; i < 12 && t < 4000; t++) { const y = 140 + r() * (WH - 280), x = coastX(y) + 160 + r() * (OCEAN_X - coastX(y) - 260); if (free(x, y, 260)) { HOLES.push({ x, y, r: 26 + r() * 26 }); i++; } }
    // Some holes have a thin, cracked patch next to them (so be careful where you stand to fish)
    HOLES.forEach((h, i) => { if (i % 3 === 0) { const a = r() * Math.PI * 2; THIN.push({ x: h.x + Math.cos(a) * (h.r + 60), y: h.y + Math.sin(a) * (h.r + 60), r: 42 }); } });
    for (let i = 0; i < 7; i++) { const y = 140 + r() * (WH - 280), x = coastX(y) + 120 + r() * (OCEAN_X - coastX(y) - 200); THIN.push({ x, y, r: 50 + r() * 40 }); }
    for (let i = 0; i < 700; i++) DOTS.push({ x: r() * WW, y: r() * WH, s: 1 + r() * 2 });
    for (let i = 0; i < 60; i++) { const y = r() * WH, x = coastX(y) + 40 + r() * (OCEAN_X - coastX(y)); CRACKS.push({ x, y, a: r() * Math.PI, l: 40 + r() * 90 }); }
  }
  makeWorld();
  const START_LEFT = NODES.map((n) => n.left); // how much is in each pile at the very start

  // ---------- Game state ----------
  let S = null;          // everything that gets saved
  let state = "start";   // start | play | pop | over
  let P = { x: 760, y: 1180, face: 1 };
  let target = null, goal = null;
  let hares = [], seals = [], bears = [], fx = [], prints = [];
  let blizzard = null, plane = null, thinT = 0, warned = {}, lastSafe = { x: 760, y: 1180 };
  let W = 0, H = 0, cam = { x: 0, y: 0 };
  const keys = new Set();

  function freshSave() {
    return {
      v: 1, day: 1, clock: 12, px: 760, py: 1180,
      st: { health: 100, warmth: 85, food: 70, water: 60, energy: 90 },
      inv: { wood: 0, stone: 0, willow: 0, snow: 0, fur: 0, fish: 0, meat: 0, cfish: 0, cmeat: 0, can: 0, water: 0, match: 0, flint: 0, torch: 0 },
      tools: {}, clothes: 0, looted: false, torchT: 0, wet: 0,
      nodes: START_LEFT.slice(), flints: [], fires: [], igloos: [], nextPlane: FIRST_PLANE, best: 0,
    };
  }
  function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.v === 1 ? s : null; } catch (e) { return null; } }
  function checkpoint() {
    S.px = P.x; S.py = P.y;
    S.nodes = NODES.map((n) => n.left);
    S.flints = NODES.map((n, i) => (n.gotFlint ? i : -1)).filter((i) => i >= 0);
    S.best = Math.max(S.best || 0, S.day);
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* ok */ }
  }
  function startFrom(save) {
    S = JSON.parse(JSON.stringify(save));
    NODES.forEach((n, i) => { n.left = S.nodes[i]; n.gotFlint = (S.flints || []).includes(i); });
    P = { x: S.px, y: S.py, face: 1 };
    lastSafe = { x: P.x, y: P.y };
    target = null; goal = null; fx = []; prints = []; blizzard = null; plane = null; thinT = 0; warned = {};
    spawnAnimals();
    state = "play";
    $("startScreen").hidden = true; $("pop").hidden = true;
    $("hud").hidden = false; $("bottom").hidden = false;
    renderInv(); hud();
  }

  // ---------- Animals ----------
  function spawnAnimals() {
    hares = []; seals = []; bears = [];
    for (let i = 0; i < 9; i++) { const y = rand(100, WH - 100), x = rand(100, coastX(y) - 120); hares.push({ x, y, vx: 0, vy: 0, t: 0, flee: 0 }); }
    HOLES.slice(0, 7).forEach((h) => seals.push({ x: h.x + h.r + 18, y: h.y + 6, hole: h }));
    const nBears = S.day >= 5 ? 2 : S.day >= 2 ? 1 : 0;
    for (let i = 0; i < nBears; i++) addBear();
  }
  function addBear() {
    const y = rand(200, WH - 200);
    bears.push({ x: OCEAN_X - 60, y, vx: 0, vy: 0, t: 0, mode: "wander", scared: 0, cool: 0, stare: 0 });
  }

  // ---------- Messages ----------
  let bannerT = 0;
  function say(text, warn, secs) {
    const b = $("banner");
    b.innerHTML = text;
    b.classList.toggle("warn", !!warn);
    b.classList.remove("off");
    bannerT = secs || 4;
  }
  function popup(o) {
    state = "pop";
    keys.clear(); target = null; goal = null;
    $("popArt").innerHTML = o.art || "";
    $("popTitle").innerHTML = o.title || "";
    $("popBody").innerHTML = o.html || "";
    const box = $("popBtns"); box.innerHTML = "";
    (o.buttons || [{ label: "OK" }]).forEach((b) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "pbtn " + (b.cls || ""); el.innerHTML = b.label; el.disabled = !!b.disabled;
      el.onclick = () => { if (!b.keep) closePop(); if (b.fn) b.fn(); };
      box.appendChild(el);
    });
    $("pop").hidden = false;
  }
  function closePop() { $("pop").hidden = true; if (state === "pop") state = "play"; renderInv(); hud(); }

  // ---------- Time and weather ----------
  const isNight = () => S.clock >= NIGHT_AT;
  function darkness() {
    const c = S.clock;
    if (c < 6) return 0.75 * (1 - c / 6);
    if (c < NIGHT_AT - 12) return 0;
    if (c < NIGHT_AT + 6) return ((c - (NIGHT_AT - 12)) / 18) * 0.75;
    if (c > DAY - 6) return 0.75;
    return 0.75;
  }
  function airTemp() {
    let t = isNight() ? -30 : -18;
    if (blizzard && blizzard.on) t = -40;
    return t;
  }
  const nearFire = (x, y, r = 115) => S.fires.some((f) => f.fuel > 0 && Math.hypot(f.x - x, f.y - y) < r);
  const inIgloo = () => S.igloos.some((g) => Math.hypot(g.x - P.x, g.y - P.y) < 42);
  const torchLit = () => S.torchT > 0;

  // ---------- Each frame ----------
  function update(dt) {
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $("banner").classList.add("off"); }
    S.clock += dt;
    if (S.clock >= DAY) newDay(false);
    const st = S.st;

    // Moving
    let vx = 0, vy = 0;
    if (keys.has("l")) vx -= 1; if (keys.has("r")) vx += 1; if (keys.has("u")) vy -= 1; if (keys.has("d")) vy += 1;
    if (vx || vy) { target = null; goal = null; }
    else if (target) {
      const dx = target.x - P.x, dy = target.y - P.y, d = Math.hypot(dx, dy);
      const stopAt = goal ? REACH - 12 : 4;
      if (d > stopAt) { vx = dx / d; vy = dy / d; } else { target = null; if (goal) { const g = goal; goal = null; interact(g); } }
    }
    const len = Math.hypot(vx, vy) || 1;
    let sp = SPEED * (st.warmth < 25 ? 0.72 : 1) * (st.energy < 15 ? 0.7 : 1) * (S.wet > 0 ? 0.85 : 1);
    if (vx || vy) {
      P.x = clamp(P.x + (vx / len) * sp * dt, 20, WW - 20);
      P.y = clamp(P.y + (vy / len) * sp * dt, 20, WH - 20);
      if (vx) P.face = vx > 0 ? 1 : -1;
      if (!prints.length || Math.hypot(prints[prints.length - 1].x - P.x, prints[prints.length - 1].y - P.y) > 26) prints.push({ x: P.x, y: P.y + 14, t: 25 });
    }
    prints.forEach((p) => { p.t -= dt; }); prints = prints.filter((p) => p.t > 0);

    // Water and thin ice
    const inWater = P.x > OCEAN_X || HOLES.some((h) => Math.hypot(h.x - P.x, h.y - P.y) < h.r);
    if (inWater) fallIn();
    else {
      const onThin = THIN.some((t) => Math.hypot(t.x - P.x, t.y - P.y) < t.r);
      if (onThin) {
        thinT += dt;
        if (thinT > 0.35 && !warned.thin) { warned.thin = true; say("😨 <b>CRACK!</b> This ice is thin! Get off it, quick!", true, 3); }
        if (thinT > 1.3) fallIn();
      } else { thinT = 0; warned.thin = false; lastSafe = { x: P.x, y: P.y }; }
    }

    // Body heat
    const fire = nearFire(P.x, P.y);
    const igloo = inIgloo();
    let loss = (Math.abs(airTemp()) / 30) * 0.95 * (1 - 0.18 * S.clothes) * (blizzard && blizzard.on ? 1.6 : 1);
    if (S.wet > 0) { S.wet -= dt; loss *= 3; }
    if (igloo) loss *= 0.12;
    if (fire) st.warmth = Math.min(100, st.warmth + (S.wet > 0 ? 3 : 5) * dt);
    else st.warmth = Math.max(0, st.warmth - loss * dt);
    if (fire && S.wet > 0) S.wet -= dt * 2; // dry off by the fire
    st.food = Math.max(0, st.food - 0.22 * dt);
    st.water = Math.max(0, st.water - 0.36 * dt);
    st.energy = Math.max(0, st.energy - 0.12 * dt);
    let hurt = 0;
    if (st.warmth < 12) hurt += 1.1;
    if (st.food <= 0) hurt += 0.3;
    if (st.water <= 0) hurt += 0.6;
    if (st.energy <= 0) hurt += 0.3;
    if (hurt) st.health = Math.max(0, st.health - hurt * dt);
    else if (st.warmth > 45 && st.food > 35 && st.water > 35) st.health = Math.min(100, st.health + 0.35 * dt);
    if (st.warmth < 25 && !warned.cold) { warned.cold = true; say("🥶 You're freezing! Your hands are shaking. Get to a 🔥 fire or into your 🏠 igloo!", true, 4); }
    if (st.warmth > 40) warned.cold = false;
    if (st.water < 15 && !warned.water) { warned.water = true; say("💧 You're so thirsty! Melt snow on a fire with the pot, or eat a little snow.", true, 4); }
    if (st.water > 30) warned.water = false;
    if (st.food < 15 && !warned.food) { warned.food = true; say("🍖 Your tummy is rumbling! Find food: fish in the ice holes 🎣 or hunt hares 🐇.", true, 4); }
    if (st.food > 30) warned.food = false;
    if (S.torchT > 0) { S.torchT -= dt; if (S.torchT <= 0) say("🔦 Your torch burned out."); }

    // Fires burn down
    S.fires.forEach((f) => {
      if (f.fuel <= 0) return;
      f.fuel -= dt * (f.signal ? 1.4 : 1.1) * (blizzard && blizzard.on ? 1.5 : 1);
      if (f.fuel <= 0) { f.fuel = 0; if (Math.hypot(f.x - P.x, f.y - P.y) < 500) say(f.signal ? "📣 Your signal fire went out." : "🔥 A fire went out. Add wood next time before it's gone!"); }
    });

    updateAnimals(dt);
    updateWeather(dt);
    updatePlane(dt);

    if (st.health <= 0) die(st.warmth < 12 ? "cold" : st.water <= 0 ? "water" : st.food <= 0 ? "food" : "tired");
  }

  function fallIn() {
    if (S.wet > 30) { P.x = lastSafe.x; P.y = lastSafe.y; return; }
    S.wet = 45;
    S.st.warmth = Math.max(0, S.st.warmth - 35);
    S.st.health = Math.max(0, S.st.health - 8);
    P.x = lastSafe.x; P.y = lastSafe.y; target = null; goal = null; thinT = 0;
    for (let i = 0; i < 16; i++) fx.push({ x: P.x + rand(-20, 20), y: P.y + rand(-10, 10), vx: rand(-60, 60), vy: rand(-90, -20), t: 0.8, c: "#7fc6ff" });
    say("💦 <b>SPLASH!</b> You fell into the freezing water and climbed out soaking wet! You'll get cold 3 times faster until you dry off by a 🔥 fire!", true, 5);
    if (!warned.waterFact) { warned.waterFact = true; setTimeout(() => say("💡 Real fact: cold water takes heat from your body about 25 times faster than cold air!", false, 5), 5200); }
  }

  function updateAnimals(dt) {
    // Hares hop around, and run away if you come close
    hares.forEach((h) => {
      const d = dist(h, P);
      h.t -= dt;
      if (d < 150 && h.flee <= 0) { h.flee = 1.6; const a = Math.atan2(h.y - P.y, h.x - P.x) + rand(-0.6, 0.6); h.vx = Math.cos(a) * 230; h.vy = Math.sin(a) * 230; }
      if (h.flee > 0) h.flee -= dt;
      else if (h.t <= 0) { h.t = rand(1, 3); const a = rand(0, Math.PI * 2), s = Math.random() < 0.4 ? 0 : 40; h.vx = Math.cos(a) * s; h.vy = Math.sin(a) * s; }
      h.x = clamp(h.x + h.vx * dt, 40, coastX(h.y) - 40);
      h.y = clamp(h.y + h.vy * dt, 40, WH - 40);
    });
    // Polar bears
    bears.forEach((b) => {
      const d = dist(b, P);
      b.cool -= dt;
      if (b.scared > 0) {
        b.scared -= dt;
        const a = Math.atan2(b.y - P.y, b.x - P.x);
        b.x += Math.cos(a) * 140 * dt; b.y += Math.sin(a) * 140 * dt;
        if (b.scared <= 0) b.mode = "wander";
      } else {
        const safe = nearFire(P.x, P.y, 140) || torchLit() || inIgloo();
        if (b.mode === "wander") {
          b.t -= dt;
          if (b.t <= 0) { b.t = rand(2, 5); const a = rand(0, Math.PI * 2); b.vx = Math.cos(a) * 35; b.vy = Math.sin(a) * 35; }
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (d < 430 && !safe) {
            b.mode = "chase";
            if (!warned.bear) { warned.bear = true; say("🐻‍❄️ <b>A polar bear smelled you!</b> Run to a 🔥 fire, light a 🔦 torch, or poke it with your 🔱 spear!", true, 5); }
          }
        } else if (b.mode === "chase") {
          const a = Math.atan2(P.y - b.y, P.x - b.x);
          if (safe && d < 260) {
            // Bears are scared of fire. It stares... then leaves.
            b.stare += dt;
            if (b.stare > 2.5) { b.stare = 0; b.scared = 14; say("🐻‍❄️🔥 The polar bear is scared of the fire! It's going away."); }
          } else {
            const spd = d < 200 ? 135 : 100;
            b.x += Math.cos(a) * spd * dt; b.y += Math.sin(a) * spd * dt;
          }
          if (d > 700) b.mode = "wander";
          if (d < 40 && b.cool <= 0 && !safe) {
            b.cool = 2;
            S.st.health = Math.max(0, S.st.health - 28);
            const k = Math.atan2(P.y - b.y, P.x - b.x);
            P.x = clamp(P.x + Math.cos(k) * 60, 20, WW - 20); P.y = clamp(P.y + Math.sin(k) * 60, 20, WH - 20);
            say("💥 <b>OUCH!</b> The polar bear hit you with its giant paw! ❤️ -28", true, 3);
            if (S.st.health <= 0) die("bear");
            if (Math.random() < 0.4) b.scared = 10;
          }
        }
      }
      b.x = clamp(b.x, 30, WW - 30); b.y = clamp(b.y, 30, WH - 30);
    });
    fx.forEach((f) => { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 120 * dt; });
    fx = fx.filter((f) => f.t > 0);
  }

  function updateWeather(dt) {
    if (!blizzard && S.day >= 2 && S.clock > 15 && S.clock < DAY - 60 && !warned["bliz" + S.day]) {
      warned["bliz" + S.day] = true;
      if (Math.random() < 0.55) {
        blizzard = { at: S.clock + 12, end: S.clock + 12 + rand(35, 55), on: false };
        say("🌨️ <b>A blizzard is coming!</b> The wind is getting stronger. Get to your 🏠 igloo or a 🔥 fire!", true, 5);
      }
    }
    if (blizzard) {
      if (!blizzard.on && S.clock >= blizzard.at) { blizzard.on = true; say("🌨️💨 <b>BLIZZARD!</b> It's -40°C with icy wind. You can hardly see!", true, 4); }
      if (S.clock >= blizzard.end || S.clock < blizzard.at - 20) { blizzard = null; say("🌤️ The blizzard is over. Phew!"); }
    }
  }

  // ---------- The rescue plane ----------
  function updatePlane(dt) {
    if (S.day < S.nextPlane) return;
    if (!plane && S.day === S.nextPlane && !warned["plane" + S.day]) {
      warned["plane" + S.day] = true;
      plane = { at: rand(35, 75), state: "wait", x: 0 };
    }
    if (!plane) return;
    if (plane.state === "wait" && S.clock >= plane.at - 15) {
      plane.state = "hear";
      say("🛩️ <b>You hear a plane engine far away!</b> Light your 📣 signal fire NOW!", true, 6);
    }
    if (plane.state === "hear" && S.clock >= plane.at) { plane.state = "fly"; plane.x = -0.2; }
    if (plane.state === "fly") {
      plane.x += dt / 8;
      // While it's flying over, the pilots can see your smoke
      if (!plane.saw && plane.x > 0 && plane.x < 1 && S.fires.some((f) => f.signal && f.fuel > 0)) {
        plane.saw = true; setTimeout(win, 2500); say("✈️💚 <b>The plane turned around! It saw your smoke!</b>", false, 5);
      }
      if (plane.x > 1.2) {
        plane.state = "gone";
        if (!plane.saw) {
          S.nextPlane = S.day + 2;
          say(`😢 The plane flew away. It didn't see you... Another plane will come on <b>day ${S.nextPlane}</b>. Get your 📣 signal fire ready!`, true, 7);
        }
      }
    }
  }

  function newDay(slept) {
    S.day += 1;
    S.clock = slept ? 8 : 0;
    blizzard = null; plane = null;
    // Some things grow back
    NODES.forEach((n) => { if (n.type === "willow" && n.left < 2 && Math.random() < 0.5) n.left++; });
    if (S.day === 2 || S.day === 5) addBear();
    S.nodes = NODES.map((n) => n.left);
    if (S.day === S.nextPlane) setTimeout(() => say(`☀️ Day ${S.day}. Today the rescue plane might fly over! Listen for its engine... 🛩️`, false, 6), 300);
    else say(`☀️ Good morning! Day ${S.day}. ${S.nextPlane > S.day ? `The rescue plane comes on day ${S.nextPlane}.` : ""}`);
    checkpoint();
  }

  // ---------- Doing things ----------
  function nearest() {
    const list = [];
    if (!S.looted) list.push({ kind: "wreck", x: WRECK.x, y: WRECK.y });
    S.fires.forEach((f, i) => list.push({ kind: "fire", i, x: f.x, y: f.y }));
    S.igloos.forEach((g, i) => list.push({ kind: "igloo", i, x: g.x, y: g.y }));
    NODES.forEach((n, i) => { if (n.left > 0) list.push({ kind: n.type, i, x: n.x, y: n.y }); });
    HOLES.forEach((h, i) => list.push({ kind: "hole", i, x: h.x, y: h.y, r: h.r }));
    hares.forEach((h, i) => list.push({ kind: "hare", i, x: h.x, y: h.y, ref: h }));
    bears.forEach((b, i) => list.push({ kind: "bear", i, x: b.x, y: b.y, ref: b }));
    let best = null, bd = Infinity;
    list.forEach((o) => { const d = Math.hypot(o.x - P.x, o.y - P.y) - (o.r || 0) - (o.kind === "bear" ? 20 : 0); if (d < REACH && d < bd) { bd = d; best = o; } });
    return best;
  }
  function actionLabel() {
    const o = nearest();
    if (!o) return isLand(P.x, P.y) ? (S.tools.saw ? ["🧊", "Cut snow"] : ["❄️", "Snow"]) : ["✋", "Nothing"];
    return { wreck: ["✈️", "Search"], fire: ["🔥", "Fire"], igloo: ["🏠", "Igloo"], rock: ["🪨", "Take"], wood: ["🪵", "Take"], willow: ["🌿", "Take"], hole: ["🎣", "Fish"], hare: ["🔱", "Hunt"], bear: ["🔱", "Poke!"] }[o.kind];
  }
  function act() {
    if (state !== "play") return;
    const o = nearest();
    if (o) { interact(o); return; }
    if (!isLand(P.x, P.y)) { say("You're on the sea ice. Nothing here!"); return; }
    if (!S.tools.saw) { say("❄️ Deep snow everywhere! With a 🪚 snow saw you could cut snow blocks. Maybe there's one in the plane?"); return; }
    S.inv.snow++; S.st.energy = Math.max(0, S.st.energy - 1.5);
    pop(P.x, P.y - 30, "+1 🧊");
    say(`🪚 You cut a snow block. (${S.inv.snow} 🧊) ${S.inv.snow < 10 ? `An igloo needs 10.` : "Enough for an igloo! Press 🛠️ Build."}`);
    renderInv();
  }
  function interact(o) {
    if (state !== "play") return;
    if (Math.hypot(o.x - P.x, o.y - P.y) - (o.r || 0) > REACH + 10) { target = { x: o.x, y: o.y }; goal = o; return; }
    const inv = S.inv;
    if (o.kind === "wreck") return searchWreck();
    if (o.kind === "rock" || o.kind === "wood" || o.kind === "willow") {
      const n = NODES[o.i];
      n.left--;
      if (o.kind === "rock") {
        if (n.flint && !n.gotFlint) { n.gotFlint = true; inv.flint++; pop(n.x, n.y - 30, "+1 💎"); say("💎 You found a piece of <b>flint</b>! Flint makes sparks when you strike it. You can build a ⚡ fire striker!"); }
        else { inv.stone++; pop(n.x, n.y - 30, "+1 🪨"); }
      } else if (o.kind === "wood") { inv.wood++; pop(n.x, n.y - 30, "+1 🪵"); if (!warned.drift) { warned.drift = true; say("🪵 Driftwood! No trees grow this far north, but the sea washes wood up on the beach."); } }
      else { inv.willow++; pop(n.x, n.y - 30, "+1 🌿"); if (!warned.willowFact) { warned.willowFact = true; say("🌿 Arctic willow! It's a real tree, but it only grows as tall as your ankle, because of the cold and wind."); } }
      S.st.energy = Math.max(0, S.st.energy - 0.6);
      renderInv(); return;
    }
    if (o.kind === "hole") return fishHere();
    if (o.kind === "hare") {
      if (!S.tools.spear) { say("🐇 An arctic hare! It's too fast to catch with your hands. Build a 🔱 spear."); return; }
      S.st.energy = Math.max(0, S.st.energy - 2);
      if (Math.random() < 0.5) {
        hares.splice(hares.indexOf(o.ref), 1);
        inv.meat++; inv.fur++;
        pop(o.x, o.y - 20, "+🥩 +🧶");
        say("🔱 Got it! +1 🥩 raw meat and +1 🧶 fur. Cook the meat on a fire first!");
        setTimeout(() => { const y = rand(100, WH - 100); hares.push({ x: rand(80, coastX(y) - 150), y, vx: 0, vy: 0, t: 0, flee: 0 }); }, 30000);
      } else { o.ref.flee = 1.6; o.ref.vx = (o.ref.x - P.x) * 4; o.ref.vy = (o.ref.y - P.y) * 4; say("💨 Missed! The hare zoomed away. Sneak up and try again!"); }
      renderInv(); return;
    }
    if (o.kind === "bear") {
      if (!S.tools.spear) { say("😱 You have nothing to fight with! RUN to a fire!", true); return; }
      if (Math.random() < 0.65) { o.ref.scared = 18; o.ref.mode = "wander"; say("🔱 You poked the bear with your spear! It ran away. Phew! 😮‍💨"); }
      else say("😬 Missed! Try again or run!", true);
      return;
    }
    if (o.kind === "fire") return fireMenu(o.i);
    if (o.kind === "igloo") return iglooMenu();
  }

  function searchWreck() {
    S.looted = true;
    S.inv.can += 2; S.inv.match += 6;
    S.tools.saw = true; S.tools.pot = true; S.tools.line = true;
    S.clothes = Math.max(S.clothes, 1);
    popup({ art: "✈️🔦", title: "You searched the plane",
      html: `<p>You climb inside the broken plane and find:</p><div class="rows">` +
        [["🥫", "2 cans of beans", "Food!"], ["🔥", "6 matches", "To light fires. Don't waste them!"], ["🪚", "A snow saw", "Cut snow blocks for an igloo (press ✋ on the snow)."],
          ["🍳", "A metal pot", "Melt snow into water on a fire."], ["🧵", "Fishing line", "Make a 🎣 fishing rod with 1 wood."], ["🧣", "A warm scarf", "You get cold a little slower."]]
          .map(([e, b, s]) => `<div class="row"><span class="ico">${e}</span><span class="txt"><b>${b}</b><small>${s}</small></span></div>`).join("") +
        `</div><p>💡 First, find 🪵 wood (driftwood on the beach) and 🪨 stones, and build a 🔥 campfire!</p>`,
      buttons: [{ label: "Let's survive! 💪", cls: "green" }] });
  }

  function lightIt() {
    if (S.tools.striker) return "striker";
    if (S.inv.match > 0) { S.inv.match--; return "match"; }
    return null;
  }

  function fireMenu(i) {
    const f = S.fires[i], inv = S.inv, lit = f.fuel > 0;
    const rows = [];
    const row = (e, title, small, label, can, fn) => rows.push({ e, title, small, label, can, fn });
    // A new signal fire is a big pile, ready to light. After it burns out, you need 2 more wood to light it again.
    const needWood = f.signal && f.burned ? 2 : 0;
    const how = S.tools.striker ? "Use your ⚡ fire striker" : `Uses 1 match (you have ${inv.match})`;
    const woodText = needWood ? ` · It burned down, so it needs 2 🪵 more wood (you have ${inv.wood})` : "";
    if (!lit) row("🔥", f.signal ? (f.burned ? "Light the signal fire again" : "Light the signal fire") : "Light the fire", how + woodText, "Light", (S.tools.striker || inv.match > 0) && inv.wood >= needWood, () => {
      if (!lightIt()) return;
      inv.wood -= needWood;
      if (f.signal) f.burned = true;
      f.fuel = f.signal ? 70 : 50;
      say(f.signal ? "📣🔥 The signal fire is burning! Tall smoke goes up into the sky." : "🔥 The fire is burning!");
    });
    else row("🪵", "Add wood", `Fire: ${Math.round(f.fuel)}% · You have ${inv.wood} 🪵`, "Add", inv.wood > 0, () => { inv.wood--; f.fuel = Math.min(100, f.fuel + 30); say("🔥 Crackle crackle! The fire is bigger."); });
    if (!f.signal) {
      row("💧", "Melt snow", S.tools.pot ? "Fill the 🍳 pot with snow and melt it: +1 💧 water (uses some fire)" : "You need a pot", "Melt", lit && S.tools.pot, () => { inv.water++; f.fuel = Math.max(1, f.fuel - 8); say("💧 Sizzle... You melted snow into clean water. +1 💧"); });
      row("🍣", "Cook fish", `You have ${inv.fish} 🐟`, "Cook", lit && inv.fish > 0, () => { inv.fish--; inv.cfish++; f.fuel = Math.max(1, f.fuel - 5); say("🍣 Yum, cooked fish! It smells so good."); });
      row("🍖", "Cook meat", `You have ${inv.meat} 🥩`, "Cook", lit && inv.meat > 0, () => { inv.meat--; inv.cmeat++; f.fuel = Math.max(1, f.fuel - 5); say("🍖 Cooked meat! Lots of energy for staying warm."); });
      row("🔦", "Light a torch", `You have ${inv.torch} torches · burns for 1 minute`, "Light", lit && inv.torch > 0, () => { inv.torch--; S.torchT = 60; say("🔦 Your torch is burning! Polar bears won't come near you, and you can see at night."); });
    } else if (lit) row("📣", "Signal fire", `It's burning: ${Math.round(f.fuel)}% · The plane can see the smoke`, "OK", false, () => {});
    const html = `<div class="rows">${rows.map((r, k) => `<div class="row"><span class="ico">${r.e}</span><span class="txt"><b>${r.title}</b><small>${r.small}</small></span><button type="button" data-k="${k}" ${r.can ? "" : "disabled"}>${r.label}</button></div>`).join("")}</div>`;
    popup({ art: f.signal ? "📣🔥" : "🔥", title: f.signal ? "Your signal fire" : lit ? "Your campfire" : "Your campfire (it went out)", html, buttons: [{ label: "Done", cls: "quiet" }] });
    $("popBody").querySelectorAll("[data-k]").forEach((b) => { b.onclick = () => { rows[+b.dataset.k].fn(); renderInv(); hud(); fireMenu(i); }; });
  }

  function iglooMenu() {
    const night = S.clock >= NIGHT_AT - 10;
    const warmFire = S.igloos.some((g) => Math.hypot(g.x - P.x, g.y - P.y) < 60) && nearFire(P.x, P.y, 170);
    popup({ art: "🏠❄️", title: "Your igloo",
      html: `<p>Inside your igloo, the wind can't get you. You stay much warmer in here.</p><p class="fact">💡 ${FACTS[5]}</p>` +
        `<p>${night ? `It's night. Sleep until morning? ${warmFire ? "Your 🔥 fire outside keeps you cozy." : "⚠️ Without a 🔥 fire next to the igloo, you'll be chilly in the morning."} You'll be hungry and thirsty when you wake up.` : "You can only sleep at night. 🌙"}</p>`,
      buttons: [{ label: "😴 Sleep until morning", cls: "green", disabled: !night, fn: () => sleep(warmFire) }, { label: "Not now", cls: "quiet" }] });
  }
  function sleep(warmFire) {
    const st = S.st;
    st.food = Math.max(0, st.food - 18);
    st.water = Math.max(0, st.water - 22);
    st.energy = 100;
    st.warmth = warmFire ? Math.max(st.warmth, 75) : Math.max(15, st.warmth - 15);
    S.wet = 0;
    S.fires.forEach((f) => { f.fuel = Math.max(0, f.fuel - 60); });
    P.x = S.igloos[0] ? P.x : P.x;
    bears.forEach((b) => { b.mode = "wander"; b.x = OCEAN_X - 60; });
    newDay(true);
    if (st.food <= 0 || st.water <= 0) say("😩 You woke up very hungry and thirsty. Eat and drink something, quick!", true, 5);
  }

  // Ice fishing: wait for the bobber to dip, then click fast!
  function fishHere() {
    if (!S.tools.rod) { say(S.tools.line ? "🎣 A hole in the ice! Build a 🎣 fishing rod (1 wood + your fishing line)." : "🌊 A hole in the ice. Fish swim down there... you need a fishing rod."); return; }
    let bite = false, done = false;
    popup({ art: "🎣🕳️", title: "Ice fishing",
      html: `<p>Your line goes down into the dark water... Wait for the float to <b>dip</b>, then press <b>Pull!</b> fast!</p><div style="font-size:56px;text-align:center;margin:10px 0" id="bob">🎈</div><p id="fishSay" style="text-align:center;font-weight:800">Waiting...</p>`,
      buttons: [{ label: "🎣 Pull!", keep: true, fn: () => {
        if (done) return;
        done = true;
        if (bite) { S.inv.fish++; $("fishSay").textContent = "🐟 You caught an Arctic cod! +1 🐟"; $("bob").textContent = "🐟"; }
        else { $("fishSay").textContent = "Too early! The fish swam away. 🫧"; $("bob").textContent = "💨"; }
        S.st.energy = Math.max(0, S.st.energy - 1);
        setTimeout(closePop, 1100);
      } }, { label: "Stop", cls: "quiet", fn: () => { done = true; } }] });
    const wait = rand(1500, 4500);
    setTimeout(() => {
      if (done) return;
      bite = true; $("bob").textContent = "💦"; $("fishSay").textContent = "BITE! Pull NOW!";
      setTimeout(() => { if (!done) { bite = false; done = true; $("fishSay").textContent = "Too slow... the fish got away! 🐟💨"; $("bob").textContent = "🎈"; setTimeout(closePop, 1100); } }, 850);
    }, wait);
  }

  // ---------- Building ----------
  function craftMenu() {
    if (state !== "play") return;
    const inv = S.inv;
    const has = (r) => Object.entries(r.need).every(([k, n]) => inv[k] >= n) && (!r.needTool || S.tools[r.needTool]);
    const owned = (r) => (r.tool && S.tools[r.id]) || (r.clothes && S[r.id]);
    const html = `<p class="hint-small">Things you build like 🔥 and 🏠 go right where you're standing.</p><div class="rows">` + RECIPES.map((r, k) => {
      const need = Object.entries(r.need).map(([k2, n]) => `${ITEMS[k2].e}${inv[k2] >= n ? "" : "<b style='color:#d9473a'>"}${inv[k2]}/${n}${inv[k2] >= n ? "" : "</b>"}`).join(" ") + (r.needTool ? ` ${TOOLS[r.needTool][0]}${S.tools[r.needTool] ? "✓" : "✗"}` : "") + (r.light ? " + 🔥 match" : "");
      return `<div class="row"><span class="ico">${r.e}</span><span class="txt"><b>${r.name}</b><small>${r.desc}</small><br><small>Needs: ${need}</small></span><button type="button" data-r="${k}" ${has(r) && !owned(r) ? "" : "disabled"}>${owned(r) ? "✓ Have it" : "Build"}</button></div>`;
    }).join("") + `</div>`;
    popup({ art: "🛠️", title: "Build", html, buttons: [{ label: "Close", cls: "quiet" }] });
    $("popBody").querySelectorAll("[data-r]").forEach((b) => { b.onclick = () => build(RECIPES[+b.dataset.r]); });
  }
  function build(r) {
    const inv = S.inv;
    if (!Object.entries(r.need).every(([k, n]) => inv[k] >= n)) { closePop(); return; }
    const placed = ["fire", "igloo", "signal"].includes(r.id);
    if (placed && !isLand(P.x, P.y)) { say("You can't build that on the sea ice. Go back to land!"); closePop(); return; }
    if (placed && [...S.fires, ...S.igloos].some((o) => Math.hypot(o.x - P.x, o.y - P.y) < 60)) { say("Too close to something else! Take a few steps first."); closePop(); return; }
    if (r.light && !S.tools.striker && inv.match < 1) { say("You need a 🔥 match (or a ⚡ fire striker) to light it!"); closePop(); return; }
    Object.entries(r.need).forEach(([k, n]) => { inv[k] -= n; });
    if (r.id === "fire") { lightIt(); S.fires.push({ x: P.x, y: P.y + 30, fuel: 50, signal: false }); say("🔥 You built a campfire and lit it! Stand close to warm up. Click it to add wood, melt snow and cook."); }
    else if (r.id === "signal") { S.fires.push({ x: P.x, y: P.y + 30, fuel: 0, signal: true }); say("📣 You built a signal fire! It's not lit yet. When you hear the plane 🛩️, run here and light it!"); }
    else if (r.id === "igloo") { S.igloos.push({ x: P.x, y: P.y }); say("🏠 You built an igloo! Stand inside to stay warm. At night, click it to sleep."); }
    else if (r.id === "torch") { inv.torch++; say("🔦 You made a torch. Light it at a fire."); }
    else if (r.clothes) { S[r.id] = true; S.clothes++; say(`${r.e} You made ${r.name.toLowerCase()}! You'll stay warm longer.`); }
    else { S.tools[r.id] = true; say(`${r.e} You made a ${r.name.toLowerCase()}!`); }
    closePop(); renderInv();
  }

  // ---------- Eating and drinking ----------
  function use(k) {
    if (state !== "play") return;
    const st = S.st, inv = S.inv;
    if (k === "snoweat") {
      st.water = Math.min(100, st.water + 7); st.warmth = Math.max(0, st.warmth - 7);
      say("❄️ You ate some snow. +7 💧 but brrr, 🌡️ -7! Your body has to use its heat to melt it. Melting snow on a fire is better!");
      return renderInv();
    }
    if (!inv[k]) return;
    const eat = { can: [35, 0, "🥫 Beans! +35 🍖"], cfish: [30, 0, "🍣 Yummy cooked fish! +30 🍖"], cmeat: [42, 0, "🍖 Cooked meat! +42 🍖"], water: [0, 35, "💧 Ahh, water! +35 💧"],
      fish: [12, 0, ""], meat: [15, 0, ""] }[k];
    if (!eat) return;
    inv[k]--;
    st.food = Math.min(100, st.food + eat[0]); st.water = Math.min(100, st.water + eat[1]);
    if (k === "fish" || k === "meat") {
      if (Math.random() < 0.5) { st.health = Math.max(0, st.health - 15); say("🤢 Yuck! Raw food made your tummy hurt. ❤️ -15. Cook it on a fire next time!", true); }
      else say(`😬 You ate it raw... +${eat[0]} 🍖. Cooking it on a fire is safer!`);
    } else say(eat[2]);
    renderInv(); hud();
  }

  // ---------- Winning and losing ----------
  function die(why) {
    if (state === "over") return;
    state = "over";
    const text = { cold: "You got too cold. 🥶 In the Arctic, staying warm is the most important thing of all.", water: "You were too thirsty. 💧 Melt snow on a fire to make water.", food: "You were too hungry. 🍖 Fish 🎣 and hares 🐇 are food!", tired: "You were too tired. ⚡ Sleep in your igloo at night.", bear: "The polar bear got you! 🐻‍❄️ Bears are scared of fire. Stay near your 🔥 or carry a 🔦 torch." }[why];
    const save = loadSave();
    popup({ art: "💀❄️", title: "You didn't make it...", html: `<p>${text}</p><p>You survived until <b>day ${S.day}</b>.</p><p class="fact">💡 ${FACTS[Math.floor(Math.random() * FACTS.length)]}</p>`,
      buttons: [{ label: `🔄 Try again from the morning of day ${save ? save.day : 1}`, cls: "green", fn: () => startFrom(save || freshSave()) }, { label: "❄️ Start over", cls: "quiet", fn: () => startFrom(freshSave()) }] });
    state = "over";
  }
  function win() {
    state = "over";
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ok */ }
    popup({ art: "🚁🎉🧑‍🚀", title: "RESCUED!",
      html: `<p>The rescue plane lands on the snow next to your smoky signal fire. The pilots wrap you in a warm blanket and give you hot chocolate. ☕</p><p>You survived <b>${S.day} days</b> lost in the Arctic! You're a real survivor! 🏆</p>`,
      buttons: [{ label: "❄️ Play again", cls: "green", fn: () => startFrom(freshSave()) }] });
    state = "over";
  }

  // ---------- HUD ----------
  const BARS = [["health", "❤️", "#ff5b5b"], ["warmth", "🌡️", "#ff9f43"], ["food", "🍖", "#c98a4a"], ["water", "💧", "#4fb3ff"], ["energy", "⚡", "#ffe066"]];
  $("bars").innerHTML = BARS.map(([k, e, c]) => `<span class="bar" id="bar-${k}" title="${k}">${e}<span class="track"><i style="background:${c}"></i></span></span>`).join("");
  function hud() {
    if (!S) return;
    BARS.forEach(([k]) => {
      const v = S.st[k], el = $("bar-" + k);
      el.querySelector("i").style.width = clamp(v, 0, 100) + "%";
      el.classList.toggle("low", v < 20);
    });
    const hh = Math.floor((S.clock / DAY) * 24 + 6) % 24;
    $("dayChip").textContent = `${isNight() ? "🌙" : "☀️"} Day ${S.day} · ${String(hh).padStart(2, "0")}:00`;
    $("tempChip").textContent = `🌡️ ${airTemp()}°C${blizzard && blizzard.on ? " 🌨️" : ""}${S.wet > 0 ? " 💦 wet" : ""}${inIgloo() ? " 🏠" : nearFire(P.x, P.y) ? " 🔥" : ""}`;
    const [e, t] = actionLabel();
    $("actBtn").innerHTML = `${e}<small>${t} (E)</small>`;
  }
  function renderInv() {
    if (!S) return;
    const inv = S.inv;
    let h = `<button class="slot use" type="button" data-use="snoweat" title="Eat snow">❄️<span class="n">eat</span></button>`;
    Object.keys(ITEMS).forEach((k) => {
      if (!inv[k]) return;
      const it = ITEMS[k];
      h += `<button class="slot ${it.eat ? "use" : ""}" type="button" data-use="${k}" title="${it.name}${it.eat ? " (click to eat or drink)" : ""}">${it.e}<span class="n">${inv[k]}</span></button>`;
    });
    Object.keys(TOOLS).forEach((k) => { if (S.tools[k]) h += `<button class="slot" type="button" disabled title="${TOOLS[k][1]}" style="opacity:.85">${TOOLS[k][0]}</button>`; });
    if (S.torchT > 0) h += `<button class="slot" type="button" disabled style="opacity:1;border-color:#ffb347">🔥<span class="n">${Math.ceil(S.torchT)}s</span></button>`;
    $("inv").innerHTML = h;
  }
  $("inv").addEventListener("click", (e) => {
    const b = e.target.closest("[data-use]");
    if (!b) return;
    const k = b.dataset.use;
    if (k === "snoweat" || (ITEMS[k] && ITEMS[k].eat)) use(k);
    else if (ITEMS[k]) say(`${ITEMS[k].e} ${ITEMS[k].name}: you have ${S.inv[k]}.`);
  });

  // ---------- Drawing ----------
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  function drawEmoji(ch, x, y, size) {
    const pic = window.AmyEmoji && window.AmyEmoji.image(ch);
    if (pic) { ctx.drawImage(pic, x - size / 2, y - size / 2, size, size); return; }
    ctx.font = `${Math.round(size)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000";
    ctx.fillText(ch, x, y);
  }
  function label(text, x, y, size = 12) {
    ctx.font = `800 ${size}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.strokeText(text, x, y); ctx.fillStyle = "#fff"; ctx.fillText(text, x, y);
  }
  function pop(x, y, text) { fx.push({ x, y, vx: 0, vy: -30, t: 1.2, text }); }
  const inView = (x, y, m = 80) => x > cam.x - m && x < cam.x + W + m && y > cam.y - m && y < cam.y + H + m;
  const light = document.createElement("canvas"), lctx = light.getContext("2d");

  function draw(t) {
    cam.x = clamp(P.x - W / 2, 0, Math.max(0, WW - W));
    cam.y = clamp(P.y - H / 2, 0, Math.max(0, WH - H));
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    // Sea, sea ice and land
    ctx.fillStyle = "#123a63"; ctx.fillRect(cam.x, cam.y, W, H);
    ctx.fillStyle = "#cfe6f5"; ctx.fillRect(cam.x, cam.y, Math.min(W, OCEAN_X - cam.x), H);
    ctx.fillStyle = "#f7fbff";
    ctx.beginPath(); ctx.moveTo(cam.x - 10, cam.y - 50);
    for (let y = cam.y - 50; y <= cam.y + H + 50; y += 20) ctx.lineTo(coastX(y), y);
    ctx.lineTo(cam.x - 10, cam.y + H + 50); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#a9c9df"; ctx.lineWidth = 6; ctx.beginPath();
    for (let y = cam.y - 50; y <= cam.y + H + 50; y += 20) (y === cam.y - 50 ? ctx.moveTo : ctx.lineTo).call(ctx, coastX(y), y);
    ctx.stroke();
    // Ocean edge
    ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(OCEAN_X - 6, cam.y, 6, H);
    DOTS.forEach((d) => { if (inView(d.x, d.y, 4)) { ctx.fillStyle = isLand(d.x, d.y) ? "rgba(150,190,220,.5)" : "rgba(255,255,255,.7)"; ctx.fillRect(d.x, d.y, d.s, d.s); } });
    ctx.strokeStyle = "rgba(120,160,190,.55)"; ctx.lineWidth = 1.5;
    CRACKS.forEach((c) => { if (inView(c.x, c.y, 100)) { ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + Math.cos(c.a) * c.l, c.y + Math.sin(c.a) * c.l); ctx.stroke(); } });
    THIN.forEach((z) => {
      if (!inView(z.x, z.y, z.r)) return;
      ctx.fillStyle = "rgba(90,140,175,.35)"; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(60,100,140,.5)"; ctx.lineWidth = 1.2;
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + z.x; ctx.beginPath(); ctx.moveTo(z.x, z.y); ctx.lineTo(z.x + Math.cos(a) * z.r * 0.9, z.y + Math.sin(a) * z.r * 0.9); ctx.stroke(); }
    });
    HOLES.forEach((h) => {
      if (!inView(h.x, h.y, h.r)) return;
      ctx.fillStyle = "#e9f5fd"; ctx.beginPath(); ctx.arc(h.x, h.y, h.r + 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0f3558"; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
    });
    prints.forEach((p) => { if (inView(p.x, p.y)) { ctx.fillStyle = `rgba(120,150,180,${Math.min(0.4, p.t / 25)})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill(); } });

    // Things, sorted by y so closer things are in front
    const things = [];
    if (inView(WRECK.x, WRECK.y, 120)) things.push({ y: WRECK.y, d: () => {
      ctx.save(); ctx.translate(WRECK.x, WRECK.y); ctx.rotate(0.5); drawEmoji("✈️", 0, 0, 110); ctx.restore();
      if (S.day === 1 && !S.looted) for (let k = 0; k < 3; k++) drawEmoji("💨", WRECK.x + 30 + k * 8, WRECK.y - 50 - ((t * 20 + k * 30) % 60), 22);
      if (!S.looted) label("✈️ Your plane: search it!", WRECK.x, WRECK.y - 70, 13);
    } });
    NODES.forEach((n) => {
      if (n.left <= 0 || !inView(n.x, n.y)) return;
      things.push({ y: n.y, d: () => {
        const e = { wood: "🪵", willow: "🌿" }[n.type];
        if (n.type === "rock") {
          // Dark stones sticking out of the snow
          for (let k = 0; k < n.left; k++) {
            const x = n.x + (k - (n.left - 1) / 2) * 16, y = n.y - (k % 2) * 6;
            ctx.fillStyle = "rgba(90,120,150,.25)"; ctx.beginPath(); ctx.ellipse(x, y + 9, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = k % 2 ? "#6b6f78" : "#575b63"; ctx.beginPath(); ctx.ellipse(x, y, 13, 10, 0.3 * k, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.ellipse(x - 2, y - 7, 8, 3, 0, 0, Math.PI * 2); ctx.fill(); // snow on top
          }
        } else for (let k = 0; k < n.left; k++) drawEmoji(e, n.x + (k - (n.left - 1) / 2) * 14, n.y - k * 3, n.type === "willow" ? 30 : 32);
        if (n.type === "rock" && n.flint && !n.gotFlint && Math.sin(t * 4 + n.x) > 0.3) drawEmoji("✨", n.x + 16, n.y - 18, 16);
      } });
    });
    S.igloos.forEach((g) => { if (inView(g.x, g.y)) things.push({ y: g.y + 10, d: () => drawIgloo(g) }); });
    S.fires.forEach((f) => { if (inView(f.x, f.y, 200)) things.push({ y: f.y, d: () => drawFire(f, t) }); });
    seals.forEach((s) => { if (inView(s.x, s.y)) things.push({ y: s.y, d: () => drawEmoji("🦭", s.x, s.y + Math.sin(t + s.x) * 1.5, 38) }); });
    hares.forEach((h) => { if (inView(h.x, h.y)) things.push({ y: h.y, d: () => { ctx.save(); ctx.filter = "grayscale(1) brightness(1.5)"; drawEmoji("🐇", h.x, h.y - Math.abs(Math.sin(t * 8)) * (Math.hypot(h.vx, h.vy) > 1 ? 6 : 0), 30); ctx.restore(); } }); });
    bears.forEach((b) => { if (inView(b.x, b.y)) things.push({ y: b.y, d: () => { drawEmoji("🐻‍❄️", b.x, b.y, 60); if (b.mode === "chase" && b.scared <= 0) label("❗", b.x, b.y - 40, 16); } }); });
    things.push({ y: P.y, d: () => {
      const bob = Math.sin(t * 10) * (target || keys.size ? 2 : 0);
      ctx.save(); ctx.translate(P.x, P.y + bob);
      if (S.st.warmth < 25) ctx.translate(Math.sin(t * 40) * 1.5, 0);
      drawEmoji("🧍", 0, 0, 42);
      ctx.restore();
      if (S.torchT > 0) drawEmoji("🔥", P.x + 16 * P.face, P.y - 12 + Math.sin(t * 12), 20);
      if (S.wet > 0) drawEmoji("💦", P.x - 14, P.y - 26, 14);
    } });
    things.sort((a, b) => a.y - b.y).forEach((o) => o.d());
    // Little floating texts and splashes
    fx.forEach((f) => { if (f.text) label(f.text, f.x, f.y, 14); else { ctx.fillStyle = f.c; ctx.fillRect(f.x, f.y, 4, 4); } });
    // The rescue plane flying over
    if (plane && plane.state === "fly") drawEmoji("🛩️", cam.x + plane.x * W, cam.y + 70, 60);
    ctx.restore();

    // Night, darkness and lights
    const dark = Math.max(darkness(), blizzard && blizzard.on ? 0.35 : 0);
    if (dark > 0.01) {
      light.width = W; light.height = H;
      lctx.fillStyle = `rgba(4,10,30,${dark})`; lctx.fillRect(0, 0, W, H);
      lctx.globalCompositeOperation = "destination-out";
      const hole = (x, y, r) => { const g = lctx.createRadialGradient(x - cam.x, y - cam.y, 0, x - cam.x, y - cam.y, r); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)"); lctx.fillStyle = g; lctx.beginPath(); lctx.arc(x - cam.x, y - cam.y, r, 0, Math.PI * 2); lctx.fill(); };
      S.fires.forEach((f) => { if (f.fuel > 0) hole(f.x, f.y, f.signal ? 260 : 190); });
      hole(P.x, P.y, S.torchT > 0 ? 230 : 90);
      lctx.globalCompositeOperation = "source-over";
      ctx.drawImage(light, 0, 0, W, H);
      // Northern lights!
      if (isNight() && !(blizzard && blizzard.on)) {
        for (let k = 0; k < 3; k++) {
          const g = ctx.createLinearGradient(0, 0, 0, 160);
          g.addColorStop(0, `rgba(${k === 1 ? "160,90,255" : "80,255,170"},0)`); g.addColorStop(0.5, `rgba(${k === 1 ? "160,90,255" : "80,255,170"},${0.16 * dark})`); g.addColorStop(1, "rgba(80,255,170,0)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 40 + k * 20);
          for (let x = 0; x <= W; x += 30) ctx.lineTo(x, 40 + k * 22 + Math.sin(x / 120 + t * 0.6 + k) * 26);
          ctx.lineTo(W, 200); ctx.lineTo(0, 200); ctx.closePath(); ctx.fill();
        }
      }
    }
    // Snow falling (lots in a blizzard)
    const bl = blizzard && blizzard.on;
    ctx.fillStyle = "rgba(255,255,255,.85)";
    const n = bl ? 260 : 60;
    for (let k = 0; k < n; k++) {
      const sx = ((k * 97.3 + t * (bl ? 420 : 30) * (1 + (k % 3))) % (W + 40)) - 20;
      const sy = ((k * 53.7 + t * (bl ? 160 : 45) * (1 + (k % 2) * 0.5)) % (H + 40)) - 20;
      ctx.fillRect(bl ? W - sx : sx, sy, bl ? 3 : 2, bl ? 2 : 2);
    }
    if (bl) { ctx.fillStyle = "rgba(230,240,250,.35)"; ctx.fillRect(0, 0, W, H); }
  }
  function drawFire(f, t) {
    if (f.signal) {
      drawEmoji("🪵", f.x - 14, f.y + 4, 34); drawEmoji("🪵", f.x + 14, f.y + 4, 34); drawEmoji("🌿", f.x, f.y - 10, 30);
      if (f.fuel > 0) {
        drawEmoji("🔥", f.x, f.y - 16 + Math.sin(t * 9), 54);
        for (let k = 0; k < 6; k++) { const yy = ((t * 30 + k * 40) % 240); ctx.fillStyle = `rgba(120,120,130,${0.5 - yy / 520})`; ctx.beginPath(); ctx.arc(f.x + Math.sin(yy / 30 + k) * 14, f.y - 40 - yy, 14 + yy / 10, 0, Math.PI * 2); ctx.fill(); }
      } else label("📣 Signal fire (not lit)", f.x, f.y - 38, 12);
      return;
    }
    ctx.fillStyle = "#7d7d86";
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 9, 6, 0, Math.PI * 2); ctx.fill(); }
    drawEmoji("🪵", f.x, f.y + 2, 30);
    if (f.fuel > 0) {
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 115);
      g.addColorStop(0, "rgba(255,170,70,.35)"); g.addColorStop(1, "rgba(255,170,70,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, 115, 0, Math.PI * 2); ctx.fill();
      drawEmoji("🔥", f.x, f.y - 12 + Math.sin(t * 10) * 1.5, 26 + f.fuel / 6);
      if (f.fuel < 20) label("🪵 needs wood!", f.x, f.y - 42, 12);
    } else label("out", f.x, f.y - 26, 11);
  }
  function drawIgloo(g) {
    ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#b7d3e6"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(g.x, g.y + 8, 52, 44, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let r = 1; r < 4; r++) { ctx.beginPath(); ctx.ellipse(g.x, g.y + 8, 52, 44 * (1 - r * 0.25), 0, Math.PI, 0); ctx.stroke(); }
    ctx.fillStyle = "#1d3b55"; ctx.beginPath(); ctx.ellipse(g.x, g.y + 8, 14, 18, 0, Math.PI, 0); ctx.fill();
  }

  // ---------- Controls ----------
  const KEYMAP = { arrowleft: "l", a: "l", arrowright: "r", d: "r", arrowup: "u", w: "u", arrowdown: "d", s: "d" };
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (state !== "play") return;
    if (KEYMAP[k]) { keys.add(KEYMAP[k]); e.preventDefault(); return; }
    if (k === "e" || k === " ") { e.preventDefault(); act(); }
    if (k === "c") craftMenu();
  });
  window.addEventListener("keyup", (e) => { const k = KEYMAP[e.key.toLowerCase()]; if (k) keys.delete(k); });
  window.addEventListener("blur", () => keys.clear());
  canvas.addEventListener("pointerdown", (e) => {
    if (state !== "play") return;
    e.preventDefault();
    const wx = e.clientX + cam.x, wy = e.clientY + cam.y;
    // Clicked on something? Walk there and use it.
    const all = [];
    if (!S.looted) all.push({ kind: "wreck", x: WRECK.x, y: WRECK.y, r: 40 });
    S.fires.forEach((f, i) => all.push({ kind: "fire", i, x: f.x, y: f.y, r: 26 }));
    S.igloos.forEach((g, i) => all.push({ kind: "igloo", i, x: g.x, y: g.y, r: 40 }));
    NODES.forEach((n, i) => { if (n.left > 0) all.push({ kind: n.type, i, x: n.x, y: n.y, r: 24 }); });
    HOLES.forEach((h, i) => all.push({ kind: "hole", i, x: h.x, y: h.y, r: h.r }));
    hares.forEach((h, i) => all.push({ kind: "hare", i, x: h.x, y: h.y, r: 22, ref: h }));
    bears.forEach((b, i) => all.push({ kind: "bear", i, x: b.x, y: b.y, r: 30, ref: b }));
    const hit = all.find((o) => Math.hypot(o.x - wx, o.y - wy) < o.r + 8);
    if (hit) {
      if (hit.kind === "hole" && Math.hypot(hit.x - P.x, hit.y - P.y) > REACH + hit.r) { target = { x: hit.x - (hit.x - P.x) / Math.hypot(hit.x - P.x, hit.y - P.y) * (hit.r + 30), y: hit.y }; goal = hit; return; }
      if (hit.kind === "igloo" && Math.hypot(hit.x - P.x, hit.y - P.y) < REACH) { interact(hit); return; }
      target = { x: hit.x, y: hit.y }; goal = hit;
      if (Math.hypot(hit.x - P.x, hit.y - P.y) - (hit.r || 0) < REACH) { target = null; goal = null; interact(hit); }
      return;
    }
    target = { x: wx, y: wy }; goal = null;
  });
  $("actBtn").addEventListener("click", act);
  $("craftBtn").addEventListener("click", craftMenu);
  $("pauseBtn").addEventListener("click", () => { if (state === "play") popup({ art: "⏸️", title: "Paused", html: "<p>Take a break! The Arctic will wait.</p>", buttons: [{ label: "▶️ Keep going", cls: "green" }] }); });
  $("helpBtn").addEventListener("click", () => {
    if (state !== "play") return;
    popup({ art: "❓🧊", title: "How to survive",
      html: `<ul>
        <li>🚶 <b>Move</b>: WASD or arrow keys, or click where you want to go.</li>
        <li>✋ <b>Use things</b>: press E (or the ✋ button) next to something, or just click it.</li>
        <li>🛠️ <b>Build</b>: press C. Start with a 🔥 <b>campfire</b> (3 🪵 driftwood from the beach + 3 🪨 stones).</li>
        <li>🌡️ <b>Stay warm</b>: stand by a fire, or go inside your 🏠 igloo (cut 10 🧊 snow blocks with the saw). Nights and blizzards are freezing!</li>
        <li>💧 <b>Water</b>: melt snow on a fire with the pot. Eating snow makes you colder.</li>
        <li>🍖 <b>Food</b>: fish 🎣 in the holes in the sea ice, hunt 🐇 hares with a spear. Cook food first!</li>
        <li>🐻‍❄️ <b>Polar bears</b> are scared of fire. Stay near your 🔥, carry a 🔦 torch, or poke them with a 🔱 spear.</li>
        <li>⚠️ <b>Thin ice</b> (the grey patches) cracks! Don't stand on it, and don't walk into the water.</li>
        <li>📣 <b>Rescue</b>: build a signal fire. When you hear the 🛩️ plane, light it fast!</li>
        <li>😴 At night, sleep in your igloo. Your game saves every morning.</li></ul>`,
      buttons: [{ label: "Got it!", cls: "green" }] });
  });

  // ---------- Start ----------
  function refreshStart() {
    const s = loadSave();
    $("contBtn").hidden = !s;
    $("saveInfo").textContent = s ? `Saved game: morning of day ${s.day}` : "";
  }
  $("newBtn").addEventListener("click", () => {
    startFrom(freshSave());
    checkpoint();
    popup({ art: "🛩️💥🧑", title: "CRASH!",
      html: `<p>Your little plane skidded across the snow and stopped. You're okay... but it's freezing, and nobody knows where you are.</p><p>The radio still works for one second: <i>"...rescue plane... day ${FIRST_PLANE}... make SMOKE so we can find you..."</i> Then it goes quiet.</p><p>💡 First: <b>search the plane</b> ✈️ for useful things!</p>`,
      buttons: [{ label: "Let's go! ❄️", cls: "green" }] });
  });
  $("contBtn").addEventListener("click", () => { const s = loadSave(); if (s) { startFrom(s); say(`☀️ Morning of day ${S.day}. Stay warm!`); } });
  refreshStart();
  resize();

  let last = 0, hudT = 0;
  function frame(now) {
    const t = now / 1000;
    const dt = Math.min(0.05, t - last || 0);
    last = t;
    if (S && state === "play" && !document.hidden) update(dt);
    if (S) draw(t);
    else { ctx.fillStyle = "#cfe6f5"; ctx.fillRect(0, 0, W, H); }
    if (S && t - hudT > 0.2) { hudT = t; hud(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
