import Phaser from 'phaser';
import { assetURL } from '../config/assets.js';
import { drawStadium } from './stadium.js';
import { TEAM, TEAMS, flag } from '../data/teams.js';
import { createWorld, FIELD, PLAYER, pose } from '../sim/world.js';

const view = 1280 / FIELD.width,
  floor = FIELD.ground * view;
const onScreen = (p) => ({ ...p, x: p.x * view, y: p.y * view });
class StadiumScene extends Phaser.Scene {
  constructor(app) {
    super('Stadium');
    this.app = app;
    this.particles = [];
    this.trail = [];
    this.environment = '';
    this.resolutionQuality = '';
    this.slowTime = 0;
  }
  preload() {
    this.load.on('loaderror', (file) => this.app.loadError?.(file.key));
    for (const team of TEAMS) this.load.svg('flag-' + team.id, flag(team.id), { width: 80, height: 60 });
    for (let i = 1; i <= 8; i++)
      for (const expression of ['', '_sad'])
        this.load.svg(
          `head${i}${expression}`,
          assetURL(`assets/images/players/head_${String(i).padStart(2, '0')}${expression}.svg`),
          { width: 180, height: 180 },
        );
    this.load.svg('ball', assetURL('assets/images/ball/ball.svg'), { width: 100, height: 100 });
    this.load.svg('boot', assetURL('assets/images/players/boot.svg'), { width: 100, height: 84 });
  }
  create() {
    this.background = this.textures.createCanvas('stadium', 1280, 720);
    this.add.image(0, 0, 'stadium').setOrigin(0);
    // Only the distant seating refracts. The ball and players always stay sharp.
    this.heatBands = Array.from({ length: 32 }, (_, i) =>
      this.add
        .image(0, 0, 'stadium')
        .setOrigin(0)
        .setCrop(3, 342 + i * 2, 1274, 2)
        .setVisible(false),
    );
    this.supporters = [110, 310, 483, 786, 953, 1140].map((x) =>
      this.add.image(x, 0, 'flag-bra').setOrigin(0.05, 0.9).setAlpha(0.68),
    );
    this.haze = this.add.graphics();
    this.reflections = [0, 1].map(() => this.add.image(0, 0, 'head1').setAlpha(0.12).setFlipY(true));
    this.net = this.add.graphics();
    this.shadows = this.add.graphics();
    this.bodies = [this.add.graphics(), this.add.graphics()];
    this.fx = this.add.graphics();
    this.heads = [0, 1].map(() => this.add.image(0, 0, 'head1').setDisplaySize(96, 96));
    this.boots = [0, 1].map(() => [0, 1].map(() => this.add.image(0, 0, 'boot').setDisplaySize(35, 29)));
    this.ballSprite = this.add.image(640, 300, 'ball').setDisplaySize(39, 39);
    this.foreground = this.add.graphics();
    this.app.ready = true;
    this.app.onReady?.();
  }
  update(_time, delta) {
    const app = this.app,
      dt = Math.min(delta / 1000, 0.06);
    app.tick?.(dt);
    if (app.screen === 'hub') {
      this.match = null;
      this.trail.length = this.particles.length = 0;
      this.cameras.main.setVisible(false);
      return;
    }
    this.cameras.main.setVisible(true);
    const motionDt = app.screen === 'match' && app.match.paused && !app.replay ? 0 : dt;
    this.elapsedTime = (this.elapsedTime ?? 0) + motionDt;
    const time = this.elapsedTime;
    const env = app.match && app.fixture?.stage === 'finals' ? 'final' : app.settings.stadium,
      quality = app.settings.quality;
    if (this.resolutionQuality !== quality) {
      this.resolutionQuality = quality;
      this.renderScale = { low: 0.75, medium: 0.9, high: 1, ultra: 1 }[quality];
      this.slowTime = 0;
      this.resizeRenderer();
    }
    if (app.screen === 'match' && !app.match?.paused) {
      this.slowTime = delta > 23 ? this.slowTime + dt : Math.max(0, this.slowTime - dt * 0.3);
      if (this.slowTime > 4 && this.renderScale > 0.65) {
        this.renderScale = Math.max(0.65, this.renderScale - 0.1);
        this.resizeRenderer();
        this.slowTime = 0;
      }
    }
    if (this.environment !== env + quality) {
      drawStadium(this.background.context, env, quality);
      this.background.refresh();
      this.environment = env + quality;
    }
    const active = app.screen === 'match',
      world = active && app.match ? app.replay?.world || app.match.world : (this.demo ??= createWorld());
    if (!active) {
      world.players[0].x = 820 / view;
      world.players[1].x = 1050 / view;
      world.players.forEach((p, i) => {
        p.y = FIELD.ground + Math.sin(time * 2 + i) * 2;
        p.run = time * 1.5;
        p.vx = 10;
      });
      world.ball = {
        x: 940 / view,
        y: FIELD.ground - 23 - Math.abs(Math.sin(time * 1.6)) * 75,
        angle: time,
      };
    }
    if (app.replay) {
      const zoom = app.replay.zoom,
        shift = 1 - 1 / zoom;
      this.cameras.main
        .setZoom(this.renderScale * zoom)
        .centerOn(640 + (app.replay.clip.side === 0 ? 625 : -625) * shift, 360 + 280 * shift);
    } else this.cameras.main.setZoom(this.renderScale).centerOn(640, 360);
    const teams = [TEAM[app.home] || TEAM.bra, TEAM[app.away] || TEAM.ger];
    this.bodies.forEach((g) => g.clear());
    this.shadows.clear();
    this.net.clear();
    this.fx.clear();
    this.haze.clear();
    this.foreground.clear();
    const isGoal = active && (app.replay ? world.goalSide != null : app.match.phase === 'goal');
    if (this.match !== app.match || this.replaying !== !!app.replay) {
      this.trail = [];
      this.particles = [];
      this.match = app.match;
      this.replaying = !!app.replay;
    }
    const hot = env === 'heat' && quality !== 'low';
    this.heatBands.forEach((band, i) => {
      band.setVisible(hot);
      if (hot) band.setX(Math.sin(i * 0.6 + time * 4) * 1.45);
    });
    this.supporters.forEach((banner, i) => {
      const team = teams[i < 3 ? 0 : 1],
        wave = quality === 'low' ? 0 : Math.sin(time * (isGoal ? 10 : 3) + i * 6.8);
      const y = (i % 2 ? 317 : 388) + wave * (isGoal ? 8 : 3);
      banner
        .setTexture('flag-' + team.id)
        .setY(y)
        .setDisplaySize(24 + wave * 2, 17)
        .setRotation(-0.1 + wave * 0.18);
      this.haze.lineStyle(1.5, 0xa3b8bb, 0.6);
      this.haze.lineBetween(banner.x, y, banner.x - 1, y + 11);
    });
    this.drawGoals(world.net);
    if (active && app.match.challenge) {
      const x = FIELD.right * view,
        y = FIELD.bar * view;
      this.foreground.lineStyle(3, 0xc6fb52, 0.95);
      this.foreground.strokeCircle(x, y, 13);
      this.foreground.lineStyle(2, 0xc6fb52, 0.6);
      this.foreground.strokeCircle(x, y, 20 + 3 * Math.sin(time * 5));
    }
    for (let i = 0; i < 2; i++) {
      const visible = !!world.players[i];
      for (const obj of [this.heads[i], this.reflections[i], ...this.boots[i]]) obj.setVisible(visible);
      if (!visible) continue;
      const p = onScreen(world.players[i]),
        t = teams[i],
        g = this.bodies[i],
        scale = active ? PLAYER.scale * view : 1.38,
        skin = [0xe9b186, 0x8c5436, 0xe1ad81, 0xc77c4c, 0x6b412e, 0xdca381, 0xa66e43, 0xe2b995][t.head];
      g.setScale(scale).setPosition(p.x * (1 - scale), p.y * (1 - scale));
      const { stride: run, swing: kick, footX, footY } = pose(p);
      const airborne = floor - p.y,
        lean = p.vx * 0.007;
      const contact = Math.max(0.23, 1 - airborne / 155);
      this.shadows.fillStyle(0x051b23, 0.14 + contact * 0.08);
      this.shadows.fillEllipse(p.x, floor + 2, Math.max(26, 88 * scale - airborne * 0.2), 13);
      this.shadows.fillStyle(0x051b23, 0.24 * contact);
      this.shadows.fillEllipse(p.x, floor + 1, 60 * scale, 6);
      const celebrate = isGoal && app.match.lastScorer === i;
      const y = p.y - (celebrate ? Math.abs(Math.sin(time * 12)) * 13 : 0);
      if (active && i === 0 && !app.replay) {
        this.foreground.fillStyle(0x112f27, 0.9);
        this.foreground.fillTriangle(
          p.x - 10,
          y - 139 * scale,
          p.x + 10,
          y - 139 * scale,
          p.x,
          y - 126 * scale,
        );
        this.foreground.fillStyle(0xc8ef72, 1);
        this.foreground.fillTriangle(
          p.x - 7,
          y - 137 * scale,
          p.x + 7,
          y - 137 * scale,
          p.x,
          y - 128 * scale,
        );
      }
      const armRise = celebrate ? 79 : 25;
      for (const side of [-1, 1]) {
        const handX = p.x + side * (31 + run * 5),
          handY = y - armRise + side * run * 9;
        g.lineStyle(12, 0x192331);
        g.lineBetween(p.x + side * 17, y - 42, handX, handY);
        g.lineStyle(8, skin);
        g.lineBetween(p.x + side * 17, y - 42, handX, handY);
        g.fillStyle(0x192331);
        g.fillCircle(handX, handY, 7);
        g.fillStyle(skin);
        g.fillCircle(handX, handY, 5.3);
      }
      g.fillStyle(0x172633);
      g.fillRoundedRect(p.x - 20, y - 33, 40, 20, 5);
      g.lineStyle(10, Phaser.Display.Color.HexStringToColor(t.trim).color);
      g.lineBetween(
        p.x - 11,
        y - 18,
        p.x - (p.facing < 0 ? footX : 12 + run * 7),
        y - (p.facing < 0 ? footY : 6),
      );
      g.lineBetween(
        p.x + 11,
        y - 18,
        p.x + (p.facing > 0 ? footX : 12 + run * 7),
        y - (p.facing > 0 ? footY : 6),
      );
      g.fillStyle(0x142434);
      g.fillRoundedRect(p.x - 26 + lean, y - 58, 52, 34, 8);
      g.fillStyle(Phaser.Display.Color.HexStringToColor(t.color).color);
      g.fillRoundedRect(p.x - 23 + lean, y - 58, 46, 31, 9);
      if (t.id === 'arg') {
        g.fillStyle(0xf7f5ec);
        for (const offset of [-14, 0, 14]) g.fillRect(p.x + offset - 3 + lean, y - 55, 6, 26);
      }
      if (t.id === 'cro') {
        g.fillStyle(0xf7f5ec);
        for (let row = 0; row < 3; row++)
          for (let col = 0; col < 5; col++)
            if ((row + col) % 2 === 0) g.fillRect(p.x - 20 + col * 8 + lean, y - 54 + row * 8, 8, 8);
      }
      if (t.id === 'eng') {
        g.fillStyle(0xc83442);
        g.fillRect(p.x - 22 + lean, y - 48, 44, 4);
        g.fillRect(p.x - 2 + lean, y - 55, 4, 27);
      }
      g.lineStyle(3, Phaser.Display.Color.HexStringToColor(t.trim).color);
      g.lineBetween(p.x - 22 + lean, y - 50, p.x + 22 + lean, y - 50);
      g.lineBetween(p.x + lean, y - 57, p.x + lean, y - 29);
      g.fillStyle(0x192536, 0.15);
      g.fillRoundedRect(p.x - 22 + lean, y - 34, 44, 6, 3);
      g.fillStyle(0xffffff, 0.94);
      g.fillCircle(p.x + 11 + lean, y - 38, 3.4);
      g.fillStyle(Phaser.Display.Color.HexStringToColor(t.trim).color);
      g.fillCircle(p.x + 11 + lean, y - 38, 2.2);
      this.heads[i]
        .setTexture(`head${t.head + 1}${isGoal && app.match.lastScorer !== i ? '_sad' : ''}`)
        .setDisplaySize(96 * scale, 96 * scale)
        .setPosition(p.x + lean * scale, y - 77 * scale)
        .setRotation(lean * 0.005 + (celebrate ? Math.sin(time * 8) * 0.08 : 0))
        .setFlipX(p.facing < 0);
      this.reflections[i]
        .setVisible(env === 'rain' && quality !== 'low')
        .setAlpha((0.15 + 0.025 * Math.sin(time * 7 + i)) * contact)
        .setTexture(`head${t.head + 1}`)
        .setDisplaySize(96 * scale, 18 * scale)
        .setPosition(p.x + Math.sin(time * 5) * 2, floor + 9 + (floor - y) * 0.034)
        .setFlipX(p.facing < 0);
      if (env === 'rain' && quality !== 'low' && p.grounded && Math.abs(p.vx) > 90) {
        const ripple = (p.run / Math.PI) % 1;
        this.foreground.lineStyle(1, 0xd9f7ff, 0.42 * (1 - ripple));
        this.foreground.strokeEllipse(
          p.x - Math.sign(p.vx) * ripple * 30,
          floor + 4,
          12 + ripple * 33,
          3 + ripple * 4,
        );
      }
      if (isGoal && app.match.lastScorer !== i) this.heads[i].setRotation(i === 0 ? -0.15 : 0.15);
      this.boots[i][0]
        .setDisplaySize(35 * scale, 29 * scale)
        .setPosition(p.x - p.facing * (12 + run * 9) * scale, y - 6 * scale)
        .setRotation(-run * 0.2)
        .setFlipX(p.facing < 0);
      this.boots[i][1]
        .setDisplaySize(35 * scale, 29 * scale)
        .setPosition(p.x + p.facing * footX * scale, y - footY * scale)
        .setRotation(-p.facing * kick * 0.75)
        .setFlipX(p.facing < 0);
      if (p.kick > 0.08) {
        this.fx.lineStyle(2, 0xe7f6c8, 0.25);
        this.fx.beginPath();
        this.fx.arc(p.x, p.y - 24, 43 * scale, p.facing > 0 ? 0 : 2.24, p.facing > 0 ? 0.9 : Math.PI);
        this.fx.strokePath();
      }
    }
    const b = onScreen(world.ball);
    this.shadows.fillStyle(0x051b23, 0.25);
    this.shadows.fillEllipse(b.x, floor + 2, Math.max(9, 35 - (floor - b.y) * 0.04), 7);
    if (active) {
      this.fx.fillStyle(0x071325, 0.5);
      this.fx.fillCircle(b.x, b.y, FIELD.ballR * view + 2);
      this.fx.lineStyle(1.5, 0xffffff, 0.94);
      this.fx.strokeCircle(b.x, b.y, FIELD.ballR * view);
    }
    this.ballSprite
      .setDisplaySize(active ? 2.18 * FIELD.ballR * view : 51, active ? 2.18 * FIELD.ballR * view : 51)
      .setPosition(b.x, b.y)
      .setRotation(b.angle);
    if (active && app.settings.motion && quality !== 'low' && Math.abs(b.vx) > 550) {
      if (motionDt) this.trail.push({ x: b.x, y: b.y });
      if (this.trail.length > 7) this.trail.shift();
      this.trail.forEach((p, i) => {
        this.fx.fillStyle(0xe6f6ee, i * 0.014);
        this.fx.fillCircle(p.x, p.y, 8 + i);
      });
    } else this.trail = [];
    if (motionDt && isGoal && quality !== 'low' && this.particles.length < 80) {
      for (let i = 0; i < 5; i++)
        this.particles.push({
          x: Math.random() * 1280,
          y: -10,
          vx: (Math.random() - 0.5) * 180,
          vy: 80 + Math.random() * 150,
          life: 5,
          color: [0xc8ef68, 0xf3c755, 0xeeeeef, 0x6acade, 0xff7b85][i],
        });
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.particles) {
      p.life -= motionDt;
      p.x += p.vx * motionDt;
      p.y += p.vy * motionDt;
      this.foreground.fillStyle(p.color, Math.min(1, p.life));
      this.foreground.fillRect(p.x, p.y, 5, 8);
    }
    if (quality !== 'low') {
      for (let i = 0; i < 70; i++) {
        this.haze.fillStyle(i % 3 === 0 ? 0xc8ef72 : 0xd7e7e5, 0.12 + Math.sin(time * 3 + i) * 0.08);
        this.haze.fillRect((i * 97) % 1280, 205 + ((i * 37) % 204), 3, 4 + Math.sin(time * 5 + i) * 2);
      }
    }
    if (env === 'rain' && quality !== 'low') {
      this.foreground.lineStyle(1, 0xc4e5ff, 0.23);
      const n = quality === 'ultra' ? 150 : 75;
      for (let i = 0; i < n; i++) {
        const x = ((i * 817 + time * 100) % 1320) - 20,
          y = (i * i * 37 + time * (470 + (i % 7) * 32)) % 720;
        this.foreground.lineBetween(x, y, x - 4, y + 14);
      }
      for (let i = 0; i < 12; i++) {
        const phase = (time + i * 0.27) % 1;
        this.foreground.lineStyle(1, 0xb8e5ec, (1 - phase) * 0.2);
        this.foreground.strokeEllipse(
          (i * 137) % 1280,
          floor + 3 + ((i * 31) % 12),
          phase * 42,
          phase * 8,
        );
      }
    }
    if (env === 'heat' && quality !== 'low') {
      for (let i = 0; i < 12; i++) {
        this.haze.fillStyle(0xffe5aa, 0.018);
        this.haze.fillEllipse(640 + Math.sin(time + i) * 20, 365 + i * 4, 1280, 5);
      }
    }
    if (quality === 'high' || quality === 'ultra') {
      for (let i = 0; i < 18; i++) {
        this.haze.fillStyle(0xc9edf1, 0.008);
        this.haze.fillEllipse(
          ((i * 177 + time * 7) % 1480) - 100,
          360 + Math.sin(time * 0.3 + i) * 20,
          180,
          25,
        );
      }
      this.foreground.lineStyle(1, 0x9dcc7a, 0.18);
      for (let i = 0; i < 70; i++) {
        const x = i * 19;
        this.foreground.lineBetween(x, floor + 3, x + Math.sin(time * 2 + i) * 3, floor - 2 - (i % 3));
      }
    }
  }
  resizeRenderer() {
    const width = Math.round((1280 * this.renderScale) / 16) * 16,
      height = (width * 9) / 16;
    this.renderScale = width / 1280;
    this.scale.setGameSize(width, height);
    this.cameras.main
      .setSize(width, height)
      .setZoom(width / 1280)
      .centerOn(640, 360);
    this.app.renderResolution = { width, height };
  }
  drawGoals(net) {
    const g = this.net,
      top = FIELD.bar * view;
    for (const side of [0, 1]) {
      const dir = side ? -1 : 1,
        origin = side ? 1280 : 0,
        post = origin + dir * FIELD.left * view;
      const point = (u, v) => {
        const y = top + (floor - top) * v;
        const offset =
          net?.side === side
            ? net.stretch *
              view *
              Math.exp(-(((y - net.y * view) / 35) ** 2)) *
              Math.min(1, 10 * v, 10 * (1 - v))
            : 0;
        return { x: post + (1 - u) * dir * ((FIELD.back - FIELD.left) * view - offset), y };
      };
      g.fillStyle(0x112434, 0.46);
      g.fillRect(Math.min(post, point(0, 0).x), top, (FIELD.left - FIELD.back) * view, floor - top);
      for (let i = 0; i <= 6; i++) {
        g.lineStyle(i ? 1 : 2, i ? 0xe4f6ff : 0xe1eeee, i ? 0.53 : 0.92);
        g.strokePoints(Array.from({ length: 19 }, (_, j) => point(i / 6, j / 18)));
      }
      for (let j = 0; j <= 18; j++) {
        const a = point(0, j / 18);
        g.lineStyle(j === 0 ? 5 : 1, 0xecffff, j === 0 ? 1 : 0.52);
        g.lineBetween(a.x, a.y, post, a.y);
      }
      g.lineStyle(10, 0x0c2433, 0.85);
      g.lineBetween(post, top, post, floor);
      g.lineStyle(7, 0xf1fffe);
      g.lineBetween(post, top, post, floor);
      g.fillStyle(0x234555);
      g.fillCircle(post, top, 7.5);
      g.fillStyle(0xffffff);
      g.fillCircle(post, top, FIELD.postR * view);
    }
  }
}
function rendererType() {
  // Software WebGL is especially costly for full-frame blending. On those
  // machines Canvas has lower overhead for this small sprite scene.
  const preference = new URLSearchParams(location.search).get('renderer');
  if (preference === 'canvas') return Phaser.CANVAS;
  if (preference === 'webgl') return Phaser.AUTO;
  try {
    const probe = document.createElement('canvas').getContext('webgl');
    if (!probe) return Phaser.CANVAS;
    const info = probe.getExtension('WEBGL_debug_renderer_info');
    const name = info ? probe.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    if (/swiftshader|llvmpipe|software rasterizer|microsoft basic render/i.test(name))
      return Phaser.CANVAS;
  } catch {
    return Phaser.CANVAS;
  }
  return Phaser.AUTO;
}
export function createGame(parent, app) {
  return new Phaser.Game({
    type: rendererType(),
    parent,
    width: 1280,
    height: 720,
    backgroundColor: '#0b1f2e',
    transparent: false,
    antialias: true,
    powerPreference: 'high-performance',
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [new StadiumScene(app)],
    fps: { target: 60 },
    render: { roundPixels: false },
    banner: false,
  });
}
