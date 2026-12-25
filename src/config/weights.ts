/** Starting guesses. Narrowing traits (size, vibe, format) lead on purpose. Must total 100. */
export const WEIGHTS = {
  vibe: 40, // split below
  interests: 30,
  goals: 20,
  background: 10,
} as const;

/** How the vibe points are shared out. Must total WEIGHTS.vibe. */
export const VIBE_SPLIT = { size: 10, format: 8, gathering: 6, room: 6, structure: 4, role: 3, experience: 3 } as const;

/** A runner-up within this many points can replace a third club with the same main interest. */
export const DIVERSITY_MARGIN = 12;
