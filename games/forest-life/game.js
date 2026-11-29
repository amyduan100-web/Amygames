// Forest Life: live in the wild forest. Find food, build a camp, make animal friends,
// and watch out for wolves and bears!
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = "amygames.forestLife.save";
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Time: 1 real second = 1 game minute ----------
  const WAKE_UP = 7 * 60;
  const DUSK = 19 * 60;
  const NIGHT = 21 * 60;
  const LATE = 24 * 60;          // after midnight you get sleepy really fast
  const SPEED = 16;              // how fast you walk (screen-widths % per second)
  // The forest is 3 screens wide and 3 screens tall. You only see the part around you!
  // Positions go from 0 to 300 (100 = one screen).
  const WORLD = 300;
  const RIVER = { x0: 240, x1: 262 };
  const CAMP = { x: 120, y: 170 };

  // ---------- The forest (the same forest every time) ----------
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const placed = [];
  function findSpot(minGap, opts = {}) {
    for (let tries = 0; tries < 400; tries++) {
      const x = opts.river ? RIVER.x1 + 6 + rnd() * (WORLD - RIVER.x1 - 10) : 5 + rnd() * (RIVER.x0 - 12);
      const y = 6 + rnd() * (WORLD - 12);
      if (Math.hypot(x - CAMP.x, y - CAMP.y) < 40) continue; // keep the (big) camp clear
      if (placed.some((p) => Math.hypot(p[0] - x, p[1] - y) < minGap)) continue;
      placed.push([x, y]);
      return [x, y];
    }
    return [5 + rnd() * 200, 6 + rnd() * 280];
  }
  const many = (n, gap, opts) => Array.from({ length: n }, () => findSpot(gap, opts));
  const TREES = [...many(62, 10), ...many(8, 10, { river: true })];
  // Not too much food or stones, so it feels like a real forest
  const APPLE_TREES = [...many(2, 12), ...many(1, 12, { river: true })];
  const BUSHES = [...many(6, 9), ...many(1, 9, { river: true })];
  const ROCKS = [...many(5, 9), ...many(1, 9, { river: true })];
  const MUSHROOM_SPOTS = many(10, 8);

  // ---------- Animals ----------
  // food: what they like to eat (to become friends). meat: how much meat if hunted.
  const ANIMALS = {
    rabbit: { icon: "🐇", name: "rabbit", speed: 6, hp: 1, meat: 1, likes: ["berries", "apples"] },
    squirrel: { icon: "🐿️", name: "squirrel", speed: 7, hp: 1, meat: 1, likes: ["berries", "apples"] },
    deer: { icon: "🦌", name: "deer", speed: 5, hp: 2, meat: 3, likes: ["apples", "berries"], fighter: true }, // big friends fight for you!
    duck: { icon: "🦆", name: "duck", speed: 4, hp: 1, meat: 1, likes: ["berries"], river: true },
    // Big, friendly animals. They fight monsters for you! (power = how hard they hit)
    horse: { icon: "🐴", name: "wild horse", speed: 7, hp: 3, meat: 4, likes: ["apples"], fighter: true, power: 1 },
    bison: { icon: "🦬", name: "bison", speed: 5, hp: 4, meat: 6, likes: ["berries", "apples"], fighter: true, power: 2 },
    wolf: { icon: "🐺", name: "wolf", speed: 11, hp: 3, meat: 2, danger: true, bite: 10 },
    bear: { icon: "🐻", name: "bear", speed: 8, hp: 6, meat: 5, danger: true, bite: 20 },
    boar: { icon: "🐗", name: "wild boar", speed: 12, hp: 4, meat: 3, danger: true, bite: 12 },
    snake: { icon: "🐍", name: "snake", speed: 6, hp: 2, meat: 1, danger: true, bite: 8 },
  };
  const FRIENDLY = ["rabbit", "squirrel", "deer", "duck", "horse", "bison"];
  // Little animals are common, big ones are rarer
  const FRIENDLY_SPAWN = ["rabbit", "rabbit", "squirrel", "squirrel", "deer", "deer", "duck", "horse", "bison"];
  const MAX_FRIENDS = 4;
  const TANK_MAX = 12; // cups of water in the water tank

  // ---------- Things in your bag ----------
  const ITEMS = {
    wood: { icon: "🪵", name: "Wood" },
    stone: { icon: "🪨", name: "Stones" },
    berries: { icon: "🍓", name: "Berries", eat: 10 },
    apples: { icon: "🍎", name: "Apples", eat: 15 },
    mushrooms: { icon: "🍄", name: "Mushrooms", eat: 8 },
    meat: { icon: "🥩", name: "Raw meat", raw: true },
    fish: { icon: "🐟", name: "Raw fish", raw: true },
    cookedMeat: { icon: "🍖", name: "Cooked meat", eat: 45 },
    cookedFish: { icon: "🍢", name: "Grilled fish", eat: 35 },
    bucketWater: { icon: "🪣", name: "Bucket of water", drink: 60 },
  };
  // Things you can build
  const BUILDS = [
    { id: "campfire", icon: "🔥", name: "Campfire", cost: { wood: 4, stone: 3 }, desc: "Cook meat and fish, and stay warm. Wolves are scared of fire!" },
    { id: "rod", icon: "🎣", name: "Fishing rod", cost: { wood: 2 }, desc: "Catch fish in the river." },
    { id: "bucket", icon: "🪣", name: "Bucket", cost: { wood: 3 }, desc: "Fill it with water at the river and carry it back to camp to drink later." },
    { id: "spear", icon: "🔱", name: "Spear", cost: { wood: 3, stone: 2 }, desc: "Fight wolves and bears much better (2× damage)." },
    { id: "tent", icon: "⛺", name: "Big tent", cost: { wood: 8 }, desc: "A big tent over your whole camp, with a bed inside. You wake up with full energy." },
    { id: "tank", icon: "🛢️", name: "Water tank", cost: { wood: 4, stone: 2 }, desc: "Pour your bucket in, then get a cup of water anytime." },
    { id: "cabin", icon: "🛖", name: "Log cabin", cost: { wood: 25, stone: 12 }, desc: "A real house over your whole camp! Monsters can't get you inside." },
  ];

  // ---------- Game state ----------
  let s = null;
  function freshState() {
    return { v: 1, day: 1, time: WAKE_UP, health: 100, food: 80, water: 80, energy: 100,
      bag: { wood: 0, stone: 0, berries: 2, apples: 0, mushrooms: 0, meat: 0, fish: 0, cookedMeat: 0, cookedFish: 0 },
      chest: {},
      built: {}, friends: [], x: CAMP.x + 6, y: CAMP.y - 4 };
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* no saving */ } }
  function load() { try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return d && d.v === 1 ? d : null; } catch (e) { return null; } }

  let playing = false, asleep = false;
  let walking = null;      // { x, y, target (an animal), then }
  let spots = [];          // trees, bushes, rocks... { kind, x, y, left, el }
  let animals = [];        // { type, x, y, hp, friend, el, tx, ty, wait, biteCd }
  let nextId = 1;
  let spawnTimer = 20;
  let sleepyWarned = 0;
  let hurtCd = 0, lateWarned = false, duskWarned = false, hungryWarned = false, thirstyWarned = false;

  const forest = $("forest");   // the little window you look through
  let world, miniEl, miniMe, miniDots; // the big forest inside it, and the little map
  let meEl, goalEl, darkEl;
  const P = (v) => `${(v / WORLD) * 100}%`; // a forest position → a place in the big forest picture
  // The window follows you around the forest
  function moveCamera() {
    const cx = clamp(s.x - 50, 0, WORLD - 100), cy = clamp(s.y - 50, 0, WORLD - 100);
    world.style.transform = `translate(${-(cx / WORLD) * 100}%, ${-(cy / WORLD) * 100}%)`;
    // the dark night has a little circle of light around you
    const px = s.x - cx, py = s.y - cy;
    darkEl.style.background = `radial-gradient(ellipse 30% 36% at ${px}% ${py}%, rgba(8,12,40,0) 0%, rgba(8,12,40,0.6) 55%, rgba(4,6,25,0.88) 100%)`;
    miniMe.style.left = P(s.x);
    miniMe.style.top = P(s.y);
    const view = miniEl.querySelector(".view");
    view.style.left = P(cx);
    view.style.top = P(cy);
  }
  function drawMiniDots() {
    miniDots.innerHTML = animals.filter((a) => ANIMALS[a.type].danger || a.friend)
      .map((a) => `<i class="${a.friend ? "fr" : "bad"}" style="left:${P(a.x)};top:${P(a.y)}"></i>`).join("");
  }

  // ---------- Drawing ----------
  function say(t) { const m = $("msg"); if (m.dataset.t !== t) { m.dataset.t = t; m.textContent = t; } }
  function setText(id, t) { const el = $(id); t = String(t); if (el.dataset.t !== t) { el.dataset.t = t; el.textContent = t; } }
  function floatText(text, at) {
    const f = document.createElement("div");
    f.className = "float";
    f.textContent = text;
    f.style.left = P(at.x);
    f.style.top = P(at.y - 4);
    world.appendChild(f);
    setTimeout(() => f.remove(), 1400);
  }
  function setBar(name, v) {
    const bar = $(`bar${name}`);
    bar.style.width = `${clamp(v, 0, 100)}%`;
    bar.style.background = v > 50 ? "var(--good)" : v > 25 ? "var(--gold)" : "var(--bad)";
    $(`need${name}`).classList.toggle("low", v <= 25);
  }
  function clockText(t) {
    const h = Math.floor(t / 60) % 24, m = Math.floor(t % 60);
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
  }
  const isNight = () => s.time >= NIGHT;
  function renderHud() {
    setText("dayLabel", `Day ${s.day}`);
    setText("clock", `${isNight() ? "🌙" : s.time >= DUSK ? "🌇" : "☀️"} ${clockText(s.time)}`);
    setBar("Health", s.health);
    setBar("Food", s.food);
    setBar("Water", s.water);
    setBar("Energy", s.energy);
    const f = s.friends.length ? s.friends.map((fd) => ANIMALS[fd.type].icon + " " + friendName(fd) + (fd.hunger < 30 ? "🍓❓" : "")).join(" ") : "none yet";
    setText("friendsLabel", `💛 Friends: ${f}`);
    setText("bagBtn", `🎒 Bag ${bagCount()}/${BAG_MAX}`);
    // It gets darker in the evening, and really dark at night (you can only see around you)
    const dark = s.time >= NIGHT ? "1" : s.time >= DUSK ? "0.5" : "0";
    if (darkEl && darkEl.style.opacity !== dark) darkEl.style.opacity = dark;
  }

  // ---------- Building the forest ----------
  function makeThing(kind, x, y, icon, label, big) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "thing" + (big ? " big" : "");
    b.style.left = P(x);
    b.style.top = P(y);
    b.innerHTML = `${icon}${label ? `<small>${label}</small>` : ""}`;
    const spot = { kind, x, y, el: b, left: 0 };
    b.addEventListener("click", (e) => { e.stopPropagation(); clickSpot(spot); });
    world.appendChild(b);
    spots.push(spot);
    return spot;
  }
  function buildForest() {
    forest.innerHTML = "";
    world = document.createElement("div");
    world.className = "world";
    world.innerHTML = `<div class="river" style="left:${P(RIVER.x0)};width:${P(RIVER.x1 - RIVER.x0)}"></div>
      <div class="camp-ground" style="left:${P(CAMP.x)};top:${P(CAMP.y)}"></div>`;
    forest.appendChild(world);
    darkEl = document.createElement("div");
    darkEl.className = "dark";
    darkEl.innerHTML = '<span class="moon">🌙</span>';
    forest.appendChild(darkEl);
    // The little map in the corner
    miniEl = document.createElement("div");
    miniEl.className = "minimap";
    miniEl.innerHTML = `<div class="river" style="left:${P(RIVER.x0)};width:${P(RIVER.x1 - RIVER.x0)}"></div>
      <span class="camp" style="left:${P(CAMP.x)};top:${P(CAMP.y)}">🏕️</span><div class="view"></div><div class="dots"></div><b class="me-dot"></b>`;
    forest.appendChild(miniEl);
    miniMe = miniEl.querySelector(".me-dot");
    miniDots = miniEl.querySelector(".dots");
    spots = [];
    TREES.forEach(([x, y]) => { const t = makeThing("tree", x, y, pick(["🌲", "🌳", "🌲"]), "", true); t.left = 1; });
    APPLE_TREES.forEach(([x, y]) => { const t = makeThing("apple", x, y, "🌳", "Apple tree", true); t.left = 1; });
    BUSHES.forEach(([x, y]) => { const t = makeThing("bush", x, y, "🌿", "Berries"); t.left = 1; });
    ROCKS.forEach(([x, y]) => { const t = makeThing("rock", x, y, "🪨", ""); t.left = 1; });
    MUSHROOM_SPOTS.forEach(([x, y]) => { const t = makeThing("mushroom", x, y, "🍄", ""); t.left = Math.random() < 0.25 ? 1 : 0; });
    renderCamp();
    renderSpots();
    goalEl = document.createElement("div");
    goalEl.className = "goal";
    goalEl.textContent = "📍";
    goalEl.hidden = true;
    world.appendChild(goalEl);
    meEl = document.createElement("div");
    meEl.className = "me";
    meEl.textContent = "🧒";
    world.appendChild(meEl);
    animals = [];
    for (const t of FRIENDLY) spawnAnimal(t);
    for (let i = 0; i < 8; i++) spawnAnimal(pick(FRIENDLY_SPAWN));
    // a couple of animals close to camp, so you meet someone right away
    spawnAnimal("rabbit", { x: CAMP.x + 22, y: CAMP.y - 12 });
    spawnAnimal("squirrel", { x: CAMP.x - 20, y: CAMP.y - 18 });
    // Your friends come back with you
    for (const fd of s.friends) { const a = spawnAnimal(fd.type, { x: s.x + 4, y: s.y + 3 }); makeFriend(a, fd); }
    renderMe();
  }
  // The camp. Once you have a tent (or a log cabin), it covers the whole camp,
  // with your bed, chest, crafting table and water tank inside. The campfire stays outside.
  const hasHome = () => !!(s.built.tent || s.built.cabin);
  function campPos(what) {
    const L = hasHome()
      ? { table: [0, 13], chest: [-15, 9], bed: [15, 9], tank: [0, -3], fire: [0, 34] }
      : { table: [17, 9], chest: [-18, 2], bed: null, tank: [-6, -14], fire: [0, 6] };
    const p = L[what];
    return p ? { x: CAMP.x + p[0], y: CAMP.y + p[1] } : null;
  }
  let shelterEl = null;
  function renderCamp() {
    spots.filter((p) => p.kind.startsWith("camp")).forEach((p) => p.el.remove());
    spots = spots.filter((p) => !p.kind.startsWith("camp"));
    if (shelterEl) shelterEl.remove();
    shelterEl = null;
    if (hasHome()) {
      shelterEl = document.createElement("div");
      shelterEl.className = "shelter " + (s.built.cabin ? "cabin" : "tent");
      shelterEl.style.left = P(CAMP.x);
      shelterEl.style.top = P(CAMP.y);
      shelterEl.innerHTML = `<span class="sign">${s.built.cabin ? "🛖 My log cabin" : "⛺ My tent"}</span>`;
      world.insertBefore(shelterEl, world.children[2] || null);
    }
    const at = (w) => campPos(w);
    makeThing("camp-table", at("table").x, at("table").y, "🛠️", "Crafting table");
    makeThing("camp-chest", at("chest").x, at("chest").y, "🧰", "Chest");
    if (hasHome()) makeThing("camp-bed", at("bed").x, at("bed").y, "🛏️", "Bed");
    if (s.built.tank) makeThing("camp-tank", at("tank").x, at("tank").y, "🛢️", `Water tank (${s.tank || 0} cups)`);
    if (s.built.campfire) makeThing("camp-fire", at("fire").x, at("fire").y, "🔥", "Campfire", true);
  }
  function renderSpots() {
    for (const p of spots) {
      if (p.kind === "apple") p.el.querySelector("small").textContent = p.left ? `🍎×${p.left}` : "No apples";
      if (p.kind === "bush") p.el.querySelector("small").textContent = p.left ? `🍓×${p.left}` : "Empty";
      if (p.kind === "mushroom") p.el.hidden = !p.left;
      if (p.kind === "tree" || p.kind === "rock") p.el.classList.toggle("empty", !p.left);
      if (p.kind === "apple" || p.kind === "bush") p.el.classList.toggle("empty", !p.left);
    }
  }
  function renderMe() {
    meEl.style.left = P(s.x);
    meEl.style.top = P(s.y);
    meEl.classList.toggle("sleeping", asleep);
    moveCamera();
  }

  // ---------- Animals ----------
  function randomSpot(type) {
    const y = 8 + Math.random() * (WORLD - 16);
    if (ANIMALS[type].river) {
      // Ducks mostly swim, but sometimes they waddle out onto the riverbank
      if (Math.random() < 0.3) return { x: Math.random() < 0.5 ? RIVER.x0 - 3 - Math.random() * 9 : RIVER.x1 + 3 + Math.random() * 9, y };
      return { x: RIVER.x0 + 2 + Math.random() * (RIVER.x1 - RIVER.x0 - 4), y };
    }
    // most of the forest is on this side of the river, a little bit on the other side
    if (Math.random() < 0.15) return { x: RIVER.x1 + 5 + Math.random() * (WORLD - RIVER.x1 - 9), y };
    return { x: 5 + Math.random() * (RIVER.x0 - 10), y };
  }
  function spawnAnimal(type, at) {
    const def = ANIMALS[type];
    const p = at || randomSpot(type);
    const el = document.createElement("button");
    el.type = "button";
    el.className = "animal" + (def.danger ? " danger" : "") + (["horse", "bison", "bear"].includes(type) ? " big" : "");
    const a = { id: nextId++, type, x: p.x, y: p.y, hp: def.hp, friend: false, el, tx: p.x, ty: p.y, wait: Math.random() * 3, biteCd: 0, flee: 0 };
    el.addEventListener("click", (e) => { e.stopPropagation(); clickAnimal(a); });
    world.appendChild(el);
    animals.push(a);
    drawAnimal(a);
    return a;
  }
  function drawAnimal(a) {
    const def = ANIMALS[a.type];
    const tag = !a.friend ? "" : `<span class="tag">${a.mode === "fight" ? "💪" : a.mode === "alert" ? "⚠️" : a.mode === "nudge" ? "🍓❓" : a.mode === "lead" || a.mode === "come" ? "❗" : "💛"}</span><span class="pet-name">${a.fd ? friendName(a.fd) : ""}</span>`;
    const hp = def.danger && a.hp < def.hp ? `<span class="hp"><i style="width:${(a.hp / def.hp) * 100}%"></i></span>` : "";
    const html = `${def.icon}${tag}${hp}`;
    if (a.el.dataset.h !== html) { a.el.dataset.h = html; a.el.innerHTML = html; }
    a.el.style.left = P(a.x);
    a.el.style.top = P(a.y);
  }
  function removeAnimal(a) {
    a.el.remove();
    animals = animals.filter((b) => b !== a);
  }
  // Only your friends can come inside your tent or cabin. Everyone else bumps into the wall!
  const HOME_W = 28, HOME_H = 25; // half the size of the tent/cabin
  function insideHome(p) {
    const dx = (p.x - CAMP.x) / HOME_W, dy = (p.y - CAMP.y) / HOME_H;
    return dx * dx + dy * dy < 1;
  }
  function keepOutOfHome(a) {
    if (a.friend || !hasHome() || !insideHome(a)) return;
    const dx = (a.x - CAMP.x) / HOME_W, dy = (a.y - CAMP.y) / HOME_H;
    const d = Math.hypot(dx, dy) || 0.01;
    a.x = CAMP.x + (dx / d) * HOME_W * 1.02;
    a.y = CAMP.y + (dy / d) * HOME_H * 1.02;
  }
  function safeInCabin() { return !!s.built.cabin && dist(s, CAMP) < 26; } // inside your cabin
  function nearFire() { return !!s.built.campfire && dist(s, campPos("fire")) < 16; }
  let dangerNear = null, alertSaid = false;
  function stepAnimals(dt) {
    // Is a wolf or bear close to you? (your friends will warn you)
    dangerNear = animals.find((d) => ANIMALS[d.type].danger && dist(d, s) < 45) || null;
    if (!dangerNear) alertSaid = false;
    for (const a of [...animals]) {
      const def = ANIMALS[a.type];
      let sp = def.speed;
      if (a.friend) {
        sp = stepFriend(a, dt);
      } else if (def.danger) {
        // Wolves and bears chase you! But they're scared of fire, and can't get into the cabin.
        const range = isNight() ? 60 : 32;
        const scared = nearFire() || safeInCabin() || asleep || (hasHome() && insideHome(s)); // they can't reach you inside
        if (a.flee > 0) {
          a.flee -= dt;
          a.tx = a.x + (a.x - s.x); a.ty = a.y + (a.y - s.y);
        } else if (!scared && dist(a, s) < range) {
          a.tx = s.x; a.ty = s.y;
        } else {
          wander(a, dt);
        }
        a.biteCd -= dt;
        if (!scared && a.flee <= 0 && dist(a, s) < 4.5 && a.biteCd <= 0) {
          a.biteCd = 1.3;
          hurt(def.bite, `${def.icon} The ${def.name} bites you! Ouch!`);
        }
      } else {
        // Little wild animals run away if you come close too fast... but not too far
        if (a.flee > 0) { a.flee -= dt; sp *= 1.8; } else wander(a, dt);
      }
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
      if (d > 0.5) {
        const step = Math.min(d, sp * dt);
        a.x += (dx / d) * step;
        a.y += (dy / d) * step;
        a.el.classList.toggle("right", dx > 0);
      }
      if (def.river && !a.friend) a.x = clamp(a.x, RIVER.x0 - 13, RIVER.x1 + 13); // wild ducks stay near the river
      else if (!def.danger && !a.friend) {
        // little animals stay on their side of the river
        if (a.x < RIVER.x0 + 5) a.x = clamp(a.x, 2, RIVER.x0 - 2); else a.x = clamp(a.x, RIVER.x1 + 2, WORLD - 3);
      } else a.x = clamp(a.x, 2, WORLD - 3);
      a.y = clamp(a.y, 4, WORLD - 4);
      keepOutOfHome(a);
      drawAnimal(a);
    }
  }
  // ---------- Friends help you, and tell you when they're hungry ----------
  // What each friend is good at finding
  const FINDS = { squirrel: ["apple", "bush", "mushroom"], rabbit: ["bush", "mushroom"], deer: ["apple", "bush", "rock"], duck: ["bush", "mushroom"], horse: ["apple", "bush"], bison: ["rock", "tree"] };
  function makeFriend(a, fd) {
    a.friend = true;
    a.fd = fd;
    a.mode = "roam";
    a.modeT = 25 + Math.random() * 25;
  }
  // Friends walk around the forest on their own. They only come to you when they found something,
  // when they're hungry, or when there's danger.
  function stepFriend(a, dt) {
    const def = ANIMALS[a.type], fd = a.fd;
    const i = s.friends.indexOf(fd);
    fd.hunger = Math.max(0, fd.hunger - dt * (100 / 900)); // a friend gets hungry in about 10 minutes
    // Danger nearby! Friends that are close run around and around you to warn you
    // Still fighting a monster? Keep going until it's beaten (or runs far away)
    if (a.mode === "fight" && a.fightTarget && animals.includes(a.fightTarget) && dist(a.fightTarget, s) < 90) return friendFights(a, a.fightTarget, dt);
    if (dangerNear && !asleep && dist(a, s) < 70) {
      // Big friends (like deer) sometimes charge at the monster and fight it for you!
      if (def.fighter) {
        if (a.willFight === undefined) a.willFight = Math.random() < 0.65;
        if (a.willFight) return friendFights(a, dangerNear, dt);
      }
      a.mode = "alert";
      a.spin = (a.spin === undefined ? i * 1.6 : a.spin) + dt * 3.5;
      a.tx = s.x + Math.cos(a.spin) * 7;
      a.ty = s.y + Math.sin(a.spin) * 5;
      if (!alertSaid) {
        alertSaid = true;
        say(`${s.friends.map((f) => ANIMALS[f.type].icon).join("")} Your friends are running around and around you! Danger is nearby! Watch out for ${ANIMALS[dangerNear.type].icon}!`);
      }
      return 34;
    }
    a.willFight = undefined; // (next time danger comes, it decides again)
    if (a.mode === "alert" || a.mode === "fight") { a.mode = "roam"; a.modeT = 25; }
    // Hungry: come right up to you and nudge you
    if (fd.hunger < 30) {
      a.mode = "nudge";
      a.tx = s.x + 2.5; a.ty = s.y + 1.5;
      a.nudgeT = (a.nudgeT || 0) - dt;
      if (dist(a, s) < 4 && a.nudgeT <= 0) { a.nudgeT = 5; nudge(a); }
      return 20;
    }
    if (a.mode === "nudge") { a.mode = "roam"; a.modeT = 25; }
    // You called it: it comes to see you
    if (a.mode === "visit") {
      a.tx = s.x + 3; a.ty = s.y + 2;
      if (dist(a, s) < 6) { a.mode = "roam"; a.modeT = 20; floatText("💛", a); }
      return 18;
    }
    // It found something! It runs to you to tell you...
    if (a.mode === "come") {
      if (!a.leadTo || !a.leadTo.left) { a.mode = "roam"; a.modeT = 20; return def.speed; }
      a.tx = s.x + 3; a.ty = s.y + 2;
      if (dist(a, s) < 6) {
        a.mode = "lead";
        a.leadT = 50;
        const what = { apple: "an apple tree 🍎", bush: "some berries 🍓", mushroom: "a mushroom 🍄", rock: "good stones 🪨", tree: "a good tree for wood 🪵" }[a.leadTo.kind];
        say(`${def.icon} ${friendName(a.fd)} came to tell you it found ${what}! Follow it! 👣`);
        floatText("❗", a);
      }
      return 18;
    }
    // ...and then shows you the way
    if (a.mode === "lead") {
      const p = a.leadTo;
      a.leadT -= dt;
      if (!p || !p.left || a.leadT <= 0) { a.mode = "roam"; a.modeT = 30; return def.speed; }
      a.tx = p.x + 3; a.ty = p.y + 5;
      if (dist(s, p) < 10) {
        a.mode = "roam";
        a.modeT = 40 + Math.random() * 30;
        say(`${def.icon} ${friendName(a.fd)} found this for you! Friends help each other. 💛`);
        floatText("💛", a);
      }
      return dist(a, s) > 30 ? 6 : 13; // it waits for you if you're far behind
    }
    // Walking around the forest on its own, looking for good things
    a.mode = "roam";
    wander(a, dt);
    a.modeT -= dt;
    if (a.modeT <= 0 && !isNight()) {
      a.modeT = 30 + Math.random() * 30;
      const p = findSomethingFor(a);
      if (p) { a.mode = "come"; a.leadTo = p; }
    }
    return def.speed;
  }
  // A big friend charges at a monster and fights it for you
  function friendFights(a, m, dt) {
    const def = ANIMALS[a.type], md = ANIMALS[m.type];
    if (a.mode !== "fight" || a.fightTarget !== m) {
      a.mode = "fight";
      a.fightTarget = m;
      a.fightCd = 0.5;
      say(`${def.icon} ${friendName(a.fd)} is charging at the ${md.name} to protect you! 💪`);
      bubble(a, "I'll protect you! 💪");
    }
    a.tx = m.x; a.ty = m.y;
    a.fightCd -= dt;
    if (dist(a, m) < 5 && a.fightCd <= 0) {
      a.fightCd = 1.3;
      m.hp -= def.power || 1; // big friends like the bison hit harder!
      m.flee = 0.5;
      m.el.classList.remove("hit"); void m.el.offsetWidth; m.el.classList.add("hit");
      floatText(`${def.icon}💥`, m);
      if (m.hp <= 0) {
        s.bag.meat += md.meat;
        floatText(`🥩 +${md.meat}`, m);
        say(`${def.icon} ${friendName(a.fd)} beat the ${md.name}! It brings you 🥩 ${md.meat} meat. What a hero! 💛`);
        removeAnimal(m);
        save();
      }
    }
    return 22;
  }
  // Something good near where your friend is walking (not right next to you)
  function findSomethingFor(a) {
    // If you asked this friend to look for something, it looks for that (and looks farther!)
    const wish = a.fd && a.fd.wish;
    if (wish) {
      const list = spots.filter((p) => p.kind === wish && p.left > 0 && dist(p, s) > 15).sort((p, q) => dist(p, a) - dist(q, a));
      return list.length && dist(list[0], a) < 120 ? list[0] : null;
    }
    const kinds = FINDS[a.type] || ["bush"];
    const list = spots.filter((p) => kinds.includes(p.kind) && p.left > 0 && dist(p, a) < 45 && dist(p, s) > 15);
    return list.length ? pick(list) : null;
  }

  // ---------- Talking to your friends ----------
  // Every friend has a name! These are the names they start with (you can change them).
  const START_NAMES = { rabbit: ["Bunny", "Hoppy", "Fluffy"], squirrel: ["Nutty", "Acorn", "Twitch"], deer: ["Dotty", "Fawn", "Spots"], duck: ["Quacky", "Puddles", "Waddles"], horse: ["Thunder", "Star", "Daisy"], bison: ["Bubba", "Biscuit", "Rocky"] };
  const TYPE_WORDS = { rabbit: ["bunny", "rabbit"], squirrel: ["squirrel"], deer: ["deer"], duck: ["duck"], horse: ["horse", "pony"], bison: ["bison", "buffalo"] };
  const friendName = (fd) => fd.name || ANIMALS[fd.type].name;
  function nameRow(box, fd, after) {
    const r = document.createElement("div");
    r.className = "row";
    r.innerHTML = `<span class="ico">🏷️</span><span class="txt"><b>Name</b></span>`;
    const inp = document.createElement("input");
    inp.type = "text";
    inp.maxLength = 14;
    inp.value = friendName(fd);
    inp.className = "name-input";
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "Save name";
    const saveName = () => {
      const v = inp.value.trim().replace(/[<>]/g, "");
      if (!v) return;
      fd.name = v;
      save(); renderHud();
      animals.filter((x) => x.fd === fd).forEach(drawAnimal);
      renderPop(`🏷️ Your friend's name is ${v} now! 💛`);
      if (after) after();
    };
    b.addEventListener("click", saveName);
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") saveName(); });
    r.querySelector(".txt").appendChild(inp);
    r.appendChild(b);
    box.appendChild(r);
  }
  const WISHES = [
    { words: ["rock", "stone"], kind: "rock", icon: "🪨", what: "rocks" },
    { words: ["berr", "strawberr", "fruit"], kind: "bush", icon: "🍓", what: "berries" },
    { words: ["apple"], kind: "apple", icon: "🍎", what: "apples" },
    { words: ["mushroom"], kind: "mushroom", icon: "🍄", what: "mushrooms" },
    { words: ["wood", "tree", "log"], kind: "tree", icon: "🪵", what: "trees for wood" },
  ];
  function bubble(a, text) {
    const b = document.createElement("div");
    b.className = "bubble";
    b.textContent = text;
    b.style.left = P(a.x);
    b.style.top = P(a.y - 7);
    world.appendChild(b);
    setTimeout(() => b.remove(), 3000);
  }
  function talk(text) {
    const t = text.toLowerCase();
    const all = animals.filter((a) => a.friend);
    bubble(s, `"${text.length > 40 ? text.slice(0, 38) + "…" : text}"`);
    if (!all.length) { say("💬 Nobody answers... You don't have any animal friends yet. Feed a wild animal to make a friend!"); return; }
    // Did you say a friend's name (or "bunny", "squirrel"...)? Then only those friends listen. Otherwise everyone does.
    const named = all.filter((a) => t.includes(friendName(a.fd).toLowerCase()));
    const byType = named.length ? named : all.filter((a) => (TYPE_WORDS[a.type] || []).some((w) => t.includes(w)));
    const friends = byType.length ? byType : all;
    const who = friends.length === all.length && all.length > 1 ? "Your friends" : friends.map((a) => `${ANIMALS[a.type].icon} ${friendName(a.fd)}`).join(" and ");
    const w = WISHES.find((x) => x.words.some((k) => t.includes(k)));
    if (w) {
      friends.forEach((a, i) => {
        a.fd.wish = w.kind;
        bubble(a, pick(["Okay!", "Sure!", "On it!", "Yes yes!"]) + ` ${w.icon}🔍`);
        if (a.mode === "roam") a.modeT = 2 + i * 3; // start looking right away
      });
      save();
      say(`${who} will keep an eye out for ${w.icon} ${w.what}! ${friends.length > 1 ? "They'll" : "It'll"} come and tell you when ${friends.length > 1 ? "they find" : "it finds"} some.`);
      return;
    }
    if (/(come|here|help me|where are you)/.test(t)) {
      friends.forEach((a) => { if (a.mode === "roam") { a.mode = "visit"; bubble(a, "Coming! 🏃"); } });
      say(`${who} ${friends.length > 1 ? "are" : "is"} coming to you!`);
      return;
    }
    if (/(stop|nothing|never ?mind|play|explore)/.test(t)) {
      friends.forEach((a) => { a.fd.wish = null; bubble(a, "Yay, playtime! 😄"); });
      save();
      say(`Okay! ${who} will just explore the forest and find whatever ${friends.length > 1 ? "they like" : "it likes"}.`);
      return;
    }
    if (/(hi|hello|hey|love|thank|good|friend)/.test(t) || named.length) {
      friends.forEach((a) => bubble(a, pick(["💛", "Hi! 💛", "*happy wiggle* 💛"])));
      say(`${who} ${friends.length > 1 ? "are" : "is"} so happy you talked to ${friends.length > 1 ? "them" : "it"}! 💛`);
      return;
    }
    friends.forEach((a) => bubble(a, "❓"));
    say(`${who} tilt${friends.length > 1 ? "" : "s"} ${friends.length > 1 ? "their heads" : "its head"}... Try asking for rocks, berries, apples, mushrooms or wood, or say "come here". You can say a friend's name too!`);
  }
  $("talkForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("talkInput").value.trim();
    if (!text || !playing || asleep) return;
    $("talkInput").value = "";
    talk(text);
  });
  function nudge(a) {
    const def = ANIMALS[a.type];
    meEl.classList.remove("nudged"); void meEl.offsetWidth; meEl.classList.add("nudged");
    floatText("👉 nudge", s);
    say(`${def.icon} *nudge nudge* ${friendName(a.fd)} is hungry! Click it to give it some food.`);
  }

  function wander(a, dt) {
    a.wait -= dt;
    if (a.wait <= 0) {
      const p = randomSpot(a.type);
      a.tx = clamp(a.x + clamp(p.x - a.x, -40, 40), 2, WORLD - 3);
      a.ty = clamp(a.y + clamp(p.y - a.y, -40, 40), 4, WORLD - 4);
      a.wait = 2 + Math.random() * 4;
    }
  }
  // New animals come into the forest
  function stepSpawns(dt) {
    spawnTimer -= dt;
    if (spawnTimer > 0) return;
    spawnTimer = isNight() ? 10 : 18;
    const wild = animals.filter((a) => !a.friend && !ANIMALS[a.type].danger).length;
    if (wild < 12) spawnAnimal(pick(FRIENDLY_SPAWN));
    const dangers = animals.filter((a) => ANIMALS[a.type].danger).length;
    const maxDanger = isNight() ? 9 : s.day >= 2 ? 5 : 4;
    if (dangers < maxDanger && Math.random() < (isNight() ? 0.95 : 0.75)) {
      // Which monster? Snakes and wolves are common, boars sometimes, and bears are rare (and only after day 2)
      const r = Math.random();
      const type = s.day >= 2 && r < 0.12 ? "bear" : r < 0.35 ? "boar" : r < 0.6 ? "snake" : "wolf";
      // They come out of the trees, just outside what you can see
      const ang = Math.random() * Math.PI * 2;
      const a = spawnAnimal(type, { x: clamp(s.x + Math.cos(ang) * 58, 3, WORLD - 3), y: clamp(s.y + Math.sin(ang) * 58, 4, WORLD - 4) });
      say(`${ANIMALS[type].icon} A ${ANIMALS[type].name} came into the forest! Be careful!`);
      a.biteCd = 1;
    }
  }

  // ---------- Walking: click anywhere ----------
  forest.addEventListener("click", (e) => {
    if (paused()) return;
    if (e.target.closest(".minimap")) return;
    const r = world.getBoundingClientRect(); // where you clicked in the big forest
    const x = ((e.clientX - r.left) / r.width) * WORLD, y = ((e.clientY - r.top) / r.height) * WORLD;
    // Clicked the river?
    if (x >= RIVER.x0 && x <= RIVER.x1) { walkTo(s.x <= (RIVER.x0 + RIVER.x1) / 2 ? RIVER.x0 - 2 : RIVER.x1 + 2, y, openRiver); return; }
    walkTo(x, y, null);
  });
  function walkTo(x, y, then, target) {
    if (asleep) return;
    walking = { x: clamp(x, 2, WORLD - 3), y: clamp(y, 4, WORLD - 4), then, target };
    goalEl.style.left = P(walking.x);
    goalEl.style.top = P(walking.y);
    goalEl.hidden = !!then;
  }
  function stepWalk(dt) {
    if (!walking) return;
    if (walking.target) {
      if (!animals.includes(walking.target)) { walking = null; goalEl.hidden = true; return; }
      walking.x = walking.target.x; walking.y = walking.target.y;
    }
    const dx = walking.x - s.x, dy = walking.y - s.y, d = Math.hypot(dx, dy);
    const reach = walking.target ? 5 : 0.6;
    if (d <= reach) {
      const then = walking.then;
      walking = null;
      goalEl.hidden = true;
      renderMe();
      if (then) then();
      return;
    }
    const step = Math.min(d - reach * 0.5, SPEED * dt);
    s.x += (dx / d) * step;
    s.y += (dy / d) * step;
    renderMe();
  }

  // ---------- Gathering ----------
  function clickSpot(p) {
    if (paused()) return;
    if (p.kind.startsWith("camp")) { walkTo(p.x, p.y + 6, () => useCamp(p)); return; }
    walkTo(p.x, p.y + 6, () => gather(p));
  }
  function gather(p) {
    if (!p.left) {
      const why = { tree: "This tree is all chopped for today.", rock: "No more good stones here today.", apple: "No apples left. They grow back in the morning!", bush: "No berries left. They grow back in the morning!" }[p.kind];
      if (why) say(`😕 ${why}`);
      return;
    }
    const [id, n, word] = { tree: ["wood", 1, "wood"], rock: ["stone", 1, "stone"], apple: ["apples", 1, "apple"], bush: ["berries", 1, "berries"], mushroom: ["mushrooms", 1, "mushroom"] }[p.kind];
    const added = addToBag(id, n);
    if (!added) { say(`🎒 Your bag is full (${BAG_MAX} things)! Put some things in the 🧰 chest at your camp.`); return; }
    p.left--;
    if (p.kind === "tree" || p.kind === "rock") spendEnergy(3);
    const got = `${ITEMS[id].icon} +${added} ${word}`;
    floatText(got, p);
    say({ tree: "🪓 Chop chop! ", rock: "⛏️ Clink clank! ", apple: "Yum, a shiny apple! ", bush: "Sweet berries! ", mushroom: "You found a mushroom! " }[p.kind] + got);
    passTime(10);
    renderSpots();
    renderHud();
    save();
  }
  function spendEnergy(n) { s.energy = Math.max(0, s.energy - n); }

  // ---------- Your bag (small) and your chest at camp (big) ----------
  const BAG_MAX = 20;
  const bagCount = () => Object.values(s.bag).reduce((a, b) => a + b, 0);
  function addToBag(id, n) {
    const k = Math.max(0, Math.min(n, BAG_MAX - bagCount()));
    s.bag[id] = (s.bag[id] || 0) + k;
    return k;
  }
  // At camp you can use things from your bag AND your chest
  const have = (id) => (s.bag[id] || 0) + (s.chest[id] || 0);
  function takeOut(id, n) {
    const fromChest = Math.min(n, s.chest[id] || 0);
    s.chest[id] -= fromChest;
    s.bag[id] -= n - fromChest;
  }
  // Cooked food goes in your bag, or in the chest if your bag is full
  function putAway(id) { if (!addToBag(id, 1)) s.chest[id] = (s.chest[id] || 0) + 1; }
  // A chest like in Minecraft: click something to pick it up, then click the other box to put it there
  let held = null; // { from: "bag" | "chest", id }
  function openChest() {
    held = null;
    openPop("🧰", "Your chest", "Click something to pick it up ✋, then click the other box to put it there.", (box) => {
      const grid = (where, title, slots) => {
        const t = document.createElement("div");
        t.className = "inv-title";
        t.textContent = title;
        box.appendChild(t);
        const g = document.createElement("div");
        g.className = "inv-grid" + (held && held.from !== where ? " target" : "");
        const store = s[where];
        const ids = Object.keys(ITEMS).filter((id) => store[id] > 0);
        for (let k = 0; k < Math.max(slots, ids.length); k++) {
          const id = ids[k];
          const sl = document.createElement("button");
          sl.type = "button";
          sl.className = "slot" + (held && held.from === where && held.id === id ? " held" : "");
          if (id) { sl.innerHTML = `${ITEMS[id].icon}<b>${store[id]}</b>`; sl.title = ITEMS[id].name; }
          sl.addEventListener("click", (e) => { e.stopPropagation(); clickSlot(where, id); });
          g.appendChild(sl);
        }
        // clicking an empty part of the box puts the thing there too
        g.addEventListener("click", () => clickSlot(where, null));
        box.appendChild(g);
      };
      grid("chest", "🧰 Chest", 18);
      grid("bag", `🎒 My bag (${bagCount()}/${BAG_MAX})`, 6);
      if (held) return `✋ You're holding ${ITEMS[held.id].icon} ${ITEMS[held.id].name}. Click the ${held.from === "bag" ? "🧰 chest" : "🎒 bag"} to put it there! (Click it again to put it back.)`;
      return "";
    });
  }
  function clickSlot(where, id) {
    if (held) {
      if (held.from === where) {
        // clicked the same box: pick something else, or put it back
        held = id && id !== held.id ? { from: where, id } : null;
        renderPop("");
        return;
      }
      // Move it into this box!
      const from = s[held.from], to = s[where], key = held.id, it = ITEMS[key];
      let n = from[key] || 0;
      if (where === "bag") n = Math.min(n, BAG_MAX - bagCount());
      held = null;
      if (n <= 0) { renderPop("🎒 Your bag is full! Put something in the chest first."); return; }
      from[key] -= n;
      to[key] = (to[key] || 0) + n;
      save(); renderHud();
      renderPop(where === "chest" ? `🧰 You put ${n} ${it.icon} in the chest.` : `🎒 You took ${n} ${it.icon} out of the chest.`);
      return;
    }
    if (!id) return;
    held = { from: where, id };
    renderPop("");
  }

  // ---------- Pop-up panel ----------
  let popOpen = null;
  function openPop(art, title, text, build) {
    popOpen = build;
    $("popArt").textContent = art;
    $("popTitle").textContent = title;
    $("popText").textContent = text;
    renderPop("");
    $("popScreen").hidden = false;
  }
  function renderPop(note) {
    $("popRows").innerHTML = "";
    const n = popOpen ? popOpen($("popRows")) : "";
    $("popNote").textContent = note || n || "";
  }
  function closePop() { stopFishing(); $("popScreen").hidden = true; popOpen = null; renderHud(); }
  $("popClose").addEventListener("click", closePop);
  function row(box, icon, title, sub, label, enabled, act, red) {
    const r = document.createElement("div");
    r.className = "row";
    r.innerHTML = `<span class="ico">${icon}</span><span class="txt"><b>${title}</b>${sub || ""}</span>`;
    if (label) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.disabled = !enabled;
      if (red) b.style.background = "#c9473f";
      b.addEventListener("click", act);
      r.appendChild(b);
    }
    box.appendChild(r);
  }

  // ---------- Animals: make friends, hunt, or fight ----------
  function clickAnimal(a) {
    if (paused()) return;
    const def = ANIMALS[a.type];
    if (def.danger) {
      // Fight! Walk to it and hit it.
      walkTo(a.x, a.y, () => attack(a), a);
      return;
    }
    walkTo(a.x, a.y, () => talkToAnimal(a), a);
  }
  function attack(a) {
    if (!animals.includes(a)) return;
    const def = ANIMALS[a.type];
    const dmg = s.built.spear ? 2 : 1;
    a.hp -= dmg;
    a.el.classList.remove("hit"); void a.el.offsetWidth; a.el.classList.add("hit");
    spendEnergy(2);
    if (a.hp <= 0) {
      s.bag.meat += def.meat;
      floatText(`🥩 +${def.meat}`, a);
      say(`💪 You beat the ${def.name}! You got 🥩 ${def.meat} raw meat. Cook it at your 🔥 campfire!`);
      removeAnimal(a);
      save();
    } else {
      // pushed back a little, then it comes back
      a.flee = 0.6;
      floatText(s.built.spear ? "🔱 -2" : "👊 -1", a);
      say(`${def.icon} Hit! The ${def.name} has ${a.hp} ❤️ left. ${s.built.spear ? "" : "(A 🔱 spear hits harder!)"}`);
    }
    renderHud();
  }
  function talkToAnimal(a) {
    if (!animals.includes(a)) return;
    const def = ANIMALS[a.type];
    if (a.friend) {
      const fd = a.fd;
      if (a.mode === "lead") { say(`${def.icon} ${friendName(fd)} found something! Follow it! 👣`); return; }
      // Your friend: change its name, or give it some food
      const mood = fd.hunger < 30 ? "It nudges you with its nose. It's hungry!" : fd.hunger < 60 ? "It's getting a little hungry." : "It's happy to see you! 💛";
      openPop(def.icon, `${friendName(fd)} the ${def.name}`, mood, (box) => {
        nameRow(box, fd);
        for (const food of def.likes) {
          const it = ITEMS[food];
          row(box, it.icon, `Give it ${it.name.toLowerCase()}`, `(you have ${s.bag[food]})`, "Feed 💛", s.bag[food] > 0 && fd.hunger < 95, () => {
            s.bag[food]--;
            fd.hunger = 100;
            save(); closePop();
            floatText("💛", a);
            say(`${def.icon} Munch munch! ${friendName(fd)} is full and happy. Thank you! 💛`);
          });
        }
        if (fd.hunger >= 60) return "";
        return def.likes.some((f) => s.bag[f] > 0) ? "" : `You don't have any ${def.likes.map((f) => ITEMS[f].name.toLowerCase()).join(" or ")}. Go find some!`;
      });
      return;
    }
    const canHunt = true; // you can hunt wild animals anytime (but never your friends!)
    openPop(def.icon, `A wild ${def.name}!`, `It looks at you with big eyes. What do you want to do?`, (box) => {
      for (const food of def.likes) {
        const it = ITEMS[food];
        row(box, it.icon, `Feed it ${it.name.toLowerCase()}`, `It becomes your friend forever! You'll never hunt a friend. (you have ${s.bag[food]})`,
          "Feed 💛", s.bag[food] > 0 && s.friends.length < MAX_FRIENDS, () => {
            s.bag[food]--;
            // A new friend! Give it a name.
            const taken = s.friends.map((f) => f.name);
            const fd = { type: a.type, hunger: 100, name: (START_NAMES[a.type] || ["Buddy"]).find((n) => !taken.includes(n)) || "Buddy" };
            s.friends.push(fd);
            makeFriend(a, fd);
            save();
            floatText("💛", a);
            say(`${def.icon} The ${def.name} loves the ${it.name.toLowerCase()}! It's your friend now! 💛`);
            openPop(def.icon, "A new friend! 💛", `The ${def.name} is your friend forever! What do you want to call it?`, (box) => {
              nameRow(box, fd);
              return "Type a name and press Save name. (You can change it later by clicking your friend.)";
            });
          });
      }
      row(box, "🏹", `Hunt it for food`, `You get 🥩 ${def.meat} raw meat. (You can never hunt your friends!)`,
        "Hunt", canHunt, () => {
          s.bag.meat += def.meat;
          removeAnimal(a);
          save(); closePop();
          floatText(`🥩 +${def.meat}`, a);
          say(`🏹 You got 🥩 ${def.meat} raw meat. Cook it at your 🔥 campfire before you eat it!`);
        }, true);
      if (s.friends.length >= MAX_FRIENDS) return `You already have ${MAX_FRIENDS} animal friends. That's a lot of friends! 😊`;
      return "";
    });
  }

  // ---------- The river ----------
  function openRiver() {
    openPop("🏞️", "The river", "Cool, clear water splashes over the stones.", (box) => {
      row(box, "💧", "Drink water", "💧 all full", "Drink", s.water < 98, () => {
        s.water = 100; renderHud(); save();
        renderPop("💧 Gulp gulp! Fresh cold water. Ahh!");
      });
      // Fill your bucket and carry the water back to camp
      const full = have("bucketWater") > 0;
      row(box, "🪣", "Fill your bucket", !s.built.bucket ? "You need a 🪣 bucket. Make one at the 🛠️ crafting table!" : full ? "Your bucket is already full." : "Carry water back to camp to drink later",
        "Fill", !!s.built.bucket && !full && bagCount() < BAG_MAX, () => {
          addToBag("bucketWater", 1); save(); renderHud();
          renderPop("🪣 Sploosh! Your bucket is full of water. Carry it back to camp!");
        });
      row(box, "🎣", "Go fishing", s.built.rod ? "Throw your line in, wait for a bite, then pull!" : "You need a 🎣 fishing rod. Make one at the 🛠️ crafting table!", "Fish", !!s.built.rod && !isNight(), () => {
        if (bagCount() >= BAG_MAX) { renderPop("🎒 Your bag is full! Put some things in the 🧰 chest first."); return; }
        startFishing();
      });
      return isNight() && s.built.rod ? "🌙 Too dark to fish now." : "";
    });
  }

  // ---------- Fishing: wait for the rod to shake, then click fast! ----------
  let fishing = null; // { state: "wait" | "bite" | "done", timer }
  function startFishing() {
    stopFishing();
    $("popArt").textContent = "🎣";
    $("popTitle").textContent = "Fishing";
    $("popText").textContent = "Wait... When the rod shakes, click the water fast to pull!";
    popOpen = null; // (don't redraw the river buttons while fishing)
    const box = $("popRows");
    box.innerHTML = `<div class="pond" id="pond"><span class="ripple"></span><span class="rod" id="rod">🎣</span><span class="bang" id="bang" hidden>❗</span></div>
      <button class="big-btn" id="pullBtn" type="button">Pull! 🎣</button>`;
    $("popNote").textContent = "🎣 You throw your line into the water... splash!";
    fishing = { state: "wait", timer: null };
    const pull = () => pullFish();
    $("pond").addEventListener("click", pull);
    $("pullBtn").addEventListener("click", pull);
    // a fish bites after a little while
    fishing.timer = setTimeout(() => {
      if (!fishing) return;
      fishing.state = "bite";
      // Is it a thin fish, or a big fat fish? Fat fish pull MUCH harder!
      fishing.fat = Math.random() < 0.3;
      $("rod").classList.add("shake"); // the rod shakes when a fish bites
      if (fishing.fat) $("rod").classList.add("hard");
      $("popNote").textContent = "Something is pulling! Click now!";
      // if you're too slow, it swims away
      fishing.timer = setTimeout(() => endFishing("🐟 Too slow! The fish swam away. Try again!"), 900 + Math.random() * 500);
    }, 2000 + Math.random() * 4000);
  }
  function pullFish() {
    if (!fishing || fishing.state === "done") return;
    if (fishing.state === "wait") { endFishing("💦 Oops, too early! You scared the fish away. Wait for the rod to shake!"); return; }
    // You pulled at the right time!
    if (!fishing.fat) {
      // a thin fish: easy to catch
      addToBag("fish", 1);
      endFishing("🐟 Splash! You caught a thin fish! Cook it at your 🔥 campfire.", "🐟");
    } else if (Math.random() < 0.5) {
      // a big fat fish: you got it!
      const n = addToBag("fish", 2);
      endFishing(`🐡 WOW! You pulled out a BIG FAT FISH! That's ${n === 2 ? "2 fish" : "a lot of fish"} worth of food!`, "🐡");
    } else {
      // the big fat fish was too strong... SNAP!
      s.built.rod = false;
      endFishing("🐡💥 A BIG FAT FISH! It pulled so hard it dragged your line away... and SNAP! Your rod broke. Make a new 🎣 rod at the 🛠️ crafting table.", "💥", true);
    }
  }
  function endFishing(text, show, broke) {
    const caught = !!show;
    if (!fishing) return;
    clearTimeout(fishing.timer);
    fishing.state = "done";
    passTime(10);
    spendEnergy(1);
    renderHud(); save();
    const rod = $("rod"), bang = $("bang");
    if (rod) { rod.classList.remove("shake", "hard"); rod.textContent = caught ? show : "🎣"; }
    if (bang) bang.hidden = true;
    $("popNote").textContent = text;
    const b = $("pullBtn");
    if (b && broke) { b.textContent = "Your rod is broken 💥"; b.disabled = true; return; }
    if (b) {
      b.textContent = "Fish again 🎣";
      b.replaceWith(b.cloneNode(true));
      $("pullBtn").addEventListener("click", () => {
        if (bagCount() >= BAG_MAX) { $("popNote").textContent = "🎒 Your bag is full! Put some things in the 🧰 chest first."; return; }
        startFishing();
      });
    }
  }
  function stopFishing() {
    if (fishing) clearTimeout(fishing.timer);
    fishing = null;
  }

  // ---------- Your camp ----------
  function useCamp(p) {
    if (p.kind === "camp-table") { openCrafting(); return; }
    if (p.kind === "camp-chest") { openChest(); return; }
    if (p.kind === "camp-fire") {
      openPop("🔥", "Campfire", "Crackle crackle! The fire keeps you warm, and wolves stay away from it.", (box) => {
        row(box, "🍖", "Cook raw meat", `🥩 → 🍖 (you have ${have("meat")} raw meat)`, "Cook", have("meat") > 0, () => {
          takeOut("meat", 1); putAway("cookedMeat"); passTime(10); save();
          renderPop("🍖 Sizzle sizzle! Yummy cooked meat. It's in your 🎒 bag.");
        });
        row(box, "🍢", "Grill fish", `🐟 → 🍢 (you have ${have("fish")} raw fish)`, "Grill", have("fish") > 0, () => {
          takeOut("fish", 1); putAway("cookedFish"); passTime(10); save();
          renderPop("🍢 Grilled fish! Smells great. It's in your 🎒 bag.");
        });
        row(box, "🪣", "Drink from your bucket", `💧 +60 (you have ${have("bucketWater")} full bucket${have("bucketWater") === 1 ? "" : "s"} in your bag or chest)`, "Drink", have("bucketWater") > 0 && s.water < 98, () => {
          takeOut("bucketWater", 1); s.water = Math.min(100, s.water + 60); renderHud(); save();
          renderPop("💧 Ahh, you drink the water by the warm fire!");
        });
        row(box, "😴", "Sleep by the fire", s.built.tent ? "Better in your ⛺ tent!" : "Wake up with 70% energy", "Sleep", true, () => trySleep(s.built.cabin ? "cabin" : s.built.tent ? "tent" : "fire"));
        return "";
      });
    } else if (p.kind === "camp-bed") {
      const cabin = !!s.built.cabin;
      openPop("🛏️", "Your bed", cabin ? "A cozy bed in your log cabin. Nothing can get you in here!" : "A comfy bed with a soft blanket, inside your tent.", (box) => {
        row(box, "🛏️", "Go to sleep", "Wake up with full energy", "Sleep 💤", true, () => trySleep(cabin ? "cabin" : "tent"));
        return "";
      });
    } else if (p.kind === "camp-tank") {
      // The water tank: pour your bucket in, then get a cup of water whenever you want
      openPop("🛢️", "Water tank", "Pour your bucket of water in here. Then press the tap to get a cup of water!", (box) => {
        row(box, "🪣", "Pour in your bucket", `🪣 → 4 cups (you have ${have("bucketWater")} full bucket${have("bucketWater") === 1 ? "" : "s"})`, "Pour",
          have("bucketWater") > 0 && (s.tank || 0) < TANK_MAX, () => {
            takeOut("bucketWater", 1);
            s.tank = Math.min(TANK_MAX, (s.tank || 0) + 4);
            save(); renderCamp();
            renderPop("🪣 Glug glug glug! You poured the water into the tank.");
          });
        row(box, "🥤", "Get a cup of water", `💧 +20 · the tank has ${s.tank || 0}/${TANK_MAX} cups`, "Tap 🚰", (s.tank || 0) > 0 && s.water < 98, () => {
          s.tank--;
          s.water = Math.min(100, s.water + 20);
          renderHud(); save(); renderCamp();
          renderPop("🥤 Click! The tap fills a little cup. Gulp gulp! Ahh.");
        });
        return (s.tank || 0) ? "" : "The tank is empty! Fill your 🪣 bucket at the river and pour it in.";
      });
    }
  }
  function trySleep(where) {
    if (s.time < DUSK && s.energy > 40) { renderPop("😊 You're not sleepy yet! Sleep in the evening (after 7 pm) or when you're tired."); return; }
    closePop();
    sleep(where);
  }

  // ---------- Your bag ----------
  $("bagBtn").addEventListener("click", () => {
    if (!playing || asleep) return;
    openPop("🎒", `My Bag (${bagCount()}/${BAG_MAX})`, "Things you carry with you. Keep more in the 🧰 chest at your camp!", (box) => {
      let any = false;
      for (const [id, it] of Object.entries(ITEMS)) {
        const n = s.bag[id] || 0;
        if (!n) continue;
        any = true;
        if (it.drink) {
          row(box, it.icon, `${it.name} ×${n}`, `💧 +${it.drink}`, "Drink 💧", s.water < 98, () => {
            s.bag[id]--; s.water = Math.min(100, s.water + it.drink); renderHud(); save();
            renderPop("💧 Gulp gulp! Water from your bucket. Ahh! (Fill it again at the river.)");
          });
        } else if (it.eat) {
          row(box, it.icon, `${it.name} ×${n}`, `🍗 +${it.eat}`, "Eat 😋", s.food < 98, () => eatItem(id));
        } else if (it.raw) {
          row(box, it.icon, `${it.name} ×${n}`, "Cook it at your 🔥 campfire first!", "Eat raw 🤢", true, () => eatItem(id));
        } else {
          row(box, it.icon, `${it.name} ×${n}`, "For building things with 🔨", null);
        }
      }
      if (!any) return "Your bag is empty! Go explore the forest. 🌲";
      return "";
    });
  });
  function eatItem(id) {
    const it = ITEMS[id];
    if (!s.bag[id]) return;
    s.bag[id]--;
    let note;
    if (it.raw) {
      s.food = Math.min(100, s.food + 15);
      s.health = Math.max(1, s.health - 15);
      note = "🤢 Yuck! Raw food made your tummy hurt (❤️ −15). Cook it next time!";
    } else if (id === "mushrooms" && Math.random() < 0.25) {
      s.health = Math.max(1, s.health - 8);
      s.food = Math.min(100, s.food + it.eat);
      note = "🍄 Hmm... that one tasted funny. Your tummy feels a bit weird (❤️ −8).";
    } else {
      s.food = Math.min(100, s.food + it.eat);
      note = `😋 Munch munch! You ate ${it.icon} ${it.name.toLowerCase()}.`;
    }
    renderHud(); save();
    renderPop(note);
  }

  // ---------- Building things ----------
  // The crafting table at your camp
  function openCrafting() {
    openPop("🛠️", "Crafting table", "Make things with wood and stones from your bag and your chest.", (box) => {
      for (const b of BUILDS) {
        const costText = Object.entries(b.cost).map(([k, n]) => `${ITEMS[k].icon}${n}`).join(" ");
        const can = Object.entries(b.cost).every(([k, n]) => have(k) >= n);
        row(box, b.icon, b.name, s.built[b.id] ? "Made ✓" : `${costText} · ${b.desc}`, s.built[b.id] ? "Done ✓" : "Make", !s.built[b.id] && can, () => {
          for (const [k, n] of Object.entries(b.cost)) takeOut(k, n);
          s.built[b.id] = true;
          passTime(30);
          spendEnergy(5);
          save();
          renderCamp();
          renderPop(`🔨 Bang bang! You made a ${b.icon} ${b.name}!${["campfire", "tent", "cabin"].includes(b.id) ? " It's at your camp." : ""}`);
        });
      }
      return `You have 🪵 ${have("wood")} wood and 🪨 ${have("stone")} stones (bag + chest).`;
    });
  }

  // ---------- Needs and time ----------
  function passTime(minutes) {
    s.time += minutes;
    s.food = Math.max(0, s.food - minutes * (100 / 1200));   // empty after about 20 minutes
    s.water = Math.max(0, s.water - minutes * (100 / 900));  // empty after about 15 minutes
    const tired = s.time >= LATE ? 100 / 60 : 100 / 1300;    // lasts a whole day
    s.energy = Math.max(0, s.energy - minutes * tired);
  }
  function hurt(n, text) {
    if (asleep) return;
    s.health = Math.max(0, s.health - n);
    meEl.classList.remove("hurt"); void meEl.offsetWidth; meEl.classList.add("hurt");
    floatText(`❤️ −${n}`, s);
    if (text) say(text);
    renderHud();
    if (s.health <= 0) faint();
  }
  function checkNeeds(dt) {
    // Empty tummy or no water hurts
    if (s.food <= 0 || s.water <= 0) {
      hurtCd -= dt;
      if (hurtCd <= 0) { hurtCd = 8; hurt(3, s.food <= 0 ? "😫 You're starving! Eat something!" : "🥵 You're so thirsty! Drink from the 💧 river!"); }
    } else if (s.food > 50 && s.water > 50 && s.health < 100) {
      s.health = Math.min(100, s.health + dt * 0.5); // slowly get better
    }
    if (s.food > 40) hungryWarned = false;
    if (s.water > 40) thirstyWarned = false;
    if (s.food <= 30 && !hungryWarned) { hungryWarned = true; say("🍗 Your tummy is rumbling! Eat something from your 🎒 bag, or go hunting."); }
    if (s.water <= 30 && !thirstyWarned) { thirstyWarned = true; say("💧 You're thirsty! Go drink from the river."); }
    if (!duskWarned && s.time >= DUSK) { duskWarned = true; say("🌇 The sun is going down. Night is coming soon!"); }
    if (!lateWarned && s.time >= NIGHT) { lateWarned = true; say("🌙 It's night now! It's dark, and more wolves come out. Go to your camp and sleep!"); }
    // Tell you when you're getting sleepy, so you don't fall asleep on the ground
    if (s.energy > 35) sleepyWarned = 0;
    if (s.energy <= 30 && sleepyWarned < 1) {
      sleepyWarned = 1;
      floatText("🥱", s);
      say("🥱 Yawn... you're getting sleepy. Go back to your camp and sleep soon!");
    }
    if (s.energy <= 12 && sleepyWarned < 2) {
      sleepyWarned = 2;
      walking = null;
      info("😪", "I'm SO sleepy!", "Your eyes keep closing... Hurry to your camp and sleep, or you'll fall asleep right here on the cold ground!", "OK, I'll hurry! 🏃");
    }
    if (s.energy <= 0) { say("😴 You're too tired... you fall asleep right where you are."); sleep("ground"); }
  }

  // ---------- Sleeping ----------
  function sleep(where) {
    asleep = true;
    walking = null;
    goalEl.hidden = true;
    renderMe();
    darkEl.style.opacity = "1"; // dark while you sleep (it gets light again in the morning)
    setTimeout(() => wakeUp(where), 2200);
  }
  function wakeUp(where) {
    asleep = false;
    forest.classList.remove("night", "evening"); // (old saves) make sure the day is bright
    s.day++;
    s.time = WAKE_UP;
    lateWarned = duskWarned = false;
    s.energy = { cabin: 100, tent: 100, fire: 70, ground: 50 }[where];
    s.food = Math.max(5, s.food - 20);
    s.water = Math.max(5, s.water - 20);
    // Sleeping outside without a fire... the wolves might find you!
    let text = { cabin: "You slept safe and sound in your cabin. 🛖", tent: "You slept cozy in your tent. ⛺", fire: "You slept by the warm fire. 🔥", ground: "You slept on the cold ground... brrr! 🥶" }[where];
    if (where === "ground" && Math.random() < 0.5) { s.health = Math.max(5, s.health - 20); text += " A wolf sniffed you in the night and scratched you (❤️ −20)!"; }
    // The night animals go away, and the forest grows back
    animals.filter((a) => ANIMALS[a.type].danger).forEach(removeAnimal);
    for (const p of spots) {
      if (p.kind === "tree") p.left = 1;
      if (p.kind === "rock" && Math.random() < 0.5) p.left = 1; // stones come back slowly
      if (p.kind === "apple") p.left = Math.random() < 0.3 ? 2 : 1;
      if (p.kind === "bush") p.left = Math.random() < 0.3 ? 2 : 1;
      if (p.kind === "mushroom") p.left = Math.random() < 0.15 ? 1 : p.left;
    }
    renderSpots();
    renderMe();
    renderHud();
    save();
    say("☀️ Good morning! Birds are singing in the forest. 🐦");
    info("☀️", `Day ${s.day}`, text, "Let's go! 🌲");
  }
  function faint() {
    playing = false;
    walking = null;
    $("popScreen").hidden = true;
    info("😵", "You fainted!", "Oh no! You were too hurt, hungry or thirsty... Your forest life starts all over again. Remember to eat, drink, and stay away from wolves at night!", "Start again 🌲", () => begin(freshState()));
  }

  // ---------- Info pop-up ----------
  let infoThen = null;
  function info(art, title, text, button, then) {
    $("infoArt").textContent = art;
    $("infoTitle").textContent = title;
    $("infoText").textContent = text;
    $("infoBtn").textContent = button || "OK";
    infoThen = then || null;
    $("infoScreen").hidden = false;
  }
  $("infoBtn").addEventListener("click", () => {
    $("infoScreen").hidden = true;
    const t = infoThen; infoThen = null;
    if (t) t();
  });
  function paused() {
    return !playing || asleep || ["startScreen", "popScreen", "infoScreen"].some((id) => !$(id).hidden);
  }

  // ---------- The main loop ----------
  let last = 0, saveTimer = 0;
  function tick(dt) {
    if (paused()) return;
    stepWalk(dt);
    stepAnimals(dt);
    stepSpawns(dt);
    passTime(dt);
    checkNeeds(dt);
    renderHud();
    saveTimer += dt;
    if (saveTimer > 10) { saveTimer = 0; save(); }
    miniTimer -= dt;
    if (miniTimer <= 0) { miniTimer = 0.4; drawMiniDots(); }
  }
  let miniTimer = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    tick(dt);
    requestAnimationFrame(frame);
  }

  // ---------- Start ----------
  function begin(state) {
    s = state;
    // (friends used to be just their names)
    s.friends = s.friends.map((f) => (typeof f === "string" ? { type: f, hunger: 100 } : f));
    if (!s.chest) s.chest = {};
    sleepyWarned = 0;
    playing = true;
    asleep = false;
    walking = null;
    lateWarned = s.time >= NIGHT;
    duskWarned = s.time >= DUSK;
    hungryWarned = thirstyWarned = false;
    $("startScreen").hidden = true;
    buildForest();
    renderHud();
    say(s.day === 1 && s.bag.wood === 0 ? "🌲 Welcome to the forest! Click a tree to chop wood, or click anywhere to walk." : "👋 Welcome back to the forest!");
    save();
  }
  const saved = load();
  if (saved) $("continueBtn").hidden = false;
  $("continueBtn").addEventListener("click", () => begin(load() || freshState()));
  $("newGameBtn").addEventListener("click", () => {
    if (saved && !confirm("Start a new forest life? Your old one will be gone.")) return;
    begin(freshState());
  });
  requestAnimationFrame(frame);
})();
