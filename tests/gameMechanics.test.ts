import assert from 'node:assert/strict';
import test from 'node:test';
import { canGrabPotato, createStepClock, getStuckness, isReadyToPull, getDigCoverage, DIG_RADIUS_INCREMENT } from '../src/gameMechanics';

const potato = { x: 160, y: 300, width: 60, height: 120 };
const grid = (value: number) => Array.from({ length: 30 }, () => Array(20).fill(value));

test('buried potatoes cannot be grabbed, even when tapping their center', () => {
  assert.equal(canGrabPotato(160, 300, potato, grid(1), []), false);
  assert.equal(isReadyToPull(potato, grid(1), []), false);
});

test('digging just a small opening is not enough to start pulling', () => {
  const dirt = grid(1);
  dirt[18][10] = 0;
  assert.equal(canGrabPotato(160, 300, potato, dirt, []), false);
});

test('cleared potatoes can be grabbed only on the exposed body', () => {
  const dirt = grid(0);
  assert.equal(isReadyToPull(potato, dirt, []), true);
  assert.equal(canGrabPotato(160, 300, potato, dirt, []), true);
  assert.equal(canGrabPotato(189, 359, potato, dirt, []), false);
  dirt[18][10] = 1;
  assert.equal(canGrabPotato(160, 300, potato, dirt, []), false);
});

test('rocks block a grab until they are broken and add resistance', () => {
  const dirt = grid(0);
  const rocks = [{ r: 18, c: 10, health: 3 }];
  assert.ok(getStuckness(potato, dirt, rocks) > 0);
  assert.equal(canGrabPotato(160, 300, potato, dirt, rocks), false);
  rocks[0].health = 0;
  assert.equal(canGrabPotato(160, 300, potato, dirt, rocks), true);
});

test('field edges and partially lifted potatoes have finite resistance', () => {
  assert.equal(getStuckness({ ...potato, x: 0, y: 0 }, grid(0), []), 0);
});

test('30, 60, 120 and 144 Hz each perform 600 simulation steps in ten seconds', () => {
  for (const hz of [30, 60, 120, 144]) {
    const advance = createStepClock(0);
    let steps = 0;
    for (let frame = 1; frame <= hz * 10; frame++) steps += advance(frame * 1000 / hz);
    assert.equal(steps, 600, `${hz} Hz`);
  }
});

test('irregular frames retain fractional elapsed time', () => {
  const advance = createStepClock(0);
  const steps = [3, 11, 29, 43, 81, 100].reduce((sum, now) => sum + advance(now), 0);
  assert.equal(steps, 6);
});

test('resuming after a long stall does not run an unbounded catch-up', () => {
  const advance = createStepClock(0);
  assert.equal(advance(60000), 15);
  assert.equal(advance(60000), 0);
});

test('the starting brush still digs exactly the original 3 by 3 cells', () => {
  for (let row = -3; row <= 3; row++) {
    for (let col = -3; col <= 3; col++) {
      assert.equal(getDigCoverage(row, col, 1), Math.abs(row) <= 1 && Math.abs(col) <= 1 ? 1 : 0);
    }
  }
});

test('the first small upgrade affects outer soil gradually without weakening the center', () => {
  const radius = 1 + DIG_RADIUS_INCREMENT;
  assert.equal(getDigCoverage(0, 0, radius), 1);
  assert.equal(getDigCoverage(1, 1, radius), 1);
  assert.equal(getDigCoverage(2, 0, radius), 0.3125);
  assert.equal(getDigCoverage(2, 2, radius), 0.09765625);
  assert.equal(getDigCoverage(3, 0, radius), 0);
});

test('successive upgrades grow the effective digging area at an intermediate pace', () => {
  const areas = [];
  for (let upgrades = 0; upgrades <= 4; upgrades++) {
    let area = 0;
    for (let row = -3; row <= 3; row++) {
      for (let col = -3; col <= 3; col++) area += getDigCoverage(row, col, 1 + upgrades * DIG_RADIUS_INCREMENT);
    }
    areas.push(area);
  }
  assert.deepEqual(areas, [9, 13.140625, 18.0625, 23.765625, 30.25]);
});
