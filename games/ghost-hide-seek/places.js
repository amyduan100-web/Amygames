// Ghost Hide & Seek: the places.
// Every place is a whole room (like the inside of a box): front, right, back and left walls,
// plus "up" (the ceiling or the sky) and "down" (the floor or the ground).
// Each side is drawn on a 900 × 540 picture.
(function () {
  "use strict";
  const W = 900, H = 540;
  const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const circ = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const ell = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  const dome = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.closePath(); c.fill(); };
  function poly(c, pts, col) {
    c.fillStyle = col; c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath(); c.fill();
  }
  function star(c, x, y, r, col) {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.45 : r;
      p.push([x + Math.cos(a) * d, y + Math.sin(a) * d]);
    }
    poly(c, p, col);
  }
  function line(c, pts, w, col) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  function web(c, ox, oy, dx, dy, size) { // a cobweb in a corner
    c.strokeStyle = "#8c80a8"; c.lineWidth = 1.5; c.beginPath();
    for (let a = 0; a <= 4; a++) { const ang = (a / 4) * (Math.PI / 2); c.moveTo(ox, oy); c.lineTo(ox + dx * Math.cos(ang) * size, oy + dy * Math.sin(ang) * size); }
    for (const r of [0.35, 0.65, 0.95]) for (let a = 0; a < 4; a++) {
      const a1 = (a / 4) * (Math.PI / 2), a2 = ((a + 1) / 4) * (Math.PI / 2);
      c.moveTo(ox + dx * Math.cos(a1) * size * r, oy + dy * Math.sin(a1) * size * r);
      c.lineTo(ox + dx * Math.cos(a2) * size * r, oy + dy * Math.sin(a2) * size * r);
    }
    c.stroke();
  }
  function bat(c, x, y, s, col) {
    poly(c, [[x, y], [x - 12 * s, y - 8 * s], [x - 22 * s, y - 2 * s], [x - 16 * s, y + 2 * s], [x - 8 * s, y + 6 * s]], col);
    poly(c, [[x, y], [x + 12 * s, y - 8 * s], [x + 22 * s, y - 2 * s], [x + 16 * s, y + 2 * s], [x + 8 * s, y + 6 * s]], col);
    circ(c, x, y + 1, 5 * s, col);
  }
  // Numbers that look random but are the same every time (so the pictures never change)
  function seeded(seed) { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  // ---------------- Toy Room ----------------
  function toyWall(c) {
    rect(c, 0, 0, W, 380, "#ffc9de");
    for (let x = 40; x < W; x += 100) rect(c, x, 0, 40, 380, "#ffb3cf");
    rect(c, 0, 380, W, 160, "#c98b55");
    for (let y = 420; y < H; y += 40) rect(c, 0, y, W, 3, "#b77a46");
  }
  const toy = {
    name: "Toy Room", icon: "🧸", upName: "Ceiling", downName: "Floor",
    front(c) {
      toyWall(c);
      rect(c, 70, 50, 210, 160, "#ffffff"); rect(c, 84, 64, 182, 132, "#9fd8ff");
      rect(c, 170, 64, 10, 132, "#ffffff"); rect(c, 84, 125, 182, 10, "#ffffff");
      rect(c, 680, 50, 160, 110, "#7ed9a0"); star(c, 760, 105, 34, "#ffd257");
      rect(c, 330, 110, 170, 270, "#8b5a2b");
      const books = ["#ff6b6b", "#4f8cf0", "#ffd257", "#5cc46a", "#a77bff", "#ff9a52"];
      for (let i = 0; i < 3; i++) {
        const y = 124 + i * 84;
        rect(c, 344, y, 142, 70, "#6b4220");
        let x = 350;
        for (let b = 0; b < 5; b++) {
          const w = [16, 20, 14, 22, 18][(b + i) % 5], h = [60, 52, 64, 56, 48][(b * 2 + i) % 5];
          rect(c, x, y + 70 - h, w, h, books[(b + i * 2) % books.length]); x += w + 4;
        }
      }
      ell(c, 450, 468, 215, 58, "#4f8cf0"); ell(c, 450, 468, 185, 46, "#6fa8ff");
      rect(c, 560, 180, 36, 210, "#7b4fd6");
      rect(c, 596, 280, 264, 100, "#a77bff"); rect(c, 596, 255, 264, 60, "#c9a8ff");
      ell(c, 652, 258, 44, 20, "#ffffff");
      rect(c, 604, 380, 14, 22, "#7b4fd6"); rect(c, 840, 380, 14, 22, "#7b4fd6");
      rect(c, 70, 290, 180, 110, "#ffd257"); rect(c, 70, 290, 180, 18, "#ff6b6b"); star(c, 160, 356, 24, "#ff6b6b");
      circ(c, 300, 296, 42, "#5cc46a"); poly(c, [[278, 330], [322, 330], [316, 384], [284, 384]], "#ff9a52");
      circ(c, 770, 478, 32, "#ff4f4f"); ell(c, 770, 478, 32, 6, "#ffffff");
    },
    right(c) {
      toyWall(c);
      // door
      rect(c, 90, 150, 150, 230, "#ffffff"); rect(c, 104, 164, 122, 98, "#ffe3ee"); rect(c, 104, 272, 122, 98, "#ffe3ee"); circ(c, 214, 270, 8, "#ffd257");
      // clock
      circ(c, 420, 110, 48, "#ffffff"); circ(c, 420, 110, 40, "#fff6e0"); rect(c, 418, 80, 4, 32, "#2a1f3d"); rect(c, 420, 108, 24, 4, "#2a1f3d");
      // dresser
      rect(c, 330, 230, 220, 150, "#7ed9a0");
      for (const y of [244, 289, 334]) { rect(c, 345, y, 190, 36, "#a8f0d0"); circ(c, 440, y + 18, 5, "#ffffff"); }
      // teddy bear
      circ(c, 622, 232, 15, "#8b5a2b"); circ(c, 678, 232, 15, "#8b5a2b");
      circ(c, 650, 330, 50, "#8b5a2b"); circ(c, 650, 262, 38, "#8b5a2b");
      ell(c, 650, 342, 28, 32, "#c98b55"); ell(c, 650, 274, 14, 10, "#c98b55");
      circ(c, 636, 254, 4, "#2a1f3d"); circ(c, 664, 254, 4, "#2a1f3d"); circ(c, 650, 270, 4, "#2a1f3d");
      // blocks and a rug
      ell(c, 300, 480, 150, 40, "#ff8fc7");
      rect(c, 740, 420, 60, 60, "#ff6b6b"); rect(c, 800, 420, 60, 60, "#4f8cf0"); rect(c, 770, 360, 60, 60, "#ffd257");
    },
    back(c) {
      toyWall(c);
      // closet
      rect(c, 70, 110, 260, 270, "#a77bff"); rect(c, 84, 124, 112, 246, "#c9a8ff"); rect(c, 204, 124, 112, 246, "#c9a8ff");
      circ(c, 188, 250, 6, "#ffd257"); circ(c, 212, 250, 6, "#ffd257");
      // rainbow painting
      rect(c, 400, 70, 200, 130, "#ffffff");
      [["#ff4f4f", 80], ["#ff9a52", 66], ["#ffd257", 52], ["#5cc46a", 38], ["#4f8cf0", 24], ["#ffffff", 12]].forEach(([col, r]) => dome(c, 500, 190, r, col));
      // desk and lamp
      rect(c, 620, 260, 240, 24, "#ffd257"); rect(c, 632, 284, 18, 96, "#ff9a52"); rect(c, 830, 284, 18, 96, "#ff9a52");
      rect(c, 650, 228, 80, 32, "#ff6b6b");
      rect(c, 800, 200, 8, 60, "#4f8cf0"); poly(c, [[778, 202], [830, 202], [818, 168], [790, 168]], "#4f8cf0");
      // beanbag
      ell(c, 450, 452, 115, 72, "#6fa8ff");
    },
    left(c) {
      toyWall(c);
      // big window with curtains
      rect(c, 300, 60, 300, 200, "#ffffff"); rect(c, 314, 74, 272, 172, "#9fd8ff");
      ell(c, 400, 140, 44, 16, "#ffffff"); ell(c, 500, 190, 36, 14, "#ffffff");
      rect(c, 240, 44, 420, 10, "#8b5a2b"); rect(c, 258, 54, 64, 260, "#ff8fc7"); rect(c, 578, 54, 64, 260, "#ff8fc7");
      // dollhouse
      rect(c, 60, 240, 170, 140, "#fff6e0"); poly(c, [[48, 242], [145, 170], [242, 242]], "#ff6b6b");
      rect(c, 80, 270, 40, 40, "#9fd8ff"); rect(c, 170, 270, 40, 40, "#9fd8ff"); rect(c, 125, 320, 40, 60, "#a77bff");
      // toy rocket
      rect(c, 720, 200, 60, 150, "#ffffff"); poly(c, [[720, 200], [780, 200], [750, 140]], "#ff4f4f");
      poly(c, [[720, 300], [698, 362], [720, 350]], "#ff4f4f"); poly(c, [[780, 300], [802, 362], [780, 350]], "#ff4f4f");
      circ(c, 750, 250, 16, "#9fd8ff");
      // toy car
      rect(c, 425, 418, 70, 30, "#ff4f4f"); rect(c, 400, 440, 120, 40, "#ff4f4f");
      circ(c, 425, 484, 14, "#2a1f3d"); circ(c, 495, 484, 14, "#2a1f3d");
    },
    up(c) { // the ceiling
      rect(c, 0, 0, W, H, "#ffd6e6");
      rect(c, 0, 0, W, 22, "#ffb3cf"); rect(c, 0, H - 22, W, 22, "#ffb3cf"); rect(c, 0, 0, 22, H, "#ffb3cf"); rect(c, W - 22, 0, 22, H, "#ffb3cf");
      circ(c, 450, 270, 92, "#fff3c4"); circ(c, 450, 270, 52, "#ffffff");
      circ(c, 190, 150, 44, "#fff3c4"); circ(c, 208, 138, 40, "#ffd6e6"); // moon sticker
      const r = seeded(7);
      for (let i = 0; i < 16; i++) {
        const x = 60 + r() * 780, y = 50 + r() * 440;
        if (Math.hypot(x - 450, y - 270) > 120 && Math.hypot(x - 190, y - 150) > 60) star(c, x, y, 12 + r() * 8, "#ffe14d");
      }
      rect(c, 640, 360, 170, 110, "#c9a8ff"); rect(c, 652, 372, 146, 86, "#a77bff"); // a ceiling poster
    },
    down(c) { // the floor
      rect(c, 0, 0, W, H, "#c98b55");
      for (let y = 45; y < H; y += 45) rect(c, 0, y, W, 3, "#b77a46");
      for (let y = 0, i = 0; y < H; y += 45, i++) for (let x = (i % 2) * 150; x < W; x += 300) rect(c, x, y, 3, 45, "#b77a46");
      ell(c, 450, 280, 245, 160, "#4f8cf0"); ell(c, 450, 280, 205, 130, "#6fa8ff");
      [["#ff6b6b", 50, 50], ["#ffd257", 135, 50], ["#5cc46a", 50, 135], ["#4f8cf0", 135, 135]].forEach(([col, x, y]) => rect(c, x, y, 85, 85, col));
      circ(c, 780, 110, 36, "#ff4f4f"); ell(c, 780, 110, 36, 7, "#ffffff");
      rect(c, 690, 400, 100, 70, "#a77bff"); rect(c, 738, 400, 4, 70, "#7b4fd6");
      rect(c, 120, 410, 56, 56, "#ffd257"); rect(c, 190, 440, 56, 56, "#ff6b6b");
    },
  };

  // ---------------- Garden ----------------
  function gardenSides(c) {
    rect(c, 0, 0, W, 320, "#a8dcff");
    ell(c, 200, 80, 70, 26, "#ffffff"); ell(c, 245, 62, 44, 26, "#ffffff");
    ell(c, 640, 110, 85, 28, "#ffffff"); ell(c, 680, 92, 46, 24, "#ffffff");
    ell(c, 230, 340, 340, 95, "#8fd17a"); ell(c, 740, 340, 300, 80, "#8fd17a");
    rect(c, 0, 320, W, 220, "#5cb85c");
  }
  const garden = {
    name: "Garden", icon: "🌷", upName: "Sky", downName: "Ground",
    front(c) {
      gardenSides(c);
      circ(c, 800, 80, 55, "#ffe14d");
      rect(c, 420, 190, 170, 140, "#e85d5d"); poly(c, [[400, 195], [505, 120], [610, 195]], "#8a3b3b");
      rect(c, 485, 255, 42, 75, "#ffffff"); rect(c, 440, 215, 30, 30, "#a8dcff");
      rect(c, 112, 190, 46, 170, "#8b5a2b");
      circ(c, 135, 140, 80, "#2f8f46"); circ(c, 72, 190, 48, "#2f8f46"); circ(c, 198, 185, 52, "#2f8f46");
      ell(c, 660, 455, 165, 55, "#4fa3e0");
      circ(c, 320, 430, 48, "#ff8fc7"); circ(c, 372, 448, 40, "#ff8fc7");
      circ(c, 830, 340, 44, "#b48cff"); circ(c, 872, 372, 36, "#b48cff");
      ell(c, 60, 480, 48, 28, "#b0b0b0"); ell(c, 112, 502, 30, 18, "#b0b0b0");
      circ(c, 500, 420, 34, "#ff9a3c"); rect(c, 496, 380, 8, 12, "#2f8f46");
    },
    right(c) {
      gardenSides(c);
      // white fence
      rect(c, 0, 280, W, 12, "#ffffff"); rect(c, 0, 330, W, 12, "#ffffff");
      for (let x = 0; x < W; x += 40) { rect(c, x + 6, 260, 26, 110, "#ffffff"); poly(c, [[x + 6, 260], [x + 32, 260], [x + 19, 246]], "#ffffff"); }
      // apple tree
      rect(c, 660, 190, 40, 200, "#8b5a2b"); circ(c, 680, 150, 92, "#2f8f46");
      for (const [x, y] of [[640, 120], [710, 140], [670, 190], [730, 100], [620, 170]]) circ(c, x, y, 10, "#ff3b3b");
      // vegetable patch
      rect(c, 100, 400, 340, 110, "#8b5a2b");
      for (let i = 0; i < 3; i++) {
        rect(c, 100, 418 + i * 32, 340, 8, "#6b4220");
        for (let x = 120; x < 430; x += 36) poly(c, [[x - 7, 418 + i * 32], [x + 7, 418 + i * 32], [x, 400 + i * 32]], "#5cc46a");
      }
      // birdhouse
      rect(c, 470, 220, 12, 150, "#8b5a2b"); rect(c, 446, 180, 60, 50, "#ffd257");
      poly(c, [[440, 182], [476, 150], [512, 182]], "#e85d5d"); circ(c, 476, 205, 8, "#2a1f3d");
    },
    back(c) {
      gardenSides(c);
      // big hedge with an arch
      rect(c, 0, 200, W, 170, "#2f8f46");
      rect(c, 370, 280, 160, 90, "#8fd17a"); dome(c, 450, 282, 80, "#8fd17a");
      // bench
      rect(c, 110, 350, 210, 14, "#8b5a2b"); rect(c, 110, 382, 210, 18, "#8b5a2b");
      rect(c, 126, 400, 12, 46, "#8b5a2b"); rect(c, 292, 400, 12, 46, "#8b5a2b");
      // birdbath
      rect(c, 640, 384, 20, 90, "#b0b0b0"); ell(c, 650, 384, 62, 16, "#b0b0b0"); ell(c, 650, 380, 48, 10, "#4fa3e0");
      // sunflowers
      for (let i = 0; i < 3; i++) {
        const x = 790 + i * 40;
        rect(c, x - 4, 260, 8, 200, "#2f8f46"); circ(c, x, 250, 22, "#ffe14d"); circ(c, x, 250, 10, "#8b5a2b");
      }
    },
    left(c) {
      gardenSides(c);
      // swing set
      rect(c, 100, 150, 14, 300, "#e85d5d"); rect(c, 330, 150, 14, 300, "#e85d5d"); rect(c, 100, 150, 244, 14, "#e85d5d");
      rect(c, 180, 164, 4, 180, "#8b5a2b"); rect(c, 262, 164, 4, 180, "#8b5a2b"); rect(c, 170, 340, 104, 12, "#ffd257");
      // sandbox
      rect(c, 440, 390, 280, 112, "#8b5a2b"); rect(c, 452, 402, 256, 88, "#e8c27a");
      rect(c, 520, 420, 40, 40, "#ff8fc7"); circ(c, 640, 445, 22, "#4fa3e0");
      // slide
      rect(c, 740, 200, 10, 250, "#b0b0b0"); rect(c, 780, 200, 10, 250, "#b0b0b0");
      for (let y = 230; y < 450; y += 36) rect(c, 740, y, 50, 6, "#b0b0b0");
      poly(c, [[780, 200], [820, 200], [890, 450], [850, 450]], "#4fa3e0");
    },
    up(c) { // the sky
      rect(c, 0, 0, W, H, "#a8dcff");
      circ(c, 690, 150, 72, "#ffe14d");
      for (const [x, y, s] of [[180, 120, 1.3], [420, 380, 1], [760, 420, 1.2], [300, 250, 0.8]]) {
        ell(c, x, y, 80 * s, 28 * s, "#ffffff"); ell(c, x + 40 * s, y - 18 * s, 48 * s, 26 * s, "#ffffff");
      }
      for (const [x, y] of [[520, 90], [560, 120], [480, 130]]) line(c, [[x - 12, y - 6], [x, y], [x + 12, y - 6]], 3, "#2a1f3d");
      poly(c, [[240, 400], [280, 350], [320, 400], [280, 470]], "#e85d5d"); poly(c, [[280, 350], [320, 400], [280, 400]], "#ffd257");
      line(c, [[280, 470], [260, 500], [290, 520], [270, 540]], 2, "#2a1f3d");
      circ(c, 0, 0, 130, "#2f8f46"); circ(c, W, H, 120, "#2f8f46"); circ(c, W, 0, 70, "#2f8f46");
    },
    down(c) { // the ground
      rect(c, 0, 0, W, H, "#5cb85c");
      const r = seeded(3);
      for (let i = 0; i < 9; i++) ell(c, 60 + i * 95, 70 + Math.sin(i) * 30, 34, 24, "#b0b0b0"); // stepping stones
      ell(c, 200, 230, 140, 70, "#8b5a2b");
      for (let i = 0; i < 14; i++) { const x = 90 + r() * 220, y = 190 + r() * 80; circ(c, x, y, 9, ["#ff8fc7", "#ffe14d", "#b48cff", "#ffffff"][i % 4]); }
      ell(c, 660, 330, 175, 115, "#4fa3e0");
      for (const [x, y] of [[600, 300], [700, 370], [740, 290]]) circ(c, x, y, 18, "#5cc46a");
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) rect(c, 120 + i * 40, 360 + j * 40, 40, 40, (i + j) % 2 ? "#ffffff" : "#e85d5d");
    },
  };

  // ---------------- Candy Land ----------------
  function candySides(c) {
    rect(c, 0, 0, W, 380, "#e6d4ff");
    ell(c, 160, 90, 85, 34, "#ffd1ec"); ell(c, 205, 70, 50, 30, "#ffd1ec"); ell(c, 700, 75, 95, 34, "#ffd1ec");
    rect(c, 0, 380, W, 160, "#a8f0d0");
  }
  function lolly(c, x, y, col) {
    rect(c, x - 6, y + 30, 12, 160, "#ffffff");
    circ(c, x, y, 58, col); circ(c, x, y, 40, "#ffffff"); circ(c, x, y, 22, col);
  }
  const candy = {
    name: "Candy Land", icon: "🍭", upName: "Candy sky", downName: "Candy ground",
    front(c) {
      candySides(c);
      ell(c, 450, 545, 520, 50, "#7a4a2a");
      rect(c, 330, 290, 240, 90, "#ffcba4"); rect(c, 330, 276, 240, 18, "#fff6e0");
      rect(c, 352, 196, 196, 84, "#ffa8c5"); rect(c, 352, 186, 196, 14, "#fff6e0");
      circ(c, 450, 168, 18, "#ff4f4f");
      lolly(c, 134, 220, "#ff8fc7");
      poly(c, [[720, 300], [800, 300], [760, 410]], "#e8b46b");
      circ(c, 760, 282, 42, "#9ff0c8"); circ(c, 760, 228, 36, "#ffa8c5");
      dome(c, 620, 382, 40, "#ffd257"); dome(c, 255, 382, 32, "#9fd8ff"); dome(c, 870, 382, 30, "#b48cff");
    },
    right(c) {
      candySides(c);
      // gingerbread house
      rect(c, 120, 210, 260, 175, "#c98b55"); poly(c, [[100, 214], [250, 110], [400, 214]], "#7a4a2a");
      rect(c, 100, 208, 300, 10, "#fff6e0");
      rect(c, 225, 300, 50, 85, "#ff8fc7"); rect(c, 150, 245, 50, 40, "#ffd257"); rect(c, 300, 245, 50, 40, "#ffd257");
      for (const [x, col] of [[180, "#ff4f4f"], [250, "#9ff0c8"], [320, "#b48cff"]]) circ(c, x, 165 + Math.abs(250 - x) * 0.45, 10, col);
      // candy canes
      for (const x of [520, 590]) {
        rect(c, x, 210, 24, 180, "#ffffff");
        for (let y = 216; y < 390; y += 32) rect(c, x, y, 24, 14, "#ff4f4f");
        c.strokeStyle = "#ff4f4f"; c.lineWidth = 22; c.beginPath(); c.arc(x + 34, 212, 34, Math.PI, 0); c.stroke();
      }
      // donut
      circ(c, 770, 260, 72, "#e8b46b"); circ(c, 770, 260, 60, "#ff8fc7"); circ(c, 770, 260, 24, "#e6d4ff");
      const r = seeded(11);
      for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = 32 + r() * 22; rect(c, 770 + Math.cos(a) * d, 260 + Math.sin(a) * d, 8, 3, ["#ffffff", "#ffd257", "#9fd8ff"][i % 3]); }
    },
    back(c) {
      candySides(c);
      // a giant chocolate bar
      rect(c, 0, 220, W, 160, "#7a4a2a");
      for (let x = 0; x < W; x += 90) for (let y = 220; y < 380; y += 80) rect(c, x + 8, y + 8, 74, 64, "#8a5a3a");
      // cupcakes
      for (const [x, col] of [[180, "#9fd8ff"], [450, "#ffd257"], [720, "#b48cff"]]) {
        poly(c, [[x - 52, 400], [x + 52, 400], [x + 40, 480], [x - 40, 480]], col);
        dome(c, x, 404, 58, "#ffa8c5"); circ(c, x, 340, 13, "#ff4f4f");
      }
      ell(c, 300, 100, 70, 30, "#ffffff"); ell(c, 600, 140, 60, 26, "#ffffff");
    },
    left(c) {
      candySides(c);
      lolly(c, 150, 190, "#ffd257"); lolly(c, 420, 170, "#9ff0c8"); lolly(c, 690, 200, "#b48cff");
      // gummy bears
      for (const [x, col] of [[280, "#ff4f4f"], [560, "#5cc46a"], [830, "#ff9a3c"]]) {
        ell(c, x, 450, 32, 40, col); circ(c, x, 395, 24, col); circ(c, x - 18, 376, 9, col); circ(c, x + 18, 376, 9, col);
      }
      // jelly beans
      const r = seeded(5);
      for (let i = 0; i < 12; i++) ell(c, 40 + r() * 820, 500 + r() * 30, 12, 7, ["#ff8fc7", "#ffd257", "#9fd8ff", "#b48cff"][i % 4]);
    },
    up(c) {
      rect(c, 0, 0, W, H, "#e6d4ff");
      [["#ff8fc7", 300], ["#ffd257", 262], ["#9ff0c8", 224], ["#9fd8ff", 186], ["#e6d4ff", 148]].forEach(([col, r]) => dome(c, 450, 420, r, col));
      for (const [x, y, col] of [[140, 90, "#ffd1ec"], [760, 110, "#9fd8ff"], [150, 470, "#9fd8ff"], [780, 470, "#ffd1ec"]]) {
        ell(c, x, y, 90, 34, col); ell(c, x + 40, y - 20, 50, 28, col);
      }
      for (const [x, y] of [[420, 60], [600, 80], [300, 200], [860, 260], [50, 280]]) star(c, x, y, 18, "#ffd257");
    },
    down(c) {
      rect(c, 0, 0, W, H, "#a8f0d0");
      c.strokeStyle = "#7a4a2a"; c.lineWidth = 90; c.lineCap = "butt";
      c.beginPath(); c.moveTo(-20, 90); c.bezierCurveTo(300, 60, 520, 470, 920, 420); c.stroke();
      for (const [x, y, r] of [[160, 400, 52], [760, 120, 46], [520, 110, 36]]) {
        circ(c, x, y, r, "#e8b46b");
        for (let i = 0; i < 5; i++) circ(c, x + Math.cos(i * 1.3) * r * 0.55, y + Math.sin(i * 1.3) * r * 0.55, 5, "#7a4a2a");
      }
      const r = seeded(9);
      for (let i = 0; i < 40; i++) rect(c, r() * W, r() * H, 10, 4, ["#ff4f4f", "#ffd257", "#9fd8ff", "#ff8fc7", "#b48cff"][i % 5]);
      for (let i = 0; i < 5; i++) rect(c, 620 + i * 56, 470, 52, 52, ["#ff8fc7", "#ffd257", "#9fd8ff", "#b48cff", "#ffa8c5"][i]);
    },
  };

  // ---------------- Spooky Attic ----------------
  function atticWall(c) {
    rect(c, 0, 0, W, 400, "#3b2d5c");
    rect(c, 0, 0, W, 26, "#2a2040");
    rect(c, 0, 400, W, 140, "#5a3d2b");
    for (let y = 436; y < H; y += 36) rect(c, 0, y, W, 3, "#4a3222");
  }
  const attic = {
    name: "Spooky Attic", icon: "🕸️", upName: "Ceiling", downName: "Floor",
    front(c) {
      atticWall(c);
      rect(c, 150, 0, 26, 400, "#2a2040"); rect(c, 724, 0, 26, 400, "#2a2040");
      circ(c, 450, 130, 82, "#5a4785"); circ(c, 450, 130, 70, "#1d1638"); circ(c, 478, 108, 26, "#fff3c4");
      rect(c, 445, 60, 10, 140, "#5a4785"); rect(c, 380, 125, 140, 10, "#5a4785");
      rect(c, 240, 170, 120, 150, "#c9a227"); rect(c, 254, 184, 92, 122, "#2e6b5e");
      rect(c, 40, 300, 160, 110, "#a0703c"); rect(c, 40, 300, 160, 14, "#c99a5c");
      rect(c, 70, 230, 110, 70, "#a0703c"); rect(c, 70, 230, 110, 10, "#c99a5c");
      ell(c, 640, 330, 70, 60, "#e8e4f0"); rect(c, 570, 330, 140, 90, "#e8e4f0");
      circ(c, 820, 470, 34, "#ff9a3c");
      poly(c, [[804, 466], [814, 466], [809, 456]], "#2a2040"); poly(c, [[826, 466], [836, 466], [831, 456]], "#2a2040");
      rect(c, 806, 478, 28, 5, "#2a2040");
      web(c, 176, 26, 1, 1, 70); web(c, 724, 26, -1, 1, 70);
    },
    right(c) {
      atticWall(c);
      rect(c, 300, 0, 26, 400, "#2a2040");
      // wardrobe
      rect(c, 520, 120, 220, 290, "#5a3d2b"); rect(c, 534, 134, 92, 260, "#6b4a35"); rect(c, 634, 134, 92, 260, "#6b4a35");
      circ(c, 618, 264, 6, "#c9a227"); circ(c, 642, 264, 6, "#c9a227");
      // rocking horse
      rect(c, 80, 392, 190, 12, "#a0703c");
      rect(c, 120, 340, 12, 56, "#c99a5c"); rect(c, 220, 340, 12, 56, "#c99a5c");
      ell(c, 175, 330, 78, 38, "#c99a5c"); circ(c, 248, 284, 28, "#c99a5c"); rect(c, 226, 288, 30, 46, "#c99a5c");
      poly(c, [[230, 262], [210, 300], [222, 310]], "#5a3d2b");
      // hanging lantern
      rect(c, 410, 26, 3, 120, "#8c80a8"); rect(c, 395, 146, 34, 44, "#c9a227"); rect(c, 401, 152, 22, 32, "#fff3c4");
      web(c, W, 26, -1, 1, 80);
    },
    back(c) {
      atticWall(c);
      poly(c, [[0, 0], [300, 0], [0, 250]], "#2a2040"); poly(c, [[W, 0], [600, 0], [W, 250]], "#2a2040");
      // trunk
      rect(c, 330, 300, 240, 110, "#a0703c"); rect(c, 330, 280, 240, 30, "#c99a5c");
      rect(c, 380, 280, 16, 130, "#c9a227"); rect(c, 504, 280, 16, 130, "#c9a227");
      // old mirror
      ell(c, 720, 260, 62, 92, "#c9a227"); ell(c, 720, 260, 50, 80, "#b8b0c8");
      // books
      rect(c, 95, 380, 120, 22, "#e85d5d"); rect(c, 110, 358, 90, 22, "#2e6b5e"); rect(c, 100, 336, 110, 22, "#c9a227");
      bat(c, 450, 120, 1.4, "#1d1638"); bat(c, 520, 160, 1, "#1d1638");
    },
    left(c) {
      atticWall(c);
      // small door
      rect(c, 370, 210, 160, 192, "#2a2040"); rect(c, 382, 222, 136, 180, "#5a3d2b"); circ(c, 500, 316, 7, "#c9a227");
      // boxes
      rect(c, 70, 290, 160, 120, "#a0703c"); rect(c, 70, 290, 160, 14, "#c99a5c");
      rect(c, 100, 222, 110, 68, "#a0703c"); rect(c, 100, 222, 110, 10, "#c99a5c");
      // broom
      rect(c, 700, 170, 10, 230, "#a0703c"); poly(c, [[682, 380], [728, 380], [748, 430], [662, 430]], "#c99a5c");
      circ(c, 620, 470, 32, "#ff9a3c"); rect(c, 616, 432, 8, 10, "#2e6b5e");
      bat(c, 280, 110, 1.2, "#1d1638"); bat(c, 640, 90, 1, "#1d1638");
      web(c, 0, 26, 1, 1, 90);
    },
    up(c) {
      rect(c, 0, 0, W, H, "#5a3d2b");
      for (let x = 60; x < W; x += 60) rect(c, x, 0, 3, H, "#4a3222");
      rect(c, 0, 110, W, 44, "#2a2040"); rect(c, 0, 386, W, 44, "#2a2040");
      circ(c, 450, 270, 60, "#c9a227"); circ(c, 450, 270, 30, "#fff3c4");
      web(c, 0, 0, 1, 1, 110); web(c, W, H, -1, -1, 110);
      bat(c, 200, 270, 1.5, "#1d1638"); bat(c, 700, 240, 1.2, "#1d1638");
    },
    down(c) {
      rect(c, 0, 0, W, H, "#5a3d2b");
      for (let y = 40; y < H; y += 40) rect(c, 0, y, W, 3, "#4a3222");
      ell(c, 450, 280, 265, 170, "#5a4785"); ell(c, 450, 280, 230, 140, "#3b2d5c"); ell(c, 450, 280, 120, 70, "#5a4785");
      rect(c, 110, 70, 150, 115, "#4a3222"); rect(c, 120, 80, 130, 95, "#2a2040"); circ(c, 236, 128, 7, "#c9a227");
      rect(c, 690, 50, 150, 125, "#a0703c"); rect(c, 760, 50, 12, 125, "#c99a5c"); rect(c, 690, 106, 150, 12, "#c99a5c");
      ell(c, 730, 440, 115, 70, "#e8e4f0");
      circ(c, 140, 450, 32, "#ff9a3c");
    },
  };

  const BASE = { toy, garden, candy, attic };
  const SIDE_LIST = ["front", "right", "back", "left", "up", "down"];
  // ---------------- Mixed-up rooms ----------------
  // Mostly one place, but a few sides come from other places. Then each round it also gets
  // flipped walls, new colors and random stickers, so there are (almost) unlimited mixed-up rooms!
  const BRIGHT = ["#ff5c8a", "#ffd23f", "#3fc1ff", "#7be36b", "#b47cff", "#ff9a3c", "#ffffff", "#ff7ad9", "#5ce0c6"];
  const STICKERS = {
    star(c, x, y, s, col) { star(c, x, y, 22 * s, col); },
    balloon(c, x, y, s, col) { line(c, [[x, y + 30 * s], [x + 6 * s, y + 55 * s], [x - 4 * s, y + 80 * s]], 2, "#6b5a7a"); ell(c, x, y, 22 * s, 28 * s, col); circ(c, x - 7 * s, y - 9 * s, 5 * s, "rgba(255,255,255,0.6)"); },
    dots(c, x, y, s, col) { for (let i = 0; i < 6; i++) circ(c, x + Math.cos(i) * 40 * s * (i % 3), y + Math.sin(i * 2) * 30 * s, 8 * s, col); },
    flower(c, x, y, s, col) { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; circ(c, x + Math.cos(a) * 14 * s, y + Math.sin(a) * 14 * s, 11 * s, col); } circ(c, x, y, 9 * s, "#ffd23f"); },
    candy(c, x, y, s, col) { poly(c, [[x - 18 * s, y], [x - 34 * s, y - 12 * s], [x - 34 * s, y + 12 * s]], col); poly(c, [[x + 18 * s, y], [x + 34 * s, y - 12 * s], [x + 34 * s, y + 12 * s]], col); circ(c, x, y, 18 * s, col); circ(c, x - 5 * s, y - 5 * s, 5 * s, "rgba(255,255,255,0.6)"); },
    heart(c, x, y, s, col) { circ(c, x - 10 * s, y, 12 * s, col); circ(c, x + 10 * s, y, 12 * s, col); poly(c, [[x - 21 * s, y + 5 * s], [x + 21 * s, y + 5 * s], [x, y + 30 * s]], col); },
    bat(c, x, y, s) { bat(c, x, y, s * 1.4, "#3b2d5c"); },
    rainbow(c, x, y, s) { ["#ff5c8a", "#ff9a3c", "#ffd23f", "#7be36b", "#3fc1ff", "#b47cff"].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 7 * s; c.beginPath(); c.arc(x, y + 30 * s, (70 - i * 7) * s, Math.PI, 0); c.stroke(); }); },
    cloud(c, x, y, s) { circ(c, x - 22 * s, y + 4 * s, 18 * s, "#ffffff"); circ(c, x, y - 6 * s, 24 * s, "#ffffff"); circ(c, x + 24 * s, y + 4 * s, 17 * s, "#ffffff"); rect(c, x - 22 * s, y + 4 * s, 46 * s, 18 * s, "#ffffff"); },
  };
  function hueShift(c, deg) { // turns all the colors of a picture around the color wheel
    const a = (deg * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
    const m = [0.213 + co * 0.787 - si * 0.213, 0.715 - co * 0.715 - si * 0.715, 0.072 - co * 0.072 + si * 0.928,
      0.213 - co * 0.213 + si * 0.143, 0.715 + co * 0.285 + si * 0.140, 0.072 - co * 0.072 - si * 0.283,
      0.213 - co * 0.213 - si * 0.787, 0.715 - co * 0.715 + si * 0.715, 0.072 + co * 0.928 + si * 0.072];
    const img = c.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      d[i] = m[0] * r + m[1] * g + m[2] * b; d[i + 1] = m[3] * r + m[4] * g + m[5] * b; d[i + 2] = m[6] * r + m[7] * g + m[8] * b;
    }
    c.putImageData(img, 0, 0);
  }
  window.GhostMix = function () {
    const ids = ["toy", "garden", "candy", "attic"];
    const r = Math.random, pickOne = (arr) => arr[Math.floor(r() * arr.length)];
    const main = pickOne(ids);
    const from = {};
    SIDE_LIST.forEach((s) => { from[s] = main; });
    const swaps = 1 + Math.floor(r() * 3); // change 1, 2 or 3 sides
    SIDE_LIST.slice().sort(() => r() - 0.5).slice(0, swaps).forEach((s) => { from[s] = pickOne(ids.filter((id) => id !== main)); });
    const hue = r() < 0.4 ? 40 + r() * 280 : 0; // sometimes the whole room gets new colors
    const stickerKind = pickOne(Object.keys(STICKERS)); // the room's favorite sticker
    const p = { name: `Mixed-up ${BASE[main].name}`, icon: "🌀", upName: BASE[from.up].upName, downName: BASE[from.down].downName };
    SIDE_LIST.forEach((s) => {
      const flip = r() < 0.4;
      const stickers = [];
      const n = Math.floor(r() * 6);
      for (let i = 0; i < n; i++) {
        stickers.push({ kind: r() < 0.6 ? stickerKind : pickOne(Object.keys(STICKERS)), x: 60 + r() * (W - 120), y: 50 + r() * (H - 100),
          s: 0.7 + r() * 0.9, col: pickOne(BRIGHT) });
      }
      p[s] = (c) => {
        c.save();
        if (flip) { c.translate(W, 0); c.scale(-1, 1); }
        BASE[from[s]][s](c);
        c.restore();
        if (hue) hueShift(c, hue);
        stickers.forEach((k) => STICKERS[k.kind](c, k.x, k.y, k.s, k.col));
      };
    });
    return p;
  };

  window.GhostPlaces = Object.assign({}, BASE);
})();
