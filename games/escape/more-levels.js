// Escape! Levels 5 and up.
// After the treasure, a magic compass takes you and Lily on new adventures:
// Level 5 pirate ship, 6 ice castle, 7 jungle temple, 8 underwater palace, 9 space station, 10 dragon's castle.
// After that the levels NEVER end: every Endless level builds new rooms from lots of different
// puzzle types, and they keep getting harder and harder.
//
// How it works: every room has 2 or 3 puzzles. Each puzzle gives you an item when you solve it,
// and the door needs ALL the items from that room. (game.js asks this file for the rooms.)
window.EscapeMoreLevels = function (A) {
  "use strict";
  const { pick, shuffle, rint, say, give, takeAway, look, lookNote, closeLook, wrong, codeLock, searchAgain, shakeObj, sound, flag, setFlag } = A;
  const run = () => A.run();
  const held = () => A.held();
  const el = (tag, cls, html) => { const d = document.createElement(tag); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; };
  const clue = (t, small) => `<span class="clue"${small ? ' style="letter-spacing:1px;font-size:1.1rem;line-height:1.6"' : ""}>${t}</span>`;
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  // How many times you must search before you find a clue (harder levels hide clues better)
  const needFor = (d) => Math.min(4, 2 + Math.floor(d / 3));

  // ---------- The places you go ----------
  const THEMES = {
    pirate: {
      name: "Pirate Ship", icon: "🏴‍☠️", mood: "pirate", style: "ship", label: "🏴‍☠️ pirate",
      rooms: ["The Captain's Cabin", "The Cargo Hold", "The Ship's Deck", "The Cannon Deck", "The Galley Kitchen", "The Map Room"],
      decor: [["⚓", "Anchor", "A heavy anchor. It's way too big to carry!"], ["🦜", "Parrot", "SQUAWK! Pretty bird! Pretty bird!"], ["🕯️", "Lantern", "The lantern swings back and forth as the ship rocks."], ["💣", "Cannonball", "A big round cannonball. Don't drop it on your toes!"], ["🐀", "Rat", "A ship rat squeaks at you and runs away!"]],
      count: ["⚓", "🦜", "💰", "🐙", "🦀", "🏴‍☠️", "🗡️"], pattern: ["⚓", "🦜", "💰", "🐙", "🦀"], gems: ["💰", "⚓", "🦜", "🗡️"],
      rewards: [["🗝️", "brass key"], ["🔭", "telescope"], ["🧭", "compass"], ["🪝", "hook"], ["🪢", "rope"], ["🏴‍☠️", "pirate flag"]],
      noun: "gold coins", speaker: "Polly the parrot", words: ["SAIL", "SHIP", "GOLD", "WAVE", "FISH", "CRAB", "ROPE", "MAST", "HOOK", "PEARL", "STORM", "COAST"],
      scares: [["🌊", "WHOOSH! A giant wave rocks the ship! Hold on!", true], ["🦜", "A parrot flies by: \"SQUAWK! Pieces of eight!\" 🦜"], ["⚓", "CLANK CLANK! The anchor chain rattles! ⚓", true]],
    },
    frozen: {
      name: "Ice Castle", icon: "❄️", mood: "frozen", style: "ice", label: "❄️ frozen",
      rooms: ["The Frozen Hall", "The Snow Queen's Throne", "The Ice Bridge", "The Icicle Cave", "The Snowball Tower", "The Crystal Stairs"],
      decor: [["⛄", "Snowman", "A snowman with a carrot nose. It looks like it's smiling at you!"], ["🐧", "Penguin", "A penguin waddles over, looks at you, and waddles away."], ["🧊", "Ice", "Brrr! Super slippery ice."], ["🦭", "Seal", "A seal claps its flippers! 👏"], ["🏔️", "Ice mountain", "A tiny ice mountain, sparkling in the light."]],
      count: ["🐧", "⛄", "❄️", "🧊", "🦭", "🐻‍❄️", "🧤"], pattern: ["🐧", "❄️", "⛄", "🧊", "🐻‍❄️"], gems: ["❄️", "💎", "🧊", "⛄"],
      rewards: [["🔥", "torch"], ["❄️", "snowflake key"], ["💎", "ice crystal"], ["🧤", "magic mitten"], ["🪄", "ice wand"], ["🔔", "silver bell"]],
      noun: "snowballs", speaker: "the talking snowman", words: ["SNOW", "COLD", "FROST", "SLED", "MELT", "ICY", "FLAKE", "WINTER", "CHILL", "SKATE"],
      scares: [["❄️", "Snowflakes swirl around you! It's snowing INSIDE! ❄️"], ["🐧", "A penguin slides across the floor on its belly! Wheee! 🐧"], ["🧊", "CRAAACK! The ice creaks under your feet! 😱", true]],
    },
    jungle: {
      name: "Jungle Temple", icon: "🌴", mood: "jungle", style: "jungle", label: "🌴 jungle",
      rooms: ["The Vine Bridge", "The Snake Temple", "The Golden Idol Room", "The Waterfall Cave", "The Monkey Palace", "The Hidden Garden"],
      decor: [["🐒", "Monkey", "A monkey swings by and makes a funny face! 🐒"], ["🌺", "Flower", "A huge red flower. It smells sweet."], ["🦋", "Butterfly", "A blue butterfly lands on your hand. 🦋"], ["🐸", "Frog", "Ribbit! The frog jumps away."], ["🪨", "Rock", "A mossy old rock."]],
      count: ["🐒", "🍌", "🐸", "🦜", "🐍", "🌺", "🐊"], pattern: ["🐒", "🍌", "🐸", "🌺", "🐍"], gems: ["💚", "❤️", "💙", "💛"],
      rewards: [["🪢", "vine rope"], ["💚", "green gem"], ["🗿", "golden idol"], ["🔦", "torch light"], ["🍌", "golden banana"], ["🐚", "magic shell"]],
      noun: "bananas", speaker: "the talking toucan", words: ["VINE", "MONKEY", "TEMPLE", "JUNGLE", "SNAKE", "IDOL", "RIVER", "PALM", "TIGER", "FROG"],
      scares: [["🐒", "A monkey swings right over your head! OOH OOH AH AH! 🐒"], ["🐍", "Hssssss... a snake slithers past your feet! 😱"], ["🥁", "BOOM BOOM BOOM! Jungle drums are playing somewhere far away...", true]],
    },
    ocean: {
      name: "Underwater Palace", icon: "🌊", mood: "ocean", style: "ocean", label: "🌊 underwater",
      rooms: ["The Coral Garden", "The Sunken Library", "The Mermaid's Throne", "The Pearl Cave", "The Shipwreck", "The Kelp Forest"],
      decor: [["🐚", "Shell", "A pretty pink shell. You can hear the ocean inside!"], ["🐢", "Sea turtle", "A sea turtle swims by slowly and blinks at you."], ["🪸", "Coral", "Bright coral, like an underwater flower."], ["🦀", "Crab", "The crab snaps its claws: click click!"], ["🫧", "Bubbles", "Blub blub blub... bubbles float up."]],
      count: ["🐠", "🐟", "🐡", "🦀", "🐙", "🐚", "🦐"], pattern: ["🐠", "🐚", "🐙", "🦀", "🐡"], gems: ["🐚", "🐠", "⭐", "🐙"],
      rewards: [["⚪", "pearl"], ["🔱", "trident"], ["👑", "sea crown"], ["🐚", "conch shell"], ["🗝️", "coral key"], ["⭐", "starfish"]],
      noun: "pearls", speaker: "the silly octopus", words: ["FISH", "SHELL", "CORAL", "PEARL", "WAVE", "OCEAN", "SHARK", "WHALE", "REEF", "TIDE"],
      scares: [["🫧", "Hundreds of bubbles float up all around you! 🫧"], ["🐠", "A whole school of fish swims right past your face! 🐠"], ["🐋", "Far away, a whale sings: wooooOOOOooo... 🐋", true]],
    },
    space: {
      name: "Space Station", icon: "🚀", mood: "space", style: "space", label: "🚀 space",
      rooms: ["The Control Room", "The Robot Lab", "The Escape Pod", "The Star Garden", "The Moon Base", "The Alien Zoo"],
      decor: [["🛰️", "Satellite", "A little satellite beeps: beep... beep..."], ["👨‍🚀", "Space suit", "An empty space suit. Is someone in there? ...No."], ["🪐", "Planet model", "A model of Saturn with shiny rings."], ["🤖", "Robot", "\"BEEP BOOP. HELLO HUMAN.\""], ["☄️", "Space rock", "A space rock! It's cold and bumpy."]],
      count: ["🪐", "⭐", "🚀", "👽", "🛸", "🌙", "☄️"], pattern: ["🪐", "⭐", "🚀", "👽", "🌙"], gems: ["🔴", "🟢", "🔵", "🟡"],
      rewards: [["💳", "keycard"], ["🔋", "power cell"], ["🔧", "wrench"], ["🛸", "tiny UFO"], ["🧪", "rocket fuel"], ["📡", "antenna"]],
      noun: "space rocks", speaker: "the backwards robot", words: ["ROCKET", "MOON", "STAR", "ALIEN", "ORBIT", "COMET", "PLANET", "LAUNCH", "SPACE", "ROBOT"],
      scares: [["☄️", "WHOOSH! A comet zooms right past the window! ☄️"], ["👽", "A little green alien waves at you through the window! 👋👽"], ["🚨", "BEEP BEEP BEEP! A red light flashes... then stops. Phew!", true]],
    },
    dragon: {
      name: "Dragon's Castle", icon: "🐉", mood: "dragon", style: "castle", label: "🐉 dragon",
      rooms: ["The Dragon's Gate", "The Treasure Hoard", "The Dragon's Nest", "The Knight's Hall", "The Lava Bridge", "The Tallest Tower"],
      decor: [["🛡️", "Shield", "An old knight's shield, with a dragon on it."], ["🕯️", "Candles", "The candles flicker... someone breathed on them!"], ["🦇", "Bat", "A bat hangs upside down and squeaks."], ["⚔️", "Swords", "Two crossed swords on the wall."], ["🏺", "Vase", "A very old vase. Careful, don't break it!"]],
      count: ["🐉", "🔥", "🛡️", "⚔️", "👑", "🦇", "🏰"], pattern: ["🐉", "🔥", "👑", "⚔️", "🛡️"], gems: ["🔥", "💎", "👑", "🐉"],
      rewards: [["🛡️", "dragon shield"], ["🗝️", "iron key"], ["👑", "small crown"], ["🔥", "fire stone"], ["🥚", "dragon egg"], ["📯", "horn"]],
      noun: "gold coins", speaker: "the dragon's silly helper", words: ["DRAGON", "CASTLE", "KNIGHT", "FIRE", "CROWN", "SWORD", "TOWER", "KING", "QUEEN", "SCALE"],
      scares: [["🔥", "WHOOSH! A puff of fire flies past the window! 🔥"], ["🦇", "A crowd of bats flutters out of the shadows! 🦇🦇🦇"], ["🐉", "ROOOOAAAR! The whole castle shakes! 😱", true]],
    },
    // These use the old mansion rooms' looks (for the Endless levels)
    mansion: {
      name: "Mansion", icon: "🏚️", mood: "exciting", style: "exciting", label: "⚡ exciting",
      rooms: ["The Dusty Hallway", "The Old Kitchen", "The Music Room", "The Trophy Room", "The Secret Stairs", "The Game Room"],
      decor: [["🪑", "Chair", "An old wobbly chair."], ["🖼️", "Painting", "A painting of a grumpy old man. His eyes seem to follow you!"], ["🕰️", "Clock", "Tick... tock... tick... tock..."], ["🧸", "Teddy", "A teddy bear with one button eye."], ["🎻", "Violin", "An old violin. *screeech*"]],
      count: ["🕯️", "🗝️", "📚", "🧸", "🎩", "🕰️", "🖼️"], pattern: ["🗝️", "🕯️", "📚", "🎩", "🧸"], gems: ["🔴", "🟢", "🔵", "🟡"],
      rewards: [["🗝️", "old key"], ["🕯️", "candle"], ["🎩", "magic hat"], ["🔍", "magnifier"], ["📯", "brass horn"], ["🧩", "puzzle piece"]],
      noun: "candies", speaker: "the backwards butler", words: ["GHOST", "CANDLE", "MANOR", "STAIRS", "ATTIC", "KEY", "DOOR", "CLOCK", "BOOK", "HALL"],
    },
    haunted: {
      name: "Haunted House", icon: "👻", mood: "creepy", style: "creepy", label: "👻 creepy",
      rooms: ["The Spooky Cellar", "The Ghost Nursery", "The Cobweb Library", "The Creaky Bedroom", "The Dark Basement", "The Whispering Hall"],
      decor: [["🕸️", "Cobweb", "A big sticky cobweb. Eww!"], ["🦇", "Bat", "The bat flaps its wings... flap flap flap."], ["⚰️", "Coffin", "A coffin... it's empty. Phew!"], ["🕷️", "Spider", "A spider crawls up the wall."], ["🎃", "Pumpkin", "A jack-o'-lantern grins at you. 🎃"]],
      count: ["👻", "🦇", "🕷️", "🎃", "💀", "🕯️", "🕸️"], pattern: ["👻", "🦇", "🎃", "💀", "🕷️"], gems: ["👻", "🎃", "💀", "🦇"],
      rewards: [["🕯️", "black candle"], ["🗝️", "rusty key"], ["💀", "skull charm"], ["🔮", "ghost orb"], ["🦴", "bone key"], ["🧿", "magic eye"]],
      noun: "candies", speaker: "the backwards ghost", words: ["GHOST", "BOO", "SPOOKY", "BAT", "WITCH", "SKULL", "BROOM", "MOON", "NIGHT", "SCARY"],
    },
    wizard: {
      name: "Wizard Tower", icon: "🧙", mood: "magic", style: "magic", label: "✨ magic",
      rooms: ["The Potion Room", "The Star Map Room", "The Floating Library", "The Crystal Cave", "The Dragon Egg Room", "The Wand Shop"],
      decor: [["🫕", "Cauldron", "Bubble bubble... it smells like strawberries!"], ["📖", "Spell book", "The pages turn by themselves!"], ["🦉", "Owl", "Hoo hoo! The owl winks."], ["✨", "Sparkles", "Magic sparkles swirl in the air."], ["🧹", "Broom", "A broom sweeping the floor all by itself!"]],
      count: ["🔮", "✨", "🦉", "📖", "🧪", "🌙", "⭐"], pattern: ["🔮", "⭐", "🌙", "🦉", "🧪"], gems: ["🔮", "⭐", "🌙", "✨"],
      rewards: [["🪄", "magic wand"], ["🔮", "crystal ball"], ["📜", "spell scroll"], ["🧪", "potion"], ["⭐", "star stone"], ["🗝️", "moon key"]],
      noun: "magic stars", speaker: "the backwards wizard", words: ["MAGIC", "WAND", "SPELL", "POTION", "WIZARD", "OWL", "STAR", "MOON", "CHARM", "BROOM"],
    },
  };
  const THEME_IDS = Object.keys(THEMES);
  const ENDLESS_THEMES = ["pirate", "frozen", "jungle", "ocean", "space", "dragon", "mansion", "haunted", "wizard"];

  // Every reward is an item you can carry
  for (const [tid, th] of Object.entries(THEMES)) th.rewards.forEach(([icon, name], i) => { A.ITEMS[`${tid}${i}`] = { icon, name }; });

  // ---------- Little helpers for puzzles ----------
  const pre = (k) => k.id + "_";
  const isDone = (k) => flag(pre(k) + "done");
  const rewardOf = (k) => A.ITEMS[k.reward];
  function finish(k, art, title, text) {
    setFlag(pre(k) + "done");
    give(k.reward);
    closeLook();
    sound("ding");
    const it = rewardOf(k);
    look(art, title, `${text}<br><br>You got the <b>${it.icon} ${it.name}</b>! The door needs it.`);
  }
  // Too many wrong tries jams the lock for a while
  function jammed(k) {
    const left = (run().flags[pre(k) + "jam"] || 0) - run().secs;
    if (left > 0) { say(`🔒 It's jammed from too many wrong tries! Wait ${left} more second${left === 1 ? "" : "s"}...`); sound("wrong"); return true; }
    return false;
  }
  function wrongTry(k, text) {
    const key = pre(k) + "bad";
    const n = (run().flags[key] || 0) + 1;
    run().flags[key] = n;
    if (n % 3 === 0) {
      const secs = 10 + k.d * 3;
      run().flags[pre(k) + "jam"] = run().secs + secs;
      closeLook(); sound("wrong");
      say(`🔒 CLUNK! 3 wrong tries... it's jammed for ${secs} seconds! Think hard before you try again. 🧠`);
      return;
    }
    wrong(text);
  }
  // A clue that's hidden: search a few times to find it
  function clueThing(k, opts) {
    return {
      id: pre(k) + "clue", icon: opts.icon, label: opts.label, size: opts.size || 44,
      click() {
        const key = pre(k) + "clue";
        if (!flag(key) && !searchAgain(key, needFor(k.d), opts.msgs || ["You look closely... nothing here.", "😈 A voice giggles: \"There's NOTHING here! Go away!\"", "Hmm... still nothing? Keep looking!"])) return;
        setFlag(key);
        look(opts.art || opts.icon, opts.title, opts.text());
      },
    };
  }
  const seenClue = (k) => flag(pre(k) + "clue");
  const trick = (k, icon, label, text) => ({ id: pre(k) + "trick", icon, label, size: 38, click() { say("😈 " + text); } });
  // A thing with a code lock on it
  function codeThing(k, opts) {
    return {
      id: pre(k) + "lock", icon: opts.icon, label: opts.label, size: opts.size || 56,
      click(elx) {
        if (isDone(k)) return say(opts.doneText || "It's open now. ✅");
        if (jammed(k)) return shakeObj(elx);
        look(opts.art || opts.icon, opts.title, opts.text(), (box) => codeLock(box, String(opts.code()).length, (v) => {
          if (v === String(opts.code()).toUpperCase()) finish(k, opts.okArt || "🔓", "It opens!", opts.okText);
          else wrongTry(k, "❌ Nope, that's not it. Think again!");
        }, "?".repeat(String(opts.code()).length)));
      },
    };
  }
  function pad(box, labels, onPick, cols) {
    const p = el("div", "puzzle");
    if (cols) { p.style.display = "grid"; p.style.gridTemplateColumns = `repeat(${cols}, auto)`; p.style.justifyContent = "center"; }
    labels.forEach((lab, i) => {
      const b = el("button", null, lab); b.type = "button";
      b.addEventListener("click", () => onPick(i, b));
      p.appendChild(b);
    });
    box.appendChild(p);
    return p;
  }
  function mathExpr(v, d) { // a little sum that equals v
    const kinds = ["+", "−"];
    if (d >= 3) kinds.push("×");
    const kind = pick(kinds);
    if (kind === "×") {
      const fs = range(2, 9).filter((f) => v % f === 0 && v / f >= 2 && v / f <= 12);
      if (fs.length) { const f = pick(fs); return `${f} × ${v / f}`; }
    }
    if (kind === "+" && v > 2) { const a = rint(1, v - 1); return `${a} + ${v - a}`; }
    const b = rint(2, 9 + d); return `${v + b} − ${b}`;
  }
  const RIDDLES = [
    { q: "I have hands, but I can't clap.", a: "🕰️" },
    { q: "I have keys, but I can't open any locks.", a: "🎹" },
    { q: "The more of me you take, the more you leave behind.", a: "👣" },
    { q: "I have to be broken before you can use me.", a: "🥚" },
    { q: "I'm full of holes, but I can still hold water.", a: "🧽" },
    { q: "I have a neck, but no head.", a: "🍾" },
    { q: "I have four legs, but I can't walk.", a: "🪑" },
    { q: "I have a head and a tail, but no body.", a: "🪙" },
    { q: "I have one eye, but I can't see.", a: "🪡" },
    { q: "I go up, but I never come down.", a: "🎂" },
    { q: "I run, but I never walk. I have a bed, but I never sleep.", a: "🏞️" },
    { q: "I can fly without wings. I can cry without eyes.", a: "☁️" },
    { q: "I follow you all day, but I disappear in the dark.", a: "👤" },
    { q: "I have lots of words, but I never speak.", a: "📕" },
    { q: "I get wet when I dry you.", a: "🛁" },
    { q: "I have a face and two hands, and I tell you something all day.", a: "⌚" },
    { q: "I'm tall when I'm young and short when I'm old.", a: "🕯️" },
    { q: "I have teeth, but I can't bite.", a: "🪮" },
  ];
  const SHAPES = [{ i: "🔺", n: 3 }, { i: "🟥", n: 4 }, { i: "🔷", n: 4 }, { i: "⭐", n: 5 }, { i: "🛑", n: 8 }, { i: "⚪", n: 0 }];
  const SIGNAL = ["🟥", "🟦", "🟩", "🟨", "🟪", "🟧", "⬛", "⬜"];
  const COLOR_BTNS = [["red", "🟥"], ["blue", "🟦"], ["green", "🟩"], ["yellow", "🟨"], ["purple", "🟪"], ["orange", "🟧"]];

  // ================= The puzzle types =================
  // gen(d, th) makes new answers (d = how hard). things(k, th) = what's in the room. hint(k, th) = [what, hint].
  const KITS = {
    // What number comes next?
    nextNumber: {
      gen(d) {
        const kinds = ["add", "sub", "double"];
        if (d >= 3) kinds.push("grow", "grow");
        if (d >= 5) kinds.push("triple", "addTwo");
        const kind = pick(kinds);
        let seq;
        if (kind === "add") { const a = rint(1, 9 + d), s = rint(2, 4 + d); seq = range(0, 4).map((i) => a + i * s); }
        else if (kind === "sub") { const s = rint(2, 4 + d), a = rint(4 * s + 3, 4 * s + 20); seq = range(0, 4).map((i) => a - i * s); }
        else if (kind === "double") { const a = rint(1, 3 + Math.floor(d / 2)); seq = range(0, 4).map((i) => a * 2 ** i); }
        else if (kind === "triple") { const a = rint(1, 3); seq = range(0, 4).map((i) => a * 3 ** i); }
        else if (kind === "grow") { let a = rint(1, 9); seq = [a]; for (let i = 1; i <= 4; i++) { a += i; seq.push(a); } } // +1, +2, +3, +4
        else { const x = rint(1, 5), y = rint(2, 6); seq = [x, x + y, 2 * x + y]; seq.push(seq[1] + seq[2]); seq.push(seq[2] + seq[3]); } // add the 2 before
        const next = seq[4];
        const opts = new Set([next]);
        for (const o of [next + 1, next - 1, next + 2, next - 2, seq[3] + (seq[3] - seq[2]) + 3, next * 2, next + 10]) if (o > 0 && opts.size < 6) opts.add(o);
        return { shown: seq.slice(0, 4), next, kind, opts: shuffle([...opts]) };
      },
      things(k) {
        const a = k.data;
        return [
          clueThing(k, { icon: "🪧", label: "Sign", title: "A sign", text: () => `<i>"The right box has the NEXT number:"</i><br>${clue(`${a.shown.join(", ")}, ?`)}` }),
          { id: pre(k) + "lock", icon: "📦", label: "Number boxes", size: 56, click(elx) {
            if (isDone(k)) return say("The boxes are open and empty now.");
            if (jammed(k)) return shakeObj(elx);
            look("📦📦📦", "Six number boxes", "Only ONE box is the right one. Which number comes next?", (box) => {
              pad(box, a.opts.map(String), (i) => {
                if (a.opts[i] === a.next) finish(k, "📦✨", "That's the one!", "The box pops open!");
                else { a.opts = shuffle(a.opts); wrongTry(k, "💥 POOF! Wrong box! A cloud of dust! The boxes slide around and change places..."); }
              });
            });
          } },
          trick(k, "🐀", "Note", `A note says: "The next number is always ${a.next + 1}!" ...Hmm, can you trust that?`),
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        if (!seenClue(k)) return ["📦 Number boxes", "Find the sign with the numbers. If it looks empty, look again!"];
        const h = { add: "The numbers go up by the same amount each time.", sub: "The numbers go DOWN by the same amount each time.", double: "Each number is DOUBLE the one before.", triple: "Each number is 3 TIMES the one before.", grow: "Look at how much it goes up each time: +1, then +2, then +3...", addTwo: "Each number is the two numbers before it ADDED together." }[k.data.kind];
        return ["📦 Number boxes", h];
      },
    },

    // Picture patterns
    picPattern: {
      gen(d, th) {
        const units = [[0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2]];
        if (d >= 3) units.push([0, 0, 1, 1], [0, 1, 2, 1], [0, 1, 0, 2]);
        if (d >= 5) units.push([0, 1, 2, 3], [0, 0, 1, 2], [0, 1, 1, 2, 2]);
        const rounds = Math.min(4, 2 + Math.floor(d / 3));
        return {
          rounds: range(1, rounds).map(() => {
            const sym = shuffle(th.pattern);
            const u = pick(units);
            const seq = range(0, 15).map((i) => sym[u[i % u.length]]);
            const len = 7 + rint(0, 2);
            const used = [...new Set(u.map((x) => sym[x]))];
            const opts = shuffle([...used, ...sym.filter((s) => !used.includes(s)).slice(0, 1)]);
            return { shown: seq.slice(0, len), next: seq[len], opts };
          }),
        };
      },
      things(k) {
        const a = k.data;
        return [{ id: pre(k) + "lock", icon: "🧩", label: "Pattern wall", size: 60, click(elx) {
          if (isDone(k)) return say("The pattern wall glows. ✅");
          if (jammed(k)) return shakeObj(elx);
          let step = 0;
          look("🧩", "The pattern wall", `Finish all ${a.rounds.length} patterns in a row! What comes next?`, (box) => {
            const q = el("div", "clue"); q.style.letterSpacing = "2px"; q.style.fontSize = "1.5rem";
            box.appendChild(q);
            let p = null;
            const draw = () => {
              const r = a.rounds[step];
              q.textContent = `${r.shown.join(" ")} ❓`;
              if (p) p.remove();
              p = pad(box, r.opts, (i) => {
                if (r.opts[i] === r.next) {
                  step++; sound("ding");
                  if (step >= a.rounds.length) return finish(k, "🧩✨", "Pattern master!", "The wall slides open!");
                  lookNote(`✅ Right! ${a.rounds.length - step} more...`); draw();
                } else { step = 0; wrongTry(k, "❌ Wrong! The wall starts over from the first pattern."); if (!$look()) return; draw(); }
              });
            };
            draw();
          });
        } }];
      },
      hint(k) { return isDone(k) ? null : ["🧩 Pattern wall", "Find the part that REPEATS. Say it out loud: like 🐧 ❄️ ❄️, 🐧 ❄️ ❄️... then what comes after the end?"]; },
    },

    // A math story
    story: {
      gen(d, th) {
        const n = th.noun;
        if (d <= 2) {
          const a = rint(12, 30), b = rint(5, 15), c = rint(2, 9);
          return { text: `I had <b>${a}</b> ${n}. I found <b>${b}</b> more. Then I lost <b>${c}</b> of them.<br>How many do I have now?`, ans: a + b - c, fake: a + b + c };
        }
        if (d <= 4) {
          const ans = rint(11, 30), c = rint(2, 9), b = rint(5, 15), a = 2 * ans + c - b;
          return { text: `I had <b>${a}</b> ${n}. I found <b>${b}</b> more, but <b>${c}</b> rolled away. Then I gave <b>HALF</b> of what was left to my friend.<br>How many do I have now?`, ans, fake: a + b - c };
        }
        if (d <= 6) {
          const g = rint(3, 8), e = rint(4, 9), c = rint(3, 12);
          return { text: `I found <b>${g}</b> bags with <b>${e}</b> ${n} in each bag. Then I found <b>${c}</b> more on the floor.<br>How many ${n} do I have?`, ans: g * e + c, fake: g + e + c };
        }
        const g = rint(4, 9), e = rint(4, 9), c = rint(1, 9), k2 = pick([2, 3]);
        const tot = g * e - c - ((g * e - c) % k2);
        const lost = g * e - tot;
        return { text: `I found <b>${g}</b> bags with <b>${e}</b> ${n} in each bag. <b>${lost}</b> fell into the water. Then I shared the rest EQUALLY between <b>${k2}</b> friends (me too!).<br>How many does each of us get?`, ans: tot / k2, fake: g * e };
      },
      things(k, th) {
        const a = k.data;
        return [
          clueThing(k, { icon: "📜", label: "Old note", title: "An old note", text: () => `<i>"${a.text}"</i><br><br>The answer opens the chest!` }),
          codeThing(k, { icon: "🧰", label: "Chest (🔢)", title: "A locked chest", text: () => "The lock needs a number...", code: () => a.ans, okText: "Click! The chest opens!" }),
          trick(k, "😈", "Scribbles", `Scribbles on the wall: "The answer is ${a.fake}!" ...Do the math yourself to be sure.`),
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        if (!seenClue(k)) return ["🧰 Chest", "There's a note with a math story. Find it (look again if it's not there the first time)."];
        return ["🧰 Chest", "Do the story one step at a time. Write each number in 📝 Notes as you go!"];
      },
    },

    // Count things in a picture
    count: {
      gen(d, th) {
        const types = Math.min(4, 3 + Math.floor(d / 4));
        const pool = shuffle(th.count);
        const icons = pool.slice(0, types);
        const max = Math.min(9, 5 + d);
        const counts = icons.map(() => rint(2, max));
        const decoys = pool.slice(types, types + 2);
        const all = [];
        icons.forEach((ic, i) => { for (let j = 0; j < counts[i]; j++) all.push(ic); });
        decoys.forEach((ic) => { for (let j = 0; j < rint(2, 4); j++) all.push(ic); });
        const order = shuffle(range(0, types - 1));
        return { icons, counts, picture: shuffle(all), order, code: order.map((i) => counts[i]).join("") };
      },
      things(k) {
        const a = k.data;
        return [
          { id: pre(k) + "pic", icon: "🖼️", label: "Big picture", size: 50, click() { look("🖼️", "A big picture", `Lots of things! Count carefully:<br>${clue(a.picture.join(" "), true)}`); } },
          clueThing(k, { icon: "✉️", label: "Letter", title: "A secret letter", text: () => `<i>"The code: count the ${a.order.map((i) => a.icons[i]).join(", then the ")}."</i><br>(One number for each.)` }),
          codeThing(k, { icon: "🔐", label: "Safe (🔢)", title: "A safe", text: () => `The safe needs <b>${a.code.length}</b> numbers.`, code: () => a.code, okText: "The safe door swings open!" }),
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        if (!seenClue(k)) return ["🔐 Safe", "Find the secret letter. It tells you WHAT to count and in what ORDER."];
        return ["🔐 Safe", "Count each kind in the big picture. Touch each one with your finger so you don't count twice! Then put the numbers in the letter's order."];
      },
    },

    // Old tally writing: ◎ = 5, ○ = 1
    tally: {
      gen(d) {
        const n = Math.min(4, 3 + Math.floor(d / 4));
        const digits = range(1, n).map(() => rint(1, 9));
        return { digits, rtl: d >= 2, code: digits.join("") };
      },
      things(k) {
        const a = k.data;
        const groups = a.digits.map((x) => (x >= 5 ? "◎" : "") + "○".repeat(x % 5));
        const showGroups = a.rtl ? groups.slice().reverse() : groups;
        return [
          clueThing(k, { icon: "🪨", label: "Stone tablet", title: "An old stone tablet", text: () => `<i>"In the old writing: ◎ = 5 and ○ = 1. Add them up!"</i>${a.rtl ? "<br><i>\"And we always read from RIGHT to LEFT!\"</i>" : ""}` }),
          codeThing(k, { icon: "🗄️", label: "Old cabinet", title: "An old cabinet", text: () => `Strange writing on the lock:<br>${clue(showGroups.join("   ·   "))}`, code: () => a.code, okText: "The cabinet creaks open!" }),
          trick(k, "😈", "Scratches", "Scratches on the floor: \"◎ means 10, silly!\""),
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        if (!seenClue(k)) return ["🗄️ Cabinet", "A stone tablet explains the old writing. Search for it!"];
        return ["🗄️ Cabinet", k.data.rtl ? "Each group is one number: ◎ is 5, each ○ is 1. And start from the group on the RIGHT!" : "Each group is one number: ◎ is 5, each ○ is 1."];
      },
    },

    // Count the corners of shapes
    corners: {
      gen(d) {
        const n = Math.min(5, 3 + Math.floor(d / 3));
        const pool = d >= 3 ? SHAPES : SHAPES.filter((s) => s.n > 0);
        const shapes = range(1, n).map(() => pick(pool));
        return { shapes: shapes.map((s) => s.i), code: shapes.map((s) => s.n).join(""), tellCircle: d < 5 };
      },
      things(k) {
        const a = k.data;
        return [
          clueThing(k, { icon: "📋", label: "Poster", title: "A poster", text: () => `<i>"Robots and wizards count CORNERS! A star counts its points.${a.tellCircle ? " A circle has NO corners." : ""}"</i>` }),
          codeThing(k, { icon: "🖥️", label: "Screen (🔢)", title: "A glowing screen", text: () => `The screen shows:<br>${clue(a.shapes.join(" "))}`, code: () => a.code, okText: "BEEP! The screen turns green!" }),
          trick(k, "😈", "Sticky note", "A sticky note: \"A star has 10 corners!\" (It's the Trickster again...)"),
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        return ["🖥️ Screen", "Count the corners of each shape, one number for each shape. 🔺 has 3. 🛑 is a stop sign (count its sides!). ⚪ has 0."];
      },
    },

    // Remember the order
    memory: {
      gen(d, th) {
        const len = Math.min(8, 4 + Math.floor(d / 2));
        const seq = [];
        while (seq.length < len) { const g = pick(th.gems); if (g !== seq[seq.length - 1]) seq.push(g); }
        return { seq, gems: th.gems };
      },
      things(k) {
        const a = k.data;
        return [{ id: pre(k) + "lock", icon: "🗿", label: "Statue eyes", size: 60, click(elx) {
          if (isDone(k)) return say("The statue's eyes are dark now. ✅");
          if (jammed(k)) return shakeObj(elx);
          look("🗿", "The statue's glowing eyes", `The eyes flash <b>${a.seq.length}</b> things. Watch, remember, then press them in the same order!`, (box) => {
            const show = el("div", "clue", "❔"); show.style.minWidth = "120px"; show.style.fontSize = "2rem";
            let input = [], busy = false;
            const play = () => {
              busy = true; input = []; let i = 0;
              const tick = () => {
                if (i >= a.seq.length) { show.textContent = "Your turn!"; busy = false; return; }
                show.textContent = a.seq[i]; i++;
                setTimeout(() => { show.textContent = "·"; setTimeout(tick, 250); }, 750);
              };
              tick();
            };
            box.appendChild(show);
            pad(box, a.gems, (i) => {
              if (busy) return;
              input.push(a.gems[i]);
              show.textContent = input.join(" ");
              if (a.gems[i] !== a.seq[input.length - 1]) { input = []; return wrongTry(k, "❌ Wrong one! Watch again..."); }
              if (input.length === a.seq.length) finish(k, "🗿✨", "Perfect memory!", "The statue's mouth opens...");
            });
            const again = el("button", "big-btn", "👀 Watch again"); again.type = "button";
            again.addEventListener("click", () => { if (!busy) play(); });
            box.appendChild(again);
            setTimeout(play, 500);
          });
        } }];
      },
      hint(k) { return isDone(k) ? null : ["🗿 Statue eyes", "Say them out loud while you watch, like \"red, green, red, blue...\". Or write them in 📝 Notes!"]; },
    },

    // Put the blocks in order
    sortBlocks: {
      gen(d) {
        const n = Math.min(6, 4 + Math.floor(d / 3));
        const vals = shuffle(range(3, 20 + 6 * d)).slice(0, n);
        return { blocks: vals.map((v) => ({ v, t: mathExpr(v, d) })), up: d < 3 || Math.random() < 0.5 };
      },
      things(k) {
        const a = k.data;
        return [
          clueThing(k, { icon: "🪧", label: "Sign", title: "A sign", text: () => `<i>"Press the blocks from the ${a.up ? "SMALLEST answer to the BIGGEST" : "BIGGEST answer to the SMALLEST"}!"</i>` }),
          { id: pre(k) + "lock", icon: "🧱", label: "Math blocks", size: 56, click(elx) {
            if (isDone(k)) return say("The blocks are all pressed in. ✅");
            if (jammed(k)) return shakeObj(elx);
            if (!seenClue(k)) { shakeObj(elx); return say("Blocks with math on them... but in what order? There must be a sign somewhere."); }
            const want = a.blocks.slice().sort((x, y) => (a.up ? x.v - y.v : y.v - x.v));
            let step = 0;
            look("🧱", "Math blocks", `Press them in the right order (${a.up ? "smallest → biggest" : "biggest → smallest"})!`, (box) => {
              const p = pad(box, a.blocks.map((b) => b.t), (i, b) => {
                if (a.blocks[i].v === want[step].v) {
                  step++; b.disabled = true; b.style.opacity = "0.4"; sound("ding");
                  if (step >= want.length) finish(k, "🧱✨", "Click click click!", "A secret drawer slides out!");
                } else { step = 0; [...p.children].forEach((c) => { c.disabled = false; c.style.opacity = "1"; }); wrongTry(k, "❌ Wrong order! The blocks all pop back out."); }
              });
              p.querySelectorAll("button").forEach((b) => { b.style.fontSize = "18px"; b.style.padding = "6px 10px"; });
            });
          } },
          trick(k, "😈", "Graffiti", `Someone wrote: "Just press them left to right! Easy peasy!"`),
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        if (!seenClue(k)) return ["🧱 Math blocks", "A sign tells you the order. Find it!"];
        return ["🧱 Math blocks", "Work out every block's answer first and write them in 📝 Notes. Then press them in order."];
      },
    },

    // Fill the star map (every row and column has each thing once)
    latin: {
      gen(d) {
        const n = d >= 4 ? 4 : 3;
        const sym = ["🌍", "🪐", "🌕", "☀️"].slice(0, n);
        const base = shuffle(range(0, n - 1));
        const rows = shuffle(range(0, n - 1)), cols = shuffle(range(0, n - 1));
        const grid = range(0, n - 1).map((r) => range(0, n - 1).map((c) => sym[base[(rows[r] + cols[c]) % n]]));
        // one empty square in each row (in different columns), plus more on harder levels
        const blanks = [];
        const cs = shuffle(range(0, n - 1));
        for (let r = 0; r < n; r++) blanks.push([r, cs[r]]);
        return { n, sym, grid, blanks };
      },
      things(k) {
        const a = k.data;
        return [{ id: pre(k) + "lock", icon: "🌌", label: "Star map", size: 62, click(elx) {
          if (isDone(k)) return say("The star map glows. ✅");
          if (jammed(k)) return shakeObj(elx);
          look("🌌", "The star map", `Fill the empty squares. Every ROW and every COLUMN must have each of ${a.sym.join(" ")} exactly ONCE. Tap an empty square to change it.`, (box) => {
            const cur = {};
            const g = el("div", "puzzle"); g.style.display = "grid"; g.style.gridTemplateColumns = `repeat(${a.n}, 56px)`; g.style.justifyContent = "center";
            for (let r = 0; r < a.n; r++) for (let c = 0; c < a.n; c++) {
              const blank = a.blanks.some(([br, bc]) => br === r && bc === c);
              const b = el("button", null, blank ? "❔" : a.grid[r][c]); b.type = "button";
              if (blank) { b.style.borderColor = "#8a5cff"; b.addEventListener("click", () => { const i = (cur[r + "," + c] ?? -1) + 1; cur[r + "," + c] = i % a.n; b.textContent = a.sym[i % a.n]; }); }
              else b.disabled = true;
              g.appendChild(b);
            }
            box.appendChild(g);
            const check = el("button", "big-btn", "Check ✅"); check.type = "button";
            check.addEventListener("click", () => {
              if (a.blanks.every(([r, c]) => a.sym[cur[r + "," + c]] === a.grid[r][c])) finish(k, "🌌✨", "The stars line up!", "A hidden hatch opens!");
              else wrongTry(k, "❌ Not right yet. Check each row and column: no doubles!");
            });
            box.appendChild(check);
          });
        } }];
      },
      hint(k) { return isDone(k) ? null : ["🌌 Star map", "Look at one row with an empty square: which one is MISSING from that row? That's the answer for that square!"]; },
    },

    // Which chest? (logic)
    logic: {
      gen(d) {
        const colors = shuffle([["red", "🟥"], ["blue", "🟦"], ["green", "🟩"], ["yellow", "🟨"]]);
        const right = rint(0, 3);
        const wrongs = shuffle(range(0, 3).filter((i) => i !== right));
        const POS = ["1st (far left)", "2nd", "3rd", "4th (far right)"];
        // Each guard tells you one WRONG chest (harder levels say it with positions instead of colors)
        const clues = [
          `The treasure is NOT in the <b>${colors[wrongs[0]][0]}</b> chest.`,
          `The treasure is NOT in the <b>${POS[wrongs[1]]}</b> chest from the left.`,
          d >= 4
            ? `The treasure is NOT in the chest right ${wrongs[2] > 0 ? `after the <b>${colors[wrongs[2] - 1][0]}</b> one` : `before the <b>${colors[1][0]}</b> one`}.`
            : `The treasure is NOT in the <b>${colors[wrongs[2]][0]}</b> chest.`,
        ];
        return { colors, right, clues, lie: `The treasure is in the <b>${colors[wrongs[0]][0]}</b> chest!` };
      },
      things(k) {
        const a = k.data;
        const knight = (i, icon) => ({ id: `${pre(k)}k${i}`, icon, label: "Guard", size: 46, click() {
          const key = `${pre(k)}k${i}`;
          if (!flag(key) && !searchAgain(key, i === 2 ? needFor(k.d) : 1, ["The guard is asleep... 💤 Poke him again!", "😈 \"I'm not telling you anything!\"", "\"Zzz... huh? What?\""])) return;
          setFlag(key);
          look(icon, "A guard says...", `<i>"${a.clues[i]}"</i>`);
        } });
        return [
          knight(0, "💂"), knight(1, "🧝"), knight(2, "🧙"),
          { id: pre(k) + "trick", icon: "🤡", label: "Jester", size: 40, click() { look("🤡", "The jester says...", `<i>"${a.lie}"</i><br><small>(The 😈 Trickster's jester ALWAYS lies!)</small>`); } },
          { id: pre(k) + "lock", icon: "🧰", label: "4 chests", size: 58, click(elx) {
            if (isDone(k)) return say("You already found the treasure chest. ✅");
            if (jammed(k)) return shakeObj(elx);
            look("🧰🧰🧰🧰", "Four chests", "Only ONE has the treasure. The others are full of... bugs! 🐛 Which one?", (box) => {
              pad(box, a.colors.map((c) => c[1]), (i) => {
                if (i === a.right) finish(k, "🧰✨", "You found it!", "The chest is full of sparkles!");
                else wrongTry(k, "🐛🐛🐛 EWW! Bugs everywhere! Wrong chest!");
              });
            });
          } },
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        const met = [0, 1, 2].filter((i) => flag(`${pre(k)}k${i}`)).length;
        if (met < 3) return ["🧰 Four chests", `Talk to ALL 3 guards (you talked to ${met}). Some are sleepy, so try again! Don't listen to the jester 🤡.`];
        return ["🧰 Four chests", "Each guard tells you one chest that's WRONG. Cross out the 3 wrong chests. The one left is the answer!"];
      },
    },

    // Coins with different values
    coins: {
      gen(d) {
        const vals = d >= 3 ? shuffle([10, 5, 3, 2]).slice(0, 3).sort((x, y) => y - x) : [10, 5, 1];
        const icons = ["🥇", "🥈", "🥉"];
        const counts = [rint(1, 4), rint(1, 3 + Math.floor(d / 3)), rint(1, 5)];
        const pile = [];
        icons.forEach((ic, i) => { for (let j = 0; j < counts[i]; j++) pile.push(ic); });
        return { vals, icons, counts, pile: shuffle(pile), total: counts.reduce((s, c, i) => s + c * vals[i], 0) };
      },
      things(k) {
        const a = k.data;
        return [
          clueThing(k, { icon: "📜", label: "Scroll", title: "The coin scroll", text: () => `<i>"What each coin is worth:"</i><br>${clue(a.icons.map((ic, i) => `${ic} = ${a.vals[i]}`).join("   "))}` }),
          { id: pre(k) + "pile", icon: "🪙", label: "Coin pile", size: 46, click() { look("🪙", "A pile of coins", clue(a.pile.join(" "))); } },
          codeThing(k, { icon: "🗃️", label: "Money box (🔢)", title: "The money box", text: () => "<i>\"Type how much the coin pile is worth, all together.\"</i>", code: () => a.total, okText: "Ka-ching! The box opens!" }),
          trick(k, "😈", "Note", "A note: \"Every coin is worth 1. Just count them!\""),
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        if (!seenClue(k)) return ["🗃️ Money box", "A scroll says what each coin is worth. Search for it!"];
        return ["🗃️ Money box", "Count each kind of coin, then times it by what it's worth. Add all three together!"];
      },
    },

    // Step on the right stones
    bridge: {
      gen(d) {
        const RULES = ["even", "odd", "five"];
        if (d >= 3) RULES.push("three", "ten");
        if (d >= 5) RULES.push("four", "seven");
        const rule = pick(RULES);
        const rows = Math.min(6, 3 + Math.floor(d / 2));
        const test = BRIDGE_RULES[rule].test;
        const max = 30 + 10 * d;
        const yes = range(1, max).filter(test), no = range(1, max).filter((n) => !test(n));
        const grid = range(1, rows).map(() => { const r = shuffle([pick(yes), ...shuffle(no).slice(0, 2)]); return { nums: r, right: r.findIndex(test) }; });
        const fake = pick(Object.keys(BRIDGE_RULES).filter((x) => x !== rule));
        return { rule, fake, grid };
      },
      things(k) {
        const a = k.data;
        return [
          clueThing(k, { icon: "🪧", label: "Old sign", title: "An old sign", text: () => `<i>"Only step on ${BRIDGE_RULES[a.rule].text}!"</i>`, msgs: ["The sign is covered in dirt... rub it again!", "😈 \"It's a blank sign! Just jump on any stone!\"", "Almost... rub harder!"] }),
          trick(k, "🪧", "Other sign", `This sign says: "Only step on ${BRIDGE_RULES[a.fake].text}!" ...but it has a little 😈 drawn on it.`),
          { id: pre(k) + "lock", icon: "🌉", label: "Stepping stones", size: 62, click(elx) {
            if (isDone(k)) return say("You crossed it already! ✅");
            if (jammed(k)) return shakeObj(elx);
            let row = 0;
            look("🌉", "Stepping stones", `Start at the BOTTOM row and go up. One stone in each row is safe!`, (box) => {
              const rowsBox = el("div");
              box.appendChild(rowsBox);
              const draw = () => {
                rowsBox.innerHTML = "";
                for (let r = a.grid.length - 1; r >= 0; r--) {
                  const p = pad(rowsBox, a.grid[r].nums.map(String), (i, b) => {
                    if (r !== row) return;
                    if (i === a.grid[r].right) {
                      row++; sound("ding"); b.textContent = "👣";
                      if (row >= a.grid.length) finish(k, "🌉✨", "You made it across!", "On the other side you find something shiny!");
                      else draw();
                    } else { row = 0; wrongTry(k, "💦 SPLASH! That stone sank! Back to the start..."); if ($look()) draw(); }
                  });
                  if (r !== row) p.style.opacity = r < row ? "0.35" : "0.75";
                }
              };
              draw();
            });
          } },
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        if (!seenClue(k)) return ["🌉 Stepping stones", "One of the signs tells the truth. It's dirty: rub it more than once!"];
        return ["🌉 Stepping stones", `The safe stones are ${BRIDGE_RULES[k.data.rule].text}. Check each number in the row before you jump!`];
      },
    },

    // Someone says things backwards
    backwards: {
      gen(d) {
        const len = Math.min(7, 4 + Math.floor(d / 3));
        const n = d >= 4 ? 6 : 5;
        const btns = COLOR_BTNS.slice(0, n);
        const seq = [];
        while (seq.length < len) { const c = pick(btns); if (c[0] !== (seq[seq.length - 1] || [])[0]) seq.push(c); }
        return { seq: seq.map((c) => c[0]), n };
      },
      things(k, th) {
        const a = k.data;
        const btns = COLOR_BTNS.slice(0, a.n);
        const said = a.seq.slice().reverse().map((x) => x.toUpperCase() + "!").join(" ");
        return [
          clueThing(k, { icon: "📔", label: "Diary", title: "A diary", text: () => `<i>"Watch out for ${th.speaker}! It says EVERYTHING backwards. To open the color box, press the colors in the REAL order."</i>` }),
          { id: pre(k) + "talk", icon: th.id === "pirate" ? "🦜" : th.id === "space" ? "🤖" : "🗣️", label: th.speaker.replace(/^the /, ""), size: 46, click() { say(`"${said}" 🗣️`); } },
          { id: pre(k) + "lock", icon: "🎨", label: "Color box", size: 54, click(elx) {
            if (isDone(k)) return say("The color box is open. ✅");
            if (jammed(k)) return shakeObj(elx);
            let input = [];
            look("🎨", "The color box", `Press <b>${a.seq.length}</b> colors in the right order.`, (box) => {
              const show = el("div", "entered", "…");
              box.appendChild(show);
              pad(box, btns.map((b) => b[1]), (i) => {
                input.push(btns[i][0]);
                show.textContent = input.map((c) => btns.find((b) => b[0] === c)[1]).join(" ");
                if (input.length === a.seq.length) {
                  if (input.join() === a.seq.join()) finish(k, "🎨✨", "The box opens!", "All the colors light up!");
                  else { input = []; wrongTry(k, "❌ Wrong order! The colors go dark."); show.textContent = "…"; }
                }
              });
            });
          } },
        ];
      },
      hint(k, th) {
        if (isDone(k)) return null;
        if (!seenClue(k)) return ["🎨 Color box", "There's a diary somewhere that explains the trick. Find it!"];
        return ["🎨 Color box", `Listen to ${th.speaker}, write the colors down, then press them starting from the LAST one it said.`];
      },
    },

    // Flags (colors) spell a secret word
    signal: {
      gen(d, th) {
        const word = pick(th.words.filter((w) => (d >= 4 ? w.length >= 5 : w.length <= 5)).concat(th.words.slice(0, 1)));
        const letters = [...new Set(word.split(""))];
        const extra = shuffle("BCDEGHJKLMNPRTUVWXYZ".split("").filter((l) => !letters.includes(l))).slice(0, Math.max(0, 8 - letters.length));
        const all = shuffle([...letters, ...extra]).slice(0, Math.max(letters.length, 8));
        const cols = shuffle(SIGNAL);
        const key = all.map((l, i) => [cols[i], l]);
        const map = Object.fromEntries(key.map(([c, l]) => [l, c]));
        return { word, key, flags: word.split("").map((l) => map[l]), upward: d >= 2 };
      },
      things(k) {
        const a = k.data;
        const shown = a.upward ? a.flags.slice().reverse() : a.flags;
        return [
          clueThing(k, { icon: "🍾", label: "Bottle", title: "A message in a bottle", text: () => `<i>"Secret flag code:"</i><br>${clue(a.key.map(([c, l]) => `${c}=${l}`).join("  "), true)}${a.upward ? "<br><i>\"Remember: flags are read from the BOTTOM to the TOP!\"</i>" : ""}`, msgs: ["The cork is stuck! Pull harder...", "😈 \"That bottle is EMPTY! Ha ha!\"", "It's coming out..."] }),
          { id: pre(k) + "flags", icon: "🚩", label: "Flags", size: 50, click() {
            look("🚩", "Flags on a pole", `From the TOP of the pole down to the bottom:<br>${clue(shown.join("<br>"))}`);
          } },
          codeThing(k, { icon: "🔤", label: "Word lock", title: "A word lock", text: () => `Type the secret word (${a.word.length} letters).`, code: () => a.word, okText: "The word lock clicks open!" }),
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        if (!seenClue(k)) return ["🔤 Word lock", "A message in a bottle has the flag code. Pull the cork more than once!"];
        return ["🔤 Word lock", k.data.upward ? "Turn each flag color into a letter with the code. But read the flags from the BOTTOM one first!" : "Turn each flag color into a letter with the code."];
      },
    },

    // Pick things that add up to the number
    sumPick: {
      gen(d) {
        const k2 = d >= 3 ? 3 : 2;
        let nums, pickIdx, target, count;
        do {
          nums = shuffle(range(1, 9 + d)).slice(0, 6);
          pickIdx = shuffle(range(0, 5)).slice(0, k2).sort();
          target = pickIdx.reduce((s, i) => s + nums[i], 0);
          count = 0;
          for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
            if (k2 === 2) { if (nums[i] + nums[j] === target) count++; }
            else for (let m = j + 1; m < 6; m++) if (nums[i] + nums[j] + nums[m] === target) count++;
          }
        } while (count !== 1);
        return { nums, k2, target, pickIdx };
      },
      things(k, th) {
        const a = k.data;
        const icon = { space: "🔋", wizard: "🧪", pirate: "💰" }[th.id] || "💎";
        return [{ id: pre(k) + "lock", icon: "⚖️", label: "Magic scale", size: 60, click(elx) {
          if (isDone(k)) return say("Perfectly balanced. ✅");
          if (jammed(k)) return shakeObj(elx);
          let chosen = [];
          look("⚖️", "The magic scale", `It needs EXACTLY ${clue(a.target)} using exactly <b>${a.k2}</b> of these:`, (box) => {
            const show = el("div", "entered", "…");
            box.appendChild(show);
            const p = pad(box, a.nums.map((n) => `${icon}<br><small style="font-size:14px">${n}</small>`), (i, b) => {
              chosen = chosen.includes(i) ? chosen.filter((x) => x !== i) : [...chosen, i];
              [...p.children].forEach((c, j) => { c.style.borderColor = chosen.includes(j) ? "#8a5cff" : ""; });
              show.textContent = chosen.map((j) => a.nums[j]).join(" + ") || "…";
            });
            const go = el("button", "big-btn", "Try it ⚖️"); go.type = "button";
            go.addEventListener("click", () => {
              if (chosen.length !== a.k2) return wrong(`Pick exactly ${a.k2}!`);
              if (chosen.reduce((s, i) => s + a.nums[i], 0) === a.target) finish(k, "⚖️✨", "Perfect!", "The scale glows and goes DING!");
              else { chosen = []; [...p.children].forEach((c) => { c.style.borderColor = ""; }); show.textContent = "…"; wrongTry(k, "❌ The scale wobbles. Not the right amount!"); }
            });
            box.appendChild(go);
          });
        } },
        trick(k, "😈", "Note", "A note: \"Put ALL of them on! More is better!\"")];
      },
      hint(k) { return isDone(k) ? null : ["⚖️ Magic scale", `Try different groups of ${k.data.k2} and add them up. Start with the biggest one that still fits!`]; },
    },

    // Riddles in a row
    riddles: {
      gen(d) {
        const n = Math.min(4, 2 + Math.floor(d / 3));
        return { list: shuffle(range(0, RIDDLES.length - 1)).slice(0, n) };
      },
      things(k) {
        const a = k.data;
        return [{ id: pre(k) + "lock", icon: "🦉", label: "Riddle owl", size: 54, click(elx) {
          if (isDone(k)) return say("\"Hoo hoo! You're very clever!\" ✅");
          if (jammed(k)) return shakeObj(elx);
          let step = 0;
          look("🦉", "The riddle owl", `"Answer my ${a.list.length} riddles in a row! Hoo!"`, (box) => {
            const q = el("div", "clue"); q.style.letterSpacing = "0"; q.style.fontSize = "1.1rem";
            box.appendChild(q);
            let p = null;
            const draw = () => {
              const rd = RIDDLES[a.list[step]];
              q.textContent = `Riddle ${step + 1}: "${rd.q}"`;
              if (p) p.remove();
              const opts = shuffle([rd.a, ...shuffle(RIDDLES.filter((x) => x.a !== rd.a).map((x) => x.a)).slice(0, 5)]);
              p = pad(box, opts, (i) => {
                if (opts[i] === rd.a) {
                  step++; sound("ding");
                  if (step >= a.list.length) return finish(k, "🦉✨", "\"Hoo hoo! Well done!\"", "The owl drops something from its nest!");
                  lookNote(`✅ Right! ${a.list.length - step} more...`); draw();
                } else { step = 0; wrongTry(k, "❌ \"Wrong! Hoo hoo! Start again from riddle 1!\""); if ($look()) draw(); }
              });
            };
            draw();
          });
        } }];
      },
      hint(k) { return isDone(k) ? null : ["🦉 Riddle owl", "Read each riddle slowly. Think about each picture: does it fit EVERY part of the riddle?"]; },
    },

    // Find the spot on the map grid
    grid: {
      gen(d) {
        const n = d >= 4 ? 5 : 4;
        const c = rint(0, n - 1), r = rint(1, n);
        const L = "ABCDE";
        const colClue = c === 0 ? "the very FIRST letter of the alphabet" : d >= 3 && c >= 2 ? `the letter that comes TWO after ${L[c - 2]}` : `the letter right after ${L[c - 1]}`;
        const x = rint(1, 9);
        const rowClue = d >= 3 && r % 2 === 0 ? `half of ${r * 2}` : pick([`${r + x} − ${x}`, `${Math.max(0, r - Math.min(r, x))} + ${Math.min(r, x)}`]);
        return { n, c, r, colClue, rowClue, fake: [rint(0, n - 1), rint(1, n)] };
      },
      things(k) {
        const a = k.data;
        const L = "ABCDE";
        return [
          clueThing(k, { icon: "🗺️", label: "Torn map", title: "A torn map", text: () => `<i>"X marks the spot!<br>Column: ${a.colClue}.<br>Row: ${a.rowClue}."</i>` }),
          trick(k, "😈", "Doodle", `A doodle says: "It's at ${L[a.fake[0]]}${a.fake[1]}!" (with a little 😈)`),
          { id: pre(k) + "lock", icon: "🔲", label: "Floor grid", size: 58, click(elx) {
            if (isDone(k)) return say("You already dug up that spot. ✅");
            if (jammed(k)) return shakeObj(elx);
            look("🔲", "The floor grid", "Tap the square to dig there!", (box) => {
              const g = el("div", "puzzle"); g.style.display = "grid"; g.style.gridTemplateColumns = `repeat(${a.n + 1}, 48px)`; g.style.justifyContent = "center";
              const cell = (t, fn) => { const b = el("button", null, t); b.type = "button"; b.style.minWidth = "44px"; b.style.minHeight = "44px"; b.style.fontSize = "16px"; if (fn) b.addEventListener("click", fn); else b.disabled = true; g.appendChild(b); };
              cell("");
              for (let c = 0; c < a.n; c++) cell(L[c]);
              for (let r = 1; r <= a.n; r++) {
                cell(String(r));
                for (let c = 0; c < a.n; c++) cell("·", () => {
                  if (c === a.c && r === a.r) finish(k, "⛏️✨", "You dug it up!", "Something was buried there!");
                  else wrongTry(k, `🦀 You dig at ${L[c]}${r}... a crab pinches you! Nothing here.`);
                });
              }
              box.appendChild(g);
            });
          } },
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        if (!seenClue(k)) return ["🔲 Floor grid", "A torn map tells you where to dig. Search for it!"];
        return ["🔲 Floor grid", "Work out the letter (column, across the top) and the number (row, down the side). Then find where they meet!"];
      },
    },

    // Clock: what time will it be?
    clock: {
      gen(d) {
        const start = rint(1, 12), add = rint(2, 3 + Math.min(6, d));
        const back = d >= 4 && Math.random() < 0.5;
        const hour = back ? ((start - 1 - add + 24) % 12) + 1 : ((start - 1 + add) % 12) + 1;
        return { start, add, back, hour };
      },
      things(k) {
        const a = k.data;
        return [
          { id: pre(k) + "clockface", icon: "🕰️", label: "Clock", size: 50, click() { look(A.clockSVG(a.start, 160), "The clock", "Look at the short red hand!"); } },
          clueThing(k, { icon: "📝", label: "Note", title: "A note", text: () => `<i>"The secret door opens at the time that is <b>${a.add} hours ${a.back ? "BEFORE" : "AFTER"}</b> the time on the clock."</i>` }),
          { id: pre(k) + "lock", icon: "🕛", label: "Time lock", size: 52, click(elx) {
            if (isDone(k)) return say("Tick tock. ✅");
            if (jammed(k)) return shakeObj(elx);
            look("🕛", "The time lock", "Which hour?", (box) => {
              pad(box, range(1, 12).map(String), (i) => {
                if (i + 1 === a.hour) finish(k, "🕰️✨", "BONG!", "The time lock springs open!");
                else wrongTry(k, "❌ Tick... tock... wrong time!");
              }, 6);
            });
          } },
        ];
      },
      hint(k) {
        if (isDone(k)) return null;
        if (!seenClue(k)) return ["🕛 Time lock", "A note says how many hours to count. Find it!"];
        return ["🕛 Time lock", `Read the clock (the short red hand). Then count ${k.data.add} hours ${k.data.back ? "BACKWARDS" : "forward"} on your fingers. After 12 comes 1!`];
      },
    },

    // Lost & Found: find what a friend lost (in a box... or down a DEEP hole full of tunnels!).
    // Give it back, ask how to open the door, and they help: they open it, or they give you the key.
    lost: {
      gen(d, th) {
        const hid = th.helper || th.id;
        const help = th.help || "open";
        if (th.hole) {
          // A deep hole: at every level down there are a few tunnels. Only one goes the right way.
          const depth = Math.min(6, 3 + Math.floor(d / 5));
          const ways = Math.min(4, 3 + Math.floor(d / 10));
          const path = [], options = [];
          for (let i = 0; i < depth; i++) {
            const opts = shuffle(MARKS).slice(0, ways);
            options.push(opts.map((m) => MARKS.indexOf(m)));
            path.push(MARKS.indexOf(pick(opts)));
          }
          return { helper: hid, help, hole: true, path, options, upward: d >= 9 && Math.random() < 0.5 };
        }
        const n = Math.min(10, 5 + Math.floor(d / 2));
        const spots = shuffle(SPOTS).slice(0, n);
        const real = rint(0, n - 1);
        const word = spots[real][1].toUpperCase();
        // The friend remembers a little bit about where it is (harder levels = trickier clue)
        const sameLetter = spots.filter((s) => s[1][0] === spots[real][1][0]).length;
        const clueKind = d >= 6 || sameLetter < 2 ? "letters" : "letter";
        return { helper: hid, help, spots, real, clueKind, word, need: needFor(d) + (d >= 8 ? 1 : 0) };
      },
      things(k) {
        const a = k.data, h = HELPERS[a.helper], item = `lost_${a.helper}`;
        const Name = h.name.replace(/^./, (c) => c.toUpperCase());
        const found = () => {
          setFlag(pre(k) + "found");
          give(item); sound("ding");
          look(h.thing[0], "You found it!", `It's the <b>${h.thing[0]} ${h.thing[1]}</b>! That's what ${h.name} lost! Give it back to ${h.name}.`);
        };
        const things = [];
        let where;
        if (a.hole) {
          const marks = a.path.map((m) => `${MARKS[m][0]} ${MARKS[m][1]}`);
          where = () => `"It fell down the <b>deep hole</b>! I heard it bounce all the way down... ` + (a.upward
            ? `I only remember the bumps from the BOTTOM going UP: ${marks.slice().reverse().join(", then ")}."<br><br>(Careful: that's backwards!)`
            : `First it hit a ${marks.join(", then a ")}."`);
          const stepKey = pre(k) + "step";
          const climb = () => {
            const step = run().flags[stepKey] || 0;
            look("🕳️", step ? `Down, down, down... (${step} of ${a.path.length})` : "A deep, dark hole",
              step ? "You climb down the tunnel. There are more tunnels here! Which way?" : `It's SO deep! There are lots of tunnels. Which one did the ${h.thing[1]} fall down?`,
              (box) => pad(box, a.options[step].map((m) => `${MARKS[m][0]} ${MARKS[m][1]} tunnel`), (i) => {
                if (a.options[step][i] !== a.path[step]) {
                  run().flags[stepKey] = 0; sound("wrong");
                  return look("🪱", "A dead end!", `${pick(["Just a wiggly worm in here. 🪱", "Only spiderwebs... 🕸️", "It's a dead end! Bonk! 🤕", "A sleepy mole says: \"Go away!\" 😴"])}<br><br>You climb ALL the way back up to the top. Try again!`);
                }
                run().flags[stepKey] = step + 1;
                if (step + 1 >= a.path.length) { run().flags[stepKey] = 0; return found(); }
                climb();
              }, 2));
          };
          things.push({ id: pre(k) + "hole", icon: "🕳️", label: "Deep hole", size: 60, click() {
            if (isDone(k) || flag(pre(k) + "found")) return say("You already got it out of the hole. 🕳️");
            climb();
          } });
        } else {
          where = () => `"I think I left it in ` + (a.clueKind === "letter"
            ? `something that starts with the letter <b>${a.word[0]}</b>...`
            : `something with <b>${a.word.length}</b> letters in its name, and the last letter is <b>${a.word[a.word.length - 1]}</b>...`) + `"`;
          const nothing = ["Nothing in here.", "Just dust... achoo! 🤧", "Nope, not here.", "You find a crumb. Not it!", "Empty!", "Hmm... nothing. Did you look everywhere?"];
          a.spots.forEach(([icon, label], i) => things.push({
            id: `${pre(k)}spot${i}`, icon, label, size: 44,
            click() {
              if (isDone(k) || flag(pre(k) + "found")) return say(pick(["Nothing else in here.", "You already found it!"]));
              if (i !== a.real) return say(pick(nothing) + "  🔍");
              if (!searchAgain(pre(k) + "spot", a.need, ["Hmm... you feel something... no, it's nothing.", "You dig deeper... still nothing?", "Almost... keep looking!"])) return;
              found();
            },
          }));
        }
        // After you give it back, you can ask: "Do you know how to open the door?"
        const askButton = (box) => pad(box, ["🙋 Ask: Do you know how to open the door?"], () => {
          setFlag(pre(k) + "done");
          const key = a.help === "key";
          if (key) give("friendkey");
          const chat = `<span class="chat"><span class="bubble me">🙋 Do you know how to open the door?</span>` +
            `<span class="bubble them"><span class="who">${h.icon}</span>${key ? "Oh, I have the key! Here you go!" : "Oh, I know it! Watch this!"}</span>` +
            `<span class="after">${key ? `You got the <b>🗝️ friend's key</b>! Hold it and click the door.` : `${Name} wiggles the lock and... CLICK! The door is open! 🚪✨`}</span></span>`;
          look(`🙋💬${h.icon}`, `You ask ${h.name}...`, chat);
          setTimeout(() => sound(key ? "ding" : "creak"), 1800);
        });
        things.push({
          id: pre(k) + "helper", icon: h.icon, label: h.name.replace(/^the /, "").replace(/^./, (c) => c.toUpperCase()), size: 56,
          click() {
            if (isDone(k)) return say(`${h.icon} ${h.bye}`);
            if (A.has(item)) { takeAway(item); setFlag(pre(k) + "given"); }
            if (flag(pre(k) + "given")) return look(`${h.icon}${h.thing[0]}💕`, "Thank you!", `${h.thanks}<br><br>${Name} is SO happy! Maybe you can ask for help now...`, askButton);
            look(h.icon, Name, `${h.sad}<br><br>${where()}<br><br>Can you find it?`);
          },
        });
        return things;
      },
      hint(k) {
        if (isDone(k)) return null;
        const h = HELPERS[k.data.helper];
        if (flag(pre(k) + "given")) return [`${h.icon} ${h.name}`, `Click ${h.name} and ask how to open the door!`];
        if (A.has(`lost_${k.data.helper}`)) return [`${h.icon} ${h.name}`, `You found it! Click ${h.name} to give it back.`];
        if (k.data.hole) return [`🕳️ Deep hole`, `Click ${h.name} to hear what it bumped into on the way down. Pick the tunnels in that order.${k.data.upward ? " Remember: the friend told it from the BOTTOM up, so start with the LAST one!" : ""}`];
        return [`${h.icon} ${h.name}`, `Click ${h.name} to hear where it might be. Then look in every place that fits. Some places need more than one look!`];
      },
    },
  };
  // The friends who help you (one for each place), and what they lost
  const HELPERS = {
    pirate: { icon: "🦜", name: "Polly the parrot", thing: ["🍪", "cracker"], sad: "\"SQUAWK! Polly lost her cracker! Polly is SO hungry!\"", thanks: "\"SQUAWK! CRACKER! Crunch crunch! Thank you, matey!\"", bye: "\"SQUAWK! Bye bye, matey!\"" },
    frozen: { icon: "🐧", name: "the little penguin", thing: ["🧣", "scarf"], sad: "\"Brrr! I lost my warm scarf and I'm SO cold!\"", thanks: "\"My scarf! Toasty warm! Thank you!\"", bye: "\"Waddle waddle! Bye!\"" },
    jungle: { icon: "🐒", name: "the baby monkey", thing: ["🪀", "yo-yo"], sad: "\"Ooh ooh... I lost my yo-yo! It was my favorite!\"", thanks: "\"OOH OOH AH AH! My yo-yo! Thank you!\"", bye: "\"Ooh ooh! Bye!\"" },
    ocean: { icon: "🐙", name: "the octopus", thing: ["👓", "glasses"], sad: "\"I lost my glasses! I can't see ANYTHING! Is that you or a fish?\"", thanks: "\"My glasses! Now I can see you! Thank you, thank you, thank you (I have 8 arms to hug you with)!\"", bye: "\"Blub blub! Bye!\"" },
    space: { icon: "👽", name: "the little alien", thing: ["🧦", "space sock"], sad: "\"Bleep! I lost my space sock! My foot is cold! Bloop!\"", thanks: "\"BLEEP BLOOP! My sock! Earth kids are the best!\"", bye: "\"Bleep bloop! Bye, Earth kid!\"" },
    dragon: { icon: "🐲", name: "the baby dragon", thing: ["🧸", "teddy bear"], sad: "\"Waaah! I lost my teddy! I can't sleep without my teddy!\" *a little puff of smoke*", thanks: "\"TEDDY! Thank you!\" The baby dragon hugs you. It's very warm!", bye: "\"Rawr! Bye!\"" },
    mansion: { icon: "👻", name: "the friendly ghost", thing: ["🎈", "balloon"], sad: "\"Booo-hoo... I lost my balloon! Can you find it?\"", thanks: "\"My balloon! I'm so happy I could BOO!\"", bye: "\"Boo! ...I mean, bye!\"" },
    haunted: { icon: "👻", name: "the little ghost", thing: ["🎀", "bow"], sad: "\"Ooooh... I lost my pretty bow! Now nobody knows I'm a fancy ghost!\"", thanks: "\"My bow! Now I'm the fanciest ghost! Thank yooooou!\"", bye: "\"Ooooh, bye bye!\"" },
    wizard: { icon: "🦉", name: "the wizard's owl", thing: ["📜", "magic letter"], sad: "\"Hoo hoo... I lost the wizard's letter! He'll be so grumpy!\"", thanks: "\"Hoo hoo! The letter! Thank you! Now let me open that door...\"", bye: "\"Hoo hoo! Bye!\"" },
  };
  for (const [tid, h] of Object.entries(HELPERS)) A.ITEMS[`lost_${tid}`] = { icon: h.thing[0], name: h.thing[1] };
  A.ITEMS.friendkey = { icon: "🗝️", name: "friend's key" };
  // Things inside the tunnels of the deep hole
  const MARKS = [["🍄", "mushroom"], ["💎", "crystal"], ["🦴", "bone"], ["🐌", "snail"], ["🪨", "rock"], ["🐜", "ant"], ["💧", "drip"], ["🌿", "root"], ["🐸", "frog"], ["🔥", "torch"]];
  // Places where lost things can hide
  const SPOTS = [["📦", "Box"], ["🧺", "Basket"], ["🪣", "Bucket"], ["🛏️", "Bed"], ["🗄️", "Drawer"], ["🪴", "Plant"], ["👢", "Boot"], ["🎁", "Present"],
    ["🛢️", "Barrel"], ["🧳", "Suitcase"], ["🪑", "Chair"], ["📚", "Books"], ["🏺", "Vase"], ["🧥", "Coat"], ["🗑️", "Bin"], ["🎒", "Backpack"], ["🛋️", "Sofa"], ["🪞", "Mirror"]];
  const BRIDGE_RULES = {
    even: { text: "EVEN numbers (2, 4, 6, 8...)", test: (n) => n % 2 === 0 },
    odd: { text: "ODD numbers (1, 3, 5, 7...)", test: (n) => n % 2 === 1 },
    five: { text: "numbers in the 5 times table (5, 10, 15...)", test: (n) => n % 5 === 0 },
    ten: { text: "numbers in the 10 times table (10, 20, 30...)", test: (n) => n % 10 === 0 },
    three: { text: "numbers in the 3 times table (3, 6, 9...)", test: (n) => n % 3 === 0 },
    four: { text: "numbers in the 4 times table (4, 8, 12...)", test: (n) => n % 4 === 0 },
    seven: { text: "numbers with a 7 in them (7, 17, 27, 70...)", test: (n) => String(n).includes("7") },
  };
  const KIT_IDS = Object.keys(KITS).filter((id) => id !== "lost");
  // Some Endless levels are Lost & Found levels: no keys, just find what a friend lost and they open the door
  const lostLevel = (level) => level > 10 && level % 3 === 0;
  const $look = () => !document.getElementById("lookScreen").hidden;

  // ================= The levels =================
  const STORY = {
    5: { theme: "pirate", rooms: [
      { name: "The Captain's Cabin", kits: ["backwards", "story"], art: "🧭🌀🏴‍☠️", title: "Level 5: WHOOSH!", text: "In the treasure you found a <b>magic compass</b>. It spins and spins... WHOOSH! You and Lily land on a pirate ship in the middle of the ocean! The captain's cabin door is locked tight. Every room has a door that needs <b>all</b> the things you find in that room." },
      { name: "The Cargo Hold", kits: ["nextNumber", "count"], art: "📦🐀🕯️", title: "The Cargo Hold", text: "Down the ladder... it's dark and smells like old fish. Barrels and boxes everywhere!" },
      { name: "The Ship's Deck", kits: ["signal", "coins"], art: "🚩🌊☀️", title: "The Ship's Deck", text: "Fresh air! The sails flap in the wind. To steer the ship home, you need to open the captain's wheel." },
    ] },
    6: { theme: "frozen", rooms: [
      { name: "The Frozen Hall", kits: ["sortBlocks", "tally"], art: "🧭❄️🏰", title: "Level 6: BRRR!", text: "The compass spins again... WHOOSH! Now you're in an ICE CASTLE! Everything is frozen: the floor, the walls, even the doors." },
      { name: "The Snow Queen's Throne", kits: ["picPattern", "riddles"], art: "👸❄️🪑", title: "The Snow Queen's Throne", text: "A big icy throne... but nobody is sitting on it. The Snow Queen loves puzzles!" },
      { name: "The Ice Bridge", kits: ["bridge", "clock"], art: "🌉🧊💦", title: "The Ice Bridge", text: "A bridge of floating ice stones over freezing water. Don't fall in!" },
    ] },
    7: { theme: "jungle", rooms: [
      { name: "The Vine Bridge", kits: ["story", "count"], art: "🧭🌴🐒", title: "Level 7: Into the jungle!", text: "WHOOSH! Hot and sticky! You're in a jungle, in front of an ancient temple. Monkeys are laughing in the trees." },
      { name: "The Snake Temple", kits: ["logic", "sumPick"], art: "🐍🏛️🔥", title: "The Snake Temple", text: "Stone snakes on every wall. Hissss... the temple is full of traps!" },
      { name: "The Golden Idol Room", kits: ["memory", "grid"], art: "🗿✨💎", title: "The Golden Idol Room", text: "A golden idol with glowing eyes stares at you. Take what you need and get out!" },
    ] },
    8: { theme: "ocean", rooms: [
      { name: "The Coral Garden", kits: ["count", "nextNumber", "backwards"], art: "🧭🌊🐠", title: "Level 8: Splash!", text: "WHOOSH! SPLASH! You're underwater, but you can breathe! A magic bubble around your head. In front of you is a palace made of coral." },
      { name: "The Sunken Library", kits: ["tally", "riddles"], art: "📚🫧🐙", title: "The Sunken Library", text: "Books float in the water like fish. An octopus is reading three at once." },
      { name: "The Mermaid's Throne", kits: ["grid", "picPattern", "coins"], art: "🧜‍♀️👑🐚", title: "The Mermaid's Throne", text: "The mermaid queen's throne room. Her crown is missing... and so is the way out." },
    ] },
    9: { theme: "space", rooms: [
      { name: "The Control Room", kits: ["corners", "backwards", "story"], art: "🧭🚀🌌", title: "Level 9: 3... 2... 1...", text: "WHOOSH! You're floating! You're on a SPACE STATION far above the Earth! Buttons and screens beep everywhere." },
      { name: "The Robot Lab", kits: ["sumPick", "sortBlocks", "count"], art: "🤖🔧⚡", title: "The Robot Lab", text: "Robots everywhere, but they're all asleep. BEEP... boop... zzz..." },
      { name: "The Escape Pod", kits: ["latin", "signal", "clock"], art: "🛸🌍✨", title: "The Escape Pod", text: "A little round escape pod! It can fly you home... if you can turn it on." },
    ] },
    10: { theme: "dragon", rooms: [
      { name: "The Dragon's Gate", kits: ["logic", "bridge", "nextNumber"], art: "🧭🏰🐉", title: "Level 10: The Dragon's Castle", text: "WHOOSH! A giant castle on a mountain. Smoke comes out of the tower... is that a DRAGON?! The compass says the way home is inside." },
      { name: "The Treasure Hoard", kits: ["coins", "story", "tally"], art: "💰👑💎", title: "The Treasure Hoard", text: "Mountains of gold! This is where the dragon sleeps... shhh, don't wake it up!" },
      { name: "The Dragon's Nest", kits: ["riddles", "memory", "latin"], art: "🐉🥚🔥", title: "The Dragon's Nest", text: "A HUGE dragon opens one eye. \"Who dares to enter my nest?\" Solve everything to get home!" },
    ] },
  };
  const FINAL_STORY = 10;
  const diffOf = (level) => level - 3; // Level 5 starts at 2, and it keeps going up forever
  const kitsPerRoom = (level) => (level <= 7 ? 2 : 3);
  const endlessTheme = (level) => ENDLESS_THEMES[(level - 11) % ENDLESS_THEMES.length];

  // New answers for a level (all the rooms, all the puzzles)
  function answers(level) {
    const d = diffOf(level);
    let plan;
    if (STORY[level]) plan = STORY[level].rooms.map((r) => ({ theme: STORY[level].theme, ...r }));
    else {
      const theme = endlessTheme(level);
      const names = shuffle(THEMES[theme].rooms).slice(0, 3);
      const friends = [theme, ...shuffle(Object.keys(HELPERS).filter((id) => id !== theme))]; // a different friend in each room
      const holes = shuffle([true, true, false]); // most lost things fell down a deep hole
      const helps = shuffle(["open", "key", pick(["open", "key"])]); // a friend opens the door, or gives you the key
      let pool = shuffle(KIT_IDS);
      plan = names.map((name, i) => {
        if (pool.length < kitsPerRoom(level)) pool = shuffle(KIT_IDS);
        const kits = lostLevel(level) ? ["lost"] : pool.splice(0, kitsPerRoom(level));
        if (lostLevel(level)) {
          const h = HELPERS[friends[i]];
          return { theme, name, kits, helper: friends[i], hole: holes[i], help: helps[i], art: `${h.icon}${h.thing[0]}❓`, title: i === 0 ? `Level ${level}: Lost & Found!` : name,
            text: (i === 0 ? `WHOOSH! The compass takes you to a <b>${THEMES[theme].name}</b>. This time every room has a friend who lost something, maybe even down a DEEP hole full of tunnels! Find it, give it back, and ask them how to open the door. They might open it for you, or they might have the key!<br><br>` : "") + `${h.icon} ${h.name.replace(/^./, (c) => c.toUpperCase())} looks very sad. Maybe you can help?` };
        }
        return { theme, name, kits, art: `${THEMES[theme].icon}🧭`, title: i === 0 ? `Level ${level}: Endless Adventure!` : name,
          text: i === 0 ? `The magic compass spins and spins... WHOOSH! It takes you to a <b>${THEMES[theme].name}</b>! Every level from now on is NEW, and harder. How far can you go?` : `You go deeper into the ${THEMES[theme].name}...` };
      });
    }
    const rooms = plan.map((r, ri) => {
      const th = THEMES[r.theme];
      const rewards = shuffle(range(0, th.rewards.length - 1));
      return {
        theme: r.theme, name: r.name, art: r.art, title: r.title, text: r.text,
        kits: r.kits.map((kind, i) => ({ kind, id: `r${ri}k${i}`, d: d + ri * 0.5, reward: `${r.theme}${rewards[i]}`, data: KITS[kind].gen(d + Math.floor(ri / 2), { ...th, id: r.theme, helper: r.helper, hole: r.hole, help: r.help }) })),
        decor: shuffle(range(0, th.decor.length - 1)).slice(0, 2),
        layout: shuffle(range(0, SLOTS.length - 1)),
      };
    });
    return { rooms };
  }
  // Where things go in the room (x %, y %)
  const SLOTS = [[12, 70], [26, 38], [38, 76], [50, 30], [62, 70], [74, 36], [20, 16], [56, 52], [80, 74], [36, 54], [68, 14], [8, 40], [46, 88]];

  // Build the room you're in now
  const cache = {};
  function room(r) {
    const key = `${r.level}_${r.room}_${r.ans.rooms[r.room].layout.join("")}`;
    if (cache.key === key) return cache.room;
    const R = r.ans.rooms[r.room];
    const th = { ...THEMES[R.theme], id: R.theme };
    const things = [];
    R.kits.forEach((k) => KITS[k.kind].things(k, th).forEach((t) => things.push(t)));
    R.decor.forEach((i) => { const [icon, label, text] = th.decor[i]; things.push({ id: "decor" + i, icon, label, size: 40, click() { say(text); } }); });
    things.forEach((t, i) => { const s = SLOTS[R.layout[i % SLOTS.length]]; t.x = s[0]; t.y = s[1]; });
    const pfx = `door${r.room}_`;
    const needs = R.kits.map((k) => (k.kind !== "lost" ? k.reward : k.data.help === "key" ? "friendkey" : null)).filter(Boolean);
    const friends = R.kits.filter((k) => k.kind === "lost" && k.data.help !== "key"); // friends who open the door for you
    const friendsLeft = () => friends.filter((k) => !isDone(k));
    const missing = () => needs.filter((id) => !flag(pfx + id));
    things.push({ id: "door", icon: "🚪", label: needs.length ? `Door (${needs.map((id) => A.ITEMS[id].icon).join("")})` : "Door", x: 92, y: 44, size: 72, click(elx) {
      const h = held();
      if (h && needs.includes(h) && !flag(pfx + h)) {
        takeAway(h); setFlag(pfx + h); sound("ding");
        const left = missing();
        if (left.length) return say(`Click! You put the ${A.ITEMS[h].icon} ${A.ITEMS[h].name} in the door. It still needs: ${left.map((id) => A.ITEMS[id].icon).join(" ")}`);
      }
      if (!missing().length && !friendsLeft().length) { sound("creak"); return A.nextRoom(); }
      if (!missing().length) { shakeObj(elx); return say(`The door is stuck! It won't open... Maybe ${friendsLeft().map((k) => HELPERS[k.data.helper].icon + " " + HELPERS[k.data.helper].name).join(" and ")} can help you, if you help them first.`); }
      shakeObj(elx);
      say(`The door is locked tight. It has holes for: ${missing().map((id) => A.ITEMS[id].icon + " " + A.ITEMS[id].name).join(", ")}. Find them, hold them, and click the door!`);
    } });
    const out = {
      name: R.name, mood: th.mood, style: th.style,
      intro: { art: R.art, title: R.title, text: R.text },
      things,
      hint() {
        const list = R.kits.map((k) => KITS[k.kind].hint(k, th)).filter(Boolean);
        const inBag = needs.filter((id) => A.has(id));
        if (inBag.length) list.push(["🚪 The door", `Hold the ${inBag.map((id) => A.ITEMS[id].icon).join(" ")} (click it in your bag) and click the door!`]);
        return list.length ? list : "Hold each thing you found and click the door!";
      },
    };
    cache.key = key; cache.room = out;
    return out;
  }

  // ---------- Level names, endings and surprises ----------
  function info(level) {
    if (STORY[level]) {
      const th = THEMES[STORY[level].theme];
      return { icon: `${th.icon}🧭`, name: `Level ${level} ${th.label}`, rooms: `3 rooms: ${STORY[level].rooms.map((r) => r.name.replace(/^The /, "the ")).join(", ")}` };
    }
    const th = THEMES[endlessTheme(level)];
    if (lostLevel(level)) return { icon: `${th.icon}❓`, name: `Level ${level} ❓ Lost & Found: ${th.name}`, rooms: "Find what each friend lost (some fell down deep holes!), and they help you open the door." };
    return { icon: `${th.icon}♾️`, name: `Level ${level} ♾️ Endless: ${th.name}`, rooms: `3 brand new rooms, ${kitsPerRoom(level)} puzzles in each. Harder every level!` };
  }
  function ending(level) {
    const E = {
      5: { art: "🏴‍☠️🧭✨", title: "You escaped Level 5!", text: "You turn the ship's wheel... and the magic compass glows! WHOOSH! Everything goes white and cold..." },
      6: { art: "❄️🧭✨", title: "You escaped Level 6!", text: "You made it across the ice! The Snow Queen waves goodbye. The compass spins... WHOOSH! You smell flowers and hear monkeys..." },
      7: { art: "🗿🧭✨", title: "You escaped Level 7!", text: "The temple starts to rumble! You run out just in time! The compass spins... and you fall into the sea! SPLASH!" },
      8: { art: "🧜‍♀️🧭✨", title: "You escaped Level 8!", text: "The mermaid queen gets her crown back and gives you a big hug. \"Thank you!\" The compass spins... up, up, UP... into SPACE!" },
      9: { art: "🚀🧭✨", title: "You escaped Level 9!", text: "The escape pod zooms off! But the compass glows red... it's pulling you to a castle on a mountain. A castle with SMOKE..." },
      10: { art: "🐉💕🏠", title: "YOU BEAT THE DRAGON'S CASTLE!", text: "The dragon smiles. \"You're the smartest kids I've ever met!\" Her baby dragon hatches from the egg and licks your face! 🐣🐉 The dragon flies you and Lily all the way home. 🏠<br><br>But the magic compass is still spinning... <b>The Endless Adventure begins!</b> ♾️" },
    };
    if (E[level]) return E[level];
    const th = THEMES[endlessTheme(level)];
    return { art: `${th.icon}🏆`, title: `You escaped Level ${level}!`, text: `Amazing! You escaped the ${th.name}! The compass spins again... where will it take you next? Every level gets HARDER! 💪` };
  }
  function scare(mood) {
    const th = Object.values(THEMES).find((t) => t.mood === mood && t.scares);
    return th ? pick(th.scares) : null;
  }
  const moodLabels = Object.fromEntries(Object.values(THEMES).map((t) => [t.mood, t.label]));

  return { answers, room, info, ending, scare, moodLabels, FINAL_STORY, roomCount: (level) => (STORY[level] ? STORY[level].rooms.length : 3), KITS, THEMES, RIDDLES };
};
