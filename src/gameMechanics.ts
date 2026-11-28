export const DIRT_GRID_SIZE = 16;
export const FIXED_STEP_MS = 1000 / 60;
export const DIG_RADIUS_INCREMENT = 0.3125;

// Integer radii retain the original square brush. Fractional upgrades gradually
// affect its outer cells instead of rounding away the upgrade or clearing a full ring.
export function getDigCoverage(rowOffset: number, colOffset: number, radius: number) {
  const row = Math.max(0, Math.min(1, radius + 1 - Math.abs(rowOffset)));
  const col = Math.max(0, Math.min(1, radius + 1 - Math.abs(colOffset)));
  return row * col;
}

interface PotatoBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface RockCell {
  r: number;
  c: number;
  health: number;
}

export function getStuckness(potato: PotatoBounds, dirt: number[][], rocks: RockCell[]) {
  const top = Math.floor((potato.y - potato.height / 2) / DIRT_GRID_SIZE);
  const bottom = Math.floor((potato.y + potato.height / 2) / DIRT_GRID_SIZE);
  const left = Math.floor((potato.x - potato.width / 2) / DIRT_GRID_SIZE);
  const right = Math.floor((potato.x + potato.width / 2) / DIRT_GRID_SIZE);
  let stuckness = 0;
  for (let r = top; r <= bottom; r++) {
    for (let c = left; c <= right; c++) {
      stuckness += dirt[r]?.[c] ?? 0;
      const rock = rocks.find(rock => rock.r === r && rock.c === c);
      if (rock && rock.health > 0) stuckness += 6;
    }
  }
  return Math.min(1, stuckness / ((bottom - top + 1) * (right - left + 1) * 0.35));
}

// Leave some resistance so players can still choose between pulling and digging more.
export function isReadyToPull(potato: PotatoBounds, dirt: number[][], rocks: RockCell[]) {
  return getStuckness(potato, dirt, rocks) <= 0.5;
}

export function canGrabPotato(x: number, y: number, potato: PotatoBounds, dirt: number[][], rocks: RockCell[]) {
  const inside = ((x - potato.x) / (potato.width / 2)) ** 2
    + ((y - potato.y) / (potato.height / 2)) ** 2 <= 1;
  const r = Math.floor(y / DIRT_GRID_SIZE);
  const c = Math.floor(x / DIRT_GRID_SIZE);
  const rock = rocks.find(rock => rock.r === r && rock.c === c);
  return inside && (dirt[r]?.[c] ?? 1) <= 0.1
    && (!rock || rock.health <= 0)
    && isReadyToPull(potato, dirt, rocks);
}

// Accumulate elapsed time, independently of the display's refresh rate.
// Discard long stalls to avoid a burst of physics after switching back to the tab.
export function createStepClock(start: number) {
  let previous = start;
  let remainder = 0;
  return (now: number) => {
    remainder += Math.min(250, Math.max(0, now - previous));
    previous = now;
    const steps = Math.floor((remainder + 1e-7) / FIXED_STEP_MS);
    remainder = Math.max(0, remainder - steps * FIXED_STEP_MS);
    return steps;
  };
}
