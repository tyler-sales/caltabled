import { Canvas, type Drawing } from "./canvas";

/** The favicon: a tabling booth, simplified until it survives at 16 px. */
const icon: Drawing = () => {
  const c = new Canvas();
  c.part((p) => p.rect(4, 12, 3, 17, "x").rect(6, 12, 1, 17, "y").rect(25, 12, 3, 17, "x").rect(27, 12, 1, 17, "y"));
  c.part((p) => p.rect(2, 20, 28, 9, "3").rect(2, 20, 28, 2, "1").rect(27, 22, 3, 7, "4"));
  c.part((p) => {
    for (let i = 0; i < 5; i++) {
      const [hi, body, lo] = i % 2 ? "wwx" : "abc";
      const x = i * 6 - 1 + 2;
      p.rect(x, 3, 6, 2, hi).rect(x, 5, 6, 6, body).rect(x, 11, 6, 2, lo).rect(x + 1, 13, 4, 1, lo);
    }
    p.rect(0, 0, 2, 32, ".").rect(30, 0, 2, 32, ".").rect(2, 3, 1, 2, ".").rect(29, 3, 1, 2, ".");
  });
  return c;
};

export const ICON_ART = { icon };
