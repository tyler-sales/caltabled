import { Canvas, type Drawing } from "./canvas";
import { openLaptop } from "./shared-art";

/** A tall, slender clock tower with a belfry, a steep spire and corner finials. */
const campanile: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.ball(7, 26.5, 3.4, 3.4, "hij").ball(25, 26.5, 3.4, 3.4, "hij")); // trees
  // Shaft with recessed channels
  c.part((p) => {
    p.rect(12, 9, 8, 18, "x").rect(12, 9, 2, 18, "w").rect(18, 9, 2, 18, "y");
    p.rect(14, 22, 1, 4, "y").rect(17, 22, 1, 4, "y");
  });
  c.rect(13, 9, 2, 3, "4").rect(17, 9, 2, 3, "4").rect(15, 9, 2, 3, "w"); // belfry arches
  c.part((p) => p.rect(11, 5, 1, 3, "b").rect(20, 5, 1, 3, "c"));
  c.part((p) => {
    p.stack(16, 2, [1, 1, 2, 2, 3, 4], "2").recolor("2", "3", (x) => x > 16);
    p.rect(15, 2, 2, 1, "b").rect(14, 4, 1, 2, "1").rect(13, 6, 1, 1, "1");
  });
  c.part((p) => p.rect(11, 12, 10, 1, "w").rect(18, 12, 3, 1, "y"));
  // Clock
  c.part((p) => p.stack(16, 14, [2, 3, 3, 3, 3, 2], "a").recolor("a", "b", (x, y) => x + y > 35));
  c.rect(15, 15, 1, 3, "k").rect(16, 17, 2, 1, "k");
  c.part((p) => p.rect(10, 27, 12, 2, "x").rect(10, 27, 12, 1, "w").rect(20, 28, 2, 1, "y"));
  return c;
};

/** A club table with a striped canopy, flyers and a cup of pens. */
const booth: Drawing = () => {
  const c = new Canvas();
  // Poles
  c.part((p) => p.rect(4, 10, 2, 18, "x").rect(5, 10, 1, 18, "y").rect(26, 10, 2, 18, "x").rect(27, 10, 1, 18, "y"));
  // Things on the table
  c.part((p) => p.rect(8, 15, 6, 4, "w").rect(9, 16, 4, 1, "3").rect(9, 18, 3, 1, "y"));
  c.part((p) => p.rect(20, 14, 1, 3, "f").rect(22, 13, 1, 4, "i").rect(19, 16, 5, 3, "2").rect(23, 16, 1, 3, "3"));
  // Table and cloth
  c.part((p) => {
    p.rect(2, 19, 28, 2, "2").rect(2, 19, 28, 1, "1").rect(3, 21, 26, 7, "3");
    p.rect(27, 21, 2, 7, "4");
    for (const x of [8, 14, 20]) p.rect(x, 22, 1, 6, "4");
  });
  c.part((p) => p.stamp(13, 21, ["..bb..", ".abbc.", "bbbbbc", ".bbbc.", ".b..c."]));
  // Canopy: stripes that hang as scallops
  c.part((p) => {
    for (let i = 0; i < 7; i++) {
      const [body, shade] = i % 2 ? ["w", "x"] : ["b", "c"];
      const x = 2 + i * 4;
      p.poly([[5 + i * 3.15, 3], [5 + (i + 1) * 3.15, 3], [x + 4, 9], [x, 9]], body);
      p.rect(x, 9, 4, 2, shade).rect(x + 1, 11, 2, 1, shade);
    }
    p.recolor("b", "a", (_, y) => y === 3).recolor("x", "w", (_, y) => y === 9);
  });
  return c;
};

/** A twin-bell alarm clock. */
const clock: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.line(8, 26, 6, 28, "c", 2).line(22, 26, 24, 28, "d", 2)); // feet
  c.part((p) => p.rect(15, 2, 2, 7, "y").rect(13, 2, 6, 2, "x")); // hammer
  c.part((p) => p.disc(8, 7.5, 4.6, "b").light("b", "a", "c"));
  c.part((p) => p.disc(24, 7.5, 4.6, "b").light("b", "a", "c"));
  c.part((p) => p.ball(16, 18, 11, 11, "effg"));
  c.part((p) => p.disc(16, 18, 7.4, "x").fill((x, y) => Math.hypot(x - 16, y - 18) <= 7.4 && Math.hypot(x - 17, y - 19) <= 7.4, "w"));
  c.rect(15, 11, 2, 1, "z").rect(15, 24, 2, 1, "z").rect(9, 17, 1, 2, "z").rect(22, 17, 1, 2, "z");
  c.rect(15, 13, 2, 6, "k").line(17, 18, 19, 20, "f", 2).rect(15, 17, 2, 2, "k");
  return c;
};

/** Two stone pillars with globe lamps under an arch of green ironwork. */
const gate: Drawing = () => {
  const c = new Canvas();
  // Doors: slim gold-tipped bars, left open so the page shows through
  for (const x of [9, 12, 15]) {
    c.rect(x, 15, 1, 14, "i").rect(31 - x, 15, 1, 14, "j");
    c.set(x, 14, "b").set(31 - x, 14, "b");
  }
  c.rect(8, 17, 16, 1, "j").rect(8, 24, 16, 1, "j").rect(8, 28, 16, 1, "j");
  // Arch, thickest at the crown
  c.part((p) => {
    p.stack(16, 4, [4, 6, 8, 9, 9, 9, 9, 9], "i").stack(16, 9, [4, 6, 7], ".");
    p.recolor("i", "h", (x, y) => y === 4 || (y < 8 && p.get(x - 1, y) === "."));
    p.recolor("i", "j", (x, y) => p.get(x, y + 1) === ".");
    p.rect(12, 6, 2, 1, "b").rect(18, 6, 2, 1, "b").set(10, 8, "b").set(21, 8, "b");
  });
  c.part((p) => p.stack(16, 2, [1, 2, 2, 1], "b").set(14, 3, "a").set(15, 2, "a").set(17, 4, "c").set(16, 5, "c"));
  for (const left of [2, 24]) {
    c.part((p) => p.rect(left, 12, 6, 15, "x").rect(left, 12, 1, 15, "w").rect(left + 4, 12, 2, 15, "y").rect(left + 2, 15, 1, 9, "y"));
    c.part((p) => p.rect(left, 11, 6, 2, "x").rect(left, 11, 6, 1, "w"));
    c.part((p) => p.rect(left, 26, 6, 3, "x").rect(left, 26, 6, 1, "w").rect(left, 28, 6, 1, "y"));
    // Globe lamp
    c.part((p) => p.stack(left + 3, 4, [2, 3, 3, 3, 2], "a").rect(left + 1, 5, 2, 2, "w").recolor("a", "b", (x, y) => x - left + y > 9).rect(left + 2, 9, 2, 1, "c"));
  }
  return c;
};

/** A columned library with lit windows and wide steps. */
const library: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.rect(4, 12, 24, 12, "4").rect(4, 12, 24, 2, "k"));
  for (const x of [8, 15, 22]) c.rect(x, 16, 2, 5, "b").rect(x, 16, 2, 1, "a").rect(x, 20, 2, 1, "c");
  for (const x of [4, 11, 18, 25])
    c.part((p) => p.rect(x, 14, 3, 9, "x").rect(x, 14, 1, 9, "w").rect(x + 2, 14, 1, 9, "y"));
  // Entablature and pediment
  c.part((p) => p.rect(3, 11, 26, 2, "x").rect(3, 11, 26, 1, "w"));
  c.part((p) => {
    p.stack(16, 3, [2, 4, 6, 8, 10, 12, 14], "2").recolor("2", "1", (x) => x < 14).recolor("2", "3", (x) => x > 17);
    p.stack(16, 5, [2, 4, 6, 8], "x");
  });
  c.stamp(14, 6, [".bb.", "bbbc", ".cc."]); // medallion
  // Steps
  c.part((p) => p.rect(3, 23, 26, 2, "x").rect(3, 23, 26, 1, "w"));
  c.part((p) => p.rect(2, 26, 28, 3, "x").rect(2, 26, 28, 1, "w").rect(2, 28, 28, 1, "y"));
  return c;
};

/** A round mug on a saucer with two curls of steam. */
const coffee: Drawing = () => {
  const c = new Canvas();
  for (const x of [8, 14]) c.stamp(x, 2, [".yy.", "yy..", "yy..", ".yy.", "..yy", "..yy", ".yy."]);
  c.part((p) => p.stack(13, 25, [10, 11, 10, 7], "x").rect(3, 26, 20, 1, "w").rect(6, 28, 14, 1, "y"));
  // Handle: wide enough that the outline leaves the hole open
  c.part((p) => p.stamp(21, 13, ["2222222.", "22222223", ".....223", "......23", "......23", "......23", ".....233", "22222333", "3333333."]));
  c.part((p) => {
    p.stack(13, 11, [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 8, 8, 7, 6, 5], "2");
    p.recolor("2", "3", (x, y) => x > 17 - Math.max(0, y - 20) * 0.5).rect(6, 15, 2, 5, "1").rect(7, 20, 1, 2, "1");
  });
  // Rim and coffee
  c.part((p) => p.stack(13, 10, [8, 9, 9, 8], "1").stack(13, 11, [7, 7], "q").rect(8, 12, 9, 1, "o"));
  c.stamp(10, 16, [".w.w.", "wwwww", "wwwww", ".www.", "..w.."]);
  return c;
};

/** A wall calendar with one day marked. */
const calendar: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.roundRect(3, 5, 26, 24, "w").rect(4, 27, 24, 2, "y").rect(3, 26, 26, 1, "x").rect(28, 12, 1, 14, "x"));
  c.part((p) => p.roundRect(3, 5, 26, 7, "f").rect(3, 10, 26, 2, "f").rect(4, 5, 24, 1, "e").rect(3, 11, 26, 1, "g"));
  for (const x of [8, 22]) c.part((p) => p.rect(x, 2, 2, 7, "x").rect(x + 1, 2, 1, 7, "y"));
  for (let day = 1; day < 14; day++) c.rect(5 + (day % 5) * 5, 14 + Math.floor(day / 5) * 4, 3, 3, "y");
  c.part((p) => p.roundRect(19, 17, 5, 5, "b").rect(20, 17, 3, 1, "a").rect(20, 21, 3, 1, "c"));
  return c;
};

/** A pennant planted on a green hill. */
const flag: Drawing = () => {
  const c = new Canvas();
  c.part((p) => {
    p.stack(16, 22, [5, 8, 10, 11, 12, 13, 14, 14], "i");
    p.stack(14, 22, [3, 5, 5, 3], "h").recolor("i", "j", (x, y) => x > 18 && x + y > 48);
  });
  c.rect(7, 27, 2, 1, "h").rect(17, 27, 2, 1, "j");
  c.part((p) => p.rect(10, 4, 2, 21, "m").rect(11, 4, 1, 21, "o").rect(10, 2, 2, 2, "b"));
  c.part((p) => p.stamp(12, 4, [
    "eeee........eee.",
    "ffffee...eeefff.",
    "ffffffeeefffff..",
    "ffffffffffffff..",
    "fffffffffffff...",
    "ffffffffffffff..",
    "ffffffgggfffffg.",
    "ffffgg...ggffffg",
    "gggg.......gggg.",
  ]));
  return c;
};

/** A two-leaf seedling in a clay pot. */
const sprout: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.rect(15, 9, 2, 11, "i").rect(16, 9, 1, 11, "j"));
  c.part((p) => p.stamp(3, 5, [
    ".hhhhh.......",
    "hhhhhhhh.....",
    "hiiihhhhh....",
    "iiiiiihhhh...",
    ".iiiiiiihhh..",
    ".iiiiiiiiihh.",
    "..iijjjiiiii.",
    "....jjjjjjjii",
    "........jjjj.",
  ]));
  c.part((p) => p.stamp(16, 2, [
    "......hhhhh..",
    "....hhhhhhhi.",
    "...hhhhhhiii.",
    "..hhhhhiiiii.",
    ".hhhhiiiiiij.",
    ".hhiiiiiiij..",
    "hiiiiiiijj...",
    "iiiijjjj.....",
    ".jjj.........",
  ]));
  c.part((p) => p.poly([[7, 20], [25, 20], [22, 29], [10, 29]], "c").poly([[19, 20], [25, 20], [22, 29], [18, 29]], "d").poly([[8, 20], [11, 20], [12.5, 29], [10, 29]], "m"));
  c.part((p) => p.rect(6, 18, 20, 4, "c").rect(6, 18, 20, 1, "m").rect(21, 19, 5, 3, "d"));
  return c;
};

/** A gold cup with two handles on a dark plinth. */
const trophy: Drawing = () => {
  const c = new Canvas();
  for (const x of [8, 24])
    c.part((p) => p.fill((px, py) => {
      const d = Math.hypot((px - x) / 6, (py - 9) / 6);
      return d <= 1 && d > 0.62;
    }, x === 8 ? "b" : "c"));
  c.part((p) => p.rect(14, 18, 4, 6, "b").rect(16, 18, 2, 6, "c").rect(12, 22, 8, 2, "b").rect(17, 22, 3, 2, "c"));
  c.part((p) => {
    p.fill((x, y) => x > 8 && x < 24 && y > 3 && y < 20 && (y < 10 || Math.hypot((x - 16) / 8, (y - 10) / 9) <= 1), "b");
    p.recolor("b", "c", (x, y) => x > 20 - Math.max(0, y - 12) * 0.3);
    p.rect(10, 5, 2, 8, "a").rect(11, 13, 1, 2, "a");
  });
  c.part((p) => p.rect(7, 2, 18, 2, "a").rect(18, 2, 7, 2, "b"));
  c.stamp(13, 7, ["..ww..", "wwwwww", ".wwww.", ".w..w."].map((r) => r.replaceAll("w", "d")));
  c.part((p) => p.rect(9, 24, 14, 5, "3").rect(9, 24, 14, 1, "2").rect(20, 25, 3, 4, "4").rect(13, 26, 6, 2, "b"));
  return c;
};

/** A school backpack seen from the front. */
const backpack: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.fill((x, y) => { // top loop
    const d = Math.hypot((x - 16) / 4.4, (y - 6) / 4.2);
    return y < 7 && d <= 1 && d > 0.5;
  }, "4").recolor("4", "3"));
  c.part((p) => p.roundRect(3, 15, 4, 11, "c").rect(3, 16, 1, 9, "b").roundRect(25, 15, 4, 11, "d"));
  c.part((p) => {
    p.fill((x, y) => x > 6 && x < 26 && y > 5 && y < 29 && (y > 14 || Math.hypot((x - 16) / 10, (y - 14.5) / 9.5) <= 1), "2");
    p.set(6, 28, ".").set(25, 28, ".");
    p.recolor("2", "3", (x, y) => (x > 22 || y > 27));
    p.rect(8, 11, 1, 5, "1").rect(9, 9, 1, 2, "1").rect(10, 8, 2, 1, "1");
  });
  c.line(9, 13, 22, 13, "4").rect(21, 13, 2, 3, "b"); // zip
  c.part((p) => p.roundRect(9, 18, 14, 9, "b").rect(10, 18, 12, 1, "a").rect(20, 19, 3, 7, "c").rect(10, 26, 12, 1, "c"));
  c.rect(10, 21, 12, 1, "d").rect(15, 21, 2, 3, "w");
  return c;
};

/** Three stacked books: two spines out, the middle one showing its pages. */
const books: Drawing = () => {
  const c = new Canvas();
  const spine = (x: number, y: number, w: number, [hi, base, lo]: string) =>
    c.part((p) => {
      p.roundRect(x, y, w, 8, base).rect(x + 1, y, w - 2, 2, hi).rect(x + 1, y + 6, w - 2, 2, lo);
      for (const band of [x + 3, x + w - 5]) p.rect(band, y, 2, 8, "b").rect(band, y, 2, 2, "a").rect(band, y + 6, 2, 2, "c");
      p.rect(x + 8, y + 3, w - 16, 2, hi);
    });
  spine(2, 21, 28, "123");
  c.part((p) => {
    p.roundRect(4, 12, 25, 8, "f").rect(5, 12, 24, 1, "e").rect(5, 19, 24, 1, "g").rect(28, 12, 1, 8, "f");
    p.rect(7, 14, 22, 4, "w").rect(7, 15, 22, 1, "x").rect(7, 17, 22, 1, "y");
  });
  spine(3, 3, 23, "hij");
  return c;
};

/** A shooting star with a three-band trail. */
const star: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.line(3, 20, 12, 11, "f", 3).line(3, 26, 14, 15, "c", 3).line(9, 26, 18, 17, "3", 3));
  c.part((p) => {
    const points = Array.from({ length: 10 }, (_, i) => {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 5 : 11;
      return [19 + r * Math.cos(angle), 13.4 + r * Math.sin(angle)] as const;
    });
    p.poly(points, "b");
    p.recolor("b", "c", (x, y) => x - 19 > Math.max(1, (15 - y) * 1.6) || (x > 22 && y > 15));
    p.recolor("b", "a", (x, y) => (x === 18 && y > 3 && y < 11) || (y === 10 && x < 19) || (y === 11 && x < 14));
  });
  return c;
};

export const QUIZ_ART = {
  campanile, booth, clock, gate, laptop: () => openLaptop({ screen: "code" }), library, coffee,
  calendar, flag, sprout, trophy, backpack, books, star,
} satisfies Record<string, Drawing>;
