import { assetURL } from '../config/assets.js';
const rows = [
  ['bra', 'Brazil', '#f7d62c', '#2268bc'],
  ['cro', 'Croatia', '#ec393e', '#f4f3ec'],
  ['mex', 'Mexico', '#168357', '#e7e9e1'],
  ['cmr', 'Cameroon', '#178352', '#dc3740'],
  ['esp', 'Spain', '#c52b3c', '#e4bb46'],
  ['ned', 'Netherlands', '#f17c29', '#152b45'],
  ['chi', 'Chile', '#dc3548', '#2346a2'],
  ['aus', 'Australia', '#edcf37', '#207754'],
  ['col', 'Colombia', '#ecd42d', '#2545a2'],
  ['gre', 'Greece', '#fafafa', '#3685cb'],
  ['civ', 'Ivory Coast', '#f38b31', '#20824d'],
  ['jpn', 'Japan', '#2459bc', '#fafafa'],
  ['uru', 'Uruguay', '#73bde1', '#1c3046'],
  ['crc', 'Costa Rica', '#d72d3e', '#2e4c91'],
  ['eng', 'England', '#f6f3e9', '#ce3b43'],
  ['ita', 'Italy', '#3275d0', '#f6f5ef'],
  ['sui', 'Switzerland', '#d53142', '#fafafa'],
  ['ecu', 'Ecuador', '#efd232', '#3561ab'],
  ['fra', 'France', '#23499b', '#e8e8e5'],
  ['hon', 'Honduras', '#f6f6f2', '#3587ca'],
  ['arg', 'Argentina', '#87c7e8', '#f5f5ed'],
  ['bih', 'Bosnia and Herzegovina', '#315cc0', '#ebcd38'],
  ['irn', 'Iran', '#f2f1e8', '#cf3b49'],
  ['nga', 'Nigeria', '#258862', '#f2f4ed'],
  ['ger', 'Germany', '#eeeae1', '#252b34'],
  ['por', 'Portugal', '#b9233b', '#2d775e'],
  ['gha', 'Ghana', '#f5f0e3', '#cfa133'],
  ['usa', 'United States', '#e7eae6', '#2c4d87'],
  ['bel', 'Belgium', '#c72b3f', '#242f3c'],
  ['alg', 'Algeria', '#e7ece2', '#268861'],
  ['rus', 'Russia', '#9c2542', '#d9c792'],
  ['kor', 'South Korea', '#df3e50', '#264b94'],
];
export const TEAMS = rows.map(([id, name, color, trim], i) => ({
  id,
  name,
  color,
  trim,
  group: 'ABCDEFGH'[Math.floor(i / 4)],
  head: (i * 3 + Math.floor(i / 8)) % 8,
  number: [10, 9, 7, 11][i % 4],
}));
export const TEAM = Object.fromEntries(TEAMS.map((t) => [t.id, t]));
export const GROUPS = Object.fromEntries(
  'ABCDEFGH'.split('').map((g) => [g, TEAMS.filter((t) => t.group === g).map((t) => t.id)]),
);
export const flag = (id) => assetURL(`assets/flags/${id}.svg`);
