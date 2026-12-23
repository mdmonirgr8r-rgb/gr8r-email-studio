/**
 * A glyph is authored as semantic vector parts rather than as one flat drawing.
 * Every style renderer builds its own artwork out of the same parts.
 */
export interface Shape {
  /** Main closed silhouette (even-odd). */ b?: string;
  /** Secondary closed shape, stacked above the main one. */ s?: string;
  /** Strokes that sit on top of the closed shapes. */ d?: string;
  /** Strokes that stand on their own, outside any closed shape. */ o?: string;
  /** Solid marks on top of the closed shapes. */ f?: string;
  /** Solid marks outside the closed shapes. */ g?: string;
  /** Region cut away from b, s, d and f (makes room for a badge). */ k?: string;
  /** With a status: free strokes of the base drawing, trimmed by k. */ ho?: string;
  /** With a status: free solid marks of the base drawing, trimmed by k. */ hg?: string;
  /** Secondary shape overlaps and occludes the main one. */ x?: 1;
}
export type AnimationId =
  | 'ring' | 'beat' | 'spin' | 'bounce' | 'nudge-right' | 'nudge-left' | 'nudge-up' | 'nudge-down'
  | 'pop' | 'draw' | 'open' | 'pulse' | 'wiggle' | 'float' | 'blink' | 'tilt' | 'flip' | 'drop' | 'fly'
  | 'fade-in' | 'fade-out' | 'scale-in' | 'scale-out' | 'slide-reveal' | 'loader' | 'press';
export type Authored = [id: string, tags: string, shape: Shape, anim?: string, sound?: string];
export interface Glyph {
  id: string; name: string; category: string; tags: string[]; keywords: string[]; description: string;
  shape: Shape;
  /** Signature motion spec, resolved by motionOf(). */ anim: string;
  /** Sound profile id, see SOUND_PROFILES. */ sound: string; version: string;
  /** Set when the glyph is a host icon plus a status badge. */ base?: string;
  /** Set when a small symbol sits inside a blank object. */ frame?: string;
  /** An original drawing, an original with a status badge, or a symbol inside a frame. */ kind: 'glyph' | 'badge' | 'pair';
}
