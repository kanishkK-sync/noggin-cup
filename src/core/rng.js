export function random(seed = 1234567) {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  next.state = () => state;
  return next;
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
