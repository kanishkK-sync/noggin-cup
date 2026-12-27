import { random } from '../core/rng.js';
export const ENVIRONMENTS = {
  day: { top: '#458ba6', bottom: '#b1d9d5', grass: '#398c5e', light: '#f4fff5' },
  sunset: { top: '#333451', bottom: '#f1ab79', grass: '#38745b', light: '#ffdc9b' },
  night: { top: '#061b2c', bottom: '#23475b', grass: '#286e51', light: '#c5efff' },
  rain: { top: '#101e30', bottom: '#52667a', grass: '#285650', light: '#a9e1f7' },
  heat: { top: '#6d919c', bottom: '#efcd98', grass: '#778957', light: '#fff1c0' },
  final: { top: '#151c3b', bottom: '#505675', grass: '#2f785c', light: '#ffe1a0' },
};
export function drawStadium(ctx, environment = 'night', quality = 'high') {
  const env = ENVIRONMENTS[environment],
    rng = random(14),
    c = ctx;
  const grad = c.createLinearGradient(0, 0, 0, 500);
  grad.addColorStop(0, env.top);
  grad.addColorStop(1, env.bottom);
  c.fillStyle = grad;
  c.fillRect(0, 0, 1280, 720);
  if (['day', 'sunset', 'heat'].includes(environment)) {
    const sun = c.createRadialGradient(1000, 200, 4, 1000, 200, 160);
    sun.addColorStop(0, '#fff7dabb');
    sun.addColorStop(1, '#fff7da00');
    c.fillStyle = sun;
    c.fillRect(800, 0, 400, 400);
  }
  c.strokeStyle = '#71949a33';
  c.lineWidth = 1;
  c.fillStyle = '#0b1b2a';
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(1280, 0);
  c.lineTo(1280, 115);
  c.quadraticCurveTo(640, 20, 0, 115);
  c.closePath();
  c.fill();
  for (let i = -4; i < 24; i++) {
    c.beginPath();
    c.moveTo(640 + (i - 10) * 200, -40);
    c.lineTo(i * 75, 120 + Math.abs(i - 9) * 2);
    c.stroke();
  }
  c.strokeStyle = '#92bac655';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 115);
  c.quadraticCurveTo(640, 20, 1280, 115);
  c.stroke();
  // Three packed terraces, alternating fan sections and striped scarves.
  const shirts = [
    '#ec5054',
    '#f5ae3f',
    '#e6eaf0',
    '#509cec',
    '#2fc5a6',
    '#435781',
    '#bb75b1',
    '#f4e387',
  ];
  const skin = ['#ecc29c', '#ab6842', '#704937', '#e29a6b'];
  for (let tier = 0; tier < 3; tier++) {
    const y = 180 + 126 * tier;
    c.fillStyle = '#102534';
    c.fillRect(0, y, 1280, 126);
    for (let row = 0; row < 9; row++) {
      const step = 10 + tier * 1.2;
      for (let col = 0; col < 1280 / step; col++) {
        const x = Math.floor((col + 0.5 * (row % 2)) * step + rng() * 3),
          py = Math.floor(y + 4 + row * 12 + rng() * 4);
        c.globalAlpha = 0.48 + rng() * 0.41;
        const jersey =
          shirts[
            rng() < 0.3
              ? (Math.floor(x / 150) + tier * 2) % shirts.length
              : Math.floor(rng() * shirts.length)
          ];
        c.fillStyle = jersey;
        c.beginPath();
        c.arc(x, py + 8, 4.8 + tier * 0.35, Math.PI, 2 * Math.PI);
        c.fill();
        c.fillRect(x - 4, py + 7, 8, 3);
        if (rng() < 0.25) {
          c.fillStyle = '#f2ede8';
          c.fillRect(x - 4, py + 6, 8, 1.5);
        }
        c.fillStyle = skin[Math.floor(rng() * 4)];
        c.beginPath();
        c.arc(x, py, 2.7 + tier * 0.25, 0, 7);
        c.fill();
        c.fillStyle = rng() < 0.21 ? jersey : '#291e22';
        c.fillRect(x - 3, py - 3, 6, 2.5);
        if (rng() < 0.11) {
          c.fillStyle = jersey;
          c.fillRect(x - 6, py - 3, 2, 10);
          c.fillRect(x + 5, py - 3, 2, 10);
          c.fillStyle = '#f6deae';
          c.fillRect(x - 7, py - 5, 14, 2);
        }
        if (rng() < 0.032) {
          c.fillStyle = '#fff';
          c.fillRect(x + 5, py, 2, 2);
        }
      }
    }
    c.globalAlpha = 1;
    for (let x = 32; x < 1280; x += 145) {
      c.fillStyle = '#15222e';
      c.fillRect(x, y, 13, 111);
      c.fillStyle = '#57708077';
      for (let i = 0; i < 9; i++) c.fillRect(x, y + 12 * i, 13, 2);
      c.fillStyle = '#0a1724';
      c.fillRect(x - 11, y + 87, 35, 24);
      c.fillStyle = '#72e2cb';
      c.fillRect(x + 1, y + 88, 10, 2);
    }
    c.fillStyle = '#061a32' + (tier === 2 ? '66' : '3d');
    c.fillRect(0, y, 1280, 111);
    c.fillStyle = '#0a1b28';
    c.fillRect(0, y + 111, 1280, 15);
    c.fillStyle = '#78949f';
    c.fillRect(0, y + 111, 1280, 1);
    c.font = '900 9px sans-serif';
    c.textAlign = 'center';
    for (let x = 110; x < 1280; x += 145)
      c.fillText(tier === 1 ? '★    N O G G I N    ★' : 'C U P   •   2 0 1 4', x, y + 122);
  }
  const ads = [
    'NOGGIN CUP',
    'FIELDWORK',
    'EXTRA TIME',
    'NOGGIN CUP',
    'PLAY BEAUTIFUL',
    'EXTRA TIME',
    'FIELDWORK',
    'NOGGIN CUP',
  ];
  for (let i = 0; i < ads.length; i++) {
    const x = i * 160;
    c.fillStyle = ['#275567', '#872f41', '#225442', '#384078'][i % 4];
    c.fillRect(x, 556, 159, 31);
    c.fillStyle = i % 2 ? '#cddae2' : '#cce79e';
    c.font = 'italic 900 13px sans-serif';
    c.fillText(ads[i], x + 80, 576);
    c.fillStyle = '#05172b44';
    for (let j = 0; j < 31; j += 3) c.fillRect(x, 556 + j, 160, 1);
  }
  // Passageways and backlit handrails above the upper tier.
  c.fillStyle = '#142d3b';
  c.fillRect(0, 170, 1280, 9);
  for (let x = 0; x < 1280; x += 16) {
    c.fillStyle = '#476679';
    c.fillRect(x, 160, 1, 18);
  }
  c.fillStyle = '#82a4ad66';
  c.fillRect(0, 159, 1280, 1);
  for (let x = 38; x < 1300; x += 145) {
    c.fillStyle = '#eafaff';
    c.fillRect(x - 2, 166, 4, 2);
    const glow = c.createRadialGradient(x, 167, 0, x, 167, 22);
    glow.addColorStop(0, '#b8efff69');
    glow.addColorStop(1, '#6ec0ff00');
    c.fillStyle = glow;
    c.fillRect(x - 22, 145, 44, 44);
  }
  const grass = c.createLinearGradient(0, 587, 0, 666);
  grass.addColorStop(0, '#254c38');
  grass.addColorStop(0.66, env.grass);
  grass.addColorStop(1, '#78ad50');
  c.fillStyle = grass;
  c.fillRect(0, 587, 1280, 77);
  for (let i = 0; i < 16; i++) {
    c.fillStyle = i % 2 ? '#c8ff900a' : '#11231709';
    c.fillRect(i * 80, 588, 80, 59);
  }
  for (let i = 0; i < 5800; i++) {
    c.fillStyle = rng() > 0.5 ? '#e8ff9e20' : '#0821172d';
    c.fillRect(rng() * 1280, 589 + rng() * 74, 1 + rng() * 3, 1 + rng() * 2);
  }
  c.fillStyle = '#f2ffdd88';
  c.fillRect(0, 593, 1280, 2);
  c.fillRect(638, 593, 4, 54);
  c.fillStyle = '#dafaa9';
  c.fillRect(0, 647, 1280, 3);
  c.fillStyle = '#173e2e';
  c.fillRect(0, 654, 1280, 10);
  c.fillStyle = '#0d212c';
  c.fillRect(0, 664, 1280, 56);
  c.fillStyle = '#79a993';
  c.fillRect(0, 664, 1280, 1);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = rng() > 0.5 ? '#b6dc623a' : '#295c394f';
    c.fillRect(rng() * 1280, 645 + rng() * 12, 1.6, 4);
  }
  if (!['day', 'heat'].includes(environment))
    for (const x of [156, 385, 895, 1124]) {
      if (quality !== 'low') {
        const beam = c.createLinearGradient(x, 105, x, 590);
        beam.addColorStop(0, '#c8edff22');
        beam.addColorStop(1, '#c8edff00');
        c.fillStyle = beam;
        c.beginPath();
        c.moveTo(x - 34, 110);
        c.lineTo(x + 34, 110);
        c.lineTo(x + 280, 600);
        c.lineTo(x - 230, 600);
        c.fill();
        const glow = c.createRadialGradient(x, 105, 3, x, 105, 100);
        glow.addColorStop(0, '#d9f5ff88');
        glow.addColorStop(0.25, '#baeaff22');
        glow.addColorStop(1, '#baeaff00');
        c.fillStyle = glow;
        c.fillRect(x - 100, 5, 200, 200);
      }
      c.fillStyle = '#1a3444';
      c.fillRect(x - 51, 83, 102, 39);
      c.strokeStyle = '#729bbf';
      c.lineWidth = 1;
      c.strokeRect(x - 49, 85, 98, 35);
      c.shadowBlur = quality === 'low' ? 0 : 12;
      c.shadowColor = env.light;
      for (let row = 0; row < 3; row++)
        for (let col = 0; col < 12; col++) {
          c.fillStyle = '#fcffff';
          c.fillRect(x - 44 + col * 7.4, 91 + row * 8, 5.8, 5.7);
        }
      c.shadowBlur = 0;
      if (quality !== 'low') {
        c.save();
        c.translate(x, 102);
        c.scale(1, 0.48);
        const iris = c.createRadialGradient(0, 0, 4, 0, 0, 110);
        iris.addColorStop(0, '#ffffffa6');
        iris.addColorStop(0.35, '#d7f5ff69');
        iris.addColorStop(1, '#98caff00');
        c.fillStyle = iris;
        c.fillRect(-110, -110, 220, 220);
        c.restore();
      }
    }
  if (environment === 'rain') {
    for (let i = 0; i < 14; i++) {
      c.fillStyle = '#b4dae111';
      c.beginPath();
      c.ellipse(rng() * 1280, 648 + rng() * 12, 20 + rng() * 70, 2 + rng() * 8, 0, 0, 7);
      c.fill();
    }
    if (quality !== 'low')
      for (const x of [156, 385, 895, 1124])
        for (let j = 0; j < 18; j++) {
          c.fillStyle = `rgba(188,226,242,${0.09 * (1 - j / 18)})`;
          c.fillRect(x - 24 + rng() * 20, 646 + j, 30 + rng() * 24, 2);
        }
  }
  const vig = c.createRadialGradient(640, 360, 240, 640, 360, 740);
  vig.addColorStop(0, '#00000000');
  vig.addColorStop(1, '#020c1c66');
  c.fillStyle = vig;
  c.fillRect(0, 0, 1280, 720);
}
