// Static, locally drawn miniatures. No audio or animation loop is needed.
const { PI, cos, sin, abs } = Math;
const TAU = PI * 2;

export function drawPreviews() {
  for (const button of document.querySelectorAll('[data-preset]')) {
    const canvas = button.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.translate(150, 66);
    ctx.scale(2, 2);
    draw(ctx, button.dataset.preset);
  }
}

function draw(c, mode) {
  let seed = 31;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }

  function line(points, color, width = 0.65) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.stroke();
  }

  function loop(point, color, width) {
    line(Array.from({ length: 97 }, (_, i) => point(i * TAU / 96)), color, width);
  }

  function glow(color, radius) {
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'transparent');
    c.fillStyle = gradient;
    c.fillRect(-75, -33, 150, 66);
  }

  c.globalCompositeOperation = 'lighter';
  switch (mode) {
    case 'bars':
      glow('#0a40aa95', 39);
      for (let i = 0; i < 88; i++) {
        const t = i * TAU / 88;
        const x = 36 * cos(t), y = 10 * sin(t) + 11;
        const height = (1.2 + sin(5*t)) * (4 + random()*9) + 4;
        line([[x,y], [x,y-height]], `hsl(${213 + 33*cos(t)} 100% 56%)`, 1.5);
      }
      break;
    case 'orb':
      glow('#6e259c', 32);
      for (let i = 0; i < 28; i++) {
        loop(t => {
          const r = 21 + 3*cos(3*t+i/5) + 2*sin(5*t-i/9);
          return [r*cos(t), r*sin(t)*cos(i/19)+6*sin(i/7+t)];
        }, `hsla(${256+i*2},95%,65%,.58)`);
      }
      break;
    case 'particles':
      glow('#034941', 34);
      for (let i = 0; i < 630; i++) {
        const t = random()*TAU, r = 12 + random()**2 * 29;
        const y = sin(t)*r*(0.25 + random()*0.6);
        const size = 0.4 + random() ** 3 * 1.65;
        c.fillStyle = i%3 ? '#36eab8c9' : '#d0ffee';
        c.fillRect(r*cos(t), y*0.72-r*cos(t)*0.25, size, size);
      }
      break;
    case 'random':
      glow('#86250c', 35);
      for (let i = 0; i < 25; i++) {
        c.rotate(0.048);
        loop(t => [25*cos(t)+6*cos(3*t+i/14), 18*sin(t)-5*sin(3*t+i/8)],
          `hsla(${10+i},100%,55%,.65)`);
      }
      break;
    case 'speaker':
      for (let i = 0; i < 29; i++) {
        const r = 4 * 1.093 ** i;
        loop(t => [(r + sin(t*5+i*0.25)*r/9)*cos(t) + 8*cos(i/7),
          r*sin(t)*0.83 + 3*sin(4*t+i/5)],
        `hsla(${310+i*2},100%,52%,${1-i/34})`, 1);
      }
      break;
    case 'exc3':
      c.transform(1,-0.13,-0.15,1,0,0);
      c.fillStyle = '#d7ed57';
      c.font = '1000 29px Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('EXC3', 0, 10);
      for (let i = 1; i < 5; i++) {
        c.globalAlpha = 0.42/i;
        c.fillText('EXC3', -2*i, 10+3*i);
      }
      break;
    case 'impulse':
      glow('#8f171d', 37);
      for (let i = 0; i < 70; i++) {
        c.rotate(random()*TAU);
        c.fillStyle = i%3 ? '#ff273eaf' : '#ffa773c0';
        const r = 8+random()*11;
        c.beginPath();
        c.moveTo(r, -random()*5);
        c.lineTo(r+random()**2*22, 2);
        c.lineTo(r, 1);
        c.fill();
      }
      break;
    case 'custom':
      for (let i = 0; i < 23; i++) {
        line(Array.from({length:121}, (_, n) => {
          const x = n-60;
          return [x, (15*sin(x/12 + i/7) + i - 11)*cos(x/39)];
        }), `hsla(${180+i*3},95%,62%,.73)`);
      }
      break;
    case 'aura':
      for (let i = 0; i < 180; i++) {
        c.rotate(TAU/180);
        const gradient = c.createLinearGradient(9,0,30,0);
        gradient.addColorStop(0, 'transparent');
        gradient.addColorStop(0.48, `hsl(${i*2},95%,62%)`);
        gradient.addColorStop(1, 'transparent');
        line([[9,0],[30,0]], gradient, 1.1);
      }
      break;
  }
}
