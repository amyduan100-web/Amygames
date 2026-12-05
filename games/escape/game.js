// Escape! An escape room story in an old mansion.
// Level 1 (exciting) has 2 rooms, Level 2 (creepy) has 3 rooms. Escape a level fast (1 hour for 2 rooms, 1.5 hours for 3 rooms) to unlock the next one.
// The puzzles make you THINK: counting, a little math, reading clocks, reading backwards, secret codes,
// Roman numerals, putting clues in order... and watch out for the Trickster's fake clues!
// Every round the puzzles are the same, but the answers are different.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = "amygames.escape.save";
  // How fast you must escape a level to unlock the next one. Levels with 3 rooms get more time!
  // (Levels 8 and up have 3 puzzles in every room, so they get 2 hours)
  const unlockSecs = (level) => (level >= 8 ? 120 : level >= 5 || LEVEL_ROOMS[level] >= 3 ? 90 : 60) * 60;
  const unlockText = (level) => ({ 3600: "1 hour", 5400: "1 and a half hours", 7200: "2 hours" })[unlockSecs(level)];
  const LEVEL_ROOMS = { 1: 2, 2: 3, 3: 3, 4: 3 };
  const FREE_HINTS = 3;        // everyone starts with 3 free hints
  const HINT_COST = 20;        // after that, a hint costs 20 coins
  const LEVEL_COINS = 10;      // you get 10 coins every time you finish a level
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffle = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const CIRCLED = ["①", "②", "③", "④", "⑤"];
  const CLOCKS = ["🕐", "🕑", "🕒", "🕓", "🕔", "🕕", "🕖", "🕗", "🕘", "🕙", "🕚", "🕛"]; // 1 o'clock ... 12 o'clock
  const ROMAN = ["I", "II", "III"];
  // A big, clear clock face with all 12 numbers. The short hand points at the hour.
  function clockSVG(h, size = 130) {
    let nums = "";
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * 2 * Math.PI;
      nums += `<text x="${(50 + 36 * Math.sin(a)).toFixed(1)}" y="${(50 - 36 * Math.cos(a) + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#3a2a1a">${n}</text>`;
    }
    const ang = (h % 12) * 30;
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" style="vertical-align:middle" role="img" aria-label="clock">` +
      `<circle cx="50" cy="50" r="47" fill="#fff8e6" stroke="#7a4f2a" stroke-width="5"/>${nums}` +
      `<line x1="50" y1="50" x2="50" y2="14" stroke="#6b7a8a" stroke-width="2.5" stroke-linecap="round"/>` +
      `<line x1="50" y1="50" x2="50" y2="27" stroke="#c0392b" stroke-width="6" stroke-linecap="round" transform="rotate(${ang} 50 50)"/>` +
      `<circle cx="50" cy="50" r="4" fill="#3a2a1a"/></svg>`;
  }

  // ---------- Items you can carry ----------
  // (items with "read" are notes or maps: click them in your bag to read them)
  const ITEMS = {
    key: { icon: "🗝️", name: "small key" },
    flashlight: { icon: "🔦", name: "flashlight" },
    candle: { icon: "🕯️", name: "candle" },
    map: { icon: "🗺️", name: "treasure map", read: () => ["🗺️", "The treasure map", `An old explorer's map. You see:<br><span class="clue" style="letter-spacing:2px">${run().ans.mapIcons.join(" ")}</span>`] },
    magnifier: { icon: "🔍", name: "magnifying glass" },
    bookNote: { icon: "📜", name: "desk note", read: () => ["📜", "A note from the desk", `<i>"The secret book: count the <b>red</b> books on the shelf, then add the number on the knight's shield."</i>`] },
    goldKey: { icon: "🔑", name: "golden key" },
    heartKey: { icon: "💗", name: "heart key" },
    screwdriver: { icon: "🪛", name: "screwdriver" },
    battery: { icon: "🔋", name: "battery" },
    fuse: { icon: "🔌", name: "fuse" },
    gear: { icon: "⚙️", name: "gear" },
    ring: { icon: "💍", name: "ring" },
    orb: { icon: "🔮", name: "magic orb" },
    crystal: { icon: "💎", name: "crystal" },
  };
  const COLORS = { red: "🟥", blue: "🟦", green: "🟩", yellow: "🟨" };
  const NOTES = ["Do", "Re", "Mi", "Fa", "Sol"];
  const NOTE_ICONS = { Do: "🔴", Re: "🟠", Mi: "🟡", Fa: "🟢", Sol: "🔵" };
  const SYMBOLS = ["🌙", "⭐", "☀️", "⚡"];
  // Level 3 and 4 things
  const RAINBOW = ["red", "orange", "yellow", "green", "blue", "purple"];
  const RAINBOW_ICONS = { red: "🔴", orange: "🟠", yellow: "🟡", green: "🟢", blue: "🔵", purple: "🟣" };
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const FRUITS = ["🍎", "🍐", "🍊", "🍋", "🍇", "🍌"];
  const countPairs = (w, t) => { let n = 0; for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) if (w[i] + w[j] === t) n++; return n; };
  const RIDDLES = [
    { q: "I have hands, but I can't clap.", a: "🕰️" },
    { q: "I have keys, but I can't open any locks.", a: "🎹" },
    { q: "The more of me you take, the more you leave behind.", a: "👣" },
    { q: "I have to be broken before you can use me.", a: "🥚" },
    { q: "I'm full of holes, but I can still hold water.", a: "🧽" },
    { q: "I have a neck, but no head.", a: "🍾" },
    { q: "I have a thumb and four fingers, but I'm not alive.", a: "🧤" },
    { q: "I have four legs, but I can't walk.", a: "🪑" },
  ];
  const pad2 = (n) => String(n).padStart(2, "0");
  const LAB_ICONS = ["🧪", "⚗️", "🧫", "🧲"];

  // New answers for every round (same puzzles, different answers!)
  function newAnswers(level) {
    if (level >= 5) return MORE.answers(level); // Levels 5 and up (more-levels.js)
    if (level === 1) {
      // Bedroom code: ① = stars on the map, ② = stars − trees, ③ = the hour on the clock, ④ = ② + ③
      const stars = rint(4, 9), trees = rint(1, stars - 1);
      const d1 = stars, d2 = stars - trees, d3 = rint(1, Math.max(1, 9 - d2)), d4 = d2 + d3;
      const mapIcons = shuffle([...Array(stars).fill("⭐"), ...Array(trees).fill("🌲"), ...Array(rint(2, 4)).fill("🏔️"), "❌"]);
      // Library: the globe shows the colors BACKWARDS; book = red books + Roman number on the shield
      const colors = shuffle(Object.keys(COLORS));
      const shield = rint(1, 3), red = rint(1, 5);
      const shelf = shuffle([...Array(red).fill("📕"), ...Array(rint(2, 4)).fill("📗"), ...Array(rint(2, 4)).fill("📘"), ...Array(rint(1, 3)).fill("📙")]);
      return { code: [d1, d2, d3, d4], mapIcons, colors, shield, shelf, book: red + shield };
    }
    if (level === 3) {
      // Garden: a 3-letter word hidden in rose bushes. Tower: the day they met, as numbers. Chapel: candles in rainbow order.
      const words = ["HUG", "JOY", "SUN", "SKY", "DEW", "BUD", "PIE", "KIT", "OWL", "BEE"];
      const word = pick(words);
      const fakeWord = pick(words.filter((w) => w !== word));
      const month = rint(1, 12), day = rint(1, 28);
      const candles = shuffle(RAINBOW).slice(0, 4).sort((a, b) => RAINBOW.indexOf(a) - RAINBOW.indexOf(b));
      let candleShow = shuffle(candles);
      while (candleShow.join() === candles.join()) candleShow = shuffle(candles);
      return { word, fakeWord, month, day, candles, candleShow };
    }
    if (level === 4) {
      // Mirrors: start at the star and follow 3 arrows on a 3x3 grid
      let r0, c0, r, c, moves;
      do {
        r0 = rint(0, 2); c0 = rint(0, 2); r = r0; c = c0; moves = [];
        while (moves.length < 3) {
          const opts = [];
          if (c < 2) opts.push(["→", 0, 1]);
          if (c > 0) opts.push(["←", 0, -1]);
          if (r < 2) opts.push(["↓", 1, 0]);
          if (r > 0) opts.push(["↑", -1, 0]);
          const back = { "→": "←", "←": "→", "↑": "↓", "↓": "↑" }[moves[moves.length - 1]];
          const m = pick(opts.filter((o) => o[0] !== back)); // never walk straight back
          moves.push(m[0]); r += m[1]; c += m[2];
        }
      } while (r === r0 && c === c0);
      // Scale: exactly TWO fruits add up to the magic weight (and only one pair works)
      let weights, pair, weight;
      do {
        weights = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, FRUITS.length);
        const i = rint(0, FRUITS.length - 1);
        let j = rint(0, FRUITS.length - 1);
        while (j === i) j = rint(0, FRUITS.length - 1);
        pair = [i, j].sort();
        weight = weights[i] + weights[j];
      } while (countPairs(weights, weight) !== 1);
      // Vault: 3 riddles
      const riddles = shuffle(RIDDLES.map((_, k) => k)).slice(0, 3);
      return { start: [r0, c0], moves, target: [r, c], weights, pair, weight, riddles };
    }
    // Ballroom: notes are mixed up with order numbers; the heart door wants TWICE the dead roses
    const notes = shuffle(NOTES);
    const dead = rint(3, 8);
    const vase = shuffle([...Array(dead).fill("🥀"), ...Array(rint(2, 5)).fill("🌹"), ...Array(rint(2, 4)).fill("🌷")]);
    // Lab: a secret code: each icon means a number. The toolbox code is 3 icons.
    const values = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
    const labKey = LAB_ICONS.map((icon, i) => ({ icon, n: values[i] }));
    const toolOrder = shuffle(labKey).slice(0, 3);
    const password = pick(["MOON", "STAR", "FROG", "CAKE", "BEAR", "SNOW", "LAMP", "DRUM", "WOLF", "RAIN"]);
    // Attic: 4 symbols (2 behind the bats, 2 in the lightning); the clock = a clock time + some hours
    const symbols = shuffle(SYMBOLS);
    const start = rint(1, 12), add = rint(2, 4);
    const hour = ((start - 1 + add) % 12) + 1;
    const fakeHour = hour === 12 ? 6 : 12;
    return { notes, noteShow: shuffle(notes.map((x, i) => ({ x, i }))), dead, vase, labKey, toolOrder, password, symbols, start, add, hour, fakeHour };
  }

  // ---------- Saved game ----------
  let s = null;
  function fresh() { return { v: 2, unlocked: 1, best: {}, run: null, coins: 0, hints: FREE_HINTS, sound: true }; }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* no saving */ } }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!d) return null;
      if (d.v === 1) { d.v = 2; d.run = null; d.sound = true; } // (the puzzles changed, so start the round fresh)
      return d.v === 2 ? d : null;
    } catch (e) { return null; }
  }
  // the round you're playing now: { level, room, ans, inv, flags, secs }
  const run = () => s.run;
  const has = (id) => run().inv.includes(id);
  const flag = (k) => !!run().flags[k];
  const setFlag = (k) => { run().flags[k] = 1; save(); };
  let held = null; // the item you're holding
  // Some things hide their clue: the first time you look, you find nothing (or the Trickster says so)...
  // but if you search again, you find it! Returns true once you've searched enough times.
  function searchAgain(id, need, msgs) {
    const k = "s_" + id;
    const n = (run().flags[k] || 0) + 1;
    run().flags[k] = n;
    save();
    if (n >= need) return true;
    say(msgs[Math.min(n - 1, msgs.length - 1)] + "  🔍");
    return false;
  }

  // ---------- Spooky sounds (made by the computer, no files needed) ----------
  let audio = null;
  function sound(kind) {
    if (!s || !s.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime;
      const gain = audio.createGain();
      gain.connect(audio.destination);
      if (kind === "boom" || kind === "bang") {
        const o = audio.createOscillator();
        o.type = "sine";
        o.frequency.setValueAtTime(kind === "boom" ? 90 : 140, t);
        o.frequency.exponentialRampToValueAtTime(30, t + 0.6);
        gain.gain.setValueAtTime(0.14, t); // (quieter boom)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
        o.connect(gain); o.start(t); o.stop(t + 0.75);
      } else if (kind === "creak") {
        const o = audio.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(180, t);
        o.frequency.linearRampToValueAtTime(260, t + 0.5);
        o.frequency.linearRampToValueAtTime(150, t + 1);
        gain.gain.setValueAtTime(0.02, t);
        gain.gain.linearRampToValueAtTime(0.001, t + 1);
        o.connect(gain); o.start(t); o.stop(t + 1);
      } else if (kind === "whisper") {
        const len = audio.sampleRate * 1.2;
        const buf = audio.createBuffer(1, len, audio.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
        const src = audio.createBufferSource();
        src.buffer = buf;
        const f = audio.createBiquadFilter();
        f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 2;
        gain.gain.value = 0.07;
        src.connect(f); f.connect(gain); src.start(t);
      } else if (kind === "ding" || kind === "wrong") {
        const o = audio.createOscillator();
        o.type = kind === "ding" ? "triangle" : "square";
        o.frequency.setValueAtTime(kind === "ding" ? 880 : 150, t);
        if (kind === "ding") o.frequency.setValueAtTime(1320, t + 0.12);
        gain.gain.setValueAtTime(kind === "ding" ? 0.1 : 0.04, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        o.connect(gain); o.start(t); o.stop(t + 0.4);
      } else if (kind === "note") {
        // (used by the piano)
      }
    } catch (e) { /* no sound */ }
  }
  function playNote(name) {
    if (!s.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const freq = { Do: 262, Re: 294, Mi: 330, Fa: 349, Sol: 392 }[name];
      const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
      o.type = "triangle"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.65);
    } catch (e) { /* no sound */ }
  }
  function renderSound() { $("soundBtn").textContent = s.sound ? "🔊" : "🔇"; }
  $("soundBtn").addEventListener("click", () => { s.sound = !s.sound; save(); renderSound(); if (s.sound) sound("ding"); });

  // ---------- Showing things ----------
  function say(t) { $("msg").textContent = t; }
  function give(id) {
    if (!has(id)) run().inv.push(id);
    sound("ding");
    save(); renderInv();
  }
  function takeAway(id) {
    run().inv = run().inv.filter((x) => x !== id);
    if (held === id) held = null;
    save(); renderInv();
  }
  function renderInv() {
    const box = $("inv");
    box.innerHTML = '<span class="label">🎒 Bag:</span>';
    if (!run() || !run().inv.length) { box.insertAdjacentHTML("beforeend", '<span class="none">Nothing yet. Look around!</span>'); return; }
    for (const id of run().inv) {
      const it = ITEMS[id];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "item" + (held === id ? " held" : "");
      b.title = it.name;
      b.textContent = it.icon;
      b.addEventListener("click", () => {
        if (paused()) return;
        if (it.read) { const [art, title, text] = it.read(); look(art, title, text); return; } // read notes and maps
        held = held === id ? null : id;
        say(held ? `✋ You're holding the ${it.icon} ${it.name}. Click something in the room to use it!` : "You put it back in your bag.");
        renderInv();
      });
      box.appendChild(b);
    }
  }
  function shakeObj(el) { if (!el) return; el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }

  // A pop-up to look at something closely (and puzzles)
  function look(art, title, text, body) {
    if (art.startsWith("<svg")) $("lookArt").innerHTML = art; else $("lookArt").textContent = art;
    $("lookTitle").textContent = title;
    $("lookText").innerHTML = text;
    $("lookBody").innerHTML = "";
    $("lookNote").textContent = "";
    if (body) body($("lookBody"));
    $("lookScreen").hidden = false;
  }
  const lookNote = (t) => { $("lookNote").textContent = t; };
  const closeLook = () => { $("lookScreen").hidden = true; };
  $("lookClose").addEventListener("click", closeLook);
  const wrong = (t) => { lookNote(t); sound("wrong"); };

  // A typed code lock
  function codeLock(box, length, check, placeholder) {
    const inp = document.createElement("input");
    inp.className = "code-input";
    inp.maxLength = length;
    inp.placeholder = placeholder || "?".repeat(length);
    inp.inputMode = /^[\d?]+$/.test(placeholder || "0") ? "numeric" : "text";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "big-btn";
    b.textContent = "Try it 🔓";
    const go = () => check(inp.value.trim().toUpperCase());
    b.addEventListener("click", go);
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    box.appendChild(inp);
    box.appendChild(b);
    setTimeout(() => inp.focus(), 50);
  }
  // A lock where you press buttons in the right order
  function buttonLock(box, buttons, length, check, onPress) {
    let entered = [];
    const show = document.createElement("div");
    show.className = "entered";
    const pad = document.createElement("div");
    pad.className = "puzzle";
    const draw = () => { show.textContent = entered.map((k) => buttons.find((x) => x.id === k).icon).join(" ") || "…"; };
    for (const btn of buttons) {
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = btn.icon + (btn.small ? `<br><small style="font-size:11px">${btn.small}</small>` : "");
      b.addEventListener("click", () => {
        if (onPress) onPress(btn.id);
        entered.push(btn.id);
        draw();
        if (entered.length === length) {
          const ok = check(entered);
          if (!ok) setTimeout(() => { entered = []; draw(); }, 700);
        }
      });
      pad.appendChild(b);
    }
    draw();
    box.appendChild(show);
    box.appendChild(pad);
  }

  // ---------- The rooms ----------
  // Each thing: where it is (x, y in %), how big, and what happens when you click it.
  const ROOMS = [
    // ===== Level 1, Room 1: exciting =====
    {
      name: "The Explorer's Bedroom", mood: "exciting", style: "exciting",
      intro: { art: "🚪💥🧭", title: "Level 1: CRASH!", text: "The big front door slams shut behind you and Lily! You're locked in an old explorer's bedroom. The door out has a lock with <b>4 numbers</b>. The explorer hid the code in pieces all over the room: ① ② ③ ④. Find them all, and figure them out!<br><br>🔍 <b>Tip:</b> some things hide their clues. The first time you look, you might find nothing, or the 😈 Trickster might say \"there's nothing here!\" Look again! It's not a bug, it's a trick!" },
      things: [
        { id: "rug", icon: "🟫", label: "Rug", x: 22, y: 86, size: 46, click() {
          if (flag("rug")) return say("Just a dusty old rug.");
          if (!searchAgain("rug", 2, ["You look at the rug. Just a dusty old rug... nothing here."])) return;
          setFlag("rug"); give("key");
          say("You lift the dusty rug... *cough cough*... and find a 🗝️ small key!");
        } },
        { id: "wardrobe", icon: "🚪", label: "Wardrobe", x: 12, y: 46, size: 70, click(el) {
          if (flag("wardrobe")) return say("Just old explorer coats and a pith helmet. 🎩");
          if (held !== "key") { shakeObj(el); return say("The wardrobe is locked. There's a tiny keyhole..."); }
          setFlag("wardrobe"); takeAway("key"); give("flashlight"); give("map");
          look("🚪🗺️", "It opens!", "The wardrobe swings open... A <b>🗺️ treasure map</b> flutters out, and on the floor there's a <b>🔦 flashlight</b>!<br><small>(Click the map in your bag to read it.)</small>");
        } },
        { id: "painting", icon: "🖼️", label: "Painting", x: 40, y: 26, size: 54, click() {
          if (held === "flashlight" || flag("painting")) {
            setFlag("painting");
            return look("🖼️🔦", "The explorer's painting", `Hidden writing glows in the flashlight:<br><span class="clue">① = how many ⭐ are on my treasure map</span>`);
          }
          say("A painting of a brave old explorer. 🧭 There's something written on it, but it's too dark to see.");
        } },
        { id: "window", icon: "🪟", label: "Window", x: 82, y: 28, size: 58, click() {
          if (held === "candle" || flag("window")) {
            setFlag("window");
            return look("🪟🕯️", "The foggy window", `The candle warms the foggy glass... finger writing appears!<br><span class="clue">② = ⭐ take away 🌲</span><br>(the stars and trees on the map)`);
          }
          say("The window is cold and foggy. Maybe something warm would help...");
        } },
        { id: "clock", icon: CLOCKS[0], label: "Ship's clock", x: 60, y: 24, size: 46, click() {
          setFlag("clock");
          look(clockSVG(run().ans.code[2], 170), "The ship's clock", "The old ship's clock stopped. Look at the short red hand! What time is it?");
        } },
        { id: "bed", icon: "🛏️", label: "Bed", x: 38, y: 68, size: 72, click() {
          if (held === "flashlight" || flag("bedNote")) {
            setFlag("bedNote");
            return look("🛏️🔦", "Under the bed", `You shine the flashlight under the bed. A note is stuck there:<br><span class="clue">③ = the hour the ship's clock stopped</span>`);
          }
          if (!flag("cat")) { setFlag("cat"); sound("bang"); return look("🛏️🐈", "Under the bed...", "WHOOSH! A cat jumps out from under the bed and zooms away! 🐈💨 It's too dark to see what else is under there."); }
          say("It's too dark under the bed to see anything...");
        } },
        { id: "pillow", icon: "💤", label: "Pillow", x: 30, y: 60, size: 30, click() {
          if (!flag("pillow") && !searchAgain("pillow", 3, ["Just a soft, fluffy pillow. Nothing here.", "😈 A voice laughs: \"There's NOTHING in the pillow! Go away!\" ...It's the Trickster!"])) return;
          setFlag("pillow");
          look("💤📜", "A note in the pillow", `<span class="clue">④ = ② + ③</span>`);
        } },
        { id: "desk", icon: "📝", label: "Note on desk", x: 52, y: 64, size: 34, click() {
          setFlag("fake");
          look("📝😇", "A note", `<i>"Psst! The code is <b>1 2 3 4</b>. Trust me!<br>— your friend 😇"</i><br><br><small>Hmm... who wrote this? Is it really a friend?</small>`);
        } },
        { id: "table", icon: "🕯️", label: "Candle", x: 66, y: 62, size: 40, hide: () => has("candle") || flag("window"), click() {
          give("candle"); say("You take the 🕯️ candle. It's still warm. Someone was here just before you!");
          render();
        } },
        { id: "door", icon: "🚪", label: "Door (🔢 lock)", x: 90, y: 58, size: 78, click() {
          look("🚪🔢", "The locked door", "The door has a lock with 4 numbers: ① ② ③ ④", (box) => {
            codeLock(box, 4, (v) => {
              if (v === run().ans.code.join("")) { closeLook(); sound("ding"); nextRoom(); }
              else if (v === "1234") wrong("😈 HA HA HA! The note was a TRICK! Find the real clues!");
              else wrong("🔒 Bzzzt! Wrong code. Check every clue again!");
            }, "0000");
          });
        } },
      ],
      hint() {
        // Before the wardrobe is open, you don't have the map or the flashlight yet
        const wardrobe = flag("wardrobe") ? null
          : has("key") ? "You need what's in the wardrobe first! Hold the 🗝️ key (click it in your bag), then click the wardrobe."
          : "You need what's in the wardrobe first, but it's locked. Look on the floor... things can hide UNDER other things. If you find nothing, look AGAIN! 👀";
        return [
          ["① the first number", !flag("painting") ? (wardrobe || "Hold the 🔦 flashlight and click the painting on the wall.")
            : "① = how many ⭐ are on the map. Click the 🗺️ map in your bag and count only the stars!"],
          ["② the second number", !flag("window") ? (has("candle") ? "Hold the 🕯️ candle and click something cold and foggy." : "Something warm is on the little table... take it! 🕯️")
            : wardrobe || "② = ⭐ take away 🌲. On the 🗺️ map, count the stars, count the trees, then do stars minus trees."],
          ["③ the third number", !flag("bedNote") ? (wardrobe || "The flashlight can help you see somewhere dark... like under the bed! 🔦")
            : "③ = the hour on the ship's clock. Look where the short red hand points!"],
          ["④ the fourth number", !flag("pillow") ? "Search something soft on the bed, again and again. Don't believe the Trickster! 💤"
            : "④ = ② + ③. Add your second and third numbers together! (And don't trust the note on the desk.)"],
        ];
      },
    },
    // ===== Level 1, Room 2: exciting =====
    {
      name: "The Secret Library", mood: "exciting", style: "exciting",
      intro: { art: "📚✨", title: "The Secret Library", text: "You and Lily run into a huge library with books all the way up to the ceiling! The fireplace crackles, a knight's armor stands guard... The big door has a <b>golden lock</b>. Somewhere in here is a golden key." },
      things: [
        { id: "globe", icon: "🌍", label: "Globe", x: 44, y: 60, size: 50, click() {
          if (!flag("globe") && !searchAgain("globe", 2, ["You spin the globe... round and round... nothing happens."])) return;
          setFlag("globe");
          const back = [...run().ans.colors].reverse();
          look("🌍📜", "The spinning globe", `You spin the globe... it stops and pops open! Inside is a note written in mirror writing:<br><span class="clue">${back.map((c) => COLORS[c]).join(" ")}</span><br><i>"!sdrawkcab em daeR"</i>`);
        } },
        { id: "desk", icon: "🗄️", label: "Desk (🎨 lock)", x: 64, y: 66, size: 62, click() {
          if (flag("desk")) return say("The desk drawer is open and empty.");
          look("🗄️🎨", "The desk", "The drawer has a lock with 4 colored buttons. Press them in the right order!", (box) => {
            buttonLock(box, Object.entries(COLORS).map(([id, icon]) => ({ id, icon })), 4, (entered) => {
              if (entered.join() === run().ans.colors.join()) {
                setFlag("desk"); give("magnifier"); give("bookNote"); closeLook();
                look("🗄️🔍", "Pop!", "The drawer springs open! Inside: a <b>🔍 magnifying glass</b> and a <b>📜 note</b>.<br><small>(Click the note in your bag to read it.)</small>");
                return true;
              }
              if (entered.join() === [...run().ans.colors].reverse().join()) wrong("🔒 Clunk. Hmm... did you read the note the right way?");
              else wrong("🔒 Clunk. Wrong colors! Try again.");
              return false;
            });
          });
        } },
        { id: "shelf", icon: "📚", label: "Bookshelf", x: 18, y: 40, size: 84, click() {
          if (flag("book")) return say("The secret drawer in the bookshelf is empty now.");
          setFlag("shelf");
          look("📚", "The bookshelf", `The top shelf has these books:<br><span class="clue" style="letter-spacing:1px">${run().ans.shelf.join("")}</span><br>Below them are 9 old books with numbers. Which one do you pull?`, (box) => {
            const pad = document.createElement("div");
            pad.className = "puzzle";
            for (let n = 1; n <= 9; n++) {
              const b = document.createElement("button");
              b.type = "button";
              b.textContent = n;
              b.addEventListener("click", () => {
                if (n === run().ans.book) {
                  setFlag("book"); give("goldKey"); closeLook(); sound("boom");
                  look("📚🔑", "RUMBLE... CLICK!", "You pull the book... the whole bookshelf rumbles and a secret drawer slides out! Inside: a <b>🔑 golden key</b>!");
                } else if (n === 9) wrong("😈 HA HA! That's the Trickster's book! A spring pops out and boings you on the nose! 🤡");
                else wrong(pick(["📕 Just a book about frogs 🐸. Nope!", "📗 A cookbook. Yum, but no.", "📘 A boring book about rocks.", "📙 A joke book. Ha ha! But nothing happens."]));
              });
              pad.appendChild(b);
            }
            box.appendChild(pad);
          });
        } },
        { id: "armor", icon: "🛡️", label: "Knight's shield", x: 30, y: 62, size: 50, click() {
          if (held === "magnifier" || flag("shield")) {
            setFlag("shield");
            return look("🛡️🔍", "The knight's shield", `With the magnifying glass you see old letters carved on the shield:<br><span class="clue">${ROMAN[run().ans.shield - 1]}</span><br><small>The knights of long ago wrote numbers in a funny way...</small>`);
          }
          sound("bang");
          say("CLANK! The knight's arm moves!!! ...Oh, Lily bumped it. 😅 There's something tiny carved on the shield.");
        } },
        { id: "fire", icon: "🔥", label: "Fireplace", x: 84, y: 64, size: 58, click() {
          if (held === "magnifier" || flag("ashes")) {
            setFlag("ashes");
            return look("🔥🔍", "The fireplace", `In the ashes there's a burnt note:<br><span class="clue">"Pull book 9! 😈"</span><br><small>It's signed... <b>the Trickster</b>.</small>`);
          }
          say("The fire crackles. There's something tiny in the ashes.");
        } },
        { id: "telescope", icon: "🔭", label: "Telescope", x: 46, y: 26, size: 44, click() { sound("whisper"); say("You look through the telescope... the moon! And WHOOSH, a bat flies right past! 🦇"); } },
        { id: "door", icon: "🚪", label: "Door (🔑 lock)", x: 92, y: 36, size: 74, click(el) {
          if (held !== "goldKey") { shakeObj(el); return say("A big door with a golden keyhole. It needs a golden key!"); }
          takeAway("goldKey"); sound("creak"); nextRoom();
        } },
      ],
      hint() {
        if (flag("book")) return "Hold the 🔑 golden key and click the door!";
        const t = [];
        if (!flag("desk")) t.push(["🎨 The desk's color lock", !flag("globe") ? "Something round on the floor can spin... spin it more than once! 🌍"
          : "The globe's note says \"Read me backwards!\" So press the colors in the OPPOSITE order: last one first!"]);
        t.push(["🛡️ The knight's shield", !flag("desk") ? "You need something from the desk first. 🗄️"
          : !flag("shield") ? "Hold the 🔍 magnifying glass and look at the knight's shield."
          : "The shield has an old Roman number: I = 1, II = 2, III = 3."]);
        t.push(["📕 The red books", !flag("shelf") ? "Click the bookshelf and count the RED books 📕 on the top shelf."
          : "Count only the RED books 📕 on the top shelf (not the other colors)."]);
        t.push(["📚 Which book to pull", !flag("desk") ? "Open the desk first. There's a note inside! 🗄️"
          : "Read the 📜 note from the desk (click it in your bag): red books + the shield's number. Don't trust the Trickster!"]);
        return t;
      },
    },
    // ===== Level 2, Room 3: creepy =====
    {
      name: "The Haunted Ballroom", mood: "creepy", style: "creepy",
      intro: { art: "👻💃🥀", title: "Level 2: The Haunted Ballroom", text: "Behind the library door is a dark, dusty ballroom. Spooky music is playing... but nobody is there. They say the ghosts of a prince and princess still dance here every night. The door out is shaped like a heart, with a number lock." },
      things: [
        { id: "letter", icon: "💌", label: "Old letter", x: 30, y: 70, size: 42, click() {
          setFlag("letter");
          look("💌👻", "An old letter", "The paper is cold as ice...<br><i>\"Our song is in the music box, but the ghosts mixed up the notes. Play them on the piano <b>in the right order</b>, and my heart key is yours.<br>The heart door wants the <b>dead roses</b>... but the mirror knows the secret.<br>— the Ghost Prince\"</i> 👻");
        } },
        { id: "musicbox", icon: "🎶", label: "Music box", x: 52, y: 60, size: 44, click() {
          if (!flag("music") && !searchAgain("music", 2, ["The music box is stuck. Nothing happens... 😕"])) return;
          setFlag("music");
          const show = run().ans.noteShow;
          look("🎶👻", "The music box", `A tiny dancer spins all by itself... The notes are all mixed up! Each one has a little number:<br><span class="clue" style="letter-spacing:1px">${show.map((n) => `${CIRCLED[n.i]}${NOTE_ICONS[n.x]}${n.x}`).join("  ")}</span>`);
        } },
        { id: "piano", icon: "🎹", label: "Piano", x: 18, y: 46, size: 76, click() {
          if (flag("piano")) return say("You play a little song on the piano. 🎵 The ghosts sway...");
          look("🎹", "The piano", "Play the ghost song! Press 5 keys.", (box) => {
            buttonLock(box, NOTES.map((x) => ({ id: x, icon: NOTE_ICONS[x], small: x })), 5, (entered) => {
              if (entered.join() === run().ans.notes.join()) {
                setFlag("piano"); give("heartKey"); closeLook(); sound("whisper");
                look("🎹👻", "The ghosts are dancing!", "Two ghosts float out of the floor and dance around you! 👻👻 The piano lid lifts by itself... and inside is a <b>💗 heart key</b>!");
                return true;
              }
              wrong("🎵 A cold wind blows... wrong song! Try again.");
              return false;
            }, playNote);
          });
        } },
        { id: "vase", icon: "🥀", label: "Vase of flowers", x: 74, y: 60, size: 48, click() {
          setFlag("roses");
          look("🏺", "A vase of old flowers", `Flowers from the last dance. Some are still alive... some are dead.<br><span class="clue" style="letter-spacing:1px">${run().ans.vase.join("")}</span>`);
        } },
        { id: "mirror", icon: "🪞", label: "Mirror", x: 48, y: 26, size: 52, click() {
          setFlag("mirror"); sound("whisper");
          look("🪞👻", "The mirror", `In the mirror you see two ghosts dancing behind you... You turn around. NOBODY is there!!! 😱<br>Then letters appear in the foggy mirror:<br><span class="clue">ECIWT</span>`);
        } },
        { id: "chandelier", icon: "💎", label: "Chandelier", x: 70, y: 14, size: 40, click() { sound("creak"); say("The dusty chandelier starts swinging... all by itself. Creeeak... creeeak... 😨"); } },
        { id: "door", icon: "🚪", label: "Heart door", x: 91, y: 48, size: 76, click(el) {
          if (held !== "heartKey" && !flag("heartIn")) { shakeObj(el); return say("The door has a heart-shaped keyhole, and under it a number lock."); }
          if (held === "heartKey") { setFlag("heartIn"); takeAway("heartKey"); }
          look("🚪💗", "The heart door", "The heart key fits! Now the number lock waits...", (box) => {
            codeLock(box, 2, (v) => {
              if (v === String(run().ans.dead * 2)) { closeLook(); sound("creak"); nextRoom(); }
              else if (v === String(run().ans.dead)) wrong("💔 Close... a ghost whispers: \"Ask the mirror...\"");
              else wrong("💔 A ghostly voice whispers: \"Nooo...\"");
            }, "??");
          });
        } },
      ],
      hint() {
        if (!flag("letter")) return "Read the old letter on the floor. 💌";
        const t = [];
        if (!flag("piano")) t.push(["🎹 The ghost song", !flag("music") ? "The letter says the song is in the music box. 🎶 It's stuck... try again!"
          : "Play the notes on the piano in the order of their little numbers: ① first, then ②, ③, ④, ⑤!"]);
        else if (!flag("heartIn")) t.push(["💗 The heart key", "Hold the 💗 heart key and click the heart door."]);
        t.push(["🥀 The dead roses", "Look at the vase. Count only the DEAD roses 🥀 (not the red roses or the tulips)."]);
        t.push(["🪞 The mirror's secret", !flag("mirror") ? "The letter says the mirror knows the secret... 🪞"
          : "ECIWT is backwards: TWICE! So the door number is the dead roses TWO times (dead roses + dead roses)."]);
        return t;
      },
    },
    // ===== Level 2, Room 4: creepy =====
    {
      name: "The Mad Scientist's Lab", mood: "creepy", style: "lab",
      intro: { art: "🧟🧪⚡", title: "The Mad Scientist's Lab", text: "The heart door opens into a dark, secret laboratory. Green potions bubble, wires spark, and a giant robot sits in the corner with its eyes closed... A computer screen is black. The lab door won't open." },
      things: [
        { id: "poster", icon: "📋", label: "Poster", x: 50, y: 22, size: 44, click() {
          if (!flag("poster") && !searchAgain("poster", 2, ["😈 The Trickster scribbled on it: \"Just a BORING poster! Nothing here!\""])) return;
          setFlag("poster");
          look("📋🧪", "The scientist's poster", `A poster of the scientist's secret code:<br><span class="clue" style="letter-spacing:1px">${run().ans.labKey.map((k) => `${k.icon} = ${k.n}`).join("   ")}</span>`);
        } },
        { id: "toolbox", icon: "🧰", label: "Toolbox (🔢 lock)", x: 16, y: 72, size: 50, click() {
          if (flag("toolbox")) return say("Just some old nails and bolts in the toolbox.");
          look("🧰", "The toolbox", `It has a lock with 3 numbers. Scratched on the lid:<br><span class="clue">${run().ans.toolOrder.map((k) => k.icon).join(" ")}</span>`, (box) => {
            codeLock(box, 3, (v) => {
              if (v === run().ans.toolOrder.map((k) => k.n).join("")) { setFlag("toolbox"); give("screwdriver"); closeLook(); say("Click! The toolbox opens. Inside: a 🪛 screwdriver!"); }
              else wrong("🔒 Nope. Maybe the poster can help you crack the code...");
            }, "000");
          });
        } },
        { id: "power", icon: "⚡", label: "Power box", x: 34, y: 34, size: 48, click(el) {
          if (flag("power")) return say("The power box is open. Bzzzt!");
          if (held !== "screwdriver") { shakeObj(el); return say("A power box with a metal cover. It's screwed shut tight."); }
          setFlag("power"); takeAway("screwdriver"); give("battery"); sound("bang");
          say("Twist, twist, twist... the cover comes off! Inside is a 🔋 battery. ZAP! Your hair stands up! ⚡");
        } },
        { id: "robot", icon: "🤖", label: "Robot", x: 64, y: 54, size: 78, click(el) {
          if (flag("robot")) return look("🤖", "The robot", `"MY... WORDS... COME... OUT... BACKWARDS... <span class="clue">${run().ans.password.split("").reverse().join("")}</span>"`);
          if (held !== "battery") { shakeObj(el); return say("A creepy old robot with its eyes closed. Is it watching you? 😨 It has an empty battery slot. 🔋?"); }
          setFlag("robot"); takeAway("battery"); give("fuse"); sound("boom");
          look("🤖⚡", "IT'S ALIVE!", `The robot's eyes flash red! It turns its head toward you and creaks: "MY... WORDS... COME... OUT... BACKWARDS... THE PASSWORD IS... <span class="clue">${run().ans.password.split("").reverse().join("")}</span>"<br>Then a <b>🔌 fuse</b> pops out of its chest!`);
        } },
        { id: "potions", icon: "🧪", label: "Potions", x: 84, y: 62, size: 46, click() { sound("whisper"); say(pick(["A green potion bubbles... and something inside BLINKS at you! 👁️😱", "Fizz! A potion makes a spooky green cloud! 💨", "This jar has something wiggly inside... EWWW! 🐛"])); } },
        { id: "computer", icon: "💻", label: "Computer", x: 30, y: 62, size: 52, click(el) {
          if (flag("labOpen")) return say("The screen says: DOOR OPEN. 😊");
          if (!flag("fuseIn")) {
            if (held !== "fuse") { shakeObj(el); return say("The computer screen is black. There's an empty fuse slot. No power!"); }
            setFlag("fuseIn"); takeAway("fuse"); sound("ding");
            say("You push the 🔌 fuse in. BZZZT! The computer turns on!");
          }
          look("💻", "The computer", "ENTER PASSWORD:", (box) => {
            codeLock(box, 8, (v) => {
              if (v === run().ans.password) { setFlag("labOpen"); closeLook(); sound("ding"); say("✅ ACCESS GRANTED! WHIRRR... CLICK! The lab door unlocks!"); }
              else if (v === run().ans.password.split("").reverse().join("")) wrong("❌ WRONG. Hmm... the robot said its words come out BACKWARDS...");
              else wrong("❌ WRONG PASSWORD.");
            }, "PASSWORD");
          });
        } },
        { id: "door", icon: "🚪", label: "Lab door", x: 92, y: 40, size: 74, click(el) {
          if (!flag("labOpen")) { shakeObj(el); return say("The lab door is locked by the computer."); }
          sound("creak"); nextRoom();
        } },
      ],
      hint() {
        if (!flag("toolbox")) return flag("poster") ? "Each picture on the toolbox lid is a number. Use the poster to swap each picture for its number!" : "There's a poster on the wall with the scientist's secret code. 📋 Don't listen to the Trickster, look again!";
        if (!flag("power")) return "Hold the 🪛 screwdriver and click something that's screwed shut.";
        if (!flag("robot")) return "The robot needs a 🔋 battery! Hold it and click the robot.";
        if (!flag("fuseIn")) return "The computer has no power. Hold the 🔌 fuse and click the computer.";
        if (!flag("labOpen")) return "The robot's words come out BACKWARDS. Turn its word around (last letter first) and type that!";
        return "The door is open. Go through it!";
      },
    },
    // ===== Level 2, Room 5: creepy finale =====
    {
      name: "The Clock Tower Attic", mood: "creepy", style: "attic",
      intro: { art: "🦇🕰️⚡", title: "The Clock Tower Attic", text: "You climb up dusty stairs into the attic of the clock tower. Thunder rumbles, bats hang from the ceiling, and a giant clock ticks... but one of its gears is missing. This is the last room. GET OUT!" },
      things: [
        { id: "doll", icon: "🪆", label: "Old doll", x: 22, y: 64, size: 46, click() {
          setFlag("doll"); sound("whisper");
          const a = run().ans;
          look("🪆😨", "The old doll", `The doll's head slowly turns... toward YOU! 😱 In its tiny hand is a note:<br><span class="clue">"The bats sleep ${a.add} hours after this time:"</span><br>${clockSVG(a.start, 120)}`);
        } },
        { id: "scratch", icon: "📝", label: "Scratched note", x: 36, y: 82, size: 32, click() {
          setFlag("scratch");
          look("📝😈", "A scratched note", `<span class="clue">"SET THE CLOCK TO ${run().ans.fakeHour}!!!"</span><br><small>The handwriting looks... tricky. 😈</small>`);
        } },
        { id: "bats", icon: "🦇", label: "Bats", x: 48, y: 16, size: 44, click() {
          setFlag("bats"); sound("whisper");
          const sy = run().ans.symbols;
          look("🦇🦇🦇", "SCREEEECH!", `The bats fly all around you!!! When they're gone, you see symbols painted on the wall:<br><span class="clue">① ${sy[0]}   ② ${sy[1]}</span>`);
        } },
        { id: "window", icon: "🪟", label: "Window", x: 82, y: 40, size: 52, click() {
          if (!flag("lightning") && !searchAgain("window", 2, ["Just rain on the window... nothing here. 🌧️"])) return;
          setFlag("lightning"); sound("boom");
          const sy = run().ans.symbols;
          look("🪟⚡", "CRACK!", `Lightning flashes! For one second, you see symbols glowing on the roof outside:<br><span class="clue">③ ${sy[2]}   ④ ${sy[3]}</span>`);
        } },
        { id: "chest", icon: "🗃️", label: "Chest (🔣 lock)", x: 66, y: 72, size: 54, click() {
          if (flag("chest")) return say("The chest is open and empty. A spider 🕷️ lives in it now.");
          look("🗃️🕸️", "A cobwebby chest", "The lock has 4 symbol buttons. Press them in the right order!", (box) => {
            buttonLock(box, SYMBOLS.map((x) => ({ id: x, icon: x })), 4, (entered) => {
              if (entered.join() === run().ans.symbols.join()) {
                setFlag("chest"); give("gear"); closeLook(); sound("creak");
                look("🗃️⚙️", "Creak!", "The chest opens! Cobwebs everywhere... and inside is a big <b>⚙️ gear</b>!");
                return true;
              }
              wrong("🔒 Nope! The lock won't open.");
              return false;
            });
          });
        } },
        { id: "spider", icon: "🕷️", label: "Spider", x: 86, y: 20, size: 34, click() { sound("bang"); say("A big hairy spider drops down in front of your face! AAAH! 🕷️😱"); } },
        { id: "clock", icon: "🕰️", label: "Giant clock", x: 46, y: 54, size: 90, click(el) {
          if (!flag("gearIn")) {
            if (held !== "gear") { shakeObj(el); return say("The giant clock is broken. A big gear is missing! ⚙️"); }
            setFlag("gearIn"); takeAway("gear"); sound("bang");
            say("You put the ⚙️ gear in. CLUNK! The clock starts ticking again! Now set the right time...");
          }
          let h = 12;
          look("🕰️", "The giant clock", "Turn the clock to the right hour!", (box) => {
            const show = document.createElement("div");
            show.className = "entered";
            const draw = () => { show.innerHTML = `${clockSVG(h, 90)} ${h} o'clock`; };
            const pad = document.createElement("div");
            pad.className = "puzzle";
            const minus = document.createElement("button"); minus.type = "button"; minus.textContent = "◀";
            const plus = document.createElement("button"); plus.type = "button"; plus.textContent = "▶";
            minus.addEventListener("click", () => { h = h === 1 ? 12 : h - 1; draw(); });
            plus.addEventListener("click", () => { h = h === 12 ? 1 : h + 1; draw(); });
            pad.appendChild(minus); pad.appendChild(plus);
            const set = document.createElement("button");
            set.type = "button"; set.className = "big-btn"; set.textContent = "Set the time ⏰";
            set.addEventListener("click", () => {
              if (h === run().ans.hour) { closeLook(); sound("boom"); nextRoom(); }
              else if (h === run().ans.fakeHour) wrong("😈 HA HA HA! The scratched note was a TRICK!");
              else wrong("Tick tock... nothing happens. Wrong time!");
            });
            draw();
            box.appendChild(show); box.appendChild(pad); box.appendChild(set);
          });
        } },
      ],
      hint() {
        const t = [];
        if (!flag("chest")) {
          t.push(["① ② symbols", "Something is hanging from the ceiling... scare them away! 🦇"]);
          t.push(["③ ④ symbols", "Look out the window... and keep looking! ⚡"]);
          t.push(["🗃️ The chest lock", "Press the 4 symbols on the chest in order: ①, ②, ③, ④."]);
        } else if (!flag("gearIn")) t.push(["⚙️ The gear", "Hold the ⚙️ gear and click the giant clock."]);
        t.push(["🕰️ The right time", !flag("doll") ? "The creepy doll is holding something... 🪆"
          : "Look at the clock on the doll's note (the short red hand), then count forward that many hours. After 12 comes 1! And don't trust the scratched note."]);
        return t;
      },
    },
    // ===== Level 3, Room 1: romantic =====
    {
      name: "The Moonlit Rose Garden", mood: "romantic", style: "romantic",
      intro: { art: "🌹🌙💕", title: "Level 3: The Moonlit Rose Garden", text: "From the roof you see a secret garden, glowing in the moonlight. Long ago, the Ghost Prince and Princess were torn apart... and they've been looking for each other ever since. Help them find each other again! The garden gate has a lock with <b>3 letters</b>." },
      things: [
        { id: "moon", icon: "🌙", label: "Moon", x: 80, y: 12, size: 46, click() {
          if (flag("moon")) return say("The moon shines softly over the garden. 🌙✨");
          if (!searchAgain("moon", 2, ["Dark clouds are hiding the moon... ☁️"])) return;
          setFlag("moon"); sound("ding");
          say("The clouds float away... silver moonlight shines on the whole garden! ✨🌙");
        } },
        { id: "red", icon: "🌹", label: "Red roses", x: 16, y: 62, size: 52, click() {
          if (!flag("red") && !searchAgain("red", 2, ["Just thorny red roses. Ouch! Nothing here."])) return;
          setFlag("red");
          look("🌹💌", "A tiny love note", `Tied to a red rose:<br><span class="clue">① ${run().ans.word[0]}</span>`);
        } },
        { id: "pink", icon: "🌸", label: "Pink flowers", x: 38, y: 70, size: 48, click() {
          setFlag("pink");
          look("🌸💌", "A tiny love note", `Hidden in the pink flowers:<br><span class="clue">② ${run().ans.word[1]}</span>`);
        } },
        { id: "white", icon: "💮", label: "White flowers", x: 60, y: 62, size: 48, click() {
          if (!flag("moon")) return say("It's too dark to see the white flowers... if only the moon would come out. 🌙");
          setFlag("white");
          look("💮🌙", "Glowing in the moonlight", `In the moonlight, letters glow on a white petal:<br><span class="clue">③ ${run().ans.word[2]}</span>`);
        } },
        { id: "yellow", icon: "🌼", label: "Yellow flowers", x: 82, y: 72, size: 44, click() {
          setFlag("yellowFake");
          look("🌼😈", "A note in the yellow flowers", `<i>"The secret word is <b>${run().ans.fakeWord}</b>! Trust me!"</i><br><small>— signed with a little 😈</small>`);
        } },
        { id: "fountain", icon: "⛲", label: "Fountain", x: 44, y: 38, size: 54, click() { sound("ding"); say("Two swans 🦢🦢 swim close together in the fountain... their necks make a heart shape. 💕"); } },
        { id: "bench", icon: "🪑", label: "Bench", x: 24, y: 40, size: 40, click() { say("A heart is carved into the old bench: 💕 \"P + P forever\"."); } },
        { id: "gate", icon: "🚪", label: "Garden gate (🔤 lock)", x: 93, y: 44, size: 74, click() {
          look("🚪🔤", "The garden gate", "The gate has a lock with 3 letters: ① ② ③", (box) => {
            codeLock(box, 3, (v) => {
              if (v === run().ans.word) { closeLook(); sound("creak"); nextRoom(); }
              else if (v === run().ans.fakeWord) wrong("😈 Hee hee! The yellow flowers lied!");
              else wrong("🔒 The gate won't open. Find all three letters!");
            }, "ABC");
          });
        } },
      ],
      hint() {
        return [
          ["① the first letter", "Search the red roses... more than once! 🌹"],
          ["② the second letter", "Look in the pink flowers. 🌸"],
          ["③ the third letter", !flag("moon") ? "It's too dark to see the white flowers. Can you help the moon come out? Try more than once! 🌙"
            : "Now the moon is out, look at the white flowers! 💮"],
          ["🔤 The gate", "Type the letters in order: ① ② ③. And don't trust the yellow flowers 😈!"],
        ];
      },
    },
    // ===== Level 3, Room 2: romantic =====
    {
      name: "The Love Letter Tower", mood: "romantic", style: "romantic",
      intro: { art: "🏰💌", title: "The Love Letter Tower", text: "The gate opens to a tall tower covered in roses. Inside, there are love letters everywhere... This is where the Princess waited for the Prince. Her diary is locked." },
      things: [
        { id: "calendar", icon: "📅", label: "Calendar", x: 30, y: 26, size: 48, click() {
          if (!flag("calendar") && !searchAgain("calendar", 2, ["An old calendar. The pages are all stuck together..."])) return;
          setFlag("calendar");
          look("📅❤️", "The old calendar", `One day is circled in red, with a little heart:<br><span class="clue">❤️ ${MONTHS[run().ans.month - 1]} ${run().ans.day} ❤️</span><br><i>"The day we met."</i>`);
        } },
        { id: "letter", icon: "💌", label: "Love letter", x: 62, y: 72, size: 40, click() {
          setFlag("letter");
          look("💌", "A love letter", `<i>"My diary is locked with the day we first met. But the lock only has number buttons... <b>4 numbers</b>: first the month, then the day."</i>`);
        } },
        { id: "diary", icon: "📔", label: "Diary (🔢 lock)", x: 46, y: 62, size: 46, click() {
          if (flag("diary")) return say("The diary is open. It's full of hearts and poems. 💕");
          look("📔🔒", "The locked diary", "A tiny lock with 4 numbers.", (box) => {
            codeLock(box, 4, (v) => {
              const a = run().ans;
              if (v === pad2(a.month) + pad2(a.day)) {
                setFlag("diary"); give("ring"); closeLook(); sound("ding");
                look("📔💍", "The diary opens!", "Inside the diary is a <b>💍 ring</b> and a note: <i>\"My Prince gave me this ring. Please bring it to the Starlight Chapel...\"</i><br>Then you hear a click... a secret door opens in the wall! ✨");
              } else if (v === pad2(a.day) + pad2(a.month)) wrong("🔒 So close! The letter said: month FIRST, then the day.");
              else wrong("🔒 Click... the lock won't open.");
            }, "0000");
          });
        } },
        { id: "telescope", icon: "🔭", label: "Telescope", x: 80, y: 24, size: 44, click() { say("You look at the night sky... the stars make the shape of a heart! ✨💕"); } },
        { id: "doves", icon: "🕊️", label: "Doves", x: 16, y: 54, size: 42, click() { sound("ding"); say("Two white doves coo softly to each other. 🕊️💕 How sweet!"); } },
        { id: "door", icon: "🚪", label: "Wall", x: 92, y: 46, size: 74, click(el) {
          if (!flag("diary")) { shakeObj(el); return say("Just a wall covered in roses... there's no door here. Or is there?"); }
          sound("creak"); nextRoom();
        } },
      ],
      hint() {
        if (!flag("letter")) return "Read the love letter on the floor. 💌";
        if (!flag("calendar")) return "Look at the calendar on the wall... the pages are stuck, so try more than once! 📅";
        return "Turn the month into a number (January is 01, February is 02, and so on), then add the day with 2 numbers. Like March 5 → 0305.";
      },
    },
    // ===== Level 3, Room 3: romantic =====
    {
      name: "The Starlight Chapel", mood: "romantic", style: "romantic",
      intro: { art: "⛪✨👻💕", title: "The Starlight Chapel", text: "The secret door leads to a little chapel full of stars. In the window you can see the Ghost Prince, waiting... and waiting. The candles are dark. Light them, and bring the ring to the altar!" },
      things: [
        { id: "window", icon: "🪟", label: "Glass window", x: 50, y: 20, size: 56, click() {
          setFlag("glass");
          look("🪟🌈", "The colorful window", `Four colors shine through the glass:<br><span class="clue">${run().ans.candleShow.map((c) => RAINBOW_ICONS[c]).join(" ")}</span>`);
        } },
        { id: "organ", icon: "🎹", label: "Organ", x: 16, y: 52, size: 64, click() {
          if (!flag("organ") && !searchAgain("organ", 2, ["You press a key... a dusty old sound. Nothing here."])) return;
          setFlag("organ");
          look("🎹📜", "A note on the organ", `<i>"Light my candles like a rainbow. 🌈"</i>`);
        } },
        { id: "candles", icon: "🕯️", label: "Candles", x: 32, y: 70, size: 50, click() {
          if (flag("lit")) return say("The candles glow warm and bright. 🕯️✨");
          look("🕯️", "The candles", "Light 4 candles in the right order!", (box) => {
            buttonLock(box, RAINBOW.map((c) => ({ id: c, icon: RAINBOW_ICONS[c] })), 4, (entered) => {
              if (entered.join() === run().ans.candles.join()) {
                setFlag("lit"); closeLook(); sound("ding");
                say("One... two... three... four! The candles glow in rainbow colors. The chapel fills with light! ✨");
                return true;
              }
              if (entered.join() === run().ans.candleShow.join()) wrong("🕯️ The candles flicker out... Hmm, is that RAINBOW order?");
              else wrong("🕯️ The candles flicker out. Try again!");
              return false;
            });
          });
        } },
        { id: "flowers", icon: "💐", label: "Flowers", x: 84, y: 70, size: 44, click() { say("A beautiful bouquet. It smells like roses and summer. 💐"); } },
        { id: "ghost", icon: "🤴", label: "Ghost Prince", x: 84, y: 40, size: 50, click() { sound("whisper"); say("The Ghost Prince looks so sad... \"Where is my Princess?\" he sighs. 💔"); } },
        { id: "altar", icon: "💒", label: "Altar", x: 60, y: 58, size: 64, click(el) {
          if (!flag("lit")) { shakeObj(el); return say("The altar is dark. Maybe the candles need to be lit first..."); }
          if (held !== "ring") { shakeObj(el); return say("The altar glows... it's waiting for something special. 💍?"); }
          takeAway("ring"); sound("ding");
          nextRoom();
        } },
      ],
      hint() {
        if (flag("lit")) return "Hold the 💍 ring and put it on the altar!";
        return [
          ["🪟 Which colors", "Look at the colorful glass window. 🌈"],
          ["🎹 Which order", !flag("organ") ? "There's a note hidden on the organ. Press it more than once! 🎹"
            : "RAINBOW order is: red, orange, yellow, green, blue, purple. Light only the window's 4 colors, in that order!"],
        ];
      },
    },
    // ===== Level 4, Room 1: magic =====
    {
      name: "The Hall of Mirrors", mood: "magic", style: "magic",
      intro: { art: "✨🪞🔮", title: "Level 4: The Mansion's Secret", text: "The ghosts are together again! To say thank you, they show you the mansion's biggest secret: a magic hall full of mirrors. Somewhere behind it is the mansion's hidden treasure... One of the mirrors is a magic door." },
      things: [
        { id: "scroll", icon: "📜", label: "Scroll", x: 18, y: 72, size: 44, click() {
          if (!flag("scroll") && !searchAgain("scroll", 2, ["😈 A voice giggles: \"That scroll is EMPTY! Nothing to read!\""])) return;
          setFlag("scroll");
          look("📜✨", "The magic scroll", `<i>"Start at the mirror with the star. Then walk:"</i><br><span class="clue">⭐ ${run().ans.moves.join("  ")}</span><br><i>"The mirror where you stop is the magic one."</i>`);
        } },
        { id: "mirrors", icon: "🪞", label: "Mirror wall", x: 52, y: 46, size: 86, click() {
          if (has("orb") || flag("orb")) return say("The mirrors shimmer quietly. ✨");
          look("🪞🪞🪞", "The mirror wall", "Nine mirrors... which one is magic?", (box) => {
            const a = run().ans;
            const grid = document.createElement("div");
            grid.className = "puzzle";
            grid.style.display = "grid";
            grid.style.gridTemplateColumns = "repeat(3, 64px)";
            grid.style.justifyContent = "center";
            for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
              const b = document.createElement("button");
              b.type = "button";
              b.textContent = r === a.start[0] && c === a.start[1] ? "⭐" : "🪞";
              b.addEventListener("click", () => {
                if (r === a.target[0] && c === a.target[1]) {
                  setFlag("orb"); give("orb"); closeLook(); sound("boom");
                  look("🪞🔮", "WHOOSH!", "The mirror swirls like water... and a <b>🔮 magic orb</b> floats out into your hands!");
                } else wrong(pick(["BONK! You walk right into a mirror. 😵", "You see your own silly face. 😜 Not this one!", "The mirror shows... a cat? 🐈 Nope!"]));
              });
              grid.appendChild(b);
            }
            box.appendChild(grid);
          });
        } },
        { id: "cracked", icon: "💔", label: "Cracked mirror", x: 82, y: 66, size: 38, click() { say("😈 Words are scratched on the cracked mirror: \"Just walk left forever!\" ...Hmm, sounds like the Trickster."); } },
        { id: "chandelier", icon: "✨", label: "Sparkles", x: 30, y: 18, size: 40, click() { sound("ding"); say("Tiny sparkles float in the air like fireflies. ✨"); } },
        { id: "door", icon: "🚪", label: "Door (🔮)", x: 92, y: 44, size: 72, click(el) {
          if (held !== "orb") { shakeObj(el); return say("A round hole in the door glows softly... something round and magic would fit."); }
          takeAway("orb"); sound("creak"); nextRoom();
        } },
      ],
      hint() {
        if (!flag("scroll")) return "Read the scroll on the floor. The Trickster says it's empty... look again! 📜";
        if (!flag("orb")) return "On the mirror wall, start at the ⭐ mirror and move one mirror for each arrow. → is right, ← is left, ↑ is up, ↓ is down.";
        return "Hold the 🔮 magic orb and click the door!";
      },
    },
    // ===== Level 4, Room 2: magic =====
    {
      name: "The Wizard's Study", mood: "magic", style: "magic",
      intro: { art: "🧙📖⚖️", title: "The Wizard's Study", text: "Behind the mirror is a wizard's study, full of floating books and bubbling cauldrons. A magic scale sits on the desk. The door has a crystal-shaped hole." },
      things: [
        { id: "book", icon: "📖", label: "Spell book", x: 24, y: 42, size: 48, click() {
          if (!flag("book") && !searchAgain("book", 2, ["The spell book flaps its pages and snaps shut! Try again..."])) return;
          setFlag("book");
          const a = run().ans;
          look("📖✨", "The spell book", `How heavy each fruit is (in magic stones):<br><span class="clue" style="letter-spacing:1px">${FRUITS.map((f, i) => `${f}=${a.weights[i]}`).join("  ")}</span>`);
        } },
        { id: "scale", icon: "⚖️", label: "Magic scale", x: 52, y: 60, size: 64, click() {
          if (flag("scale")) return say("The scale is balanced. ⚖️✨");
          const a = run().ans;
          look("⚖️", "The magic scale", `A sign says: <span class="clue">⚖️ = ${a.weight}</span><br>Put exactly <b>2 fruits</b> on the scale!`, (box) => {
            let chosen = [];
            const pad = document.createElement("div");
            pad.className = "puzzle";
            const show = document.createElement("div");
            show.className = "entered";
            const draw = () => { show.textContent = chosen.map((i) => FRUITS[i]).join(" + ") || "…"; };
            FRUITS.forEach((f, i) => {
              const b = document.createElement("button");
              b.type = "button";
              b.textContent = f;
              b.addEventListener("click", () => {
                chosen = chosen.includes(i) ? chosen.filter((x) => x !== i) : [...chosen, i].slice(-2);
                draw();
              });
              pad.appendChild(b);
            });
            const weigh = document.createElement("button");
            weigh.type = "button"; weigh.className = "big-btn"; weigh.textContent = "Weigh it ⚖️";
            weigh.addEventListener("click", () => {
              if (chosen.length !== 2) return wrong("Put exactly 2 fruits on the scale!");
              if (chosen.slice().sort().join() === a.pair.join()) {
                setFlag("scale"); give("crystal"); closeLook(); sound("ding");
                look("⚖️💎", "Perfectly balanced!", "The scale glows and goes DING! A <b>💎 crystal</b> appears on the plate!");
              } else { wrong("The scale wobbles... not the right weight! ⚖️"); chosen = []; draw(); }
            });
            draw();
            box.appendChild(show); box.appendChild(pad); box.appendChild(weigh);
          });
        } },
        { id: "ball", icon: "🔮", label: "Crystal ball", x: 76, y: 62, size: 44, click() { say(`😈 The crystal ball shows a face... "Put 3 fruits on the scale! Hee hee!" ...It's the Trickster!`); } },
        { id: "hat", icon: "🎩", label: "Wizard hat", x: 34, y: 72, size: 40, click() { sound("ding"); say("You peek inside the wizard hat... a rabbit pops out! 🐇 Then it hops back in."); } },
        { id: "cauldron", icon: "🫕", label: "Cauldron", x: 66, y: 30, size: 40, click() { say("Bubble bubble... the cauldron smells like cotton candy. ✨"); } },
        { id: "door", icon: "🚪", label: "Door (💎)", x: 92, y: 44, size: 72, click(el) {
          if (held !== "crystal") { shakeObj(el); return say("A crystal-shaped hole glows in the door."); }
          takeAway("crystal"); sound("creak"); nextRoom();
        } },
      ],
      hint() {
        if (!flag("book")) return "The spell book knows how heavy the fruits are. It snaps shut... try again! 📖";
        if (!flag("scale")) return "Find the 2 fruits whose numbers add up to the number on the scale's sign. Try adding different pairs!";
        return "Hold the 💎 crystal and click the door!";
      },
    },
    // ===== Level 4, Room 3: magic finale =====
    {
      name: "The Treasure Vault", mood: "magic", style: "magic",
      intro: { art: "🔐💎👑", title: "The Treasure Vault", text: "You found it! The mansion's secret treasure vault! The giant vault door asks 3 riddles. Answer them all to open it!" },
      things: [
        { id: "vault", icon: "🔐", label: "Vault door", x: 50, y: 48, size: 96, click() {
          const a = run().ans;
          let step = 0;
          look("🔐", "The vault door", "Answer all 3 riddles!", (box) => {
            const q = document.createElement("div");
            q.className = "clue";
            q.style.letterSpacing = "0";
            q.style.fontSize = "1.1rem";
            const pad = document.createElement("div");
            pad.className = "puzzle";
            const draw = () => {
              const rd = RIDDLES[a.riddles[step]];
              q.textContent = `Riddle ${step + 1}: "${rd.q}"`;
              pad.innerHTML = "";
              const options = shuffle([rd.a, ...shuffle(RIDDLES.filter((x) => x.a !== rd.a).map((x) => x.a)).slice(0, 5)]);
              for (const o of options) {
                const b = document.createElement("button");
                b.type = "button";
                b.textContent = o;
                b.addEventListener("click", () => {
                  if (o === rd.a) {
                    step++;
                    sound("ding");
                    if (step >= 3) { closeLook(); sound("boom"); nextRoom(); return; }
                    lookNote(`✅ Correct! ${3 - step} more riddle${3 - step === 1 ? "" : "s"}...`);
                    draw();
                  } else { step = 0; wrong("❌ BZZZT! Wrong answer. The vault starts over from riddle 1!"); draw(); }
                });
                pad.appendChild(b);
              }
            };
            draw();
            box.appendChild(q); box.appendChild(pad);
          });
        } },
        { id: "note", icon: "📝", label: "Note", x: 20, y: 74, size: 36, click() { say("😈 A note: \"The answer to every riddle is the egg! 🥚\" ...Signed by the Trickster. Hmm!"); } },
        { id: "statue", icon: "🗿", label: "Statue", x: 16, y: 44, size: 54, click() { say("A stone statue of a wise old owl... it seems to wink at you. 🦉"); } },
        { id: "coins", icon: "💰", label: "Coins", x: 84, y: 70, size: 44, click() { sound("ding"); say("Gold coins are spilling out from under the vault door! The treasure must be inside! ✨"); } },
      ],
      hint() {
        return "Think about each riddle. What has hands but can't clap? Look at the pictures and pick the one that fits! (The Trickster's note is wrong.)";
      },
    },
  ];
  const LEVELS = { 1: [0, 1], 2: [2, 3, 4], 3: [5, 6, 7], 4: [8, 9, 10] };
  // Levels 5 and up: a magic compass adventure, then Endless levels that never stop (more-levels.js)
  const MORE = window.EscapeMoreLevels({
    ITEMS, run, has, flag, setFlag, held: () => held, say, give, takeAway, look, lookNote, closeLook, wrong, codeLock, buttonLock,
    searchAgain, shakeObj, sound, nextRoom: () => nextRoom(), render: () => render(), pick, shuffle, rint, clockSVG,
  });
  const roomsIn = (level) => (level >= 5 ? MORE.roomCount(level) : LEVELS[level].length);
  const levelInfo = (level) => LEVEL_INFO[level] || MORE.info(level);
  const LEVEL_INFO = {
    1: { icon: "🧭📚", name: "Level 1 ⚡ exciting", rooms: "2 rooms: the Explorer's Bedroom and the Secret Library" },
    2: { icon: "👻🧟🦇", name: "Level 2 👻 creepy", rooms: "3 rooms: the Haunted Ballroom, the Mad Scientist's Lab and the Clock Tower Attic" },
    3: { icon: "🌹💌⛪", name: "Level 3 💕 romantic", rooms: "3 rooms: the Moonlit Rose Garden, the Love Letter Tower and the Starlight Chapel" },
    4: { icon: "🪞🧙💎", name: "Level 4 ✨ magic", rooms: "3 rooms: the Hall of Mirrors, the Wizard's Study and the Treasure Vault" },
  };
  const roomNow = () => (run().level >= 5 ? MORE.room(run()) : ROOMS[LEVELS[run().level][run().room]]);

  // ---------- Drawing the room ----------
  function render() {
    const r = roomNow();
    $("levelLabel").textContent = `Level ${run().level} · Room ${run().room + 1} of ${roomsIn(run().level)}`;
    $("roomTitle").innerHTML = `${r.name} <small>${{ creepy: "👻 creepy", exciting: "⚡ exciting", romantic: "💕 romantic", magic: "✨ magic", ...MORE.moodLabels }[r.mood]}</small>`;
    const sc = $("scene");
    sc.className = "scene " + r.style;
    sc.innerHTML = '<div class="floor"></div>';
    for (const t of r.things) {
      if (t.hide && t.hide()) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "obj";
      b.style.left = `${t.x}%`;
      b.style.top = `${t.y}%`;
      b.style.fontSize = `clamp(${Math.round(t.size * 0.55)}px, ${(t.size / 9).toFixed(1)}vw, ${t.size}px)`;
      b.innerHTML = `${t.icon}<small>${t.label}</small>`;
      b.addEventListener("click", () => {
        if (paused()) return;
        t.click(b);
        renderInv();
      });
      sc.appendChild(b);
    }
    sc.insertAdjacentHTML("beforeend", '<div class="vignette"></div>');
    renderInv();
    renderTime();
  }
  function renderTime() {
    const m = Math.floor((run() ? run().secs : 0) / 60);
    $("timeLabel").textContent = `⏱️ ${m} min`;
  }
  const paused = () => ["startScreen", "lookScreen", "storyScreen"].some((id) => !$(id).hidden);

  // ---------- Surprise events: scary in Level 2, exciting in Level 1 ----------
  let scareIn = 25;
  function scare() {
    const sc = $("scene");
    const mood = roomNow().mood;
    const creepy = mood === "creepy";
    // Pirate, ice, jungle, ocean, space and dragon rooms have their own surprises
    const extra = MORE.scare(mood);
    if (extra) {
      const [icon, text, big] = extra;
      const d = document.createElement("div");
      d.className = "fly-ghost";
      d.textContent = icon;
      sc.appendChild(d);
      setTimeout(() => d.remove(), 4700);
      if (big) { sc.classList.remove("shake-screen"); void sc.offsetWidth; sc.classList.add("shake-screen"); sound("boom"); } else sound("ding");
      say(text);
      return;
    }
    // Romantic and magic rooms have sweet surprises instead
    if (mood === "romantic" || mood === "magic") {
      const sweet = mood === "romantic"
        ? [["🌸", "Pink petals float softly through the air... 🌸"], ["🦋", "A butterfly flutters by and lands on your nose! 🦋"], ["💕", "You hear soft music, like someone dancing far away... 🎵"]]
        : [["✨", "Sparkles swirl around you like tiny stars! ✨"], ["📖", "A book flies across the room all by itself! 📖"], ["🦉", "A wise old owl hoots: \"Whooo is the smartest?\" 🦉"]];
      const [icon, text] = pick(sweet);
      const d = document.createElement("div");
      d.className = "fly-ghost";
      d.textContent = icon;
      sc.appendChild(d);
      setTimeout(() => d.remove(), 4700);
      sound("ding");
      say(text);
      return;
    }
    const add = (html, cls, ms) => {
      const d = document.createElement("div");
      d.className = cls;
      d.innerHTML = html;
      sc.appendChild(d);
      setTimeout(() => d.remove(), ms);
    };
    const shake = () => { sc.classList.remove("shake-screen"); void sc.offsetWidth; sc.classList.add("shake-screen"); };
    if (creepy) {
      const kind = pick(["flicker", "ghost", "whisper", "bang", "eyes"]);
      if (kind === "flicker") { sc.classList.add("flicker"); setTimeout(() => sc.classList.remove("flicker"), 1600); sound("creak"); say("The lights flicker... on... off... on... 😨"); }
      if (kind === "ghost") { add("👻", "fly-ghost", 4700); sound("whisper"); say("Did you see that?! Something white just floated across the room! 👻"); }
      if (kind === "whisper") { add("GET OUT...", "scare-text", 3100); sound("whisper"); say("A cold voice whispers... \"get ouuut...\" 😱"); }
      if (kind === "bang") { shake(); sound("bang"); say("BANG! A door slammed somewhere in the mansion! 💥"); }
      if (kind === "eyes") { add("👀", "dark-eyes", 2600); sound("whisper"); say("Two eyes are watching you from the dark corner... then they're gone. 👀"); }
    } else {
      const kind = pick(["rumble", "bat", "thud"]);
      if (kind === "rumble") { shake(); sound("boom"); say("RUMBLE! The whole floor shakes! Is the mansion moving?! 😮"); }
      if (kind === "bat") { add("🦇", "fly-ghost", 4700); sound("whisper"); say("WHOOSH! A bat swoops through the room! 🦇"); }
      if (kind === "thud") { shake(); sound("bang"); say("THUD! Something heavy fell in the next room! What was that?!"); }
    }
  }

  // Story cards
  let storyNext = null, storyNext2 = null;
  function story(art, title, text, btn, next, btn2, next2) {
    $("storyArt").textContent = art;
    $("storyTitle").textContent = title;
    $("storyText").innerHTML = text;
    $("storyBtn").textContent = btn || "Continue";
    storyNext = next || null;
    $("storyBtn2").hidden = !btn2;
    $("storyBtn2").textContent = btn2 || "";
    storyNext2 = next2 || null;
    $("storyScreen").hidden = false;
  }
  $("storyBtn").addEventListener("click", () => { $("storyScreen").hidden = true; const n = storyNext; storyNext = null; if (n) n(); });
  $("storyBtn2").addEventListener("click", () => { $("storyScreen").hidden = true; const n = storyNext2; storyNext2 = null; if (n) n(); });

  // ---------- Playing ----------
  function startLevel(level) {
    s.run = { level, room: 0, ans: newAnswers(level), inv: [], flags: {}, secs: 0 };
    held = null;
    lastHint = ""; showHint("");
    scareIn = 20 + Math.random() * 15;
    save();
    $("startScreen").hidden = true;
    render();
    const r = roomNow();
    say("Click things to look at them. Find the clues... and THINK! 🧠");
    sound("boom");
    story(r.intro.art, r.intro.title, r.intro.text, "Let's escape! 🔐");
  }
  function nextRoom() {
    held = null;
    lastHint = ""; showHint("");
    run().room++;
    run().inv = run().inv.filter((id) => id === "ring"); // the ring comes with you to the chapel
    if (run().room >= roomsIn(run().level)) { finishLevel(); return; }
    save();
    render();
    const r = roomNow();
    say("A new room! Look around for clues. 🔍");
    story(r.intro.art, r.intro.title, r.intro.text, "Let's go! 🔐");
  }
  const timeText = (secs) => {
    const m = Math.floor(secs / 60), sec = secs % 60;
    return m ? `${m} minute${m === 1 ? "" : "s"} and ${sec} second${sec === 1 ? "" : "s"}` : `${sec} seconds`;
  };
  function finishLevel() {
    const r = run();
    const level = r.level, secs = r.secs;
    if (!s.best[level] || secs < s.best[level]) s.best[level] = secs;
    s.coins += LEVEL_COINS; // 10 coins for finishing a level!
    s.run = null;
    renderMoney();
    const coinsText = `<br><br>💰 You earned <b>${LEVEL_COINS} coins</b>! You have ${s.coins} now. (A hint costs ${HINT_COST}.)`;
    save();
    // What happens at the end of each level
    const ENDINGS = {
      1: { art: "🎉🔓", title: "You escaped Level 1!", text: "The library door swings open... but it leads deeper into the mansion... where things get CREEPY... 👻🧟🦇" },
      2: { art: "🌙🏰", title: "You escaped Level 2!", text: "The clock goes BONG... BONG... BONG... and the clock face swings open: a ladder to the roof! From up there you see a secret garden glowing in the moonlight... 🌹💕" },
      3: { art: "👸💕🤴", title: "You escaped Level 3!", text: "You put the ring on the altar... and the Ghost Princess appears! She and the Prince float toward each other and dance together under the stars. 💕 Together again after 100 years! \"Thank you,\" they whisper. \"Let us show you the mansion's secret...\" ✨" },
      4: { art: "👑💎🧭", title: "YOU FOUND THE TREASURE!", text: "The vault door swings open... gold, jewels and a shining crown! 👑💎 The happy ghosts float by and say: \"It's yours! You were the bravest, smartest explorers ever!\"<br><br>But wait... inside the crown there's a tiny <b>magic compass</b> 🧭. It starts to spin... faster and faster... A NEW ADVENTURE is waiting!" },
    };
    const end = ENDINGS[level] || MORE.ending(level);
    const timeLine = `<br><br>Your time: <b>${timeText(secs)}</b>.`;
    if (secs < unlockSecs(level)) {
      s.unlocked = Math.max(s.unlocked, level + 1); save();
      story(end.art, end.title, `${end.text}${timeLine} That's under ${unlockText(level)}, so <b>Level ${level + 1} is unlocked!</b>${coinsText}`,
        `Play Level ${level + 1} ▶`, () => startLevel(level + 1), "Back to levels", showMenu);
    } else {
      story("😅⏱️", "You escaped... but slowly!", `You escaped in <b>${timeText(secs)}</b>. To unlock Level ${level + 1} you need to escape in <b>under ${unlockText(level)}</b>.<br><br>Try again! The puzzles are the same, but <b>the answers will be different</b> this time.${coinsText}`,
        "Try again 🔁", () => startLevel(level), "Back to levels", showMenu);
    }
  }

  // Hints: you start with 3 free ones. After that, a hint costs 20 coins.
  // (If you ask again before doing anything new, you see the same hint for free.)
  let lastHint = "";
  // Hints go in their own box, so surprises (like a BOOM) don't make them disappear
  // (and after 10 minutes the hint goes away by itself)
  let hintTimer = null;
  function showHint(t) {
    const box = $("hintBox");
    box.textContent = t;
    box.hidden = !t;
    clearTimeout(hintTimer);
    if (t) hintTimer = setTimeout(() => showHint(""), 10 * 60 * 1000);
  }
  function renderMoney() {
    $("coinLabel").textContent = `💰 ${s.coins}`;
    $("hintBtn").textContent = s.hints > 0 ? `💡 Hint (${s.hints} free)` : `💡 Hint (💰${HINT_COST})`;
  }
  // A room's hint() gives one hint, or a list of [what you're working on, hint].
  // With a list, you pick what you need help with, and you only get THAT hint.
  $("hintBtn").addEventListener("click", () => {
    if (!run() || paused()) return;
    const h = roomNow().hint();
    if (typeof h === "string") return giveHint(h);
    if (h.length === 1) return giveHint(h[0][1]);
    look("💡🤔", "What do you need help with?", "Pick the one you're working on. You only get the hint for that one!", (box) => {
      const list = document.createElement("div");
      list.style.display = "grid";
      list.style.gap = "8px";
      for (const [label, text] of h) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "big-btn"; b.textContent = label;
        b.addEventListener("click", () => { closeLook(); giveHint(text); });
        list.appendChild(b);
      }
      box.appendChild(list);
    });
  });
  function giveHint(h) {
    if (h === lastHint) { showHint("💡 " + h); return; }
    if (s.hints > 0) {
      s.hints--;
      lastHint = h;
      save(); renderMoney();
      showHint(`💡 ${h} (${s.hints} free hint${s.hints === 1 ? "" : "s"} left)`);
      return;
    }
    if (s.coins < HINT_COST) {
      say(`💡 You're out of free hints. A hint costs 💰${HINT_COST}, and you have 💰${s.coins}. Finish a level to earn 💰${LEVEL_COINS}! Think hard, you can do it! 🧠💪`);
      return;
    }
    look("💡💰", "Buy a hint?", `A hint costs <b>💰${HINT_COST}</b>. You have <b>💰${s.coins}</b>.`, (box) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "big-btn"; b.textContent = `Yes, buy a hint (💰${HINT_COST})`;
      b.addEventListener("click", () => {
        s.coins -= HINT_COST;
        lastHint = h;
        save(); renderMoney(); closeLook();
        showHint("💡 " + h);
      });
      box.appendChild(b);
    });
  }

  // ---------- Notes: a piece of paper to write your clues on ----------
  $("notesBtn").addEventListener("click", () => {
    if (!run() || paused()) return;
    look("📝", "My notes", "Write down your clues so you don't forget! (Your notes stay here for this round.)", (box) => {
      const ta = document.createElement("textarea");
      ta.className = "notes";
      ta.placeholder = "Like: painting says ① = stars on the map...";
      ta.value = run().notes || "";
      ta.addEventListener("input", () => { run().notes = ta.value; save(); });
      box.appendChild(ta);
      setTimeout(() => ta.focus(), 50);
    });
  });

  // ---------- Level menu ----------
  function showMenu() {
    const box = $("levels");
    box.innerHTML = "";
    const add = (icon, title, text, btn, enabled, act) => {
      const d = document.createElement("div");
      d.className = "level";
      d.innerHTML = `<span class="ico">${icon}</span><span class="txt"><b>${title}</b>${text}</span>`;
      const b = document.createElement("button");
      b.type = "button"; b.textContent = btn; b.disabled = !enabled;
      b.addEventListener("click", act);
      d.appendChild(b);
      box.appendChild(d);
    };
    if (s.run) add("▶️", "Continue", `Level ${s.run.level}, room ${s.run.room + 1}`, "Continue", true, () => { $("startScreen").hidden = true; held = null; render(); say("Welcome back! Find the clues. 🔍"); });
    // All the levels you've opened, plus the next locked one (the levels never end!)
    for (let lv = 1; lv <= Math.max(10, s.unlocked + 1); lv++) {
      const info = levelInfo(lv);
      const open = s.unlocked >= lv;
      const text = open ? `${info.rooms}${s.best[lv] ? `<br>Best: ${timeText(s.best[lv])}` : ""}` : `🔒 Escape Level ${lv - 1} in under ${unlockText(lv - 1)} to unlock it!`;
      add(info.icon, info.name, text, s.run && s.run.level === lv ? "Start over" : "Play", open, () => startLevel(lv));
    }
    $("startScreen").hidden = false;
  }
  $("menuBtn").addEventListener("click", () => { if ($("lookScreen").hidden && $("storyScreen").hidden) showMenu(); });

  // Every second: count the time in this round, and sometimes something surprising happens!
  setInterval(() => {
    if (!s || !s.run || document.hidden || !$("startScreen").hidden) return;
    s.run.secs++;
    if (s.run.secs % 10 === 0) save();
    renderTime();
    if (!paused()) {
      scareIn--;
      if (scareIn <= 0) { scareIn = 40 + Math.random() * 30; scare(); }
    }
  }, 1000);

  s = load() || fresh();
  if (typeof s.coins !== "number") s.coins = 0;
  if (typeof s.hints !== "number") s.hints = FREE_HINTS;
  if (typeof s.sound !== "boolean") s.sound = true;
  renderMoney();
  renderSound();
  showMenu();
  renderInv();
})();
