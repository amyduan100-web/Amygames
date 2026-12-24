// Mad Lab — real experiments, done step by step the way you'd really do them.
// Measure it, add it, stir it, then hope it doesn't hit the ceiling.
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = "amygames.madlab.save.v2";
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const money = (n) => (Math.round(n * 100) % 100 === 0 ? String(Math.round(n)) : n.toFixed(2));
  const shuffle = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const el = (tag, cls, html) => {
    const d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  };

  // ---------- the ladder ----------
  const LABS = [
    { icon: "📦", name: "Bedroom floor", cost: 0, bg: "linear-gradient(#2b3a4d,#18222e)" },
    { icon: "🌿", name: "Garden table", cost: 20, bg: "linear-gradient(#2f4a35,#18261d)" },
    { icon: "🛖", name: "The shed", cost: 60, bg: "linear-gradient(#4a3a2c,#241d16)" },
    { icon: "🚗", name: "Garage", cost: 150, bg: "linear-gradient(#39404a,#1d2229)" },
    { icon: "🕳️", name: "Basement", cost: 400, bg: "linear-gradient(#2a3242,#12171f)" },
    { icon: "🔬", name: "Real lab", cost: 900, bg: "linear-gradient(#1e3247,#0b141c)" },
  ];

  const HOUSES = [
    { icon: "🛏️", name: "Tiny bedroom", cost: 0 },
    { icon: "🏠", name: "Little house", cost: 120 },
    { icon: "🏡", name: "Big house", cost: 400 },
    { icon: "🏰", name: "Mansion", cost: 1200 },
  ];

  const TIERS = [
    { icon: "🛏️", name: "Bedroom show", fans: 0, mul: 1, crowd: 3 },
    { icon: "🎂", name: "Birthday party", fans: 30, mul: 1.6, crowd: 8 },
    { icon: "🏫", name: "School assembly", fans: 90, mul: 2.4, crowd: 11 },
    { icon: "📺", name: "Local TV", fans: 220, mul: 3.6, crowd: 11 },
    { icon: "🎪", name: "Science fair", fans: 500, mul: 5.5, crowd: 11 },
    { icon: "🎓", name: "University", fans: 1000, mul: 8, crowd: 11 },
  ];

  // ---------- recipes ----------
  // Every step is something you really do with your hands, like in real life:
  // carry a spoonful without spilling it, tip the bottle and pour slowly, squeeze a dropper one drop at a time,
  // stir round and round, rub a balloon on a wool jumper. Grab the wrong jar and that's a real mistake.
  const S = {
    scoop: (item, icon, n, decoys) => ({ do: "scoop", item, icon, n, decoys }),
    drops: (item, icon, n, color, decoys) => ({ do: "drops", item, icon, n, color, decoys }),
    pour: (item, icon, to, color, decoys, opt) => Object.assign({ do: "pour", item, icon, to, color, decoys }, opt || {}),
    stir: (laps, tool) => ({ do: "stir", laps, tool: tool || "🥄" }),
    place: (item, icon, decoys, opt) => Object.assign({ do: "place", item, icon, decoys }, opt || {}),
    balloon: (part) => ({ do: "balloon", part }),
    punch: (n) => ({ do: "punch", n }),
    sink: () => ({ do: "sink" }),
    pump: () => ({ do: "pump" }),
    dropIn: (item, icon, decoys) => ({ do: "dropin", item, icon, decoys }),
    run: () => ({ do: "run" }),
    paint: () => ({ do: "paint" }),
    heat: () => ({ do: "heat" }),
    wrap: (n) => ({ do: "wrap", n }),
    wire: () => ({ do: "wire" }),
    attract: (n) => ({ do: "attract", n }),
    dab: (item, icon, decoys) => ({ do: "dab", item, icon, decoys }),
    lava: (n, color) => ({ do: "lava", n, color }),
    grow: (n) => ({ do: "grow", n }),
  };

  const EXPS = [
    {
      id: "volcano", icon: "🌋", name: "Volcano", pay: 3, lab: 0, cup: "bottle",
      recipe: [
        S.scoop("baking soda", "📦", 2, [["🌾", "flour"], ["🧂", "salt"]]),
        S.drops("dish soap", "🧼", 3, "#7fd0c4", [["🫒", "oil"], ["🍋", "lemon juice"]]),
        S.drops("red food dye", "🎨", 2, "#d8433a", [["🧃", "juice"], ["☕", "coffee"]]),
        S.pour("vinegar", "🍶", 0.55, "#e9dc9e", [["💧", "water"], ["🧃", "juice"]],
          { ask: "Last of all, pour in the vinegar... then get ready! Hold it low to pour slowly." }),
      ],
      fact: "Baking soda is a base and vinegar is an acid. Together they make carbon dioxide — those bubbles are a gas you just made. The soap traps the bubbles so it foams up like lava!",
    },
    {
      id: "slime", icon: "🫧", name: "Slime", pay: 4, lab: 0,
      recipe: [
        S.pour("glue", "🧴", 0.5, "#f4f2ea", [["💧", "water"], ["🥛", "milk"]]),
        S.scoop("baking soda", "📦", 1, [["🧂", "salt"], ["🍬", "sugar"]]),
        S.pour("contact lens solution", "👓", 0.3, "#dfeaf5", [["🫒", "oil"], ["🍶", "vinegar"]]),
        S.stir(4),
      ],
      fact: "The solution has borax in it. Borax links the long molecules in glue together, so the chains stretch and slide but can't pull apart — that's slime.",
    },
    {
      id: "balloon", icon: "🎈", name: "Static balloon", pay: 4, lab: 0, cup: "none",
      recipe: [S.balloon("rub"), S.balloon("lift"), S.balloon("wall")],
      fact: "Rubbing the balloon on a wool jumper scrapes tiny electrons off the wool onto the balloon. That's static electricity! It pulls on paper and even sticks to the wall. Touch metal and the electrons zap away.",
    },
    {
      id: "egg", icon: "🥚", name: "Floating egg", pay: 4, lab: 1, cup: "glass",
      recipe: [
        S.pour("water", "💧", 0.6, "#9fd0ef", [["🧃", "juice"], ["🥛", "milk"]]),
        S.scoop("salt", "🧂", 4, [["🍬", "sugar"], ["🌾", "flour"]]),
        S.stir(3),
        S.place("egg", "🥚", [["🥔", "a potato"], ["🍋", "a lemon"]], { gentle: true, ask: "Lower the egg in gently. If you drop it from high up, it cracks!" }),
      ],
      fact: "Salt water is denser than the egg. Add enough salt and the egg can't push it out of the way, so it floats instead of sinking.",
    },
    {
      id: "milk", icon: "🥛", name: "Magic milk", pay: 5, lab: 1, cup: "dish", foam: false,
      recipe: [
        S.pour("milk", "🥛", 0.4, "#fbfaf4", [["💧", "water"], ["🧃", "juice"]]),
        S.drops("red food dye", "🔴", 2, "#e0435a", [["☕", "coffee"], ["🍋", "lemon juice"]]),
        S.drops("blue food dye", "🔵", 2, "#3a7bd5", [["🫒", "oil"], ["🧃", "juice"]]),
        S.drops("yellow food dye", "🟡", 2, "#f2c230", [["🍶", "vinegar"], ["💧", "water"]]),
        S.dab("dish soap", "🧼", [["🧂", "salt water"], ["💧", "water"]]),
      ],
      fact: "Milk has tiny drops of fat in it. Dish soap grabs onto the fat and pulls on the top of the milk, so the milk races away from the soap and carries the colours with it in swirls!",
    },
    {
      id: "oobleck", icon: "🫠", name: "Oobleck", pay: 5, lab: 1,
      recipe: [
        S.scoop("cornstarch", "🌽", 4, [["🌾", "flour"], ["🍬", "sugar"]]),
        S.pour("water", "💧", 0.3, "#bfe3ff", [["🍶", "vinegar"], ["🫒", "oil"]], { ask: "Pour a little water. Too much and it turns into soup!" }),
        S.stir(2),
        S.punch(3),
        S.sink(),
      ],
      fact: "Cornstarch and water is a non-Newtonian fluid: hit it fast and it acts like a solid, ease in slowly and your finger sinks.",
    },
    {
      id: "rainbow", icon: "🌈", name: "Density rainbow", pay: 6, lab: 2, cup: "glass", layers: true,
      recipe: [
        S.pour("honey", "🍯", 0.2, "#c98a2b", [["💧", "water"], ["🫒", "oil"]],
          { label: "the densest goes first", ask: "The densest liquid goes in first. Which one is it? Pour slowly!", gentle: true }),
        S.pour("dish soap", "🧼", 0.2, "#4bb3a0", [["🧃", "juice"], ["🥛", "milk"]],
          { label: "next densest", ask: "Next densest — what goes on top of the honey? Hold it low so it doesn't mix.", gentle: true }),
        S.pour("water", "💧", 0.2, "#5aa9e6", [["🍶", "vinegar"], ["🍯", "honey"]],
          { label: "then water", ask: "Now the water. Slowly, down the side!", gentle: true }),
        S.pour("oil", "🫒", 0.2, "#d9c86a", [["🥛", "milk"], ["🧴", "glue"]],
          { label: "lightest last", ask: "The lightest one floats on top. Pour it last, gently.", gentle: true }),
      ],
      fact: "Honey is the densest, then dish soap, then water, then oil. Pour the dense one first — and slowly — and it stays at the bottom instead of mixing.",
    },
    {
      id: "lava", icon: "🫙", name: "Lava lamp", pay: 6, lab: 2, cup: "glass", layers: true, foam: false,
      recipe: [
        S.pour("water", "💧", 0.25, "#9fd0ef", [["🥛", "milk"], ["🧃", "juice"]], { gentle: true, label: "pour 💧 water first" }),
        S.pour("oil", "🫒", 0.5, "#e8d77a", [["🍯", "honey"], ["🧴", "glue"]], { gentle: true, ask: "Now pour the oil on top, slowly. Oil and water don't mix!" }),
        S.drops("food dye", "🎨", 4, "#d6336c", [["🫒", "oil"], ["🍋", "lemon juice"]]),
        S.lava(3, "#d6336c"),
      ],
      fact: "Oil is lighter than water, so it floats on top and they never mix. The dye only mixes with water, so it sinks through the oil. The fizzy tablet makes gas bubbles that carry blobs of coloured water up. At the top the bubble pops, and the blob sinks back down!",
    },
    {
      id: "ink", icon: "🕵️", name: "Invisible ink", pay: 6, lab: 2, cup: "dish",
      recipe: [
        S.pour("lemon juice", "🍋", 0.4, "#f0efd6", [["💧", "water"], ["🥛", "milk"]]),
        S.paint(),
        S.heat(),
      ],
      fact: "Lemon juice is almost colourless until it's heated. The heat breaks it down and it browns — that's the message appearing.",
    },
    {
      id: "rocket", icon: "🚀", name: "Bottle rocket", pay: 7, lab: 3, cup: "bottle",
      recipe: [
        S.pour("water", "💧", 0.3, "#9fd0ef", [["🧃", "juice"], ["🥛", "milk"]], { ask: "Fill the bottle about a third full of water. Not too much, or it's too heavy to fly!" }),
        S.place("cork", "🍾", [["⚽", "a ball"], ["🥤", "a cup"]], { mouth: true, ask: "Push the cork into the top of the bottle." }),
        S.pump(),
      ],
      fact: "The air blasts the water out of the bottom of the bottle. Push one way and you're pushed the other — that's Newton's third law.",
    },
    {
      id: "mentos", icon: "🥤", name: "Mentos geyser", pay: 8, lab: 3, cup: "bottle",
      recipe: [
        S.pour("soda", "🥤", 0.75, "#4a2f22", [["💧", "water"], ["🧃", "juice"]], { gentle: true, ask: "Pour the soda slowly, or it fizzes over before you even start!" }),
        S.dropIn("mints (all at once)", "🍬", [["🧊", "ice cubes"], ["🍋", "a lemon"]]),
        S.run(),
      ],
      fact: "The mint is covered in tiny bumps. Every bump is a place for gas to form a bubble, all at the same moment — so the bottle erupts.",
    },
    {
      id: "toothpaste", icon: "🐘", name: "Elephant toothpaste", pay: 9, lab: 4, cup: "bottle",
      recipe: [
        S.pour("hydrogen peroxide", "🧴", 0.4, "#cfe9f7", [["💧", "water"], ["🍶", "vinegar"]]),
        S.drops("dish soap", "🧼", 3, "#7fd0c4", [["🎨", "paint"], ["🍋", "lemon juice"]]),
        S.scoop("yeast", "🍞", 1, [["🧂", "salt"], ["🍬", "sugar"]]),
        S.stir(2),
      ],
      fact: "Yeast breaks hydrogen peroxide down very fast. The oxygen it gives off gets trapped by the soap, and the foam climbs out of the bottle.",
    },
    {
      id: "crystals", icon: "💎", name: "Salt crystals", pay: 9, lab: 4, cup: "glass", foam: false,
      recipe: [
        S.pour("hot water (a grown-up pours it)", "♨️", 0.6, "#cfe6f5", [["🧊", "ice water"], ["🥛", "milk"]]),
        S.scoop("salt", "🧂", 6, [["🍬", "sugar"], ["🌾", "flour"]]),
        S.stir(4),
        S.grow(5),
      ],
      fact: "Hot water can hold much more salt than cold water. As the water cools and slowly dries up, the salt can't stay in the water, so it comes out and builds crystals. Salt crystals are always shaped like little cubes!",
    },
    {
      id: "magnet", icon: "🧲", name: "Electromagnet", pay: 8, lab: 5, cup: "none",
      recipe: [S.wrap(10), S.wire(), S.attract(4)],
      fact: "A current in a coil makes a magnetic field. Wrap the coil round a nail and you get a magnet you can switch off — and only iron things jump to it, like paperclips. Coins, plastic and wood stay put.",
    },
  ];
  const expById = (id) => EXPS.find((e) => e.id === id);

  // ---------- saved game ----------
  function freshState() {
    return { v: 2, coins: 6, supplies: 3, fans: 0, lab: 0, house: 0, facts: [], shows: 0, won: false };
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* no saving */ } }
  function load() {
    try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return d && d.v === 2 ? d : null; } catch (e) { return null; }
  }

  let s = null;
  const bestTier = () => { let t = TIERS[0]; for (const x of TIERS) if (s.fans >= x.fans) t = x; return t; };
  const tierIndex = () => TIERS.indexOf(bestTier());
  const unlocked = () => EXPS.filter((e) => e.lab <= s.lab);
  const hasFact = (id) => s.facts.includes(id);

  function msg(text) {
    const box = $("msg");
    box.textContent = text;
    box.classList.add("on");
    clearTimeout(msg._t);
    msg._t = setTimeout(() => box.classList.remove("on"), 3200);
  }

  // ---------- room ----------
  function renderAll() { renderHud(); renderGoal(); renderRoom(); renderActs(); }

  function renderHud() {
    $("coins").textContent = money(s.coins);
    $("fans").textContent = money(s.fans);
    $("labName").textContent = LABS[s.lab].icon + " " + LABS[s.lab].name;
    $("houseName").textContent = HOUSES[s.house].icon + " " + HOUSES[s.house].name;
  }

  function renderGoal() {
    const bits = [];
    bits.push(s.house >= 2 ? "🏡 big house ✅" : "🏡 buy a big house");
    bits.push(tierIndex() >= 5 ? "🎓 show at the university ✅" : "🎓 do a show at the university");
    $("goal").innerHTML = "Goal: " + bits.join(" · ") + " → 🥼 become a scientist";
  }

  function renderRoom() {
    const lab = LABS[s.lab];
    const room = $("room");
    room.style.background = lab.bg;
    const shelf = unlocked().map((e) => `<span title="${e.name}">${e.icon}</span>`).join("");
    const tier = bestTier();
    room.innerHTML = `
      <div class="wall"></div>
      <div class="floor"></div>
      <div class="rug"></div>
      <div class="poster">⚗️</div>
      <div class="window">${s.house >= 2 ? "🏞️" : "🌙"}</div>
      <div class="house-badge" title="${HOUSES[s.house].name}">${HOUSES[s.house].icon}</div>
      <div class="kid">🧑‍🔬</div>
      <div class="bench"><div class="shelf">${shelf}</div></div>
      <div class="crowd-tag">${tier.icon} ${tier.name} · ⭐ ${money(s.fans)}</div>`;
  }

  function renderActs() {
    const canShow = s.supplies >= 3;
    $("acts").innerHTML = `
      <button class="big-btn" id="showBtn" type="button" ${canShow ? "" : "disabled"}>
        🎪 Do a show ${canShow ? "" : "— need 3 ⚗️ supplies"}
      </button>
      <div class="two">
        <button class="big-btn quiet" id="shopBtn" type="button">🛒 Shop</button>
        <button class="big-btn quiet" id="factBtn" type="button">📓 Notebook ${s.facts.length}/${EXPS.length}</button>
      </div>`;
    $("showBtn").onclick = openPick;
    $("shopBtn").onclick = openShop;
    $("factBtn").onclick = openFacts;
  }

  // ---------- picking experiments ----------
  let picked = [];
  function openPick() {
    if (s.supplies < 3) { msg("A show needs 3 ⚗️ supplies. Grab some in the shop."); return openShop(); }
    picked = [];
    $("pickNote").textContent = `${bestTier().icon} ${bestTier().name} — pick 3 experiments. Each one uses 1 ⚗️ supply.`;
    const grid = $("expGrid");
    grid.innerHTML = "";
    for (const e of unlocked()) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "exp-card";
      b.dataset.id = e.id;
      b.innerHTML = `<span class="ico">${e.icon}</span><b>${e.name}</b><small>💰 ${e.pay} a show</small>`;
      b.onclick = () => {
        const i = picked.indexOf(e.id);
        if (i >= 0) picked.splice(i, 1);
        else if (picked.length < 3) picked.push(e.id);
        else { msg("Only 3 experiments in a show!"); return; }
        paintPick();
      };
      grid.appendChild(b);
    }
    paintPick();
    $("pickScreen").hidden = false;
  }

  function paintPick() {
    [...$("expGrid").children].forEach((b) => b.classList.toggle("on", picked.includes(b.dataset.id)));
    $("startShowBtn").disabled = picked.length !== 3;
    $("pickMsg").textContent = picked.length === 3 ? "Ready — the crowd is waiting!" : `Pick ${3 - picked.length} more.`;
  }

  // ---------- the show ----------
  let show = null;

  function beginShow() {
    if (picked.length !== 3) return;
    s.supplies -= 3;
    save();
    show = {
      list: picked.map(expById), i: 0, coins: 0, fans: 0,
      counts: [0, 0, 0], newFacts: [], tier: bestTier(), startTier: tierIndex(),
    };
    $("pickScreen").hidden = true;
    $("playScreen").hidden = false;
    nextExperiment();
  }

  function nextExperiment() {
    if (show.i >= show.list.length) return finishShow();
    const exp = show.list[show.i];
    $("playTitle").textContent = `${exp.icon} ${exp.name}`;
    $("playCount").textContent = `${show.i + 1} / ${show.list.length}`;
    $("grade").textContent = "";
    renderCrowd(-1);
    const host = $("stage");
    host.innerHTML = "";
    renderChips($("recipe"), exp.recipe, -1);
    $("paperBtn").hidden = true;
    // First you get the instruction paper, so you know exactly what to do
    showPaper(exp, host, "📖 I'm ready — let's do it! 🧪", () => {
      host.innerHTML = "";
      $("paperBtn").hidden = false;
      $("paperBtn").onclick = () => showPaper(exp, host, "Got it 👍", null);
      runRecipe(exp, host, (q) => { $("paperBtn").hidden = true; finishExperiment(exp, clamp(q, 0, 1)); });
    });
  }

  // ---------- the instruction paper ----------
  const CUP_NAME = { bowl: "bowl", glass: "glass", bottle: "bottle", dish: "little dish", none: "" };
  function stepHowTo(st, exp) {
    const cup = CUP_NAME[exp.cup || "bowl"];
    switch (st.do) {
      case "scoop": return `Fill the 🥄 spoon with <b>${st.icon} ${st.item}</b> and carry it to the ${cup}. Do it <b>${st.n} time${st.n > 1 ? "s" : ""}</b>. Walk it over slowly, or it spills!`;
      case "drops": return `Dip the dropper in the <b>${st.icon} ${st.item}</b>, let go of it over the ${cup}, then click it <b>${st.n} times</b> (one drop each quick click).`;
      case "pour": return `Pick up the <b>${st.icon} ${st.item}</b> and tip it over the ${cup}. Pour up to the <b>green line</b> on the meter, then let go.${st.gentle ? " Hold it <b>low</b> so it pours slowly!" : " Low = slow, high = fast."}`;
      case "stir": return `Stir the ${cup} with the ${st.tool}: <b>${st.laps} circles</b> round and round. Not too fast, or it splashes!`;
      case "place": return st.mouth ? `Push the <b>${st.icon} ${st.item}</b> into the top of the bottle.` : `Lower the <b>${st.icon} ${st.item}</b> into the ${cup} <b>gently</b>. Drop it from high up and it cracks!`;
      case "balloon": return {
        rub: "Drag the 🎈 balloon onto the 🧶 <b>wool jumper</b> and rub it fast back and forth until the ⚡ static meter is <b>in the green</b>.",
        lift: "Quick, before the static leaks away! Hold the balloon <b>just above the 📄 paper bits</b> and pick up <b>5</b>.",
        wall: "Put the balloon on the 🧱 <b>wall</b> and let go. If it falls, rub it on the jumper again. ⚠️ Don't touch the <b>metal spoon</b>: it zaps all the static away!",
      }[st.part];
      case "punch": return `<b>Punch</b> the oobleck ${st.n} times with <b>fast</b> clicks. Click slowly and your fist sinks in!`;
      case "sink": return "Push your 👇 finger into the oobleck <b>slowly</b>. Go fast and it turns hard!";
      case "pump": return "Push the 💨 pump handle <b>all the way down</b>, then <b>all the way up</b>, again and again, until the rocket blasts off. Don't stop, or the air leaks out!";
      case "dropin": return "Hold the 🍬 <b>mints</b> right over the top of the bottle and let go, so they all drop in <b>at once</b>.";
      case "run": return "Then <b>quick</b>: drag 🧑‍🔬 yourself far away from the bottle before it erupts!";
      case "paint": return "Dip the 🖌️ brush in the lemon juice, then paint over the <b>dots</b> on the paper to write <b>HI!</b> Dip it again when the brush is dry.";
      case "heat": return "Hold the 🕯️ candle <b>under</b> the paper to warm it up until the message appears. ⚠️ If the flame <b>touches</b> the paper, it burns!";
      case "wrap": return `Wrap the 🧵 wire around the nail: drag <b>${st.n} circles</b> around it.`;
      case "wire": return "Connect the <b>red</b> wire to the <b>+</b> side of the 🔋 battery, and the <b>black</b> wire to the <b>−</b> side.";
      case "attract": return `Move your magnet nail over the table and pick up <b>${st.n} 📎 paperclips</b>.`;
      case "dab": return "Dip the cotton bud in the <b>🧼 dish soap</b>, then touch it to the <b>middle</b> of the milk. Watch the colours!";
      case "lava": return `Drop in the 💊 fizzy tablet <b>one piece at a time</b> (${st.n} pieces). Wait until the blobs <b>slow down</b> before you drop in the next one, or it foams over!`;
      case "grow": return `Lay the ✏️ pencil with the string across the top of the glass. Then wait <b>${st.n} days</b> while the crystals grow. ⚠️ <b>Tap the 🐈 cat</b> to shoo it away if it tries to knock the glass!`;
      default: return "";
    }
  }
  function youNeed(exp) {
    const need = [];
    const add = (t) => { if (!need.includes(t)) need.push(t); };
    const cup = exp.cup || "bowl";
    if (cup !== "none") add({ bowl: "🥣 a bowl", glass: "🥛 a tall glass", bottle: "🍾 a bottle", dish: "🍽️ a little dish" }[cup]);
    for (const st of exp.recipe) {
      if (["scoop", "drops", "pour", "place", "dropin"].includes(st.do)) add(`${st.icon} ${st.item.replace(" (all at once)", "")}`);
      if (st.do === "scoop") add("🥄 a spoon");
      if (st.do === "drops") add("💧 a dropper");
      if (st.do === "stir") add(`${st.tool} a spoon to stir`);
      if (st.do === "balloon") { add("🎈 a balloon"); add("🧶 a wool jumper"); add("📄 little bits of paper"); }
      if (st.do === "pump") add("💨 a bike pump");
      if (st.do === "paint") { add("🖌️ a paintbrush"); add("📄 paper"); }
      if (st.do === "heat") add("🕯️ a candle (with a grown-up!)");
      if (st.do === "wrap") { add("🔩 a big iron nail"); add("🧵 copper wire"); }
      if (st.do === "wire") add("🔋 a battery");
      if (st.do === "attract") add("📎 paperclips");
      if (st.do === "dab") { add("🧼 dish soap"); add("☁️ a cotton bud"); }
      if (st.do === "lava") add("💊 a fizzy tablet");
      if (st.do === "grow") { add("✏️ a pencil"); add("🧵 a piece of string"); }
    }
    return need;
  }
  function showPaper(exp, host, btnText, onGo) {
    const old = host.querySelector(".paper-wrap");
    if (old) old.remove();
    const wrap = el("div", "paper-wrap");
    wrap.innerHTML = `<div class="paper-sheet">
      <h3>📄 How to do it: ${exp.icon} ${exp.name}</h3>
      <p class="need"><b>You need:</b> ${youNeed(exp).map((t) => `<span>${t}</span>`).join("")}</p>
      <ol>${exp.recipe.map((st) => `<li>${stepHowTo(st, exp)}</li>`).join("")}</ol>
      <button class="big-btn" type="button">${btnText}</button></div>`;
    wrap.querySelector("button").onclick = () => { wrap.remove(); if (onGo) onGo(); };
    // While you read it again, the experiment can't be touched (so nothing happens behind the paper)
    wrap.addEventListener("pointerdown", (e) => e.stopPropagation());
    host.appendChild(wrap);
  }

  function renderCrowd(grade) {
    const n = Math.min(show.tier.crowd, 12);
    const face = grade < 0 ? "😐" : grade === 2 ? "🤩" : grade === 1 ? "😀" : "😂";
    $("crowd").textContent = face.repeat(n);
  }

  function finishExperiment(exp, q) {
    const grade = q >= 0.8 ? 2 : q >= 0.45 ? 1 : 0;
    const mult = grade === 2 ? 1.15 : grade === 1 ? 0.7 : 0.25;
    const pay = Math.max(1, Math.round(exp.pay * show.tier.mul * mult));
    const fanMul = Math.max(1, Math.round(show.tier.mul));
    const fanGain = (grade === 2 ? 3 : grade === 1 ? 2 : 0) * fanMul;

    show.coins += pay;
    show.fans += fanGain;
    show.counts[grade] += 1;
    if (grade >= 1 && !hasFact(exp.id)) show.newFacts.push(exp.id);

    const words = grade === 2 ? "🤩 PERFECT!" : grade === 1 ? "😀 That worked!" : "😂 It flopped…";
    $("grade").textContent = `${words}  +💰${pay}${fanGain ? "  +⭐" + fanGain : ""}`;
    renderCrowd(grade);
    setTimeout(() => { show.i += 1; nextExperiment(); }, 1300);
  }

  function finishShow() {
    s.coins += show.coins;
    s.fans += show.fans;
    s.shows += 1;
    for (const id of show.newFacts) if (!hasFact(id)) s.facts.push(id);
    save();

    const perfect = show.counts[2] === 3;
    const tierUp = tierIndex() > show.startTier;

    $("playScreen").hidden = true;
    $("resArt").textContent = perfect ? "🤩🎉" : "🎪";
    $("resTitle").textContent = perfect ? "Perfect show!" : "Show's over!";
    $("resText").innerHTML = `You performed at the ${show.tier.icon} <b>${show.tier.name}</b>.`;

    const rows = $("resRows");
    rows.innerHTML = `
      <div class="row"><span class="ico">💰</span><span class="txt"><b>+${money(show.coins)} coins</b>from the audience</span></div>
      <div class="row"><span class="ico">⭐</span><span class="txt"><b>+${money(show.fans)} fans</b>${tierUp ? "You've got a bigger audience now!" : "Keep going for a bigger audience."}</span></div>`;
    for (const id of show.newFacts) {
      const e = expById(id);
      const div = el("div", "row");
      div.innerHTML = `<span class="ico">${e.icon}</span><span class="txt"><b>📓 written down</b>${e.fact}</span>`;
      rows.appendChild(div);
    }

    const won = tierIndex() >= 5 && s.house >= 2 && !s.won;
    if (won) { s.won = true; save(); }
    $("resBtn").onclick = () => {
      $("resultScreen").hidden = true;
      renderAll();
      if (won) {
        $("endText").innerHTML = `You did your show at the 🎓 <b>university</b> from your own 🏡 <b>${HOUSES[s.house].name}</b>, and the professors gave you a 🥼 lab coat. Your notebook has <b>${s.facts.length} of ${EXPS.length}</b> experiments in it. You're a scientist!`;
        $("endScreen").hidden = false;
      }
    };
    $("resultScreen").hidden = false;
  }

  // ---------- reading a recipe ----------
  function stepChip(st) {
    if (st.label) return st.label;
    switch (st.do) {
      case "scoop": return `${st.n} × ${st.icon} ${st.item}`;
      case "drops": return `${st.n} drops ${st.icon} ${st.item}`;
      case "pour": return `pour ${st.icon} ${st.item}`;
      case "stir": return `stir ${st.tool} ×${st.laps}`;
      case "place": return `put in ${st.icon} ${st.item}`;
      case "balloon": return { rub: "rub 🎈 on the wool", lift: "pick up 📄 paper bits", wall: "stick 🎈 on the wall" }[st.part];
      case "punch": return "👊 punch it fast";
      case "sink": return "👆 push in slowly";
      case "pump": return "💨 pump it up";
      case "dropin": return "drop in 🍬 mints";
      case "run": return "🏃 step back!";
      case "paint": return "🖌️ paint a secret message";
      case "heat": return "🕯️ heat it (don't burn it!)";
      case "wrap": return `🧵 wrap the wire ×${st.n}`;
      case "wire": return "🔋 connect the battery";
      case "attract": return `📎 pick up ${st.n} paperclips`;
      case "dab": return "🧼 touch the middle";
      case "lava": return `💊 fizzy tablet ×${st.n}`;
      case "grow": return `⏳ wait ${st.n} days`;
      default: return "?";
    }
  }

  function renderChips(host, steps, now) {
    host.innerHTML = steps.map((st, k) =>
      `<span class="st${k < now ? " done" : k === now ? " now" : ""}">${k + 1}. ${stepChip(st)}</span>`).join("");
  }

  // ---------- doing the experiment, with your hands ----------
  const BAD = "#7d6f5c"; // what it looks like when the wrong thing went in
  function runRecipe(exp, host, done) {
    const steps = exp.recipe;
    const qs = [];
    const st = { layers: [], pow: 0, added: {}, charge: 0 };
    let i = 0, busy = false, alive = true, onTick = null, offs = [];
    const recipeEl = $("recipe");
    const cup = exp.cup || "bowl";
    const cupName = { bowl: "bowl", glass: "glass", bottle: "bottle", dish: "dish", none: "" }[cup];

    host.innerHTML = `
      <div class="stay" id="stay"></div>
      <div class="jars" id="jars"></div>
      <div class="bowl ${cup}" id="bowl"><span class="layers"></span><i class="pow"></i><i class="foam"></i></div>
      <div class="scene" id="scene"></div>
      <div class="gauge off" id="gauge"><i class="lvl"></i><i class="tgt"></i></div>
      <div class="count" id="countTxt"></div>
      <div class="hint" id="hint"></div>
      <button class="stage-btn" id="doneBtn" type="button" hidden>Done ✅</button>`;

    const q$ = (sel) => host.querySelector(sel);
    const stay = q$("#stay"), scene = q$("#scene"), jarsEl = q$("#jars"), bowl = q$("#bowl");
    const layersEl = bowl.querySelector(".layers"), powEl = bowl.querySelector(".pow"), foamEl = bowl.querySelector(".foam");
    const gauge = q$("#gauge"), lvlEl = gauge.querySelector(".lvl"), tgtEl = gauge.querySelector(".tgt");
    const hintEl = q$("#hint"), countEl = q$("#countTxt"), doneBtn = q$("#doneBtn");
    host.classList.toggle("nocup", cup === "none");
    const W = () => host.clientWidth, H = () => host.clientHeight;
    const hint = (t) => { hintEl.textContent = t; };
    const count = (t) => { countEl.textContent = t; };

    // ----- where things are -----
    const hostBox = () => host.getBoundingClientRect();
    const pt = (ev) => { const b = hostBox(); return { x: ev.clientX - b.left, y: ev.clientY - b.top, t: performance.now() }; };
    function rect(node) {
      const b = hostBox(), r = node.getBoundingClientRect();
      const l = r.left - b.left, t = r.top - b.top;
      return { l, t, r: l + r.width, b: t + r.height, w: r.width, h: r.height, cx: l + r.width / 2, cy: t + r.height / 2 };
    }
    const over = (p, node, pad) => { const r = rect(node); pad = pad || 0; return p.x >= r.l - pad && p.x <= r.r + pad && p.y >= r.t - pad && p.y <= r.b + pad; };
    const put = (node, x, y) => { node.style.left = x + "px"; node.style.top = y + "px"; };
    function thing(html, cls, x, y, where) {
      const d = el("div", "thing " + (cls || ""), html);
      (where || scene).appendChild(d);
      put(d, x, y);
      return d;
    }
    function listen(target, type, fn) { target.addEventListener(type, fn); offs.push(() => target.removeEventListener(type, fn)); }

    // Drag something that sits on the table. It follows your finger / mouse.
    // h.down(p) → false cancels · h.move(p, speed px/ms) · h.up(p, distance, ms)
    function draggable(node, h) {
      node.addEventListener("pointerdown", (e) => {
        if (busy || !alive) return;
        e.preventDefault(); e.stopPropagation();
        let p = pt(e);
        const start = p;
        if (h.down && h.down(p) === false) return;
        node.classList.add("held");
        const mv = (ev) => {
          const q = pt(ev);
          const sp = Math.hypot(q.x - p.x, q.y - p.y) / Math.max(1, q.t - p.t);
          p = q;
          if (!h.fixed) put(node, p.x, p.y + (h.dy || 0));
          if (h.move) h.move(p, sp);
        };
        const off = () => {
          window.removeEventListener("pointermove", mv);
          window.removeEventListener("pointerup", fin);
          window.removeEventListener("pointercancel", fin);
          node.classList.remove("held");
        };
        const fin = () => { off(); if (h.up) h.up(p, Math.hypot(p.x - start.x, p.y - start.y), p.t - start.t); };
        window.addEventListener("pointermove", mv);
        window.addEventListener("pointerup", fin);
        window.addEventListener("pointercancel", fin);
        offs.push(off);
      });
    }
    // Pick something up off the shelf and carry it (the shelf spot stays empty while you hold it).
    function carry(src, html, cls, h) {
      src.addEventListener("pointerdown", (e) => {
        if (busy || !alive) return;
        e.preventDefault();
        let p = pt(e);
        const g = thing(html, "held " + (cls || ""), p.x, p.y + (h.dy || 0));
        src.classList.add("gone");
        if (h.down) h.down(p, g);
        const mv = (ev) => {
          const q = pt(ev);
          const sp = Math.hypot(q.x - p.x, q.y - p.y) / Math.max(1, q.t - p.t);
          p = q;
          put(g, p.x, p.y + (h.dy || 0));
          if (h.move) h.move(p, sp, g);
        };
        const off = () => {
          window.removeEventListener("pointermove", mv);
          window.removeEventListener("pointerup", fin);
          window.removeEventListener("pointercancel", fin);
          src.classList.remove("gone");
        };
        let kept = false;
        const fin = () => { off(); kept = !!(h.up && h.up(p, g)); if (kept) { g.classList.remove("held"); stay.appendChild(g); } else g.remove(); };
        window.addEventListener("pointermove", mv);
        window.addEventListener("pointerup", fin);
        window.addEventListener("pointercancel", fin);
        offs.push(() => { off(); if (!kept) g.remove(); });
      });
    }

    // ----- the container -----
    const total = () => st.layers.reduce((a, l) => a + l.h, 0);
    function paintBowl() {
      layersEl.innerHTML = st.layers.map((l) => `<i style="height:${Math.min(92, l.h * 92)}%;background:${l.color}"></i>`).join("");
      powEl.style.height = Math.min(42, st.pow * 11) + "%";
    }
    function addLiquid(amount, color, newLayer) {
      amount = Math.min(amount, Math.max(0, 1 - total()));
      if (amount <= 0) return false;
      const top = st.layers[st.layers.length - 1];
      if (!top || (exp.layers && newLayer)) st.layers.push({ color, h: amount });
      else { top.h += amount; if (color === BAD || top.color === BAD) top.color = BAD; else if (!exp.layers) top.color = color; }
      paintBowl();
      return true;
    }
    function gaugeShow(lo, hi, color) {
      gauge.classList.remove("off");
      tgtEl.style.bottom = lo * 100 + "%";
      tgtEl.style.height = Math.max(0, hi - lo) * 100 + "%";
      lvlEl.style.background = color || "#5aa9e6";
    }
    const gaugeSet = (v) => { lvlEl.style.height = clamp(v, 0, 1) * 100 + "%"; };
    function pop(x, y, txt, cls) {
      const p = el("div", "pop " + (cls || ""), txt || "✨");
      put(p, x, y);
      host.appendChild(p);
      setTimeout(() => p.remove(), 950);
    }

    // ----- the shelf of jars -----
    function choices(st2) {
      return shuffle([{ icon: st2.icon, name: st2.item, ok: true }]
        .concat((st2.decoys || []).map(([icon, name]) => ({ icon, name, ok: false }))));
    }
    function shelf(st2) {
      return choices(st2).map((it) => {
        const node = el("div", "jar", `<span class="ic">${it.icon}</span><span class="nm">${it.name}</span>`);
        jarsEl.appendChild(node);
        return { it, node };
      });
    }
    function useDone(label, fn) {
      doneBtn.textContent = label || "Done ✅";
      doneBtn.hidden = false;
      doneBtn.disabled = false;
      doneBtn.onclick = fn;
    }

    function reset() {
      offs.forEach((f) => f());
      offs = [];
      onTick = null;
      jarsEl.innerHTML = "";
      scene.innerHTML = "";
      doneBtn.hidden = true;
      doneBtn.onclick = null;
      gauge.classList.add("off");
      gaugeSet(0);
      count("");
      hint("");
      bowl.classList.remove("stirring");
    }
    function finishStep(q) {
      if (busy) return;
      busy = true;
      qs.push(clamp(q, 0, 1));
      setTimeout(() => { busy = false; i += 1; startStep(); }, 650);
    }
    const homeX = () => Math.max(56, W() * 0.12), homeY = () => H() - 150;

    // ===== SCOOP: fill the spoon in the jar, carry it carefully, tip it in =====
    function stepScoop(st2) {
      let n = 0, bad = 0, load = null;
      hint(`Drag the 🥄 spoon into the ${st2.item}, then carry it to the ${cupName} and let go. Carry it slowly or it spills!`);
      count(`0 / ${st2.n}`);
      const jars = shelf(st2);
      const spoon = thing(`<span class="heap"></span>🥄`, "spoon", homeX(), homeY());
      const heap = spoon.querySelector(".heap");
      const empty = () => { load = null; heap.classList.remove("on"); };
      draggable(spoon, {
        dy: -8,
        move(p, sp) {
          if (!load) {
            const j = jars.find((x) => over(p, x.node));
            if (j) { load = j.it; heap.textContent = j.it.icon; heap.classList.add("on"); }
          } else if (sp > 1.7 && !jars.some((x) => over(p, x.node, 10))) {
            empty();
            pop(p.x, p.y, "💨");
            hint("Whoa, too fast — it spilled all over the table! Go back for another spoonful.");
          }
        },
        up(p) {
          if (load && over(p, bowl, 14)) {
            st.added[load.name] = (st.added[load.name] || 0) + 1;
            st.pow += 1; paintBowl();
            if (load.ok) {
              n += 1;
              count(`${n} / ${st2.n}`);
              hint(n < st2.n ? `Good! ${st2.n - n} more to go.` : n === st2.n ? "That's exactly the recipe. Press Done ✅" : "Uh oh, that's MORE than the recipe says!");
            } else { bad += 1; hint(`Oops! That was ${load.name}, not ${st2.item}! It's in there now...`); }
          } else if (load && !jars.some((x) => over(p, x.node))) hint("You dropped it on the table! Get another spoonful.");
          empty();
          put(spoon, homeX(), homeY());
        },
      });
      useDone("Done ✅", () => finishStep(1 - Math.abs(n - st2.n) * 0.34 - bad * 0.4));
    }

    // ===== DROPS: dip the dropper, hold it over, squeeze one drop at a time =====
    function stepDrops(st2) {
      let n = 0, bad = 0, load = null, left = 0, parked = false;
      hint(`Dip the dropper in the ${st2.item}, then let go of it over the ${cupName}. Click the dropper to squeeze ONE drop. Squeeze too long and lots come out!`);
      count(`0 / ${st2.n} drops`);
      const jars = shelf(st2);
      const dr = thing(`<span class="dropper"><i class="tube"><i class="fill"></i></i><i class="bulb"></i></span>`, "drop-tool", homeX(), homeY());
      const fill = dr.querySelector(".fill");
      const paintFill = () => { fill.style.height = (left / 6) * 100 + "%"; fill.style.background = load ? (load.ok ? st2.color || "#7fd0c4" : BAD) : "transparent"; };
      function squeeze(ms) {
        if (!load || left <= 0) { hint("The dropper is empty! Dip it in the bottle again."); return; }
        const k = ms < 320 ? 1 : Math.min(left, 2 + Math.floor((ms - 320) / 220));
        left -= k;
        paintFill();
        const r = rect(dr);
        for (let d = 0; d < k; d += 1) {
          setTimeout(() => {
            const drip = el("i", "drip");
            drip.style.background = load && load.ok ? st2.color || "#7fd0c4" : BAD;
            put(drip, r.cx - 4, r.b);
            host.appendChild(drip);
            setTimeout(() => drip.remove(), 500);
          }, d * 90);
        }
        st.added[load.name] = (st.added[load.name] || 0) + k;
        if (load.ok) n += k; else bad += 1;
        addLiquid(0.012 * k, load.ok ? (exp.layers ? st2.color : (st.layers.length ? st.layers[st.layers.length - 1].color : st2.color)) : BAD);
        count(`${n} / ${st2.n} drops`);
        hint(!load.ok ? `Oops, that's ${load.name}! Not ${st2.item}.` : k > 1 ? `Squirt! ${k} drops came out at once — squeeze quicker!` : n < st2.n ? "Drip! Again..." : n === st2.n ? "Perfect amount. Press Done ✅" : "Too many drops!");
      }
      draggable(dr, {
        dy: -20,
        down() { parked = false; },
        move(p) {
          const j = jars.find((x) => over(p, x.node));
          if (j) { load = j.it; left = 6; paintFill(); }
        },
        up(p, dist, ms) {
          const b = rect(bowl);
          if (dist < 8 && Math.abs(p.x - b.cx) < b.w / 2 + 30 && rect(dr).b < b.t + 6) { put(dr, b.cx, b.t - 44); parked = true; squeeze(ms); return; }
          if (Math.abs(p.x - b.cx) < b.w / 2 + 30 && p.y < b.t + 30 && p.y > b.t - 160) {
            put(dr, b.cx, b.t - 44); parked = true;
            hint(load ? "It's over the " + cupName + ". Now click the dropper to squeeze!" : `It's empty — dip it in the ${st2.item} first.`);
          } else put(dr, homeX(), homeY());
        },
      });
      useDone("Done ✅", () => finishStep(1 - Math.abs(n - st2.n) * 0.3 - bad * 0.4));

    }

    // ===== POUR: pick up the bottle and tip it over. Low = slow, high = fast =====
    function stepPour(st2) {
      const lo = Math.max(0.05, st2.to - 0.05), hi = Math.min(1, st2.to + 0.05);
      gaugeShow(lo, hi, st2.color);
      hint(st2.ask || `Pick up the ${st2.item} and tip it over the ${cupName}. Hold it low to pour slowly. Stop in the green band!`);
      let level = 0, bad = 0, fast = 0, mixed = false, holding = null, at = null, stream = null, wrongWarned = false;
      const scale = exp.layers ? 0.9 : 0.6;
      const jars = shelf(st2);
      jars.forEach((j) => carry(j.node, `<span class="bottle-held">${j.it.icon}</span>`, "pour-tool", {
        down(p, g) { holding = j.it; at = p; stream = el("i", "stream"); stream.style.background = j.it.ok ? st2.color : BAD; host.appendChild(stream); stream.hidden = true; holding.g = g; const sNode = stream; offs.push(() => sNode.remove()); },
        move(p) { at = p; },
        up() { holding = null; if (stream) { stream.remove(); stream = null; } },
      }));
      onTick = (dt) => {
        if (!holding || !at) return;
        const b = rect(bowl);
        const above = b.t - at.y;
        const pouring = Math.abs(at.x - b.cx) < b.w / 2 + 16 && above > 10 && above < 210;
        holding.g.classList.toggle("tilt", pouring);
        if (!pouring) { stream.hidden = true; return; }
        const rate = 0.05 + (above / 200) * 0.45; // higher = faster
        stream.hidden = false;
        stream.style.left = at.x + 10 + "px";
        stream.style.top = at.y + 10 + "px";
        stream.style.height = Math.max(4, b.b - 8 - st.layers.reduce((a, l) => a + l.h, 0) * (b.h - 8) - at.y - 10) + "px";
        stream.style.width = (2 + rate * 12) + "px";
        if (!holding.ok) {
          if (!wrongWarned) { bad += 1; wrongWarned = true; hint(`Stop! That's ${holding.name} — not ${st2.item}!`); }
          addLiquid(rate * dt * scale, BAD);
          return;
        }
        if (st2.gentle && rate > 0.28) {
          fast += dt;
          if (fast > 0.3 && !mixed) {
            mixed = true;
            hint(exp.layers ? "Too fast! It splashed down and mixed into the layer below. Hold it LOWER." : "Too fast! It's fizzing up and spilling over! Hold it lower.");
            pop(b.cx, b.t, exp.layers ? "💦" : "🫧");
          }
        }
        const d = rate * dt;
        level += d;
        if (!addLiquid(d * scale, st2.color, level <= d + 0.0001)) { hint("It's full to the top — it's overflowing!"); level = Math.max(level, hi + 0.2); }
        gaugeSet(level);
        count(Math.round(level * 100) + "%");
        if (!mixed) hint(level > hi ? "Over the line — too much!" : level >= lo ? "Right in the band — let go now!" : rate > 0.3 ? "Pouring fast!" : "Pouring slowly...");
      };
      useDone("Done ✅", () => {
        let q;
        if (level >= lo && level <= hi) q = 1;
        else if (level > hi) q = clamp(1 - (level - hi) * 8, 0, 1);
        else q = clamp(1 - (lo - level) * 6, 0, 1);
        if (mixed) {
          q -= 0.45;
          const n = st.layers.length;
          if (exp.layers && n >= 2) { st.layers[n - 2].color = "#8f8a6a"; st.layers[n - 1].color = "#8f8a6a"; paintBowl(); }
        }
        finishStep(q - bad * 0.35);
      });
    }

    // ===== STIR: real circles around the middle. Too fast splashes =====
    function stepStir(st2) {
      const need = st2.laps, max = need * 1.4, lo = need * 0.9, hi = need * 1.1;
      gaugeShow(lo / max, hi / max, "#2fa39a");
      hint(`Put the ${st2.tool} in the ${cupName} and stir round and round in circles. Not too fast or it splashes!`);
      let amount = 0, splashes = 0, lastA = null, splashT = 0, ended = false;
      const tool = thing(st2.tool, "stir-tool", rect(bowl).cx, rect(bowl).cy - 10);
      tool.style.pointerEvents = "none";
      function stop() {
        if (ended) return;
        ended = true;
        bowl.classList.remove("stirring");
        let q;
        if (amount >= lo && amount <= hi) q = 1;
        else if (amount > hi) q = clamp(1 - (amount - hi) / (need * 0.5), 0, 1);
        else q = clamp((amount / lo) * 0.8, 0, 0.8);
        hint(amount > hi ? "Stirred way too much!" : amount < lo ? "Not stirred enough." : "Mixed just right!");
        finishStep(q - splashes * 0.12);
      }
      let dragging = false;
      listen(bowl, "pointerdown", (e) => { if (busy) return; e.preventDefault(); dragging = true; lastA = null; bowl.classList.add("stirring"); });
      listen(window, "pointerup", () => { dragging = false; bowl.classList.remove("stirring"); });
      listen(window, "pointermove", (e) => {
        if (!dragging || ended) return;
        const p = pt(e), b = rect(bowl);
        put(tool, clamp(p.x, b.l + 10, b.r - 10), clamp(p.y, b.t - 30, b.b - 10));
        const a = Math.atan2(p.y - b.cy, p.x - b.cx);
        if (lastA !== null && Math.hypot(p.x - b.cx, p.y - b.cy) > 10) {
          let d = a - lastA;
          if (d > Math.PI) d -= Math.PI * 2;
          if (d < -Math.PI) d += Math.PI * 2;
          amount = Math.min(max, amount + Math.abs(d) / (Math.PI * 2));
          const now = performance.now();
          if (Math.abs(d) > 0.55 && now - splashT > 400) {
            splashT = now; splashes += 1;
            pop(b.cx + rand(-50, 50), b.t - 6, "💦");
            hint("Splash! Too fast — stir slower!");
          }
          gaugeSet(amount / max);
          count(`${amount.toFixed(1)} / ${need} circles`);
          if (amount >= max) stop();
        }
        lastA = a;
      });
      useDone("Done ✅", stop);
    }

    // ===== PLACE: carry the right thing in. Some things must go in gently =====
    function stepPlace(st2) {
      hint(st2.ask || `Pick up the ${st2.item} and put it in.`);
      let bad = 0;
      const jars = shelf(st2);
      jars.forEach((j) => carry(j.node, j.it.icon, "place-tool", {
        up(p, g) {
          const b = rect(bowl);
          const target = st2.mouth ? { l: b.l - 10, r: b.r + 10, t: b.t - 40, b: b.t + 20 } : { l: b.l - 10, r: b.r + 10, t: b.t - 160, b: b.b };
          if (!(p.x >= target.l && p.x <= target.r && p.y >= target.t && p.y <= target.b)) return false;
          if (!j.it.ok) {
            bad += 1;
            hint(`${j.it.name[0].toUpperCase() + j.it.name.slice(1)}? That's not right! It has to be the ${st2.item}.`);
            pop(b.cx, b.t, "❌");
            return false;
          }
          j.node.remove();
          if (st2.mouth) {
            put(g, b.cx, b.t - 6); g.classList.add("in-mouth");
            hint("Squeak — the cork is in tight!");
            finishStep(1 - bad * 0.3);
            return true;
          }
          const surface = b.b - total() * (b.h - 8);
          if (st2.gentle && surface - p.y > 70) {
            put(g, b.cx, b.b - 18); g.textContent = "🍳";
            hint("SPLAT! You dropped it from too high and it cracked! 😱");
            finishStep(0.1);
            return true;
          }
          const salty = (st.added.salt || 0) >= 4;
          put(g, b.cx, salty ? surface + 6 : b.b - 20);
          g.classList.add("in-glass");
          hint(salty ? "It FLOATS! 🎉 The salty water holds it up." : "It sank to the bottom... it needs more salt.");
          finishStep((salty ? 1 : 0.4) - bad * 0.3);
          return true;
        },
      }));
    }

    // ===== OOBLECK: punch it fast (hard!), then push in slowly (it melts) =====
    function stepPunch(st2) {
      let n = 0, slow = 0, downAt = 0;
      hint("Punch the oobleck FAST — quick clicks! If you press slowly, your fist sinks in.");
      count(`0 / ${st2.n}`);
      listen(bowl, "pointerdown", (e) => { if (busy) return; e.preventDefault(); downAt = performance.now(); });
      listen(bowl, "pointerup", (e) => {
        if (!downAt || busy) return;
        const ms = performance.now() - downAt, p = pt(e);
        downAt = 0;
        if (ms < 220) {
          n += 1; bowl.classList.remove("bonk"); void bowl.offsetWidth; bowl.classList.add("bonk");
          pop(p.x, p.y - 10, "👊");
          hint(n < st2.n ? "BONK! It's hard as a rock! Again!" : "It feels SOLID when you hit it fast!");
          count(`${n} / ${st2.n}`);
          if (n >= st2.n) finishStep(1 - slow * 0.2);
        } else { slow += 1; pop(p.x, p.y, "🫠"); hint("Too slow — your fist sank right in! Punch FAST."); }
      });
    }
    function stepSink() {
      let depth = 0, bounces = 0;
      const need = 46;
      hint("Now push your finger in SLOWLY. Go fast and it turns hard again!");
      const b = rect(bowl);
      const surf = b.b - Math.max(total(), 0.35) * (b.h - 8);
      const finger = thing("👇", "finger", b.cx, surf - 34);
      const startY = surf - 34;
      draggable(finger, {
        fixed: true,
        move(p, sp) {
          if (busy) return;
          const want = clamp(p.y - startY, 0, need + 10);
          if (want > depth) {
            if (sp > 0.18) {
              bounces += 1; depth = Math.max(0, depth - 14);
              hint("BOING! Too fast — it went hard and pushed you back. Slower...");
            } else depth = want;
          }
          put(finger, b.cx, startY + depth);
          count(`${Math.round((depth / need) * 100)}% in`);
          if (depth >= need) { hint("Sluuurp... your finger sank right in! It's like a liquid when you go slowly."); finishStep(1 - bounces * 0.12); }
        },
      });
    }

    // ===== BOTTLE ROCKET: pump the handle all the way up and down =====
    function stepPump() {
      let pressure = 0, top = true;
      const launchAt = Math.round(rand(7, 10));
      const b = rect(bowl);
      const px = Math.min(W() - 50, b.r + 120);
      const base = thing(`<i class="pump-body"></i>`, "pump", px, H() - 110);
      base.style.pointerEvents = "none";
      const handle = thing(`<i class="pump-handle"></i>`, "pump-h", px, H() - 210);
      const yTop = H() - 210, yBot = H() - 150;
      gaugeShow(0, 0, "#e0644f");
      hint("Grab the pump handle and push it ALL the way down, then pull it ALL the way up. Keep going — don't stop!");
      draggable(handle, {
        fixed: true,
        move(p) {
          const y = clamp(p.y, yTop, yBot);
          put(handle, px, y);
          if (top && y >= yBot - 4) { top = false; pressure += 1; pop(b.cx, b.t + 30, "🫧"); }
          if (!top && y <= yTop + 4) top = true;
        },
      });
      onTick = (dt) => {
        pressure = Math.max(0, pressure - dt * 0.35); // the air slowly leaks out if you stop
        gaugeSet(pressure / launchAt);
        count(pressure > launchAt * 0.75 ? "It's going to blow!" : `pressure ${Math.round((pressure / launchAt) * 100)}%`);
        if (pressure >= launchAt) {
          onTick = null;
          bowl.classList.add("launch"); stay.querySelectorAll(".in-mouth").forEach((c) => c.classList.add("launch"));
          hint("WHOOSH! 🚀 It shot up into the sky!");
          pop(b.cx, b.b, "💦"); pop(b.cx - 20, b.b + 10, "💨");
          finishStep(1);
        }
      };
      useDone("Give up", () => finishStep(0.15));
    }

    // ===== MENTOS: all the mints in at once, then RUN =====
    function stepDropIn(st2) {
      hint("Hold the mints right over the top of the bottle and let go — they all drop in at once!");
      let bad = 0;
      const jars = shelf(st2);
      jars.forEach((j) => carry(j.node, j.it.icon.repeat(j.it.ok ? 4 : 1), "place-tool tube", {
        up(p) {
          const b = rect(bowl);
          if (!(Math.abs(p.x - b.cx) < b.w / 2 + 14 && p.y > b.t - 60 && p.y < b.t + 30)) { if (p.y < b.t + 40 && Math.abs(p.x - b.cx) < 140) hint("Missed the top of the bottle!"); return false; }
          if (!j.it.ok) { bad += 1; hint(`Plop. ${j.it.name[0].toUpperCase() + j.it.name.slice(1)} just sits there. Nothing happens!`); return false; }
          hint("The mints drop in... it's starting to fizz! 😳");
          foamEl.style.height = "40%";
          finishStep(1 - bad * 0.3);
          return false;
        },
      }));
    }
    function stepRun() {
      const b = rect(bowl);
      const kid = thing("🧑‍🔬", "runner", b.cx - 70, b.b - 30);
      let safe = false;
      hint("RUN! Drag yourself away from the bottle, quick!");
      const geyser = el("i", "geyser");
      put(geyser, b.cx - 15, b.t);
      host.appendChild(geyser);
      requestAnimationFrame(() => { geyser.style.height = b.t + 40 + "px"; geyser.style.top = "-40px"; });
      draggable(kid, { move(p) { if (Math.abs(p.x - b.cx) > 170) safe = true; } });
      setTimeout(() => {
        if (busy) return;
        if (safe) { hint("You got away dry! 😎 Look at it go!"); finishStep(1); }
        else { kid.textContent = "😵‍💫"; pop(b.cx - 70, b.b - 60, "💦"); hint("SPLOOSH! You got soaked! 😂 Step back sooner next time."); finishStep(0.45); }
      }, 1500);
    }

    // ===== INVISIBLE INK: paint the message with a brush, then heat it =====
    const MASK = ["X.X.XXX.X", "X.X..X..X", "XXX..X..X", "X.X..X...", "X.X.XXX.X"]; // H I !
    function paper() {
      if (st.paper) return st.paper;
      const w = Math.min(270, W() * 0.46), h = w * 0.55;
      const node = el("div", "letterpaper");
      node.style.width = w + "px"; node.style.height = h + "px";
      put(node, W() - w - 24, 24);
      const cells = [];
      MASK.forEach((row, r) => [...row].forEach((ch, c) => {
        const d = el("i", "cell" + (ch === "X" ? " guide" : ""));
        node.appendChild(d);
        cells.push({ d, r, c, want: ch === "X", wet: false });
      }));
      stay.appendChild(node);
      st.paper = { node, cells, w, h };
      return st.paper;
    }
    function stepPaint() {
      const P = paper();
      let ink = 0;
      hint("Dip the 🖌️ brush in the lemon juice, then paint over the dotted letters on the paper. When the brush is dry, dip it again!");
      const brush = thing("🖌️", "brush", homeX(), homeY());
      const want = P.cells.filter((c) => c.want).length;
      const score = () => {
        const good = P.cells.filter((c) => c.want && c.wet).length, messy = P.cells.filter((c) => !c.want && c.wet).length;
        return { good, messy };
      };
      let last = null;
      draggable(brush, {
        dy: -14,
        move(p) {
          if (over(p, bowl, 6)) { ink = 100; brush.classList.add("wet"); hint("Brush is wet! Now paint the letters."); }
          const r = rect(P.node);
          if (ink > 0 && p.x > r.l && p.x < r.r && p.y > r.t && p.y < r.b) {
            const c = Math.floor(((p.x - r.l) / r.w) * 9), rr = Math.floor(((p.y - r.t) / r.h) * 5);
            const cell = P.cells.find((x) => x.r === rr && x.c === c);
            if (cell && !cell.wet) { cell.wet = true; cell.d.classList.add("wet"); }
            if (last) ink -= Math.hypot(p.x - last.x, p.y - last.y) * 0.22;
            if (ink <= 0) { ink = 0; brush.classList.remove("wet"); hint("The brush is dry! Dip it in the lemon juice again."); }
            const s = score();
            count(`${Math.round((s.good / want) * 100)}% of the message`);
          }
          last = p;
        },
        up() { last = null; put(brush, homeX(), homeY()); },
      });
      useDone("It's dry — done ✅", () => {
        const s = score();
        finishStep(s.good / want * 1.1 - s.messy * 0.04);
      });
    }
    function stepHeat() {
      const P = paper();
      let heat = 0, scorch = 0;
      const marks = [];
      gaugeShow(0.99, 1, "#e0a04a");
      hint("Move the 🕯️ candle under the paper to warm it up. Close = faster, but if the flame TOUCHES the paper, it burns!");
      const candle = thing("🕯️", "candle", homeX(), H() - 100);
      let at = null;
      draggable(candle, { dy: 20, move(p) { at = p; }, up() { at = null; } });
      onTick = (dt) => {
        if (!at) return;
        const r = rect(P.node), c = rect(candle), flameY = c.t + 4, fx = c.cx;
        if (fx < r.l || fx > r.r || flameY < r.t) return;
        const gap = flameY - r.b;
        if (gap < 6) {
          scorch += 70 * dt;
          if (Math.random() < dt * 6) { const m = el("i", "scorch"); put(m, fx - r.l - 8, r.h - 14); P.node.appendChild(m); marks.push(m); }
          hint("It's BURNING! Pull the candle down!");
        } else if (gap < 110) {
          heat += ((110 - gap) / 110) * 32 * dt;
          if (gap < 22) scorch += 10 * dt;
          hint(heat < 100 ? "It's warming up... look, something's appearing!" : "");
        }
        P.cells.forEach((cl) => { if (cl.wet) cl.d.style.background = `rgba(120,70,20,${Math.min(1, heat / 100)})`; });
        gaugeSet(heat / 100);
        count(`message ${Math.min(100, Math.round(heat))}%`);
        if (scorch >= 100) { P.node.classList.add("burnt"); hint("🔥 Oh no — the paper caught fire! Quick, blow it out!"); finishStep(0.1); }
        else if (heat >= 100) {
          const good = P.cells.filter((x) => x.want && x.wet).length / P.cells.filter((x) => x.want).length;
          hint(good > 0.7 ? "There it is: HI! 🕵️ A secret message appeared!" : "Something appeared... but it's hard to read.");
          finishStep(1 - scorch / 160);
        }
      };
    }

    // ===== BALLOON: rub it on the wool jumper, then use the static =====
    function balloonScene() {
      if (st.bal) return st.bal;
      const w = W(), h = H();
      const cloth = el("div", "cloth", "<span>🧶 wool jumper</span>");
      Object.assign(cloth.style, { left: "14px", top: h * 0.32 + "px", width: Math.min(170, w * 0.28) + "px", height: h * 0.42 + "px" });
      const wall = el("div", "wallzone", "<span>🧱 wall</span>");
      Object.assign(wall.style, { left: w * 0.58 + "px", top: "12px", width: w * 0.4 - 12 + "px", height: h * 0.36 + "px" });
      const metal = el("div", "metal", "<span>🥄</span><small>metal spoon</small>");
      put(metal, w * 0.47, h - 80);
      stay.append(cloth, wall, metal);
      const papers = [];
      for (let k = 0; k < 9; k += 1) {
        const pnode = el("i", "paperbit");
        const x = w * 0.64 + rand(0, w * 0.3), y = h - 74 - rand(0, 16);
        pnode.style.transform = `translate(-50%,-50%) rotate(${rand(-40, 40)}deg)`;
        put(pnode, x, y);
        stay.appendChild(pnode);
        papers.push({ node: pnode, x, y, stuck: false });
      }
      const node = thing(`<span class="bal">🎈</span>`, "balloon", w * 0.36, h - 120, stay);
      const B = { node, cloth, wall, metal, papers, x: w * 0.36, y: h - 120, held: false, onWall: false, wallT: 0, dir: 0, acc: 0 };
      st.bal = B;
      const dropPapers = () => B.papers.filter((pp) => pp.stuck).forEach((pp) => {
        pp.stuck = false;
        stay.appendChild(pp.node);
        pp.x = B.x + rand(-20, 20); pp.y = h - 74 - rand(0, 14);
        put(pp.node, B.x + rand(-20, 20), B.y + 30);
        requestAnimationFrame(() => put(pp.node, pp.x, pp.y));
      });
      B.dropPapers = dropPapers;
      const fall = () => { B.onWall = false; node.classList.add("falling"); B.y = h - 120; put(node, B.x, B.y); setTimeout(() => node.classList.remove("falling"), 600); };
      B.fall = fall;
      draggable(node, {
        down() { B.held = true; B.onWall = false; node.classList.remove("onwall", "falling"); },
        move(p) {
          const dx = p.x - B.x;
          B.x = p.x; B.y = p.y;
          if (over(p, cloth)) {
            B.acc += dx;
            const sgn = Math.sign(dx);
            if (sgn && sgn !== B.dir && Math.abs(B.acc) > 14) {
              B.dir = sgn; B.acc = 0;
              st.charge = Math.min(10, st.charge + 0.6);
              if (Math.random() < 0.35) pop(p.x + rand(-20, 20), p.y + rand(-20, 20), "⚡", "small");
              if (B.papers.some((pp) => pp.stuck)) { dropPapers(); hint("Rubbing knocked the paper bits off!"); }
            }
          }
          if (over(p, metal, -4) && st.charge > 0.3) {
            st.charge = 0; dropPapers();
            pop(p.x, p.y, "⚡", "zap");
            hint("ZAP! ⚡ You touched the metal spoon and all the static jumped away! Rub it again.");
          }
        },
        up(p) {
          B.held = false;
          if (over(p, wall) && st.charge >= 3.5) { B.onWall = true; B.wallT = 0; node.classList.add("onwall"); hint("It's sticking to the wall... is it staying?"); }
          else if (over(p, wall)) { fall(); hint("It fell off. Not enough static! Rub it on the jumper more."); }
          else fall();
        },
      });
      return B;
    }
    function stepBalloon(st2) {
      const B = balloonScene();
      gaugeShow(st2.part === "rub" ? 0.7 : 0, st2.part === "rub" ? 1 : 0, "#8fd3ff");
      if (st2.part === "rub") hint("Drag the 🎈 balloon onto the wool jumper and rub it FAST back and forth! (Don't touch the metal spoon!)");
      if (st2.part === "lift") hint("Quick, before the static leaks away! Hold the balloon just above the paper bits. Pick up 5!");
      if (st2.part === "wall") { B.dropPapers(); hint("Now rub it again if you need to, then put it on the wall and let go!"); }
      let lifted = 0;
      onTick = (dt) => {
        st.charge = Math.max(0, st.charge - dt * (B.held ? 0.32 : 0.22)); // static slowly leaks into the air
        gaugeSet(st.charge / 10);
        B.node.querySelector(".bal").style.filter = st.charge > 0.5 ? `drop-shadow(0 0 ${Math.round(st.charge * 2.2)}px #8fd3ff)` : "";
        count(`⚡ static ${Math.round(st.charge * 10)}%`);
        const stuck = B.papers.filter((pp) => pp.stuck);
        if (stuck.length && st.charge < stuck.length * 0.45) {
          const pp = stuck[stuck.length - 1];
          pp.stuck = false; stay.appendChild(pp.node);
          pp.x = B.x + rand(-15, 15); pp.y = H() - 74 - rand(0, 14);
          put(pp.node, pp.x, pp.y);
          hint("A paper bit fell off — the static is running out!");
        }
        if (st2.part === "rub" && st.charge >= 7) { hint("⚡ It's crackling with static! Hurry — it leaks away into the air!"); finishStep(1); return; }
        if (st2.part === "lift") {
          const reach = st.charge * 13;
          B.papers.forEach((pp) => {
            if (pp.stuck) return;
            const below = pp.y - (B.y + 34);
            if (Math.abs(pp.x - B.x) < 40 && below > -12 && below < reach && st.charge > 1) {
              pp.stuck = true; lifted += 1;
              B.node.appendChild(pp.node);
              put(pp.node, 34 + rand(-18, 18), 62 + rand(0, 14));
            }
          });
          const n = B.papers.filter((pp) => pp.stuck).length;
          if (n >= 5) { hint("You picked up paper with NO hands! 🤯"); finishStep(1); }
          else if (n) hint(`${n} stuck! Get ${5 - n} more...`);
        }
        if (st2.part === "wall" && B.onWall) {
          B.wallT += dt;
          if (st.charge < 1.8) { B.fall(); hint("It slid off the wall — the static ran out! Rub it more."); }
          else if (B.wallT > 2.5) { hint("It's stuck to the wall like magic! ✨"); finishStep(1); }
        }
      };
      if (st2.part !== "rub") useDone("Give up", () => finishStep(st2.part === "lift" ? B.papers.filter((pp) => pp.stuck).length / 6 : 0.3));
    }

    // ===== ELECTROMAGNET: wrap the wire, connect the battery, pick up paperclips =====
    function nail() {
      if (st.nail) return st.nail;
      const node = el("div", "nail", `<i class="coil"></i>`);
      put(node, W() / 2 - 80, 70);
      stay.appendChild(node);
      st.nail = { node, coil: node.querySelector(".coil"), coils: 0 };
      return st.nail;
    }
    function stepWrap(st2) {
      const N = nail();
      gaugeShow(0.9, 1, "#c98a2b");
      hint("Wrap the wire around the nail: drag round and round the nail in circles. Neat coils make a strong magnet!");
      let amount = 0, lastA = null, down = false;
      listen(host, "pointerdown", (e) => { if (!busy) { down = true; lastA = null; e.preventDefault(); } });
      listen(window, "pointerup", () => { down = false; });
      listen(window, "pointermove", (e) => {
        if (!down || busy) return;
        const p = pt(e), r = rect(N.node);
        const cx = r.l + ((amount % 1) * 0.6 + 0.2) * r.w;
        if (Math.abs(p.x - cx) > 120 || Math.abs(p.y - r.cy) > 110) { lastA = null; return; }
        const a = Math.atan2(p.y - r.cy, (p.x - cx) * 1.6);
        if (lastA !== null) {
          let d = a - lastA;
          if (d > Math.PI) d -= Math.PI * 2;
          if (d < -Math.PI) d += Math.PI * 2;
          amount += Math.abs(d) / (Math.PI * 2);
          N.coils = Math.min(st2.n, Math.floor(amount));
          N.coil.style.width = (N.coils / st2.n) * 100 + "%";
          gaugeSet(amount / st2.n);
          count(`${N.coils} / ${st2.n} coils`);
          if (amount >= st2.n) { hint("Nice tight coil!"); finishStep(1); }
        }
        lastA = a;
      });
    }
    function stepWire() {
      const N = nail(), r = rect(N.node);
      const bx = W() / 2, by = H() - 150;
      const bat = el("div", "battery", `<span class="bt">🔋</span><i class="term plus">+</i><i class="term minus">−</i>`);
      put(bat, bx, by);
      stay.appendChild(bat);
      st.bat = bat;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "wires");
      stay.appendChild(svg);
      const ends = [{ col: "#e0644f", from: { x: r.l + 6, y: r.cy }, at: { x: r.l - 30, y: r.cy + 60 }, on: null }, { col: "#222", from: { x: r.r - 6, y: r.cy }, at: { x: r.r + 30, y: r.cy + 60 }, on: null }];
      const draw = () => { const nr = rect(N.node); ends[0].from = { x: nr.l + 6, y: nr.cy }; ends[1].from = { x: nr.r - 6, y: nr.cy }; svg.innerHTML = ends.map((e2) => `<path d="M${e2.from.x} ${e2.from.y} Q ${(e2.from.x + e2.at.x) / 2} ${Math.max(e2.from.y, e2.at.y) + 40} ${e2.at.x} ${e2.at.y}" stroke="${e2.col}" stroke-width="3" fill="none"/>`).join(""); };
      hint("Drag the red wire end to the + side of the battery, and the black wire end to the − side.");
      ends.forEach((e2) => {
        const dot = thing("", "wend", e2.at.x, e2.at.y, stay);
        dot.style.background = e2.col;
        draggable(dot, {
          move(p) { e2.at = p; draw(); },
          up(p) {
            const plus = bat.querySelector(".plus"), minus = bat.querySelector(".minus");
            e2.on = over(p, plus, 12) ? "+" : over(p, minus, 12) ? "-" : null;
            if (e2.on) { const t = rect(e2.on === "+" ? plus : minus); e2.at = { x: t.cx, y: t.cy }; put(dot, t.cx, t.cy); draw(); }
            if (ends[0].on && ends[1].on) {
              if (ends[0].on === ends[1].on) { hint("Both wires are on the same side! One on +, one on −."); return; }
              hint("Click! ⚡ Electricity is flowing round the coil. The nail is a magnet now!");
              N.node.classList.add("live");
              finishStep(ends[0].on === "+" ? 1 : 0.9);
            }
          },
        });
      });
      draw();
      st.wireDraw = draw;
    }
    function stepAttract(st2) {
      const N = nail();
      const w = W(), h = H();
      const stuff = [];
      const add = (icon, kind, n) => { for (let k = 0; k < n; k += 1) { const x = w * 0.15 + rand(0, w * 0.7), y = h - 76 - rand(0, 24); const node = thing(icon, "bit " + kind, x, y); node.style.pointerEvents = "none"; stuff.push({ node, kind, x, y, stuck: false }); } };
      add("📎", "clip", 6); add("🪙", "coin", 2); add("🔘", "button", 2); add("✏️", "pencil", 1);
      hint(`Drag the magnet nail over the table. Pick up ${st2.n} paperclips! (What else does it pick up? 🤔)`);
      count(`0 / ${st2.n}`);
      let tried = false;
      draggable(N.node, {
        move(p) {
          const r = rect(N.node);
          if (st.wireDraw) st.wireDraw();
          stuff.forEach((s2) => {
            if (s2.stuck) return;
            const near = s2.x > r.l - 10 && s2.x < r.r + 10 && s2.y - r.b < 60 && s2.y - r.b > -30;
            if (!near) return;
            if (s2.kind === "clip") {
              s2.stuck = true;
              N.node.appendChild(s2.node);
              put(s2.node, 20 + rand(0, r.w - 40), 22 + rand(0, 10));
            } else if (!tried) { tried = true; hint(`The ${s2.kind} doesn't stick — it's not made of iron!`); }
          });
          const n = stuff.filter((s2) => s2.stuck).length;
          count(`${n} / ${st2.n}`);
          if (n >= st2.n) { hint("Clink clink! The paperclips jumped onto your magnet! 🧲"); finishStep(1); }
        },
      });
    }

    // ===== MAGIC MILK: soap on a cotton bud, touched to the middle =====
    function stepDab(st2) {
      hint("Dip the cotton bud in the dish soap, then touch it to the MIDDLE of the milk!");
      let spots = bowl.querySelector(".dye-spots");
      if (!spots) {
        spots = el("div", "dye-spots");
        spots.innerHTML = ["#e0435a", "#3a7bd5", "#f2c230", "#e0435a", "#3a7bd5", "#f2c230"].map((c, k) => `<i style="background:${c};left:${18 + k * 12}%;top:${26 + (k % 3) * 18}%"></i>`).join("");
        bowl.appendChild(spots);
      }
      let bad = 0, soap = null;
      const jars = shelf(st2);
      const bud = thing(`<span class="bud"></span>`, "bud-tool", homeX(), homeY());
      draggable(bud, {
        dy: -10,
        move(p) { const j = jars.find((x) => over(p, x.node)); if (j) { soap = j.it; bud.classList.add("wet"); } },
        up(p) {
          const r = rect(bowl);
          if (!over(p, bowl, 12)) { put(bud, homeX(), homeY()); return; }
          if (!soap) { hint("You touched the milk... nothing happens. Dip the bud in the dish soap first!"); put(bud, homeX(), homeY()); return; }
          if (!soap.ok) { bad += 1; hint(`Hmm, ${soap.name} doesn't do anything. It has to be dish soap!`); soap = null; bud.classList.remove("wet"); put(bud, homeX(), homeY()); return; }
          const off = Math.hypot(p.x - r.cx, p.y - r.cy) / (r.w / 2);
          put(bud, r.cx, r.cy - 10);
          spots.classList.add("swirl");
          hint(off < 0.4 ? "WHOOSH! The colours zoom away from the soap! 🌈" : "The colours swirl a bit... the middle works even better!");
          finishStep((off < 0.4 ? 1 : 0.7) - bad * 0.3);
        },
      });
    }

    // ===== LAVA LAMP: drop in fizzy tablet pieces, one at a time =====
    function stepLava(st2) {
      if (st.layers.length) { st.layers[0].color = st2.color; paintBowl(); }
      hint("Look, the dye sank right through the oil into the water! Now drop in a piece of fizzy tablet.");
      let blobs = bowl.querySelector(".blobs");
      if (!blobs) { blobs = el("div", "blobs"); bowl.appendChild(blobs); }
      let n = 0, act = 0, bad = 0, spawnT = 0, quiet = 2;
      count(`0 / ${st2.n} pieces`);
      gaugeShow(0, 0.4, "#b98cff");
      for (let k = 0; k < st2.n; k += 1) {
        const pc = thing("💊", "place-tool tablet", homeX() + k * 36, homeY());
        draggable(pc, {
          up(p) {
            if (!over(p, bowl, 20)) return;
            pc.remove();
            n += 1;
            count(`${n} / ${st2.n} pieces`);
            if (act > 0.4) { bad += 1; pop(rect(bowl).cx, rect(bowl).t, "🫧"); hint("Too soon! It foamed up over the top. Wait until the blobs slow down!"); }
            else hint(n === 1 ? "Fizz! Look at the blobs go up... and down! 🟣" : "Fizz! The blobs are going again!");
            quiet = 2;
            act = 1;
            if (n >= st2.n) setTimeout(() => { if (alive) finishStep(1 - bad * 0.3); }, 2600);
          },
        });
      }
      onTick = (dt) => {
        act = Math.max(0, act - dt / 5);
        gaugeSet(act);
        spawnT -= dt;
        if (act > 0.05 && spawnT <= 0) {
          spawnT = 0.55 - act * 0.35;
          const bl = el("i", "blob");
          bl.style.left = rand(12, 78) + "%";
          bl.style.background = st2.color;
          bl.style.animationDuration = rand(2.4, 3.6) + "s";
          blobs.appendChild(bl);
          setTimeout(() => bl.remove(), 3600);
        }
        if (quiet > 0) { quiet -= dt; return; }
        if (n > 0 && n < st2.n) hint(act > 0.4 ? "Bubbling lots... wait for it to slow down..." : act > 0.05 ? "The blobs are slowing down. Drop in the next piece now!" : "It stopped. Drop in the next piece!");
      };
    }

    // ===== SALT CRYSTALS: hang the string, wait some days, keep the cat away =====
    function stepGrow(st2) {
      hint("Drag the ✏️ pencil with the string and lay it across the top of the glass.");
      const pencil = thing("✏️", "grow-tool", homeX(), homeY());
      draggable(pencil, {
        up(p) {
          const r = rect(bowl);
          if (Math.abs(p.x - r.cx) < r.w / 2 + 14 && Math.abs(p.y - r.t) < 45) {
            put(pencil, r.cx, r.t - 6);
            pencil.style.pointerEvents = "none";
            startDays();
          } else put(pencil, homeX(), homeY());
        },
      });
      function startDays() {
        const strand = el("div", "strand");
        bowl.appendChild(strand);
        let day = 0, t = 0, bumps = 0, cat = null, catX = 0;
        const catDays = [2, 4];
        count(`Day 0 / ${st2.n}`);
        hint("Now wait... the water slowly dries up and the salt comes out. ⏳");
        const grow = (k) => { for (let c = 0; c < k; c += 1) { const x = el("i", "crystal"); x.style.top = rand(10, 92) + "%"; x.style.left = rand(-6, 6) + "px"; const sz = rand(5, 10) + day; x.style.width = x.style.height = sz + "px"; strand.appendChild(x); } };
        onTick = (dt) => {
          t += dt;
          if (cat) {
            const r = rect(bowl);
            catX += dt * 70;
            put(cat, catX, r.b - 24);
            if (catX > r.l - 30) {
              cat.remove(); cat = null; bumps += 1;
              bowl.classList.remove("shake"); void bowl.offsetWidth; bowl.classList.add("shake");
              [...strand.children].forEach((x, k) => { if (k % 2) x.remove(); });
              hint("CRASH! The cat bumped the glass and lots of crystals fell off! 😿");
            }
          }
          if (t >= 1.8) {
            t = 0;
            day += 1;
            grow(3 + day);
            count(`Day ${day} / ${st2.n}`);
            if (!cat) hint(day < st2.n ? `Day ${day}: the crystals are growing! 💎` : "Look at all those crystals! 💎");
            if (catDays.includes(day) && day < st2.n) {
              catX = 10;
              cat = thing("🐈", "cat", catX, rect(bowl).b - 24);
              cat.style.pointerEvents = "auto";
              hint("Oh no, the 🐈 cat wants to play with the glass! Tap it to shoo it away!");
              listen(cat, "pointerdown", (e) => { e.stopPropagation(); if (!cat) return; pop(catX, rect(bowl).b - 50, "💨"); cat.remove(); cat = null; hint("Shoo! The cat ran away. 😺"); });
            }
            if (day >= st2.n) { onTick = null; finishStep(1 - bumps * 0.35); }
          }
        };
      }
    }

    function startStep() {
      reset();
      if (i >= steps.length) return finale();
      const st2 = steps[i];
      renderChips(recipeEl, steps, i);
      const fn = { scoop: stepScoop, drops: stepDrops, pour: stepPour, stir: stepStir, place: stepPlace, balloon: stepBalloon,
        punch: stepPunch, sink: stepSink, pump: stepPump, dropin: stepDropIn, run: stepRun, paint: stepPaint, heat: stepHeat,
        wrap: stepWrap, wire: stepWire, attract: stepAttract, dab: stepDab, lava: stepLava, grow: stepGrow }[st2.do];
      fn(st2);
    }

    let lastT = 0;
    function loop(t) {
      if (!alive) return;
      const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0;
      lastT = t;
      if (onTick && !busy) onTick(dt);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    function finale() {
      renderChips(recipeEl, steps, steps.length);
      const avg = qs.length ? qs.reduce((a, b) => a + b, 0) / qs.length : 0;
      const big = avg >= 0.8;
      alive = false;
      if (cup !== "none" && exp.foam !== false && exp.id !== "rocket" && exp.id !== "egg" && exp.id !== "rainbow") {
        foamEl.style.height = (big ? 96 : 45 + avg * 45) + "%";
        bowl.classList.add("stirring");
      }
      hint(big ? "🎉 It worked PERFECTLY!" : avg >= 0.45 ? "It sort of worked!" : "...that didn't really work.");
      const r = cup === "none" ? { cx: W() / 2, t: H() / 2 } : rect(bowl);
      const bits = big ? ["💥", "✨", exp.icon, "🎉"] : ["✨", exp.icon];
      for (let k = 0; k < (big ? 10 : 4); k += 1) setTimeout(() => pop(r.cx + rand(-120, 120), r.t + rand(-40, 60), bits[k % bits.length]), k * 120);
      setTimeout(() => done(clamp(avg, 0, 1)), 1700);
    }

    paintBowl();
    startStep();
  }

  // ---------- shop ----------
  function addRow(icon, title, text, btnText, can, onclick) {
    const row = el("div", "row");
    row.innerHTML = `<span class="ico">${icon}</span><span class="txt"><b>${title}</b>${text}</span>`;
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = btnText;
    b.disabled = !can;
    b.onclick = onclick;
    row.appendChild(b);
    $("shopRows").appendChild(row);
  }

  function openShop() {
    const rows = $("shopRows");
    rows.innerHTML = "";

    addRow("⚗️", "Supplies", `${s.supplies} in the box · a show uses 3`,
      "Buy 1 — 💰1", s.coins >= 1, () => { s.coins -= 1; s.supplies += 1; afterBuy(); });

    const nextLab = LABS[s.lab + 1];
    if (nextLab) {
      const newOnes = EXPS.filter((e) => e.lab === s.lab + 1).map((e) => e.icon).join(" ");
      addRow(nextLab.icon, `Better lab: ${nextLab.name}`, `Unlocks ${newOnes || "more space"}`,
        `💰 ${nextLab.cost}`, s.coins >= nextLab.cost, () => {
          s.coins -= nextLab.cost; s.lab += 1; afterBuy();
          msg(`New lab: ${LABS[s.lab].name}! ${newOnes} unlocked.`);
        });
    } else {
      addRow("🔬", "Lab", "This is the best lab there is", "Done ✅", false, () => {});
    }

    const nextHouse = HOUSES[s.house + 1];
    if (nextHouse) {
      addRow(nextHouse.icon, `New home: ${nextHouse.name}`, s.house + 1 >= 2 ? "A real scientist's house" : "Room to spread out",
        `💰 ${nextHouse.cost}`, s.coins >= nextHouse.cost, () => {
          s.coins -= nextHouse.cost; s.house += 1; afterBuy();
          msg(`You moved into a ${HOUSES[s.house].name}! ${HOUSES[s.house].icon}`);
        });
    } else {
      addRow("🏰", "Home", "You already live in the mansion", "Done ✅", false, () => {});
    }

    $("shopNote").textContent = `You have 💰${money(s.coins)} and ⚗️${s.supplies} supplies.`;
    $("shopScreen").hidden = false;
  }

  function afterBuy() { save(); renderAll(); openShop(); }

  // ---------- notebook ----------
  function openFacts() {
    const rows = $("factRows");
    rows.innerHTML = "";
    for (const e of EXPS) {
      const known = hasFact(e.id);
      const row = el("div", "row" + (known ? "" : " locked"));
      row.innerHTML = `<span class="ico">${known ? e.icon : "❔"}</span><span class="txt"><b>${known ? e.name : "Not tried yet"}</b>${known ? e.fact : e.lab > s.lab ? "Unlock it with a better lab." : "Do this experiment in a show to write it down."}</span>`;
      rows.appendChild(row);
    }
    $("factScreen").hidden = false;
  }

  // ---------- start ----------
  function startGame() {
    $("startScreen").hidden = true;
    renderAll();
    msg(`Welcome to your ${LABS[s.lab].name}. Do a show to earn your first coins!`);
  }

  function init() {
    const saved = load();
    // Draw the lab behind the start screen, so it doesn't look empty before you press a button
    s = saved || freshState();
    $("continueBtn").hidden = !saved;
    $("continueBtn").onclick = () => { if (saved) { s = saved; startGame(); } };
    $("newBtn").onclick = () => { s = freshState(); save(); startGame(); };

    $("startShowBtn").onclick = beginShow;
    $("pickBackBtn").onclick = () => { $("pickScreen").hidden = true; };
    $("shopClose").onclick = () => { $("shopScreen").hidden = true; renderAll(); };
    $("factClose").onclick = () => { $("factScreen").hidden = true; };
    $("endBtn").onclick = () => { $("endScreen").hidden = true; renderAll(); };

    renderAll();
  }

  init();
})();
