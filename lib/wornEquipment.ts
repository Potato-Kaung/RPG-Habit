import type { WearablePlacement } from "./equipmentVisuals";

/**
 * Worn variants are separate from shop icons. Their lower-leg fabric is
 * placed behind the original body's trouser hem to hide the rear cuff.
 * All coordinates are relative to the original square character canvas.
 */
function fittedBoots(id: string): WearablePlacement[] {
  return [
    { file: `boots/${id}-left`, left: 36.5, top: 66.5, width: 11.1, height: 14.55 },
    { file: `boots/${id}-right`, left: 49.8, top: 66.5, width: 12.5, height: 14.55 },
  ];
}

export const FITTED_BOOT_PLACEMENTS: Partial<Record<string, WearablePlacement[]>> = {
  "wind-boots": fittedBoots("wind-boots"),
  "iron-greaves": fittedBoots("iron-greaves"),
  "ranger-boots": fittedBoots("ranger-boots"),
  "obsidian-boots": fittedBoots("obsidian-boots"),
};

/**
 * Remove only the old boots and the lowest pixels of the trousers. The
 * replacement includes a small piece of trouser fabric at the cuff.
 * Render the fitted boots first, then this clipped base on top.
 */
export const FITTED_BODY_CLIP =
  "polygon(0 0, 100% 0, 100% 100%, 64% 100%, 64% 69.2%, 35% 69.2%, 35% 100%, 0 100%)";

// These are the visible curved band faces only, not complete ring icons.
// The hidden back half would wrap behind a finger.
function fittedRing(id: string): WearablePlacement {
  return { file: `rings/${id}`, left: 63.1, top: 54.8, width: 1.1, height: 1.9 };
}

export const FITTED_RING_PLACEMENTS: Record<string, WearablePlacement> = {
  default: fittedRing("lucky-ring"),
  "silver-ring": fittedRing("silver-ring"),
  "ruby-ring": fittedRing("ruby-ring"),
  "emerald-ring": fittedRing("emerald-ring"),
  "moonstone-ring": fittedRing("moonstone-ring"),
};
