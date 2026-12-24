// New Planet: the Sun exploded! Fly through the stars, find a new planet,
// land, and start a new, peaceful life there (but watch out for disasters!).
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = "amygames.newPlanet.save";
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const shuffle = (list) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const sign = (n) => (n > 0 ? "+" : "") + n;

  // ---------- Sounds ----------
  let soundOn = true;
  let actx = null;
  function sound(kind) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const S = {
        zap: [900, 200, 0.15, "square"], ding: [660, 990, 0.3, "sine"], boom: [140, 40, 0.5, "sawtooth"],
        whoosh: [180, 700, 0.7, "triangle"], build: [330, 560, 0.18, "triangle"], sad: [420, 210, 0.45, "sine"],
        click: [500, 520, 0.06, "sine"],
      }[kind] || [500, 500, 0.1, "sine"];
      const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.type = S[3]; o.connect(g); g.connect(actx.destination);
      o.frequency.setValueAtTime(S[0], t); o.frequency.exponentialRampToValueAtTime(S[1], t + S[2]);
      g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + S[2] + 0.05);
      o.start(t); o.stop(t + S[2] + 0.06);
    } catch (e) { /* no sound, that's ok */ }
  }

  // ---------- Planets ----------
  const KINDS = {
    garden:  { name: "Green & blue planet", c: ["#a6f0b5", "#2f9a5c", "#1f5fae"], sky: "#8fd3ff", ground: "#5fb35a" },
    ocean:   { name: "Ocean planet", c: ["#a8dcff", "#2a7fd4", "#103870"], sky: "#86ccff", ground: "#e6d59c" },
    jungle:  { name: "Jungle planet", c: ["#e0b6ff", "#5fae4a", "#36246a"], sky: "#c9a6ff", ground: "#4e9a5a" },
    crystal: { name: "Crystal planet", c: ["#ffe0f5", "#d77bd0", "#5f347f"], sky: "#ffc6ec", ground: "#b880cc" },
    ice:     { name: "Ice planet", c: ["#ffffff", "#a8dcf2", "#557fa8"], sky: "#cfeeff", ground: "#dff2fb" },
    desert:  { name: "Desert planet", c: ["#ffe9b0", "#e3a253", "#7d461d"], sky: "#ffd28a", ground: "#dca55a" },
    rock:    { name: "Rocky planet", c: ["#e2e2e2", "#8d8d95", "#3f3f47"], sky: "#2b2b3a", ground: "#7d7d86" },
    lava:    { name: "Lava planet", c: ["#ffd07a", "#e0442a", "#3d0d0d"], sky: "#4a1a1a", ground: "#4b3030" },
    gas:     { name: "Gas giant", c: ["#fff0d0", "#e8b77a", "#9b6a3a"], sky: "#000", ground: "#000" },
  };
  const AIR = ["None 😵", "Thin 😮‍💨", "Good to breathe 😊"];
  const TEMP = ["Freezing 🥶", "Cold ❄️", "Just right 😊", "Hot 🥵", "Burning 🔥"];
  const WATER = ["None 🏜️", "Some 💧", "Lots 🌊"];
  const LIFE = { none: "Nobody 🚫", plants: "Alien plants 🌿", friendly: "Friendly aliens 👽", grumpy: "Grumpy aliens 😠" };
  const DANGER = ["Calm 😌", "A little wild ⚠️", "Wild ⚠️⚠️", "Super wild 🌋"];
  const DISASTERS = {
    garden: ["meteors", "storm", "heat"], ocean: ["storm", "meteors", "heat"], jungle: ["storm", "quake", "germs"],
    crystal: ["quake", "meteors", "cold"], ice: ["cold", "storm", "meteors"], desert: ["storm", "heat", "meteors"],
    rock: ["meteors", "quake", "cold"], lava: ["volcano", "quake", "heat"], gas: [],
  };

  function makePlanet(kind) {
    const R = {
      garden:  () => ({ air: 2, temp: 2, water: 2, life: pick(["plants", "friendly"]), danger: 0 }), // like Earth: very calm
      ocean:   () => ({ air: rint(1, 2), temp: rint(1, 3), water: 2, life: pick(["plants", "friendly", "none"]), danger: rint(1, 2) }),
      jungle:  () => ({ air: 2, temp: rint(2, 3), water: rint(1, 2), life: pick(["plants", "friendly", "grumpy"]), danger: rint(1, 2) }),
      crystal: () => ({ air: 1, temp: rint(1, 2), water: 1, life: pick(["none", "friendly"]), danger: rint(1, 2) }),
      ice:     () => ({ air: rint(0, 1), temp: 0, water: 2, life: "none", danger: rint(1, 2) }),
      desert:  () => ({ air: rint(0, 1), temp: rint(3, 4), water: 0, life: pick(["none", "none", "grumpy"]), danger: rint(1, 2) }),
      rock:    () => ({ air: 0, temp: rint(1, 3), water: rint(0, 1), life: "none", danger: rint(1, 2) }),
      lava:    () => ({ air: 0, temp: 4, water: 0, life: "none", danger: 3 }),
      gas:     () => ({ air: 0, temp: 1, water: 0, life: "none", danger: 3 }),
    }[kind]();
    return Object.assign({ kind, size: kind === "gas" ? rint(74, 96) : rint(40, 64), scanned: false, gathered: false }, R);
  }
  function score(p) {
    if (p.kind === "gas") return 0;
    let s = [0, 1, 2][p.air] + [0, 1, 2, 1, 0][p.temp] + [0, 0.75, 1.5][p.water] - p.danger * 0.5;
    s += { none: 0, plants: 0.5, friendly: 0.5, grumpy: -0.5 }[p.life];
    return clamp(Math.round(s), 0, 5);
  }
  const starsText = (n) => "⭐".repeat(n) + "☆".repeat(5 - n);
  function planetBg(p) {
    const c = KINDS[p.kind].c;
    if (p.kind === "gas") return `repeating-linear-gradient(165deg, ${c[0]} 0 10px, ${c[1]} 10px 24px, ${c[2]} 24px 31px)`;
    if (p.kind === "garden") return `radial-gradient(circle at 30% 35%, ${c[1]} 0 18%, transparent 19%), radial-gradient(circle at 65% 65%, ${c[1]} 0 14%, transparent 15%), radial-gradient(circle at 35% 30%, #7fc4ff, ${c[2]})`;
    return `radial-gradient(circle at 35% 30%, ${c[0]}, ${c[1]} 45%, ${c[2]})`;
  }
  const GATHER = {
    gas: { text: "Scoop up gas for ⛽ fuel", give: { fuel: 35 } },
    ice: { text: "Melt ice into 🫁 oxygen", give: { oxygen: 30 } },
    ocean: { text: "Get 🍞 food and 🫁 oxygen", give: { food: 25, oxygen: 15 } },
    jungle: { text: "Pick 🍞 alien fruit and get 🫁 oxygen", give: { food: 30, oxygen: 10 } },
    garden: { text: "Get 🍞 food and 🫁 oxygen", give: { food: 30, oxygen: 20 } },
    crystal: { text: "Get 🔩 metal to fix the ship and 🛰️ 2 probes", give: { hull: 25, probes: 2 } },
    rock: { text: "Get 🔩 metal to fix the ship", give: { hull: 30 } },
    desert: { text: "Get 🔩 metal to fix the ship", give: { hull: 25 } },
    lava: { text: "Too hot to gather anything!", give: null },
  };
  const GIVE_NAMES = { fuel: "⛽ fuel", oxygen: "🫁 oxygen", food: "🍞 food", hull: "🛡️ ship", probes: "🛰️ probes" };

  // ---------- The galaxy ----------
  const HOME = { x: 7, y: 50 };
  const FUEL_PER = 1.6;      // fuel for each step of distance
  const STAR_NAMES = ["Twinkle", "Vega", "Lyra", "Nova", "Ember", "Frost", "Halo", "Glimmer", "Orion", "Zuri", "Kepler", "Mira",
    "Pip", "Sparkle", "Starberry", "Comet", "Luna", "Bubbles", "Sunny", "Aurora", "Pixie", "Blink"];
  const STAR_COLORS = ["#ffe27a", "#ffb36b", "#ff8a7a", "#9ccbff", "#ffffff", "#c9a6ff", "#8fffd0"];
  function makeGalaxy() {
    const spots = [];
    for (let tries = 0; spots.length < 16 && tries < 6000; tries++) {
      const x = 17 + Math.random() * 79, y = 9 + Math.random() * 82;
      if (spots.some((s) => Math.hypot(s.x - x, s.y - y) < 14)) continue;
      if (Math.hypot(x - HOME.x, y - HOME.y) < 12) continue;
      spots.push({ x, y });
    }
    spots.sort((a, b) => a.x - b.x);
    const names = shuffle(STAR_NAMES);
    const stars = spots.map((s, i) => {
      const far = (s.x - 17) / 79;
      const pool = far < 0.33 ? ["rock", "lava", "desert", "ice", "gas", "gas", "crystal"]
        : far < 0.66 ? ["rock", "desert", "ice", "gas", "crystal", "ocean", "jungle", "lava"]
        : ["ocean", "jungle", "crystal", "ice", "gas", "desert", "garden"];
      const planets = Array.from({ length: rint(2, 4) }, () => makePlanet(pick(pool)));
      if (Math.random() < 0.65 && !planets.some((p) => p.kind === "gas")) planets[rint(0, planets.length - 1)] = makePlanet("gas");
      return { id: i, x: s.x, y: s.y, name: names[i], color: pick(STAR_COLORS), visited: false, tip: false, planets };
    });
    // Some great planets far away, and some okay ones in the middle
    const n = stars.length;
    shuffle(stars.slice(Math.floor(n * 0.7))).slice(0, 2).forEach((s) => { s.planets[rint(0, s.planets.length - 1)] = makePlanet("garden"); });
    shuffle(stars.slice(Math.floor(n * 0.35), Math.floor(n * 0.7))).slice(0, 2).forEach((s) => {
      const i = s.planets.findIndex((p) => p.kind !== "gas");
      s.planets[i < 0 ? 0 : i] = makePlanet(pick(["ocean", "jungle"]));
    });
    stars.forEach((s) => s.planets.forEach((p, j) => { p.name = `${s.name} ${j + 1}`; }));
    return stars;
  }

  // ---------- Game state ----------
  let S = null;
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* ok */ } };
  function load() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.ship ? s : null; } catch (e) { return null; } }
  function newGame() {
    S = {
      phase: "space", day: 1, view: "map", sel: null, selPlanet: null, at: -1,
      ship: { fuel: 80, oxygen: 80, food: 80, hull: 100, probes: 5, people: 120 },
      stars: makeGalaxy(), colony: null,
    };
    save();
  }
  const pos = (at) => (at < 0 ? HOME : S.stars[at]);
  const here = () => S.stars[S.at];

  // ---------- Pop-ups ----------
  let popOpen = false;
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
      el.type = "button";
      el.className = "big-btn " + (b.cls || "");
      el.innerHTML = b.label;
      el.disabled = !!b.disabled;
      el.onclick = () => { sound("click"); if (!b.keep) closePop(); if (b.fn) b.fn(); };
      box.appendChild(el);
    });
    $("pop").hidden = false;
    popOpen = true;
  }
  function closePop() {
    $("pop").hidden = true;
    popOpen = false;
    if (queue.length) popup(queue.shift());
    render();
  }
  let msgTimer = 0;
  function say(text) {
    $("msg").innerHTML = text;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => { $("msg").innerHTML = ""; }, 6000);
  }
  function floatText(text, xPct, yPct) {
    const el = document.createElement("div");
    el.className = "float";
    el.style.left = xPct + "%"; el.style.top = yPct + "%";
    el.innerHTML = text;
    $("view").appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }

  // ---------- Zap mini-game (asteroids, meteors, leaks) ----------
  function zapGame({ art, title, text, icon, count, fall = 3.2, onEnd }) {
    popup({ art, title, html: `<p>${text}</p><div class="zap" id="zap"><span class="timer" id="zapT"></span></div>`, buttons: [], replace: true });
    const box = $("zap");
    let spawned = 0, done = 0, missed = 0;
    const update = () => { $("zapT").textContent = `💥 Zapped: ${done - missed}   😬 Missed: ${missed}`; };
    update();
    const finish = () => setTimeout(() => { closePop(); onEnd(missed); }, 700);
    const spawn = () => {
      if (spawned >= count) return;
      spawned++;
      const r = document.createElement("button");
      r.type = "button"; r.className = "rock"; r.innerHTML = icon;
      r.style.left = rint(8, 92) + "%"; r.style.top = "-12%";
      r.style.transition = `top ${fall}s linear`;
      let over = false;
      const end = (hit) => {
        if (over) return; over = true; done++;
        if (hit) {
          sound("zap");
          const b = document.createElement("span");
          b.className = "boom"; b.innerHTML = "💥"; b.style.left = r.style.left; b.style.top = r.getBoundingClientRect().top - box.getBoundingClientRect().top + "px";
          box.appendChild(b); setTimeout(() => b.remove(), 800);
        } else { missed++; sound("boom"); }
        r.remove(); update();
        if (done >= count) finish();
      };
      r.addEventListener("pointerdown", (e) => { e.preventDefault(); end(true); });
      setTimeout(() => end(false), fall * 1000 + 150);
      box.appendChild(r);
      void r.offsetWidth; r.style.top = "108%";
      setTimeout(spawn, rint(450, 900));
    };
    setTimeout(spawn, 600);
  }

  function chat(lines) {
    return `<div class="chat">${lines.map(([who, t], i) => `<div class="bubble ${who}${who === "them" && i > 0 && i === lines.length - 1 ? " late" : ""}">${t}</div>`).join("")}</div>`;
  }

  // =====================================================================
  //                              SPACE
  // =====================================================================
  let busy = false;

  function drawMap() {
    const at = pos(S.at);
    const r = S.ship.fuel / FUEL_PER;
    let h = `<div class="old-sun" style="left:${HOME.x}%;top:${HOME.y}%">💥<small>Old Sun</small></div>`;
    h += `<div class="range" style="left:${at.x}%;top:${at.y}%;width:${2 * r}%;height:${2 * r}%"></div>`;
    if (S.sel !== null) {
      const s = S.stars[S.sel];
      const len = Math.hypot((s.x - at.x) * 1.6, s.y - at.y);
      const ang = Math.atan2(s.y - at.y, (s.x - at.x) * 1.6) * 180 / Math.PI;
      h += `<div class="path" style="left:${at.x}%;top:${at.y}%;width:${len / 1.6}%;transform:rotate(${ang}deg)"></div>`;
    }
    S.stars.forEach((s) => {
      const d = dist(at, s);
      const best = Math.max(0, ...s.planets.filter((p) => p.scanned).map(score));
      const tag = (S.towns || []).some((t) => t.star === s.id) ? "🏠" : s.planets.some((p) => p.friend) ? "👽" : best >= 4 ? "🌍" : s.tip ? "⭐" : s.visited ? "✓" : "";
      h += `<button type="button" class="star ${d > r && s.id !== S.at ? "far" : ""} ${S.sel === s.id ? "sel" : ""}" data-star="${s.id}" style="left:${s.x}%;top:${s.y}%;color:${s.color}">` +
        `<span class="tag">${tag}</span><span class="dot"></span><small>${s.name}</small></button>`;
    });
    h += `<div class="ship" id="ship" style="left:${at.x}%;top:${at.y}%">🚀</div>`;
    $("view").innerHTML = h;
  }

  function drawSystem() {
    const s = here();
    let h = `<button type="button" class="hud-btn back-btn" data-act="map">🗺️ Star map</button><div class="sun" style="color:${s.color}"></div>`;
    const n = s.planets.length;
    s.planets.forEach((p, i) => {
      const x = 32 + (i + 0.5) * (64 / n);
      const y = 50 + (i % 2 ? -13 : 10);
      const badge = p.kind === "gas" ? "⛽" : p.scanned ? (score(p) >= 4 ? "💚" : "") : "❓";
      h += `<div class="orbit" style="left:-2%;top:50%;width:${(x + 2) * 2}%;height:${(x + 2) * 2.6}%"></div>`;
      h += `<button type="button" class="planet ${S.selPlanet === i ? "sel" : ""}" data-planet="${i}" style="left:${x}%;top:${y}%;width:${p.size}px;height:${p.size}px;background:${planetBg(p)}">` +
        `${p.kind === "gas" ? '<span class="ring"></span>' : ""}<span class="badge">${badge}</span><span class="pname">${p.name}</span>` +
        `${p.scanned && p.kind !== "gas" ? `<span class="score">${starsText(score(p))}</span>` : ""}</button>`;
    });
    $("view").innerHTML = h;
  }

  function sideSpace() {
    const sh = S.ship;
    const at = pos(S.at);
    let h = "";
    if (S.view === "system") {
      const s = here();
      if (S.selPlanet === null) {
        h += `<h2>⭐ ${s.name}</h2><p>This star has ${s.planets.length} planets. Click one to look at it!</p>`;
        h += `<p>🛰️ <b>Scan</b> a planet to learn about it. 🧺 <b>Gather</b> stuff you need for the trip. When you find a good one, 🛬 <b>land</b> and live there!</p>`;
        h += `<button type="button" class="act quiet" data-act="map">🗺️ Back to the star map</button>`;
      } else {
        const p = s.planets[S.selPlanet];
        h += `<h2>🪐 ${p.name}</h2><p>${KINDS[p.kind].name}</p>`;
        if (p.friend) h += `<p>👽💚 <b>${p.friend.name}'s home planet!</b> Your alien friend and their family live here. Land here and you'll be friends right away!</p>`;
        if (p.kind === "gas") {
          h += `<p>A giant ball of gas. There's no ground to land on! But it's great for ⛽ fuel.</p>`;
        } else if (p.scanned) {
          const cls = (v, good, ok) => (good.includes(v) ? "good" : ok.includes(v) ? "ok" : "bad");
          h += `<div class="stats">` +
            `<div>🫁 Air <b class="${cls(p.air, [2], [1])}">${AIR[p.air]}</b></div>` +
            `<div>🌡️ Weather <b class="${cls(p.temp, [2], [1, 3])}">${TEMP[p.temp]}</b></div>` +
            `<div>💧 Water <b class="${cls(p.water, [2], [1])}">${WATER[p.water]}</b></div>` +
            `<div>🌱 Life <b class="${cls(p.life, ["plants", "friendly"], ["none"])}">${LIFE[p.life]}</b></div>` +
            `<div>⚠️ Disasters <b class="${cls(p.danger, [0], [1])}">${DANGER[p.danger]}</b></div>` +
            `<div>🏠 To live here <b>${starsText(score(p))}</b></div></div>`;
        } else {
          h += `<p>❓ You don't know much about it yet. Scan it to find out about its air, weather, water and life.</p>`;
          h += `<button type="button" class="act" data-act="scan" ${sh.probes < 1 ? "disabled" : ""}>🛰️ Scan it<small>Uses 1 probe (you have ${sh.probes})</small></button>`;
        }
        const g = GATHER[p.kind];
        if (g.give) h += `<button type="button" class="act" data-act="gather" ${p.gathered ? "disabled" : ""}>🧺 Gather<small>${p.gathered ? "You already got everything here" : g.text + " (1 day)"}</small></button>`;
        else h += `<button type="button" class="act" disabled>🧺 Gather<small>${g.text}</small></button>`;
        const town = townHere();
        if (town) h += `<button type="button" class="act green" data-act="gohome">🏠 Go home to ${town.name}<small>Your town is here! Bring the ${sh.people} explorers home.</small></button>`;
        else if (p.kind !== "gas" && S.towns && S.towns.length && sh.people < 40) h += `<button type="button" class="act" disabled>🛬 Land and live here<small>You're only visiting! To start a new town you need 40 explorers from a town with 100 people.</small></button>`;
        else if (p.kind !== "gas") h += `<button type="button" class="act green" data-act="land">🛬 Land and live here!<small>Start a new ${S.towns && S.towns.length ? "town" : "life"} on ${p.name}</small></button>`;
        if (p.scanned && score(p) >= 5) h += `<p>💚 A planet this good is like Earth: very few disasters!</p>`;
        h += `<button type="button" class="act quiet" data-act="unplanet">← All planets</button>`;
      }
    } else if (S.sel !== null && S.sel !== S.at) {
      const s = S.stars[S.sel];
      const d = dist(at, s);
      const fuel = Math.ceil(d * FUEL_PER);
      const days = Math.max(1, Math.round(d / 8));
      h += `<h2>⭐ ${s.name}</h2><p>${s.visited ? "You've been here before." : "You've never been here!"}${s.tip ? " ⭐ The little alien said there's a beautiful planet here!" : ""}${s.planets.some((p) => p.friend) ? ` 👽 Your friend ${s.planets.find((p) => p.friend).friend.name} lives here, on ${s.planets.find((p) => p.friend).name}!` : ""}</p>`;
      h += `<div class="stats"><div>⛽ Fuel <b>${fuel}</b></div><div>📅 Trip <b>${days} day${days > 1 ? "s" : ""}</b></div><div>🍞🫁 Uses <b>${days * 4} each</b></div></div>`;
      h += `<button type="button" class="act green" data-act="fly" ${sh.fuel < fuel ? "disabled" : ""}>🚀 Fly there!<small>${sh.fuel < fuel ? "Not enough fuel" : "Blast off"}</small></button>`;
      if (sh.fuel < fuel) {
        if (d <= 24) h += `<button type="button" class="act" data-act="drift">⛵ Drift with solar sails<small>No fuel, but 3 times slower (${days * 3} days)</small></button>`;
        else h += `<p>Too far! Get ⛽ fuel from a 🌫️ gas giant, or fly to a closer star first.</p>`;
      }
      h += `<button type="button" class="act quiet" data-act="unsel">Never mind</button>`;
    } else {
      h += `<h2>🗺️ Star map</h2>`;
      h += S.at < 0 ? `<p>You're next to the 💥 old Sun. Click a star to fly there! The green circle shows how far your ⛽ fuel can take you.</p>`
        : `<p>You're at ⭐ <b>${here().name}</b>. Click another star to fly there, or look at the planets here.</p>`;
      if (S.at >= 0) h += `<button type="button" class="act green" data-act="system">🪐 Look at the planets here</button>`;
      h += `<p>💡 🌫️ gas giants give ⛽ fuel. 🧊 ice gives 🫁 oxygen. 🌊🍄🌍 green and blue planets give 🍞 food. 🪨💎🏜️ rocky planets have metal to 🛡️ fix the ship.</p>`;
      h += `<p>🌍 The best planets are far, far away...</p>`;
      if (S.towns && S.towns.length) h += `<p>🏠 Your towns: ${S.towns.map((t) => `<b>${t.name}</b> (⭐ ${S.stars[t.star].name})`).join(", ")}. Fly to a 🏠 star to go home.</p>`;
    }
    $("side").innerHTML = h;
  }

  function resSpace() {
    const sh = S.ship;
    const chip = (ico, v, max, label) => `<span class="chip ${v <= max * 0.2 ? "low" : ""}" title="${label}">${ico} <span class="bar"><i style="width:${clamp(v / max * 100, 0, 100)}%"></i></span> ${Math.round(v)}</span>`;
    $("res").innerHTML = chip("⛽", sh.fuel, 100, "Fuel") + chip("🫁", sh.oxygen, 100, "Oxygen") + chip("🍞", sh.food, 100, "Food") + chip("🛡️", sh.hull, 100, "Ship") +
      `<span class="chip">🛰️ ${sh.probes} probes</span><span class="chip">👥 ${sh.people} people</span>`;
    $("dayLabel").textContent = `📅 Day ${S.day} in space`;
  }

  function fly(id, drift) {
    if (busy) return;
    const s = S.stars[id];
    const d = dist(pos(S.at), s);
    let days = Math.max(1, Math.round(d / 8));
    if (drift) days *= 3; else S.ship.fuel = Math.max(0, S.ship.fuel - Math.ceil(d * FUEL_PER));
    busy = true;
    sound("whoosh");
    const ship = $("ship");
    if (ship) { ship.style.left = s.x + "%"; ship.style.top = s.y + "%"; }
    say(drift ? "⛵ Drifting slowly with the solar sails..." : "🚀 Whoooosh!");
    setTimeout(() => {
      busy = false;
      passDays(days);
      S.at = id; s.visited = true; S.sel = null; S.selPlanet = null; S.view = "system";
      save(); render();
      say(`You arrived at ⭐ ${s.name}!`);
      if (!emergency() && Math.random() < 0.45) spaceEvent();
    }, 1300);
  }
  function passDays(n) {
    S.day += n;
    S.ship.oxygen = Math.max(0, S.ship.oxygen - 4 * n);
    S.ship.food = Math.max(0, S.ship.food - 4 * n);
  }
  function emergency() {
    const sh = S.ship;
    if (sh.oxygen <= 0 || sh.food <= 0) {
      const what = sh.oxygen <= 0 && sh.food <= 0 ? "oxygen AND food" : sh.oxygen <= 0 ? "oxygen" : "food";
      popup({
        art: "🆘😴🛸", title: `Out of ${what}!`,
        html: `<p>Uh oh! Everyone climbs into the cozy <b>sleep pods</b> 😴 to save air and food...</p>` +
          chat([["them", "👽 Beep boop! We found you floating! Here, take some of ours. Be careful out there!"]]) +
          `<p>A friendly alien ship 🛸 shared <b>+30 🫁 oxygen</b> and <b>+30 🍞 food</b>. Phew!</p>`,
      });
      sh.oxygen = Math.max(sh.oxygen, 30); sh.food = Math.max(sh.food, 30);
      save(); return true;
    }
    if (sh.hull <= 0) {
      popup({ art: "🤖🔧", title: "The ship is broken!", html: "<p>The little robots 🤖 work super hard to fix the ship. It takes 2 days.</p>" });
      sh.hull = 40; passDays(2); save(); return true;
    }
    return false;
  }

  function scan() {
    const p = here().planets[S.selPlanet];
    if (S.ship.probes < 1 || p.scanned) return;
    S.ship.probes--; p.scanned = true;
    sound("ding");
    const sc = score(p);
    say(sc >= 4 ? `🛰️ Beep beep! ${p.name} looks like a GREAT place to live! 💚` : sc >= 2 ? `🛰️ Beep! ${p.name} is okay... but maybe there's something better.` : `🛰️ Beep... ${p.name} would be a really hard place to live.`);
    save(); render();
  }
  function gather() {
    const p = here().planets[S.selPlanet];
    const g = GATHER[p.kind];
    if (!g.give || p.gathered) return;
    p.gathered = true;
    passDays(1);
    const got = [];
    Object.entries(g.give).forEach(([k, v]) => {
      if (k === "probes") S.ship.probes += v;
      else S.ship[k] = Math.min(100, S.ship[k] + v);
      got.push(`${sign(v)} ${GIVE_NAMES[k]}`);
    });
    sound("build");
    say(`🧺 The robots gathered: ${got.join(", ")}`);
    save(); render();
    if (!emergency() && Math.random() < 0.15) spaceEvent();
  }

  // Your other towns (while you're out exploring, they wait for you)
  const townHere = () => (S.towns || []).find((t) => t.star === S.at && t.pi === S.selPlanet);
  function goHome() {
    const t = townHere();
    if (!t) return;
    S.towns = S.towns.filter((x) => x !== t);
    S.colony = t;
    upgradeColony(t);
    const sh = S.ship;
    const pad = t.tiles.find((x) => x.b === "pad");
    if (pad) pad.b = "ship";
    else { const spot = t.tiles.find((x) => !x.b && TER[x.ter].flat); if (spot) spot.b = "ship"; }
    t.people += sh.people;
    t.res.food += sh.food; t.res.oxygen += sh.oxygen;
    const came = sh.people;
    sh.people = 0; sh.food = 0; sh.oxygen = 0;
    t.tick = 0; t.sel = null; t.leak = null;
    t.landedDay = Math.min(t.landedDay, S.day - 4);
    t.giftDay = S.day; t.radioDay = Math.min(t.radioDay, S.day - 3);
    if (t.roadGrace) t.roadGrace = Math.max(t.roadGrace, S.day + 3);
    if (t.event) t.event = null;
    S.colony = t; S.phase = "colony";
    sound("ding"); save(); render();
    popup({ art: "🏠🚀🎉", title: `Welcome home to ${t.name}!`, html: `<p>The ship lands on the 🛬 landing pad. ${came ? `Everyone runs out to hug the ${came} explorers! 🤗` : "Everyone runs out and waves: \"Welcome, Captain!\" 👋"}</p><p>They bring back the food and air that was left on the ship.</p>` });
  }
  function exploreAsk() {
    const c = C();
    const can = c.people >= 100;
    const half = Math.floor(c.people / 2);
    const towns = (S.towns || []).length;
    if (!can && !towns) {
      popup({ art: "🚀🤔", title: "Not enough people", html: `<p>You need at least <b>100 people</b> in ${c.name} to go look for another home. Some people have to stay here, and you can't send just one person to a whole planet! 😄</p><p>You have ${c.people} now. Make your town happy so more babies are born 👶.</p>` });
      return;
    }
    const go = (n) => {
      const r = c.res;
      if (r.mat < 30) return;
      r.mat -= 30;
      const food = Math.min(60, Math.floor(r.food)), air = Math.min(60, Math.floor(r.oxygen));
      r.food -= food; r.oxygen -= air;
      c.people -= n;
      const ship = c.tiles.find((t) => t.b === "ship");
      if (ship) ship.b = "pad";
      c.sel = null; c.leak = null;
      if (c.star === undefined) { c.star = S.at; c.pi = S.selPlanet === null ? 0 : S.selPlanet; }
      S.towns = S.towns || [];
      S.towns.push(c);
      S.colony = null;
      S.ship = { fuel: 80, oxygen: air, food, hull: 100, probes: Math.max(S.ship.probes || 0, 3), people: n };
      S.phase = "space"; S.at = c.star; S.view = "system"; S.selPlanet = null; S.sel = null;
      sound("whoosh"); save(); render();
      say(n ? `🚀 Blast off! ${n} explorers are looking for a new home. ${c.name} waits for you. 🏠` : `🚀 Blast off! You're going to visit your other town${towns > 1 ? "s" : ""}. Fly to a 🏠 star! ${c.name} waits for you.`);
    };
    const visitBtn = { label: `🏠 Just visit my other town${towns > 1 ? "s" : ""}<small>Only the pilot goes. You can't start a new town.</small>`, disabled: c.res.mat < 30 || !towns, fn: () => go(0) };
    if (!can) {
      popup({
        art: "🚀🏠", title: "Visit your other towns?",
        html: `<p>You need <b>100 people</b> to send explorers to live on a new planet (you have ${c.people}). But you can still fly the ship to <b>visit</b> your other towns!</p>` +
          `<ul><li>The ship needs <b>🧱 30 metal</b> for fuel. ${c.res.mat < 30 ? "<b style='color:#c9473f'>You don't have enough!</b>" : ""}</li>` +
          `<li>⚠️ Without the ship, ${c.name} loses its 60 ship beds while you're gone.</li></ul>`,
        buttons: [Object.assign(visitBtn, { cls: "green" }), { label: "Stay home", cls: "quiet" }],
      });
      return;
    }
    popup({
      art: "🚀🔭", title: "Look for another home?",
      html: `<p>Some people can fly the spaceship to look for another planet and start a new town there! The others stay in <b>${c.name}</b> and wait.</p>` +
        `<ul><li>The ship needs <b>🧱 30 metal</b> for fuel. ${c.res.mat < 30 ? "<b style='color:#c9473f'>You don't have enough!</b>" : ""}</li>` +
        `<li>It takes up to 🍞 60 food and 🫁 60 air for the trip.</li>` +
        `<li>⚠️ Without the ship, ${c.name} loses its 60 ship beds. Make sure there are enough 🏠 houses!</li>` +
        `<li>Your town waits for you while you're gone. Fly back to the 🏠 star to visit.</li></ul>`,
      buttons: [
        { label: `🚀 Send 40 explorers`, cls: "green", disabled: c.res.mat < 30, fn: () => go(40) },
        { label: `🚀 Send half (${half} explorers)`, disabled: c.res.mat < 30 || half <= 40, fn: () => go(half) },
        ...(towns ? [visitBtn] : []),
        { label: "Stay home", cls: "quiet" },
      ],
    });
  }

  function landAsk() {
    if (S.towns && S.towns.length && S.ship.people < 40) return; // only visiting
    const p = here().planets[S.selPlanet];
    const sc = score(p);
    const warn = !p.scanned ? "<p>⚠️ You didn't scan it yet, so you don't know what it's like down there!</p>"
      : sc <= 1 ? "<p>⚠️ This planet will be <b>super hard</b> to live on. Are you sure?</p>"
      : sc <= 2 ? "<p>⚠️ This planet will be kind of hard to live on.</p>" : "<p>💚 This looks like a lovely place to live!</p>";
    popup({
      art: "🛬🪐", title: `Land on ${p.name}?`,
      html: warn + `<p>Once you land, this is your new home. Give it a name!</p><input class="name-input" id="planetName" maxlength="24" value="${p.name}">`,
      buttons: [{ label: "🛬 Land!", cls: "green", fn: () => land(p, ($("planetName") ? $("planetName").value : "").trim() || p.name), keep: true }, { label: "Not yet", cls: "quiet" }],
    });
    setTimeout(() => { const el = $("planetName"); if (el) el.select(); }, 50);
  }

  // ---------- Things that happen in space ----------
  function spaceEvent() {
    const sh = S.ship;
    const list = ["asteroids", "flare", "gift", "lost", "junk", "whale", "leak", "wormhole", "trader"];
    const ev = pick(list);
    if (ev === "asteroids") {
      popup({
        art: "☄️🪨🚀", title: "Asteroid field!", html: "<p>Big space rocks are coming right at the ship!</p>",
        buttons: [
          { label: "🔫 Zap them!", fn: () => zapGame({ art: "🔫", title: "Zap the rocks!", text: "Click the rocks before they hit the ship!", icon: "🪨", count: 8, onEnd: (m) => {
            sh.hull = Math.max(0, sh.hull - m * 5);
            popup({ art: m ? "💥" : "🎉", title: m ? "Bonk!" : "Perfect!", html: `<p>${m ? `${m} rock${m > 1 ? "s" : ""} hit the ship. 🛡️ -${m * 5}` : "You zapped every single rock!"}</p>` });
            emergency(); save(); render();
          } }), keep: true },
          { label: "↪️ Fly around them (⛽ -8)", cls: "quiet", disabled: sh.fuel < 8, fn: () => { sh.fuel -= 8; save(); render(); } },
        ],
      });
    } else if (ev === "flare") {
      sh.hull = Math.max(0, sh.hull - 10);
      popup({ art: "🌞✨", title: "Solar flare!", html: "<p>The star burped out a big blast of hot sparkles! The ship got a little toasty. 🛡️ -10</p>" });
      emergency();
    } else if (ev === "gift") {
      const gift = pick([["food", 20, "🍞 +20 food"], ["fuel", 20, "⛽ +20 fuel"], ["oxygen", 20, "🫁 +20 oxygen"], ["probes", 2, "🛰️ +2 probes"]]);
      if (gift[0] === "probes") sh.probes += 2; else sh[gift[0]] = Math.min(100, sh[gift[0]] + gift[1]);
      popup({
        art: "🛸👽", title: "A friendly alien ship!",
        html: chat([["them", "👽 Hello, travelers! Where are you going?"], ["me", "We're looking for a new home! Our Sun exploded."], ["them", `👽 Oh no! Here, take this. Good luck! (${gift[2]})`]]),
      });
    } else if (ev === "lost") {
      popup({
        art: "👾❓", title: "A lost little alien!",
        html: chat([["them", "👾 Excuse me... I'm lost! I can't find my way home, and I'm so hungry..."]]),
        buttons: [
          { label: "🍞 Share food and help (🍞 -10)", disabled: sh.food < 10, keep: true, fn: () => {
            sh.food -= 10;
            const best = S.stars.filter((s) => !s.tip && s.id !== S.at).map((s) => ({ s, p: s.planets.filter((p) => !p.scanned).sort((a, b) => score(b) - score(a))[0] }))
              .filter((o) => o.p && score(o.p) >= 4).sort((a, b) => score(b.p) - score(a.p))[0];
            let line = "👾 Thank you! You're so nice! 💚";
            if (best) { best.s.tip = true; best.p.scanned = true; line = `👾 Thank you! My home is near ⭐ ${best.s.name}. There's a beautiful planet there, ${best.p.name}. You should go see it! 💚`; }
            popup({ replace: true, art: "👾💚", title: "New friend!", html: chat([["me", "Here, have some food! We'll help you."], ["them", line]]) + (best ? "<p>⭐ It's marked on your star map!</p>" : "") });
            save();
          } },
          { label: "Sorry, we can't", cls: "quiet" },
        ],
      });
    } else if (ev === "junk") {
      sh.probes += 2; sh.hull = Math.min(100, sh.hull + 10);
      popup({ art: "🛰️🔩", title: "Space junk!", html: "<p>An old broken satellite floats by. The robots 🤖 take it apart and find <b>2 probes</b> and some metal for the ship! 🛰️ +2, 🛡️ +10</p>" });
    } else if (ev === "whale") {
      popup({ art: "🐋✨", title: "A space whale!", html: "<p>A giant, glowing space whale swims past the window. Everyone on the ship runs to look and waves! 👋 It sings a long, happy song. 🎶</p>" });
    } else if (ev === "leak") {
      popup({
        art: "💨🫁", title: "Oxygen leak!", html: "<p>Oh no! The oxygen tank has holes in it! Fix them fast!</p>",
        buttons: [{ label: "🔧 Fix them!", keep: true, fn: () => zapGame({ art: "🔧", title: "Fix the leaks!", text: "Click the leaks to fix them!", icon: "💨", count: 5, fall: 3.6, onEnd: (m) => {
          sh.oxygen = Math.max(0, sh.oxygen - m * 5);
          popup({ art: m ? "😮‍💨" : "🎉", title: m ? "Some air got out" : "All fixed!", html: `<p>${m ? `🫁 -${m * 5} oxygen.` : "Not a single bit of air got out!"}</p>` });
          emergency(); save(); render();
        } }) }],
      });
    } else if (ev === "wormhole") {
      const far = S.stars.filter((s) => !s.visited && s.x > here().x + 5);
      if (!far.length) { spaceEvent(); return; }
      popup({
        art: "🌀", title: "A wormhole!", html: "<p>A swirly tunnel in space! It could zoom you somewhere far away for free. Jump in?</p>",
        buttons: [
          { label: "🌀 Jump in!", fn: () => {
            const s = pick(far); sound("whoosh");
            S.at = s.id; s.visited = true; S.selPlanet = null; S.view = "system"; S.day += 1;
            save(); render(); say(`🌀 WHEEE! You popped out at ⭐ ${s.name}!`);
          } },
          { label: "No thanks", cls: "quiet" },
        ],
      });
    } else if (ev === "trader") {
      popup({
        art: "🛸🛍️", title: "Space trader!", html: chat([["them", "🤑 Hello hello! Want to trade? I have the best stuff in the galaxy!"]]),
        buttons: [
          { label: "🍞 10 food → ⛽ 20 fuel", disabled: sh.food < 10, fn: () => { sh.food -= 10; sh.fuel = Math.min(100, sh.fuel + 20); save(); render(); } },
          { label: "⛽ 10 fuel → 🍞 15 food", disabled: sh.fuel < 10, fn: () => { sh.fuel -= 10; sh.food = Math.min(100, sh.food + 15); save(); render(); } },
          { label: "⛽ 10 fuel → 🛰️ 2 probes", disabled: sh.fuel < 10, fn: () => { sh.fuel -= 10; sh.probes += 2; save(); render(); } },
          { label: "No thanks", cls: "quiet" },
        ],
      });
    }
    save(); render();
  }

  // =====================================================================
  //                         YOUR NEW PLANET
  // =====================================================================
  const COLS = 10, ROWS = 6;
  const DAY_MS = 14000;
  const B = {
    road:     { icon: "🛣️", name: "Road", cost: 3, desc: "People walk on roads from the 🚀 ship to 🏠 houses, 🎡 parks, 🏫 schools and the 🏥 hospital. On water it's a bridge!" },
    platform: { icon: "🛟", name: "Floating platform", cost: 8, desc: "Turns 🌊 water into ground you can build on" },
    house:    { icon: "🏠", name: "House", cost: 15, desc: "A home for 20 people" },
    farm:     { icon: "🌾", name: "Farm", cost: 10, desc: "+6 🍞 food (drinks 1 💧). Needs 🌱 soft ground" },
    trees:    { icon: "🌳", name: "Oxygen trees", cost: 8, desc: "+3 🫁 air (drinks 1 💧). Needs 🌱 soft ground, and not freezing or burning!" },
    greenhouse: { icon: "🪴", name: "Greenhouse", cost: 16, power: 1, desc: "+4 🍞 food (uses 1 ⚡). Grows plants inside, so it works on any ground!" },
    air:      { icon: "🫧", name: "Air maker", cost: 15, power: 1, desc: "+6 🫁 air (uses 1 ⚡)" },
    pump:     { icon: "🚰", name: "Water pump", cost: 12, power: 1, desc: "Gets 💧 water (uses 1 ⚡). Double on 🌊 water or 🧊 ice!" },
    solar:    { icon: "🔆", name: "Solar panel", cost: 8, desc: "+3 ⚡ power" },
    mine:     { icon: "⛏️", name: "Mine", cost: 6, desc: "+3 🧱 metal on 🪨 hard rock, +6 on a ⛰️ mountain" },
    heater:   { icon: "🔥", name: "Heater", cost: 12, power: 1, desc: "Keeps 40 people warm (uses 1 ⚡)" },
    cooler:   { icon: "❄️", name: "Cooler", cost: 12, power: 1, desc: "Keeps 40 people cool (uses 1 ⚡)" },
    shield:   { icon: "🛡️", name: "Shield tower", cost: 30, power: 1, desc: "Protects the squares all around it from disasters (uses 1 ⚡)" },
    hospital: { icon: "🏥", name: "Hospital", cost: 25, desc: "No more space sniffles! +😊" },
    park:     { icon: "🎡", name: "Park", cost: 15, desc: "A fun place to play. +😊" },
    school:   { icon: "🏫", name: "School", cost: 20, desc: "+😊 and +1 🧱 from smart ideas" },
    radio:    { icon: "📡", name: "Radio tower", cost: 20, power: 1, desc: "Call space traders and alien friends (uses 1 ⚡)" },
  };
  // ---------- The ground: every square is a real kind of place ----------
  const TER = {
    soil:     { name: "Soft ground", flat: true, desc: "🌱 Soft ground. You can build anything here, even 🌾 farms and 🌳 trees!" },
    rock:     { name: "Hard rock", flat: true, desc: "🪨 Hard rocky ground, like cement. You can build here, but plants can't grow." },
    sand:     { name: "Sand", flat: true, desc: "🏜️ Sand. You can build here, but plants can't grow." },
    ice:      { name: "Ice", flat: true, desc: "🧊 Ice. You can build here, but plants can't grow. 🚰 Pumps get double water!" },
    platform: { name: "Floating platform", flat: true, desc: "🛟 A floating platform on the water. You can build here, but plants can't grow." },
    water:    { name: "Water", icon: "🌊", desc: "🌊 Water! You can't build houses or schools on water. Only 🚰 water pumps and 🛟 floating platforms go here." },
    mountain: { name: "Mountain", icon: "⛰️", desc: "⛰️ A mountain. ⛏️ Dig it flat first, or put a ⛏️ mine on it." },
    forest:   { name: "Alien plants", icon: "🌿", desc: "🌿 Thick alien plants. 🪓 Clear them first to make soft ground." },
    lava:     { name: "Lava", icon: "🔥", desc: "🔥 Hot, bubbly lava! Nothing can go here." },
  };
  const MIX = {
    garden: { soil: 6, water: 2, mountain: 1, forest: 2 },
    ocean: { water: 10, sand: 2, soil: 1, mountain: 1 },
    jungle: { forest: 5, soil: 3, water: 2, mountain: 2 },
    crystal: { rock: 5, mountain: 3, sand: 1, water: 1, forest: 1 },
    ice: { ice: 6, rock: 2, mountain: 2, water: 1 },
    desert: { sand: 7, mountain: 2, rock: 2, forest: 1 },
    rock: { rock: 6, mountain: 3, sand: 1, water: 1 },
    lava: { rock: 5, lava: 3, mountain: 2 },
  };
  function terBg(ter, kind) {
    return {
      soil: "#6cbf5a", sand: "#e3c07a", ice: "#e4f5fd", platform: "repeating-linear-gradient(90deg, #b08657 0 9px, #94683f 9px 11px)",
      rock: kind === "crystal" ? "#c48ad6" : kind === "lava" ? "#5a4040" : "#8e8e98",
      water: "repeating-linear-gradient(160deg, #3d8fe0 0 8px, #5aa6ee 8px 11px)",
      mountain: kind === "ice" ? "#b9cfe0" : kind === "crystal" ? "#9a62b0" : "#7a6a5a",
      forest: kind === "jungle" ? "#4a8a3a" : "#3f8f4a", lava: "radial-gradient(circle, #ffb347, #e0442a 70%)",
    }[ter];
  }
  const terIcon = (ter, kind) => (ter === "forest" ? (kind === "jungle" ? "🍄" : kind === "ocean" ? "🌴" : kind === "desert" ? "🌵" : kind === "crystal" ? "💎" : "🌿") : TER[ter].icon || "");
  function makeTerrain(p) {
    const mix = Object.assign({}, MIX[p.kind]);
    if (p.water === 0) delete mix.water;
    if (p.life === "none") delete mix.forest;
    const bag = Object.entries(mix).flatMap(([k, n]) => Array(n).fill(k));
    // Big patches of land, water and mountains (each square takes the closest patch)
    const seeds = Array.from({ length: rint(10, 14) }, () => ({ x: Math.random() * COLS, y: Math.random() * ROWS, ter: pick(bag) }));
    const tiles = Array.from({ length: COLS * ROWS }, (_, i) => {
      const x = (i % COLS) + 0.5 + (Math.random() - 0.5) * 0.6, y = Math.floor(i / COLS) + 0.5 + (Math.random() - 0.5) * 0.6;
      const near = seeds.reduce((a, s) => (Math.hypot(s.x - x, (s.y - y) * 1.3) < Math.hypot(a.x - x, (a.y - y) * 1.3) ? s : a));
      return { b: null, broken: false, ter: near.ter };
    });
    // Sometimes a river runs right through!
    if ((p.kind === "garden" || p.kind === "jungle") && p.water === 2 && Math.random() < 0.7) {
      let c = rint(2, COLS - 3);
      for (let r = 0; r < ROWS; r++) { tiles[r * COLS + c].ter = "water"; c = clamp(c + rint(-1, 1), 1, COLS - 2); }
    }
    // Always a little bit of land to land on
    const flat = () => tiles.filter((t) => TER[t.ter].flat).length;
    while (flat() < 6) { const t = pick(tiles); if (t.ter === "water" || t.ter === "lava") t.ter = p.kind === "ocean" ? "sand" : "rock"; }
    // The ship lands in a random place
    pick(tiles.filter((t) => TER[t.ter].flat)).b = "ship";
    return tiles;
  }
  // Old saves (before the ground was real): make new ground and put the buildings back
  function upgradeColony(c) {
    c.tiles.forEach((t) => { if (t.b === "road") { t.b = null; t.road = true; } }); // roads used to fill a whole square
    if (!(c.tiles.length === COLS * ROWS && c.tiles.every((t) => t.ter))) {
      const old = c.tiles.filter((t) => t.b && t.b !== "ship");
      c.tiles = makeTerrain(c.planet);
      old.forEach((o) => {
        const t = c.tiles.find((x) => !x.b && TER[x.ter].flat);
        if (!t) return;
        t.b = o.b; t.broken = o.broken;
        if (o.b === "farm" || o.b === "trees") t.ter = "soil";
        if (o.b === "mine") t.ter = "mountain";
      });
      c.sel = null; c.leak = null;
    }
    if (c.star === undefined && S.colony === c) { c.star = S.at; c.pi = S.selPlanet === null ? 0 : S.selPlanet; }
    // Towns from before there were roads: the buildings you already have get little footpaths 👣,
    // so they keep working. New houses, parks, schools and hospitals need real roads.
    if (c.roads !== 3) {
      c.roads = 3;
      delete c.roadGrace;
      const free = (j) => !c.tiles[j].b && (TER[c.tiles[j].ter].flat || c.tiles[j].ter === "water");
      // If the ship is boxed in, the builders move it to an open spot, so roads can leave it
      const shipAt = c.tiles.findIndex((t) => t.b === "ship" || t.b === "pad");
      let moved = false;
      if (shipAt >= 0 && !nbrs(shipAt).some(free)) {
        const spots = c.tiles.map((t, i) => i).filter((i) => !c.tiles[i].b && TER[c.tiles[i].ter].flat && nbrs(i).filter(free).length >= 2);
        if (spots.length) {
          const to = spots.sort((a, b) => nbrs(b).filter(free).length - nbrs(a).filter(free).length)[0];
          c.tiles[to].b = c.tiles[shipAt].b; c.tiles[shipAt].b = null; moved = true;
        }
      }
      const net = roadNet();
      let paths = 0;
      c.tiles.forEach((t, i) => { if (NEEDS_ROAD.includes(t.b) && !nbrs(i).some((j) => net.has(j))) { t.path = true; paths++; } });
      if (paths || moved) {
        c.res.mat += 30;
        setTimeout(() => popup({ art: "🛣️🚶", title: "New: streets!", html: "<p>Now people walk on 🛣️ <b>roads</b>! New 🏠 houses, 🎡 parks, 🏫 schools and 🏥 hospitals need a road from the 🚀 ship, or nobody can get there.</p>" +
          (paths ? "<p>👣 The buildings you already have got little footpaths, so they keep working.</p>" : "") +
          (moved ? "<p>🚀 Your ship was boxed in, so the builders moved it to an open spot where roads can start.</p>" : "") +
          "<p>Here's <b>🧱 30 free metal</b> to build roads!</p>" }), 300);
      }
    }
  }

  // ---------- Roads: people walk from the ship to houses, parks, schools... ----------
  const NEEDS_ROAD = ["house", "park", "school", "hospital"];
  const nbrs = (i) => {
    const r = Math.floor(i / COLS), c = i % COLS, out = [];
    if (r > 0) out.push(i - COLS);
    if (r < ROWS - 1) out.push(i + COLS);
    if (c > 0) out.push(i - 1);
    if (c < COLS - 1) out.push(i + 1);
    return out;
  };
  // The ship and every road you can walk to from it
  function roadNet() {
    const tiles = S.colony.tiles;
    const ship = tiles.findIndex((t) => t.b === "ship" || t.b === "pad");
    const seen = new Set([ship]), todo = [ship];
    while (todo.length) {
      const i = todo.pop();
      nbrs(i).forEach((j) => { if (!seen.has(j) && tiles[j].road) { seen.add(j); todo.push(j); } });
    }
    return seen;
  }
  const onRoad = (i, net) => { net = net || roadNet(); return !!S.colony.tiles[i].path || net.has(i) || nbrs(i).some((j) => net.has(j)); }; // 👣 old buildings have footpaths
  const roadGrace = () => S.colony.roadGrace && S.day < S.colony.roadGrace;
  // Can this building go on this square? (null = yes, or the reason why not)
  function whyNot(key, t) {
    if (key === "road") {
      if (t.road) return "There's already a street here.";
      if (t.ter === "water" || TER[t.ter].flat) return null; // on water it's a bridge!
      return t.ter === "mountain" ? "Dig the mountain flat first ⛏️." : t.ter === "forest" ? "Clear the alien plants first 🪓." : "Too hot! 🔥";
    }
    if (t.b) return "Something is already here.";
    const ter = t.ter;
    if (key === "platform") return ter === "water" ? null : "Only goes on 🌊 water.";
    if (key === "pump") return ter === "water" || TER[ter].flat ? null : ter === "mountain" ? "Dig the mountain flat first." : "Not here.";
    if (key === "mine") return ter === "mountain" || ter === "rock" ? null : "Mines go on ⛰️ mountains or 🪨 hard rock.";
    if (ter === "water") return "You can't build on water! Put a 🛟 floating platform first.";
    if (ter === "mountain") return "Dig the mountain flat first ⛏️.";
    if (ter === "forest") return "Clear the alien plants first 🪓.";
    if (ter === "lava") return "Too hot! 🔥";
    if ((key === "farm" || key === "trees") && ter !== "soil") return "Needs 🌱 soft ground. Plants can't grow here.";
    return null;
  }

  function land(p, name) {
    sound("whoosh");
    const tiles = makeTerrain(p);
    const sh = S.ship;
    S.phase = "colony";
    S.colony = {
      planet: { kind: p.kind, air: p.air, temp: p.temp, water: p.water, life: p.life, danger: p.danger }, name,
      people: sh.people, pods: 0, happy: 60,
      res: { oxygen: sh.oxygen, food: sh.food, water: 30, mat: S.towns && S.towns.length ? 70 : 100 },
      star: S.at, pi: S.selPlanet,
      tiles, sel: null, tick: 0, landedDay: S.day, friends: false, met: false, survived: 0, seeds: false,
      event: null, leak: null, goals: {}, won: false, last: null, radioDay: -9, giftDay: S.day, roads: 3,
    };
    // Landing on your alien friend's home planet? They're here, and you're still friends!
    const fr = p.friend;
    if (fr) {
      Object.assign(S.colony, { friends: true, met: true, alienName: fr.name, alienLove: fr.love || 0, alienPlanet: { star: S.at, pi: S.selPlanet } });
      S.colony.planet.life = "friendly";
      placeAliens();
    }
    save(); render();
    const P = S.colony.planet;
    const breath = P.air === 2 ? "Everyone steps outside and takes a big breath of fresh air. Ahhh! 😊" : P.air === 1 ? "The air is thin. You'll need to make more 🫁 air!" : "There's NO air outside! Everyone wears space helmets 🧑‍🚀 until you build 🫧 air makers.";
    popup({
      replace: true, art: "🛬🎉", title: `Welcome to ${name}!`,
      html: `<p>The ship lands with a big THUMP. ${breath}</p>` +
        (fr ? `<p>👽💚 <b>${fr.name}</b> runs up and gives everyone a big hug! "You came to MY planet! Welcome, best friend!" Their family already built a 🛸 house next to your ship.</p>` : "") +
        `<p>🎲 You landed in a random place. Look around: every square is a real place! 🌱 soft ground, 🪨 hard rock, 🏜️ sand, 🧊 ice, 🌊 water, ⛰️ mountains${P.kind === "lava" ? ", 🔥 lava" : ""} and 🌿 alien plants.</p>` +
        `<ul><li>Click a square to see what can go there. 🌾 Farms and 🌳 trees need soft ground. Nothing goes on water except 🚰 pumps and 🛟 floating platforms. ⛏️ Dig mountains flat and 🪓 clear alien plants first.</li>` +
        `<li>Every day, ${S.colony.people} people need 🫁 air, 🍞 food and 💧 water. Watch the numbers at the top: a <b style="color:#c9473f">red</b> number means you're running out!</li>` +
        `<li>🔆 Solar panels make ⚡ power for machines. ⛏️ Mines get 🧱 metal for building.</li>` +
        `<li>The 🚀 ship only has beds for 60 people. Build 🏠 houses!</li>` +
        `<li>🛣️ Build <b>roads</b> from the ship, so people can walk to 🏠 houses, 🎡 parks, 🏫 schools and the 🏥 hospital.</li>` +
        `<li>Watch out for disasters... and maybe aliens! 👽</li></ul>`,
      buttons: [{ label: "Let's build! 🔨", cls: "green" }],
    });
  }

  const C = () => S.colony;
  const SLOTS = [["b", "broken"], ["b2", "broken2"]];
  // Which way the street goes through a square: rh = side to side, rv = up and down, rx = both (a corner or crossing)
  const roadLink = (j) => { const t = C().tiles[j]; return t.road || t.b === "ship" || t.b === "pad"; };
  const dirTo = (i, j) => (j === i - COLS ? "n" : j === i + COLS ? "s" : j === i - 1 ? "w" : "e");
  function roadDir(i) {
    const d = nbrs(i).filter(roadLink).map((j) => dirTo(i, j));
    const h = d.includes("e") || d.includes("w"), v = d.includes("n") || d.includes("s");
    return h && v ? "rx" : v ? "rv" : "rh";
  }
  const SIDE_NAMES = { rh: ["⬆️ Top side", "⬇️ Bottom side"], rv: ["⬅️ Left side", "➡️ Right side"], rx: ["↖️ Corner", "↘️ Other corner"] };
  const canTwo = (t) => t.road && t.ter !== "water";
  // The picked side of a square, so the side panel and buttons work on one building at a time
  function sideView(c, t) {
    if (!canTwo(t)) c.slot = 0;
    const [K, BK] = SLOTS[c.slot || 0];
    return Object.assign({}, t, { b: t[K] || null, broken: !!t[BK], path: K === "b" ? t.path : false });
  }
  const isShielded = (i) => {
    const r = Math.floor(i / COLS), c = i % COLS;
    return C().tiles.some((t, j) => ((t.b === "shield" && !t.broken) || (t.b2 === "shield" && !t.broken2)) && Math.abs(Math.floor(j / COLS) - r) <= 1 && Math.abs((j % COLS) - c) <= 1);
  };
  // Working buildings. Houses, parks, schools and hospitals only work when a road goes there.
  const count = (key) => {
    const net = NEEDS_ROAD.includes(key) && !roadGrace() ? roadNet() : null;
    // (a road square can have 2 buildings, one on each side of the street: b and b2)
    return C().tiles.reduce((n, t, i) => n + SLOTS.filter(([K, BK]) => t[K] === key && !t[BK] && (!net || onRoad(i, net))).length, 0);
  };

  // How much of everything you make and use every day
  function dayMath() {
    const c = C(), P = c.planet, ev = c.event ? c.event.type : null;
    const temp = ev === "heat" ? Math.min(4, P.temp + 1) : ev === "cold" ? Math.max(0, P.temp - 1) : P.temp;
    const power = count("solar") * (temp >= 3 ? 4 : temp === 0 ? 2 : 3);
    const machines = Object.keys(B).filter((k) => B[k].power).reduce((n, k) => n + count(k), 0);
    const ratio = machines ? Math.min(1, power / machines) : 1;
    const d = { oxygen: 0, food: 0, water: 0, mat: 0 };
    const sick = ev === "germs" ? 0.5 : 1;
    d.food += count("farm") * (6 + (P.life === "plants" || P.life === "friendly" ? 1 : 0) + (c.seeds ? 2 : 0)) * sick;
    d.water -= count("farm");
    const treesOk = temp >= 1 && temp <= 3;
    if (treesOk) d.oxygen += count("trees") * 3;
    d.water -= count("trees");
    d.oxygen += count("air") * 6 * ratio;
    d.food += count("greenhouse") * 4 * ratio * sick;
    c.tiles.forEach((t) => {
      SLOTS.forEach(([K, BK]) => {
      if (t[BK]) return;
      if (t[K] === "pump") d.water += [2, 4, 6][P.water] * (t.ter === "water" || t.ter === "ice" ? 2 : 1) * ratio;
      if (t[K] === "mine") d.mat += t.ter === "mountain" ? 6 : 3;
      });
    });
    d.mat += count("school");
    const n = c.people;
    d.food -= n / 20; d.water -= n / 20; d.oxygen -= n / 20 * [1, 0.5, 0][P.air];
    if (temp === 4) d.water -= n / 40;
    // Staying warm or cool
    const need = temp === 0 || temp === 4 ? Math.ceil(n / 40) : temp === 1 || temp === 3 ? Math.ceil(n / 80) : 0;
    const have = (temp >= 3 ? count("cooler") : count("heater")) * ratio;
    const missingComfort = Math.max(0, Math.ceil(need - have - 0.001));
    Object.keys(d).forEach((k) => { d[k] = Math.round(d[k] * 10) / 10; });
    const capacity = (c.tiles.some((t) => t.b === "ship") ? 60 : 0) + count("house") * 20;
    const perPanel = temp >= 3 ? 4 : temp === 0 ? 2 : 3;
    const panelsNeeded = Math.max(0, Math.ceil((machines - power) / perPanel));
    return { d, power, machines, ratio, missingComfort, need, temp, treesOk, capacity, perPanel, panelsNeeded };
  }

  function colonyTick() {
    if (!S || S.phase !== "colony" || popOpen || document.hidden) return;
    const c = C();
    if (c.leak && Date.now() > c.leak.until) {
      c.leak = null;
      c.res.oxygen = Math.max(0, c.res.oxygen - 15);
      sound("sad"); say("💨 Too late! The leak let out 🫁 15 air.");
      render();
    }
    c.tick += 250;
    const bar = $("dayFill");
    if (bar) bar.style.width = (c.tick / DAY_MS * 100) + "%";
    if (c.tick >= DAY_MS) { c.tick = 0; newDay(); }
  }

  function newDay() {
    const c = C(), m = dayMath();
    S.day++;
    const short = [];
    Object.entries(m.d).forEach(([k, v]) => {
      c.res[k] = Math.max(0, c.res[k] + v);
      if (c.res[k] <= 0 && k !== "mat" && v < 0) short.push(k);
    });
    c.last = m.d;
    // Happiness
    let target = 55 + (c.people <= m.capacity ? 10 : -12) + count("park") * 8 + count("school") * 5 + count("hospital") * 5 +
      (c.friends ? 6 : 0) + (c.planet.air === 2 ? 5 : 0) - m.missingComfort * 12 - short.length * 15 - (c.event ? 5 : 0);
    target = clamp(target, 5, 100);
    c.happy = clamp(c.happy + clamp(target - c.happy, -4, 4), 0, 100);
    // People
    const NAMES = { oxygen: "🫁 air", food: "🍞 food", water: "💧 water" };
    if (short.length) {
      const n = Math.min(c.people - 10, 5);
      if (n > 0) { c.people -= n; c.pods += n; }
      sound("sad");
      say(`😟 We ran out of ${short.map((k) => NAMES[k]).join(" and ")}! ${n > 0 ? `${n} people went back into the 😴 sleep pods to rest until things get better.` : ""}`);
    } else if (c.happy >= 60 && c.people < m.capacity) {
      const wake = Math.min(c.pods, 5, m.capacity - c.people);
      const babies = c.happy >= 70 ? Math.min(rint(1, 3), m.capacity - c.people - wake) : 0;
      c.pods -= wake; c.people += wake + babies;
      if (wake) say(`😊 ${wake} people woke up from the sleep pods!`);
      else if (babies) say(`👶 ${babies} new ${babies > 1 ? "babies were" : "baby was"} born!`);
    } else if (m.missingComfort) say(m.temp >= 3 ? "🥵 It's too hot! Build ❄️ coolers." : "🥶 It's too cold! Build 🔥 heaters.");
    // Events end
    if (c.event) { c.event.days--; if (c.event.days <= 0) { say(`🌈 The ${c.event.name} is over!`); c.event = null; c.survived++; } }
    // Alien friends bring gifts
    if (c.friends && S.day - c.giftDay >= 5) {
      c.giftDay = S.day;
      const g = pick([["mat", 15, "🧱 15 metal"], ["food", 15, "🍞 15 alien fruit"], ["oxygen", 15, "🫁 15 air bubbles"]]);
      c.res[g[0]] += g[1];
      say(`🛸 Your alien friends dropped by with a present: ${g[2]}! 💚`);
    }
    // Something happens?
    const daysHere = S.day - c.landedDay;
    if (!c.met && (c.planet.life === "friendly" || c.planet.life === "grumpy") && daysHere >= 2 && S.day >= (c.alienAgain || 0)) alienVisit();
    else if (!c.event && daysHere >= 4 && Math.random() < (0.12 + c.planet.danger * 0.05) * (score(c.planet) >= 5 ? 0.3 : score(c.planet) >= 4 ? 0.7 : 1)) disaster(); // very good planets have very few disasters
    checkGoals(m);
    save(); render();
  }

  function breakSome(n) {
    const c = C();
    const all = [];
    c.tiles.forEach((t, i) => SLOTS.forEach(([K, BK]) => { if (t[K] && !["ship", "alien", "pad"].includes(t[K]) && !t[BK]) all.push([i, BK]); }));
    const open = shuffle(all.filter(([i]) => !isShielded(i)));
    const hit = open.slice(0, n);
    hit.forEach(([i, BK]) => { c.tiles[i][BK] = true; });
    return { hit: hit.length, saved: Math.min(n - hit.length, all.length - open.length) };
  }
  const brokeText = (r) => (r.hit ? `<p>💥 ${r.hit} building${r.hit > 1 ? "s" : ""} got broken. Click a broken building to fix it.</p>` : "<p>😅 Nothing broke!</p>") +
    (r.saved ? `<p>🛡️ Your shields saved ${r.saved} building${r.saved > 1 ? "s" : ""}!</p>` : "");

  function disaster() {
    const c = C(), P = c.planet;
    let type = pick([...DISASTERS[P.kind], ...DISASTERS[P.kind], "leak", "germs", "aliens"]);
    if (type === "aliens" && c.friends) type = "leak";
    if (type === "storm") {
      c.event = { type, name: "dust storm", days: 2 };
      const r = breakSome(rint(1, 3)); sound("boom");
      popup({ art: "🌪️💨", title: "Big storm!", html: "<p>Super strong wind blows rocks and dust everywhere! It will last 2 days.</p>" + brokeText(r) + "<p>💡 🛡️ Shield towers keep buildings safe.</p>" });
    } else if (type === "quake") {
      const v = $("view"); v.classList.remove("shake"); void v.offsetWidth; v.classList.add("shake");
      const r = breakSome(rint(1, 2)); sound("boom"); c.survived++;
      popup({ art: "🌍〰️", title: "Earthquake!", html: "<p>RUMBLE RUMBLE! The whole ground shakes!</p>" + brokeText(r) });
    } else if (type === "volcano") {
      c.event = { type: "heat", name: "volcano heat", days: 2 };
      const r = breakSome(2); sound("boom");
      popup({ art: "🌋🔥", title: "Volcano!", html: "<p>KABOOM! A volcano blows up and lava rocks fly everywhere! It's extra hot for 2 days.</p>" + brokeText(r) });
    } else if (type === "heat") {
      c.event = { type, name: "heat wave", days: 3 };
      sound("sad");
      popup({ art: "☀️🔥🥵", title: "The sun is too hot!", html: "<p>The sun is burning super hot for 3 days! Everyone gets thirsty, and plants and trees get droopy.</p><p>💡 Build ❄️ coolers to keep everyone cool. 🔆 Solar panels make extra power in the hot sun!</p>" });
    } else if (type === "cold") {
      c.event = { type, name: "big freeze", days: 3 };
      sound("sad");
      popup({ art: "🥶❄️", title: "Big freeze!", html: "<p>Brrr! It's freezing for 3 days! Trees stop growing.</p><p>💡 Build 🔥 heaters to keep everyone warm.</p>" });
    } else if (type === "germs") {
      if (count("hospital")) { c.survived++; popup({ art: "🤧🏥", title: "Space sniffles!", html: "<p>Some people caught the space sniffles... but the 🏥 hospital gave everyone medicine. All better! 😊</p>" }); }
      else { c.event = { type, name: "space sniffles", days: 2 }; c.happy = Math.max(0, c.happy - 10); popup({ art: "🤧🦠", title: "Space sniffles!", html: "<p>Achoo! Lots of people caught the space sniffles. Farmers are too sick to work hard for 2 days. 🍞 Farms make half.</p><p>💡 A 🏥 hospital stops this.</p>" }); }
    } else if (type === "meteors") {
      popup({
        art: "☄️☄️☄️", title: "Meteor shower!", html: "<p>Fiery space rocks are falling from the sky! Zap them before they land!</p>",
        buttons: [{ label: "🔫 Zap them!", keep: true, fn: () => zapGame({ art: "🔫", title: "Zap the meteors!", text: "Click the meteors before they hit your town!", icon: "☄️", count: 7, fall: 3, onEnd: (m) => {
          const r = breakSome(Math.ceil(m / 2)); c.survived++;
          popup({ art: m ? "💥" : "🎉", title: m ? `${m} meteor${m > 1 ? "s" : ""} landed!` : "You zapped them all!", html: m ? brokeText(r) : "<p>Not one meteor landed. Your town is safe! 🏆</p>" });
          save(); render();
        } }) }],
      });
    } else if (type === "leak") {
      const spots = c.tiles.map((t, i) => i).filter((i) => ["air", "house", "pump", "ship"].includes(c.tiles[i].b) && !c.tiles[i].broken);
      const i = pick(spots);
      c.leak = { i, until: Date.now() + 12000 };
      sound("sad");
      say(`💨 Oh no! The ${B[c.tiles[i].b] ? B[c.tiles[i].b].name : "spaceship"} has an air leak! Click it to fix it, FAST!`);
    } else if (type === "aliens") {
      alienVisit();
    }
  }

  function placeAliens() {
    const c = C();
    if (c.tiles.some((t) => t.b === "alien")) return;
    const okay = (i) => !c.tiles[i].b && c.tiles[i].ter !== "lava";
    const edge = c.tiles.map((t, i) => i).filter((i) => okay(i) && (i % COLS === 0 || i % COLS === COLS - 1));
    const i = edge.length ? pick(edge) : c.tiles.findIndex((t, j) => okay(j));
    if (i >= 0) c.tiles[i].b = "alien"; // alien houses can even float on water!
  }
  function alienVisit() {
    const c = C();
    c.met = true;
    const grumpy = c.planet.life === "grumpy" ? Math.random() < 0.8 : Math.random() < 0.3;
    const hello = grumpy ? "👽 Hey! What are YOU doing on OUR planet?! 😠" : "👽 Ooh! Hello! Who are you? 👋";
    const makeFriends = (lines, gift) => {
      c.friends = true; placeAliens(); checkGoals(dayMath());
      if (gift === "seeds") c.seeds = true; else c.res.mat += 20;
      sound("ding");
      popup({ replace: true, art: "👽💚🧑‍🚀", title: "New friends!", html: chat(lines) + `<p>${gift === "seeds" ? "🎁 They gave you <b>alien seeds</b>! Every 🌾 farm makes +2 more food." : "🎁 They gave you <b>🧱 20 metal</b>!"} They built a little 🛸 house next to your town.</p>` });
      save(); render();
    };
    popup({
      art: "🛸👽", title: "Aliens are here!", html: chat([["them", hello]]),
      buttons: [
        { label: "👋 Say hello", keep: true, fn: () => {
          if (!grumpy) makeFriends([["me", "Hi! Our Sun exploded, so we're looking for a new home."], ["them", "👽 Oh no, that's so sad! You can live here with us. Let's be friends! 💚"]], "mat");
          else { c.happy = Math.max(0, c.happy - 5); c.met = false; c.alienAgain = S.day + 3; popup({ replace: true, art: "👽😠", title: "Hmph!", html: chat([["me", "Hi! We come in peace! Our Sun exploded..."], ["them", "👽 Hmph! Humans are so NOISY! We'll be back!"]]) + "<p>They flew away. Maybe they'll be nicer next time. Maybe they like food? 🍞</p>" }); save(); }
        } },
        { label: "🍞 Share food (🍞 -10)", disabled: c.res.food < 10, keep: true, fn: () => {
          c.res.food -= 10;
          makeFriends([["me", "Would you like some of our food? 🍞"], ["them", grumpy ? "👽 ...Mmm! Yummy! Okay, okay. You can stay. Friends? 💚" : "👽 Yum yum! Thank you! You're the nicest! Let's be friends! 💚"]], "seeds");
        } },
        { label: "🙈 Hide", cls: "quiet", keep: true, fn: () => {
          c.met = false; c.alienAgain = S.day + 3;
          if (grumpy) { const t = Math.min(15, c.res.mat); c.res.mat -= t; popup({ replace: true, art: "👽💨", title: "They took stuff!", html: `<p>The grumpy aliens took 🧱 ${t} metal and zoomed away!</p>` }); }
          else popup({ replace: true, art: "👽👋", title: "They left", html: "<p>The aliens looked around, waved, and flew away. Maybe next time!</p>" });
          save(); render();
        } },
      ],
    });
  }

  // ---------- The radio: call your friends, your other towns, or space traders ----------
  function callRadio() {
    const c = C();
    const traders = S.day - c.radioDay >= 3;
    const towns = S.towns || [];
    const buttons = [];
    if (c.friends) buttons.push({ label: `👽 Call your alien friend ${alienName()}`, keep: true, fn: () => talkAliens([], true) });
    towns.forEach((t, i) => buttons.push({ label: `🏠 Call ${t.name} (${t.people} people)`, keep: true, fn: () => callTown(i) }));
    buttons.push({ label: traders ? "🤑 Call the space traders" : "🤑 Space traders (busy, try again in a day or two)", disabled: !traders, keep: true, fn: () => callTraders() });
    if (!c.friends && !c.met) buttons.push({ label: "👋 Anybody out there?", keep: true, fn: () => { closePop(); alienVisit(); } });
    buttons.push({ label: "Hang up", cls: "quiet" });
    sound("click");
    popup({ art: "📡☎️", title: "Who do you want to call?", html: "<p>Your radio tower can reach far, far away! 📶</p>", buttons });
  }
  function callTown(i) {
    const c = C(), t = S.towns[i], r = c.res;
    const short = ["food", "oxygen", "water"].filter((k) => t.res[k] < 30);
    const NAMES = { food: "🍞 food", oxygen: "🫁 air", water: "💧 water", mat: "🧱 metal" };
    const mood = t.happy >= 70 ? "Everyone is super happy here! 😄" : t.happy >= 45 ? "We're doing okay! 🙂" : "Things are a little hard here... 😟";
    const lines = [["me", `📡 Hello, ${t.name}! How is everyone?`], ["them", `🏠 Hi from ${t.name}! We have ${t.people} people. ${mood}${short.length ? ` We're running low on ${short.map((k) => NAMES[k]).join(" and ")}!` : ""} We miss you! 💛`]];
    const send = (k) => ({ label: `🚀 Send 20 ${NAMES[k]} (🧱 5 for the rocket)`, disabled: r.mat < 5 + (k === "mat" ? 20 : 0) || r[k] < 20, keep: true, fn: () => {
      r.mat -= 5; r[k] -= 20; t.res[k] += 20; sound("whoosh"); save(); render();
      popup({ replace: true, art: "🚀📦", title: "Supply rocket!", html: chat([...lines, ["them", `🏠 WOW, a supply rocket with ${NAMES[k]}! Thank you so much! 🎉`]]), buttons: [{ label: "Bye! 👋", cls: "quiet" }] });
    } });
    popup({ replace: true, art: "📡🏠", title: `Calling ${t.name}`, html: chat(lines) + "<p>You can send them a little supply rocket 🚀📦.</p>",
      buttons: [send("food"), send("oxygen"), send("water"), send("mat"), { label: "Bye! 👋", cls: "quiet" }] });
  }

  // ---------- Talking with your alien friends ----------
  const ALIEN_NAMES = ["Zibbo", "Blip", "Glorp", "Mimi", "Zuzu", "Pixel", "Wobble", "Nubi"];
  function alienName() { const c = C(); if (!c.alienName) c.alienName = pick(ALIEN_NAMES); return c.alienName; }
  // Where your alien friend comes from. The first time you ask, they pick a planet and it goes on your star map.
  function alienHome(c) {
    if (c.alienPlanet) {
      const s = S.stars[c.alienPlanet.star];
      return s && s.planets[c.alienPlanet.pi] ? { s, p: s.planets[c.alienPlanet.pi], pi: c.alienPlanet.pi } : null;
    }
    const opts = [];
    S.stars.forEach((s) => s.planets.forEach((p, pi) => {
      if (s.id === c.star || p.kind === "gas" || p.kind === "lava" || p.friend) return;
      if ((S.towns || []).some((t) => t.star === s.id && t.pi === pi)) return;
      opts.push({ s, p, pi, sc: score(Object.assign({}, p, { life: "friendly" })) + Math.random() });
    }));
    if (!opts.length) return null;
    const o = opts.sort((a, b) => b.sc - a.sc)[0];
    o.p.life = "friendly";
    o.p.scanned = true;
    o.p.friend = { name: alienName(), love: c.alienLove || 0 };
    c.alienPlanet = { star: o.s.id, pi: o.pi };
    return { s: o.s, p: o.p, pi: o.pi };
  }
  function talkAliens(history, byRadio) {
    const c = C(), name = alienName();
    c.alienLove = c.alienLove || 0;
    c.talked = c.talked && c.talked.day === S.day ? c.talked : { day: S.day, topics: [] };
    const hearts = "💚".repeat(Math.min(5, Math.ceil(c.alienLove / 2))) + "🤍".repeat(5 - Math.min(5, Math.ceil(c.alienLove / 2)));
    const lowest = ["food", "oxygen", "water", "mat"].sort((a, b) => c.res[a] - c.res[b])[0];
    const NAMES = { food: "🍞 alien fruit", oxygen: "🫁 air bubbles", water: "💧 sparkly water", mat: "🧱 space metal" };
    const TOPICS = {
      how: ["👋 How are you?", () => pick([`I'm great! I just had a nap in a crater. 😴`, `Super duper! My antennas are extra wiggly today! 📡`, `I'm happy because YOU called me! 💚`, `A little sleepy... I stayed up looking at shooting stars! 🌠`])],
      home: ["🪐 Where is your home planet?", () => {
        const like = pick([`We live in round houses that float a little bit! 🛸`, `At night our sky has ${rint(2, 5)} moons! 🌙`, `Our rivers are fizzy, like soda! 🥤`, `We have bouncy mushrooms you can jump on! 🍄`]);
        const hp = alienHome(c);
        if (!hp) return `It's far, far away! ${like}`;
        if (hp.s.id === c.star && hp.pi === c.pi) return `You're ON my home planet, silly! 🏡 ${like} I'm so happy you live here with us!`;
        return `My home planet is 🪐 <b>${hp.p.name}</b>, near the star ⭐ <b>${hp.s.name}</b>! It's ${/^[aeiou]/i.test(KINDS[hp.p.kind].name) ? "an" : "a"} ${KINDS[hp.p.kind].name.toLowerCase()}. ${like} I put it on your 🗺️ star map with a 👽. My whole family lives there. If you ever go there, we'll still be friends! 💚`;
      }],
      food: ["🍽️ What do you like to eat?", () => pick([`Moon cheese! And your Earth cookies. 🍪`, `Glowing purple space noodles! 🍜`, `Star jelly. It tastes like sparkles! ✨`, `Rocks! Just kidding! 😂 I like fruit!`])],
      joke: ["😂 Tell me a joke!", () => pick([`Why did the alien go to school? To get a little SPACE-ucation! 😂`, `What do you call a lazy alien? An un-identified LYING object! 🛸😂`, `How do aliens keep their pants up? With an ASTEROID belt! 🪐😂`, `What's an alien's favorite candy? Mars bars! 🍫😂`])],
      play: ["🎮 Want to play a game?", () => { c.happy = Math.min(100, c.happy + 3); return pick([`Space tag! You're it! 🏃💨 (Everyone had fun! 😊 +3)`, `Hide and seek! I'll hide behind a moon! 🌙 (Everyone had fun! 😊 +3)`, `Let's have a bouncy race on the mushrooms! 🍄 (Everyone had fun! 😊 +3)`]); }],
      help: ["🎁 Can you help us?", () => {
        if (c.helpDay !== undefined && S.day - c.helpDay < 3) return `I already helped a little bit. Ask me again in a few days, okay? 💚`;
        c.helpDay = S.day;
        const n = 10 + c.alienLove * 2;
        c.res[lowest] += n;
        return `Of course, friend! Here's ${n} ${NAMES[lowest]}! 🎁`;
      }],
      love: ["💚 You're my best friend!", () => pick([`AWW! You're MY best friend too! 🥹💚`, `*happy alien dance* 💃👽`, `My antennas are blushing! ☺️`])],
    };
    const ask = (id) => {
      const [q, answer] = TOPICS[id];
      const a = answer();
      if (!c.talked.topics.includes(id)) { c.talked.topics.push(id); c.alienLove = Math.min(10, c.alienLove + 1); }
      // Their home planet remembers how good friends you are
      if (c.alienPlanet) { const hp = alienHome(c); if (hp && hp.p.friend) hp.p.friend.love = c.alienLove; }
      sound("click"); save(); render();
      talkAliens([...history, ["me", q], ["them", `👽 ${a}`]].slice(-6), byRadio);
    };
    const start = history.length ? [] : [["them", byRadio ? `👽 Beep boop! ${name} here! Hi, friend! 💚` : `👽 Oh hi! It's me, ${name}! What do you want to talk about? 💬`]];
    popup({
      replace: true, art: "👽💬", title: `Talking with ${name}`,
      html: `<p style="margin:0">Friendship: ${hearts}</p>` + chat([...history, ...start]),
      buttons: [...Object.keys(TOPICS).map((id) => ({ label: TOPICS[id][0], keep: true, fn: () => ask(id) })), { label: `Bye, ${name}! 👋`, cls: "quiet" }],
    });
  }

  function callTraders() {
    const c = C();
    c.radioDay = S.day;
    const r = c.res;
    popup({
      replace: true, art: "📡🛸", title: "Space traders!", html: chat([["me", "Hello? Anybody out there?"], ["them", "🤑 Space traders here! What do you need?"]]),
      buttons: [
        { label: "🧱 10 metal → 🍞 15 food", disabled: r.mat < 10, fn: () => { r.mat -= 10; r.food += 15; save(); render(); } },
        { label: "🧱 10 metal → 🫁 15 air", disabled: r.mat < 10, fn: () => { r.mat -= 10; r.oxygen += 15; save(); render(); } },
        { label: "🧱 10 metal → 💧 15 water", disabled: r.mat < 10, fn: () => { r.mat -= 10; r.water += 15; save(); render(); } },
        { label: "🍞 15 food → 🧱 10 metal", disabled: r.food < 15, fn: () => { r.food -= 15; r.mat += 10; save(); render(); } },
        { label: "No thanks", cls: "quiet" },
      ],
    });
    save();
  }

  const GOALS = [
    { id: "land", text: "🛬 Land on a new planet", ok: () => true },
    { id: "needs", text: "🫁🍞💧 Make enough air, food and water every day", ok: (m) => m.d.oxygen >= 0 && m.d.food >= 0 && m.d.water >= 0 },
    { id: "homes", text: "🏠 A bed for everyone", ok: (m) => C().people <= m.capacity },
    { id: "disaster", text: "🌪️ Get through 3 disasters", ok: () => C().survived >= 3 },
    { id: "friends", text: "👽 Make friends with aliens", ok: () => C().friends },
    { id: "grow", text: "👥 Grow to 200 people", ok: () => C().people >= 200 },
    { id: "peace", text: "🕊️ A super happy town (😊 90)", ok: () => C().happy >= 90 },
  ];
  function checkGoals(m) {
    const c = C();
    GOALS.forEach((g) => {
      if (!c.goals[g.id] && g.ok(m)) { c.goals[g.id] = true; if (g.id !== "land") { sound("ding"); say(`🎯 Goal done: ${g.text}!`); } }
    });
    if (!c.won && GOALS.every((g) => c.goals[g.id])) {
      c.won = true;
      popup({ art: "🏆🌍🕊️", title: "A peaceful new home!", html: `<p>You did it, Captain! Everyone on <b>${c.name}</b> has air, food, water, a cozy home and alien friends. Everyone is happy, and life is peaceful again. 💚</p><p>You can keep building your town as long as you like!</p>` });
    }
  }

  // ---------- Drawing the planet ----------
  function drawColony() {
    const c = C(), P = c.planet, K = KINDS[P.kind], net = roadNet(), m = dayMath();
    const night = P.air === 0;
    const skyBg = night ? "radial-gradient(1px 1px at 20% 30%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 60% 15%, #fff 50%, transparent 51%), radial-gradient(1.5px 1.5px at 80% 40%, #fff 50%, transparent 51%), " + K.sky : `linear-gradient(${K.sky}, #fff8)`;
    const ev = c.event ? c.event.type : null;
    const weather = ev === "storm" ? "storm" : ev === "heat" ? "heat" : ev === "cold" ? "cold" : "";
    let h = `<div class="sky" style="background:${skyBg}"><span class="sun2 ${ev === "heat" ? "hot" : ""}">${P.temp >= 3 ? "🌞" : "☀️"}</span></div>`;
    h += `<div class="daybar">📅 Day ${S.day} <span class="bar"><i id="dayFill" style="width:${c.tick / DAY_MS * 100}%"></i></span></div>`;
    h += `<div class="tiles">`;
    c.tiles.forEach((t, i) => {
      const cls = ["tile"];
      if (t.b) cls.push("built");
      if (t.broken) cls.push("broken");
      if (c.sel === i) cls.push("sel");
      if (t.b && isShielded(i)) cls.push("shielded");
      if (c.leak && c.leak.i === i) cls.push("leak");
      const ti = terIcon(t.ter, P.kind);
      const iconOf = (b) => (b === "ship" ? "🚀" : b === "pad" ? "🛬" : b === "alien" ? "🛸" : B[b].icon);
      const icon = t.b ? iconOf(t.b) : ti && !t.road ? `<span class="feat">${ti}</span>` : "";
      const noRoad = (NEEDS_ROAD.includes(t.b) || NEEDS_ROAD.includes(t.b2)) && !onRoad(i, net);
      const noPower = m.ratio < 0.5 && [t.b, t.b2].some((b) => b && B[b] && B[b].power);
      const flag = t.broken || t.broken2 ? "💥" : c.leak && c.leak.i === i ? "💨" : noRoad ? "🚧" : noPower ? "🪫" : t.b === "mine" && t.ter === "mountain" ? "⛰️" : "";
      // The street goes through the middle of the square. Buildings sit on the sides of it (up to 2!).
      let street = "";
      if (t.road) {
        const br = t.ter === "water" ? " br" : "";
        street = `<i class="st c${br}"></i>` + nbrs(i).filter(roadLink).map((j) => `<i class="st ${dirTo(i, j)}${br}"></i>`).join("");
        cls.push("has-road", roadDir(i));
      }
      const icons = `<span class="ico a${t.broken ? " brk" : ""}">${icon}</span>` + (t.b2 ? `<span class="ico b${t.broken2 ? " brk" : ""}">${iconOf(t.b2)}</span>` : "");
      h += `<button type="button" class="${cls.join(" ")}" data-tile="${i}" title="${t.road ? (t.ter === "water" ? "Bridge · " : "Street · ") : ""}${TER[t.ter].name}" style="background:${terBg(t.ter, P.kind)}">${street}${icons}${flag ? `<span class="flag">${flag}</span>` : ""}</button>`;
    });
    h += `</div><div class="weather ${weather}"></div>`;
    $("view").innerHTML = h;
  }

  function resColony() {
    const c = C(), m = dayMath();
    const chip = (ico, k, label) => {
      const v = c.res[k], d = m.d[k];
      const low = k !== "mat" && d < 0 && v + d * 3 <= 0;
      return `<span class="chip ${low ? "low" : ""}" title="${label}">${ico} ${Math.floor(v)} <small class="${d > 0 ? "up" : d < 0 ? "down" : ""}">${d ? sign(d) + "/day" : ""}</small></span>`;
    };
    $("res").innerHTML = chip("🫁", "oxygen", "Air") + chip("🍞", "food", "Food") + chip("💧", "water", "Water") + chip("🧱", "mat", "Metal") +
      `<span class="chip ${m.machines > m.power ? "low" : ""}" title="Power: what your solar panels make / what your machines need">${m.machines > m.power ? "🪫" : "⚡"} Power ${m.power}/${m.machines}${m.machines > m.power ? " <small class=\"down\">not enough!</small>" : ""}</span>` +
      `<span class="chip ${c.happy < 35 ? "low" : ""}" title="Happiness">${c.happy >= 70 ? "😄" : c.happy >= 45 ? "🙂" : "😟"} <span class="bar"><i style="width:${c.happy}%"></i></span></span>` +
      `<span class="chip" title="People">👥 ${c.people}/${m.capacity}${c.pods ? ` · 😴 ${c.pods}` : ""}</span>`;
    $("dayLabel").textContent = `🌍 ${c.name}`;
  }

  function sideColony() {
    const c = C(), P = c.planet, m = dayMath();
    let h = "";
    if (c.sel === null) {
      h += `<h2>🌍 ${c.name}</h2>`;
      h += `<div class="stats"><div>🫁 Air <b>${AIR[P.air]}</b></div><div>🌡️ Weather <b>${TEMP[m.temp]}</b></div><div>💧 Water <b>${WATER[P.water]}</b></div></div>`;
      if (c.event) h += `<p>⚠️ <b>${c.event.name}</b> for ${c.event.days} more day${c.event.days > 1 ? "s" : ""}!</p>`;
      if (m.need) h += `<p>${m.temp >= 3 ? "❄️ Coolers" : "🔥 Heaters"} needed: ${Math.min(count(m.temp >= 3 ? "cooler" : "heater"), m.need)}/${m.need}</p>`;
      const lost = c.tiles.reduce((n, t, i) => n + (onRoad(i) ? 0 : [t.b, t.b2].filter((b) => NEEDS_ROAD.includes(b)).length), 0);
      if (lost) h += `<p>🚧 ${lost} building${lost > 1 ? "s have" : " has"} no road${roadGrace() ? ` (build roads in the next ${c.roadGrace - S.day} days!)` : ", so nobody can get there"}. Build 🛣️ roads from the 🚀 ship!</p>`;
      if (m.machines > m.power) h += `<p style="background:rgba(255,80,80,0.25);border-radius:10px;padding:8px;color:#fff">🪫 <b>Not enough ⚡ power!</b> Your ${m.machines} machines (🚰 pumps, 🫧 air makers, 🪴 greenhouses, 🔥❄️, 🛡️, 📡) need ${m.machines} power, but your 🔆 solar panels only make ${m.power}. ${m.power === 0 ? "So they make <b>nothing at all</b>!" : `So they only work ${Math.round(m.ratio * 100)}% of the time.`}<br>👉 Build <b>${m.panelsNeeded} more 🔆 solar panel${m.panelsNeeded > 1 ? "s" : ""}</b> (each one makes ${m.perPanel} ⚡), or take down some machines you don't need.</p>`;
      if (!m.treesOk && count("trees")) h += `<p>🌳 It's too ${m.temp >= 4 ? "hot" : "cold"} for the oxygen trees to grow.</p>`;
      h += `<p>👆 Click a square to see what it is and what you can build there.</p>`;
      h += `<p style="font-size:13px">🟩 soft ground · ⬜ hard rock · 🟨 sand · 🌊 water · ⛰️ mountain · ${terIcon("forest", P.kind)} alien plants${P.kind === "ice" ? " · 🧊 ice" : ""}${P.kind === "lava" ? " · 🔥 lava" : ""}</p>`;
      if (c.tiles.some((t) => t.b === "ship")) h += `<button type="button" class="act" data-act="explore">🔭 Look for another home<small>${c.people >= 100 ? "Send explorers to find another planet" : S.towns && S.towns.length ? `Visit your other towns (a new home needs 100 people)` : `Needs 100 people (you have ${c.people})`}</small></button>`;
      if (count("radio")) h += `<button type="button" class="act" data-act="radio">📡 Call on the radio<small>${c.friends ? "Alien friends, " : ""}${S.towns && S.towns.length ? "your other towns, " : ""}space traders${c.friends || c.met ? "" : "... or maybe someone else is out there!"}</small></button>`;
      h += `<div class="goals"><b>🎯 Goals</b>${GOALS.map((g) => `<div class="${c.goals[g.id] ? "done" : ""}">${c.goals[g.id] ? "✅" : "⬜"} ${g.text}</div>`).join("")}</div>`;
    } else {
      const t0 = c.tiles[c.sel], t = sideView(c, t0);
      // A street square has 2 sides: pick which side you want to build on
      if (canTwo(t0)) {
        const names = SIDE_NAMES[roadDir(c.sel)];
        const what = (b) => (b ? (b === "ship" ? "🚀" : b === "pad" ? "🛬" : b === "alien" ? "🛸" : B[b].icon) : "empty");
        h += `<p style="margin:0">🛣️ The street goes through the middle. There's room for a building on each side!</p><div class="builds">` +
          [0, 1].map((s) => `<button type="button" class="act ${(c.slot || 0) === s ? "green" : "quiet"}" data-act="slot${s}">${names[s]}<small>${what(s ? t0.b2 : t0.b)}</small></button>`).join("") + `</div>`;
      }
      if (!t.b) {
        const T = TER[t.ter];
        h += `<h2>${terIcon(t.ter, P.kind) || { soil: "🌱", rock: "🪨", sand: "🏜️", ice: "🧊", platform: "🛟" }[t.ter]} ${T.name}</h2>`;
        h += `<p>${t.ter === "forest" ? T.desc.replace("🌿", terIcon("forest", P.kind)) : T.desc}</p>`;
        if (t.ter === "mountain") h += `<button type="button" class="act green" data-act="dig">⛏️ Dig it flat<small>The rocks give you +8 🧱 metal. Then it's hard rock ground.</small></button>`;
        if (t.ter === "forest") h += `<button type="button" class="act green" data-act="clear">🪓 Clear the alien plants<small>Some are yummy: +4 🍞 food. Then it's soft ground.</small></button>`;
        const ok = Object.keys(B).filter((k) => !whyNot(k, t));
        const no = Object.keys(B).filter((k) => whyNot(k, t));
        if (ok.length) {
          h += `<b>🔨 You can build here:</b><div class="builds">`;
          ok.forEach((k) => {
            const b = B[k];
            h += `<button type="button" class="act" data-build="${k}" title="${b.desc}" ${c.res.mat < b.cost ? "disabled" : ""}>${b.icon} ${b.name}<small>🧱 ${b.cost} · ${b.desc}</small></button>`;
          });
          h += `</div>`;
        }
        if (no.length && t.ter !== "lava") {
          const why = {};
          no.forEach((k) => { const r = whyNot(k, t); (why[r] = why[r] || []).push(B[k].icon); });
          h += `<p style="font-size:13px">🚫 ${Object.entries(why).map(([r, icons]) => `${icons.join("")}: ${r}`).join("<br>🚫 ")}</p>`;
        }
      } else if (t.b === "ship") {
        h += `<h2>🚀 Your spaceship</h2><p>It brought everyone here safely! It has beds for 60 people, and sleep pods for people who need a rest.</p>`;
        if (c.leak && c.leak.i === c.sel) h += `<button type="button" class="act green" data-act="fixleak">🔧 Fix the leak!</button>`;
        h += `<button type="button" class="act" data-act="explore">🔭 Look for another home<small>${c.people >= 100 ? "Send explorers to find another planet" : S.towns && S.towns.length ? `Visit your other towns (a new home needs 100 people)` : `Needs 100 people (you have ${c.people})`}</small></button>`;
      } else if (t.b === "pad") {
        h += `<h2>🛬 Landing pad</h2><p>The 🚀 ship is out exploring space! Fly it back here to visit.</p>`;
      } else if (t.b === "alien") {
        h += `<h2>🛸 ${alienName()} and the alien friends</h2><p>Your alien neighbors! They bring presents every few days. ${c.alienLove ? "Friendship: " + "💚".repeat(Math.min(5, Math.ceil(c.alienLove / 2))) : ""}</p>`;
        h += `<button type="button" class="act green" data-act="talk">💬 Talk with ${alienName()}</button>`;
        h += `<button type="button" class="act" data-act="hi">👋 Say hi</button>`;
        h += `<button type="button" class="act" data-act="trade1" ${c.res.mat < 10 ? "disabled" : ""}>🧱 10 → 🍞 12 alien fruit</button>`;
        h += `<button type="button" class="act" data-act="trade2" ${c.res.mat < 10 ? "disabled" : ""}>🧱 10 → 🫁 12 air bubbles</button>`;
        h += `<button type="button" class="act" data-act="trade3" ${c.res.food < 12 ? "disabled" : ""}>🍞 12 → 🧱 10 space metal</button>`;
      } else {
        const b = B[t.b];
        h += `<h2>${b.icon} ${b.name}</h2><p>${b.desc}</p>`;
        if (NEEDS_ROAD.includes(t.b)) h += t.path && !onRoad(c.sel, roadNet()) && false ? "" : t.path ? `<p>👣 It has a little footpath from before there were roads, so people can still get here.</p>` : onRoad(c.sel) ? `<p>✅ There's a road here, so people can walk to it!</p>`
          : `<p>🚧 <b>No road!</b> People can't get here, so it doesn't work${roadGrace() ? " (soon)" : ""}. Build 🛣️ roads from the 🚀 ship to it.</p>`;
        if (isShielded(c.sel)) h += `<p>🛡️ Safe inside a shield!</p>`;
        if (c.leak && c.leak.i === c.sel) h += `<button type="button" class="act green" data-act="fixleak">🔧 Fix the leak!</button>`;
        if (t.broken) h += `<p>💥 It's broken!</p><button type="button" class="act green" data-act="fix" ${c.res.mat < Math.ceil(b.cost / 2) ? "disabled" : ""}>🔧 Fix it<small>🧱 ${Math.ceil(b.cost / 2)}</small></button>`;
        else if (b.power && m.ratio < 1) h += `<p style="background:rgba(255,80,80,0.25);border-radius:10px;padding:8px;color:#fff">🪫 <b>${m.power === 0 ? "No power! This machine isn't working at all." : `Not enough power! It only works ${Math.round(m.ratio * 100)}% of the time.`}</b> It needs ⚡ from 🔆 solar panels. Build ${m.panelsNeeded} more solar panel${m.panelsNeeded > 1 ? "s" : ""}.</p>`;
        else if (b.power) h += `<p>⚡ It has power and works! 👍</p>`;
        // The radio tower: call people right from here!
        if (t.b === "radio") {
          const dead = t.broken || m.power === 0;
          h += `<button type="button" class="act green" data-act="radio" ${dead ? "disabled" : ""}>📡 Call on the radio<small>${dead ? (t.broken ? "Fix it first!" : "It needs ⚡ power first!") : `${c.friends ? "Alien friends, " : ""}${S.towns && S.towns.length ? "your other towns, " : ""}space traders${c.friends || c.met ? "" : "... or maybe someone else is out there!"}`}</small></button>`;
        }
        h += `<button type="button" class="act quiet" data-act="remove">🗑️ Take it down<small>Get 🧱 ${Math.floor(b.cost / 2)} back</small></button>`;
      }
      // Streets share the square with whatever is there
      if (t0.road) {
        h += `<p>🛣️ A ${t0.ter === "water" ? "bridge" : "street"} goes through here. ${roadNet().has(c.sel) ? "✅ It goes all the way to the 🚀 ship." : "🚧 It doesn't reach the 🚀 ship yet. Connect it!"}</p>`;
        h += `<button type="button" class="act quiet" data-act="unroad" ${t0.b2 ? "disabled" : ""}>🗑️ Remove the ${t0.ter === "water" ? "bridge" : "street"}${t0.b2 ? "<small>Take down the building on the other side first</small>" : ""}</button>`;
      } else if (t0.b && !whyNot("road", Object.assign({}, t0, { b: null }))) {
        h += `<button type="button" class="act" data-build="road" ${c.res.mat < B.road.cost ? "disabled" : ""}>🛣️ Add a street here<small>🧱 ${B.road.cost} · The ${t0.b === "ship" ? "ship" : t0.b === "pad" ? "landing pad" : t0.b === "alien" ? "alien house" : B[t0.b].name.toLowerCase()} moves to the side, and there's room for one more building!</small></button>`;
      }
      h += `<button type="button" class="act quiet" data-act="unsel">Close</button>`;
    }
    $("side").innerHTML = h;
  }

  // ---------- Drawing everything ----------
  function render() {
    if (!S) return;
    if (S.phase === "space") {
      resSpace();
      if (S.view === "system" && S.at >= 0) drawSystem(); else { S.view = "map"; drawMap(); }
      sideSpace();
    } else {
      resColony(); drawColony(); sideColony();
    }
  }

  // ---------- Clicks ----------
  $("view").addEventListener("click", (e) => {
    if (!S || busy) return;
    const star = e.target.closest("[data-star]");
    const planet = e.target.closest("[data-planet]");
    const tile = e.target.closest("[data-tile]");
    const act = e.target.closest("[data-act]");
    if (act) { doAct(act.dataset.act); return; }
    if (star) {
      const id = +star.dataset.star;
      sound("click");
      if (id === S.at) { S.view = "system"; S.selPlanet = null; } else S.sel = id;
      render();
    } else if (planet) {
      sound("click"); S.selPlanet = +planet.dataset.planet; render();
    } else if (tile) {
      const c = C(), i = +tile.dataset.tile;
      if (c.leak && c.leak.i === i) { fixLeak(); return; }
      sound("click"); c.sel = c.sel === i ? null : i; c.slot = 0; render();
    }
  });
  $("side").addEventListener("click", (e) => {
    if (!S || busy) return;
    const b = e.target.closest("[data-build]");
    const act = e.target.closest("[data-act]");
    if (b) build(b.dataset.build);
    else if (act) doAct(act.dataset.act);
  });

  function fixLeak() {
    const c = C();
    c.leak = null; sound("ding"); say("🔧 Fixed it! No more leak. 😅");
    floatText("🔧✨", 50, 50); save(); render();
  }
  function build(key) {
    const c = C(), b = B[key], t = c.tiles[c.sel];
    if (!t) return;
    const [K] = SLOTS[(canTwo(t) && c.slot) || 0];
    if (whyNot(key, key === "road" || key === "platform" ? t : sideView(c, t)) || c.res.mat < b.cost) return;
    c.res.mat -= b.cost;
    sound("build");
    if (K === "b2") {
      t.b2 = key; t.broken2 = false;
      say(`${b.icon} You built a ${b.name} on the other side of the street!`);
      c.sel = null; c.slot = 0;
      checkGoals(dayMath()); save(); render(); return;
    }
    if (key === "road") {
      t.road = true;
      say(t.ter === "water" ? "🌉 You built a bridge!" : "🛣️ You built a street!");
      checkGoals(dayMath()); render(); save(); return;
    }
    if (key === "platform") {
      t.ter = "platform";
      say("🛟 You built a floating platform! Now you can build on it.");
      render(); save(); return; // keep it picked, so you can build on it right away
    }
    t.b = key; t.path = false;
    { const m = dayMath(); say(b.power && m.machines > m.power ? `${b.icon} You built a ${b.name}! 🪫 But it needs ⚡ power! Build 🔆 solar panels (you need ${m.panelsNeeded} more).` : `${b.icon} You built a ${b.name}!`); }
    c.sel = null;
    checkGoals(dayMath());
    save(); render();
  }
  function doAct(a) {
    const c = S.colony;
    if (a === "map") { S.view = "map"; S.selPlanet = null; render(); }
    else if (a === "system") { S.view = "system"; S.selPlanet = null; render(); }
    else if (a === "unsel") { if (S.phase === "colony") c.sel = null; else S.sel = null; render(); }
    else if (a === "unplanet") { S.selPlanet = null; render(); }
    else if (a === "fly") fly(S.sel, false);
    else if (a === "drift") fly(S.sel, true);
    else if (a === "scan") scan();
    else if (a === "gather") gather();
    else if (a === "land") landAsk();
    else if (a === "gohome") goHome();
    else if (a === "talk") talkAliens([], false);
    else if (a === "unroad") { const t = c.tiles[c.sel]; t.road = false; c.res.mat += 1; save(); render(); }
    else if (a === "explore") exploreAsk();
    else if (a === "radio") callRadio();
    else if (a === "fixleak") fixLeak();
    else if (a === "dig" || a === "clear") {
      const t = c.tiles[c.sel];
      if (a === "dig" && t.ter === "mountain") { t.ter = "rock"; c.res.mat += 8; sound("boom"); say("⛏️ Clink clank! You dug the mountain flat. +8 🧱 metal"); }
      if (a === "clear" && t.ter === "forest") { t.ter = "soil"; c.res.food += 4; sound("build"); say("🪓 Chop chop! The alien plants are cleared. +4 🍞 food"); }
      save(); render();
    }
    else if (a === "slot0" || a === "slot1") { c.slot = a === "slot1" ? 1 : 0; sound("click"); render(); }
    else if (a === "fix") {
      const t = c.tiles[c.sel], [K, BK] = SLOTS[(canTwo(t) && c.slot) || 0], cost = Math.ceil(B[t[K]].cost / 2);
      if (c.res.mat < cost) return;
      c.res.mat -= cost; t[BK] = false; sound("build"); say(`🔧 The ${B[t[K]].name} works again!`); save(); render();
    } else if (a === "remove") {
      const t = c.tiles[c.sel], [K, BK] = SLOTS[(canTwo(t) && c.slot) || 0];
      c.res.mat += Math.floor(B[t[K]].cost / 2); t[K] = null; t[BK] = false;
      if (K === "b") t.path = false;
      c.sel = null; c.slot = 0; save(); render();
    } else if (a === "hi") {
      sound("click");
      say(pick(["👽 Hello, friend! 💚", "👽 Do you want to play space tag? 🏃", "👽 Your Earth food is SO yummy!", "👽 Blip blop! That means hi! 👋", "👽 I like your little houses! 🏠", "👽 Look, a shooting star! 🌠"]));
    } else if (a === "trade1" || a === "trade2" || a === "trade3") {
      const r = c.res;
      if (a === "trade1" && r.mat >= 10) { r.mat -= 10; r.food += 12; }
      if (a === "trade2" && r.mat >= 10) { r.mat -= 10; r.oxygen += 12; }
      if (a === "trade3" && r.food >= 12) { r.food -= 12; r.mat += 10; }
      sound("build"); save(); render();
    }
  }

  // ---------- Help, sound, start ----------
  $("helpBtn").addEventListener("click", () => {
    if (!S || S.phase === "space") {
      popup({ art: "🚀📖", title: "How to play", html: `<ul>
        <li>🗺️ <b>Star map</b>: click a star, then 🚀 fly there. Flying uses ⛽ fuel, and every day uses 🫁 oxygen and 🍞 food.</li>
        <li>🪐 At a star, click a planet. 🛰️ <b>Scan</b> it to see its air, weather, water, life and disasters. The ⭐ stars show how nice it is to live there.</li>
        <li>🧺 <b>Gather</b> from planets: 🌫️ gas giants give fuel, 🧊 ice gives oxygen, green and blue planets give food, rocky planets fix the ship.</li>
        <li>⛵ Out of fuel? Drift slowly with the solar sails to a star nearby.</li>
        <li>🌍 The best planets are far away. When you find a good one, 🛬 <b>land</b> and start your new life!</li></ul>` });
    } else {
      popup({ art: "🌍📖", title: "How to play", html: `<ul>
        <li>Every square is a real place: 🌱 soft ground, 🪨 hard rock, 🏜️ sand, 🧊 ice, 🌊 water, ⛰️ mountains and 🌿 alien plants. Click one to see what can go there.</li>
        <li>🌾 Farms and 🌳 trees only grow on soft ground (🪴 greenhouses work anywhere). Nothing goes on water except 🚰 pumps and 🛟 floating platforms. ⛏️ Dig mountains flat and 🪓 clear alien plants before you build.</li>
        <li>Buildings cost 🧱 metal. ⛏️ Mines get more metal.</li>
        <li>🛣️ People walk on roads! Build roads from the 🚀 ship to 🏠 houses, 🎡 parks, 🏫 schools and the 🏥 hospital, or they don't work (🚧). A road on water is a bridge.</li>
        <li>Every day, people need 🫁 air, 🍞 food and 💧 water. The little numbers show how much you get (green) or lose (red) each day.</li>
        <li>Machines (🫧 🚰 🔥 ❄️ 🛡️ 📡) need ⚡ power from 🔆 solar panels.</li>
        <li>🏠 Houses give beds. 🎡 parks and 🏫 schools make everyone happy. Happy people have babies 👶!</li>
        <li>Disasters: 🌪️ storms, 🌍 earthquakes, 🌋 volcanoes, ☄️ meteors, ☀️ the sun getting too hot, 🥶 big freezes and 💨 leaks. 🛡️ Shield towers protect the squares around them. Click 💥 broken buildings to fix them.</li>
        <li>👽 Be nice to aliens and they'll be your friends! Click their 🛸 house to 💬 talk with them: ask how they are, about their planet, for a joke, to play a game, or for help.</li>
        <li>📡 A radio tower can call your alien friends, your other towns (and send them a supply rocket 🚀📦), or space traders.</li>
        <li>🔭 With 100 people or more, click the 🚀 ship to send explorers to find <b>another home</b> and start a new town. Your town waits for you. Fly back to its 🏠 star to visit.</li>
        <li>💚 Very good planets (⭐⭐⭐⭐⭐), like Earth, have very few disasters.</li></ul>` });
    }
  });
  $("soundBtn").addEventListener("click", () => { soundOn = !soundOn; $("soundBtn").textContent = soundOn ? "🔊" : "🔇"; });

  if (load()) $("continueBtn").hidden = false;
  $("continueBtn").addEventListener("click", () => { S = load(); if (S.colony) upgradeColony(S.colony); $("startScreen").hidden = true; render(); });
  $("newGameBtn").addEventListener("click", () => {
    newGame(); $("startScreen").hidden = true; sound("whoosh"); render();
    say("🚀 Blast off! Click a star to fly there.");
  });
  setInterval(colonyTick, 250);

  // ---------- Little people walking on the streets ----------
  const placeAt = (el, i) => { el.style.left = ((i % COLS) + 0.5) / COLS * 100 + "%"; el.style.top = (Math.floor(i / COLS) + 0.5) / ROWS * 100 + "%"; }; // in the middle of the street
  function spawnWalker() {
    if (!S || S.phase !== "colony" || popOpen || document.hidden) return;
    const c = C(), box = document.querySelector("#view .tiles");
    const roads = [...roadNet()].filter((i) => c.tiles[i].road);
    if (!box || !roads.length || box.querySelectorAll(".walker").length >= Math.min(8, 1 + Math.floor(roads.length / 2))) return;
    const el = document.createElement("span");
    el.className = "walker";
    el.textContent = pick(c.planet.air === 0 ? ["🧑‍🚀", "👩‍🚀", "👨‍🚀"] : ["🚶", "🚶‍♀️", "🏃", "🏃‍♀️", "🧒", "👫", "🐕", "🛴"]);
    let at = pick(roads), prev = -1, steps = rint(3, 8);
    placeAt(el, at);
    box.appendChild(el);
    const step = () => {
      if (!el.isConnected) return;
      const next = nbrs(at).filter((j) => c.tiles[j].road && j !== prev);
      if (steps-- <= 0 || !next.length) { el.classList.add("bye"); setTimeout(() => el.remove(), 600); return; }
      const j = pick(next);
      el.classList.toggle("left", j % COLS < at % COLS);
      prev = at; at = j; placeAt(el, at);
      setTimeout(step, 950);
    };
    setTimeout(step, 200);
  }
  setInterval(spawnWalker, 1200);
})();
