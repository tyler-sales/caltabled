import Image from "next/image";

type Props = {
  src: string;
  /** Whole multiple of the 32 px drawing, so every pixel stays square. */
  scale: 1 | 2 | 3 | 4 | 6 | 8 | 10;
  /** Leave empty when the text beside it already says the same thing. */
  alt?: string;
  className?: string;
};

export function Sprite({ src, scale, alt = "", className = "" }: Props) {
  const size = 32 * scale;
  // Unoptimized: resampling would blur the pixels.
  return <Image src={src} alt={alt} width={size} height={size} unoptimized loading="eager" className={`sprite ${className}`} />;
}

export const quizSprite = (name: string) => `/sprites/quiz/${name}.png`;
