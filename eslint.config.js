import js from '@eslint/js';
import globals from 'globals';

const DOM_GLOBALS = [
  'window',
  'document',
  'navigator',
  'location',
  'history',
  'localStorage',
  'sessionStorage',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'HTMLElement',
  'Audio',
  'Image',
  'MutationObserver',
  'ResizeObserver',
];

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
      'public/**',
      '.browsers/**',
      'release/**',
      'artifacts/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // D2: Pure simulation, match, AI, and tournament modules must never import
    // Phaser, Howler, or depend on DOM globals.
    files: ['src/sim/**/*.js', 'src/match/**/*.js', 'src/ai/**/*.js', 'src/tournament/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.es2022,
      },
    },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'phaser',
              message: 'D2: Pure logic modules must not import Phaser.',
            },
            {
              name: 'howler',
              message: 'D2: Pure logic modules must not import Howler.',
            },
          ],
          patterns: [
            {
              group: [
                '../game/**',
                '../../game/**',
                '../audio/**',
                '../../audio/**',
                '../ui/**',
                '../../ui/**',
                '../persistence/**',
                '../../persistence/**',
              ],
              message:
                'D2: Pure logic modules must stay independent of game/, audio/, ui/, and persistence/.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...DOM_GLOBALS.map((name) => ({
          name,
          message: `D2: Pure logic modules must not access DOM global "${name}".`,
        })),
      ],
    },
  },
  {
    // D6: Howler is the only audio engine; keep Phaser confined to game/.
    files: ['src/**/*.js'],
    ignores: [
      'src/game/**/*.js',
      'src/sim/**/*.js',
      'src/match/**/*.js',
      'src/ai/**/*.js',
      'src/tournament/**/*.js',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'phaser',
              message: 'D2/D9: Phaser imports are confined to src/game/.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['*.config.js', 'tools/**/*.mjs', 'tests/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
  },
  {
    files: [
      'tests/e2e/**/*.js',
      'tools/inspect.mjs',
      'tools/performance.mjs',
      'tools/review.mjs',
      'tools/production-smoke.mjs',
      'tools/check-portable.mjs',
      'tools/soak.mjs',
      'tools/check-published.mjs',
    ],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
  },
];
