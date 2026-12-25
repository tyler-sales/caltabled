import { Canvas, type Drawing } from "./canvas";
import type { Motif } from "./motifs";
import { MORE_MOTIF_ART } from "./motif-art-2";
import { openLaptop } from "./shared-art";

/*
 * Club icons. Inks A B C D are the club's accent ramp and E F G its detail
 * ramp (see palette.ts); every other ink is fixed.
 */

/** Side view, facing left: cerebrum, cerebellum and stem. */
const brain: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.poly([[15, 20], [21, 20], [21, 30], [17, 30]], "C").recolor("C", "D", (x) => x > 18));
  c.part((p) => p.stack(23, 21, [6, 6, 6, 5, 3], "C").rect(18, 23, 11, 1, "D").rect(19, 25, 8, 1, "D"));
  c.part((p) => {
    const lobes = [[6.4, 15, 4.4], [8, 9.6, 4.6], [13, 6.4, 4.4], [19, 6.2, 4.2], [24.4, 9.4, 4.4], [25.6, 15.4, 4.4], [21, 17.4, 5], [11, 18.4, 4.4], [15.5, 14, 8]];
    for (const [x, y, r] of lobes) p.disc(x, y, r, "B");
    // Folds: each groove starts at an edge or at another groove
    const grooves = [
      [[10, 3], [10, 6], [12, 8], [12, 10], [9, 12]],
      [[16, 2], [16, 5], [18, 7], [18, 10], [16, 12], [16, 14]],
      [[22, 5], [22, 8], [24, 10], [22, 13]],
      [[2, 13], [5, 13], [6, 15]],
      [[29, 13], [26, 14], [26, 16]],
      [[7, 20], [9, 17], [13, 17], [16, 18], [20, 17], [22, 18]],
    ];
    for (const path of grooves) path.slice(1).forEach(([x, y], i) => p.line(path[i][0], path[i][1], x, y, "D"));
    // Puffy folds: shaded before a groove, lit after it
    p.recolor("B", "C", (x, y) => p.get(x + 1, y) === "D" || p.get(x, y + 1) === "D" || y > 20);
    p.recolor("B", "A", (x, y) => p.get(x - 1, y) === "D" || p.get(x, y - 1) === "D" || (x + y < 17 && p.get(x - 2, y - 1) === "."));
    p.fill((x, y) => p.get(x - 0.5, y - 0.5) === "D" && lobes.every(([cx, cy, r]) => Math.hypot(x - cx, y - cy) > r), ".");
  });
  return c;
};

const briefcase: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.roundRect(10, 4, 12, 7, "z").rect(11, 4, 10, 1, "y").rect(13, 7, 6, 4, "."));
  c.part((p) => {
    p.roundRect(2, 9, 28, 19, "B").rect(3, 9, 26, 1, "A").rect(2, 10, 1, 8, "A");
    p.rect(3, 26, 26, 2, "C").rect(28, 10, 2, 17, "C");
  });
  c.rect(2, 18, 28, 1, "D").rect(3, 19, 25, 1, "C");
  for (const x of [6, 24]) c.rect(x, 10, 2, 17, "C").rect(x, 10, 2, 1, "B");
  c.rect(2, 18, 28, 1, "D");
  c.part((p) => p.rect(13, 16, 6, 5, "F").rect(13, 16, 6, 1, "E").rect(18, 17, 1, 4, "G").rect(13, 20, 6, 1, "G"));
  c.rect(15, 18, 2, 1, "k");
  return c;
};

const robot: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.rect(15, 5, 2, 4, "y").stack(16, 2, [1, 2, 2, 1], "F").rect(15, 2, 1, 2, "E")); // antenna
  c.part((p) => p.roundRect(2, 13, 5, 8, "B").rect(3, 13, 3, 1, "A").roundRect(25, 13, 5, 8, "C")); // ears
  c.part((p) => {
    p.roundRect(5, 8, 22, 18, "x").set(6, 9, "w").rect(6, 8, 20, 1, "w").rect(5, 9, 1, 15, "w");
    p.rect(6, 24, 20, 2, "y").rect(25, 9, 2, 16, "y");
  });
  c.part((p) => p.roundRect(8, 11, 16, 8, "4")); // visor
  for (const x of [10, 18]) c.stack(x + 2, 13, [1, 2, 2, 1], "B").rect(x + 1, 13, 1, 2, "A");
  for (const x of [11, 14, 17, 20]) c.rect(x, 21, 1, 2, "z");
  c.rect(11, 21, 10, 1, "z");
  c.part((p) => p.rect(11, 27, 10, 2, "C").rect(11, 27, 7, 1, "B")); // neck
  return c;
};

const palette: Drawing = () => {
  const c = new Canvas();
  c.part((p) => {
    p.stack(15, 7, [6, 9, 11, 12, 13, 13, 13, 13, 13, 13, 13, 13, 12, 12, 11, 10, 8, 5], "m");
    p.recolor("m", "l", (x, y) => x + y < 17 || y === 7).recolor("m", "o", (x, y) => y > 21 || x + y > 42);
    p.stack(14, 19, [2, 2], "."); // thumb hole
  });
  for (const [x, y, inks] of [[7, 14, "ABC"], [11, 10, "EFG"], [17, 10, "eff"], [8, 20, "hii"]] as const)
    c.part((p) => p.stack(x, y - 1, [1, 2, 2, 1], inks[1]).set(x - 1, y - 1, inks[0]).set(x - 1, y, inks[0]).set(x, y + 2, inks[2]).set(x + 1, y + 1, inks[2]));
  // Brush laid across the edge
  c.part((p) => p.line(23, 14, 28, 3, "B", 2).line(23, 14, 28, 3, "A"));
  c.part((p) => p.line(21, 17, 22, 15, "x", 2));
  c.part((p) => p.stamp(18, 18, [".FFF", ".FFF", "EFF.", "EF..", "F..."]));
  return c;
};

const chart: Drawing = () => {
  const c = new Canvas();
  for (const [x, top] of [[5, 21], [12, 17], [19, 13]] as const)
    c.part((p) => p.rect(x, top, 5, 27 - top, "B").rect(x, top, 5, 1, "A").rect(x, top, 1, 27 - top, "A").rect(x + 4, top + 1, 1, 26 - top, "C"));
  c.part((p) => p.rect(2, 4, 2, 25, "x").rect(2, 27, 28, 2, "x").rect(3, 28, 27, 1, "y"));
  // Rising arrow
  c.part((p) => {
    p.line(6, 15, 12, 9, "F", 2).line(12, 9, 15, 12, "F", 2).line(15, 12, 24, 3, "F", 2);
    p.stamp(20, 2, ["EEEEEEEE", "FFFFFFFF", "....FFFF", "...FFFFF", "..FFF.FF", "......FF", "......FG", "......GG"]);
  });
  return c;
};

const coins: Drawing = () => {
  const c = new Canvas();
  // A stack of eight at the back
  c.part((p) => {
    p.rect(17, 7, 12, 21, "b").rect(26, 7, 3, 21, "c").rect(18, 28, 10, 1, "c");
    for (let y = 10; y < 28; y += 3) p.rect(17, y, 12, 1, "d");
  });
  c.part((p) => p.stack(23, 5, [4, 6, 6, 4], "a").stack(23, 6, [3, 3], "b"));
  // The big coin in front
  c.part((p) => p.ball(11, 19, 9.4, 9.4, "abbc"));
  c.part((p) => p.disc(11, 19, 6.4, "B").recolor("B", "A", (x, y) => x + y < 24).recolor("B", "C", (x, y) => x + y > 35));
  c.stamp(8, 15, ["..ww..", ".wwwww", "ww....", ".wwww.", "....ww", "wwwww.", "..ww.."].map((row) => row.replaceAll("w", "D")));
  return c;
};

const rocket: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.stack(16, 23, [3, 3, 3, 2, 2, 1], "c").stack(16, 23, [2, 2, 1, 1], "b").stack(16, 23, [1, 1], "a")); // flame
  // Fins
  c.part((p) => {
    p.stamp(5, 15, ["....BB", "...BBB", "..BBBB", ".BBBBB", "BBBBBB", "BBBBBB", "BBB...", "BB....", "B....."]).mirror({ B: "C" });
    p.recolor("B", "A", (x, y) => p.get(x - 1, y) === "." && y < 20);
  });
  c.part((p) => {
    p.stack(16, 2, [1, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 5, 5, 5, 4], "x");
    p.recolor("x", "w", (x) => x < 14).recolor("x", "y", (x) => x > 19);
    p.recolor("x", "B", (_, y) => y < 7).recolor("w", "A", (_, y) => y < 7).recolor("y", "C", (_, y) => y < 7);
    p.stack(16, 6, [4], "C").recolor("x", "C", (_, y) => y > 19).recolor("w", "B", (_, y) => y > 19).recolor("y", "D", (_, y) => y > 19);
  });
  c.part((p) => p.stack(16, 10, [2, 3, 3, 3, 3, 2], "F").stack(16, 11, [1, 2, 2, 1], "3").rect(15, 11, 1, 1, "1").set(14, 12, "1"));
  return c;
};

const circuit: Drawing = () => {
  const c = new Canvas();
  // Pins on all four sides
  c.part((p) => {
    for (const at of [8, 13, 17, 22]) {
      p.rect(at, 2, 2, 28, "x").rect(at + 1, 2, 1, 28, "y");
      p.rect(2, at, 28, 2, "x").rect(2, at + 1, 28, 1, "y");
    }
  });
  c.part((p) => {
    p.roundRect(6, 6, 20, 20, "B").rect(7, 6, 18, 1, "A").rect(6, 7, 1, 18, "A").rect(7, 25, 18, 1, "C").rect(25, 7, 1, 18, "C");
    p.set(8, 8, "w").set(9, 8, "w").set(8, 9, "w").set(9, 9, "w");
  });
  c.part((p) => p.rect(11, 11, 10, 10, "F").rect(11, 11, 10, 1, "E").rect(11, 11, 1, 10, "E").rect(20, 12, 1, 9, "G").rect(11, 20, 10, 1, "G"));
  c.stamp(13, 13, ["GGGGGG", "G.....", "G.GGGG", "G.G..G", "G.G..G", "GGG..G"]);
  return c;
};

const gamepad: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.roundRect(6, 7, 6, 4, "C").roundRect(20, 7, 6, 4, "D")); // shoulder buttons
  c.part((p) => {
    p.stack(16, 9, [9, 11, 12, 13, 13, 13, 14, 14, 14, 14, 14, 14, 14, 14, 13, 12], "B");
    p.stack(16, 21, [6, 7, 8, 9], ".");
    p.recolor("B", "A", (x, y) => y === 9 || (y === 10 && x < 16) || (x < 4 && y < 17));
    p.recolor("B", "C", (x, y) => y > 21 || x > 28 || (y === 20 && x > 9 && x < 22) || (x > 27 && y > 14));
  });
  c.part((p) => p.rect(9, 12, 2, 6, "x").rect(7, 14, 6, 2, "x").rect(9, 12, 2, 1, "w").rect(7, 15, 2, 1, "y").rect(11, 15, 2, 1, "y").rect(9, 17, 2, 1, "y"));
  for (const [x, y, inks] of [[23, 11, "EF"], [23, 17, "EF"], [20, 14, "wx"], [26, 14, "wx"]] as const)
    c.rect(x - 1, y, 2, 2, inks[1]).set(x - 1, y, inks[0]);
  c.rect(14, 14, 4, 1, "C").rect(14, 16, 4, 1, "C");
  return c;
};

const phone: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.roundRect(7, 2, 18, 28, "z").rect(8, 2, 16, 1, "y").rect(7, 3, 1, 26, "y"));
  c.rect(9, 4, 14, 24, "B").rect(9, 4, 14, 2, "A").rect(9, 22, 14, 6, "C").rect(14, 4, 4, 1, "k");
  const apps = ["wx", "EF", "ef", "hi", "wx", "EF"];
  apps.forEach((inks, i) => {
    const x = 11 + (i % 2) * 6;
    const y = 8 + Math.floor(i / 2) * 5;
    c.rect(x, y, 4, 3, inks[1]).rect(x, y, 4, 1, inks[0]);
  });
  c.rect(13, 25, 6, 1, "w");
  return c;
};

const cloud: Drawing = () => {
  const c = new Canvas();
  c.part((p) => {
    p.disc(13, 11, 8, "A").disc(21.5, 13.5, 6.4, "A").disc(8, 17, 6, "A").disc(24, 18, 5.4, "A").rect(8, 13, 16, 10, "A");
    p.recolor("A", "w", (x, y) => p.get(x + 4, y + 6) === "A").recolor("A", "B", (x, y) => p.get(x + 1, y + 3) === ".");
  });
  // Upload arrow
  c.part((p) => {
    p.stack(16, 14, [1, 2, 3, 4, 5], "F").rect(14, 19, 4, 10, "F").rect(17, 19, 1, 10, "G").rect(17, 18, 4, 1, "G");
    p.rect(14, 19, 1, 10, "E").recolor("F", "E", (x, y) => y < 19 && x + y === 29);
  });
  return c;
};

const shield: Drawing = () => {
  const c = new Canvas();
  const half = [3, 6, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 11, 11, 10, 9, 9, 8, 7, 6, 5, 4, 3, 1];
  c.part((p) => {
    p.stack(16, 2, half, "x").recolor("x", "w", (x) => x < 16).recolor("x", "y", (x, y) => x > 25 || x + y > 44);
    p.stack(16, 7, half.slice(5, -3).map((h) => h - 3), "B");
    p.recolor("B", "C", (x) => x > 15).recolor("B", "A", (x, y) => x < 9 || y === 7);
  });
  c.part((p) => p.line(11, 14, 14, 17, "w", 3).line(14, 17, 20, 11, "w", 3));
  return c;
};

export const MOTIF_ART: Record<Motif, Drawing> = {
  laptop: () => openLaptop({ screen: "accent" }),
  brain, briefcase, robot, palette, chart, coins, rocket, circuit, gamepad, phone, cloud, shield,
  ...MORE_MOTIF_ART,
};
