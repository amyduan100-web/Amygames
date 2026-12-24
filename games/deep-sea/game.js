// Deep Sea: dive in your own little submarine, meet sea animals, learn about them,
// feed them, make friends, or hunt them (dizzy first!) and sell them at the boat.
// There's land with a dock where you can fish, and animals fight back (ink on your screen!).
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const { PLACES, ZONES, ANIMALS, BY_ID } = window.SEA;
  const SAVE_KEY = "amygames.deepSea.save";
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const money = (n) => "$" + Math.round(n).toLocaleString();
  const meters = (n) => Math.round(n).toLocaleString() + " m";

  // ---------- Sounds ----------
  let soundOn = true, actx = null;
  function sound(kind) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const S = { zap: [900, 200, 0.15, "square"], ding: [660, 990, 0.3, "sine"], boom: [140, 40, 0.4, "sawtooth"], bubble: [300, 700, 0.12, "sine"],
        punch: [200, 80, 0.12, "square"], sad: [420, 210, 0.45, "sine"], cash: [880, 1320, 0.25, "triangle"], click: [500, 520, 0.06, "sine"],
        splat: [180, 60, 0.3, "sine"], reel: [400, 900, 0.4, "triangle"] }[kind] || [500, 500, 0.1, "sine"];
      const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.type = S[3]; o.connect(g); g.connect(actx.destination);
      o.frequency.setValueAtTime(S[0], t); o.frequency.exponentialRampToValueAtTime(S[1], t + S[2]);
      g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + S[2] + 0.05);
      o.start(t); o.stop(t + S[2] + 0.06);
    } catch (e) { /* no sound */ }
  }

  // ---------- Things to buy ----------
  const UP = {
    hull: { name: "Stronger hull", icon: "🛡️", vals: [300, 1000, 4000, 6000, 11000], costs: [0, 150, 400, 900, 2000], says: (v) => `Dive down to ${meters(v)}`,
      fact: "The deeper you go, the harder the water squeezes. Every 10 meters down, the water pushes as hard as all the air in the sky above you!" },
    air: { name: "Bigger air tank", icon: "🫧", vals: [150, 240, 360, 500, 700], costs: [0, 80, 200, 450, 900], says: (v) => `${Math.floor(v / 60)} min ${v % 60 ? (v % 60) + " s " : ""}of air` },
    tank: { name: "Bigger fish tank (backpack)", icon: "🎒", vals: [6, 10, 16, 25], costs: [0, 60, 180, 400], says: (v) => `Holds ${v} small animals` },
    light: { name: "Brighter lights", icon: "🔦", vals: [120, 180, 250, 340], costs: [0, 70, 200, 450], says: (v) => `See ${["a little", "more", "lots", "super far"][[120, 180, 250, 340].indexOf(v)]} in the dark` },
    motor: { name: "Faster motor", icon: "⚙️", vals: [260, 340, 440], costs: [0, 120, 350], says: (v) => `Speed ${v}` },
  };
  const WEAPONS = {
    fist: { icon: "👊", name: "Fist", range: 50, power: 0.5, cost: 0, desc: "Free! Swim right up close and punch. It takes a few punches." },
    dizzy: { icon: "💫", name: "Dizzy Gun", range: 260, power: 1, cost: 120, desc: "Shoots dizzy stars from far away." },
    zap: { icon: "⚡", name: "Zap Gun", range: 360, power: 2, cost: 400, desc: "Super strong! Shoots twice as hard, and even farther." },
  };
  // The hotbar, like Minecraft: pick a slot (or press 1-8), then click an animal to use it
  const SLOTS = [
    { id: "look", icon: "🔍", name: "Look" },
    { id: "fist", icon: "👊", name: "Fist" },
    { id: "dizzy", icon: "💫", name: "Dizzy Gun" },
    { id: "zap", icon: "⚡", name: "Zap Gun" },
    { id: "grab", icon: "✋", name: "Grab" },
    { id: "net", icon: "🕸️", name: "Net" },
    { id: "food", icon: "🍤", name: "Food" },
    { id: "rod", icon: "🎣", name: "Rod" },
  ];
  // How animals fight back when you attack them or get too close
  const DEFENSE = {
    octopus: "ink", gpoctopus: "ink", giantsquid: "ink", vampiresquid: "goo", puffer: "puff", seacucumber: "threads",
    bluetang: "spine", lionfish: "spine", eeel: "zap", moonjelly: "sting", lionsmane: "sting",
  };
  const LAND = {
    reef: { ground: "#f3e2a9", deco: ["🌴", "🌴", "🦀", "🐚"], name: "a sandy island", fact: "Many little islands on the Great Barrier Reef are called cays. They're made of sand from broken coral and shells... and parrotfish poop!" },
    kelp: { ground: "#a89f84", deco: ["🪨", "🌲", "🦭", "🪨"], name: "a rocky beach", fact: "On the rocky California coast, sea lions and seabirds rest next to the kelp forests. When the tide goes out, you can find crabs and sea stars in little tide pools!" },
    amazon: { ground: "#5d7a3a", deco: ["🌳", "🦜", "🌳", "🐒"], name: "the rainforest riverbank", fact: "The Amazon rainforest is the biggest rainforest in the world. In the rainy season the river floods the forest, and fish swim between the trees!" },
    arctic: { ground: "#f4fbff", deco: ["🧊", "🐻‍❄️", "🧊", "🐧"].slice(0, 3), name: "the sea ice", fact: "Polar bears live on the Arctic sea ice and hunt seals. Under their white fur, their skin is black, which helps them soak up the sun's warmth!" },
    pacific: { ground: "#e9d8a6", deco: ["🌴", "🌺", "🌴", "🦀"], name: "a tropical island", fact: "The Mariana Islands are near the Mariana Trench. Guam, the biggest one, is a real island where people live, right next to the deepest place on Earth!" },
  };
  const FACES_RIGHT = new Set(["🐢"]); // these emojis look to the right, all the others look left
  const NET_COST = 15, FOOD_COST = 10, FOOD_PACK = 5, MAX_PETS = 6;
  const AQUA_SIZE = 8, AQUA_BIG = 16, AQUA_BIG_COST = 250, TICKET = 2; // home aquarium

  // ---------- Saved game ----------
  let S = null;
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* ok */ } };
  function load() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.up ? s : null; } catch (e) { return null; } }
  function newGame() {
    S = { money: 50, nets: 2, food: 10, up: { hull: 0, air: 0, tank: 0, light: 0, motor: 0 }, weapons: { fist: true }, slot: "look",
      places: { reef: true }, place: "reef", book: {}, zones: {}, tank: [], catch: [], pets: [], hull: 100, hp: 100 };
    save();
  }
  const val = (k) => UP[k].vals[S.up[k]];

  // ---------- Pop-ups ----------
  let popOpen = false, deckOpen = false;
  const queue = [];
  function popup(o) {
    if (popOpen && !o.replace) { queue.push(o); return; }
    $("popArt").innerHTML = o.art || "";
    $("popTitle").innerHTML = o.title || "";
    $("popBody").innerHTML = o.html || "";
    const box = $("popBtns");
    box.innerHTML = "";
    (o.buttons || [{ label: "OK" }]).forEach((b) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "big-btn " + (b.cls || ""); el.innerHTML = b.label; el.disabled = !!b.disabled;
      el.onclick = () => { sound("click"); if (!b.keep) closePop(); if (b.fn) b.fn(); };
      box.appendChild(el);
    });
    $("pop").hidden = false;
    popOpen = true;
  }
  function closePop() { $("pop").hidden = true; popOpen = false; keys.clear(); fishing = null; if (queue.length) popup(queue.shift()); else if (deckOpen) renderDeck(); }
  let msgTimer = 0;
  function say(t) { $("msg").innerHTML = t; clearTimeout(msgTimer); msgTimer = setTimeout(() => { $("msg").innerHTML = ""; }, 6000); }
  const emo = (a, big) => `<span style="display:inline-block;${a.f ? `filter:${a.f}` : ""}${big ? ";font-size:34px" : ""}">${a.e}</span>`;

  // ---------- Real photos from Wikipedia ----------
  const photos = {};
  function loadPhoto(a, imgId, creditId) {
    const show = (p) => {
      const img = $(imgId), cr = $(creditId);
      if (!img) return;
      if (!p || !p.src) { img.remove(); if (cr) cr.remove(); return; }
      img.src = p.src; img.alt = "A real " + a.name;
      if (cr) cr.innerHTML = `📷 Real photo from <a href="${p.page}" target="_blank" rel="noopener">Wikipedia</a>`;
    };
    if (!a.wiki) { show(null); return; }
    if (photos[a.id] !== undefined) { show(photos[a.id]); return; }
    fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(a.wiki))
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        photos[a.id] = j && j.thumbnail ? { src: j.thumbnail.source, page: j.content_urls && j.content_urls.desktop ? j.content_urls.desktop.page : "https://en.wikipedia.org" } : null;
        show(photos[a.id]);
      })
      .catch(() => { photos[a.id] = null; show(null); });
  }

  // =====================================================================
  //                               THE DIVE
  // =====================================================================
  const ZH = 1100, SKY = 90, W = 2800, LAND_W = 380, DOCK_W = 150, BOAT_X = LAND_W + DOCK_W + 50;
  let D = null;

  // Depth (meters) to height in the world, and back. Every zone gets the same height on screen.
  function makeMap(maxDepth) {
    const segs = [];
    let y = 0;
    ZONES.forEach((z) => {
      if (z.top >= maxDepth) return;
      const bottom = Math.min(z.bottom, maxDepth);
      const h = (bottom - z.top) / (z.bottom - z.top) * ZH;
      segs.push({ top: z.top, bottom, y0: y, h });
      y += h;
    });
    const k = y < 1500 ? 1500 / y : 1;
    segs.forEach((s) => { s.y0 *= k; s.h *= k; });
    const total = y * k;
    const d2y = (m) => {
      m = clamp(m, 0, maxDepth);
      const s = segs.find((x) => m <= x.bottom) || segs[segs.length - 1];
      return SKY + s.y0 + (m - s.top) / (s.bottom - s.top) * s.h;
    };
    const y2d = (py) => {
      const yy = clamp(py - SKY, 0, total);
      const s = segs.find((x) => yy <= x.y0 + x.h) || segs[segs.length - 1];
      return s.top + (yy - s.y0) / s.h * (s.bottom - s.top);
    };
    return { d2y, y2d, floorY: SKY + total, H: SKY + total + 70 };
  }
  const atTop = () => D && D.sub.y <= SKY + 34; // at the top of the water, next to the air and the boat
  const atDock = () => atTop() && D.sub.x < BOAT_X + 220;
  // You're a diver! Divers with scuba tanks can only go about 40 m deep. Deeper, you need the submarine.
  const DIVER_MAX = 40, DIVER_SPEED = 210, PARK_X = BOAT_X + 150;
  const inSub = () => D && D.mode === "sub";
  const maxDepth = () => (inSub() ? val("hull") : DIVER_MAX);
  const nearParked = () => D && !inSub() && Math.hypot(D.sub.x - D.park.x, D.sub.y - D.park.y) < 130;
  const health = () => (inSub() ? S.hull : S.hp);
  const zoneAt = (m) => ZONES.find((z) => m < z.bottom) || ZONES[ZONES.length - 1];
  // At night, glowing animals swim up from the deep to eat near the top. It's the biggest migration on Earth!
  // (Only the ones that really do it. Anglerfish and vampire squid stay deep down.)
  const RISES = new Set(["lanternfish", "hatchetfish", "viperfish"]);
  const depthOf = (a) => (S.night && RISES.has(a.id) ? [Math.min(a.d[0], 10), a.d[1]] : a.d);

  function startDive(place) {
    const P = PLACES[place], L = LAND[place];
    S.place = place;
    // While you're away, people visit your home aquarium and buy tickets
    if (S.aqua && S.aqua.length) S.aquaCash = Math.min(300, (S.aquaCash || 0) + S.aqua.length * TICKET);
    const map = makeMap(P.maxDepth);
    const view = $("view");
    view.innerHTML = `<div class="world" id="world"></div><div class="depthmark" id="depthMark"></div>` +
      `<canvas class="minimap" id="minimap" width="70" height="180"></canvas><span class="maplbl">🗺️ Map</span><div class="ink" id="ink"></div>`;
    const world = $("world");
    world.style.width = W + "px"; world.style.height = map.H + "px";
    const c = P.water, y200 = map.d2y(200), y1000 = map.d2y(1000);
    world.style.background = `linear-gradient(to bottom, #8fd3ff 0px, #d4f1ff ${SKY}px, ${c[0]} ${SKY}px, ${c[1]} ${Math.min(y200, map.floorY)}px, ${c[2]} ${Math.min(y1000, map.floorY)}px, ${c[3]} ${map.floorY}px)`;
    let h = `<div class="floor" style="height:${map.H - map.floorY}px;background:radial-gradient(ellipse at 20% 0%, rgba(255,255,255,0.15), transparent 40%), ${P.floor}"></div>`;
    for (let x = LAND_W + 60; x < W; x += rand(110, 220)) h += `<span class="decor" style="left:${x}px;top:${map.floorY + 8}px;font-size:${rand(24, 46)}px">${pick(P.decor)}</span>`;
    if (P.kelp) for (let x = LAND_W + 260; x < W; x += rand(160, 260)) h += `<span class="kelpstalk" style="left:${x}px;top:${SKY + rand(10, 60)}px;height:${map.floorY - SKY - 40}px"></span>`;
    if (P.ice) h += `<div class="ice" style="left:${BOAT_X + 160}px;top:${SKY - 12}px;height:34px"></div>`;
    ZONES.forEach((z) => { if (z.top > 0 && z.top < P.maxDepth) h += `<div class="zone-line" style="top:${map.d2y(z.top)}px;left:${LAND_W}px"><span>${z.name} · ${meters(z.top)}</span></div>`; });
    h += `<div class="sky${S.night ? " night" : ""}" style="height:${SKY - (P.ice ? 12 : 0)}px">${S.night ? `<span class="moon">🌙</span><span class="stars">✦ · ✧ · ✦ · · ✧ · ✦ · ✧ · · ✦ · ✧ · ✦ · · ✧ · ✦ · ✧ · ✦ · · ✧ · ✦</span>` : ""}</div>`;
    // The land: above the water it's beach or forest or ice, underwater it's a rocky cliff
    h += `<svg class="land" width="${LAND_W + 40}" height="${map.H}" viewBox="0 0 ${LAND_W + 40} ${map.H}">` +
      `<path d="M0 ${SKY - 50} L${LAND_W - 120} ${SKY - 50} Q${LAND_W - 40} ${SKY - 44} ${LAND_W} ${SKY} L${LAND_W + 10} ${SKY + 200} L${LAND_W - 10} ${map.H} L0 ${map.H} Z" fill="#5b5148"/>` +
      `<path d="M0 ${SKY - 56} L${LAND_W - 120} ${SKY - 56} Q${LAND_W - 30} ${SKY - 50} ${LAND_W + 6} ${SKY + 4} L${LAND_W - 30} ${SKY + 4} Q${LAND_W - 80} ${SKY - 30} ${LAND_W - 130} ${SKY - 36} L0 ${SKY - 36} Z" fill="${L.ground}"/></svg>`;
    L.deco.forEach((d, i) => { h += `<span class="landdeco" style="left:${50 + i * 85}px;top:${SKY - 50}px;font-size:${d === "🌴" || d === "🌳" || d === "🌲" ? 54 : 30}px">${d}</span>`; });
    h += `<div class="dock" style="left:${LAND_W - 10}px;width:${DOCK_W + 20}px;top:${SKY - 14}px"><i style="left:30px"></i><i style="left:${DOCK_W - 20}px"></i></div>`;
    h += `<span class="boat" style="left:${BOAT_X}px;top:${SKY}px">🚤</span>`;
    const subHtml = `<div class="prop"></div><div class="tower"></div><div class="body"></div><div class="win"></div>`;
    h += `<div class="dark" id="dark"></div><div class="sub" id="sub" style="display:none">${subHtml}</div>` +
      `<button type="button" class="sub parked" id="parked" title="Your submarine: swim to it and click it to get in" style="transform:translate(${PARK_X - 38}px, ${SKY + 1}px)">${subHtml}<span class="parktag">🚢 Your sub</span></button>` +
      `<div class="diver" id="diver"><span class="me">🏊</span></div>`;
    world.innerHTML = h;
    D = { place, P, map, world, mode: "swim", sub: { x: LAND_W + 90, y: SKY + 26, face: 1 }, target: null, fish: [], cam: { x: 0, y: 0 }, sel: null, selAt: 0,
      air: val("air"), zone: null, lastSpawn: 0, warnAt: 0, park: { x: PARK_X, y: SKY + 26 } };
    $("parked").addEventListener("pointerdown", (e) => { e.stopPropagation(); getInSub(); });
    makeTreasure();
    // Your animal friends that live here are swimming around somewhere. Go find them!
    S.pets.forEach((p) => {
      const a = BY_ID[p.id];
      if (!a || !a.places.includes(place)) return;
      const d = rand(a.d[0], Math.min(a.d[1], P.maxDepth));
      const f = makeFish(a, rand(LAND_W + 200, W - 100), map.d2y(d));
      f.pet = p; f.love = 99; f.calmUntil = Infinity; f.ty = f.y;
      f.el.querySelector(".nm").textContent = p.name;
    });
    $("ink").innerHTML = "";
    $("placeLabel").textContent = `${P.icon} ${P.name}${S.night ? " · 🌙 Night" : ""}`;
    renderHotbar(); renderSide(); hud();
    save();
  }

  // ---------- Animals ----------
  function makeFish(a, x, y) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "fish" + (a.glow ? " glow" : "");
    const size = (a.size === "B" ? 54 : 30) * (a.scale || 1);
    el.style.fontSize = size + "px";
    const filter = (a.f || "") + (a.glow ? ` drop-shadow(0 0 8px ${a.glow})` : "");
    el.innerHTML = `<span class="em" style="${filter ? `filter:${filter}` : ""}">${a.e}</span><span class="tag"></span><span class="nm"></span>`;
    D.world.appendChild(el);
    const ad = depthOf(a);
    const top = D.map.d2y(ad[0]), bot = D.map.d2y(Math.min(ad[1], D.P.maxDepth));
    const f = { a, el, em: el.querySelector(".em"), tag: el.querySelector(".tag"), x, y, size, dir: Math.random() < 0.5 ? -1 : 1, ty: y,
      band: [Math.max(SKY + 15, top), Math.min(D.map.floorY - size / 2, Math.max(bot, top + 20))], hits: 0, love: 0,
      dizzyUntil: 0, fleeUntil: 0, angryUntil: 0, calmUntil: 0, puffUntil: 0, defendAt: 0, cool: 0, speed: a.speed * rand(0.8, 1.2) };
    el.addEventListener("pointerdown", (e) => { e.stopPropagation(); clickFish(f); });
    D.fish.push(f);
    return f;
  }
  function removeFish(f) {
    f.el.remove();
    D.fish = D.fish.filter((x) => x !== f);
    if (D.sel === f) { D.sel = null; renderSide(); }
  }
  const dist = (f) => Math.max(0, Math.hypot(f.x - D.sub.x, f.y - D.sub.y) - f.size / 2 - 30);

  // ---------- Sunken treasure ----------
  // Every place has a real shipwreck (or a sunken boat), with coins and treasure lying around it, and a treasure chest!
  const LOOT = {
    coin: { e: "🪙", name: "Gold coin", value: 15 },
    compass: { e: "🧭", name: "Old compass", value: 40, says: "Sailors used compasses to find their way. The needle always points north!" },
    jar: { e: "🏺", name: "Old clay jar", value: 60, says: "Long ago, ships carried oil, wine and food in clay jars. Divers still find them on very old wrecks!" },
    ring: { e: "💍", name: "Gold ring", value: 80, says: "Gold doesn't rust, so gold things can stay shiny under the sea for hundreds of years!" },
    gem: { e: "💎", name: "Sparkly gem", value: 120, says: "Some old ships carried gems from faraway lands. A few of them sank with all their treasure!" },
    crown: { e: "👑", name: "Golden crown", value: 300 },
  };
  const WRECK = {
    reef: { depth: 30, name: "SS Yongala", color: "#6b5a4a", kind: "ship",
      fact: "The SS Yongala is a real shipwreck on the Great Barrier Reef! It sank in a big storm in 1911. Now it's covered in coral, and sea turtles, rays and giant groupers live all around it." },
    kelp: { depth: 20, name: "Winfield Scott", color: "#6b4a32", kind: "ship",
      fact: "The Winfield Scott is a real steamship that crashed into Anacapa Island in California in 1853, carrying people and gold from the Gold Rush! Everyone was saved, and now fish and kelp live on the wreck." },
    amazon: { depth: 40, name: "an old riverboat", color: "#7a5230", kind: "boat",
      fact: "There are hardly any roads in the Amazon rainforest, so people travel by boat. Riverboats carry people, bananas, chickens and hammocks up and down the river!" },
    arctic: { depth: 24, name: "HMS Terror", color: "#4a3a2c", kind: "ship",
      fact: "HMS Terror is a real ship from 1845 that went exploring in the icy Arctic, got stuck in the ice and was lost. Nobody knew where it was for 168 years, until it was found in 2016, sitting on the sea floor!" },
    pacific: { depth: 34, name: "SMS Cormoran and Tokai Maru", color: "#5a6470", kind: "steel",
      fact: "Near Guam, two real shipwrecks lie on the sea floor touching each other: one sank in World War I and one in World War II. It's the only place where divers can touch wrecks from both wars at the same time!" },
  };
  const CHEST = (open) => `<svg viewBox="0 0 60 48" width="60" height="48" aria-hidden="true">` +
    (open ? `<path d="M6 20 L10 2 L50 2 L54 20 Z" fill="#8b5a2b" stroke="#4a2e14" stroke-width="2"/><rect x="8" y="16" width="44" height="6" fill="#3a220e"/>`
      : `<path d="M6 22 Q30 2 54 22 Z" fill="#a8692f" stroke="#4a2e14" stroke-width="2"/>`) +
    `<rect x="6" y="22" width="48" height="24" rx="2" fill="#a8692f" stroke="#4a2e14" stroke-width="2"/>` +
    `<rect x="6" y="22" width="48" height="4" fill="#e0b341"/><rect x="27" y="24" width="6" height="9" rx="1" fill="#e0b341" stroke="#7a5a10"/>` +
    (open ? `<circle cx="22" cy="20" r="4" fill="#ffd54a"/><circle cx="31" cy="18" r="4" fill="#ffd54a"/><circle cx="40" cy="20" r="4" fill="#ffd54a"/>` : "") + `</svg>`;
  function wreckSvg(wk) {
    const c = wk.color;
    if (wk.kind === "boat") // a small wooden riverboat with a roof
      return `<svg viewBox="0 0 220 90" width="220" height="90" aria-hidden="true"><path d="M5 50 L215 50 L195 86 L25 86 Z" fill="${c}" stroke="#3a2410" stroke-width="3"/>` +
        `<rect x="60" y="22" width="100" height="28" fill="#9b7a4f" stroke="#3a2410" stroke-width="2"/><path d="M50 22 L170 22 L160 10 L60 10 Z" fill="#6f8a4a" stroke="#3a2410" stroke-width="2"/>` +
        `<rect x="75" y="30" width="16" height="12" fill="#2c2414"/><rect x="130" y="30" width="16" height="12" fill="#2c2414"/><path d="M40 60 L80 64 M120 70 L170 66" stroke="#3a2410" stroke-width="2"/></svg>`;
    const steel = wk.kind === "steel";
    return `<svg viewBox="0 0 320 140" width="320" height="140" aria-hidden="true">` +
      `<path d="M4 70 L300 60 Q318 80 296 134 L40 136 Q12 110 4 70 Z" fill="${c}" stroke="#2a2018" stroke-width="3"/>` +
      (steel ? `<rect x="110" y="34" width="80" height="30" fill="#6e7884" stroke="#2a2018" stroke-width="2"/><rect x="140" y="12" width="20" height="24" fill="#4f5964" stroke="#2a2018" stroke-width="2"/>`
        : `<path d="M130 64 L138 6 L146 8 L140 64 Z" fill="#5a4030"/><path d="M220 62 L240 26 L246 30 L230 62 Z" fill="#5a4030"/><path d="M140 14 L180 30 L142 44 Z" fill="rgba(230,220,190,0.55)"/>`) +
      `<path d="M30 80 L290 72" stroke="rgba(0,0,0,0.35)" stroke-width="3"/>` +
      [70, 110, 150, 190, 230, 260].map((x) => `<circle cx="${x}" cy="${98 - x / 40}" r="7" fill="#1b2a33" stroke="#c9a85a" stroke-width="2"/>`).join("") +
      `<path d="M200 112 L232 104 L240 130 L206 134 Z" fill="#14100c"/>` + // a big hole where it sank
      `<path d="M60 136 q-6 -30 4 -50 M90 136 q8 -26 -2 -44 M270 134 q-8 -24 4 -40" stroke="#3f8a4a" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;
  }
  function makeTreasure() {
    const wk = WRECK[D.place], map = D.map;
    const wy = map.d2y(wk.depth), wx = rand(1300, 2100);
    D.wreck = { x: wx, y: wy, wk };
    D.loot = [];
    let h = "";
    // If the sea floor is deeper than the wreck, the wreck sits on top of a big rocky hill
    if (map.floorY - wy > 30) {
      h += `<svg class="hill" style="left:${wx - 330}px;top:${wy - 4}px" width="660" height="${map.floorY - wy + 12}" viewBox="0 0 660 ${map.floorY - wy + 12}" preserveAspectRatio="none" aria-hidden="true">` +
        `<path d="M110 0 L550 0 Q600 ${(map.floorY - wy) * 0.3} 640 ${map.floorY - wy + 12} L20 ${map.floorY - wy + 12} Q70 ${(map.floorY - wy) * 0.4} 110 0 Z" fill="${D.P.floor}" stroke="rgba(0,0,0,0.25)" stroke-width="4"/></svg>`;
    }
    h += `<div class="wreck" style="left:${wx}px;top:${wy}px" title="${wk.name}">${wreckSvg(wk)}</div>`;
    const opened = S.chests && S.chests[D.place];
    h += `<button type="button" class="chest ${opened ? "open" : ""}" id="chest" style="left:${wx + 150}px;top:${wy}px" title="A treasure chest!">${CHEST(opened)}</button>`;
    D.world.insertAdjacentHTML("beforeend", h);
    $("chest").addEventListener("pointerdown", (e) => { e.stopPropagation(); openChest(); });
    // Coins and treasure around the wreck...
    const put = (id, x, y) => {
      const el = document.createElement("span");
      el.className = "loot"; el.textContent = LOOT[id].e;
      el.style.left = x + "px"; el.style.top = y + "px";
      D.world.appendChild(el);
      D.loot.push({ id, x, y: y - 12, el });
    };
    for (let i = 0; i < 6; i++) put("coin", wx + rand(-220, 260), wy);
    put(pick(["compass", "jar"]), wx + rand(-220, -60), wy);
    if (Math.random() < 0.6) put(pick(["ring", "jar", "compass"]), wx + rand(60, 120), wy);
    // ...and some more lying on the sea floor, for explorers. Deep down, the treasure is better!
    const deepFloor = map.floorY - wy > 30;
    for (let i = 0; i < 5; i++) {
      let x = rand(LAND_W + 150, W - 80);
      if (Math.abs(x - wx) < 360) x = x < wx ? wx - 400 : wx + 400;
      if (x > W - 60 || x < LAND_W + 100) continue;
      put(deepFloor && Math.random() < 0.5 ? pick(["gem", "ring", "gem"]) : "coin", x, map.floorY + 6);
    }
  }
  function grabLoot() {
    let got = null;
    D.loot = D.loot.filter((l) => {
      if (Math.hypot(l.x - D.sub.x, l.y - D.sub.y) > 48) return true;
      got = l; l.el.remove(); return false;
    });
    if (!got) return;
    const t = LOOT[got.id];
    if (got.id === "coin") {
      S.money += t.value; sound("cash");
      floatText(`🪙 +${money(t.value)}`, got.x, got.y);
      say(`🪙 You found an old gold coin! +${money(t.value)}`);
    } else {
      S.loot = S.loot || []; S.loot.push(got.id); sound("ding");
      floatText(`${t.e} ${t.name}!`, got.x, got.y);
      say(`${t.e} You found a <b>${t.name}</b>! Sell it at the 🚤 boat for ${money(t.value)}. ${t.says || ""}`);
    }
    save(); hud();
  }
  function openChest() {
    const w = D.wreck;
    S.chests = S.chests || {};
    if (S.chests[D.place]) { say(`💰 You already opened this treasure chest. It's empty now! Look for coins 🪙 on the sea floor.`); D.target = { x: w.x + 150, y: w.y - 20 }; return; }
    if (Math.hypot(w.x + 150 - D.sub.x, w.y - 20 - D.sub.y) > 110) { D.target = { x: w.x + 150, y: w.y - 30 }; say("💰 A treasure chest! Swim closer to open it..."); return; }
    S.chests[D.place] = true;
    S.loot = S.loot || []; S.loot.push("crown");
    const coins = 5; S.money += coins * LOOT.coin.value;
    $("chest").classList.add("open"); $("chest").innerHTML = CHEST(true);
    sound("cash"); save(); hud();
    popup({ art: "💰✨👑", title: "You found the treasure!",
      html: `<p>You opened the treasure chest by the <b>${w.wk.name}</b>!</p><p>Inside: <b>🪙 ${coins} gold coins</b> (+${money(coins * LOOT.coin.value)}) and a <b>👑 Golden crown</b>! Sell the crown at the 🚤 boat for ${money(LOOT.crown.value)}.</p>` +
        `<p>🌍 ${w.wk.fact}</p><p>🗺️ There's a treasure chest in every place. Fly ✈️ to new places to find them all!</p>`,
      buttons: [{ label: "Yay! 🎉", cls: "green" }] });
  }

  function spawn() {
    const v = $("view"), vh = v.clientHeight, vw = v.clientWidth;
    const lo = D.map.y2d(Math.max(SKY, D.cam.y - 300)), hi = D.map.y2d(Math.min(D.map.floorY, D.cam.y + vh + 300));
    const count = (id) => D.fish.filter((f) => f.a.id === id && !f.pet).length;
    const cands = ANIMALS.filter((a) => !a.land && a.places.includes(D.place) && (!a.night || S.night) && depthOf(a)[0] <= hi && Math.min(depthOf(a)[1], D.P.maxDepth) >= lo &&
      count(a.id) < (a.scale >= 2.5 ? 1 : a.size === "B" ? 2 : 4));
    if (!cands.length) return;
    const w = cands.map((a) => (a.protect ? 0.5 : 1 / (1 + a.value / 120)) * (S.night && a.glow ? 4 : 1));
    let r = Math.random() * w.reduce((s, x) => s + x, 0), a = cands[0];
    for (let i = 0; i < cands.length; i++) { r -= w[i]; if (r <= 0) { a = cands[i]; break; } }
    const d = rand(Math.max(depthOf(a)[0], lo), Math.min(depthOf(a)[1], hi, D.P.maxDepth));
    let x = 0;
    for (let t = 0; t < 12; t++) { x = clamp(D.sub.x + rand(-1.3, 1.3) * vw, LAND_W + 60, W - 60); if (Math.abs(x - D.sub.x) > Math.min(380, vw * 0.45)) break; } // nearby, but not right on top of you
    const f = makeFish(a, x, D.map.d2y(d));
    f.ty = f.y;
  }

  // ---------- Moving everything ----------
  const keys = new Set();
  const KEYMAP = { ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r", ArrowUp: "u", w: "u", W: "u", ArrowDown: "dn", s: "dn", S: "dn" };
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || !D || popOpen || deckOpen) return;
    if (/^[1-8]$/.test(e.key)) { pickSlot(SLOTS[+e.key - 1].id); return; }
    // E = get in or out of your submarine
    if (e.key === "e" || e.key === "E") { if (inSub()) getOut(); else if (nearParked()) getInSub(); else say("🚢 Swim next to your submarine, then press E to get in."); return; }
    const k = KEYMAP[e.key];
    if (k) { keys.add(k); D.target = null; e.preventDefault(); }
  });
  document.addEventListener("keyup", (e) => { const k = KEYMAP[e.key]; if (k) keys.delete(k); });
  let rubbing = false;
  $("view").addEventListener("pointerdown", (e) => {
    if (!D) return;
    rubbing = true;
    if (rub(e)) return; // wiping ink off the screen
    const r = $("view").getBoundingClientRect();
    D.target = { x: e.clientX - r.left + D.cam.x, y: e.clientY - r.top + D.cam.y };
  });
  $("view").addEventListener("pointermove", (e) => { if (rubbing || e.pointerType === "mouse") rub(e); });
  window.addEventListener("pointerup", () => { rubbing = false; });

  let last = 0, hudAt = 0, saveAt = 0;
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    if (D && S && !popOpen && !deckOpen && !document.hidden && $("startScreen").hidden) step(dt, t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function step(dt, t) {
    const now = Date.now(), sub = D.sub, map = D.map;
    // The submarine
    const sp = inSub() ? val("motor") : DIVER_SPEED;
    let vx = 0, vy = 0;
    if (keys.has("l")) vx -= 1;
    if (keys.has("r")) vx += 1;
    if (keys.has("u")) vy -= 1;
    if (keys.has("dn")) vy += 1;
    if (!vx && !vy && D.target) {
      const dx = D.target.x - sub.x, dy = D.target.y - sub.y, dd = Math.hypot(dx, dy);
      if (dd > 6) { vx = dx / dd; vy = dy / dd; } else D.target = null;
    }
    const len = Math.hypot(vx, vy) || 1;
    sub.x = clamp(sub.x + vx / len * sp * dt, LAND_W + 50, W - 40); // the land is a wall
    sub.y = clamp(sub.y + vy / len * sp * dt, SKY + 18, map.floorY - 22);
    if (vx) sub.face = vx > 0 ? 1 : -1;
    const depth = map.y2d(sub.y);
    // Air and water pressure
    const maxAir = val("air");
    if (atTop()) D.air = Math.min(maxAir, D.air + 60 * dt); else D.air -= dt * (inSub() ? 0.4 : 1); // the sub carries extra air
    const subEl = inSub() ? $("sub") : $("diver");
    if (depth > maxDepth()) {
      if (inSub()) S.hull -= 6 * dt; else S.hp -= 6 * dt;
      subEl.classList.add("creak");
      if (now > D.warnAt) {
        D.warnAt = now + 4000; sound("boom");
        say(inSub() ? `😬 CREAK! It's too deep for your sub (it can only go to ${meters(val("hull"))}). The water is squeezing it! Go up, or buy a stronger hull.`
          : `😵 Too deep to swim! Divers can only go about ${DIVER_MAX} m deep, because the water squeezes too hard. Go up, and use your 🚢 submarine to go deeper!`);
      }
    } else subEl.classList.remove("creak");
    // A new zone?
    const z = zoneAt(depth);
    if (D.zone !== z.name) {
      if (D.zone) say(`🌊 You're in the <b>${z.name}</b> (${meters(z.top)} to ${meters(z.bottom)}): ${z.fact}`);
      D.zone = z.name;
      if (!S.zones[z.name] && z.top > 0) { S.zones[z.name] = true; popup({ art: "🌊📏", title: `The ${z.name}!`, html: `<p>You made it down to <b>${meters(z.top)}</b> deep!</p><p>${z.fact}</p>` }); }
    }
    // The camera follows you
    const v = $("view"), vw = v.clientWidth, vh = v.clientHeight;
    D.cam.x = clamp(sub.x - vw / 2, 0, W - vw);
    D.cam.y = clamp(sub.y - vh / 2, 0, map.H - vh);
    D.world.style.transform = `translate(${-D.cam.x}px, ${-D.cam.y}px)`;
    subEl.style.transform = inSub() ? `translate(${sub.x - 38}px, ${sub.y - 21}px) scaleX(${sub.face})` : `translate(${sub.x - 26}px, ${sub.y - 22}px)`;
    if (!inSub()) subEl.querySelector(".me").style.transform = sub.face > 0 ? "scaleX(-1)" : ""; // the swimmer emoji looks left
    // It gets darker the deeper you go. Your lights make a little circle.
    const dark = $("dark");
    let alpha = depth < 100 ? 0 : depth < 200 ? (depth - 100) / 100 * 0.35 : depth < 1000 ? 0.35 + (depth - 200) / 800 * 0.57 : 0.96;
    if (D.P.fresh) alpha = Math.min(0.55, depth / 40 * 0.55);
    if (S.night) alpha = Math.max(alpha, 0.78); // night: dark everywhere, except your lights and the glowing animals
    if (alpha < 0.03) dark.style.display = "none";
    else {
      const R = val("light") * (inSub() ? 1 : 0.8), sx = sub.x - D.cam.x, sy = sub.y - D.cam.y;
      dark.style.display = "block";
      dark.style.left = D.cam.x + "px"; dark.style.top = D.cam.y + "px"; dark.style.width = vw + "px"; dark.style.height = vh + "px";
      dark.style.background = `radial-gradient(circle at ${sx}px ${sy}px, rgba(0,4,15,0) ${R * 0.55}px, rgba(0,4,15,${alpha}) ${R}px)`;
    }
    // Animals
    const pets = D.fish.filter((f) => f.pet);
    D.fish.slice().forEach((f) => moveFish(f, dt, now, pets));
    // New animals swim in, far away ones swim off
    D.fish.forEach((f) => { if (!f.pet && !f.lifted && f !== D.sel && (Math.abs(f.y - sub.y) > vh * 1.8 || Math.abs(f.x - sub.x) > vw * 1.6)) removeFish(f); });
    if (now - D.lastSpawn > 600 && D.fish.filter((f) => !f.pet).length < 14) { D.lastSpawn = now; spawn(); }
    grabLoot();
    // Close to the shipwreck for the first time? Tell them about it!
    if (D.wreck && !D.wreck.seen && Math.hypot(D.wreck.x + 80 - sub.x, D.wreck.y - 50 - sub.y) < 260) {
      D.wreck.seen = true; sound("ding");
      say(`⚓ <b>A shipwreck!</b> It's the <b>${D.wreck.wk.name}</b>. ${D.wreck.wk.fact} Look for coins 🪙 and the treasure chest 💰!`);
    }
    // Bubbles come out behind you when you move
    if ((vx || vy) && now - (D.bubbleAt || 0) > 140) {
      D.bubbleAt = now;
      const b = document.createElement("span");
      b.className = "bubble";
      b.style.left = sub.x - sub.face * (inSub() ? 40 : 30) + rand(-4, 4) + "px";
      b.style.top = sub.y + (inSub() ? 0 : 6) + "px";
      b.style.width = b.style.height = rand(5, 11) + "px";
      D.world.appendChild(b); setTimeout(() => b.remove(), 1400);
    }
    // At night, tiny glowing plankton sparkle blue when you swim through them
    if (S.night && !D.P.fresh && (vx || vy) && depth < 80 && now - (D.sparkAt || 0) > 70) {
      D.sparkAt = now;
      const s = document.createElement("span");
      s.className = "spark";
      s.style.left = sub.x - sub.face * 30 + rand(-18, 18) + "px";
      s.style.top = sub.y + rand(-16, 16) + "px";
      D.world.appendChild(s); setTimeout(() => s.remove(), 1200);
    }
    // Warnings: low air or low health means it's time to go up!
    const airPart = D.air / maxAir, hp = health();
    const warn = airPart < 0.25 ? "air" : hp < 30 ? "hp" : null;
    if (warn && D.warned !== warn && !atTop()) {
      sound("sad");
      say(warn === "air" ? `🫧⚠️ <b>Your air is low!</b> Swim up to the top to breathe, quick!`
        : `❤️⚠️ <b>${inSub() ? "Your sub is badly hurt" : "Your health is low"}!</b> Swim up to the top and ${inSub() ? "fix your sub" : "rest"} on the deck.`);
    }
    D.warned = warn;
    if (D.air <= 0 || health() <= 0) emergency(D.air <= 0 ? "air" : "hull");
    if (t - hudAt > 200) { hudAt = t; hud(); updateDistLine(); drawMinimap(); }
    if (t - saveAt > 4000) { saveAt = t; save(); }
  }

  function moveFish(f, dt, now, pets) {
    if (f.lifted) return;
    const a = f.a, sub = D.sub;
    const dx = sub.x - f.x, dy = sub.y - f.y, dd = Math.hypot(dx, dy) || 1;
    const gap = dd - f.size / 2 - 30;
    let mode = "swim";
    if (now < f.dizzyUntil) mode = "dizzy";
    else if (f.pet) mode = "pet";
    else if (now < f.fleeUntil) mode = "flee";
    // Biters don't chase you around. They only snap if you get too close (a bit farther if you made them angry).
    else if (a.danger && a.danger.type === "chase" && now > f.calmUntil && gap < (now < f.angryUntil ? 70 : 35)) mode = "chase";
    f.el.classList.toggle("dizzy", mode === "dizzy");
    f.el.classList.toggle("puffed", now < f.puffUntil);
    if (mode === "dizzy") {
      f.y = Math.min(f.y + 6 * dt, D.map.floorY - f.size / 2);
      f.tag.textContent = "💫";
    } else {
      f.tag.textContent = f.pet ? (f.greet && f.greet.phase === "circle" ? "👋" : "") : now < f.puffUntil ? "💢" : mode === "chase" ? "😠" : f.love > 0 ? "💛".repeat(Math.min(f.love, 3)) : "";
      if (mode === "pet") {
        // Your friend lives here and swims around on its own. But it knows you!
        // When you come near, it swims over, nudges you, swims a circle around you to say hi, and then goes off again.
        const g = f.greet;
        if (!g && gap < 220 && now > (f.greetAgain || 0)) f.greet = { phase: "come", t: now };
        if (f.greet && f.greet.phase === "come") {
          const s = Math.max(f.speed, 90) * 1.3 * dt;
          f.x += dx / dd * s; f.y += dy / dd * s; f.dir = dx > 0 ? 1 : -1;
          if (gap < 8) {
            f.greet = { phase: "circle", t: now, ang: Math.atan2(f.y - sub.y, f.x - sub.x) };
            const me = inSub() ? $("sub") : $("diver");
            me.classList.remove("nudged"); void me.offsetWidth; me.classList.add("nudged");
            f.tag.textContent = "👋"; sound("bubble");
            say(`👋 ${f.pet.name} the ${a.name.toLowerCase()} knows you! It gave you a little nudge and is swimming around you to say hi!`);
          }
          if (now - f.greet.t > 6000) f.greet = { phase: "go", t: now };
        } else if (f.greet && f.greet.phase === "circle") {
          f.greet.ang += 3.2 * dt;
          const r = f.size / 2 + 55;
          const nx = sub.x + Math.cos(f.greet.ang) * r, ny = sub.y + Math.sin(f.greet.ang) * r;
          f.dir = nx > f.x ? 1 : -1; f.x = nx; f.y = ny;
          if (now - f.greet.t > 2000) { f.greet = { phase: "go", t: now }; f.tag.textContent = ""; }
        } else {
          if (f.greet && f.greet.phase === "go") {
            const s = f.speed * 1.2 * dt;
            f.x -= dx / dd * s; f.y -= dy / dd * s * 0.4; f.dir = dx > 0 ? -1 : 1;
            if (now - f.greet.t > 2500) { f.greet = null; f.greetAgain = now + 25000; }
          } else {
            f.x += f.dir * f.speed * 0.6 * dt;
            if (f.x < LAND_W + 50 || f.x > W - 40 || Math.random() < 0.003) f.dir *= -1;
            f.y += clamp(f.ty - f.y, -15 * dt, 15 * dt);
            if (Math.random() < 0.004) f.ty = rand(f.band[0], f.band[1]);
          }
        }
      } else if (mode === "chase") {
        const s = Math.max(f.speed, 80) * 2 * dt; // a quick snap, not a long chase
        f.x += dx / dd * s; f.y += dy / dd * s; f.dir = dx > 0 ? 1 : -1;
        if (gap < 4 && now > f.cool) { hurt(f, a.danger.dmg); f.cool = now + 2000; f.fleeUntil = now + 2200; f.angryUntil = 0; }
      } else if (mode === "flee") {
        const s = f.speed * 1.6 * dt;
        f.x -= dx / dd * s; f.y -= dy / dd * s * 0.5; f.dir = dx > 0 ? -1 : 1;
      } else {
        f.x += f.dir * f.speed * dt;
        if (f.x < LAND_W + 50 || f.x > W - 40 || Math.random() < 0.003) f.dir *= -1;
        if (Math.random() < 0.004) f.ty = rand(f.band[0], f.band[1]);
        f.y += clamp(f.ty - f.y, -20 * dt, 20 * dt) + Math.sin(now / 600 + f.x) * 0.15;
        // Some animals fight back if you swim too close
        if (gap < 30 && DEFENSE[a.id] && now > f.defendAt && Math.random() < 0.02) defend(f, "close");
      }
      // Zappy and stingy animals
      if (a.danger && a.danger.type === "zap" && gap < a.danger.range && now > f.cool && now > f.calmUntil) {
        f.cool = now + 3000; hurt(f, a.danger.dmg); flash("#fff36b");
      }
      if (a.danger && a.danger.type === "sting" && gap < 2 && now > f.cool && now > f.calmUntil) { f.cool = now + 2500; hurt(f, a.danger.dmg); flash("#ff5a5a"); }
    }
    if (!f.pet && mode !== "chase") f.y = clamp(f.y, f.band[0] - 30, f.band[1] + 30);
    f.x = clamp(f.x, LAND_W + 30, W - 20);
    f.y = clamp(f.y, SKY + 10, D.map.floorY - 8);
    f.el.style.transform = `translate(${f.x}px, ${f.y}px) translate(-50%, -50%)`;
    // Most emoji animals look to the left, so flip them when they swim right
    f.em.style.transform = (f.dir > 0) !== FACES_RIGHT.has(a.e) ? "scaleX(-1)" : "";
  }

  function hurt(f, dmg) {
    if (inSub()) S.hull = Math.max(0, S.hull - dmg); else S.hp = Math.max(0, S.hp - dmg);
    sound("boom");
    const s = inSub() ? $("sub") : $("diver"); s.classList.add("hurt"); setTimeout(() => s.classList.remove("hurt"), 300);
    floatText(`-${dmg} ❤️`, D.sub.x, D.sub.y - 30);
    const who = inSub() ? "your sub" : "you";
    const verb = f.a.danger.verb ? f.a.danger.verb + " " + who : { chase: "bit ", zap: "zapped ", sting: "stung " }[f.a.danger.type] + who;
    say(`😖 Ouch! The ${f.a.name} ${verb}! ${f.a.danger.type === "chase" ? "Don't swim so close to it!" : "Don't get too close!"}`);
  }
  function floatText(t, x, y) {
    const el = document.createElement("span");
    el.className = "float"; el.innerHTML = t; el.style.left = x + "px"; el.style.top = y + "px";
    D.world.appendChild(el); setTimeout(() => el.remove(), 1500);
  }
  function flash(color) {
    const el = document.createElement("div");
    el.className = "flash"; el.style.background = color;
    $("view").appendChild(el); setTimeout(() => el.remove(), 520);
  }

  // ---------- Animals fight back! ----------
  function defend(f, why) {
    const now = Date.now(), a = f.a, type = DEFENSE[a.id];
    if (!type || now < f.defendAt) return false;
    f.defendAt = now + 9000;
    if (type === "ink" || type === "goo" || type === "threads") {
      splatScreen(type);
      f.fleeUntil = now + 4000;
      say(type === "ink" ? `🐙 SPLAT! The ${a.name} squirted ink all over your window and zoomed away! <b>Rub the ink off</b> with your mouse or finger.`
        : type === "goo" ? `🦑 The ${a.name} turned its cape inside out and squirted <b>glowing blue goo</b> on your window! Rub it off!`
        : `🥒 The ${a.name} shot <b>sticky white threads</b> all over your window! Rub them off!`);
      return true;
    }
    if (type === "puff") {
      f.puffUntil = now + 6000;
      sound("bubble");
      say(`🐡 The pufferfish gulped water and <b>puffed up</b> into a spiky ball! Punching it now will hurt. Wait, or use a gun.`);
      return true;
    }
    if (type === "spine" && why === "fist") { hurt({ a: { ...a, danger: { type: "sting", verb: "poked" } } }, 4); flash("#ff5a5a"); say(`🔪 Ouch! The ${a.name}'s sharp spine poked you when you punched it!`); return true; }
    if (type === "sting" && why === "fist") { hurt({ a: { ...a, danger: { type: "sting" } } }, 5); flash("#ff5a5a"); return true; }
    if (type === "zap") { hurt({ a: { ...a, danger: { type: "zap" } } }, 10); flash("#fff36b"); return true; }
    return false;
  }
  function splatScreen(type) {
    sound("splat");
    const ink = $("ink"), v = $("view");
    const color = type === "ink" ? "20,16,30" : type === "goo" ? "70,140,255" : "240,240,240";
    for (let i = 0; i < (type === "threads" ? 10 : 14); i++) {
      const s = document.createElement("span");
      s.className = "splat";
      const size = rand(70, 170);
      s.style.width = size + "px"; s.style.height = size * rand(0.7, 1.2) + "px";
      s.style.left = rand(0.1, 0.9) * v.clientWidth + "px"; s.style.top = rand(0.1, 0.9) * v.clientHeight + "px";
      s.style.background = type === "threads"
        ? `repeating-linear-gradient(${rand(0, 180)}deg, rgba(${color},0.9) 0 3px, transparent 3px 9px)`
        : `radial-gradient(circle, rgba(${color},0.97) 45%, rgba(${color},0.6) 65%, transparent 70%)`;
      if (type === "goo") s.style.boxShadow = "0 0 30px rgba(90,160,255,0.8)";
      s.dataset.o = 1;
      ink.appendChild(s);
    }
    if (!ink.querySelector(".ink-tip")) { const tip = document.createElement("div"); tip.className = "ink-tip"; tip.textContent = "🧽 Rub the screen to clean it!"; ink.appendChild(tip); }
  }
  // Rub the ink off: every splat under your finger gets lighter
  function rub(e) {
    const ink = $("ink");
    if (!ink || !ink.querySelector(".splat")) return false;
    const r = $("view").getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let wiped = false;
    ink.querySelectorAll(".splat").forEach((s) => {
      const sx = parseFloat(s.style.left), sy = parseFloat(s.style.top), rad = parseFloat(s.style.width) / 2 + 30;
      if (Math.hypot(sx - x, sy - y) < rad) {
        const o = +s.dataset.o - 0.12;
        s.dataset.o = o; s.style.opacity = o;
        wiped = true;
        if (o <= 0.05) s.remove();
      }
    });
    if (!ink.querySelector(".splat")) { ink.innerHTML = ""; say("✨ Squeaky clean! You can see again."); }
    return wiped;
  }

  function emergency(why) {
    const lost = S.tank.length, wasSub = inSub();
    S.tank = [];
    S.hull = Math.max(S.hull, 30); S.hp = Math.max(S.hp, 30);
    D.air = val("air");
    if (wasSub) getOut(true);
    D.sub.x = LAND_W + 90; D.sub.y = SKY + 26; D.target = null;
    D.fish.filter((f) => !f.pet).forEach(removeFish);
    $("ink").innerHTML = "";
    sound("sad"); save();
    popup({
      art: "🎈🤿", title: "Emergency balloon!",
      html: `<p>${why === "air" ? "You ran out of 🫧 air!" : wasSub ? "Your sub got too banged up! ❤️" : "You got too hurt! ❤️"} A big emergency balloon pops out and floats you up to the dock. Phew!</p>` +
        (lost ? `<p>But the ${lost} animal${lost > 1 ? "s" : ""} in your tank swam away. 🐟💨</p>` : "") +
        `<p>💡 Watch your ${why === "air" ? "🫧 air. Come up to the top before it runs out, or buy a bigger air tank" : wasSub ? "❤️ sub health. Fix your sub on the deck" : "❤️ health. Rest on the deck to feel better"}.</p>`,
    });
  }

  // ---------- Getting in and out of your submarine ----------
  function getInSub() {
    if (inSub()) return;
    if (!nearParked()) { say("🚢 That's your submarine! Swim right next to it, then click it to get in."); return; }
    if (S.hull < 10) { say("🔧 Your sub is too broken to dive! Go up on the deck and fix it first."); return; }
    D.mode = "sub";
    D.sub.x = D.park.x; D.sub.y = D.park.y; D.target = null;
    $("parked").style.display = "none"; $("diver").style.display = "none"; $("sub").style.display = "";
    sound("bubble");
    say(`🚢 You climbed into your submarine! Now you can dive down to ${meters(val("hull"))}. Press <b>E</b> or the 🏊 button to get out again.`);
    renderSide(); hud();
  }
  // Move the parked sub picture to where you left it
  function placeParked() {
    $("parked").style.transform = `translate(${D.park.x - 38}px, ${D.park.y - 25}px)`;
  }
  function getOut(quiet) {
    if (!inSub()) return;
    const deep = Math.round(D.map.y2d(D.sub.y));
    if (!quiet && deep > DIVER_MAX) { say(`🏊 It's too deep to swim here (${deep} m)! People can only swim down to about ${DIVER_MAX} m. Go up a little higher, then get out.`); return; }
    D.mode = "swim";
    // Park the sub right where you are (or back at the dock after an emergency)
    D.park = quiet ? { x: PARK_X, y: SKY + 26 } : { x: D.sub.x, y: D.sub.y };
    placeParked();
    $("parked").style.display = ""; $("diver").style.display = ""; $("sub").style.display = "none";
    D.sub.x = Math.max(LAND_W + 60, D.park.x - 70); D.target = null;
    if (!quiet) { sound("bubble"); say("🏊 You parked your submarine here and jumped into the water! Swim back to it and click it to get in again."); }
    renderSide(); hud();
  }

  // ---------- Clicking on animals: use whatever is in your hand ----------
  function select(f) {
    if (D.sel && D.sel.el) D.sel.el.classList.remove("sel");
    D.sel = f; D.selAt = Date.now();
    f.el.classList.add("sel");
    if (!S.book[f.a.id]) {
      S.book[f.a.id] = true;
      S.money += 10;
      sound("ding");
      save();
      say(`📖 You found a <b>${f.a.name}</b>! Now you can read about it, and it's in your Sea Book. +$10 for science! 🔬`);
    }
    renderSide();
  }
  function clickFish(f) {
    select(f);
    sound("click");
    const t = S.slot;
    if (t === "look") return;
    if (t === "fist" || t === "dizzy" || t === "zap") attack(t);
    else if (t === "grab") catchIt("grab");
    else if (t === "net") catchIt("net");
    else if (t === "food") feed();
    else if (t === "rod") say("🎣 You use the fishing rod on land! Swim up to the 🏖️ dock and go fishing.");
  }
  function pickSlot(id) {
    if ((id === "dizzy" || id === "zap") && !S.weapons[id]) { say(`🔒 You don't have the ${WEAPONS[id].name} yet. Buy it at the 🚤 boat!`); return; }
    S.slot = id; sound("click"); save(); renderHotbar(); renderSide();
    const s = SLOTS.find((x) => x.id === id);
    say(`${s.icon} You're holding: <b>${s.name}</b>. ${{
      look: "Click animals to learn about them.", fist: "Swim right up close and click an animal to punch it dizzy.", dizzy: "Click an animal to shoot it with dizzy stars.",
      zap: "Click an animal to zap it dizzy.", grab: "Click a dizzy small animal to put it in your 🎒 tank.", net: "Click a dizzy big animal to net it. The 🚁 helicopter takes it up!",
      food: "Click an animal to feed it. Feed it a few times to make it your friend.", rod: "Go up to the 🏖️ dock to fish." }[id]}`);
  }

  // The Hunt button uses what you're holding, or your best weapon
  function bestWeapon() {
    if (WEAPONS[S.slot] && S.weapons[S.slot]) return S.slot;
    return S.weapons.zap ? "zap" : S.weapons.dizzy ? "dizzy" : "fist";
  }
  const wid2text = (w) => ({ fist: "Punch it with your fist (swim right up close)", dizzy: "Shoot it with your Dizzy Gun", zap: "Zap it with your Zap Gun" }[w]);
  function attack(wid) {
    const f = D.sel; if (!f) return;
    if (f.pet) { say(`😊 That's your friend ${f.pet.name}! You can't hurt your friend.`); return; }
    if (f.a.protect) { say(`🛡️ The ${f.a.name} is a protected animal. You can't hunt it, but you can feed it! 🍤`); return; }
    const w = WEAPONS[wid];
    if (dist(f) > w.range) { say(wid === "fist" ? "👊 Too far to punch! Swim right up close." : `${w.icon} Too far! Swim a little closer.`); return; }
    const now = Date.now();
    if (wid === "fist" && now < f.puffUntil) { hurt({ a: { ...f.a, danger: { type: "sting", verb: "poked" } } }, 5); flash("#ff5a5a"); say("🐡 OUCH! You punched a spiky puffed-up pufferfish! Wait until it shrinks, or use a gun."); return; }
    if (wid === "fist") {
      sound("punch");
      const p = document.createElement("span"); p.className = "pop"; p.textContent = "👊"; p.style.left = f.x + "px"; p.style.top = f.y + "px"; D.world.appendChild(p); setTimeout(() => p.remove(), 700);
      hit(f, w.power, "fist");
    } else {
      sound("zap");
      const s = document.createElement("span"); s.className = "shot"; s.textContent = w.icon;
      s.style.left = D.sub.x + "px"; s.style.top = D.sub.y + "px"; D.world.appendChild(s);
      requestAnimationFrame(() => { s.style.left = f.x + "px"; s.style.top = f.y + "px"; });
      setTimeout(() => { s.remove(); if (D.fish.includes(f)) hit(f, w.power, "gun"); }, 260);
    }
  }
  function hit(f, power, how) {
    const now = Date.now(), a = f.a;
    f.el.classList.remove("hit"); void f.el.offsetWidth; f.el.classList.add("hit");
    const need = a.size === "S" ? 1 : a.value >= 200 ? 3 : 2;
    f.hits += power;
    if (f.hits >= need) {
      f.hits = 0; f.dizzyUntil = now + 9000; f.angryUntil = 0; f.puffUntil = 0;
      say(`💫 The ${a.name} is dizzy! Quick, press <b>2️⃣ 🤲 Catch it</b> before it wakes up!`);
    } else {
      // It fights back!
      if (defend(f, how)) { renderSide(); return; }
      const left = Math.ceil((need - f.hits) / (how === "fist" ? 0.5 : power));
      if (a.danger && a.danger.type === "chase") { f.angryUntil = now + 6000; say(`😠 Bonk! The ${a.name} is angry! It needs ${left} more hit${left > 1 ? "s" : ""}. Don't get too close or it'll bite!`); }
      else { f.fleeUntil = now + 1200; say(`Bonk! The ${a.name} needs ${left} more hit${left > 1 ? "s" : ""} to get dizzy.`); }
    }
    renderSide();
  }

  function catchIt(tool) {
    const f = D.sel; if (!f) return;
    const a = f.a, now = Date.now();
    if (f.pet) { say(`😊 That's your friend ${f.pet.name}! Friends are for playing with, not catching.`); return; }
    if (a.protect) { say(`🛡️ The ${a.name} is a protected animal, so you can't catch it. Make friends with it instead! 🍤`); return; }
    if (tool === "grab" && a.size === "B") { say(`🕸️ The ${a.name} is too big to grab! Use a <b>Net</b> 🕸️ (slot 6).`); return; }
    if (tool === "net" && a.size === "S") { say(`✋ The ${a.name} is small. Use <b>Grab</b> ✋ (slot 5) to put it in your tank.`); return; }
    if (now > f.dizzyUntil) {
      f.fleeUntil = now + 3000;
      if (!defend(f, "catch")) say(`💨 The ${a.name} isn't dizzy, so it swam away! Make it dizzy first with 👊 💫 or ⚡.`);
      if (a.danger && a.danger.type === "chase") { f.fleeUntil = 0; f.angryUntil = now + 5000; say(`😠 The ${a.name} isn't dizzy, and now it's angry! Don't get too close!`); }
      return;
    }
    // Sometimes you miss!
    const missed = () => {
      sound("sad");
      f.el.classList.remove("hit"); void f.el.offsetWidth; f.el.classList.add("hit");
      say(pick(a.size === "S"
        ? [`😅 Whoops! The ${a.name} wiggled out of your hands! Try again, quick!`, `💦 Splash! You missed the ${a.name}! It's still dizzy, try again!`, `🫣 So slippery! The ${a.name} slid right through your fingers. Try again!`]
        : [`😅 The net missed the ${a.name}! You pull it back in. Try again, quick!`, `💦 Whoosh! The net flopped next to the ${a.name}. Try again!`]));
    };
    if (a.size === "S") {
      if (dist(f) > 90) { say("✋ Swim closer to grab it!"); return; }
      if (S.tank.length >= val("tank")) { say(`🎒 Your tank is full (${S.tank.length}/${val("tank")})! Go up to the 🚤 boat to sell, or buy a bigger tank.`); return; }
      if (Math.random() < 0.25) { missed(); return; }
      S.tank.push(a.id); sound("bubble");
      floatText(`🎒 +1 ${a.name}`, f.x, f.y);
      removeFish(f);
      say(`🎒 You put the ${a.name} in your tank! (${S.tank.length}/${val("tank")}) Sell it at the 🚤 boat for ${money(a.value)}.`);
    } else {
      if (dist(f) > 200) { say("🕸️ Swim closer to throw the net!"); return; }
      if (S.nets < 1) { say("🕸️ You don't have any nets! Buy some at the 🚤 boat."); return; }
      if (Math.random() < 0.35) { missed(); return; }
      S.nets--;
      liftUp(f);
    }
    save(); hud(); renderHotbar(); renderSide();
  }
  // A big animal goes in the net, and the helicopter pulls it up to your boat
  function liftUp(f) {
    f.lifted = true; f.dizzyUntil = Date.now() + 99999;
    f.tag.textContent = "🕸️";
    if (D.sel === f) { D.sel = null; f.el.classList.remove("sel"); }
    sound("bubble");
    const top = Math.max(SKY - 40, D.cam.y + 60);
    const copter = document.createElement("span"); copter.className = "copter"; copter.textContent = "🚁";
    copter.style.left = f.x + "px"; copter.style.top = top + "px";
    const rope = document.createElement("span"); rope.className = "rope";
    rope.style.left = f.x + "px"; rope.style.top = top + "px"; rope.style.height = Math.max(0, f.y - top) + "px";
    D.world.append(copter, rope);
    say(`🚁 Here comes the helicopter! It's pulling the ${f.a.name} up in the net...`);
    setTimeout(() => {
      f.el.classList.add("lifted");
      f.el.style.transform = `translate(${f.x}px, ${top}px) translate(-50%, -50%)`;
      rope.style.transition = "height 2.4s ease-in"; rope.style.height = "0px";
    }, 400);
    setTimeout(() => {
      copter.remove(); rope.remove(); removeFish(f);
      S.catch.push(f.a.id); sound("cash"); save(); hud();
      say(`🚁 The helicopter took the ${f.a.name} to your 🚤 boat! Sell it there for ${money(f.a.value)}.`);
    }, 3000);
  }

  function feed() {
    const f = D.sel; if (!f) return;
    if (S.food < 1) { say("🍤 You're out of fish food! Buy more at the 🚤 boat."); return; }
    if (dist(f) > 130) { say("🍤 Swim closer to feed it!"); return; }
    S.food--; sound("bubble");
    const p = document.createElement("span"); p.className = "pop"; p.textContent = "🍤"; p.style.left = f.x + "px"; p.style.top = f.y + "px"; D.world.appendChild(p); setTimeout(() => p.remove(), 700);
    const now = Date.now();
    renderHotbar();
    if (f.pet) { say(`😋 ${f.pet.name} loves the snack! Yum!`); save(); hud(); return; }
    f.love++; f.angryUntil = 0; f.fleeUntil = 0;
    if (f.a.danger) f.calmUntil = now + 30000;
    const need = f.a.size === "S" ? 3 : 5;
    if (f.love >= need) {
      if (S.pets.length >= MAX_PETS) { say(`💛 The ${f.a.name} loves you, but you already have ${MAX_PETS} animal friends!`); }
      else {
        popup({
          art: `💛${emo(f.a)}💛`, title: `The ${f.a.name} wants to be your friend!`,
          html: `<p>It likes you now! Give your new friend a name:</p><input class="name-input" id="petName" maxlength="16" placeholder="Bubbles">`,
          buttons: [{ label: "😊 Yes! Let's be friends", cls: "green", fn: () => {
            const name = (($("petName") || {}).value || "").trim() || "Bubbles";
            const p = { id: f.a.id, name };
            S.pets.push(p); f.pet = p; f.love = 99; f.calmUntil = Infinity; f.el.querySelector(".nm").textContent = name; f.greetAgain = Date.now() + 15000;
            sound("ding"); save(); renderSide();
            say(`😊 ${name} the ${f.a.name.toLowerCase()} is your friend now! It keeps swimming around here, and when it sees you, it comes over to say hi.`);
          } }, { label: "Not now", cls: "quiet" }],
        });
        setTimeout(() => { const el = $("petName"); if (el) el.focus(); }, 50);
      }
    } else say(`🍤 The ${f.a.name} ate the snack! 💛 ${f.love}/${need}${f.a.danger ? " (it feels calm now 😌)" : ""}`);
    save(); hud(); renderSide();
  }

  // ---------- The panel on the side ----------
  function animalInfo(a, prefix) {
    return `<img class="photo" id="${prefix}Img" alt=""><span class="credit" id="${prefix}Cr"></span><p>${a.about}</p>` +
      `<div class="stats"><div>${a.land ? "🏖️ Lives <b>on the beach, in burrows</b>" : `📏 Lives <b>${meters(a.d[0])} to ${meters(a.d[1])} deep</b>`}</div><div>🍽️ Eats <b>${a.eats}</b></div>` +
      `<div>📐 Size <b>${a.size === "S" ? "Small" : "Big"}</b></div>` + (a.protect ? `<div>🛡️ <b>Protected</b></div>` : `<div>💰 Sells for <b>${money(a.value)}</b></div>`) +
      (a.danger ? `<div>⚠️ Danger <b>${{ chase: "Bites if you get too close!", zap: "Zaps with electricity!", sting: a.danger.verb === "bit" ? "Venom bite if you bump it" : "Stings if you bump it" }[a.danger.type]}</b></div>` : "") +
      (DEFENSE[a.id] ? `<div>🛡️ Defense <b>${{ ink: "Squirts ink!", goo: "Squirts glowing goo!", puff: "Puffs up into a spiky ball!", threads: "Shoots sticky threads!", spine: "Sharp spines!", zap: "Electric zap!", sting: "Stingers!" }[DEFENSE[a.id]]}</b></div>` : "") + `</div>`;
  }
  function renderSide() {
    if (!D) return;
    const f = D.sel;
    let h = "";
    if (!f) {
      const z = zoneAt(D.map.y2d(D.sub.y));
      h += `<h2>${D.P.icon} ${D.P.name}</h2><p><b>${D.P.where}</b>. ${D.P.about}</p>`;
      h += `<p>🌊 <b>${z.name}</b>: ${z.fact}</p>`;
      if (atDock()) h += `<button type="button" class="act green" data-act="dock">🏖️ Go up on the deck<small>Sell 💰, fix your sub 🔧, rest 🩹, shop 🛒, fish 🎣 and dig for crabs 🦀</small></button>`;
      if (inSub()) h += `<p>🚢 You're in your <b>submarine</b>. It can go down to ${meters(val("hull"))}.</p>` +
        (D.map.y2d(D.sub.y) <= DIVER_MAX ? `<button type="button" class="act" data-act="getout">🏊 Get out and swim (E)<small>Park the sub right here and jump in the water</small></button>`
        : `<p>🏊 To get out and swim, go up higher than ${DIVER_MAX} m first. It's too deep for people here!</p>`);
      else h += nearParked() ? `<button type="button" class="act" data-act="getin">🚢 Get in your submarine<small>Dive deeper than ${DIVER_MAX} m, down to ${meters(val("hull"))}</small></button>`
        : `<p>🏊 You're <b>swimming</b> with a scuba tank! Divers can only go about ${DIVER_MAX} m deep. To go deeper, get in your 🚢 <b>submarine</b>. Swim to where you parked it and press <b>E</b> or click it.</p>`;
      h += `<div class="howto"><b>🎯 How to play</b><br>🕹️ Click in the water to swim (or arrow keys).<br>🔍 <b>Click an animal</b> and buttons show up: <b>🎯 Hunt it</b>, <b>🤲 Catch it</b> or <b>🍤 Feed it</b>.<br>` +
        `💰 Swim up to the top, go up on the 🏖️ <b>deck</b>, and sell what you caught.<br>🫧 Come up for air before it runs out!</div>`;
      if (S.pets.length) h += `<p>😊 Your animal friends here: ${D.fish.filter((x) => x.pet).map((x) => `${x.a.e} ${x.pet.name}`).join(", ") || "none (they live somewhere else)"}. Swim around to find them!</p>`;
    } else {
      const a = f.a;
      h += `<h2><span class="big">${emo(a)}</span>${f.pet ? `${f.pet.name} the ` : ""}${a.name}</h2>`;
      if (f.pet) h += `<p>😊 This is your friend! It lives here, and when it sees you it swims over to say hi.</p>`;
      else if (a.protect) h += `<p class="warn" style="background:rgba(80,200,120,0.25)">🛡️ <b>Protected animal!</b> It's against the rules to hunt it, so people can help keep these animals safe. You can feed it and make friends!</p>`;
      h += `<p id="distLine"></p>`;
      // What can you do? Big buttons, with steps
      if (!a.protect && !f.pet) {
        const w = WEAPONS[bestWeapon()], dizzy = Date.now() < f.dizzyUntil;
        h += `<div class="howto"><b>🎯 What do you want to do?</b><br>To catch it, first make it dizzy 💫, then catch it. Swim close to it first!</div>`;
        h += `<button type="button" class="act red" data-act="hunt">${dizzy ? "✅" : "1️⃣"} 🎯 Hunt it: make it dizzy<small>${w.icon} ${wid2text(bestWeapon())}${a.size === "S" ? "" : `. Big animals need ${a.value >= 200 ? "3" : "2"} hits`}</small></button>`;
        h += `<button type="button" class="act ${dizzy ? "green" : ""}" data-act="catch">2️⃣ 🤲 Catch it${dizzy ? " NOW!" : ""}<small>${a.size === "S" ? `Small: it goes in your 🎒 tank (${S.tank.length}/${val("tank")})` : `Big: 🕸️ net it, and the 🚁 helicopter takes it up (${S.nets} nets)`}. Only works when it's dizzy!</small></button>`;
      }
      h += `<button type="button" class="act ${a.protect || f.pet ? "green" : "quiet"}" data-act="feed" ${S.food < 1 ? "disabled" : ""}>🍤 Feed it${f.pet ? "" : ": make friends"}<small>${S.food} food left${f.pet ? "" : ` · Feed it ${a.size === "S" ? 3 : 5} times and it becomes your friend`}</small></button>`;
      h += animalInfo(a, "side");
      h += `<button type="button" class="act quiet" data-act="unsel">Close</button>`;
    }
    $("side").innerHTML = h;
    if (f) loadPhoto(f.a, "sideImg", "sideCr");
    updateDistLine();
  }
  function updateDistLine() {
    const el = $("distLine");
    if (!el || !D || !D.sel) return;
    const f = D.sel, now = Date.now();
    if (!D.fish.includes(f)) { D.sel = null; renderSide(); return; }
    const d = dist(f);
    const parts = [];
    if (now < f.dizzyUntil && !f.lifted) parts.push(`💫 <b>Dizzy for ${Math.ceil((f.dizzyUntil - now) / 1000)} more seconds!</b>`);
    if (now < f.puffUntil) parts.push("💢 <b>Puffed up!</b>");
    parts.push(d < 15 ? "📍 Right next to you!" : `📍 ${Math.round(d / 10)} steps away`);
    el.innerHTML = parts.join(" · ");
  }
  $("side").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b || !D) return;
    const a = b.dataset.act;
    if (a === "unsel") { if (D.sel) D.sel.el.classList.remove("sel"); D.sel = null; renderSide(); }
    else if (a === "dock") openDock();
    else if (a === "getin") getInSub();
    else if (a === "getout") getOut();
    else if (a === "hunt") attack(bestWeapon());
    else if (a === "catch" && D.sel) catchIt(D.sel.a.size === "S" ? "grab" : "net");
    else if (a === "feed") feed();
  });

  function renderHotbar() {
    $("hotbar").innerHTML = SLOTS.map((s, i) => {
      const locked = (s.id === "dizzy" || s.id === "zap") && !S.weapons[s.id];
      const cnt = s.id === "net" ? S.nets : s.id === "food" ? S.food : "";
      return `<button type="button" class="slot ${S.slot === s.id ? "on" : ""} ${locked ? "locked" : ""}" data-slot="${s.id}" title="${s.name}${locked ? " (buy it at the boat)" : ""}">` +
        `<span class="key">${i + 1}</span>${locked ? "🔒" : s.icon}<span class="cnt">${cnt}</span><span class="nm">${s.name}</span></button>`;
    }).join("");
  }
  $("hotbar").addEventListener("click", (e) => { const b = e.target.closest("[data-slot]"); if (b && D) pickSlot(b.dataset.slot); });

  function hud() {
    if (!D) return;
    const depth = D.map.y2d(D.sub.y), maxAir = val("air");
    const airLow = D.air < maxAir * 0.25, hullLow = health() < 30;
    const bar = (v, max, color) => `<span class="bar"><i style="width:${clamp(v / max * 100, 0, 100)}%;background:${color}"></i></span>`;
    $("res").innerHTML =
      `<span class="chip">💰 <span class="lbl">Money</span> ${money(S.money)}</span>` +
      `<span class="chip ${airLow ? "low" : ""}">🫧 <span class="lbl">Air</span> ${bar(D.air, maxAir, airLow ? "#ff6b6b" : "#7fd8ff")} ${Math.ceil(D.air)}s</span>` +
      `<span class="chip ${hullLow ? "low" : ""}">❤️ <span class="lbl">${inSub() ? "Sub health" : "Your health"}</span> ${bar(health(), 100, hullLow ? "#ff6b6b" : "#4cc38a")}</span>` +
      `<span class="chip ${depth > maxDepth() ? "low" : ""}">📏 <span class="lbl">Depth</span> ${meters(depth)} <span class="lbl">(${inSub() ? "🚢 sub" : "🏊 you"} can go ${meters(maxDepth())})</span></span>` +
      `<span class="chip">🎒 <span class="lbl">Fish tank</span> ${S.tank.length}/${val("tank")}</span>` +
      `<span class="chip">🚁 <span class="lbl">Big catches at the boat</span> ${S.catch.length}</span>`;
    const dm = $("depthMark");
    if (dm) dm.innerHTML = `📏 ${meters(depth)} · ${zoneAt(depth).name}${airLow ? " · 🫧 Low air! Go up!" : ""}`;
    $("boatBtn").disabled = !atTop();
    $("boatBtn").title = !atTop() ? "Swim up to the top to visit your boat" : "Visit your boat";
    // The "go on land" button shows up when you're at the dock
    const sideDock = $("side").querySelector('[data-act="dock"]'), sideIn = $("side").querySelector('[data-act="getin"]');
    const sideOut = $("side").querySelector('[data-act="getout"]'), canOut = inSub() && depth <= DIVER_MAX;
    if (!D.sel && (!!sideDock !== atDock() || !!sideIn !== nearParked() || !!sideOut !== canOut)) renderSide();
  }

  // ---------- The little map ----------
  function drawMinimap() {
    const cv = $("minimap");
    if (!cv) return;
    const g = cv.getContext("2d"), mw = cv.width, mh = cv.height, sx = mw / W, sy = mh / D.map.H;
    const c = D.P.water, grad = g.createLinearGradient(0, 0, 0, mh);
    grad.addColorStop(0, c[0]); grad.addColorStop(0.3, c[1]); grad.addColorStop(0.7, c[2]); grad.addColorStop(1, c[3]);
    g.fillStyle = grad; g.fillRect(0, 0, mw, mh);
    g.fillStyle = "#bfe6ff"; g.fillRect(0, 0, mw, SKY * sy);
    g.fillStyle = "#5b5148"; g.fillRect(0, (SKY - 50) * sy, LAND_W * sx, mh);
    g.fillStyle = LAND[D.place].ground; g.fillRect(0, (SKY - 56) * sy, LAND_W * sx, 3);
    g.fillStyle = D.P.floor; g.fillRect(0, D.map.floorY * sy, mw, mh);
    // Depth zone lines
    g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 1;
    ZONES.forEach((z) => { if (z.top > 0 && z.top < D.P.maxDepth) { const y = D.map.d2y(z.top) * sy; g.beginPath(); g.moveTo(0, y); g.lineTo(mw, y); g.stroke(); } });
    // Too deep for your sub
    if (val("hull") < D.P.maxDepth) { g.fillStyle = "rgba(255,60,60,0.25)"; g.fillRect(LAND_W * sx, D.map.d2y(val("hull")) * sy, mw, mh); }
    // Animals: red = dangerous, green = protected, white = others, gold = your friends
    D.fish.forEach((f) => {
      g.fillStyle = f.pet ? "#ffd257" : f.a.danger ? "#ff4b4b" : f.a.protect ? "#4cff9a" : "#ffffff";
      g.fillRect(f.x * sx - 1, f.y * sy - 1, 2.5, 2.5);
    });
    if (D.wreck) { g.fillStyle = "#ffb52e"; g.fillRect(D.wreck.x * sx - 3, D.wreck.y * sy - 4, 7, 5); }
    g.fillStyle = "#fff"; g.font = "9px sans-serif"; g.fillText("🚤", BOAT_X * sx - 5, SKY * sy + 2);
    // You
    g.fillStyle = "#ffe25a"; g.strokeStyle = "#000";
    g.beginPath(); g.arc(D.sub.x * sx, D.sub.y * sy, 3.5, 0, Math.PI * 2); g.fill(); g.stroke();
    const v = $("view");
    g.strokeStyle = "rgba(255,255,255,0.8)";
    g.strokeRect(D.cam.x * sx, D.cam.y * sy, v.clientWidth * sx, v.clientHeight * sy);
  }

  // =====================================================================
  //                  ON LAND: the dock, fishing, and the boat
  // =====================================================================
  let fishing = null;
  // ---------- The deck: a whole screen on land! ----------
  // Sell, fix, rest, fish, shop... and dig in the sand for crabs with your shovel
  const COLS = 12, ROWS = 6;
  // In the Arctic, only the top of the ground thaws in summer. Under it is permafrost: frozen all year!
  const iceRows = () => (D && D.place === "arctic" ? 2 : 0);
  const isIce = (r) => r >= ROWS - iceRows();
  // The shovel emoji is too new for lots of computers, so we draw our own little shovel
  const SHOVEL = `<svg class="shovel" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h6v2H9v8H7V4H5z" fill="#8b5a2b"/><path d="M4 12h8v5c0 3-2 5-4 5s-4-2-4-5z" fill="#9aa7b0" stroke="#5c6870" stroke-width="1"/></svg>`;
  const shov = (t) => String(t).replace(/🪏/g, SHOVEL);
  // Every place has its own deck, with its own things on top!
  const SCENE = {
    reef: { sky: "#8fd8ff", sun: "☀️", land: ["🌴", "⛱️", "🐢", "🌴", "🐚"], deck: ["🪣", "🎣", "🧴"], sea: ["🐬"], dig: "🏝️ Dig in the white coral sand" },
    kelp: { sky: "#b7d6e6", sun: "⛅", land: ["🌲", "🪨", "🦭", "🦭", "🪨"], deck: ["🪣", "🎣", "🧥"], sea: ["🌿", "🦦"], dig: "🌊 Dig in the wet sand where the waves wash in" },
    amazon: { sky: "#a9dcc0", sun: "🌦️", land: ["🌳", "🦜", "🛖", "🐒", "🌳"], deck: ["🛶", "🎣", "🍌"], sea: ["🪷"], dig: "🌳 Dig in the muddy riverbank" },
    arctic: { sky: "#d6ecf7", sun: "🌤️", land: ["🧊", "❄️", "🐻‍❄️", "⛺", "🧊"], deck: ["🧣", "🎣", "☕"], sea: ["🧊", "🦭"], dig: "❄️ Dig in the tundra soil (under it is frozen permafrost!)" },
    pacific: { sky: "#7fcfff", sun: "☀️", land: ["🌴", "🌺", "🥥", "🛖", "🌴"], deck: ["🪣", "🎣", "🍍"], sea: ["⛵"], dig: "🌺 Dig in the island sand" },
  };
  let dig = null;
  const beachCrabs = () => ANIMALS.filter((a) => a.land && a.places.includes(D.place));
  function newSand() {
    const crabs = beachCrabs();
    dig = { place: D.place, g: Array.from({ length: ROWS }, () => Array(COLS).fill(0)), crabs: [], info: null, note: "🪏 Click the sand to dig! See the little holes? Animals live in burrows under them." };
    if (!crabs.length) return;
    const n = 3 + (Math.random() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      // Rare crabs (like the coconut crab) don't show up very often
      const pool = crabs.filter((a) => !a.rare || Math.random() < 0.25);
      const a = pick(pool.length ? pool : crabs);
      let r, c, tries = 0;
      do { r = 1 + Math.floor(Math.random() * (ROWS - 1 - iceRows())); c = Math.floor(Math.random() * COLS); tries++; } while (tries < 50 && dig.crabs.some((k) => k.r === r && k.c === c));
      dig.crabs.push({ a, r, c, hole: c, out: false, until: 0, wig: 0 });
    }
  }
  function openDock() {
    if (!atDock()) return;
    deckOpen = true; keys.clear(); D.target = null;
    if (!dig || dig.place !== D.place) newSand();
    $("deck").hidden = false;
    sound("bubble");
    renderDeck();
    clearInterval(digTick); digTick = setInterval(crabTick, 200);
  }
  let digTick = 0;
  function closeDeck() {
    deckOpen = false; $("deck").hidden = true; clearInterval(digTick);
    // Any crab that was peeking out runs back down
    if (dig) dig.crabs.forEach((k) => { if (k.out) runAway(k, k.r, k.c); });
    sound("bubble"); say("🤿 Splash! You jumped back into the water.");
    renderSide(); hud();
  }
  function renderDeck() {
    if (!deckOpen) return;
    const L = LAND[D.place], fixCost = Math.ceil((100 - S.hull) / 2);
    let h = `<div class="deckhead"><span class="big">🏖️</span><h1>On the deck</h1><p>${L.name} · ${D.P.where}</p></div>` +
      `<p class="deckstats" id="deckStats"></p>` +
      `<div class="deckbtns">` +
      `<button type="button" data-deck="sell" class="green">💰 Sell<small>${S.tank.length + S.catch.length + (S.loot || []).length} to sell</small></button>` +
      `<button type="button" data-deck="fix" ${S.hull >= 100 || S.money < 1 ? "disabled" : ""}>🔧 Fix sub<small>${S.hull >= 100 ? "It's fine!" : money(fixCost)}</small></button>` +
      `<button type="button" data-deck="rest" ${S.hp >= 100 ? "disabled" : ""}>🩹 Rest<small>${S.hp >= 100 ? "You feel great!" : "Free!"}</small></button>` +
      `<button type="button" data-deck="fish">🎣 Fishing<small>From the dock</small></button>` +
      `<button type="button" data-deck="shop">🛒 Shop &amp; ✈️ Fly<small>Friends too</small></button>` +
      `<button type="button" data-deck="aqua">🏠 Aquarium<small>${(S.aqua || []).length} animals</small></button>` +
      `<button type="button" data-deck="night" class="${S.night ? "" : "night"}">${S.night ? "☀️ Wait for<small>morning</small>" : "🌙 Wait for<small>night</small>"}</button>` +
      `<button type="button" data-deck="water" class="quiet">🤿 Back in<small>the water</small></button>` +
      `</div>`;
    // A little picture of this place: the land, your deck, and the water with your boat
    const SC = SCENE[D.place];
    h += `<div class="scene" style="--sky:${S.night ? "#0d1a3a" : SC.sky};--sand:${L.ground};--sea:${S.night ? "#0a2a4a" : D.P.water[0]}">` +
      `<span class="sun">${S.night ? "🌙" : SC.sun}</span>` +
      `<div class="sc-land">${SC.land.map((x) => `<span>${x}</span>`).join("")}</div>` +
      `<div class="sc-deck"><span>🧍</span><span>${SC.deck.join("")}</span></div>` +
      `<div class="sc-sea"><span>🚤</span>${inSub() ? "<span>🚢</span>" : ""}${SC.sea.map((x) => `<span>${x}</span>`).join("")}</div></div>`;
    h += `<div class="beach" style="--sand:${D.place === "arctic" ? "#9b8466" : L.ground}"><div class="beachtop"><span>${SC.dig}</span><span class="tool">🪏 Shovel</span></div>`;
    if (!beachCrabs().length) {
      h += `<div class="frozen">🧊 The ground here is <b>frozen solid</b>! Near the North Pole, the ground stays frozen all year long. It's called <b>permafrost</b>. It's way too hard to dig, and no crabs live in burrows here. Brrr! 🥶</div>`;
    } else {
      h += `<div class="pit" id="pit"></div><div class="dignote" id="digNote"></div>` +
        `<button type="button" class="wave" data-deck="wave">${D.place === "arctic" ? "🌨️ Fresh snow falls (and new animals come)" : "🌊 A wave brings new sand (and new animals)"}</button>`;
    }
    h += `<div id="crabInfo"></div></div>`;
    h += `<p class="deckfact">🌍 <b>Did you know?</b> ${L.fact}</p>`;
    $("deckPanel").innerHTML = shov(h);
    deckStats(); renderPit(); showCrabInfo();
  }
  function deckStats() {
    const el = $("deckStats");
    if (el) el.innerHTML = `❤️ You <b>${Math.round(S.hp)}/100</b> · 🚢 Sub <b>${Math.round(S.hull)}/100</b> · 🎒 Tank <b>${S.tank.length}/${val("tank")}</b> · 💰 <b>${money(S.money)}</b>`;
  }
  function renderPit() {
    const pit = $("pit");
    if (!pit || !dig) return;
    const now = Date.now();
    let h = "";
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const dug = dig.g[r][c], k = dig.crabs.find((x) => x.r === r && x.c === c);
      let cls = "cell" + (dug ? " dug" : "") + (isIce(r) ? " ice" : "");
      // Little burrow holes on top of the sand show where crabs went down
      if (!dug && r === 0 && dig.crabs.some((x) => x.hole === c)) cls += " hole";
      if (k && !k.out && !dug && now < k.wig) cls += " wig";
      if (k && k.out) cls += " out";
      h += `<button type="button" class="${cls}" data-r="${r}" data-c="${c}">${k && k.out ? `<span class="crab">${emo(k.a)}</span>` : ""}</button>`;
    }
    pit.innerHTML = h;
    $("digNote").innerHTML = shov(dig.note);
  }
  function digNote(t) { if (dig) dig.note = t; const el = $("digNote"); if (el) el.innerHTML = shov(t); }
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const isSand = (r, c) => r >= 0 && r < ROWS && !isIce(r) && c >= 0 && c < COLS && !dig.g[r][c] && !dig.crabs.some((k) => k.r === r && k.c === c);
  function digAt(r, c) {
    const k = dig.crabs.find((x) => x.r === r && x.c === c);
    if (dig.g[r][c]) { if (k && k.out) grabCrab(k); return; }
    if (isIce(r)) { digNote("🧊 Clonk! That's <b>permafrost</b>: ground that stays frozen all year, hard as a rock. Animals can only dig in the soil above it."); sound("click"); return; }
    if (r > 0 && !N4.some(([dr, dc]) => dig.g[r + dr] && dig.g[r + dr][c + dc])) {
      digNote("🪏 That sand is too far down! Dig a tunnel to it, starting from the top.");
      return;
    }
    dig.g[r][c] = 1;
    sound("click");
    if (k && k.out) { grabCrab(k); return; } // it was stuck and peeking out: got it!
    if (k) {
      // Found one! It peeks out for a moment... grab it fast!
      k.out = true; k.until = Date.now() + 1300;
      sound("bubble");
      digNote(`${emo(k.a)} A ${k.a.name}! <b>Click it fast</b> to grab it before it digs away!`);
    } else {
      // Crabs close by feel the shovel and run away deeper
      let ran = false;
      dig.crabs.forEach((x) => {
        if (!x.out && Math.abs(x.r - r) <= 1 && Math.abs(x.c - c) <= 1 && Math.random() < 0.6) { runAway(x, r, c); ran = true; }
      });
      digNote(ran ? "💨 You felt something scurry away under the sand! Watch for wiggling sand and keep digging!" : pick(["🪏 Dig, dig, dig...", "🪏 Scoop! Just sand.", "🪏 Nothing here. Keep digging your tunnel!", "🐚 Just a little shell. Keep digging!"]));
    }
    renderPit();
  }
  // A crab digs away through the sand (it can't go through your tunnels!)
  function runAway(k, fr, fc) {
    let moved = false;
    for (let step = 0; step < 2; step++) {
      const opts = N4.map(([dr, dc]) => [k.r + dr, k.c + dc]).filter(([r, c]) => r >= 1 && isSand(r, c));
      if (!opts.length) break;
      opts.sort((p, q) => (Math.hypot(q[0] - fr, q[1] - fc) + Math.random()) - (Math.hypot(p[0] - fr, p[1] - fc) + Math.random()));
      [k.r, k.c] = opts[0]; moved = true;
    }
    k.out = false;
    k.wig = Date.now() + 900;
    if (!moved) { k.out = true; k.until = Infinity; } // nowhere to go: it's stuck in your tunnel!
    return moved;
  }
  function crabTick() {
    if (!dig || !deckOpen || popOpen) return;
    const now = Date.now();
    let change = false;
    dig.crabs.forEach((k) => {
      if (k.out && now > k.until) {
        if (runAway(k, k.r, k.c)) { digNote(`💨 Too slow! It dug back into the ground. Look for the wiggling sand and follow it with your tunnel!`); sound("bubble"); }
        else digNote(`😮 It's stuck! There's nothing around it to dig into. <b>Click it</b> to grab it!`);
        change = true;
      }
      if (!k.out && k.wig && now > k.wig) { k.wig = 0; change = true; }
    });
    // Sometimes a hidden crab moves a little, and the sand wiggles
    if (Math.random() < 0.035) { const k = pick(dig.crabs.filter((x) => !x.out)); if (k) { k.wig = now + 700; change = true; } }
    if (change) renderPit();
  }
  function grabCrab(k) {
    const a = k.a;
    dig.crabs = dig.crabs.filter((x) => x !== k);
    const isNew = !S.book[a.id];
    if (isNew) { S.book[a.id] = true; S.money += 10; }
    let msg;
    if (a.protect) { msg = `🛡️ You caught a <b>${a.name}</b>! It's a protected animal, so you take a good look and gently let it go. 👋`; sound("ding"); }
    else if (S.tank.length < val("tank")) { S.tank.push(a.id); msg = `🎉 You grabbed a <b>${a.name}</b>! It goes in your 🎒 tank (${S.tank.length}/${val("tank")}). Sells for ${money(a.value)}.`; sound("ding"); }
    else { msg = `🦀 You caught a <b>${a.name}</b>, but your 🎒 tank is full, so you let it go. Sell some fish first!`; sound("click"); }
    if (isNew) msg += ` 📖 New in your Sea Book! +$10`;
    if (!dig.crabs.length) msg += `<br>🎉 You found every animal! Click the 🌊 wave for new sand.`;
    dig.info = a.id;
    save(); hud();
    digNote(msg); renderPit(); deckStats(); showCrabInfo();
  }
  function showCrabInfo() {
    const box = $("crabInfo");
    if (!box || !dig || !dig.info) return;
    const a = BY_ID[dig.info];
    box.innerHTML = `<h3>${emo(a)} ${a.name}</h3>` + animalInfo(a, "crab");
    loadPhoto(a, "crabImg", "crabCr");
  }
  $("deckPanel").addEventListener("click", (e) => {
    const cell = e.target.closest(".cell");
    if (cell) { digAt(+cell.dataset.r, +cell.dataset.c); return; }
    const b = e.target.closest("[data-deck]");
    if (!b || b.disabled) return;
    const a = b.dataset.deck;
    sound("click");
    if (a === "sell") openBoat("sell");
    else if (a === "shop") openBoat("shop");
    else if (a === "fish") startFishing();
    else if (a === "water") closeDeck();
    else if (a === "aqua") openAquarium();
    else if (a === "night") toggleNight();
    else if (a === "fix") {
      const cost = Math.min(S.money, Math.ceil((100 - S.hull) / 2));
      S.money -= cost; S.hull = Math.min(100, S.hull + cost * 2); sound("ding"); save(); hud();
      say("🔧 Bang bang, tighten tighten... your submarine is fixed!"); renderDeck();
    } else if (a === "rest") {
      S.hp = 100; sound("ding"); save(); hud(); say("🩹 You had a snack and a little rest in the sun. You feel great!"); renderDeck();
    } else if (a === "wave") {
      sound("bubble"); newSand(); dig.note = "🌊 Whoosh! A wave washed in fresh sand. New animals dug burrows. Look for the holes!"; renderDeck();
    }
  });
  // ---------- Day and night ----------
  function toggleNight() {
    S.night = !S.night;
    deckOpen = false; $("deck").hidden = true; clearInterval(digTick);
    startDive(D.place);
    sound(S.night ? "bubble" : "ding");
    if (!S.night) { say("☀️ Good morning! The glowing animals swam back down into the deep, dark water."); return; }
    const list = ANIMALS.filter((a) => a.places.includes(D.place) && a.glow && !a.land);
    const html = D.P.fresh
      ? `<p>It's dark on the Amazon River. 🌙</p><p>💡 <b>Real fact:</b> almost no animals in fresh water can make their own light. Glowing animals live in the salty sea! But at night the <b>black caiman</b> comes out to hunt, and its eyes shine red in your lights. 😬</p>`
      : `<p>🌙 Every night, <b>billions</b> of sea animals swim up from the deep, dark water to eat near the top. In the morning they swim back down. It's the <b>biggest animal journey on Earth</b>!</p>` +
        `<p>Lots of them make their own light. That's called <b>bioluminescence</b>. Look for them glowing in the dark:</p><p style="font-size:22px">${list.map((a) => emo(a)).join(" ")}</p>` +
        `<p>✨ The tiny sparkles in the water are glowing plankton. Swim through them!</p>`;
    popup({ art: "🌙✨", title: "Night dive!", html, buttons: [{ label: "Let's dive! 🔦", cls: "green" }] });
  }

  // ---------- Home aquarium: keep your favorite animals ----------
  let aquaDark = false, aquaInfo = "";
  function openAquarium() {
    S.aqua = S.aqua || [];
    const size = S.aquaBig ? AQUA_BIG : AQUA_SIZE;
    let tank = `<div class="aquarium${aquaDark ? " lightsoff" : ""}"><div class="aq-sand"></div><span class="aq-deco" style="left:8%">🪸</span><span class="aq-deco" style="left:70%">🪨</span><span class="aq-deco" style="left:86%">🌿</span>`;
    S.aqua.forEach((id, i) => {
      const a = BY_ID[id];
      if (!a) return;
      const top = 12 + ((i * 37) % 62), dur = 7 + ((i * 13) % 9);
      const glow = a.glow ? `drop-shadow(0 0 ${aquaDark ? 12 : 5}px ${a.glow})` : "";
      tank += `<button type="button" class="aq-fish${a.glow ? " glows" : ""}" data-aq="look-${i}" style="top:${top}%;animation-duration:${dur}s;animation-delay:-${i * 1.7}s;font-size:${(a.scale || 1) * 30}px"><span style="display:inline-block;filter:${a.f || ""} ${glow}">${a.e}</span></button>`;
    });
    if (!S.aqua.length) tank += `<div class="aq-empty">Your aquarium is empty! 🫧<br>Catch small animals ✋, then press <b>🏠 Keep</b> at the 🚤 boat (💰 Sell).</div>`;
    tank += `</div>`;
    const glowing = S.aqua.filter((id) => BY_ID[id] && BY_ID[id].glow).length;
    let html = tank + `<p class="aq-info">${aquaInfo || `🐠 ${S.aqua.length}/${size} animals. Click an animal to learn about it.`}</p><div class="rows">`;
    html += `<div class="row"><span class="ico">💡</span><span class="txt"><b>${aquaDark ? "Turn the lights on" : "Turn the lights off"}</b>${glowing ? `See your ${glowing} glowing animal${glowing > 1 ? "s" : ""} shine in the dark!` : "Glowing animals shine in the dark. Catch some on a 🌙 night dive!"}</span><button type="button" data-aq="lights">${aquaDark ? "☀️ On" : "🌙 Off"}</button></div>`;
    html += `<div class="row"><span class="ico">🎟️</span><span class="txt"><b>Visitors</b>People pay ${money(TICKET)} per animal to see your aquarium every time you go diving.</span><button type="button" data-aq="cash" ${S.aquaCash ? "" : "disabled"}>Collect ${money(S.aquaCash || 0)}</button></div>`;
    if (!S.aquaBig) html += `<div class="row"><span class="ico">🏠</span><span class="txt"><b>Bigger aquarium</b>Room for ${AQUA_BIG} animals instead of ${AQUA_SIZE}.</span><button type="button" data-aq="big" ${S.money < AQUA_BIG_COST ? "disabled" : ""}>${money(AQUA_BIG_COST)}</button></div>`;
    html += `</div>`;
    popup({ replace: true, art: "🏠🐠", title: "Your home aquarium", html, buttons: [{ label: "Back to the deck", cls: "quiet" }] });
  }
  $("popBody").addEventListener("click", (e) => {
    const b = e.target.closest("[data-aq]");
    if (!b || b.disabled) return;
    const k = b.dataset.aq;
    sound("click");
    if (k === "lights") { aquaDark = !aquaDark; aquaInfo = aquaDark ? "🌙 Lights off! Who glows in the dark?" : ""; }
    else if (k === "cash") { S.money += S.aquaCash; aquaInfo = `🎟️ You collected ${money(S.aquaCash)} from happy visitors!`; S.aquaCash = 0; sound("cash"); }
    else if (k === "big") { S.money -= AQUA_BIG_COST; S.aquaBig = true; aquaInfo = `🏠 Your aquarium is bigger now! Room for ${AQUA_BIG} animals.`; sound("ding"); }
    else if (k.startsWith("look-")) {
      const i = +k.slice(5), a = BY_ID[S.aqua[i]];
      aquaInfo = `${emo(a)} <b>${a.name}</b>: ${pick(a.facts)} <button type="button" class="aq-free" data-aq="free-${i}">🌊 Let it go</button>`;
    } else if (k.startsWith("free-")) {
      const i = +k.slice(5), a = BY_ID[S.aqua[i]];
      S.aqua.splice(i, 1);
      aquaInfo = `🌊 Bye bye, ${a.name}! You took it back to the sea. It swam away happily.`;
      sound("bubble");
    }
    save(); hud(); openAquarium();
  });

  // Fishing: click to throw, wait, and when the float shakes, click fast!
  function startFishing() {
    fishing = { state: "ready", timer: 0 };
    popup({
      replace: true, art: "🎣", title: "Fishing from the dock",
      html: `<p>Click the water to throw your line. Wait... when the float shakes, <b>click fast!</b></p>` +
        `<div class="pond" id="pond"><span class="rod">🎣</span><span class="say" id="pondSay">Click to throw your line!</span></div>` +
        `<p class="note" id="fishNote">🎒 Tank: ${S.tank.length}/${val("tank")}</p>`,
      buttons: [{ label: "Done fishing", cls: "quiet" }],
    });
    $("pond").addEventListener("click", pondClick);
  }
  function pondClick() {
    if (!fishing) return;
    const pond = $("pond"), sayEl = $("pondSay");
    clearTimeout(fishing.timer);
    if (fishing.state === "ready") {
      fishing.state = "wait";
      sound("bubble");
      pond.querySelectorAll(".bob,.ripple").forEach((x) => x.remove());
      pond.insertAdjacentHTML("beforeend", `<span class="ripple"></span><span class="bob" id="bob">🔴</span>`);
      sayEl.textContent = "Waiting for a bite... shhh!";
      fishing.timer = setTimeout(() => {
        if (!fishing) return;
        fishing.state = "bite";
        $("bob").classList.add("shake"); sayEl.textContent = "❗ A BITE! Click NOW!"; sound("click");
        fishing.timer = setTimeout(() => { if (!fishing) return; fishing.state = "ready"; $("bob").classList.remove("shake"); sayEl.textContent = "💨 It got away! Click to try again."; }, 1100);
      }, rand(1800, 5000));
    } else if (fishing.state === "wait") {
      fishing.state = "ready";
      pond.querySelectorAll(".bob,.ripple").forEach((x) => x.remove());
      sayEl.textContent = "😅 Too early! You scared the fish. Click to throw again.";
    } else if (fishing.state === "bite") {
      fishing.state = "ready";
      pond.querySelectorAll(".bob,.ripple").forEach((x) => x.remove());
      sound("reel");
      const pool = ANIMALS.filter((a) => !a.land && a.places.includes(D.place) && a.d[0] <= 20 && !a.protect && !a.danger);
      const small = pool.filter((a) => a.size === "S"), big = pool.filter((a) => a.size === "B");
      const a = big.length && Math.random() < 0.15 ? pick(big) : pick(small.length ? small : pool);
      if (!a) { sayEl.textContent = "Just an old boot! 👢 Click to try again."; return; }
      const isNew = !S.book[a.id];
      if (isNew) { S.book[a.id] = true; S.money += 10; }
      let where = "";
      if (a.size === "B") { S.catch.push(a.id); where = "It's big, so it goes on your 🚤 boat."; }
      else if (S.tank.length < val("tank")) { S.tank.push(a.id); where = `It goes in your 🎒 tank (${S.tank.length}/${val("tank")}).`; }
      else where = "Your 🎒 tank is full, so you let it go. 👋";
      save(); hud();
      sayEl.innerHTML = `🎉 You caught a ${a.name}! Click to fish again.`;
      $("fishNote").innerHTML = `<b>${a.e} ${a.name}</b>${isNew ? " (new in your 📖 Sea Book! +$10)" : ""}: ${where} Sells for ${money(a.value)}.<br>${a.about}`;
    }
  }

  // ---------- The boat: sell, shop, pets, fly ----------
  let boatTab = "sell";
  function openBoat(tab) {
    if (!D || !atTop()) return;
    boatTab = tab || boatTab;
    const tabs = [["sell", "💰 Sell"], ["shop", "🛒 Shop"], ["pets", "😊 Friends"], ["fly", "✈️ Fly"]];
    let body = `<div class="tabs">${tabs.map(([k, n]) => `<button type="button" data-tab="${k}" class="${boatTab === k ? "on" : ""}">${n}</button>`).join("")}</div>`;
    body += `<p style="margin:4px 0"><b>💰 You have ${money(S.money)}</b></p><div class="rows">`;
    if (boatTab === "sell") {
      const all = [...S.tank, ...S.catch], loot = S.loot || [];
      if (!all.length && !loot.length) body += `<p>Nothing to sell yet! Make animals dizzy 💫, then ✋ grab small ones into your tank or 🕸️ net big ones. You can also 🎣 fish from the dock!</p>`;
      const counts = {};
      all.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
      Object.entries(counts).forEach(([id, n]) => {
        const a = BY_ID[id];
        const canKeep = S.tank.includes(id) && a.size === "S";
        body += `<div class="row"><span class="ico">${emo(a)}</span><span class="txt"><b>${a.name} ×${n}</b>${money(a.value)} each${a.glow ? " · ✨ glows" : ""}</span><b>${money(a.value * n)}</b>` +
          (canKeep ? `<button type="button" data-buy="keep-${id}" title="Put one in your home aquarium">🏠 Keep</button>` : "") + `</div>`;
      });
      if (all.length) body += `<p class="note" style="margin:2px 0">🏠 <b>Keep</b> puts your favorite small animals in your home aquarium. Big ones are too big for it!</p>`;
      const lc = {};
      loot.forEach((id) => { lc[id] = (lc[id] || 0) + 1; });
      Object.entries(lc).forEach(([id, n]) => { const t = LOOT[id]; body += `<div class="row"><span class="ico">${t.e}</span><span class="txt"><b>${t.name} ×${n}</b>Treasure! ${money(t.value)} each</span><b>${money(t.value * n)}</b></div>`; });
      const total = all.reduce((s, id) => s + BY_ID[id].value, 0) + loot.reduce((s, id) => s + LOOT[id].value, 0);
      if (all.length || loot.length) body += `<button type="button" class="big-btn green" data-buy="sell">💰 Sell everything for ${money(total)}</button>`;
    } else if (boatTab === "shop") {
      body += `<div class="row"><span class="ico">🔧</span><span class="txt"><b>Fix your sub</b>❤️ Sub health ${Math.round(S.hull)}/100</span><button type="button" data-buy="fix" ${S.hull >= 100 || S.money < 1 ? "disabled" : ""}>${money(Math.ceil((100 - S.hull) / 2))}</button></div>`;
      body += `<div class="row"><span class="ico">🕸️</span><span class="txt"><b>Net</b>For catching big animals. You have ${S.nets}.</span><button type="button" data-buy="net" ${S.money < NET_COST ? "disabled" : ""}>${money(NET_COST)}</button></div>`;
      body += `<div class="row"><span class="ico">🍤</span><span class="txt"><b>Fish food ×${FOOD_PACK}</b>Feed animals to make friends. You have ${S.food}.</span><button type="button" data-buy="food" ${S.money < FOOD_COST ? "disabled" : ""}>${money(FOOD_COST)}</button></div>`;
      Object.entries(WEAPONS).forEach(([k, w]) => {
        if (k === "fist") return;
        body += `<div class="row"><span class="ico">${w.icon}</span><span class="txt"><b>${w.name}</b>${w.desc}</span>${S.weapons[k] ? "<b>✅ Yours</b>" : `<button type="button" data-buy="w-${k}" ${S.money < w.cost ? "disabled" : ""}>${money(w.cost)}</button>`}</div>`;
      });
      Object.entries(UP).forEach(([k, u]) => {
        const lv = S.up[k], max = lv >= u.vals.length - 1;
        body += `<div class="row"><span class="ico">${u.icon}</span><span class="txt"><b>${u.name}</b>Now: ${u.says(u.vals[lv])}${max ? " (the best!)" : `<br>Next: ${u.says(u.vals[lv + 1])}`}</span>` +
          (max ? "<b>⭐ Max</b>" : `<button type="button" data-buy="up-${k}" ${S.money < u.costs[lv + 1] ? "disabled" : ""}>${money(u.costs[lv + 1])}</button>`) + `</div>`;
      });
    } else if (boatTab === "pets") {
      if (!S.pets.length) body += `<p>No animal friends yet! 🍤 Feed an animal a few times and it will want to be your friend.</p>`;
      S.pets.forEach((p) => {
        const a = BY_ID[p.id], here = a.places.includes(D.place);
        body += `<div class="row"><span class="ico">${emo(a)}</span><span class="txt"><b>${p.name}</b>${a.name} · ${here ? "Swimming around here somewhere. Go say hi!" : `It lives in the ${a.places.map((x) => PLACES[x].name).join(" and ")}. Visit it there!`}</span></div>`;
      });
    } else if (boatTab === "fly") {
      body += `<p style="margin:0 0 6px">✈️ Fly your plane (with your sub!) to a different part of the world.</p>`;
      Object.entries(PLACES).forEach(([k, p]) => {
        const have = S.places[k], seen = ANIMALS.filter((a) => a.places.includes(k)), found = seen.filter((a) => S.book[a.id]).length;
        body += `<div class="row"><span class="ico">${p.icon}</span><span class="txt"><b>${p.name}</b>${p.where} · ${p.fresh ? "fresh water" : "salt water"} · down to ${meters(p.maxDepth)}<br>📖 Found ${found}/${seen.length} animals</span>` +
          (k === D.place ? "<b>📍 Here</b>" : have ? `<button type="button" data-buy="fly-${k}">✈️ Fly</button>` : `<button type="button" data-buy="fly-${k}" ${S.money < p.cost ? "disabled" : ""}>🎟️ ${money(p.cost)}</button>`) + `</div>`;
      });
    }
    body += `</div>`;
    popup({ replace: true, art: "🚤", title: "Your boat", html: body, buttons: [{ label: "Back to diving 🤿", cls: "quiet" }] });
  }
  $("popBody").addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (t) { sound("click"); openBoat(t.dataset.tab); return; }
    const b = e.target.closest("[data-buy]");
    if (!b || b.disabled) return;
    const k = b.dataset.buy;
    if (k === "sell") {
      const total = [...S.tank, ...S.catch].reduce((s, id) => s + BY_ID[id].value, 0) + (S.loot || []).reduce((s, id) => s + LOOT[id].value, 0);
      S.money += total; S.tank = []; S.catch = []; S.loot = []; sound("cash");
      say(`💰 You sold everything for ${money(total)}!`);
    } else if (k.startsWith("keep-")) {
      const id = k.slice(5), a = BY_ID[id];
      S.aqua = S.aqua || [];
      const size = S.aquaBig ? AQUA_BIG : AQUA_SIZE;
      if (S.aqua.length >= size) { say(`🏠 Your aquarium is full (${size} animals)! Let one go, or buy a bigger aquarium on the deck.`); return; }
      S.tank.splice(S.tank.indexOf(id), 1);
      S.aqua.push(id);
      sound("bubble");
      say(`🏠 The ${a.name} is swimming in your home aquarium now! See it with the 🏠 Aquarium button on the deck.`);
    } else if (k === "fix") {
      const cost = Math.min(S.money, Math.ceil((100 - S.hull) / 2));
      S.money -= cost; S.hull = Math.min(100, S.hull + cost * 2); sound("ding");
    } else if (k === "net") { S.money -= NET_COST; S.nets++; sound("cash"); }
    else if (k === "food") { S.money -= FOOD_COST; S.food += FOOD_PACK; sound("cash"); }
    else if (k.startsWith("w-")) {
      const w = k.slice(2); S.money -= WEAPONS[w].cost; S.weapons[w] = true; S.slot = w; sound("ding");
    } else if (k.startsWith("up-")) {
      const u = k.slice(3); S.money -= UP[u].costs[S.up[u] + 1]; S.up[u]++; sound("ding");
      if (u === "air") D.air = val("air");
      if (UP[u].fact) say(`💡 ${UP[u].fact}`);
    } else if (k.startsWith("fly-")) {
      const p = k.slice(4);
      if (!S.places[p]) { S.money -= PLACES[p].cost; S.places[p] = true; }
      closePop(); fly(p); return;
    }
    save(); hud(); renderHotbar(); openBoat();
  });
  function fly(place) {
    sound("bubble");
    startDive(place);
    const P = PLACES[place];
    const list = ANIMALS.filter((a) => a.places.includes(place));
    popup({ art: `✈️${P.icon}`, title: `Welcome to the ${P.name}!`,
      html: `<p><b>${P.where}</b></p><p>${P.about}</p><p>It goes down to <b>${meters(P.maxDepth)}</b> deep. There are <b>${list.length} animals</b> to find here!${P.maxDepth > val("hull") ? ` (Your sub can only go to ${meters(val("hull"))}. Buy a stronger hull to go deeper.)` : ""}</p>` });
  }

  // ---------- Sea Book ----------
  function openBook(place) {
    place = place || (D ? D.place : "reef");
    const total = ANIMALS.length, found = ANIMALS.filter((a) => S.book[a.id]).length;
    let body = `<p>You found <b>${found} of ${total}</b> sea animals! Click one to read about it.</p>`;
    body += `<div class="tabs">${Object.entries(PLACES).map(([k, p]) => `<button type="button" data-book="${k}" class="${k === place ? "on" : ""}">${p.icon} ${p.name}</button>`).join("")}</div>`;
    body += `<div id="bookNote" style="text-align:left"></div><div class="book">`;
    ANIMALS.filter((a) => a.places.includes(place)).sort((x, y) => x.d[0] - y.d[0]).forEach((a) => {
      body += S.book[a.id] ? `<button type="button" data-animal="${a.id}"><span class="ico">${emo(a)}</span>${a.name}</button>`
        : `<button type="button" class="no" disabled><span class="ico">❓</span>??? <br>${a.land ? "🏖️ on the beach" : `${meters(a.d[0])}–${meters(a.d[1])}`}</button>`;
    });
    body += `</div>`;
    popup({ replace: true, art: "📖🐠", title: "Sea Book", html: body, buttons: [{ label: "Close", cls: "quiet" }] });
  }
  $("popBody").addEventListener("click", (e) => {
    const t = e.target.closest("[data-book]");
    if (t) { sound("click"); openBook(t.dataset.book); return; }
    const a = e.target.closest("[data-animal]");
    if (a) {
      const x = BY_ID[a.dataset.animal];
      sound("click");
      $("bookNote").innerHTML = `<h3 style="margin:6px 0">${emo(x)} ${x.name}</h3>` + animalInfo(x, "book").replace(/class="stats"/, 'class="stats" style="color:#17324a"');
      loadPhoto(x, "bookImg", "bookCr");
      $("bookNote").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  // ---------- Buttons at the top ----------
  $("boatBtn").addEventListener("click", () => { sound("click"); openBoat("sell"); });
  $("bookBtn").addEventListener("click", () => { if (S) { sound("click"); openBook(); } });
  $("soundBtn").addEventListener("click", () => { soundOn = !soundOn; $("soundBtn").textContent = soundOn ? "🔊" : "🔇"; });
  $("helpBtn").addEventListener("click", () => popup({
    art: "🤿📖", title: "How to play", html: `<ul>
      <li>🏊 You are a <b>diver</b>! Click in the water to swim there, or use the arrow keys / WASD. Divers can only go about 40 m deep, so for deeper dives, swim to your 🚢 <b>submarine</b> (parked by the boat) and click it to get in.</li>
      <li>🔍 <b>Click an animal</b> to read all about it, with a real photo. New animals go in your 📖 Sea Book (+$10 for science!).</li>
      <li>🎒 <b>Hotbar</b> (like Minecraft): pick a slot, or press 1–8, then click an animal to use it.</li>
      <li>🎯 <b>To hunt:</b> make it dizzy 💫 with 👊 your fist (get really close), 💫 the Dizzy Gun or ⚡ the Zap Gun. Then ✋ <b>Grab</b> small ones into your tank, or 🕸️ <b>Net</b> big ones (the 🚁 helicopter takes them up). Not dizzy? It swims away, and some bite!</li>
      <li>⚓ <b>Sunken treasure!</b> Every place has a real shipwreck (the gold square on the map). Swim over 🪙 coins and treasure to pick them up, open the 💰 treasure chest, and sell treasure at the boat.</li>
      <li>🐙 <b>Animals fight back!</b> Octopuses and squid squirt ink on your screen (rub it off!), pufferfish puff up into spiky balls, and electric eels zap.</li>
      <li>🍤 <b>Feed</b> an animal a few times and it becomes your <b>friend</b>. It keeps living where it lives, and when it sees you, it swims over, nudges you and swims around you to say hi!</li>
      <li>🛡️ <b>Protected animals</b> (dolphins, whales, turtles, seals, otters...) can't be hunted. Make friends instead!</li>
      <li>🫧 Watch your <b>air</b>! Swim up to the top to fill it. ❤️ Don't let your sub get too banged up.</li>
      <li>🏖️ At the top, next to the land, <b>go up on the deck</b>: sell your catch for 💰, 🔧 fix your sub, 🩹 rest, 🎣 fish, and buy upgrades, guns, nets and food, or ✈️ fly to new places.</li>
      <li>🎯 <b>Click an animal</b> and use the buttons: 1️⃣ <b>Hunt it</b> (make it dizzy), 2️⃣ <b>Catch it</b>, or 🍤 <b>Feed it</b>.</li>
      <li>🗺️ The little <b>map</b> shows where you are (yellow), dangerous animals (red), protected animals (green) and your animal friends (gold).</li></ul>` }));

  // ---------- Real ocean facts at the top ----------
  const FACTS = [
    "The ocean covers about 71% of the Earth. That's more than two thirds!",
    "About half of the oxygen we breathe is made by tiny ocean plants called phytoplankton.",
    "People have explored only a small part of the deep ocean. There are still lots of animals nobody has ever seen!",
    "The Mariana Trench is about 11,000 meters deep. If you put Mount Everest in it, the top would still be under water!",
    "Sound travels about 4 times faster in water than in air.",
    "The longest mountain range on Earth is under the ocean. It's called the mid-ocean ridge.",
    "Most of the ocean is very cold and dark, only about 2 to 4°C deep down.",
    "Ocean water is salty because rivers carry tiny bits of salt from rocks into the sea.",
    "Coral reefs cover less than 1% of the ocean floor, but about a quarter of all sea animals live there!",
    "About 3 out of every 4 deep-sea animals can make their own light. That's called bioluminescence.",
    "The Pacific Ocean is so big that all the land on Earth could fit inside it.",
    "Waves are made by the wind blowing across the water.",
    "The tides go in and out because the Moon pulls on the ocean.",
    "Sea turtles have been swimming in the ocean since the time of the dinosaurs.",
    "Sharks were around before trees! They have lived on Earth for more than 400 million years.",
    "Some fish can live for over 100 years in the cold deep sea.",
    "Seahorses are fish, and the dads carry the babies in a pouch!",
    "An octopus can taste things with its suckers.",
    "There are about 20 million tons of gold dissolved in the ocean, but it's spread out too thin to collect.",
    "Plastic trash can take hundreds of years to break down. Keeping the ocean clean helps all the animals in it!",
    "The Amazon River has no bridges across it for its whole long trip through the rainforest.",
    "Sea ice in the Arctic is a home and a hunting place for polar bears, seals and walruses.",
  ];
  let factI = Math.floor(Math.random() * FACTS.length);
  const factBar = document.createElement("div");
  factBar.className = "factbar";
  document.querySelector("main").insertBefore(factBar, $("msg"));
  function nextFact() { factBar.innerHTML = `💡 <b>Did you know?</b> ${FACTS[factI % FACTS.length]}`; factI++; }
  nextFact();
  setInterval(() => { if (!popOpen && !document.hidden) nextFact(); }, 12000);

  // ---------- Start ----------
  if (load()) $("continueBtn").hidden = false;
  $("continueBtn").addEventListener("click", () => {
    S = load();
    if (!S.slot) S.slot = "look"; // older saves
    if (S.hp === undefined) S.hp = 100;
    $("startScreen").hidden = true; startDive(S.place);
  });
  $("newGameBtn").addEventListener("click", () => {
    newGame(); $("startScreen").hidden = true; startDive("reef"); sound("bubble");
    popup({ art: "🤿🏝️", title: "Welcome to the Coral Reef!", html: `<p>${PLACES.reef.about}</p><ul>
      <li>Click in the water to swim, and <b>click animals</b> to learn about them.</li>
      <li>Use the <b>hotbar</b> under the water (or keys 1–8) to pick what's in your hand: 🔍 👊 💫 ⚡ ✋ 🕸️ 🍤 🎣.</li>
      <li>You have your 👊 fist, 🕸️ 2 nets and 🍤 10 fish food. Buy guns and more at the 🚤 boat.</li>
      <li>🫧 Come back up for air before it runs out!</li></ul>`, buttons: [{ label: "Let's dive! 🤿", cls: "green" }] });
  });
})();
