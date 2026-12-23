// Real Bakery: an original game by Amy.
// Customers come in and order. You bake it the real way, with your hands: weigh the flour,
// crack the eggs gently, whisk, knead, and take it out of the oven when it's golden.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = "amygames.bakery.save";

  // ---------- Ingredients ----------
  const FOOD = {
    flour:  { icon: "🌾", name: "flour",        color: "#f6efe0" },
    egg:    { icon: "🥚", name: "eggs" },
    sugar:  { icon: "🍬", name: "sugar",        color: "#ffffff" },
    butter: { icon: "🧈", name: "butter",       color: "#ffe08a" },
    milk:   { icon: "🥛", name: "milk",         color: "#fdfdfd" },
    choc:   { icon: "🍫", name: "chocolate",    color: "#5a3420" },
    yeast:  { icon: "🫙", name: "yeast",        color: "#c9a26b" },
    tomato: { icon: "🍅", name: "tomato sauce", color: "#d8432f" },
    cheese: { icon: "🧀", name: "cheese",       color: "#ffd34d" },
    // Free things (no need to buy them)
    water:     { icon: "🚰", name: "warm water", color: "#bfe6ff", free: true },
    sprinkles: { icon: "🌈", name: "sprinkles", free: true },
    frosting:  { icon: "🍦", name: "frosting",  color: "#ffb3cf", free: true },
    candle:    { icon: "🕯️", name: "candles",   free: true },
  };
  const BUY = [
    { id: "flour",  n: 4, price: 5, desc: "A big bag. Enough for 4 bakes." },
    { id: "egg",    n: 6, price: 4, desc: "A box of 6 eggs." },
    { id: "sugar",  n: 4, price: 3, desc: "Enough for 4 bakes." },
    { id: "butter", n: 4, price: 4, desc: "4 blocks of butter." },
    { id: "milk",   n: 4, price: 3, desc: "A big bottle." },
    { id: "choc",   n: 4, price: 5, desc: "Chocolate chips for 4 bakes." },
    { id: "yeast",  n: 4, price: 3, desc: "Tiny living yeast for bread and pizza." },
    { id: "tomato", n: 3, price: 3, desc: "Tomato sauce for 3 pizzas." },
    { id: "cheese", n: 3, price: 5, desc: "Mozzarella for 3 pizzas." },
  ];
  const TOPPINGS = [
    { e: "🍄", name: "mushrooms" }, { e: "🫒", name: "olives" }, { e: "🌿", name: "basil" }, { e: "🫑", name: "peppers" }, { e: "🍅", name: "tomatoes" },
  ];
  const SPRINKLE_COLORS = ["#ff5c8a", "#ffd34d", "#5cc8ff", "#7be07b", "#b98cff", "#ffffff"];

  // ---------- Recipes: every step is something you do with your hands ----------
  // Real oven temperatures, real order of steps.
  const RECIPES = {
    cookies: {
      icon: "🍪", name: "Chocolate chip cookies", price: 12, cost: 0, batter: "#e9cfa0",
      use: { flour: 1, butter: 1, sugar: 1, egg: 1, choc: 1 },
      fact: "Chocolate chip cookies were invented around 1938 by Ruth Wakefield at the Toll House Inn in Massachusetts, USA. Creaming the butter and sugar first mixes in tiny air bubbles, which makes cookies soft.",
      steps: [
        { t: "scoop", item: "butter", n: 2 },
        { t: "scoop", item: "sugar", n: 2 },
        { t: "mix", laps: 3, label: "Cream the butter and sugar" },
        { t: "crack", n: 1 },
        { t: "weigh", item: "flour", g: 200 },
        { t: "mix", laps: 3 },
        { t: "sprinkle", item: "choc", n: 8, on: "bowl" },
        { t: "shape", n: 6 },
        { t: "oven", temp: 180 },
      ] },
    cupcakes: {
      icon: "🧁", name: "Cupcakes", price: 16, cost: 30, batter: "#f7dca6",
      use: { flour: 1, sugar: 1, egg: 2, milk: 1, butter: 1 },
      fact: "Baking powder makes cupcakes rise: in the hot oven it makes lots of tiny gas bubbles, and the batter puffs up around them. That's why you only fill the cups 2/3 full!",
      steps: [
        { t: "weigh", item: "flour", g: 150 },
        { t: "scoop", item: "sugar", n: 2 },
        { t: "crack", n: 2 },
        { t: "pour", item: "milk" },
        { t: "mix", laps: 4 },
        { t: "fill", n: 6 },
        { t: "oven", temp: 180 },
        { t: "spread", item: "frosting", on: "cupcakes" },
        { t: "sprinkle", item: "sprinkles", n: 14, on: "cupcakes" },
      ] },
    pancakes: {
      icon: "🥞", name: "Pancakes", price: 14, cost: 40, batter: "#f5dfae",
      use: { flour: 1, egg: 1, milk: 1 },
      fact: "The bubbles on a pancake come from baking powder making gas. When the bubbles pop and the little holes stay open, the bottom is cooked, so it's time to flip!",
      steps: [
        { t: "weigh", item: "flour", g: 120 },
        { t: "crack", n: 1 },
        { t: "pour", item: "milk" },
        { t: "mix", laps: 3 },
        { t: "pan", n: 2 },
      ] },
    bread: {
      icon: "🍞", name: "Bread", price: 15, cost: 50, batter: "#efdcb8",
      use: { flour: 2, yeast: 1 },
      fact: "Yeast is a tiny living thing (a kind of fungus). It eats sugar and makes carbon dioxide gas, which blows bubbles in the dough and makes it rise. Kneading makes the dough stretchy so it can hold the bubbles.",
      steps: [
        { t: "weigh", item: "flour", g: 500 },
        { t: "scoop", item: "yeast", n: 1 },
        { t: "pour", item: "water" },
        { t: "mix", laps: 2 },
        { t: "knead", n: 14 },
        { t: "rise" },
        { t: "oven", temp: 220 },
      ] },
    pizza: {
      icon: "🍕", name: "Pizza", price: 22, cost: 70, batter: "#efdcb8",
      use: { flour: 1, yeast: 1, tomato: 1, cheese: 1 },
      fact: "The Pizza Margherita (tomato, mozzarella and basil) is named after Queen Margherita of Italy, who visited Naples in 1889. Real pizza ovens in Naples get hotter than 400°C and bake a pizza in about 90 seconds!",
      steps: [
        { t: "weigh", item: "flour", g: 300 },
        { t: "scoop", item: "yeast", n: 1 },
        { t: "pour", item: "water" },
        { t: "mix", laps: 2 },
        { t: "knead", n: 12 },
        { t: "roll" },
        { t: "spread", item: "tomato", on: "pizza" },
        { t: "sprinkle", item: "cheese", n: 14, on: "pizza" },
        { t: "sprinkle", item: "topping", n: 6, on: "pizza" },
        { t: "oven", temp: 250 },
      ] },
    cake: {
      icon: "🎂", name: "Birthday cake", price: 35, cost: 100, batter: "#f7dca6",
      use: { flour: 2, sugar: 2, egg: 3, milk: 1, butter: 2 },
      fact: "Eggs hold a cake together and help it rise. Birthday candles come from an old German party called Kinderfest, where children got a cake with one candle for every year, plus one more for good luck!",
      steps: [
        { t: "scoop", item: "butter", n: 2 },
        { t: "scoop", item: "sugar", n: 3 },
        { t: "mix", laps: 3, label: "Cream the butter and sugar" },
        { t: "crack", n: 3 },
        { t: "weigh", item: "flour", g: 250 },
        { t: "pour", item: "milk" },
        { t: "mix", laps: 4 },
        { t: "fill", n: 1 },
        { t: "oven", temp: 180 },
        { t: "spread", item: "frosting", on: "cake" },
        { t: "candles" },
        { t: "sprinkle", item: "sprinkles", n: 12, on: "cake" },
      ] },
  };
  const RECIPE_ORDER = ["cookies", "cupcakes", "pancakes", "bread", "pizza", "cake"];
  const THINGS = [
    { id: "bell",  icon: "🔔", name: "Oven bell", price: 40, desc: "Goes DING when your bake is golden." },
    { id: "sign",  icon: "🪧", name: "Pretty sign", price: 60, desc: "More people notice your bakery: +💰2 tip on every perfect bake." },
    { id: "case",  icon: "🎀", name: "Fancy display case", price: 90, desc: "Your bakes look so yummy that people pay 20% more." },
  ];
  const PEOPLE = ["👧", "👦", "👩", "👨", "👵", "👴", "🧒", "👩‍🦰", "👨‍🦱", "👱‍♀️", "🧑", "👩‍🦳"];
  const GOAL = 500; // earn this much to become the best bakery in town

  // ---------- Save ----------
  let save;
  function fresh() {
    return { v: 1, money: 15, sold: 0, earned: 0, won: false,
      stock: { flour: 4, egg: 6, sugar: 4, butter: 3, milk: 2, choc: 3, yeast: 0, tomato: 0, cheese: 0 },
      recipes: ["cookies"], things: [] };
  }
  function load() {
    try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.v === 1) return s; } catch (e) { /* ok */ }
    return null;
  }
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ok */ } }
  const has = (id) => save.things.includes(id);

  // ---------- Little helpers ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function place(e, x, y) { e.style.left = x + "px"; e.style.top = y + "px"; return e; }
  let msgT = 0;
  function toast(text, ms = 2400) {
    const m = $("msg"); m.textContent = text; m.classList.add("on");
    clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove("on"), ms);
  }
  function show(id, on) { $(id).hidden = !on; }
  const F = (c) => Math.round(((c * 9) / 5 + 32) / 25) * 25; // °C to °F, rounded like oven dials
  function lerpColor(a, b, t) {
    const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
    return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, "0")).join("");
  }

  // ---------- The customer ----------
  let order = null;
  function newCustomer() {
    const r = pick(save.recipes);
    order = { recipe: r, who: pick(PEOPLE) };
    const R = RECIPES[r];
    let line = pick([`Hi! Can I have ${R.name.toLowerCase()}, please? ${R.icon}`, `Hello! I'd love some ${R.name.toLowerCase()}! ${R.icon}`, `${R.icon} ${R.name}, please! I heard yours are the best.`]);
    if (r === "pizza") { order.topping = pick(TOPPINGS); line = `A pizza with ${order.topping.name} ${order.topping.e}, please!`; }
    if (r === "cake") { order.age = 4 + Math.floor(Math.random() * 7); line = `It's my kid's birthday! They're turning ${order.age}. Can you make a birthday cake? 🎂`; }
    order.line = line;
    renderFront();
  }
  function missing(r) {
    const use = RECIPES[r].use, out = [];
    for (const k in use) if ((save.stock[k] || 0) < use[k]) out.push(`${FOOD[k].icon} ${use[k] - (save.stock[k] || 0)} more ${FOOD[k].name}`);
    return out;
  }
  function renderFront() {
    $("money").textContent = save.money;
    $("sold").textContent = save.sold;
    $("customer").textContent = order.who;
    $("customer").style.animation = "none"; void $("customer").offsetWidth; $("customer").style.animation = "";
    $("bubble").hidden = false;
    $("bubble").textContent = order.line;
    $("case").innerHTML = save.recipes.map((r) => `<span class="shelf-item">${RECIPES[r].icon}</span>`).join("") + (has("case") ? " 🎀" : "");
    $("shopName").textContent = (has("sign") ? "🪧 " : "") + "🍰 My Bakery" + (save.won ? " 🏆" : "");
    const miss = missing(order.recipe);
    $("bakeBtn").disabled = miss.length > 0;
    $("bakeBtn").textContent = `👩‍🍳 Bake ${RECIPES[order.recipe].icon} ${RECIPES[order.recipe].name}!`;
    $("need").textContent = miss.length ? `You need ${miss.join(", ")}. Buy some in the 🛒 Shop!` : "";
    // Out of money and can't bake anything? Grandma helps out.
    const canBakeSomething = save.recipes.some((r) => missing(r).length === 0);
    if (!canBakeSomething && save.money < 5) {
      save.money += 15;
      store();
      $("money").textContent = save.money;
      toast("👵 Grandma came by and gave you 💰15 to buy ingredients. \"Keep baking, sweetie!\"", 4500);
    }
  }

  // ---------- Stage (the kitchen table) ----------
  const stage = $("stage");
  let k = 1; // how much the 600×360 stage is shrunk to fit the screen
  function fit() {
    const w = $("stageWrap").clientWidth || 600;
    k = Math.min(1.15, w / 600);
    stage.style.transform = `scale(${k})`;
    $("stageWrap").style.height = 360 * k + "px";
  }
  window.addEventListener("resize", fit);
  function local(e) { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; }

  // Everything one step uses gets cleaned up when the step ends
  let ac = null, token = 0, timers = [];
  function on(target, ev, fn) { target.addEventListener(ev, fn, { signal: ac.signal }); }
  function later(fn, ms) { const t = token; timers.push(setTimeout(() => { if (t === token) fn(); }, ms)); }
  function every(fn) { // runs fn(dt) every frame until the step ends
    const t = token; let last = performance.now();
    const loop = (now) => { if (t !== token) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; fn(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  function resetStage() {
    token++;
    if (ac) ac.abort();
    ac = new AbortController();
    timers.forEach(clearTimeout); timers = [];
    stage.innerHTML = "";
  }
  // Drag something with the mouse or a finger. h.move gets the speed in pixels per millisecond.
  function drag(node, h) {
    let st = null;
    on(node, "pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation();
      const p = local(e);
      try { node.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
      st = { last: p, t: performance.now(), speed: 0, vy: 0, ox: p.x - node.offsetLeft, oy: p.y - node.offsetTop };
      node.classList.add("held");
      if (h.start) h.start(p, st);
    });
    on(node, "pointermove", (e) => {
      if (!st) return;
      const p = local(e), now = performance.now(), dt = Math.max(1, now - st.t);
      const sp = Math.hypot(p.x - st.last.x, p.y - st.last.y) / dt;
      st.speed = st.speed * 0.5 + sp * 0.5;
      st.vy = st.vy * 0.5 + ((p.y - st.last.y) / dt) * 0.5;
      st.last = p; st.t = now;
      if (h.follow !== false) place(node, p.x - st.ox, p.y - st.oy);
      if (h.move) h.move(p, st.speed, st);
    });
    const up = () => { if (!st) return; const s = st; st = null; node.classList.remove("held"); if (h.end) h.end(s.last, s.speed, s); };
    on(node, "pointerup", up);
    on(node, "pointercancel", up);
  }

  // ---------- The bake that's happening now ----------
  let bake = null;
  function startBake() {
    const R = RECIPES[order.recipe];
    for (const k2 in R.use) save.stock[k2] -= R.use[k2];
    store();
    bake = { r: order.recipe, R, step: 0, score: 3, oopsList: [], fill: 0, mixed: 1, lumps: [], tops: [], paint: null, made: 0 };
    show("frontScreen", false);
    show("kitchenScreen", true);
    fit();
    showPaper(() => runStep());
  }
  function oops(amount, text) {
    bake.score -= amount;
    bake.oopsList.push(text);
    toast("😬 " + text, 3000);
  }
  function say(text) { $("say").textContent = text; }
  function gauge(text) {
    let g = stage.querySelector(".gauge");
    if (!g) { g = el("div", "gauge"); stage.appendChild(g); }
    g.textContent = text;
  }
  function doneButton(label, fn) {
    const b = el("button", "big-btn done-btn", label);
    b.type = "button";
    on(b, "click", fn);
    on(b, "pointerdown", (e) => e.stopPropagation());
    stage.appendChild(b);
    return b;
  }
  function renderChips() {
    $("chips").innerHTML = bake.R.steps.map((s, i) => `<span class="chip ${i < bake.step ? "done" : i === bake.step ? "now" : ""}">${i + 1}. ${chipName(s)}</span>`).join("");
  }
  function chipName(s) {
    const f = FOOD[s.item];
    return { weigh: `⚖️ ${f && f.icon}`, scoop: `🥄 ${f && f.icon}`, crack: "🥚 crack", pour: `${f && f.icon} pour`, mix: "🌀 mix", knead: "👐 knead", rise: "⏰ rise", roll: "🪵 roll",
      spread: `${s.item === "tomato" ? "🍅" : "🍦"} spread`, sprinkle: s.item === "topping" ? `${order.topping.e} top` : `${f && f.icon} sprinkle`, shape: "⚪ shape", fill: s.n > 1 ? "🧁 fill" : "🍰 tin",
      oven: "🔥 bake", pan: "🍳 cook", candles: "🕯️ candles" }[s.t];
  }
  function nextStep() {
    bake.step++;
    if (bake.step >= bake.R.steps.length) { finishBake(); return; }
    runStep();
  }
  function runStep() {
    resetStage();
    renderChips();
    const s = bake.R.steps[bake.step];
    STEPS[s.t](s);
  }

  // ---------- The bowl ----------
  let bowlEl = null;
  function makeBowl(x = 205, y = 170) {
    const b = el("div", "bowl", `<div class="back"></div><div class="inside"><div class="mix"></div><div class="lumps"></div></div><div class="glass"></div><div class="rim"></div>`);
    place(b, x, y);
    stage.appendChild(b);
    bowlEl = b;
    renderBowl();
    return b;
  }
  function renderBowl() {
    if (!bowlEl) return;
    const m = bowlEl.querySelector(".mix");
    m.style.height = Math.round(Math.min(0.92, bake.fill) * 100) + "%";
    m.style.background = lerpColor("#ead3a4", bake.R.batter, bake.mixed);
    const box = bowlEl.querySelector(".lumps");
    box.innerHTML = "";
    for (const l of bake.lumps) {
      if (l.a <= 0.02) continue;
      const d = el("div");
      d.style.cssText = `position:absolute;left:${l.x}px;top:${l.y}px;width:${l.r * 2}px;height:${l.r * 1.4}px;border-radius:50%;background:${l.c};opacity:${l.a}`;
      box.appendChild(d);
    }
  }
  function addLumps(color, n) {
    const top = 100 - Math.min(0.92, bake.fill) * 100; // the surface, in px from the top of the inside
    for (let i = 0; i < n; i++) bake.lumps.push({ x: rand(30, 140), y: top + rand(0, 14), r: rand(6, 12), c: color, a: 1 });
    bake.mixed = Math.max(0, bake.mixed - 0.25);
  }
  const inBowl = (p, b = { x: 205, y: 170 }) => p.x > b.x + 5 && p.x < b.x + 185 && p.y > b.y - 30 && p.y < b.y + 100;

  // ---------- The steps ----------
  const STEPS = {};

  // Weigh the flour on the scale
  STEPS.weigh = (s) => {
    const f = FOOD[s.item];
    say(`⚖️ Weigh ${s.g} g of ${f.name}. Hold the bag to pour, and let go when the scale says ${s.g}!`);
    makeBowl();
    const sc = el("div", "scale", `<div class="read">0 g</div>`);
    stage.appendChild(sc);
    const read = sc.querySelector(".read");
    const bag = place(el("div", "bag", f.icon), 70, 50);
    stage.appendChild(bag);
    gauge(`Need: ${s.g} g`);
    let g = 0, pouring = false, held = 0, startFill = bake.fill;
    const stop = () => { pouring = false; bag.classList.remove("tilt"); };
    on(bag, "pointerdown", (e) => { e.preventDefault(); pouring = true; held = 0; bag.classList.add("tilt"); try { bag.setPointerCapture(e.pointerId); } catch (err) { /* ok */ } });
    on(bag, "pointerup", stop);
    on(bag, "pointercancel", stop);
    // Scoop some out if you poured too much
    on(bowlEl, "pointerdown", () => {
      if (g <= s.g * 1.1) return;
      g = Math.max(0, g - 15);
      toast("🥄 You scooped a little out.");
      show2();
    });
    function show2() {
      read.textContent = Math.round(g) + " g";
      read.style.background = Math.abs(g - s.g) <= s.g * 0.1 ? "#b9f5c4" : g > s.g ? "#ffc9c9" : "#fff3b0";
      bake.fill = startFill + (g / s.g) * 0.28;
      renderBowl();
      gauge(g > s.g * 1.1 ? `Too much! Tap the bowl to scoop some out 🥄` : `Need: ${s.g} g`);
    }
    every((dt) => {
      if (!pouring) return;
      held += dt;
      const rate = s.g * (0.1 + Math.min(held, 1.5) * 0.15); // pours faster the longer you hold
      g += rate * dt;
      if (Math.random() < 0.8) { const d = el("div", "drop"); d.style.background = f.color; place(d, rand(236, 262), rand(150, 166)); stage.appendChild(d); setTimeout(() => d.remove(), 500); }
      show2();
    });
    doneButton("✓ That's right!", () => {
      if (g < s.g * 0.9) { toast(`Not enough yet! The scale should say ${s.g} g.`); return; }
      if (g > s.g * 1.1) oops(0.5, `That was ${Math.round(g)} g, a bit too much ${f.name}. It'll still be OK.`);
      addLumps(f.color, 5);
      nextStep();
    });
  };

  // Scoop with a spoon and carry it to the bowl without spilling
  STEPS.scoop = (s) => {
    const f = FOOD[s.item];
    say(`🥄 Add ${s.n} spoon${s.n > 1 ? "s" : ""} of ${f.name}. Dip the spoon in the jar, then carry it slowly to the bowl.`);
    makeBowl();
    const jar = place(el("div", "jar", `<div class="lid"></div><div class="stuff"></div><span style="position:relative">${f.icon}</span>`), 40, 110);
    jar.querySelector(".stuff").style.background = f.color;
    stage.appendChild(jar);
    const spoon = place(el("div", "thing spoon", `<div class="bowl-part"></div><div class="handle"></div><div class="heap"></div>`), 440, 290);
    spoon.querySelector(".heap").style.background = f.color;
    stage.appendChild(spoon);
    let count = 0, full = false, spills = 0;
    gauge(`${f.icon} ${count}/${s.n} spoons`);
    drag(spoon, {
      move(p, speed) {
        if (!full && p.x > 40 && p.x < 126 && p.y > 105 && p.y < 206) { full = true; spoon.classList.add("full"); toast("Got a spoonful! Now carry it slowly."); }
        if (full && speed > 2) {
          full = false; spoon.classList.remove("full");
          for (let i = 0; i < 6; i++) { const c = el("div", "crumb"); c.style.background = f.color; c.style.border = "1px solid #d8c8b0"; place(c, p.x + rand(-20, 20), Math.max(230, p.y + rand(0, 30))); stage.appendChild(c); }
          if (spills++ < 2) oops(0.25, "Whoa, too fast! It spilled. Go slower.");
          else toast("It spilled again. Slowly!");
        }
      },
      end(p) {
        if (full && inBowl(p)) {
          full = false; spoon.classList.remove("full");
          count++;
          bake.fill += 0.06;
          addLumps(f.color, 2);
          renderBowl();
          gauge(`${f.icon} ${count}/${s.n} spoons`);
          if (count >= s.n) { toast("Plop! All in."); later(nextStep, 600); }
        }
      },
    });
  };

  // Crack eggs on the edge of the bowl: gently!
  STEPS.crack = (s) => {
    say(`🥚 Crack ${s.n} egg${s.n > 1 ? "s" : ""}: drag ${s.n > 1 ? "each egg" : "the egg"} and tap it GENTLY on the edge of the bowl.`);
    makeBowl();
    stage.appendChild(place(el("div", "carton"), 20, 262));
    let cracked = 0;
    const shells = new Set();
    gauge(`🥚 ${cracked}/${s.n}`);
    const check = () => {
      if (cracked < s.n) return;
      if (shells.size === 0) { later(nextStep, 700); return; }
      say("🐟 Oh no, there's shell in the bowl! Tap the bits of shell to fish them out.");
    };
    for (let i = 0; i < s.n; i++) {
      const home = { x: 32 + i * 44, y: 236 };
      const egg = place(el("div", "thing egg", "🥚"), home.x, home.y);
      stage.appendChild(egg);
      let done = false;
      drag(egg, {
        move(p, speed) {
          if (done) return;
          // The rim of the bowl
          if (p.x > 215 && p.x < 385 && p.y > 158 && p.y < 196) {
            done = true;
            egg.remove();
            cracked++;
            const y = place(el("div", "yolk"), rand(250, 320), 200 - Math.min(0.92, bake.fill) * 70);
            stage.appendChild(y);
            bake.fill += 0.07;
            bake.mixed = Math.max(0, bake.mixed - 0.2);
            renderBowl();
            if (speed > 1.25) {
              toast("CRUNCH! That was too hard. Bits of shell fell in!", 3000);
              for (let j = 0; j < 3; j++) {
                const sh = place(el("div", "shell"), rand(240, 350), 210 - Math.min(0.92, bake.fill) * 70 + rand(-4, 10));
                stage.appendChild(sh);
                shells.add(sh);
                on(sh, "pointerdown", (e) => { e.stopPropagation(); sh.remove(); shells.delete(sh); toast(shells.size ? `Got it! ${shells.size} more.` : "All the shell is out. Phew!"); if (!shells.size) check(); });
              }
            } else toast("Tap... crack! Perfect. 🍳");
            gauge(`🥚 ${cracked}/${s.n}`);
            check();
          }
        },
        end() { if (!done) place(egg, home.x, home.y); },
      });
    }
    doneButton("Next ➜", () => {
      if (cracked < s.n) { toast("Crack all the eggs first!"); return; }
      if (shells.size) oops(0.5, "Crunchy shell in the batter. Yuck!");
      nextStep();
    });
  };

  // Pour milk or water up to the line
  STEPS.pour = (s) => {
    const f = FOOD[s.item];
    say(`${f.icon} Pour in the ${f.name} up to the pink line. Hold the jug to pour, let go at the line!`);
    makeBowl();
    const start = bake.fill, target = Math.min(0.86, start + 0.2);
    const mark = el("div", "line-mark", "<span>line</span>");
    mark.style.top = 170 + 6 + (1 - target) * 100 + "px";
    mark.style.left = "215px"; mark.style.right = "215px";
    stage.appendChild(mark);
    const jug = place(el("div", "jug", `<div class="liq"></div>`), 440, 60);
    jug.querySelector(".liq").style.background = f.color;
    stage.appendChild(jug);
    let pouring = false, held = 0;
    const stop = () => { pouring = false; jug.classList.remove("tilt"); };
    on(jug, "pointerdown", (e) => { e.preventDefault(); pouring = true; held = 0; jug.classList.add("tilt"); try { jug.setPointerCapture(e.pointerId); } catch (err) { /* ok */ } });
    on(jug, "pointerup", stop);
    on(jug, "pointercancel", stop);
    every((dt) => {
      if (!pouring) return;
      held += dt;
      bake.fill += (0.03 + Math.min(held, 2) * 0.07) * dt;
      bake.mixed = Math.max(0, bake.mixed - dt * 0.2);
      if (Math.random() < 0.9) { const d = el("div", "drop"); d.style.background = f.color; d.style.border = "1px solid #cfe3f0"; place(d, rand(330, 350), rand(110, 140)); stage.appendChild(d); setTimeout(() => d.remove(), 500); }
      renderBowl();
      jug.querySelector(".liq").style.height = Math.max(5, 70 - ((bake.fill - start) / 0.3) * 70) + "%";
    });
    doneButton("✓ Up to the line!", () => {
      if (bake.fill < target - 0.03) { toast("Not up to the line yet. Pour a little more!"); return; }
      if (bake.fill > target + 0.04) oops(0.5, "Over the line! A bit runny.");
      nextStep();
    });
  };

  // Whisk round and round
  STEPS.mix = (s) => {
    say(`🌀 ${s.label || "Mix it all together"}! Grab the spoon and stir round and round in the bowl, ${s.laps} times. Not too fast or it splashes!`);
    makeBowl();
    const spoon = place(el("div", "thing whisk", "🥄"), 470, 230);
    stage.appendChild(spoon);
    const C = { x: 300, y: 225 };
    let angle = null, total = 0, splashCool = 0, splashes = 0;
    const startLumps = bake.lumps.map((l) => l.a), startMixed = bake.mixed;
    gauge(`🌀 0/${s.laps}`);
    every((dt) => { if (splashCool > 0) splashCool -= dt; });
    drag(spoon, {
      move(p, speed) {
        const dx = p.x - C.x, dy = (p.y - C.y) * 1.6;
        if (Math.hypot(dx, dy) > 100) { angle = null; return; }
        const a = Math.atan2(dy, dx);
        if (angle != null) {
          let d = a - angle;
          if (d > Math.PI) d -= Math.PI * 2;
          if (d < -Math.PI) d += Math.PI * 2;
          total += Math.abs(d);
        }
        angle = a;
        if (speed > 2.4 && splashCool <= 0) {
          splashCool = 1.6;
          for (let i = 0; i < 8; i++) {
            const sp = el("div", "splash");
            sp.style.background = bake.R.batter;
            sp.style.setProperty("--dx", rand(-90, 90) + "px"); sp.style.setProperty("--dy", rand(-90, -20) + "px");
            place(sp, p.x, p.y); stage.appendChild(sp); setTimeout(() => sp.remove(), 700);
          }
          if (splashes++ < 2) oops(0.25, "Splash! Stir a bit slower.");
        }
        const prog = Math.min(1, total / (Math.PI * 2 * s.laps));
        bake.lumps.forEach((l, i) => { l.a = startLumps[i] * (1 - prog); });
        bake.mixed = startMixed + (1 - startMixed) * prog;
        renderBowl();
        gauge(`🌀 ${Math.floor(prog * s.laps)}/${s.laps}`);
        if (prog >= 1) {
          bake.lumps = [];
          bake.mixed = 1;
          renderBowl();
          spoon.style.pointerEvents = "none";
          toast("Nice and smooth! ✨");
          later(nextStep, 700);
        }
      },
    });
  };

  // Knead the dough: push it away, fold it back
  STEPS.knead = (s) => {
    say("👐 Knead the dough! Press on it and rub back and forth, left and right, until it's smooth and stretchy.");
    stage.appendChild(place(el("div", "board"), 150, 200)).style.cssText += "width:300px;height:130px";
    for (let i = 0; i < 6; i++) { const d = place(el("div", "flour-dust"), rand(170, 420), rand(215, 310)); d.style.width = d.style.height = rand(14, 30) + "px"; stage.appendChild(d); }
    const dough = place(el("div", "dough lumpy"), 240, 210);
    dough.style.width = "120px"; dough.style.height = "90px";
    stage.appendChild(dough);
    let down = false, lastX = 0, dir = 0, run = 0, count = 0;
    gauge(`👐 0%`);
    on(stage, "pointerdown", (e) => { const p = local(e); down = true; lastX = p.x; dir = 0; run = 0; try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ok */ } });
    on(stage, "pointerup", () => { down = false; });
    on(stage, "pointercancel", () => { down = false; });
    on(stage, "pointermove", (e) => {
      if (!down || count >= s.n) return;
      const p = local(e);
      const r = dough.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const dx0 = (r.left - sr.left) / k, dy0 = (r.top - sr.top) / k;
      const over = p.x > dx0 - 30 && p.x < dx0 + r.width / k + 30 && p.y > dy0 - 30 && p.y < dy0 + r.height / k + 30;
      const dx = p.x - lastX;
      lastX = p.x;
      if (!over) return;
      const nd = Math.sign(dx);
      if (nd !== 0 && nd !== dir) {
        if (run > 22) {
          count++;
          dough.style.width = (count % 2 ? 140 : 110) + "px";
          dough.style.left = (count % 2 ? 230 : 245) + "px";
          if (count > s.n * 0.55) dough.classList.remove("lumpy");
          gauge(`👐 ${Math.round((count / s.n) * 100)}%`);
          if (count >= s.n) {
            dough.style.width = "120px"; dough.style.left = "240px";
            toast("Smooth and stretchy! 👏");
            later(nextStep, 700);
          }
        }
        dir = nd; run = 0;
      }
      run += Math.abs(dx);
    });
  };

  // Let the dough rise (yeast at work!)
  STEPS.rise = () => {
    say("⏰ Let it rise! The yeast is eating and making gas bubbles. (In real life this takes about 1 hour. Here it's fast!)");
    makeBowl();
    bake.fill = 0.4; bake.lumps = []; renderBowl();
    const dough = place(el("div", "dough"), 245, 150);
    dough.style.width = "110px"; dough.style.height = "60px"; dough.style.transition = "all .4s";
    stage.appendChild(dough);
    const clock = place(el("div", "gauge", "⏰ 0 min"), 12, 10);
    stage.appendChild(clock);
    let t = 0;
    every((dt) => {
      if (t >= 5) return;
      t += dt;
      const g = Math.min(1, t / 5);
      dough.style.width = 110 + g * 60 + "px"; dough.style.height = 60 + g * 50 + "px";
      dough.style.left = 245 - g * 30 + "px"; dough.style.top = 150 - g * 48 + "px";
      clock.textContent = `⏰ ${Math.round(g * 60)} min`;
      if (t >= 5) {
        say("👉 It doubled in size! Poke it with your finger to check.");
        dough.style.cursor = "pointer";
        on(dough, "pointerdown", () => { toast("It springs back slowly. Ready to bake! 👍"); dough.style.transform = "scale(.96)"; later(nextStep, 800); });
      }
    });
  };

  // Roll the pizza dough into a big circle
  STEPS.roll = () => {
    say("🪵 Roll it out! Rub the rolling pin back and forth over the dough until it fills the circle.");
    stage.appendChild(place(el("div", "board"), 120, 90)).style.cssText += "width:360px;height:250px";
    const ring = el("div", "size-ring"); ring.style.cssText += "left:300px;top:215px;width:230px;height:230px";
    stage.appendChild(ring);
    const dough = el("div", "dough"); dough.style.transform = "translate(-50%,-50%)"; dough.style.transition = "none";
    let size = 90;
    const draw = () => { dough.style.width = dough.style.height = size + "px"; place(dough, 300, 215); };
    draw();
    stage.appendChild(dough);
    const pin = el("div", "thing");
    pin.style.cssText += "width:200px;height:26px;border-radius:13px;background:linear-gradient(#e2b98a,#b98757);border:2px solid #8a5f38;left:200px;top:300px;z-index:6";
    stage.appendChild(pin);
    gauge("🪵 0%");
    drag(pin, {
      move(p, speed) {
        if (size >= 230) return;
        const cy = p.y; // the middle of the pin
        if (Math.abs(cy - 215) < size / 2 + 10 && Math.abs(p.x - 300) < 160 && speed > 0.2) {
          size = Math.min(230, size + speed * 1.6);
          draw();
          gauge(`🪵 ${Math.round(((size - 90) / 140) * 100)}%`);
          if (size >= 230) { toast("A perfect big circle! 🍕"); pin.style.pointerEvents = "none"; later(nextStep, 700); }
        }
      },
    });
  };

  // Shapes to spread and sprinkle on
  function surfaces(on2) {
    if (on2 === "pizza") return [{ x: 300, y: 205, r: 115 }];
    if (on2 === "cake") return [{ x: 300, y: 170, r: 115, ry: 60 }]; // the top of the cake is an oval
    if (on2 === "cupcakes") return [0, 1, 2, 3, 4, 5].map((i) => ({ x: 210 + (i % 3) * 90, y: 130 + Math.floor(i / 3) * 105, r: 32 }));
    return [{ x: 300, y: 210, r: 80 }]; // the bowl
  }
  // Is a point inside a shape (circle, or oval if it has ry)? pad = stay this far inside the edge.
  function inShape(sh, x, y, pad = 0) {
    const ry = sh.ry || sh.r;
    return Math.hypot((x - sh.x) / (sh.r - pad), (y - sh.y) / (ry - pad * (ry / sh.r))) < 1;
  }
  // Draw the food you're decorating (and anything you already put on it)
  function drawFood(on2) {
    if (on2 === "pizza") {
      const d = el("div", "dough"); d.style.cssText += "width:240px;height:240px;transform:translate(-50%,-50%);left:300px;top:205px;transition:none;background:radial-gradient(circle,#f3dcae 70%,#e0b77a 100%)";
      stage.appendChild(d);
    } else if (on2 === "cake") {
      const side = el("div", "cake-side"); side.style.cssText += "left:185px;top:170px;width:230px;height:120px;background:linear-gradient(90deg,#e7b878,#f6d29a,#e7b878)";
      stage.appendChild(side);
      const top = el("div", "cake-top"); top.style.cssText += "left:185px;top:110px;width:230px;height:120px;background:#f2c98a";
      stage.appendChild(top);
    } else if (on2 === "cupcakes") {
      stage.appendChild(place(el("div", "tray"), 160, 80)).style.cssText += "width:280px;height:240px";
      for (const c of surfaces("cupcakes")) {
        const cup = place(el("div", "cup", `<div class="paper"></div>`), c.x - 29, c.y + 4);
        stage.appendChild(cup);
        const dome = el("div"); dome.style.cssText = `position:absolute;left:${c.x - 32}px;top:${c.y - 26}px;width:64px;height:40px;border-radius:50% 50% 40% 40%;background:radial-gradient(circle at 40% 30%,#f0c27c,#c98d4a);z-index:2`;
        stage.appendChild(dome);
      }
    }
    // Saved frosting or sauce
    if (bake.paint) { const img = el("img"); img.src = bake.paint; img.style.cssText = "position:absolute;left:0;top:0;width:600px;height:360px;z-index:3;pointer-events:none"; stage.appendChild(img); }
    for (const t of bake.tops) addTopping(t, false);
  }
  function addTopping(t, fall) {
    let d;
    if (t.bar) {
      d = el("div", "topping"); d.style.cssText += `width:${t.w || 10}px;height:4px;border-radius:2px;background:${t.bar};transform:translate(-50%,-50%) rotate(${t.rot}deg)`;
    } else d = el("div", "topping", t.e);
    if (t.size) d.style.fontSize = t.size + "px";
    place(d, t.x, t.y);
    if (fall) d.classList.add("fall");
    stage.appendChild(d);
  }

  // Spread frosting or tomato sauce all over
  STEPS.spread = (s) => {
    const f = FOOD[s.item];
    const what = { pizza: "the pizza", cake: "the top of the cake", cupcakes: "every cupcake" }[s.on];
    say(`${f.icon} Spread the ${f.name} all over ${what}! Press and rub until it's all covered.`);
    drawFood(s.on);
    const cv = el("canvas", "paint");
    cv.width = 600; cv.height = 360;
    stage.appendChild(cv);
    const cx = cv.getContext("2d");
    const shapes = surfaces(s.on);
    const knife = place(el("div", "thing", "🥄"), 500, 280);
    knife.style.fontSize = "44px";
    knife.style.pointerEvents = "none";
    stage.appendChild(knife);
    // Points to check how much is covered
    const pts = [];
    for (const sh of shapes) for (let x = sh.x - sh.r; x <= sh.x + sh.r; x += 8) for (let y = sh.y - sh.r; y <= sh.y + sh.r; y += 8) if (inShape(sh, x, y, 6)) pts.push([x, y]);
    let down = false, last = null, checkT = 0, finished = false;
    gauge(`${f.icon} 0%`);
    const clip = () => { cx.save(); cx.beginPath(); for (const sh of shapes) { cx.moveTo(sh.x + sh.r, sh.y); cx.ellipse(sh.x, sh.y, sh.r, sh.ry || sh.r, 0, 0, Math.PI * 2); } cx.clip(); };
    const paint = (a, b) => {
      clip();
      cx.strokeStyle = f.color; cx.lineWidth = s.on === "cupcakes" ? 26 : 38; cx.lineCap = "round";
      cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
      cx.restore();
    };
    on(stage, "pointerdown", (e) => { down = true; last = local(e); try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ok */ } paint(last, { x: last.x + 0.1, y: last.y }); });
    on(stage, "pointerup", () => { down = false; });
    on(stage, "pointercancel", () => { down = false; });
    on(stage, "pointermove", (e) => {
      const p = local(e);
      place(knife, p.x - 8, p.y - 40);
      if (!down || finished) return;
      paint(last, p);
      last = p;
      const now = performance.now();
      if (now - checkT < 150) return;
      checkT = now;
      const data = cx.getImageData(0, 0, 600, 360).data;
      let got = 0;
      for (const [x, y] of pts) if (data[(y * 600 + x) * 4 + 3] > 0) got++;
      const pct = got / pts.length;
      gauge(`${f.icon} ${Math.round(pct * 100)}%`);
      if (pct >= 0.85) {
        finished = true;
        // Fill in the last little gaps
        clip(); cx.fillStyle = f.color; cx.fillRect(0, 0, 600, 360); cx.restore();
        bake.paint = cv.toDataURL();
        toast("All covered! 😋");
        later(nextStep, 700);
      }
    });
  };

  // Sprinkle: tap to drop things on top
  STEPS.sprinkle = (s) => {
    const top = s.item === "topping" ? order.topping : null;
    const f = FOOD[s.item] || { icon: top.e, name: top.name };
    const where = { pizza: "on the pizza", cake: "on the cake", cupcakes: "on the cupcakes", bowl: "into the bowl" }[s.on];
    say(`${f.icon} Tap to sprinkle ${s.n} ${s.item === "choc" ? "chocolate chips" : s.item === "cheese" ? "pinches of cheese" : f.name} ${where}!`);
    if (s.on === "bowl") makeBowl(); else drawFood(s.on);
    const shapes = surfaces(s.on);
    let count = 0;
    gauge(`${f.icon} 0/${s.n}`);
    on(stage, "pointerdown", (e) => {
      if (count >= s.n) return;
      const p = local(e);
      const hit = s.on === "bowl" ? inBowl(p) && p.y < 260 : shapes.some((sh) => inShape(sh, p.x, p.y, 4));
      let t;
      if (s.item === "sprinkles") t = { x: p.x, y: p.y, bar: pick(SPRINKLE_COLORS), rot: rand(0, 180) };
      else if (s.item === "cheese") t = { x: p.x, y: p.y, bar: "#ffe27a", rot: rand(0, 180), w: 16 };
      else if (s.item === "choc") t = { x: p.x, y: p.y, e: "🍫", size: 16 };
      else t = { x: p.x, y: p.y, e: top.e, size: 26 };
      if (!hit) {
        t.y = Math.max(p.y, 250);
        addTopping(t, true);
        toast("Missed! It fell on the table.");
        return;
      }
      count++;
      if (s.on === "bowl") { addTopping(t, true); bake.made++; }
      else { bake.tops.push(t); addTopping(t, true); }
      // Sprinkles and cheese drop a few at a time
      if (t.bar) for (let i = 0; i < 3; i++) { const t2 = { ...t, x: p.x + rand(-14, 14), y: p.y + rand(-14, 14), rot: rand(0, 180), bar: s.item === "sprinkles" ? pick(SPRINKLE_COLORS) : t.bar }; if (shapes.some((sh) => inShape(sh, t2.x, t2.y, 4))) { bake.tops.push(t2); addTopping(t2, true); } }
      gauge(`${f.icon} ${count}/${s.n}`);
      if (count >= s.n) { toast("Looks great! ✨"); later(nextStep, 700); }
    });
  };

  // Roll balls of cookie dough and put them on the tray
  STEPS.shape = (s) => {
    say(`⚪ Make ${s.n} balls of dough: grab some dough from the bowl and put each one on a dashed circle on the tray.`);
    makeBowl(20, 170);
    stage.appendChild(place(el("div", "tray"), 260, 110)).style.cssText += "width:300px;height:190px";
    const spots = [];
    for (let i = 0; i < s.n; i++) {
      const x = 285 + (i % 3) * 95, y = 135 + Math.floor(i / 3) * 85;
      const sp = place(el("div", "spot"), x, y);
      stage.appendChild(sp);
      spots.push({ x: x + 26, y: y + 26, full: false });
    }
    let ball = null, count = 0;
    gauge(`⚪ 0/${s.n}`);
    on(stage, "pointerdown", (e) => {
      const p = local(e);
      if (!inBowl(p, { x: 20, y: 170 })) return;
      ball = el("div", "ball" + (bake.r === "cookies" ? " chips" : ""));
      place(ball, p.x - 23, p.y - 23);
      stage.appendChild(ball);
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
    });
    on(stage, "pointermove", (e) => { if (ball) { const p = local(e); place(ball, p.x - 23, p.y - 23); } });
    const drop = (e) => {
      if (!ball) return;
      const p = local(e);
      const sp = spots.find((o) => !o.full && Math.hypot(o.x - p.x, o.y - p.y) < 34);
      if (sp) {
        sp.full = true; place(ball, sp.x - 23, sp.y - 23);
        count++;
        gauge(`⚪ ${count}/${s.n}`);
        if (count >= s.n) { toast("All on the tray! Into the oven next."); later(nextStep, 700); }
      } else { ball.remove(); toast("Put it on a dashed circle!"); }
      ball = null;
    };
    on(stage, "pointerup", drop);
    on(stage, "pointercancel", drop);
  };

  // Fill cupcake cups (or the cake tin) with batter
  STEPS.fill = (s) => {
    const many = s.n > 1;
    say(many ? `🧁 Fill ${s.n} cups about 2/3 full: grab batter from the bowl with the spoon and hold it over each cup. Don't overfill!` : "🍰 Pour the batter into the tin: grab it from the bowl and hold it over the tin until it reaches the line.");
    makeBowl(10, 175);
    const cups = [];
    if (many) {
      stage.appendChild(place(el("div", "tray"), 250, 90)).style.cssText += "width:320px;height:210px";
      for (let i = 0; i < s.n; i++) {
        const x = 275 + (i % 3) * 100, y = 115 + Math.floor(i / 3) * 95;
        const cup = place(el("div", "cup", `<div class="paper"></div><div class="bat"></div><div class="mark" style="top:${52 * 0.3}px"></div>`), x, y);
        stage.appendChild(cup);
        cups.push({ el: cup, x, y, w: 58, h: 52, v: 0, spilled: false });
      }
    } else {
      const tin = place(el("div", "tin", `<div class="bat"></div><div class="mark" style="position:absolute;left:4px;right:4px;top:30%;border-top:2px dashed #fff"></div>`), 300, 120);
      tin.style.width = "230px"; tin.style.height = "150px";
      stage.appendChild(tin);
      cups.push({ el: tin, x: 300, y: 120, w: 230, h: 150, v: 0, spilled: false });
    }
    let ladle = null, over = null;
    const good = () => cups.filter((c) => c.v >= 0.55).length;
    gauge(many ? `🧁 0/${s.n}` : "🍰 0%");
    on(stage, "pointerdown", (e) => {
      const p = local(e);
      if (!inBowl(p, { x: 10, y: 175 })) { toast("Grab some batter from the bowl first!"); return; }
      ladle = place(el("div", "ladle", "🥄"), p.x - 22, p.y - 40);
      stage.appendChild(ladle);
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
    });
    on(stage, "pointermove", (e) => {
      if (!ladle) return;
      const p = local(e);
      place(ladle, p.x - 22, p.y - 40);
      over = cups.find((c) => p.x > c.x - 10 && p.x < c.x + c.w + 10 && p.y > c.y - 50 && p.y < c.y + c.h);
    });
    const up = () => { if (ladle) { ladle.remove(); ladle = null; over = null; } };
    on(stage, "pointerup", up);
    on(stage, "pointercancel", up);
    let finished = false;
    every((dt) => {
      if (!ladle || !over || finished) return;
      over.v += dt * (many ? 0.55 : 0.3);
      over.el.querySelector(".bat").style.height = Math.min(100, over.v * 100) + "%";
      over.el.querySelector(".bat").style.background = bake.R.batter;
      if (over.v > 1 && !over.spilled) {
        over.spilled = true;
        oops(0.25, many ? "That cup is too full! It'll spill over in the oven." : "The tin is too full!");
      }
      gauge(many ? `🧁 ${good()}/${s.n}` : `🍰 ${Math.round(Math.min(1, over.v / 0.7) * 100)}%`);
      if (good() === cups.length) {
        finished = true;
        toast(many ? "All cups filled! 🧁" : "Just right! 🍰");
        later(nextStep, 900);
      }
    });
  };

  // Put the birthday candles on: one for each year
  STEPS.candles = () => {
    const n = order.age;
    say(`🕯️ They're turning ${n}! Drag ${n} candles from the box onto the cake.`);
    drawFood("cake");
    const box = place(el("div", "plate", "🕯️🕯️"), 20, 260);
    box.style.cursor = "grab";
    stage.appendChild(box);
    let count = 0, held = null;
    gauge(`🕯️ 0/${n}`);
    on(box, "pointerdown", (e) => {
      e.stopPropagation();
      if (count >= n) return;
      const p = local(e);
      held = place(el("div", "thing candle", "🕯️"), p.x - 17, p.y - 30);
      stage.appendChild(held);
      try { box.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
    });
    on(box, "pointermove", (e) => { if (held) { const p = local(e); place(held, p.x - 17, p.y - 30); } });
    const up = (e) => {
      if (!held) return;
      const p = local(e);
      if (Math.hypot((p.x - 300) / 115, (p.y - 170) / 60) < 1) {
        bake.tops.push({ x: p.x, y: p.y - 12, e: "🕯️", size: 34 });
        held.remove();
        addTopping(bake.tops[bake.tops.length - 1], true);
        count++;
        gauge(`🕯️ ${count}/${n}`);
        if (count >= n) { toast(`${n} candles! 🎉`); later(nextStep, 700); }
      } else { held.remove(); toast("Put it on the top of the cake!"); }
      held = null;
    };
    on(box, "pointerup", up);
    on(box, "pointercancel", up);
  };

  // The oven: set the right temperature, wait until it's hot, then take it out when it's golden
  STEPS.oven = (s) => {
    const R = bake.R;
    say(`🔥 Turn the knob to ${s.temp}°C (that's ${F(s.temp)}°F), then press "Turn on".`);
    const ov = el("div", "oven", `<div class="knob"></div><div class="temp">50°C</div><div class="therm"><i></i></div><div class="therm-l">cold</div><div class="door"><div class="glow"></div><div class="food"></div></div>`);
    stage.appendChild(ov);
    const knob = ov.querySelector(".knob"), tempEl = ov.querySelector(".temp"), therm = ov.querySelector(".therm i"), thermL = ov.querySelector(".therm-l"), food = ov.querySelector(".food");
    const tray = place(el("div", "thing", R.icon), 70, 200);
    tray.style.cssText += "font-size:60px;width:130px;height:70px;border-radius:10px;background:#9aa7b0;border:4px solid #77838c;display:grid;place-items:center;filter:none";
    tray.style.pointerEvents = "none"; // you can pick it up once the oven is hot
    stage.appendChild(tray);
    const raw = "brightness(1.35) saturate(.35)";
    tray.style.filter = raw;
    let temp = 50, onNow = false, hot = 0, inside = false, p = 0, rang = false, outDone = false;
    // Turning the knob
    let kd = false;
    const setFromPoint = (pt) => {
      const r = knob.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const cx = (r.left - sr.left + r.width / 2) / k, cy = (r.top - sr.top + r.height / 2) / k;
      let a = (Math.atan2(pt.y - cy, pt.x - cx) * 180) / Math.PI + 90; // 0 = straight up
      if (a < 0) a += 360;
      a = Math.min(270, a > 315 ? 0 : a);
      temp = 50 + Math.round(((a / 270) * 210) / 10) * 10;
      knob.style.transform = `rotate(${a}deg)`;
      tempEl.textContent = `${temp}°C`;
    };
    on(knob, "pointerdown", (e) => { if (onNow) return; e.preventDefault(); kd = true; try { knob.setPointerCapture(e.pointerId); } catch (err) { /* ok */ } setFromPoint(local(e)); });
    on(knob, "pointermove", (e) => { if (kd) setFromPoint(local(e)); });
    on(knob, "pointerup", () => { kd = false; });
    const btn = doneButton("🔥 Turn on", () => {
      if (onNow) return;
      if (Math.abs(temp - s.temp) > 10) { toast(`Check the recipe! ${R.icon} bakes at ${s.temp}°C.`); return; }
      onNow = true;
      ov.classList.add("on");
      btn.hidden = true;
      say("🌡️ Preheating... wait until the oven is hot!");
    });
    btn.style.right = "auto"; btn.style.left = "12px"; // not on top of the oven
    // Put the tray in
    drag(tray, {
      end(pt) {
        if (hot < 1) { place(tray, 70, 200); return; }
        if (pt.x > 340 && pt.x < 570 && pt.y > 90 && pt.y < 250) {
          inside = true;
          tray.remove();
          food.textContent = R.icon;
          food.style.filter = raw;
          say("👀 Watch it through the window. Take it out when it's GOLDEN, not burnt!");
          stage.appendChild(el("div", "bakebar", "<i></i>"));
          stage.appendChild(el("div", "bakebar-l", "<span>raw</span><span>golden 😋</span><span>dark</span><span>burnt</span>"));
          const out = doneButton("🧤 Take it out!", () => takeOut());
          out.style.top = "320px";
        } else place(tray, 70, 200);
      },
    });
    function takeOut() {
      if (outDone) return;
      outDone = true;
      if (p < 0.6) oops(1, "Too soon! It's still raw and gooey inside.");
      else if (p < 0.8) toast("Perfect! Golden brown! 😋", 2500);
      else if (p < 0.95) oops(0.5, "A little too dark, but still yummy.");
      else oops(1.5, "Oh no, it's burnt! 💨");
      bake.baked = Math.min(1.1, p);
      later(nextStep, 1300);
    }
    every((dt) => {
      if (onNow && hot < 1) {
        hot = Math.min(1, hot + dt / 2.5);
        therm.style.width = hot * 100 + "%";
        thermL.textContent = hot < 1 ? `${Math.round(50 + hot * (s.temp - 50))}°C` : "HOT! ✔";
        if (hot >= 1) {
          say("✔ It's hot! Drag the tray into the oven.");
          tray.style.pointerEvents = "";
          tray.style.cursor = "grab";
        }
      }
      if (inside && !outDone) {
        p += dt / 7;
        const bar = stage.querySelector(".bakebar i");
        if (bar) bar.style.left = Math.min(100, p * 100) + "%";
        // raw → golden → brown → burnt
        let f;
        if (p < 0.6) f = `brightness(${1.35 - (p / 0.6) * 0.35}) saturate(${0.35 + (p / 0.6) * 0.65})`;
        else if (p < 0.8) f = "none";
        else if (p < 0.95) f = `brightness(${1 - ((p - 0.8) / 0.15) * 0.35}) sepia(.4)`;
        else f = "brightness(.25) sepia(1)";
        food.style.filter = f;
        if (p >= 0.6 && !rang) { rang = true; if (has("bell")) { toast("🔔 DING! It's golden!"); say("🔔 DING! It's golden! Take it out now!"); } }
        if (p >= 0.95 && Math.random() < 0.12) { const sm = place(el("div", "smoke", "💨"), rand(400, 480), 90); stage.appendChild(sm); setTimeout(() => sm.remove(), 1400); }
        if (p >= 1.08) takeOut();
      }
    });
  };

  // Pancakes on the stove: pour, wait for bubbles, flip, then onto the plate
  STEPS.pan = (s) => {
    say("🍳 Pancakes cook on MEDIUM heat. Pick the heat first!");
    const stove = place(el("div", "stove", `<div class="flame">🔥</div>`), 150, 200);
    stage.appendChild(stove);
    stage.appendChild(el("div", "pan-handle"));
    const pan = el("div", "pan");
    stage.appendChild(pan);
    const plate = place(el("div", "plate"), 20, 270);
    stage.appendChild(plate);
    const heat = el("div", "heat", `<button type="button" data-h="low">Low</button><button type="button" data-h="med">Medium</button><button type="button" data-h="high">High</button>`);
    place(heat, 210, 326);
    stage.appendChild(heat);
    const spat = place(el("div", "thing spatula", "🍳"), 480, 250);
    stage.appendChild(spat);
    const C = { x: 300, y: 200 };
    let lit = false, made = 0, cake = null, size = 0, phase = "idle", cook = 0, pouring = false;
    const ring = el("div", "size-ring"); ring.style.cssText += `left:${C.x}px;top:${C.y}px;width:120px;height:66px;display:none`;
    stage.appendChild(ring);
    gauge(`🥞 0/${s.n}`);
    heat.querySelectorAll("button").forEach((b) => on(b, "click", (e) => {
      e.stopPropagation();
      const h = b.dataset.h;
      if (h === "low") { toast("Too low: the pancake would take forever and come out pale."); return; }
      if (h === "high") { toast("Too high: it would burn outside and stay raw inside!"); return; }
      heat.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      lit = true; stove.classList.add("on");
      newCake();
    }));
    on(heat, "pointerdown", (e) => e.stopPropagation());
    function newCake() {
      phase = "pour"; size = 0; cook = 0;
      ring.style.display = "";
      say("🥣 Press and hold on the pan to pour the batter. Let go when it fills the dashed circle!");
    }
    function drawCake() {
      if (!cake) return;
      cake.style.width = size * 2 + "px"; cake.style.height = size * 1.1 + "px";
      place(cake, C.x, C.y);
    }
    on(pan, "pointerdown", (e) => {
      if (!lit) { toast("Pick the heat first!"); return; }
      if (phase !== "pour") return;
      e.preventDefault();
      pouring = true;
      if (!cake) { cake = el("div", "pancake"); stage.appendChild(cake); }
      try { pan.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
    });
    const stopPour = () => {
      if (!pouring) return;
      pouring = false;
      if (size < 10) return;
      ring.style.display = "none";
      if (size < 46) oops(0.25, "That pancake is a bit small.");
      else if (size > 74) oops(0.25, "Too much batter! It runs everywhere.");
      phase = "side1"; cook = 0;
      say("👀 Wait for bubbles. When they pop, flip it: drag the spatula onto the pancake and flick it UP!");
    };
    on(pan, "pointerup", stopPour);
    on(pan, "pointercancel", stopPour);
    function flip() {
      cake.classList.remove("flip"); void cake.offsetWidth; cake.classList.add("flip");
      if (cook < 0.55) oops(0.5, "Too early! The batter was still runny. Messy flip!");
      else if (cook > 0.9) oops(0.5, "Oops, that side got too dark.");
      else toast("Great flip! 🙌");
      cake.querySelectorAll(".bub").forEach((b) => b.remove());
      phase = "side2"; cook = 0;
      later(() => { cake.style.background = "#e9b866"; }, 250);
      say("⏳ Now cook the other side. Slide it onto the plate when it's golden!");
      const out = doneButton("🍽️ Onto the plate!", () => {
        out.remove();
        if (cook < 0.5) oops(0.5, "The second side was still pale.");
        else if (cook > 0.95) oops(0.5, "The second side got too dark.");
        made++;
        cake.remove(); cake = null;
        plate.textContent = "🥞".repeat(made);
        gauge(`🥞 ${made}/${s.n}`);
        if (made >= s.n) { phase = "done"; toast("A yummy stack! 🥞"); later(nextStep, 800); }
        else newCake();
      });
    }
    drag(spat, {
      move(p, speed, st) {
        if (phase !== "side1" || !cake) return;
        if (Math.hypot((p.x - C.x) / (size + 10), (p.y - C.y) / (size * 0.6 + 10)) < 1 && st.vy < -0.9) flip();
      },
      end() { place(spat, 480, 250); },
    });
    every((dt) => {
      if (pouring && size < 90) { size += dt * 34; drawCake(); }
      if (phase === "side1" && cake) {
        cook += dt / 5;
        const want = Math.floor(Math.min(1, cook) * 14);
        while (cake.querySelectorAll(".bub").length < want) {
          const b = el("div", "bub");
          b.style.left = rand(15, 82) + "%"; b.style.top = rand(20, 75) + "%";
          cake.appendChild(b);
        }
        if (cook > 0.55) cake.querySelectorAll(".bub").forEach((b) => { b.style.background = "rgba(120,80,30,.35)"; });
        if (cook > 1.3) { toast("It's getting burnt! Flip it!"); cook = 1.3; }
      }
      if (phase === "side2" && cake) {
        cook += dt / 4;
        if (cook > 0.95) cake.style.background = "#a8662c";
      }
    });
  };

  // ---------- Recipe paper ----------
  function stepHowTo(s) {
    const f = FOOD[s.item];
    switch (s.t) {
      case "weigh": return `Weigh <b>${s.g} g of ${f.name}</b> on the scale. Hold the bag to pour, let go to stop.`;
      case "scoop": return `Add <b>${s.n} spoon${s.n > 1 ? "s" : ""} of ${f.name}</b>. Carry the spoon slowly so it doesn't spill.`;
      case "crack": return `Crack <b>${s.n} egg${s.n > 1 ? "s" : ""}</b>. Tap gently on the edge of the bowl.`;
      case "pour": return `Pour in the <b>${f.name}</b> up to the line.`;
      case "mix": return `${s.label || "Mix it all together"}: stir round and round <b>${s.laps} times</b>. Not too fast!`;
      case "knead": return "<b>Knead</b> the dough: rub back and forth until it's smooth.";
      case "rise": return "Let it <b>rise</b> until it's twice as big, then poke it.";
      case "roll": return "<b>Roll</b> it out into a big circle.";
      case "spread": return `Spread the <b>${f.name}</b> all over.`;
      case "sprinkle": return s.item === "topping" ? `Put on <b>${s.n} ${order.topping.name}</b> ${order.topping.e}.` : `Sprinkle on <b>${s.item === "choc" ? "chocolate chips" : f.name}</b>.`;
      case "shape": return `Make <b>${s.n} balls</b> of dough and put them on the tray.`;
      case "fill": return s.n > 1 ? `Fill <b>${s.n} paper cups</b> about 2/3 full.` : "Pour the batter into the <b>cake tin</b>.";
      case "oven": return `<span class="oven-note">Bake at ${s.temp}°C (${F(s.temp)}°F)</span>. Take it out when it's <b>golden</b>!`;
      case "pan": return `Cook <b>${s.n} pancakes</b> on medium heat. Flip when the bubbles pop!`;
      case "candles": return `Put on <b>${order.age} candles</b>, one for each year.`;
    }
    return "";
  }
  function showPaper(then) {
    const R = bake.R;
    const needs = Object.keys(R.use).map((k2) => `<span>${FOOD[k2].icon} ${FOOD[k2].name}</span>`).join("");
    $("paperSheet").innerHTML = `<h3>${R.icon} ${R.name}</h3>
      <div><b>You need:</b></div><div class="needs">${needs}${order.topping && bake.r === "pizza" ? `<span>${order.topping.e} ${order.topping.name}</span>` : ""}</div>
      <ol>${R.steps.map((s) => `<li>${stepHowTo(s)}</li>`).join("")}</ol>
      <button class="big-btn" type="button" id="paperGo">${then ? "👩‍🍳 Let's bake!" : "Got it 👍"}</button>`;
    show("paperScreen", true);
    $("paperGo").onclick = () => { show("paperScreen", false); if (then) then(); };
  }
  $("paperBtn").addEventListener("click", () => { if (bake) showPaper(null); });

  // ---------- Selling it ----------
  function finishBake() {
    resetStage();
    const R = bake.R;
    const stars = Math.max(1, Math.min(3, Math.round(bake.score)));
    let pay = Math.round(R.price * [0, 0.6, 0.8, 1][stars] * (has("case") ? 1.2 : 1));
    const tip = stars === 3 ? 2 + Math.floor(Math.random() * 4) + (has("sign") ? 2 : 0) : 0;
    save.money += pay + tip;
    save.earned += pay + tip;
    save.sold++;
    store();
    $("resArt").textContent = order.who + " " + R.icon;
    $("resTitle").textContent = ["", "Hmm... thanks.", "Yummy! Thank you!", "WOW! The best I've ever had!"][stars];
    $("resStars").textContent = "⭐".repeat(stars) + "☆".repeat(3 - stars);
    const tips = bake.oopsList.length ? ` Next time: ${bake.oopsList.slice(0, 2).join(" ")}` : " You did every step perfectly!";
    $("resText").textContent = `They paid 💰${pay}${tip ? ` and gave you a 💰${tip} tip` : ""}!${tips}`;
    $("resFact").innerHTML = `<b>💡 Real fact:</b> ${R.fact}`;
    show("resultScreen", true);
    bake = null;
    show("kitchenScreen", false);
  }
  $("resBtn").addEventListener("click", () => {
    show("resultScreen", false);
    if (!save.won && save.earned >= GOAL) {
      save.won = true; store();
      openBook("🏆", "Best Bakery in Town!", `<p style="text-align:center">You've earned 💰${save.earned} from your baking! Everyone in town says your bakery is the best. Here's a golden trophy for your shop! 🏆</p><p style="text-align:center">Keep baking: there are always more hungry customers!</p>`);
    }
    show("frontScreen", true);
    newCustomer();
  });

  // ---------- Shop ----------
  let tab = "food";
  function renderShop() {
    $("shopMoney").textContent = save.money;
    document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    const list = $("shopList");
    list.innerHTML = "";
    const row = (ico, title, small, label, can, fn, locked) => {
      const r = el("div", "item" + (locked ? " locked" : ""), `<div class="ico">${ico}</div><div class="info"><b>${title}</b><small>${small}</small></div>`);
      const b = el("button", null, label); b.type = "button"; b.disabled = !can;
      b.addEventListener("click", fn);
      r.appendChild(b);
      list.appendChild(r);
    };
    if (tab === "food") {
      for (const it of BUY) {
        const f = FOOD[it.id];
        row(f.icon, `${f.name[0].toUpperCase() + f.name.slice(1)} ×${it.n}`, `${it.desc} You have ${save.stock[it.id] || 0}.`, `💰${it.price}`, save.money >= it.price, () => {
          save.money -= it.price; save.stock[it.id] = (save.stock[it.id] || 0) + it.n; store(); renderShop(); toast(`Bought ${f.icon} ${f.name}!`);
        });
      }
    } else if (tab === "recipes") {
      for (const r of RECIPE_ORDER) {
        const R = RECIPES[r], got = save.recipes.includes(r);
        const needs = Object.keys(R.use).map((k2) => FOOD[k2].icon).join("");
        row(R.icon, R.name, got ? `You know this one! Sells for 💰${R.price}. Needs ${needs}` : `Learn it and sell it for 💰${R.price}. Needs ${needs}`, got ? "✓ Known" : `💰${R.cost}`, !got && save.money >= R.cost, () => {
          save.money -= R.cost; save.recipes.push(r); store(); renderShop(); toast(`New recipe: ${R.icon} ${R.name}! Customers will start ordering it.`, 3500);
        }, !got);
      }
    } else {
      for (const t of THINGS) {
        const got = has(t.id);
        row(t.icon, t.name, t.desc, got ? "✓ Got it" : `💰${t.price}`, !got && save.money >= t.price, () => {
          save.money -= t.price; save.things.push(t.id); store(); renderShop(); toast(`${t.icon} ${t.name}!`);
        });
      }
    }
  }
  document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => { tab = b.dataset.tab; renderShop(); }));
  $("shopBtn").addEventListener("click", () => { tab = "food"; renderShop(); show("shopScreen", true); });
  $("shopClose").addEventListener("click", () => { show("shopScreen", false); renderFront(); });

  // ---------- Recipe book and pantry ----------
  function openBook(art, title, html) {
    $("bookArt").textContent = art; $("bookTitle").textContent = title; $("bookBody").innerHTML = html;
    show("bookScreen", true);
  }
  $("bookBtn").addEventListener("click", () => {
    openBook("📖", "My Recipes", `<div class="list">${RECIPE_ORDER.map((r) => {
      const R = RECIPES[r], got = save.recipes.includes(r);
      return `<div class="item${got ? "" : " locked"}"><div class="ico">${got ? R.icon : "🔒"}</div><div class="info"><b>${R.name}</b>${got ? ` · 💰${R.price}` : ` · buy it in the shop for 💰${R.cost}`}<small>${got ? R.fact : "Learn this recipe in the 🛒 Shop."}</small></div></div>`;
    }).join("")}</div>`);
  });
  $("pantryBtn").addEventListener("click", () => {
    const items = BUY.map((b) => `<span class="${(save.stock[b.id] || 0) ? "" : "out"}">${FOOD[b.id].icon} ${FOOD[b.id].name}: <b>${save.stock[b.id] || 0}</b></span>`).join("");
    openBook("🧺", "My Pantry", `<div class="pantry">${items}</div><p style="font-size:14px">Every bake uses some ingredients. Buy more in the 🛒 Shop. Water, frosting, sprinkles, candles and pizza toppings are free!</p>`);
  });
  $("bookClose").addEventListener("click", () => show("bookScreen", false));
  $("skipBtn").addEventListener("click", () => { newCustomer(); toast("👋 A new customer came in!"); });
  $("bakeBtn").addEventListener("click", () => { if (missing(order.recipe).length === 0) startBake(); });

  // ---------- Start ----------
  const old = load();
  $("saveInfo").textContent = old ? `Your bakery: 💰${old.money}, ${old.sold} sold, ${old.recipes.length} recipes` : "";
  $("startBtn").textContent = old ? "Open my bakery! 🔑" : "Open my bakery! 🔑";
  $("startBtn").addEventListener("click", () => {
    save = load() || fresh();
    store();
    show("startScreen", false);
    show("frontScreen", true);
    newCustomer();
  });
})();
