// Snowbell Village. One illustrated atlas is shared by every 48-metre block.
// The chalet fronts, garlands and hand-painted ornaments all use the same ink colours.
function snowbellAtlas(c) {
  const ink = '#271734',
    snow = '#fff9ec',
    berry = '#dc1338',
    light = '#ffefd1',
    brass = '#ffd258';
  const pi = Math.PI,
    rnd = Core.random('Snowbell ink');
  c.lineCap = c.lineJoin = 'round';
  const rect = (x, y, w, h, f) => {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  };
  const paint = (p, f, b, l) => {
    if (f) {
      c.fillStyle = f;
      c.fill(p);
    }
    if (b) {
      c.strokeStyle = b;
      c.lineWidth = l;
      c.stroke(p);
    }
  };
  const path = (s, f, b, l = 1) => paint(new Path2D(s), f, b, l);
  function oval(x, y, w, h, f, b, l = 1) {
    let p = new Path2D();
    p.ellipse(x, y, w, h, 0, 0, 2 * pi);
    paint(p, f, b, l);
  }
  function at(x, y, s, r, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(s, s);
    draw();
    c.restore();
  }
  function cell(j, draw) {
    c.save();
    c.translate(512 * (j % 4), Math.floor(j / 4) * 512);
    c.beginPath();
    c.rect(0, 0, 512, 512);
    c.clip();
    draw();
    c.restore();
  }
  function grad(y, h, ...colors) {
    let g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((a, i) => g.addColorStop(i / (colors.length - 1), a));
    return g;
  }
  function glow(x, y, w, h, k) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    let g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, k);
    g.addColorStop(1, '#ffc52a00');
    rect(-1, -1, 2, 2, g);
    c.restore();
  }
  function star(x, y, r, shiny = true) {
    let a = new Path2D();
    for (let i = 0; i < 10; i++) {
      let an = (i * pi) / 5,
        l = r * (i % 2 ? 0.49 : 1);
      a.lineTo(x + Math.sin(an) * l, y - Math.cos(an) * l);
    }
    a.closePath();
    paint(a, grad(y - r, r * 2, '#ffffdf', '#ffe851', '#ff940c'), shiny ? '#91411b' : null, r * 0.065);
    if (shiny)
      for (let i = 0; i < 5; i++) {
        let u = (2 * i * pi) / 5,
          v = u + pi / 5;
        let p = new Path2D();
        p.moveTo(x, y);
        p.lineTo(x + Math.sin(u) * r * 0.95, y - Math.cos(u) * r * 0.95);
        p.lineTo(x + Math.sin(v) * r * 0.48, y - Math.cos(v) * r * 0.48);
        p.closePath();
        paint(p, '#f56f1880');
      }
  }
  function bow() {
    for (let j of [-1, 1]) {
      c.save();
      c.scale(j, 1);
      path('M0 7 Q9 48 62 48 L48 66 64 90 Q10 89 -6 10Z', '#c81438', ink, 4);
      path('M0 -3 Q65 -67 62 -17 Q84 31 0 6Z', grad(-28, 53, '#ff8397', '#fd214c', '#a80b31'), ink, 4);
      path('M11 1 Q46 -14 56 -7 Q35 -8 14 5Z', '#ab0a36');
      c.restore();
    }
    oval(0, 0, 16, 19, berry, ink, 4);
    oval(-4, -6, 6, 6, '#ff899c');
  }
  function wreath() {
    oval(0, 0, 73, 73, null, '#143934', 41);
    for (let i = 0; i < 33; i++) {
      let a = (i * 2 * pi) / 33;
      let x = Math.cos(a),
        y = Math.sin(a);
      at(74 * x, 74 * y, 1, a, () => {
        oval(-12, 0, 14, 18, '#197053');
        oval(12, -3, 14, 20, '#198960');
        oval(8, -5, 8, 13, '#33ab60');
      });
      if (i % 3 === 0) {
        oval(74 * x, 74 * y, 9, 9, i % 2 ? '#ffb729' : '#f51946', '#622125', 2);
        oval(74 * x - 2, 74 * y - 3, 3, 3, light);
      }
    }
    at(0, -65, 0.82, 0, bow);
  }
  function bell() {
    oval(0, 41, 12, 14, '#c36310', ink, 4);
    path(
      'M-46 34 Q-29 12 -31 -15 C-35 -72 33 -72 31 -15 Q29 12 46 34Z',
      grad(-50, 92, '#ff9d1f', '#ffe064', '#ffad17', '#b74e07'),
      ink,
      4,
    );
    path('M-46 32 Q0 21 46 32 L44 41 Q0 32 -44 41Z', '#fff87f', ink, 3);
    path('M-19 -2 Q-21 -27 -8 -36', null, '#fffacc', 7);
  }
  function bulb(x, y, r, k) {
    glow(x, y, r * 4, r * 4, k);
    oval(x, y, r, r, k);
    oval(x - r * 0.2, y - r * 0.21, 0.48 * r, 0.48 * r, '#fff9cc');
  }
  function window(x, y, w, h, curtains, lit = true) {
    rect(x - 10, y - 9, w + 20, h + 23, ink);
    rect(x - 6, y - 5, w + 12, h + 12, '#9f5836');
    rect(x, y, w, h, lit ? grad(y, h, '#f37b24', '#ffe79e', '#ffb443') : '#36416a');
    if (lit) {
      glow(x + w * 0.5, y + h * 0.5, 1.4 * w, 1.1 * h, '#ffdc615e');
      if (curtains)
        for (let j of [-1, 1]) {
          c.save();
          c.translate(x + (j < 0 ? w : 0), y);
          c.scale((w * j) / 100, h / 100);
          path('M0 0 H34 Q30 32 10 70 L19 100 H0Z', '#df4424');
          path('M0 0 H18 Q14 34 6 67 L10 100 H0Z', '#a32323');
          c.restore();
        }
    }
    rect(x + w * 0.5 - 4, y - 1, 8, h + 2, '#713526');
    rect(x - 1, y + h * 0.46, w + 2, 7, '#713526');
    rect(x - 16, y + h + 5, w + 32, 14, '#51212a');
    rect(x - 16, y + h + 4, w + 32, 7, '#c8e7ff');
    for (let i = 0; i < 9; i++) oval(x - 11 + (i * (w + 22)) / 8, y + h + 4, 11, 5 + rnd() * 3, snow);
  }
  function wall(base) {
    rect(-10, -10, 534, 534, base);
    for (let i = 0; i < 30; i++) {
      let y = i * 18;
      rect(-8, y, 530, 4, '#34162a58');
      rect(-8, y + 4, 530, 2, '#ffb7882e');
      for (let j = 0; j < 6; j++) rect(510 * rnd(), y + 6 + rnd() * 9, 14 + 51 * rnd(), 1, '#34162a26');
    }
    rect(0, 438, 512, 74, '#322340');
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 11; j++) {
        let x = j * 60 - 30 * (i % 2);
        rect(x, 439 + i * 24, 56, 20, ['#584455', '#685465', '#49364a'][Math.floor(3 * rnd())]);
        rect(x, 439 + i * 24, 55, 3, '#91818b');
      }
    for (let x of [8, 478]) {
      rect(x, 0, 26, 444, '#3b1b2b');
      rect(x + 3, 0, 4, 438, '#a95337');
    }
  }
  let walls = ['#a74b2a', '#9d292d', '#296166', '#b15a32'];
  const led = ['#fff389', '#fc3757', '#5cffcb', '#ffc227'];
  for (let n = 0; n < 4; n++) {
    cell(n, () => {
      wall(walls[n]);
      rect(0, 155, 512, 43, '#542035');
      let b = (wall) => {
        path('M4 187 L256 1 508 187 M256 4 V190 M18 186 H494', null, wall, wall === ink ? 36 : 27);
      };
      b(ink);
      b('#66312a');
      for (let j of [-1, 1])
        for (let i = 1; i <= 3; i++) {
          let d = i * 53;
          rect(256 + d * j - 7, 31 + d * 0.72, 14, 134 - 0.72 * d, '#632624');
        }
      oval(256, 108, 45, 45, '#f6bc56', ink, 10);
      rect(251, 67, 10, 82, '#692d24');
      rect(214, 103, 84, 10, '#692d24');
      star(256, 108, 23);
      rect(197, 255, 122, 212, '#351b2b');
      rect(208, 262, 100, 190, ['#135149', '#9c1640', '#763540', '#15605d'][n]);
      for (let i of [216, 262]) {
        rect(i, 360, 37, 82, ink);
        rect(i + 4, 364, 29, 74, '#6a3931');
      }
      oval(292, 358, 7, 7, brass);
      at(258, 311, 0.45, 0, wreath);
      rect(184, 456, 146, 14, '#a59186');
      rect(178, 470, 158, 23, '#594758');
      rect(179, 471, 156, 8, '#cfe5ff');
      for (let x of [63, 351]) window(x, 266, 98, 111, true);
      for (let j = 0; j < 18; j++)
        bulb(19 + j * 28, 192 + 22 * Math.sin((j * pi) / 17), 6, led[(n + j) % 4]);
      for (let j of [-1, 1]) at(256 + j * 155, 225, 0.26, j * 0.1, bow);
    });
    cell(n + 4, () => {
      wall(walls[n]);
      for (let y of [63, 282])
        for (let x of [67, 219, 371]) window(x, y, 75, 103, false, (x + y + n) % 7 > 0);
      rect(0, 211, 512, 22, '#4b2540');
      rect(0, 212, 512, 6, '#88452a');
      for (let j = 0; j < 18; j++)
        bulb(19 + j * 28, 21 + 8 * Math.sin((j * pi) / 17), 6, led[(n + j) % 4]);
    });
  }
  cell(8, () => {
    wall('#913038');
    for (let y of [19, 340]) {
      rect(0, y, 512, 28, '#f6c774');
      rect(0, y + 19, 512, 9, ink);
    }
    oval(256, 191, 142, 142, brass, ink, 15);
    oval(256, 191, 127, 127, '#fff1ba', ink, 7);
    for (let j = 0; j < 12; j++)
      at(256, 191, 1, (j * pi) / 6, () => rect(-5, -119, 10, j % 3 === 0 ? 27 : 16, ink));
    path('M208 147 L256 191 333 132', null, ink, 14);
    oval(256, 191, 12, 12, '#fe9234', ink, 4);
    for (let j = 0; j < 5; j++) window(72 + j * 84, 386, 35, 71, false);
  });
  cell(9, () => {
    for (let x of [115, 342]) rect(x, 273, 33, 152, '#612c2c');
    path('M31 368 Q28 424 112 424 H399 C545 424 506 264 451 311 Q425 341 458 349', null, ink, 38);
    path('M31 368 Q28 424 112 424 H399 C545 424 506 264 451 311 Q425 341 458 349', null, brass, 23);
    path(
      'M39 68 Q162 96 157 171 Q265 243 382 180 Q428 125 477 153 Q433 202 423 280 Q410 335 335 339 H135 Q61 336 49 222 L29 115Z',
      grad(70, 280, '#ff3938', '#de0a32', '#8f0929'),
      ink,
      13,
    );
    path('M40 77 Q144 114 153 179 Q264 246 384 188 Q420 147 467 157', null, brass, 22);
    path('M74 252 Q95 310 138 310 H350 Q383 310 401 270', null, brass, 11);
    for (let [x, y, r] of [
      [117, 219, 49],
      [212, 260, 36],
      [300, 260, 36],
      [389, 221, 24],
    ])
      star(x, y, r);
  });
  cell(10, () => {
    rect(0, 0, 512, 512, snow);
    c.fillStyle = berry;
    for (let i = -2; i < 5; i++) {
      let y = i * 256;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(512, y + 512);
      c.lineTo(512, y + 632);
      c.lineTo(0, y + 120);
      c.fill();
    }
  });
  cell(11, () => {
    for (let j of [-1, 1]) {
      c.save();
      c.translate(256, 0);
      c.scale(j, 1);
      path('M0 81 Q132 -12 229 93 L200 145 246 207 Q107 91 0 225Z', '#99152e', ink, 7);
      c.restore();
    }
    at(170, 279, 3, 0.4, bell);
    at(342, 279, 3, -0.4, bell);
    at(256, 129, 2.67, 0, bow);
  });
  cell(12, () => {
    let cookie =
      'M168 193 C85 74 166 19 254 19 C347 19 414 110 346 194 L433 147 C495 123 517 211 466 241 L352 301 L413 423 C454 496 348 521 317 470 L257 387 L185 471 C132 524 63 468 102 409 L159 305 L42 241 C-12 203 31 116 86 151Z';
    path(cookie, grad(20, 470, '#f2ad57', '#ac4a18'), ink, 16);
    path(cookie, null, '#fff4d0', 9);
    for (let x of [211, 300]) {
      oval(x, 106, 11, 16, ink);
      oval(x - 4, 101, 4, 6, snow);
      oval(x === 211 ? 184 : 326, 143, 21, 13, '#fe7f5e');
    }
    path('M218 148 Q258 187 295 148', null, ink, 9);
    for (let x of [1, -1]) {
      c.save();
      c.translate(256, 0);
      c.scale(x, 1);
      path(
        'M100 411 L103 389 126 395 133 370 146 374 M155 193 L181 198 170 222 192 225 185 241',
        null,
        snow,
        13,
      );
      c.restore();
    }
    at(256, 222, 0.78, 0, bow);
    for (let y of [272, 318]) oval(256, y, 15, 15, y === 272 ? '#168552' : berry, ink, 3);
  });
  cell(13, () => at(256, 259, 2.42, 0, wreath));
  cell(14, () => {
    for (let j = 0; j <= 72; j++) {
      let x = j * 7.14,
        y = 75 + 268 * Math.sin((j * pi) / 72);
      oval(x, y, 16, 65, '#103f3d');
      oval(x, y - 23, 13, 55, '#0b704a');
      oval(x + 3, y - 42, 12, 30, '#2b995f');
    }
    for (let j = 1; j < 24; j++) bulb(21.33 * j, 69 + 269 * Math.sin((j * pi) / 24), 10, led[j % 4]);
    at(256, 314, 0.91, 0, bow);
  });
  cell(15, () => star(256, 269, 241));
}

// Curved roads stay clear to ±6 m. The foreground lamps, cottages and far skyline
// have separate depths, with an open interval between the buildings on each block.
function decorateVillage(T, g, curve, st, put, canvasMat, low = false, loop = false) {
  let rng = Core.random('Snowbell Crossing ' + st),
    pi = Math.PI,
    sides = [-1, 1];
  let scale = st / 48,
    k = Math.floor(scale),
    pick = (a) => a[Math.floor(rng() * a.length)];
  const snow = 0xe6f2ff,
    blue = 0x25416e,
    ink = 0x2d1b40,
    ever = 0x045643,
    red = 0xc91337,
    gold = 0xffac32;
  const lamps = [0xffee92, 0xfe545f, 0x42ffd1, 0xffcd41];
  const atlas = canvasMat('Snowbell paint', 2048, 2048, snowbellAtlas, true);
  atlas.alphaTest = 0.36;
  const glow = canvasMat('Snowbell light', 256, 256, (c) => {
    let gr = c.createRadialGradient(128, 128, 0, 128, 128, 126);
    gr.addColorStop(0, '#ffffffa8');
    gr.addColorStop(0.22, '#ffffff5c');
    gr.addColorStop(0.65, '#ffffff16');
    gr.addColorStop(1, '#ffffff00');
    c.fillStyle = gr;
    c.fillRect(0, 0, 256, 256);
  });
  glow.vertexColors = true;
  glow.forceSinglePass = true;
  const walls = { points: [], uv: [], colors: [], indices: [] },
    lights = { points: [], uv: [], colors: [], indices: [] };
  // A block contains a single draw for all printed surfaces and one for soft light.
  function quad(data, id, p, q, r, s, col, rect = [0, 0, 1, 1]) {
    const b = data.points.length / 3,
      a = id % 4,
      c = Math.floor(id / 4),
      [x0, y0, x1, y1] = rect;
    data.points.push(...p, ...q, ...r, ...s);
    for (let [u, v] of [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ]) {
      if (data === walls) data.uv.push((a + 0.005 + u * 0.99) / 4, 1 - (c + 0.005 + v * 0.99) / 4);
      else {
        data.uv.push(u, 1 - v);
        data.colors.push(col.r, col.g, col.b);
      }
    }
    data.indices.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  function plate(id, x, y, z, w, h, rot = 0, c = 0) {
    let xw = Math.cos(rot) * w * 0.5,
      zw = -Math.sin(rot) * w * 0.5;
    quad(
      walls,
      id,
      [x - xw, y + h / 2, z - zw],
      [x + xw, y + h / 2, z + zw],
      [x + xw, y - h / 2, z + zw],
      [x - xw, y - h / 2, z - zw],
    );
  }
  function halo(x, y, z, w, h, color, floor = false) {
    let a = floor ? 0 : h * 0.5,
      b = floor ? h * 0.5 : 0,
      s = w / 2;
    quad(
      lights,
      0,
      [x - s, y + a, z - b],
      [x + s, y + a, z - b],
      [x + s, y - a, z + b],
      [x - s, y - a, z + b],
      new T.Color(color),
    );
  }
  function pool(x, z, w, h, c = 0x36548e) {
    halo(x, 0.04, z, w, h, c, true);
  }
  function finish(data, material) {
    if (!data.points.length) return;
    const buf = new T.BufferGeometry();
    for (let [n, d, size] of [
      ['position', data.points, 3],
      ['uv', data.uv, 2],
      ['color', data.colors, 3],
    ])
      if (d.length) buf.setAttribute(n, new T.Float32BufferAttribute(d, size));
    buf.setIndex(data.indices);
    let mesh = new T.Mesh(buf, material);
    g.add(mesh);
  }
  const box = (color, x, y, z, w, h, d, rz = 0, ry = 0, flat = false) =>
    put('box', color, x, y, z, w, h, d, rz, ry, 0, flat);
  function orb(color, x, y, z, w, h = w, d = w, flat = false, smooth = false) {
    put(smooth && !low ? 'ball' : 'low', color, x, y, z, w, h, d, 0, 0, 0, flat);
  }
  function snowMound(x, z, s) {
    pool(x, z, 5 * s, 4 * s);
    orb(0xbfd7fc, x, 0.02, z, 1.65 * s, 0.76 * s, 1.43 * s);
    orb(0xe6f4ff, x + 0.19 * s, 0.2 * s, z, 1.43 * s, 0.67 * s, 1.3 * s);
  }
  function chalet(x, y, z, rot, n, size, tower = false) {
    const cs = Math.cos(rot),
      sn = Math.sin(rot),
      w = size * 0.5,
      h = tower ? size * 1.6 : size * (0.84 + ((0.13 * n) % 0.29)),
      e = tower ? h : h * 0.631,
      d = w * 0.84;
    const pos = (a, b, c) => [x + a * cs + c * sn, y + b, z - a * sn + c * cs];
    const cube = (clr, a, b, c, r, l, f, rz = 0) => box(clr, ...pos(a, b, c), r, l, f, rz, rot);
    pool(x, z, size * 2.5, size * 2.1);
    cube(0x684149, 0, e * 0.5, 0, 2 * w - 0.08, e, 2 * d - 0.08);
    for (let j of sides) {
      quad(
        walls,
        tower ? 8 : n,
        pos(-w, e, j * d),
        pos(w, e, j * d),
        pos(w, 0, j * d),
        pos(-w, 0, j * d),
        null,
        [0, tower ? 0 : 0.37, 1, 1],
      );
      if (!tower) {
        quad(
          walls,
          n,
          pos(0, h, j * d),
          pos(0, h, j * d),
          pos(w, e, j * d),
          pos(-w, e, j * d),
          null,
          [0, 0, 1, 0.37],
        );
        walls.uv[walls.uv.length - 8] = (n + 0.5) / 4;
      }
      quad(
        walls,
        tower ? 8 : 4 + n,
        pos(w * j, e, d),
        pos(w * j, e, -d),
        pos(w * j, 0, -d),
        pos(w * j, 0, d),
      );
      if (!tower) for (let i of sides) cube(0x452338, w * j, e * 0.5, d * i, 0.16, e, 0.15);
    }
    if (tower) {
      cube(ink, 0, e, 0, w * 2.39, 0.36, d * 2.48);
      cube(snow, 0, e + 0.21, 0, w * 2.37, 0.23, d * 2.5);
      put('fir', 0x153963, x, y + h + w, z, w * 1.54, w * 2, w * 1.54, 0, rot);
      put('fir', snow, x, y + h + w * 1.37, z, w * 1.24, w * 1.71, w * 1.24, 0, rot);
      put('pole', gold, x, y + h + w * 2.2, z, 0.09, 2, 0.09);
      plate(15, x, y + h + w * 2.45, z, 1.69, 1.69, rot * 0.3);
      halo(x, y + h + w * 2.45, z + 0.19, 3.5, 3.5, 0xffcf34);
      return;
    }
    // Each roof panel overhangs the front, carrying a second outer layer of snow.
    const pitch = Math.atan2(h - e, w),
      run = w + 0.41,
      dy = ((h - e) * run) / w,
      span = Math.hypot(run, dy);
    for (let j of sides) {
      cube(0x451c36, j * run * 0.5, h - dy * 0.5, 0, span + 0.08, 0.488, d * 2 + 1.09, -j * pitch);
      cube(0xc8e6fc, j * run * 0.5, h + 0.37 - dy * 0.5, 0, span + 0.31, 0.47, d * 2 + 1.33, -j * pitch);
      cube(snow, j * run * 0.5, h + 0.56 - dy * 0.5, 0, span + 0.28, 0.18, d * 2 + 1.37, -j * pitch);
      cube(red, j * run * 0.5, h - 0.049 - dy * 0.5, d + 0.556, span + 0.09, 0.185, 0.049, -j * pitch);
      if (!low)
        for (let o = 0; o < 9; o++) {
          let t = (o + 0.5) / 9;
          orb(0xffea70, ...pos(j * run * t, h - dy * t - 0.08, d + 0.61), 0.078, 0.078, 0.078, true);
        }
    }
    cube(0x702e39, -w * 0.53, h - 0.085, -d * 0.5, 0.71, 2.2, 0.81);
    cube(ink, -w * 0.53, h + 0.94, -d * 0.5, 0.93, 0.26, 1.05);
    cube(snow, -w * 0.53, h + 1.16, -d * 0.5, 0.91, 0.21, 1.05);
    cube(0x756375, 0, 0.17, d + 0.29, w * 0.71, 0.34, 0.83);
    cube(snow, 0, 0.34, d + 0.29, w * 0.72, 0.08, 0.84);
    const door = pos(0, 0, d + 0.49);
    pool(door[0], door[2], size * 1.32, 4.8, 0xffbf62);
    for (let j of sides) {
      const window = pos(w * 0.57 * j, h * 0.37, d + 0.145);
      halo(...window, w * 0.85, w * 0.96, 0xffad36);
    }
    if (rng() < 0.57) plate(13, ...pos(0, h * 0.79, d + 0.17), w * 0.47, w * 0.47, rot);
  }
  function fir(x, z, s, decor = false, background = false) {
    if (!background) pool(x, z, 5.8 * s, 3.8 * s);
    put('pole', 0x4a2541, x, 0.86 * s, z, 0.18 * s, 1.65 * s, 0.18 * s);
    const col = background ? 0x154064 : pick([0x023f55, 0x044642, 0x0f5e66]);
    for (let n = 0; n < 4; n++) {
      let y = (1.97 + n * 0.97) * s,
        w = (1.7 - n * 0.27) * s,
        h = (2.1 - n * 0.035) * s;
      put('pine', col, x, y, z, w, h, w, 0, n);
      if (!decor || n === 3) {
        put(
          'pine',
          background ? 0xb4dcfd : 0xdaf1ff,
          x,
          y + s * (decor ? 0.38 : 0.255),
          z,
          w * 0.92,
          h * 0.89,
          w * 0.92,
          0,
          n,
        );
      }
      if (decor) {
        let a = 0.9 * n,
          count = low ? 6 : 10;
        for (let i = 0; i < count; i++) {
          let theta = a + (2 * pi * i) / count;
          let ox = x + Math.sin(theta) * w * 0.99,
            oy = y - h * 0.425 + s * 0.12 * Math.cos(3 * theta),
            oz = z + Math.cos(theta) * w * 0.99;
          let r = s * (i % 2 ? 0.113 : 0.147);
          let color = lamps[(n + i) % 4];
          orb(color, ox, oy, oz, r, r, r, true);
          if (i % 2 === 0 && !low) halo(ox, oy, oz + r, r * 5.5, r * 5.5, color);
        }
        for (let i of sides) {
          let y0 = y - 0.53 * s;
          orb(0xff4060, x + i * w * 0.46, y0, z + 0.77 * w, 0.125 * s, 0.16 * s, 0.13 * s, true);
        }
      }
    }
    if (decor) {
      plate(15, x, 6.64 * s, z, 1.38 * s, 1.38 * s);
      halo(x, 6.64 * s, z + 0.1, 2.3 * s, 2.3 * s, 0xffc041);
    }
  }
  function gift(x, y, z, s, bg, ribbon) {
    const h = s * 0.85;
    box(bg, x, y + h * 0.51, z, s, h, s);
    box(bg, x, y + h * 0.98, z, s * 1.07, 0.22 * s, 1.07 * s);
    box(ribbon, x, y + h * 0.58, z, s * 0.188, h * 1.11, 1.08 * s);
    box(ribbon, x, y + h * 0.58, z, 1.08 * s, h * 1.13, s * 0.188);
    for (let j of sides)
      put('low', ribbon, x + j * s * 0.145, y + h * 1.27, z, 0.192 * s, 0.12 * s, 0.128 * s, 0.43 * j);
  }
  function stack(x, z, j) {
    pool(x, z, 4, 3.6);
    gift(x, 0.04, z, 1.1, red, gold);
    gift(x + 0.085, 1.05, z, 0.69, 0x178e89, 0xffefc7);
    gift(x - 0.88 * j, 0.04, z + 0.5, 0.77, 0x8a4bbb, 0xffcf67);
  }
  function sled(x, z, j) {
    let yaw = -j * 0.74,
      sn = Math.sin(yaw),
      cs = Math.cos(yaw);
    function spot(a, b, q) {
      return [x + a * cs + q * sn, b, z - a * sn + q * cs];
    }
    pool(x, z, 6.7, 4.6);
    for (let i of sides) plate(9, ...spot(0, 1.45, 0.771 * i), 4.69, 3.14, yaw + (j === 1 ? pi : 0));
    box(0x9e132e, x, 1.39, z, 3.28, 0.58, 1.5, 0, yaw);
    gift(...spot(-1.12, 1.58, 0), 1.1, 0xff7f10, 0xfff5ac);
    gift(...spot(-1.1, 2.61, 0), 0.86, 0x037582, 0xffe11e);
    gift(...spot(0.089, 1.59, 0), 0.99, 0x194fa8, 0xffd435);
    gift(...spot(1.03, 1.6, 0), 0.82, 0x224538, 0xfe2e35);
  }
  function snowman(x, z, j) {
    pool(x, z, 4.55, 3.7);
    orb(0xdcf3ff, x, 1, z, 1.14, 1.1, 1.08, false, true);
    orb(0xf6faff, x, 2.21, z, 0.87, 0.89, 0.87, false, true);
    orb(0xf6faff, x, 3.31, z, 0.76, 0.76, 0.76, false, true);
    let a = -j * 0.686;
    const pos = (u, v, w) => [
      x + u * Math.cos(a) + w * Math.sin(a),
      v,
      z - u * Math.sin(a) + w * Math.cos(a),
    ];
    for (let i of sides) {
      orb(ink, ...pos(0.232 * i, 3.49, 0.71), 0.077);
      orb(0xff718d, ...pos(0.422 * i, 3.232, 0.61), 0.105, 0.063, 0.072, true);
      box(0x793718, ...pos(1.125 * i, 2.33, 0), 0.13, 1.16, 0.12, -0.98 * i, a);
      orb(red, ...pos(1.59 * i, 2.66, 0), 0.22, 0.28, 0.19);
    }
    for (let i = -2; i <= 2; i++) orb(ink, ...pos(i * 0.138, 3.023 + 0.028 * i * i, 0.717), 0.042);
    orb(0xff8118, ...pos(0, 3.27, 0.83), 0.104, 0.117, 0.18, true);
    for (let v of [1.54, 2.04, 2.41]) orb(ink, ...pos(0, v, v === 1.54 ? 0.98 : 0.868), 0.085);
    put('pole', red, x, 2.824, z, 0.823, 0.25, 0.824);
    box(red, ...pos(0.31, 2.54, 0.777), 0.311, 0.77, 0.15, 0.26, a);
    box(gold, ...pos(0.407, 2.29, 0.784), 0.323, 0.097, 0.153, 0.26, a);
    put('pole', ink, x, 3.895, z, 0.925, 0.129, 0.925);
    put('pole', 0x203259, x, 4.243, z, 0.553, 0.64, 0.553);
    put('pole', red, x, 4.088, z, 0.57, 0.162, 0.57);
    put('pole', snow, x, 4.604, z, 0.55, 0.12, 0.55);
  }

  // A striped tube with a continuous bend. The twist follows the centreline of the cane.
  function cane(x, z, h, r, run, j, hook = true) {
    const arc = low ? 9 : 14,
      steps = hook ? arc : 0;
    const wraps = Math.max(1, Math.round(h / (r * 7)));
    let rows = [];
    for (let i = 0; i <= wraps; i++) rows.push({ x, y: (i * h) / wraps, v: 0 });
    for (let i = 1; i <= steps; i++) {
      let v = (i * pi) / steps;
      rows.push({ x: x + j * run * (1 - Math.cos(v)), y: h + run * Math.sin(v), v });
    }
    const sides = low ? 8 : 13;
    function vertex(p, theta) {
      const a = Math.sin(theta) * r;
      return [p.x + a * Math.cos(p.v), p.y - j * a * Math.sin(p.v), z + Math.cos(theta) * r];
    }
    for (let i = 1; i < rows.length; i++)
      for (let k = 0; k < sides; k++) {
        const s = (2 * pi * k) / sides,
          t = (2 * pi * (k + 1)) / sides,
          b = rows[i - 1],
          top = rows[i],
          v0 = i <= wraps ? 0 : (i - 1 - wraps) / steps,
          v1 = i <= wraps ? 1 : (i - wraps) / steps;
        quad(walls, 10, vertex(top, s), vertex(top, t), vertex(b, t), vertex(b, s), null, [
          k / sides,
          1 - v1,
          (k + 1) / sides,
          1 - v0,
        ]);
      }
    if (hook) orb(red, x + j * run * 2, h, z, r * 0.99, r * 0.99, r * 0.99);
  }
  function arch(road) {
    const x = curve(road),
      z = -road;
    for (let side of sides) {
      const a = x + 6.66 * side;
      pool(a, z, 4, 4, 0xffbd44);
      cane(a, z, 7.32, 0.287, 1.022, side);
      put('pole', ink, a, 0.46, z, 0.497, 0.92, 0.497);
      put('pole', gold, a, 0.92, z, 0.51, 0.13, 0.51);
      put('pole', gold, a, 6.53, z, 0.42, 0.16, 0.42);
      plate(13, a, 5.83, z + 0.406, 1.91, 1.91);
      plate(11, a + side * 2.06, 6.974, z + 0.181, 1.04, 1.18);
      plate(15, a + side * 1.03, 8.82, z, 0.91, 1.02);
      halo(a + side * 1.03, 8.82, z + 0.095, 2.14, 2.1, 0xff882c);
    }
    for (let j of sides) {
      const p = x + 3.33 * j;
      box(ever, p, 7.46, z, 6.83, 0.353, 0.395, 0.144 * -j);
      box(snow, p, 7.692, z, 6.88, 0.168, 0.4, 0.144 * -j);
      plate(14, p, 6.912, z + 0.324, 6.943, 1.891);
      for (let i = 0; i < 13; i++) {
        const u = (i + 0.5) / 13,
          xx = p + 6.67 * (u - 0.5),
          yy = 7.86 - u * 0.97;
        const h = j === 1 ? yy : 14.75 - yy;
        orb(0xffed77, xx, h, z + 0.259, 0.078, 0.078, 0.078, true);
        if (i % 3 === 1) halo(xx, h, z + 0.321, 0.51, 0.51, 0xffc144);
      }
    }
    plate(11, x, 7.22, z + 0.589, 2.58, 2.587);
    halo(x, 7.02, z + 0.63, 5, 4, 0xffbc37);
  }
  function lamp(x, z) {
    pool(x, z, 5.8, 5.5, 0xffce66);
    put('pole', ink, x, 1.94, z, 0.079, 3.88, 0.079);
    put('pole', ink, x, 0.319, z, 0.243, 0.638, 0.243);
    put('pole', gold, x, 0.674, z, 0.206, 0.118, 0.206);
    put('pole', 0x148466, x, 2.54, z, 0.173, 1.77, 0.173);
    for (let i = 0; i < 4; i++) put('pole', red, x, 1.893 + 0.412 * i, z, 0.18, 0.19, 0.18);
    box(ink, x, 3.48, z, 0.71, 0.16, 0.71);
    box(0xffdf67, x, 3.973, z, 0.529, 0.86, 0.529, 0, 0, true);
    for (let i of sides)
      for (let j of sides) box(ink, x + 0.268 * i, 3.929, z + j * 0.262, 0.074, 0.915, 0.075);
    box(ink, x, 4.453, z, 0.811, 0.158, 0.807);
    put('fir', red, x, 4.702, z, 0.521, 0.461, 0.521);
    put('fir', snow, x, 4.821, z, 0.443, 0.37, 0.443);
    orb(gold, x, 5, z, 0.086);
    halo(x, 3.973, z + 0.341, 2.62, 2.81, 0xffc23b);
  }
  let route = st + 24;
  const length = Core.courses[3]?.len || 1480;
  const signposts = loop ? [32, Core.SEG * 0.5] : [85, length * 0.33, length * 0.67, length];
  if (k % 3 === 0 && signposts.every((d) => Math.abs(d - (loop ? route % Core.SEG : route)) > 13))
    arch(route);
  for (let j of sides) {
    // Stagger the landmarks on the two sides so they are revealed in sequence.
    const block = (k * 2 + (j === 1 ? 1 : 0) + 72) % 8;
    let market = st + (j === 1 ? 12 : 32);
    let pineD = st + (j === 1 ? 36 : 8);
    let door = curve(market) + j * (12.85 + rng() * 1.5);
    chalet(
      door,
      0,
      -market,
      -j * (0.63 + 0.32 * rng()),
      (block + Math.floor(rng() * 3)) % 4,
      6.8 + rng() * 1.23,
    );
    fir(curve(pineD) + j * (9.87 + rng() * 1.44), -pineD, 1.22 + rng() * 0.47, true);
    for (let d = st + 5 + rng() * 4; d < st + 46; d += 16) {
      let x = curve(d) + j * (20 + rng() * 4);
      if (rng() < 0.69) chalet(x, 0, -d, -j * rng(), Math.floor(4 * rng()), 7.2 + rng() * 2.8);
      else fir(x, -d, 1.22 + rng() * 1.34, false, true);
    }
    for (let i = 0; i < (low ? 6 : 10); i++) {
      let d = st + rng() * 48;
      fir(curve(d) + j * (28 + rng() * 14), -d, 1.28 + rng() * 2.02, false, true);
    }
    if (block === 3 || block === 6)
      chalet(curve(st + 14) + 25 * j, 1, -st - 14, -j * 0.26, 2, 5.1, true);
    for (let q = 0; q < 4; q++) {
      let d = st + q * 12 + 2.4 + rng();
      if (Math.abs(d - market) > 6) fir(curve(d) + j * (14 + rng() * 2), -d, 0.68 + rng() * 0.83);
    }
    const special = st + (j === 1 ? 25 : 15.5);
    const sx = curve(special) + 8.687 * j;
    if (block === 2 || block === 5) sled(sx, -special, j);
    else if (block === 0 || block === 7) snowman(sx, -special, j);
    else if (block === 4 || block === 1) {
      let d = special + (block === 1 ? 2 : 1);
      plate(12, curve(d) + 8.151 * j, 1.704, -d, 3.2, 3.5, -j * 0.53);
      pool(curve(d) + 8.151 * j, -d, 4.6, 2.8);
    } else {
      cane(sx, -special, 3.78, 0.261, 0.924, j);
      plate(15, sx + 1.86 * j, 3.311, -special, 1.16, 1.16);
    }
    stack(curve(pineD - 2.12) + 8.364 * j, -pineD + 2.12, j);
    for (let i = 0; i < 6; i++) {
      const d = st + 8 * i,
        x = curve(d) + j * 6.488,
        next = curve(d + 8) + j * 6.488;
      if (i % 3 === 1) lamp(x, -d);
      else {
        put('pole', red, x, 0.676, -d, 0.11, 1.352, 0.11);
        for (let a of [0.25, 0.673, 1.12]) put('pole', snow, x, a, -d, 0.117, 0.207, 0.117);
        orb(0xffde69, x, 1.43, -d, 0.155, 0.155, 0.155, true);
        halo(x, 1.43, -d + 0.161, 0.89, 0.89, 0xffc945);
      }
      if (i % 3 !== 2) {
        const ang = Math.atan2(x - next, 8);
        box(0x185477, (x + next) * 0.5, 0.346, -d - 4, 0.08, 0.128, Math.hypot(8, next - x), 0, ang);
        // Little bunting curves under its own weight between the posts.
        quad(walls, 14, [x, 1.35, -d], [next, 1.35, -d - 8], [next, 0.21, -d - 8], [x, 0.21, -d]);
        for (let a = 1; a < 5; a++)
          orb(
            lamps[a % 4],
            x + ((next - x) * a) / 5,
            1.24 - 0.582 * Math.sin((pi * a) / 5),
            -d - (8 * a) / 5,
            0.083,
            0.083,
            0.083,
            true,
          );
      }
      let dn = d + 3.94;
      if (Math.abs(dn - special) > 2.7 && Math.abs(dn - pineD) > 4.9)
        snowMound(curve(dn) + j * (7.99 + rng()), -dn, 0.72 + rng() * 0.62);
    }
  }
  finish(walls, atlas);
  finish(lights, glow);
}
