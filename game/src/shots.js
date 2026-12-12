// Screenshot staging: ?shot=cover|gate|deep|finish&seed=7 parks the fox at a
// real moment of a real run (explored map, trail, HUD all earned by the same
// code paths), so the screenshots are honest renders of the game itself.
export function shotRequest() {
  const q = new URLSearchParams(location.search);
  const shot = q.get("shot");
  if (!shot) return null;
  return { shot, seed: q.get("seed") || "7" };
}

export const SHOT_PLAN = {
  cover:  { level: 2, along: 0.55, key: false, apples: 2, score: 450,  timeUsed: 38 },
  gate:   { level: 1, along: 0.93, key: true,  apples: 3, score: 780,  timeUsed: 51 },
  deep:   { level: 5, along: 0.45, key: false, apples: 3, score: 2140, timeUsed: 74 },
  finish: { level: 2, along: 1.0,  key: true,  apples: 4, score: 1620, timeUsed: 63 },
};
