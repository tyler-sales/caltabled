import { Canvas } from "./canvas";

/* Second half of the club icons. See motif-art.ts for the ink slots. */

/** Tilted 45 degrees: u runs along the solar panels, v across them. */
const satellite = () => {
  const c = new Canvas();
  const tilted = (p: Canvas, u0: number, u1: number, v0: number, v1: number, ink: string | ((u: number, v: number) => string)) =>
    p.fill(
      (x, y) => x - y >= u0 && x - y <= u1 && x + y - 28 >= v0 && x + y - 28 <= v1,
      typeof ink === "string" ? ink : (x, y) => ink(x - y, x + y - 28),
    );
  c.part((p) => tilted(p, -10, 10, -1, 1, "y"));
  for (const middle of [-13, 13])
    c.part((p) => tilted(p, middle - 5, middle + 5, -6, 6, (u, v) => (v === 0 || v === 1 || u === middle || u === middle + 1 ? "C" : v < -4 ? "A" : "B")));
  c.part((p) => p.rect(18, 18, 3, 3, "y"));
  c.part((p) => tilted(p, -6, 6, -8, 8, (_, v) => (v < -4 ? "E" : v > 3 ? "G" : "F")));
  // Dish, opening toward the lower right
  c.part((p) => p.line(24, 24, 26, 26, "F").rect(26, 26, 2, 2, "F").set(27, 27, "G"));
  c.part((p) => {
    p.fill((x, y) => Math.hypot(x - 23.5, y - 23.5) < 5.6 && x + y < 48, "x");
    p.recolor("x", "w", (x, y) => x + y > 44).recolor("x", "y", (x, y) => x + y < 43);
  });
  return c;
};

/** Front view: spinning blades, a camera under the body and landing skids. */
const drone = () => {
  const c = new Canvas();
  // Legs and skids
  c.part((p) => p.line(9, 19, 7, 26, "y", 2).line(21, 19, 23, 26, "z", 2).rect(4, 26, 7, 2, "y").rect(21, 26, 7, 2, "z").rect(4, 26, 7, 1, "x").rect(21, 26, 7, 1, "y"));
  // Arms, motors and blades
  c.part((p) => p.rect(5, 14, 22, 3, "x").rect(5, 16, 22, 1, "y").rect(5, 10, 4, 6, "x").rect(8, 10, 1, 6, "y").rect(23, 10, 4, 6, "x").rect(26, 10, 1, 6, "y"));
  for (const x of [2, 18]) c.part((p) => p.rect(x, 7, 12, 2, "F").rect(x, 7, 6, 1, "E").rect(x + 7, 8, 5, 1, "G").rect(x + (x === 2 ? 4 : 6), 6, 2, 3, "x"));
  c.part((p) => p.stack(16, 12, [4, 6, 7, 7, 7, 6, 5], "B").recolor("B", "A", (x, y) => y === 12 || (y < 15 && x < 13)).recolor("B", "C", (x, y) => y > 16 || x > 20));
  c.part((p) => p.stack(16, 17, [2, 3, 4, 4, 4, 4, 3, 2], "z").recolor("z", "y", (x, y) => x + y < 33));
  c.stack(16, 19, [1, 2, 2, 1], "4").set(14, 20, "2").set(15, 19, "1").set(15, 20, "1");
  return c;
};

const car = () => {
  const c = new Canvas();
  c.part((p) => {
    p.poly([[9, 6], [20, 6], [25, 14], [6, 14]], "B").rect(9, 6, 11, 1, "A");
    p.stamp(2, 13, [
      "...BBBBBBBBBBBBBBBBBBBBBB...",
      ".AAAAAAAAAAAAAAAAAAAAAAAAAA.",
      "BBBBBBBBBBBBBBBBBBBBBBBBBBBB",
      "BBBBBBBBBBBBBBBBBBBBBBBBBBBB",
      "BBBBBBBBBBBBBBBBBBBBBBBBBBBB",
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCC",
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCC",
      "yyyyyyyyyyyyyyyyyyyyyyyyyyyy",
      ".zzzzzzzzzzzzzzzzzzzzzzzzzz.",
    ]);
  });
  // Windows
  c.poly([[10, 8], [14, 8], [14, 13], [8, 13]], "1").poly([[16, 8], [19, 8], [22, 13], [16, 13]], "1");
  c.recolor("1", "w", (x, y) => x + y === 20 || x + y === 21 || x + y === 27 || x + y === 28).rect(8, 13, 6, 1, "2").rect(16, 13, 7, 1, "2");
  c.rect(15, 14, 1, 5, "C").rect(17, 16, 3, 1, "D");
  c.rect(28, 15, 2, 2, "a").rect(2, 15, 2, 2, "f");
  for (const x of [8, 24]) {
    c.part((p) => p.disc(x, 21, 4.4, "z").disc(x, 21, 4.4, "4"));
    c.disc(x, 21, 2.6, "y").rect(x - 1, 20, 2, 2, "w");
  }
  return c;
};

/** Someone wearing a headset: the head makes the visor readable. */
const vr_headset = () => {
  const c = new Canvas();
  c.part((p) => {
    p.stack(16, 3, [5, 8, 9, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 9, 8, 7, 5], "m");
    p.recolor("m", "l", (x, y) => x < 19 && y < 25).recolor("m", "o", (x, y) => x > 25 || y > 24);
    p.recolor("l", "q", (_, y) => y < 9).recolor("m", "q", (_, y) => y < 9).recolor("o", "q", (_, y) => y < 9); // hair
    p.stack(14, 5, [4, 2], "o");
  });
  c.rect(13, 23, 6, 1, "k").set(12, 22, "k").set(19, 22, "k"); // smile
  c.part((p) => p.rect(4, 12, 24, 3, "D")); // strap
  c.part((p) => {
    p.roundRect(3, 9, 26, 11, "B").rect(4, 9, 24, 1, "A").rect(3, 10, 1, 8, "A").rect(4, 18, 24, 2, "C").rect(28, 10, 1, 9, "C");
    p.stack(16, 18, [1, 2], ".");
  });
  c.part((p) => p.roundRect(6, 11, 20, 5, "4"));
  c.line(9, 15, 13, 11, "2").line(10, 15, 14, 11, "2").line(17, 15, 21, 11, "3").rect(23, 12, 1, 1, "F");
  return c;
};

const dna = () => {
  const c = new Canvas();
  const at = (y: number, phase: number) => 16 + 8 * Math.sin(((y - 2) / 27) * Math.PI * 2 + phase);
  const depth = (y: number, phase: number) => Math.cos(((y - 2) / 27) * Math.PI * 2 + phase);
  // Rungs
  for (let y = 4; y < 30; y += 4) {
    const [a, b] = [at(y, 0.9), at(y, 0.9 + Math.PI)].sort((m, n) => m - n).map(Math.round);
    if (b - a > 5) c.rect(a, y, b - a, 1, "x").rect(a, y + 1, b - a, 1, "y");
  }
  const strand = (phase: number, [hi, base, lo]: string, front: boolean) =>
    c.part((p) => {
      for (let y = 2; y < 30; y++) {
        if (depth(y, phase) >= 0 !== front) continue;
        const x = Math.round(at(y, phase));
        p.rect(x - 2, y, 5, 1, base).rect(x - 2, y, 1, 1, hi).rect(x + 1, y, 2, 1, lo);
      }
    });
  strand(0.9, "EFG", false);
  strand(0.9 + Math.PI, "ABC", false);
  strand(0.9, "EFG", true);
  strand(0.9 + Math.PI, "ABC", true);
  return c;
};

const heart_hands = () => {
  const c = new Canvas();
  c.part((p) => {
    p.stamp(2, 14, [
      ".ll...........",
      "llmm..........",
      "llmm..........",
      "llmm...l......",
      "llmmm.lll.....",
      "lllmm..llll...",
      ".llmmm.mlllm..",
      ".lllmmmmmlllm.",
      "..llllllmmllm.",
      "...lllllllmmm.",
      "....llllllmm..",
    ]).mirror({ l: "m", m: "o" });
  });
  c.part((p) => p.stamp(7, 25, ["BBBBBBBB", "BBBBBBBB", "CCCCCCCC", "CCCCCCCC"]).rect(7, 25, 8, 1, "A").rect(17, 25, 8, 3, "B").rect(17, 27, 8, 2, "C").rect(17, 25, 8, 1, "A"));
  c.part((p) => {
    p.stamp(8, 2, ["..FFF......FFF..", ".FFFFF....FFFFF.", "FFFFFFF..FFFFFFF"]).stack(16, 5, [8, 8, 8, 8, 7, 6, 5, 4, 3, 2, 1], "F");
    p.recolor("F", "G", (x, y) => x + y > 27 || x > 21).rect(10, 4, 3, 1, "E").rect(9, 5, 2, 3, "E");
  });
  return c;
};

/** A desk globe on its stand. */
const globe = () => {
  const c = new Canvas();
  c.part((p) => p.rect(14, 25, 4, 3, "G").stack(16, 27, [6, 8], "F").rect(10, 27, 7, 1, "E").rect(18, 28, 6, 1, "G"));
  // Meridian arm
  c.part((p) => {
    p.fill((x, y) => { const d = Math.hypot(x - 16, y - 14.5); return d <= 12.6 && d > 10.6 && x + 12 > y; }, "F");
    p.recolor("F", "G", (x, y) => x > 22 && y > 13).recolor("F", "E", (x, y) => x + y < 15);
  });
  c.part((p) => p.ball(15, 14, 9.6, 9.6, "ABCC"));
  c.stamp(7, 6, [
    "....hhii........",
    "..hhhiii..ii....",
    ".hhhiii..iiii...",
    ".hhiiii...iiij..",
    "hhiii.....iiiij.",
    "hiii.....iiiiijj",
    ".iii......iiijj.",
    "..iii......ijj..",
    "...iiii....ij...",
    "...iiiii...j....",
    "...iiij.......j.",
    "....iij......jj.",
    "....ij..........",
    "....i...........",
  ]);
  return c;
};

const lightbulb = () => {
  const c = new Canvas();
  c.part((p) => p.stack(16, 22, [4, 4, 4, 4, 4, 3, 2], "y").rect(12, 22, 3, 5, "x").rect(12, 23, 8, 1, "z").rect(12, 25, 8, 1, "z"));
  c.part((p) => {
    p.stack(16, 2, [4, 6, 7, 8, 9, 9, 9, 9, 9, 9, 8, 8, 7, 7, 6, 5, 5, 5, 4], "B");
    p.recolor("B", "C", (x, y) => x + y * 0.4 > 25).recolor("B", "A", (x, y) => Math.hypot(x - 12, y - 8) < 4.6);
    p.rect(10, 6, 2, 4, "w").rect(11, 5, 2, 1, "w");
  });
  c.stamp(12, 12, ["w......w", "ww.ww.ww", ".ww..ww.", "..w..w..", "..w..w..", "..w..w..", "..w..w..", "..w..w.."].map((r) => r.replaceAll("w", "D")));
  return c;
};

const megaphone = () => {
  const c = new Canvas();
  c.part((p) => p.poly([[8, 18], [13, 18], [15, 28], [10, 28]], "z").rect(8, 18, 3, 9, "y"));
  c.part((p) => {
    p.poly([[9, 10], [22, 4], [22, 25], [9, 19]], "B");
    p.recolor("B", "A", (x, y) => y < 11 - (x - 9) * 0.25).recolor("B", "C", (x, y) => y > 16 + (x - 9) * 0.25);
  });
  c.part((p) => p.roundRect(3, 10, 6, 9, "x").rect(3, 11, 2, 6, "w").rect(4, 17, 5, 2, "y"));
  c.part((p) => p.roundRect(21, 3, 4, 23, "x").rect(21, 4, 1, 20, "w").rect(24, 4, 1, 21, "y"));
  c.line(27, 9, 29, 7, "F", 1).rect(27, 14, 3, 2, "F").line(27, 20, 29, 22, "F", 1).line(27, 8, 28, 7, "F").line(27, 21, 28, 22, "F");
  return c;
};

const magnifier = () => {
  const c = new Canvas();
  c.part((p) => p.line(20, 20, 26, 26, "F", 4).line(20, 21, 25, 26, "G", 2).line(22, 20, 27, 25, "E"));
  c.part((p) => p.line(18, 18, 20, 20, "y", 3));
  c.part((p) => p.ball(12, 12, 10.4, 10.4, "ABBC"));
  c.part((p) => p.disc(12, 12, 7.4, "1").recolor("1", "2", (x, y) => x + y > 28));
  c.line(7, 12, 12, 7, "w").line(7, 13, 13, 7, "w").line(8, 13, 13, 8, "w").line(13, 15, 16, 12, "w");
  return c;
};

/** Three wooden toy blocks with shapes on their faces. */
const blocks = () => {
  const c = new Canvas();
  const block = (x: number, y: number, [hi, base, lo]: string, shape: readonly string[]) =>
    c.part((p) => p.rect(x, y, 13, 13, base).rect(x, y, 13, 2, hi).rect(x, y, 1, 13, hi).rect(x + 11, y + 1, 2, 12, lo).rect(x + 1, y + 12, 12, 1, lo).stamp(x + 3, y + 4, shape));
  block(9, 2, "ABC", ["..www..", ".wwwww.", "wwwwwww", "wwwwwww", "wwwwwww", ".wwwww.", "..www.."]);
  block(2, 16, "EFG", ["...w...", "...w...", "..www..", "..www..", ".wwwww.", ".wwwww.", "wwwwwww"]);
  block(16, 16, "efg", ["wwwwwww", "wwwwwww", "wwwwwww", "wwwwwww", "wwwwwww", "wwwwwww", "wwwwwww"]);
  return c;
};

const sticky_notes = () => {
  const c = new Canvas();
  const note = (x: number, y: number, [hi, base, lo]: string, lines: string) =>
    c.part((p) => {
      p.rect(x, y, 14, 14, base).rect(x, y, 14, 2, hi);
      p.stamp(x + 10, y + 10, ["...L", "..LL", ".LL.", "LL.."].map((row) => row.replaceAll("L", lo))); // curled corner
      p.set(x + 13, y + 13, ".").set(x + 12, y + 13, ".").set(x + 13, y + 12, ".").set(x + 11, y + 13, lo).set(x + 13, y + 11, lo).set(x + 12, y + 12, lo);
      p.rect(x + 2, y + 4, 9, 1, lines).rect(x + 2, y + 6, 7, 1, lines).rect(x + 2, y + 8, 8, 1, lines);
    });
  note(15, 3, "EFG", "d");
  note(3, 5, "efg", "q");
  note(10, 15, "ABC", "D");
  return c;
};

/** An isometric cube with an inset panel on each visible face. */
const cube = () => {
  const c = new Canvas();
  const inks = (p: Canvas, inset: number, [top, left, right]: string) => {
    const half = 14 - inset * 2;
    p.poly([[16, 2 + inset], [16 + half, 9], [16, 16 - inset], [16 - half, 9]], top);
    // Both sides are sheared by half a pixel per column
    p.fill((x, y) => x > 2 + inset && x < 16 - inset && y > 9 + (x - 2) / 2 + inset && y < 23 + (x - 2) / 2 - inset, left);
    p.fill((x, y) => x > 16 + inset && x < 30 - inset && y > 9 + (30 - x) / 2 + inset && y < 23 + (30 - x) / 2 - inset, right);
  };
  c.part((p) => inks(p, 0, "ABC"));
  c.line(4, 10, 15, 16, "A").line(16, 16, 27, 10, "B").rect(15, 17, 1, 12, "A");
  inks(c, 3, "EFG");
  return c;
};

const chat_bubbles = () => {
  const c = new Canvas();
  c.part((p) => {
    p.roundRect(2, 3, 21, 14, "B").rect(3, 2, 19, 1, "A").rect(2, 4, 1, 11, "A").rect(3, 16, 19, 1, "C").rect(22, 4, 1, 12, "C");
    p.stamp(5, 17, ["BBBB", "BBB.", "BB..", "C..."]);
  });
  c.rect(6, 6, 13, 2, "D").rect(6, 10, 8, 1, "D").rect(6, 11, 5, 1, "D");
  c.part((p) => {
    p.roundRect(11, 14, 19, 12, "w").rect(12, 25, 17, 1, "x").rect(29, 15, 1, 10, "x");
    p.stamp(22, 26, [".www", "..ww", "...x"]);
  });
  for (const x of [15, 19, 23]) c.rect(x, 19, 2, 2, "F").rect(x, 20, 2, 1, "G");
  return c;
};

const graduation_cap = () => {
  const c = new Canvas();
  c.part((p) => {
    p.poly([[7, 13], [25, 13], [25, 23], [20, 26], [12, 26], [7, 23]], "C").rect(20, 13, 5, 12, "D").rect(7, 13, 2, 10, "B");
  });
  c.part((p) => {
    p.stack(16, 5, [2, 4, 6, 8, 10, 12, 14, 14, 12, 10, 8, 6, 4, 2], "B");
    p.recolor("B", "A", (x, y) => y < 12 && x < 16 && p.get(x - 2, y - 1) === ".");
    p.recolor("B", "C", (x, y) => p.get(x, y + 1) === ".");
  });
  c.part((p) => p.line(16, 11, 26, 15, "F").rect(26, 15, 1, 7, "F").rect(15, 11, 2, 1, "E"), { outline: false });
  c.part((p) => p.stack(27, 21, [1, 2, 2, 2, 2, 2], "F").rect(25, 22, 1, 5, "E").rect(28, 22, 1, 5, "G"));
  return c;
};

const handshake = () => {
  const c = new Canvas();
  // Right hand behind, left hand in front with its fingers wrapped over
  c.part((p) => p.poly([[25, 9], [15, 8], [11, 12], [12, 16], [21, 23], [26, 19]], "m").recolor("m", "o", (x, y) => x + y > 38));
  c.part((p) => {
    p.poly([[6, 10], [14, 9], [22, 16], [22, 18], [17, 24], [13, 24], [6, 19]], "l").recolor("l", "m", (x, y) => y > 18 + (x - 6) * 0.25);
  });
  for (const [x, y] of [[8, 20], [11, 22], [14, 24]]) c.part((p) => p.line(x, y, x + 2, y - 2, "l", 3).set(x + 2, y + 2, "m"));
  c.part((p) => p.stamp(13, 8, ["..mmmmmm", ".mmmmmmm", "mmmmmmmm", "mmmm....", ".mm....."]));
  c.part((p) => p.poly([[2, 7], [6, 7], [8, 19], [2, 21]], "B").rect(2, 7, 4, 2, "A").rect(2, 18, 6, 2, "C"));
  c.part((p) => p.poly([[30, 7], [26, 7], [24, 19], [30, 21]], "F").rect(26, 7, 4, 2, "E").rect(24, 18, 6, 2, "G"));
  return c;
};

const whiteboard = () => {
  const c = new Canvas();
  c.part((p) => p.line(8, 22, 5, 28, "y", 2).line(23, 22, 26, 28, "z", 2).rect(15, 22, 2, 6, "z"));
  c.part((p) => p.roundRect(2, 3, 28, 20, "y").rect(3, 3, 26, 1, "x").rect(3, 22, 26, 1, "z"));
  c.rect(4, 5, 24, 16, "w").rect(4, 5, 24, 1, "x").rect(27, 5, 1, 16, "x");
  // A quick flow sketch
  c.rect(6, 8, 7, 5, "B").rect(7, 9, 5, 3, "A").rect(19, 8, 6, 5, "F").rect(20, 9, 4, 3, "E");
  c.rect(14, 10, 4, 1, "z").set(16, 9, "z").set(16, 11, "z");
  c.rect(6, 15, 12, 1, "y").rect(6, 17, 9, 1, "y").line(19, 17, 21, 19, "i").line(21, 19, 25, 15, "i").line(19, 16, 21, 18, "i").line(21, 18, 25, 14, "i");
  c.part((p) => p.rect(10, 22, 4, 1, "f").rect(16, 22, 4, 1, "3").rect(9, 23, 14, 1, "x"));
  return c;
};

const leaf = () => {
  const c = new Canvas();
  c.part((p) => p.line(3, 27, 9, 21, "o", 2).line(3, 27, 8, 22, "m"));
  c.part((p) => {
    p.fill((x, y) => Math.hypot(x - 24.2, y - 20.2) < 17.4 && Math.hypot(x - 10.8, y - 6.8) < 17.4, "B");
    p.recolor("B", "A", (x, y) => x + y < 27).recolor("B", "C", (x, y) => x + y > 34);
  });
  // Midrib and side veins
  c.line(9, 22, 26, 5, "D");
  for (const [x, y] of [[13, 18], [17, 14], [21, 10]]) c.line(x, y, x, y - 5, "C").line(x, y, x + 5, y, "D");
  return c;
};

/** A disc with straight-sided teeth reaching out to radius r. */
function gear(p: Canvas, cx: number, cy: number, r: number, teeth: number, toothWidth: number, ink: string) {
  p.disc(cx, cy, r - 2.6, ink);
  for (let i = 0; i < teeth; i++) {
    const angle = (i * 2 * Math.PI) / teeth;
    const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
    p.fill((x, y) => {
      const [dx, dy] = [x - cx, y - cy];
      const along = dx * ux + dy * uy;
      return along > 0 && along <= r && Math.abs(dx * uy - dy * ux) <= toothWidth / 2;
    }, ink);
  }
}

const gears = () => {
  const c = new Canvas();
  c.part((p) => {
    gear(p, 12, 12, 10, 8, 4, "B");
    p.recolor("B", "A", (x, y) => x + y < 19).recolor("B", "C", (x, y) => x + y > 29).disc(12, 12, 3, ".");
  });
  c.part((p) => {
    gear(p, 23, 23, 7, 4, 4, "F");
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.rect(22 + x * 4, 22 + y * 4, 2, 2, "F");
    p.recolor("F", "E", (x, y) => x + y < 42).recolor("F", "G", (x, y) => x + y > 49).disc(23, 23, 2, ".");
  });
  return c;
};

const music = () => {
  const c = new Canvas();
  c.part((p) => {
    p.poly([[10, 6], [28, 2], [28, 8], [10, 12]], "B").rect(10, 6, 3, 18, "B").rect(25, 3, 3, 17, "B");
    p.rect(10, 7, 1, 15, "A").rect(25, 9, 1, 9, "A").recolor("B", "A", (x, y) => p.get(x, y - 1) === "." && y < 8).recolor("B", "C", (x, y) => (x === 12 || x === 27) && y > 9);
  });
  for (const [x, y] of [[8, 25], [23, 21]]) c.part((p) => p.stack(x, y - 3, [3, 5, 5, 5, 5, 3], "B").recolor("B", "C", (px, py) => px + py > x + y + 1).rect(x - 3, y - 2, 3, 1, "A").rect(x - 4, y - 1, 2, 1, "A"));
  return c;
};

const film = () => {
  const c = new Canvas();
  c.part((p) => p.roundRect(2, 13, 28, 16, "z").rect(2, 14, 1, 13, "y").rect(3, 28, 26, 1, "4").rect(29, 14, 1, 14, "4"));
  c.part((p) => p.rect(2, 12, 28, 4, "w").recolor("w", "B", (x, y) => Math.floor((x + y) / 4) % 2 === 0));
  // The raised clapper
  c.part((p) => p.poly([[2, 9], [28, 2], [29, 6], [3, 13]], "w").recolor("w", "B", (x, y) => Math.floor((x - y) / 4 + 9) % 2 === 0));
  c.part((p) => p.poly([[13, 18], [20, 22.5], [13, 27]], "F").rect(13, 18, 1, 8, "E"));
  return c;
};

export const MORE_MOTIF_ART = {
  satellite, drone, car, vr_headset, dna, heart_hands, globe, lightbulb, megaphone, magnifier, blocks,
  sticky_notes, cube, chat_bubbles, graduation_cap, handshake, whiteboard, leaf, gears, music, film,
};
