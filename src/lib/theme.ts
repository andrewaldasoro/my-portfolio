import { type Tone, toneOf } from "./color";

export type Mode = Tone | "system";

/** What the visitor chose: a mode, and a background for each tone. */
export interface Theme {
  mode: Mode;
  light: string;
  dark: string;
}

/** The tone in use, given the one of the visitor's computer. */
export function activeTone({ mode }: Theme, system: Tone): Tone {
  return mode === "system" ? system : mode;
}

/** The theme with a new color, whose tone decides the mode if it must. */
export function withColor(theme: Theme, color: string, system: Tone): Theme {
  const tone = toneOf(color);
  const mode = tone === activeTone(theme, system) ? theme.mode : tone;
  return { ...theme, mode, [tone]: color };
}
