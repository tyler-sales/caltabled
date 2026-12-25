import { Canvas } from "./canvas";

/** An open laptop, facing the viewer. Used by the quiz and as a club motif. */
export function openLaptop({ screen }: { screen: "code" | "accent" }): Canvas {
  const c = new Canvas();
  c.part((p) => p.roundRect(5, 4, 22, 17, "y").rect(6, 4, 20, 1, "x").rect(5, 5, 1, 15, "x"));
  if (screen === "code") {
    c.rect(7, 6, 18, 13, "4").rect(7, 6, 18, 2, "3").rect(8, 6, 1, 1, "f").rect(10, 6, 1, 1, "b").rect(12, 6, 1, 1, "h");
    c.rect(9, 10, 4, 1, "b").rect(14, 10, 6, 1, "1").rect(11, 12, 7, 1, "h").rect(11, 14, 3, 1, "e").rect(15, 14, 6, 1, "1").rect(9, 16, 5, 1, "b");
  } else {
    c.rect(7, 6, 18, 13, "C").rect(7, 6, 18, 1, "B").rect(7, 17, 18, 2, "B");
    c.stamp(8, 8, [
      "..........F.....",
      "..ww.....FF.ww..",
      ".ww......F...ww.",
      "ww......FF....ww",
      ".ww.....F....ww.",
      "..ww...FF...ww..",
      ".......F........",
    ]);
  }
  // Keyboard deck
  c.part((p) => p.poly([[5, 22], [27, 22], [30, 27], [2, 27]], "x").rect(2, 26, 28, 2, "y").rect(2, 26, 28, 1, "w"));
  for (let x = 7; x < 25; x += 3) c.rect(x, 23, 2, 1, "z");
  c.rect(13, 25, 6, 1, "y");
  return c;
}
