/** Local asset manifest. Procedural stadium and jersey artwork lives in src/game/. */
// The portable build supplies embedded URLs. The hosted build uses relative paths.
export const assetURL = (path) => globalThis.nogginAssets?.[path] ?? path;

export const IMAGE_ASSETS = {
  ...Object.fromEntries(
    Array.from({ length: 8 }, (_, i) => [
      'head' + (i + 1),
      'assets/images/players/head_' + String(i + 1).padStart(2, '0') + '.svg',
    ]),
  ),
  ...Object.fromEntries(
    Array.from({ length: 8 }, (_, i) => [
      'headSad' + (i + 1),
      'assets/images/players/head_' + String(i + 1).padStart(2, '0') + '_sad.svg',
    ]),
  ),
  ball: 'assets/images/ball/ball.svg',
  boot: 'assets/images/players/boot.svg',
  trophy: 'assets/images/ui/trophy.svg',
  favicon: 'assets/images/ui/favicon.svg',
};

export const FLAG_CODES = [
  'bra',
  'cro',
  'mex',
  'cmr',
  'esp',
  'ned',
  'chi',
  'aus',
  'col',
  'gre',
  'civ',
  'jpn',
  'uru',
  'crc',
  'eng',
  'ita',
  'sui',
  'ecu',
  'fra',
  'hon',
  'arg',
  'bih',
  'irn',
  'nga',
  'ger',
  'por',
  'gha',
  'usa',
  'bel',
  'alg',
  'rus',
  'kor',
];

export const FLAG_ASSETS = Object.fromEntries(
  FLAG_CODES.map((code) => [code, `assets/flags/${code}.svg`]),
);

export const AUDIO_ASSETS = {
  kick: {
    src: ['assets/audio/sfx/kick.ogg', 'assets/audio/sfx/kick.mp3'],
    loop: false,
    maxDurationSec: 0.4,
    channels: 1,
  },
  header: {
    src: ['assets/audio/sfx/header.ogg', 'assets/audio/sfx/header.mp3'],
    loop: false,
    maxDurationSec: 0.4,
    channels: 1,
  },
  bounce: {
    src: ['assets/audio/sfx/bounce.ogg', 'assets/audio/sfx/bounce.mp3'],
    loop: false,
    maxDurationSec: 0.3,
    channels: 1,
  },
  post: {
    src: ['assets/audio/sfx/post.ogg', 'assets/audio/sfx/post.mp3'],
    loop: false,
    maxDurationSec: 0.8,
    channels: 1,
  },
  whistleStart: {
    src: ['assets/audio/sfx/whistle_start.ogg', 'assets/audio/sfx/whistle_start.mp3'],
    loop: false,
    maxDurationSec: 1.0,
    channels: 1,
  },
  whistleEnd: {
    src: ['assets/audio/sfx/whistle_end.ogg', 'assets/audio/sfx/whistle_end.mp3'],
    loop: false,
    maxDurationSec: 2.5,
    channels: 1,
  },
  goalCheer: {
    src: ['assets/audio/sfx/goal_cheer.ogg', 'assets/audio/sfx/goal_cheer.mp3'],
    loop: false,
    minDurationSec: 2.0,
    maxDurationSec: 4.0,
    channels: 1,
  },
  crowdLoop: {
    src: ['assets/audio/sfx/crowd_loop.ogg', 'assets/audio/sfx/crowd_loop.mp3'],
    loop: true,
    minDurationSec: 10.0,
    maxDurationSec: 20.0,
    channels: 2,
  },
  uiMove: {
    src: ['assets/audio/sfx/ui_move.ogg', 'assets/audio/sfx/ui_move.mp3'],
    loop: false,
    maxDurationSec: 0.2,
    channels: 1,
  },
  uiSelect: {
    src: ['assets/audio/sfx/ui_select.ogg', 'assets/audio/sfx/ui_select.mp3'],
    loop: false,
    maxDurationSec: 0.2,
    channels: 1,
  },
  uiBack: {
    src: ['assets/audio/sfx/ui_back.ogg', 'assets/audio/sfx/ui_back.mp3'],
    loop: false,
    maxDurationSec: 0.2,
    channels: 1,
  },
  menuLoop: {
    src: ['assets/audio/music/menu_loop.ogg', 'assets/audio/music/menu_loop.mp3'],
    loop: true,
    minDurationSec: 30.0,
    maxDurationSec: 90.0,
    channels: 2,
  },
  championFanfare: {
    src: ['assets/audio/music/champion_fanfare.ogg', 'assets/audio/music/champion_fanfare.mp3'],
    loop: false,
    minDurationSec: 4.0,
    maxDurationSec: 10.0,
    channels: 2,
  },
};

export const FONT_ASSETS = {
  lilitaOne: 'assets/fonts/lilita_one_regular.woff2',
  nunitoVariable: 'assets/fonts/nunito_variable.woff2',
};
