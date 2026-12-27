import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve('public/assets/images');
const write = (name, svg) => {
  const p = path.join(root, name);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, svg);
};
const wrap = (body, w = 120, h = 120) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const skins = [
  ['#f8c69d', '#c77b55'],
  ['#a96c42', '#713e2c'],
  ['#ebba8e', '#b77b54'],
  ['#d99260', '#9c5438'],
  ['#704330', '#452b23'],
  ['#e8b18f', '#ae6d4f'],
  ['#b67d51', '#7a4e31'],
  ['#f2c9a6', '#bd8a66'],
];
const hairs = [
  'M21 44Q14 12 39 17L46 7L54 15L67 5L71 14L87 9L83 20Q105 19 99 49L89 33Q55 39 34 29L29 48Z',
  'M19 48Q9 29 22 24Q16 10 34 11Q39 1 51 9Q62 -1 72 9Q88 0 94 16Q110 15 104 33L99 49L86 36Q58 44 32 33L29 49Z',
  'M20 48Q10 19 36 13Q76 -1 96 20L101 49L91 44L85 27Q55 39 31 30L29 48Z',
  'M18 47L19 22L27 28L29 12L40 21L49 3L58 16L73 5L77 19L93 11L91 28L102 25L99 49L87 39Q58 43 32 35L29 49Z',
  'M19 46Q12 15 36 13Q70 0 91 14Q104 24 99 48L90 44L87 31Q57 36 32 31L29 47Z',
  'M19 48Q7 17 34 13Q62 -2 87 13Q104 16 101 46L91 43L86 24Q73 18 63 31Q45 43 30 33L29 47Z',
  'M19 48Q12 23 26 21L30 12L40 15L47 7L57 12L68 7L77 16L87 14L96 24L100 48L89 43L87 31Q60 37 32 32L29 48Z',
  'M19 47Q9 17 35 12Q72 -1 95 18L101 49L90 44L84 28Q60 40 30 31L28 48Z',
];
for (let i = 0; i < 8; i++) {
  const [skin, shade] = skins[i],
    hair = ['#23212b', '#242126', '#603c27', '#25222b', '#241b1c', '#b78843', '#201b1c', '#764931'][i];
  write(
    `players/head_${String(i + 1).padStart(2, '0')}.svg`,
    wrap(
      `<defs><linearGradient id="s" x2=".8" y2="1"><stop stop-color="${skin}"/><stop offset="1" stop-color="${shade}"/></linearGradient><linearGradient id="h" x2="0" y2="1"><stop stop-color="${hair}"/><stop offset="1" stop-color="#1e1920"/></linearGradient></defs><g stroke="#29212a" stroke-width="3.5" stroke-linejoin="round"><ellipse cx="21" cy="61" rx="10" ry="14" fill="${shade}"/><ellipse cx="99" cy="61" rx="10" ry="14" fill="${shade}"/><path d="M23 38Q27 14 60 15Q94 14 97 40L96 77Q93 101 61 107Q29 103 24 80Z" fill="url(#s)"/><path d="${hairs[i]}" fill="url(#h)"/><path d="M34 42Q43 43 52 47M69 47Q81 42 87 43" fill="none" stroke="${hair}" stroke-width="5" stroke-linecap="round"/><ellipse cx="43" cy="59" rx="8" ry="9" fill="#fff9eb"/><ellipse cx="78" cy="59" rx="8" ry="9" fill="#fff9eb"/></g><ellipse cx="46" cy="61" rx="4" ry="5.5" fill="#252535"/><ellipse cx="81" cy="61" rx="4" ry="5.5" fill="#252535"/><circle cx="48" cy="58" r="2" fill="white"/><circle cx="83" cy="58" r="2" fill="white"/><path d="M59 59L55 76Q61 80 67 74" fill="none" stroke="${shade}" stroke-width="3" stroke-linecap="round"/><ellipse cx="36" cy="77" rx="7" ry="3" fill="#eb9b80" opacity=".4"/><path d="M49 87Q61 91 74 85Q64 95 49 87Z" fill="#fff8e9" stroke="#5c372e" stroke-width="2"/>${i === 2 || i === 5 ? `<path d="M30 80Q36 95 46 96M91 80Q86 96 76 98" fill="none" stroke="${hair}" stroke-width="5" stroke-linecap="round"/>` : ''}<path d="M31 23Q49 13 73 17" stroke="#fff" opacity=".12" stroke-width="4" fill="none"/>`,
    ),
  );
}
write(
  'ball/ball.svg',
  wrap(
    '<defs><radialGradient id="b" cx=".3" cy=".25" r=".8"><stop stop-color="#fff"/><stop offset=".6" stop-color="#e8f2ef"/><stop offset="1" stop-color="#8baba7"/></radialGradient></defs><circle cx="60" cy="60" r="54" fill="url(#b)" stroke="#26333b" stroke-width="3"/><g fill="#202b38" stroke="#344650" stroke-width="2"><path d="M48 40L70 37L83 56L69 76L46 69L38 51Z"/><path d="M21 22L41 11L44 24L31 39L15 37Z"/><path d="M84 15L101 29L106 46L91 42L79 26Z"/><path d="M12 63L24 69L30 88L22 97L10 78Z"/><path d="M48 98L67 92L82 103L66 113L48 111Z"/><path d="M100 69L113 63L108 87L94 99L90 85Z"/></g><g fill="none" stroke="#617e84" stroke-width="2"><path d="M44 24L48 40M79 26L70 37M91 42L83 56M90 85L69 76M67 92L69 76M30 88L46 69M24 69L38 51M31 39L38 51"/></g><ellipse cx="40" cy="28" rx="14" ry="7" fill="white" opacity=".5"/>',
  ),
);
write(
  'players/boot.svg',
  wrap(
    '<path d="M12 22L56 22L61 43Q92 40 108 63L107 79L12 79Z" fill="#f8f2dd" stroke="#182432" stroke-width="6" stroke-linejoin="round"/><path d="M16 74H106M35 35L63 53M36 47L63 62" stroke="#182432" stroke-width="5"/><path d="M23 81V88M47 81V88M79 81V88M99 81V88" stroke="#182432" stroke-width="6"/>',
    120,
    100,
  ),
);
write(
  'ui/trophy.svg',
  wrap(
    '<defs><linearGradient id="g"><stop stop-color="#a77826"/><stop offset=".35" stop-color="#ffe69b"/><stop offset=".55" stop-color="#f4c64e"/><stop offset="1" stop-color="#a77522"/></linearGradient></defs><g stroke="#745627" stroke-width="3" fill="url(#g)"><path d="M27 23H12V42Q12 64 39 66L41 55Q22 55 22 37H29M93 23H108V42Q108 64 81 66L79 55Q98 55 98 37H91"/><path d="M28 13H92L85 55Q81 72 66 76V92L86 99V110H34V99L54 92V76Q38 72 35 55Z"/></g><path d="M60 29L65 40L77 41L68 49L71 61L60 55L49 61L52 49L43 41L55 40Z" fill="#fff1b6"/><path d="M39 20L43 53" stroke="#fff4ce" stroke-width="4" stroke-linecap="round"/><rect x="40" y="104" width="40" height="4" rx="2" fill="#543c27"/>',
  ),
);
write(
  'ui/favicon.svg',
  wrap(
    '<rect width="120" height="120" rx="28" fill="#c9f36a"/><path d="M25 90V30H41L78 66V30H95V90H78L42 53V90Z" fill="#152b26"/>',
  ),
);
for (let i = 1; i <= 8; i++) {
  const name = `players/head_${String(i).padStart(2, '0')}`;
  const source = fs.readFileSync(path.join(root, `${name}.svg`), 'utf8');
  write(
    `${name}_sad.svg`,
    source
      .replace('M49 87Q61 91 74 85Q64 95 49 87Z', 'M49 91Q61 82 74 90Q62 87 49 91Z')
      .replace('fill="#fff8e9" stroke="#5c372e"', 'fill="#6b3d33" stroke="#5c372e"'),
  );
}
console.log('Created 20 original SVG assets.');
