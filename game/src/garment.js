// Lofi's outerwear. Decorations follow the pattern pieces, with separate
// sleeves on the arm pivots so the embroidered cuffs follow every trick.
function makeGarment(K, body, mini, outfitId, scarfId, variant = outfitId) {
  const { T, group, ell, loft, mesh, poly, tube, white, ink } = K;
  const id = outfitId;
  if ([10, 11, 14].includes(id)) return;
  const frame = group(body.frame);
  frame.name = 'Outerwear';
  const pi = Math.PI,
    tau = pi * 2,
    { sin, cos, abs, sqrt } = Math;
  const gold = 0xffad15,
    sun = 0xffda43,
    glint = 0xfff5a1,
    bronze = 0xb95412;
  const cream = 0xfff4da,
    steel = 0x90aac7,
    ice = 0xf6ffff,
    cyan = 0x16f5ff;
  const sides = [-1, 1];
  const detail = !mini;
  const space = id === 21,
    ninja = id === 20,
    ski = id === 13,
    tech = id === 22,
    ghost = id === 35;
  const frog = id === 16,
    cat = id === 17,
    sailor = id === 15,
    pirate = id === 19,
    west = id === 18;
  const wizard = id === 23,
    king = id === 25,
    crystal = id === 26,
    cape = wizard || king || crystal;
  const palette = {
    // Main fabric, deep folds, binding and catch light.
    12: [0x389e25, 0x145320, 0x287920, 0x8ae241],
    13: [0xe11b35, 0x761333, 0xa71332, 0xffbd11],
    15: [0x17367d, 0x0b1b48, 0x102659, white],
    16: [0x70da66, 0x15633c, 0x44b652, 0xb6f673],
    17: [0xff719b, 0x9b2c54, 0xe34b7d, 0xffe9c7],
    18: [0x8f4825, 0x442025, 0x613022, 0xfcb15a],
    19: [0xfff9e9, 0x681829, 0xc31932, 0xf13742],
    20: [0x292c38, 0x10121b, 0x1b1e28, 0xff8207],
    21: [0xff8018, 0x983a11, 0xda5108, 0xffbf3f],
    22: [0x242735, 0x0e1425, 0x363e51, 0x00f6ff],
    23: [0x5229a7, 0x230f56, 0x391b8a, 0x9563ff],
    25: [0x791aca, 0x320a66, 0x54159a, 0xc668ff],
    26: [0x0099cb, 0x123374, 0x1357af, 0x37faff],
    35: [0x392467, 0x120e37, 0x53368e, 0x34ffe1],
  };
  const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const path = (parent, c, pts, r, outline = 0, segments = 7, res = 0) =>
    tube(parent, c, pts, r, outline, segments, res || Math.max(4, Math.round(1.9 * pts.length)));
  function patch(parent, c, n, m, p, reverse = false) {
    const xyz = [],
      ix = [],
      g = new T.BufferGeometry();
    n = mini ? Math.max(1, Math.ceil(n * 0.42)) : n;
    m = mini ? Math.max(1, Math.ceil(m * 0.42)) : m;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        xyz.push(...p(i / n, j / m));
        if (i && j) {
          const d = j * (n + 1) + i,
            a = d - n - 2,
            b = a + 1,
            l = d - 1;
          if (reverse) ix.push(a, l, b, l, d, b);
          else ix.push(a, b, l, b, d, l);
        }
      }
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return mesh(parent, g, c);
  }
  function box(parent, c, x, y, z, w, h, d, bevel = 0.016, outline = 0) {
    return poly(
      parent,
      c,
      [
        [x - w / 2, y - h / 2],
        [x + w / 2, y - h / 2],
        [x + w / 2, y + h / 2],
        [x - w / 2, y + h / 2],
      ],
      z,
      d,
      bevel,
      outline,
    );
  }
  function badge(parent, c, x, y, z, r, points = 5, twist = 0) {
    return poly(
      parent,
      c,
      Array.from({ length: points * 2 }, (_, i) => {
        const a = twist + (pi * i) / points,
          l = (i % 2 ? 0.43 : 1) * r;
        return [x + sin(a) * l, y + cos(a) * l];
      }),
      z,
      0.012,
      0.0015,
    );
  }
  function buckle(parent, x, y, z, swivel, w, h, front = gold) {
    const g = group(parent, x, y, z);
    g.rotation.z = swivel;
    const rim = [
      [-w, -h * 0.72, 0],
      [-w * 0.86, -h, 0],
      [w * 0.86, -h, 0],
      [w, -h * 0.72, 0],
      [w, h * 0.72, 0],
      [w * 0.86, h, 0],
      [-w * 0.86, h, 0],
      [-w, h * 0.72, 0],
      [-w, -h * 0.72, 0],
    ];
    path(g, front, rim, 0.023, 0.005, 8, 26);
    path(
      g,
      front,
      [
        [0, h, 0.007],
        [0, -0.016, 0.007],
      ],
      0.016,
    );
    return g;
  }
  // Interleaved links run down to the rectangular crown plate.
  if (id === 24) {
    const link = (a) => [0.675 * sin(a), 4.315 - 0.476 * Math.max(cos(a), 0) ** 2, 0.414 * cos(a)];
    const count = mini ? 19 : 27;
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count,
        g = group(frame, ...link(a));
      const t = new T.Vector3(...link(a + 0.02)).sub(new T.Vector3(...link(a - 0.02))).normalize();
      const out = new T.Vector3(sin(a), 0, cos(a)),
        up = out.clone().cross(t).normalize();
      g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(t, up, t.clone().cross(up)));
      g.rotateX(i % 2 ? -0.82 : 0.46);
      const l = ((i % 2 ? 0.098 : 0.093) * 27) / count;
      path(
        g,
        i % 2 ? gold : sun,
        steps(11, (f) => [l * cos(f * tau), 0.052 * sin(f * tau), 0]),
        0.035,
        0.005,
        8,
        16,
      );
      if (detail)
        path(
          g,
          glint,
          steps(4, (f) => [l * cos(f * 2 + 0.75), 0.054 * sin(f * 2 + 0.75) + 0.006, 0.033]),
          [0.003, 0.009, 0.002],
          0,
          5,
          6,
        );
    }
    const plate = group(frame, 0, 3.79, 0.447);
    box(plate, bronze, 0, 0, -0.015, 0.33, 0.245, 0.07, 0.03, 0.01);
    box(plate, gold, 0, 0, 0.022, 0.325, 0.234, 0.057, 0.023);
    box(plate, ink, 0, 0, 0.06, 0.245, 0.162, 0.018, 0.012);
    box(plate, sun, 0, 0, 0.075, 0.231, 0.146, 0.016, 0.009);
    poly(
      plate,
      bronze,
      [
        [-0.108, 0.056],
        [-0.05, 0.013],
        [0, 0.069],
        [0.049, 0.013],
        [0.105, 0.056],
        [0.081, -0.051],
        [-0.081, -0.051],
      ],
      0.091,
      0.011,
      0.005,
    );
    poly(
      plate,
      glint,
      [
        [-0.09, 0.037],
        [-0.047, -0.003],
        [0, 0.052],
        [0.046, -0.003],
        [0.09, 0.037],
        [0.065, -0.037],
        [-0.066, -0.037],
      ],
      0.106,
      0.008,
      0.002,
    );
    return;
  }
  if (!palette[id]) return;
  const alt = variant !== outfitId && Core.gear[variant];
  const dye = (c, k) => new T.Color(c).multiplyScalar(k).getHex();
  const [main, shade, trim, accent] = alt
    ? [alt[3], dye(alt[3], 0.17), dye(alt[3], 0.49), alt[6]]
    : palette[id];
  if (ski || ninja || space || tech || ghost) {
    body.smooth(
      frame,
      Core.gear[variant][3],
      [
        [2.349, 0.203, 0.167],
        [2.386, 0.389, 0.243],
        [2.491, 0.52, 0.303],
        [2.58, 0.555, 0.34],
        [2.691, 0.558, 0.349],
      ],
      0.01,
      32,
    );
  }
  const sleeves = body.arms.map((a, i) => {
    const g = group(a);
    g.scale.x = i ? 1 : -1;
    return g;
  });
  // Radii and centre offsets of the cut pieces. Bindings, pockets and
  // appliques share these profiles so they stay close to the fabric.
  const chest = [
    [2.626, 0.54, 0.333],
    [2.68, 0.59, 0.358],
    [2.77, 0.596, 0.36],
    [2.82, 0.586, 0.356],
    [2.906, 0.613, 0.367],
    [3.1, 0.576, 0.35],
    [3.32, 0.595, 0.37],
    [3.609, 0.646, 0.401],
    [3.928, 0.74, 0.442],
    [4.06, 0.777, 0.438],
    [4.17, 0.753, 0.413],
    [4.273, 0.653, 0.365],
    [4.337, 0.522, 0.331],
    [4.43, 0.382, 0.311],
  ];
  const arm = [
    [-1.24, 0.236, 0.229, 0.388, 0.093],
    [-1.19, 0.243, 0.233, 0.382, 0.088],
    [-1.091, 0.237, 0.237, 0.363, 0.064],
    [-1.045, 0.256, 0.252, 0.356, 0.055],
    [-0.92, 0.251, 0.25, 0.333, 0.028],
    [-0.78, 0.246, 0.246, 0.299, 0.009],
    [-0.712, 0.254, 0.257, 0.282, -0.002],
    [-0.646, 0.238, 0.239, 0.261, -0.008],
    [-0.54, 0.242, 0.238, 0.23, -0.009],
    [-0.349, 0.233, 0.241, 0.171, -0.013],
    [-0.124, 0.251, 0.259, 0.088, 0.001],
    [0.052, 0.266, 0.262, 0.006, 0.002],
    [0.168, 0.244, 0.242, -0.02, 0],
    [0.251, 0.181, 0.204, -0.059, 0],
    [0.317, 0.055, 0.091, -0.096, 0],
  ];
  function shape(table, y) {
    let i = 1;
    while (i < table.length - 1 && y > table[i][0]) i++;
    const a = table[i - 1],
      b = table[i],
      t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
    return [y, ...a.slice(1).map((v, j) => v + t * (b[j + 1] - v))];
  }
  function contour(table, y, angle, r = 0) {
    const [, w, d, x = 0, z = 0] = shape(table, y);
    return [x + (w + r) * sin(angle), y, z + (d + r) * cos(angle)];
  }
  function wrap(parent, table, c, low, high, pad = 0.01, outline = 0) {
    const rows = [
      shape(table, low),
      ...table.filter((row) => row[0] > low && row[0] < high),
      shape(table, high),
    ];
    for (let row of rows) {
      row[1] += pad;
      row[2] += pad;
    }
    return loft(parent, c, rows, outline, table === arm ? 26 : 38);
  }
  function depth(x, y, h = 0) {
    const [, w, d] = shape(chest, y);
    return d * sqrt(Math.max(0.001, 1 - (x / w) ** 2)) + h;
  }
  function chestLine(c, pts, width, h = 0.015, outline = 0, back = false) {
    return path(
      frame,
      c,
      pts.map(([x, y]) => [x, y, depth(x, y, h) * (back ? -1 : 1)]),
      width,
      outline,
    );
  }
  function ribbon(c, pts, w, h = 0.024, back = false) {
    const p = new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0)));
    const strip = (u, v) => {
      const t = p.getTangent(v),
        r = (u - 0.5) * w;
      const point = p.getPoint(v),
        x = point.x + r * t.y,
        y = point.y - r * t.x;
      return [x, y, (back ? -1 : 1) * depth(x, y, h + 0.007 * sin(pi * u))];
    };
    patch(frame, c, 5, 24, strip, back);
    for (const edge of [0, 1]) {
      path(
        frame,
        shade,
        steps(12, (v) => strip(edge, v)),
        0.009,
        0,
        6,
        19,
      );
      // Thickness on the return edges keeps raised trim joined at profile.
      const side = (u, v, t) => {
        const q = strip(u, v);
        q[2] += (back ? 1 : -1) * (1 - t) * (h + 0.02);
        return q;
      };
      patch(frame, shade, 1, 24, (t, v) => side(edge, v, t), Boolean(edge) !== back);
      patch(frame, shade, 5, 1, (u, t) => side(u, edge, t), Boolean(edge) !== back);
    }
    return strip;
  }
  function crest(x, y, side = 1, h = 0.032) {
    const g = group(frame, x, y, side * depth(x, y, h));
    const [, w, d] = shape(chest, y);
    g.rotation.y = (side === 1 ? 0 : pi) + side * Math.atan((d * x) / (w * w * sqrt(1 - (x / w) ** 2)));
    return g;
  }
  body.smooth(frame, main, chest, 0.013, 38);
  wrap(frame, chest, pirate ? trim : shade, 2.635, 2.772, 0.014, 0.007);
  wrap(frame, chest, trim, 2.666, 2.756, 0.024);
  for (const g of sleeves) {
    body.smooth(g, main, arm, 0.012, 28);
    wrap(g, arm, shade, -1.246, -1.091, 0.011, 0.008);
    wrap(g, arm, trim, -1.215, -1.107, 0.022);
    if (!pirate) wrap(g, arm, accent, -1.152, -1.134, 0.025);
    if (detail && !pirate) {
      path(
        g,
        shade,
        steps(9, (f) => contour(arm, -1.09 + 0.96 * f, 2.17 + 0.14 * sin(pi * f), 0.004)),
        0.009,
      );
      for (const y of [-0.792, -0.97]) {
        path(
          g,
          trim,
          steps(7, (f) => contour(arm, y + 0.066 * f, 0.7 - 1.77 * f, 0.006)),
          [0.003, 0.015, 0.002],
        );
      }
    }
  }
  // Open fleece hood and ribbed edging. The folded panel hangs between the
  // shoulder blades, behind the moving scarf.
  const sweater = id === 12 || frog || cat;
  if (sweater || ski || tech || ghost) {
    const center = tech || ghost ? 0.19 : ski ? 0.12 : 0;
    function hood(a, u = 0) {
      const v = Math.max(cos(a), 0);
      const y = 4.249 - 0.185 * v ** 4 + 0.039 * abs(sin(a)) + 0.043 * u;
      return [(0.587 + 0.055 * u) * sin(a), y, (0.414 + 0.044 * u) * cos(a)];
    }
    const rear = (u, v, offset = 0) => {
      const w = u * 2 - 1,
        x = w * (0.138 + 0.406 * v + 0.054 * sin(pi * v));
      return [
        x,
        3.567 + 0.653 * v + 0.208 * w * w * (1 - v),
        -0.43 - 0.102 * sin(pi * v) + 0.157 * w * w - offset,
      ];
    };
    patch(frame, trim, 18, 12, rear, true);
    for (const u of [0, 1]) {
      const seam = steps(7, (f) => rear(u, f));
      path(frame, main, seam, 0.051, 0.008);
    }
    path(
      frame,
      main,
      steps(9, (f) => rear(f, 0)),
      0.042,
      0.007,
    );
    path(
      frame,
      shade,
      steps(7, (f) => rear(0.5, f, 0.001)),
      0.011,
    );
    if (detail)
      for (let u of [0.08, 0.92])
        path(
          frame,
          main,
          steps(8, (f) => rear(u, f, 0.006)),
          [0.005, 0.018, 0.005],
        );
    const arc = steps(24, (t) => hood(center + t * (tau - 2 * center)));
    path(frame, trim, arc, tech || ghost ? 0.142 : 0.12, 0.011, 12, 42);
    path(
      frame,
      main,
      steps(24, (t) => hood(center + t * (tau - 2 * center), 0.8)),
      tech || ghost ? 0.102 : 0.084,
      0,
      11,
      42,
    );
    const radius = tech || ghost ? 2.714 : 2.254;
    path(
      frame,
      sweater ? shade : accent,
      steps(24, (t) => hood(center + t * (tau - 2 * center), radius)),
      sweater ? 0.016 : 0.029,
      0,
      8,
      43,
    );
    if (!sweater)
      for (let s of sides) {
        path(
          frame,
          shade,
          [
            [s * center * 0.65, 4.19, 0.485],
            [s * center * 0.54, 4.045, 0.517],
            [s * 0.028, 3.942, 0.461],
          ],
          0.052,
          0.004,
        );
        path(
          frame,
          accent,
          [
            [s * center * 0.72, 4.18, 0.532],
            [s * center * 0.57, 4.054, 0.566],
            [s * 0.034, 3.938, 0.503],
          ],
          0.024,
        );
      }
    // Kangaroo pouch folded over a curved belly.
    if (sweater) {
      const pouch = (u, v) => {
        const w = u * 2 - 1,
          x = w * (0.442 - 0.213 * v * v),
          y = 2.854 + 0.475 * v;
        return [x, y, depth(x, y, 0.027 + 0.056 * sin(v * pi) * (1 - w * w))];
      };
      patch(frame, main, 14, 9, pouch);
      for (const t of [0, 1]) {
        path(
          frame,
          trim,
          steps(9, (f) => pouch(f, t)),
          0.016,
        );
        path(
          frame,
          shade,
          steps(7, (f) => pouch(t, f)),
          0.034,
        );
        path(
          frame,
          trim,
          steps(7, (f) => pouch(0.028 + 0.944 * t, f)),
          0.021,
        );
      }
      for (let s of sides) {
        const x = 0.244 * s;
        ell(frame, ink, x, 4.144, 0.504, 0.058, 0.054, 0.023, 0.004, 15);
        const y = 3.562 - 0.041 * s;
        path(
          frame,
          cat || frog ? ice : 0xffea8c,
          [
            [x, 4.134, 0.514],
            [x * 1.07, 4.01, 0.543],
            [x * 1.13, 3.788, 0.472],
            [x * 1.02, y, 0.446],
          ],
          0.028,
          0.008,
          9,
          14,
        );
        ell(frame, ink, x * 1.02, y - 0.023, 0.447, 0.037, 0.061, 0.032, 0, 13);
        ell(frame, cat ? accent : gold, x * 1.02, y - 0.043, 0.461, 0.029, 0.027, 0.026, 0, 11);
      }
    }
    if (!sweater || frog) {
      const bottom = sweater ? 3.34 : 2.77;
      const track = steps(11, (f) => [0, bottom + (3.99 - bottom) * f]);
      chestLine(shade, track, 0.042, 0.019, 0.003);
      chestLine(ski ? gold : frog ? white : trim, track, 0.023, 0.049);
      if (detail)
        for (let y = bottom + 0.025; y < 3.86; y += 0.062)
          box(
            frame,
            ski ? glint : frog ? steel : ink,
            0,
            y,
            depth(0, y, 0.073),
            0.032,
            0.018,
            0.007,
            0.002,
          );
      const pull = group(frame, 0, 3.91, 0.543);
      box(pull, ink, 0, 0.041, -0.064, 0.066, 0.097, 0.134, 0.01);
      poly(
        pull,
        ski ? sun : steel,
        [
          [-0.035, 0.047],
          [0.035, 0.047],
          [0.05, -0.085],
          [-0.05, -0.085],
        ],
        0.016,
        0.025,
        0.009,
        0.008,
      );
      box(pull, ink, 0, -0.041, 0.037, 0.039, 0.041, 0.007, 0.003);
    }
  }
  if ((sweater || ski || cape || sailor) && scarfId === null) {
    // White underfur shows between the chin and the collar opening.
    patch(frame, white, 16, 8, (u, v) => {
      const x = (u - 0.5) * (0.04 + 0.69 * v),
        y = 4.059 + 0.377 * v + 0.021 * abs(x);
      return [x, y, depth(x, y, 0.014 + 0.013 * sin(pi * v))];
    });
    for (let k = -2; k <= 2; k++) {
      const x = k * 0.083,
        y = 4.319 + 0.028 * abs(k);
      const tuft = loft(
        frame,
        k % 2 ? 0xebf4ff : white,
        [
          [-0.18, 0.002, 0.002, 0.019, 0.031],
          [-0.076, 0.059, 0.026, 0, 0.045],
          [0.008, 0.072, 0.041, -0.009, 0.003],
          [0.062, 0.044, 0.009, -0.011, -0.034],
        ],
        0.003,
        11,
      );
      tuft.position.set(x, y, depth(x, y, 0.036));
      tuft.rotation.z = 0.209 * k;
    }
  }
  function sleeveBadge(g, a, y, h = 0.027) {
    const parent = group(g, ...contour(arm, y, a, h));
    parent.rotation.y = a;
    parent.rotateZ(0.307);
    return parent;
  }
  if (frog) {
    for (let g of sleeves)
      for (let [a, y, size] of [
        [0.48, -0.041, 0.093],
        [1.38, -0.19, 0.079],
        [0.62, -0.359, 0.127],
        [2.21, -0.36, 0.091],
        [1.39, -0.554, 0.068],
        [2.4, -0.82, 0.107],
        [0.24, -0.915, 0.074],
      ]) {
        const pad = sleeveBadge(g, a, y, 0.006);
        ell(pad, 0x247d49, 0, 0, -0.01, size, 0.994 * size, 0.033, 0, 14);
      }
  }
  if (cat) {
    for (let g of sleeves) {
      wrap(g, arm, accent, -0.356, -0.304, 0.013);
      wrap(g, arm, accent, -0.856, -0.775, 0.013);
      const paw = sleeveBadge(g, 0.47, -0.098, 0.023);
      ell(paw, cream, 0, -0.034, 0, 0.075, 0.046, 0.014, 0, 15);
      ell(paw, cream, 0, -0.012, 0, 0.038, 0.043, 0.017, 0, 12);
      for (let k of [-1, 0, 1])
        ell(paw, cream, k * 0.066, 0.08 - abs(k) * 0.028, -0.006, 0.026, 0.031, 0.02, 0, 10);
    }
    const bell = group(frame, 0, 4.013, 0.582);
    ell(bell, gold, 0, 0.142, -0.036, 0.037, 0.048, 0.027, 0.007, 12);
    ell(bell, gold, 0, 0, 0, 0.125, 0.122, 0.122, 0.009, 20);
    path(
      bell,
      sun,
      steps(13, (f) => [0.125 * sin(f * tau), 0.021, 0.12 * cos(f * tau)]),
      0.019,
      0.004,
      8,
      24,
    );
    ell(bell, ink, 0, -0.033, 0.115, 0.024, 0.024, 0.011, 0, 12);
    path(
      bell,
      ink,
      [
        [0, -0.034, 0.117],
        [0, -0.078, 0.097],
        [0, -0.114, 0.051],
      ],
      0.01,
    );
    ell(bell, glint, -0.04, 0.078, 0.078, 0.028, 0.013, 0.016, 0, 10).rotation.z = 0.43;
  }
  if (ski) {
    function peaks(x, y, r, side) {
      const outline = [
        [-0.155, -0.06],
        [-0.079, 0.037],
        [-0.051, 0.016],
        [0.01, 0.097],
        [0.068, 0.031],
        [0.092, 0.045],
        [0.161, -0.06],
        [0.092, -0.014],
        [0.067, -0.033],
        [0.013, 0.026],
        [-0.049, -0.05],
        [-0.081, -0.024],
      ];
      const me = poly(frame, ice, outline, 0, 0.018, 0);
      const { geometry } = me,
        points = geometry.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const a = x + points.getX(i) * r,
          b = y + points.getY(i) * r;
        points.setXYZ(i, a, b, depth(a, b, 0.006 + points.getZ(i)));
      }
      me.scale.z = side;
      geometry.computeVertexNormals();
    }
    peaks(0.357, 3.899, 1, 1);
    peaks(0, 3.299, 2.27, -1);
    for (let g of sleeves) {
      const run = (u, v) => contour(arm, 0.257 - 1.353 * v, 0.71 + 0.552 * u, 0.021);
      patch(g, accent, 6, 22, run, true);
      path(
        g,
        accent,
        steps(9, (f) => contour(arm, 0.153 - 1.222 * f, 0.536, 0.015)),
        0.017,
      );
      wrap(g, arm, trim, -0.728, -0.654, 0.024);
      wrap(g, arm, accent, -0.697, -0.684, 0.026);
    }
  }
  if (ski || tech || ghost || space) {
    for (const s of sides) {
      const seam = [
        [s * 0.474, 3.296],
        [s * 0.403, 3.166],
        [s * 0.283, 2.926],
      ];
      chestLine(shade, seam, 0.036, 0.021);
      chestLine(tech || ghost ? accent : trim, seam, 0.013, 0.062);
      if (detail)
        ell(frame, steel, s * 0.461, 3.26, depth(0.461, 3.26, 0.074), 0.02, 0.028, 0.022, 0, 11);
    }
  }
  if (sailor) {
    // Two parallel white tapes turn the collar from V-neck into a square bib.
    const bib = (u, v) => {
      const x = (u * 2 - 1) * (0.515 + 0.132 * v);
      const y = 3.686 + 0.561 * v + 0.037 * x * x;
      return [x, y, -depth(x, y, 0.068)];
    };
    patch(frame, trim, 18, 11, bib, true);
    for (let u of [0, 1])
      path(
        frame,
        shade,
        steps(7, (v) => bib(u, v)),
        0.031,
      );
    path(
      frame,
      shade,
      steps(15, (u) => bib(u, 0)),
      0.034,
    );
    for (let i of [0, 1]) {
      const u = 0.034 + i * 0.049,
        v = 0.067 + i * 0.098;
      path(
        frame,
        white,
        steps(13, (f) => bib(u + f * (1 - 2 * u), v)),
        0.017,
      );
      for (let p of [u, 1 - u])
        path(
          frame,
          white,
          steps(8, (f) => bib(p, v + (1 - v) * f)),
          0.018,
        );
    }
    for (let s of sides) {
      const points = [
        [0.034 * s, 3.93],
        [0.263 * s, 4.02],
        [0.493 * s, 4.129],
        [0.602 * s, 4.229],
      ];
      const tape = ribbon(trim, points, 0.231, 0.064);
      for (const u of [0.29, 0.55]) {
        path(
          frame,
          white,
          steps(9, (f) => {
            const [x, y, z] = tape(u, f);
            return [x, y, z + 0.011];
          }),
          0.018,
        );
      }
      const tail = ribbon(
        white,
        [
          [s * 0.059, 3.94],
          [s * 0.157, 3.721],
          [s * 0.167, 3.57],
          [s * 0.099, 3.399],
        ],
        0.123,
        0.073,
      );
      path(
        frame,
        steel,
        steps(9, (f) => tail(0.4, f)),
        [0.01, 0.006, 0.001],
      );
      ell(frame, ice, s * 0.045, 3.934, 0.545, 0.081, 0.087, 0.059, 0.006, 16).rotation.z = -s * 0.44;
    }
    ell(frame, ice, 0, 3.92, 0.586, 0.06, 0.075, 0.049, 0.005, 14).rotation.z = 0.3;
    for (let g of sleeves) {
      wrap(g, arm, trim, -0.479, -0.309, 0.015);
      for (let y of [-0.448, -0.38]) wrap(g, arm, white, y, y + 0.027, 0.019);
      const insignia = sleeveBadge(g, 0.72, -0.129, 0.037);
      path(
        insignia,
        white,
        steps(9, (f) => [0.029 * sin(tau * f), 0.077 + 0.03 * cos(tau * f), 0]),
        0.014,
      );
      path(
        insignia,
        white,
        [
          [0, 0.051, 0],
          [0, -0.1, 0],
        ],
        0.015,
      );
      path(
        insignia,
        white,
        [
          [-0.073, 0.011, 0],
          [0.073, 0.011, 0],
        ],
        0.014,
      );
      path(
        insignia,
        white,
        [
          [-0.094, -0.041, 0],
          [-0.068, -0.085, 0],
          [0, -0.103, 0],
          [0.068, -0.083, 0],
          [0.094, -0.04, 0],
        ],
        0.015,
      );
    }
  }
  if (west || pirate || ninja) {
    // A belt with a raised centre strap and separate keepers.
    const strap = ninja ? 0x101323 : 0x5d3023;
    wrap(frame, chest, shade, 2.738, 2.975, 0.029, 0.006);
    wrap(frame, chest, strap, 2.777, 2.955, 0.044);
    box(frame, ninja ? trim : strap, 0, 2.86, 0.421, 0.231, 0.128, 0.047, 0.011, 0.004);
    buckle(frame, 0, 2.866, 0.456, 0, 0.119, 0.072, ninja ? accent : sun);
    for (let s of sides) {
      const g = crest(0.32 * s, 2.864, 1, 0.081);
      box(g, ninja ? trim : main, 0, 0, 0, 0.053, 0.201, 0.033, 0.007);
      for (let y of [-0.069, 0.069])
        ell(g, ninja ? steel : gold, 0, y, 0.02, 0.012, 0.012, 0.008, 0, 10);
    }
  }
  if (pirate) {
    for (let y = 3.027; y < 4.33; y += 0.243)
      wrap(frame, chest, trim, y, Math.min(4.372, y + 0.116), 0.015);
    for (let g of sleeves) {
      for (let y = -1.02; y < 0.24; y += 0.243) wrap(g, arm, trim, y, Math.min(0.277, y + 0.116), 0.014);
    }
    const leather = 0x593524;
    for (let back of [false, true]) {
      const q = ribbon(
        leather,
        [
          [-0.516, 4.292],
          [-0.353, 4.026],
          [-0.129, 3.724],
          [0.261, 3.266],
          [0.482, 2.978],
        ],
        0.201,
        0.066,
        back,
      );
      for (let u of [0.089, 0.913])
        path(
          frame,
          0x9d5e37,
          steps(13, (v) => q(u, v)),
          0.009,
        );
      if (!back) {
        const b = buckle(frame, -0.326, 3.986, depth(-0.326, 3.986, 0.123), 0.62, 0.126, 0.095, sun);
        b.rotation.y = -0.265;
        for (let v of [0.36, 0.427, 0.49, 0.55])
          ell(frame, bronze, ...q(0.5, v), 0.018, 0.019, 0.016, 0, 10);
      }
    }
    path(
      frame,
      leather,
      [
        [-0.521, 4.247, 0.299],
        [-0.549, 4.311, 0.172],
        [-0.532, 4.342, 0],
        [-0.548, 4.302, -0.187],
        [-0.513, 4.242, -0.29],
      ],
      0.095,
      0.006,
    );
    const pouch = crest(0.483, 2.803, 1, 0.085);
    box(pouch, leather, 0, 0, 0, 0.217, 0.192, 0.074, 0.021, 0.006);
    poly(
      pouch,
      0x894826,
      [
        [-0.121, 0.081],
        [0.116, 0.081],
        [0.113, -0.003],
        [0, -0.049],
        [-0.112, -0.003],
      ],
      0.057,
      0.026,
      0.007,
    );
    ell(pouch, gold, 0, -0.02, 0.082, 0.024, 0.024, 0.024, 0, 11);
  }
  if (west) {
    const yoke = 0xf29b43;
    const frontPanel = (u, v) => {
      const x = (u - 0.5) * (0.51 - 0.141 * v),
        y = 2.976 + 1.248 * v;
      return [x, y, depth(x, y, 0.021)];
    };
    patch(frame, 0x92232b, 11, 15, frontPanel);
    for (let s of sides) {
      const edge = ribbon(
        0x612820,
        [
          [s * 0.286, 4.234],
          [s * 0.144, 3.873],
          [s * 0.178, 3.553],
          [s * 0.228, 2.976],
        ],
        0.093,
        0.061,
      );
      path(
        frame,
        yoke,
        steps(10, (f) => edge(0.5, f)),
        0.012,
      );
      chestLine(
        shade,
        [
          [0.513 * s, 3.313],
          [0.439 * s, 3.251],
          [0.346 * s, 3.163],
        ],
        0.025,
        0.014,
      );
    }
    for (let y = 3.09; y < 3.859; y += 0.202)
      ell(frame, sun, 0.032, y, depth(0.032, y, 0.055), 0.027, 0.027, 0.016, 0.004, 12);
    // Suede cap with a ring of individual hanging fringe strips.
    for (let g of sleeves) {
      wrap(g, arm, 0x713821, -0.108, 0.178, 0.022);
      wrap(g, arm, yoke, -0.121, -0.052, 0.038, 0.004);
      for (let k = 0; k < 16; k++) {
        const a = (tau * k) / 16 + 0.045;
        const tail = (u, v) =>
          contour(
            arm,
            -0.089 - v * (0.177 + 0.045 * cos(k * 1.45)),
            a + 0.26 * (u - 0.5),
            0.051 + 0.023 * v,
          );
        patch(g, yoke, 3, 4, tail, true);
        path(
          g,
          0x6c331f,
          steps(3, (v) => tail(1, v)),
          0.008,
          0,
          5,
          4,
        );
      }
    }
    for (let s of sides)
      chestLine(
        yoke,
        [
          [0, 3.674],
          [s * 0.27, 3.845],
          [s * 0.557, 3.998],
        ],
        0.039,
        0.027,
        0,
        true,
      );
    badge(crest(0.389, 3.73, 1, 0.046), sun, 0, 0, 0.032, 0.122, 6);
  }
  if (ninja) {
    for (let s of sides) {
      const ties = ribbon(
        trim,
        [
          [s * 0.519, 4.184],
          [s * 0.33, 3.889],
          [s * 0.105, 3.573],
          [-s * 0.327, 2.93],
        ],
        0.185,
        s === 1 ? 0.078 : 0.047,
      );
      path(
        frame,
        accent,
        steps(12, (f) => ties(0.925, f)),
        0.027,
      );
      const g = sleeves[s === 1 ? 1 : 0];
      wrap(g, arm, trim, -0.23, 0.176, 0.026, 0.005);
      wrap(g, arm, accent, -0.227, -0.148, 0.037);
      for (let y = -1.045; y < -0.649; y += 0.105) wrap(g, arm, shade, y, y + 0.077, 0.028, 0.004);
      wrap(g, arm, accent, -1.018, -0.997, 0.031);
    }
    // Sheathed katana, including tsuba, braided grip and lacquered chape.
    const blade = group(frame, -0.753, 4.148, -0.525);
    blade.rotation.z = 0.701;
    const round = (color, a, b, r, edge = 0) =>
      loft(
        blade,
        color,
        [
          [a, r, r * 0.753],
          [b, r, r * 0.753],
        ],
        edge,
        14,
      );
    round(ink, -2.163, 0.064, 0.095, 0.006);
    round(0x313544, -2.093, -0.088, 0.099);
    round(accent, -2.132, -2.094, 0.104);
    round(steel, -2.188, -2.135, 0.097, 0.003);
    for (let i = 0; i < 3; i++) round(accent, -0.137 + i * 0.053, -0.112 + i * 0.053, 0.104);
    round(ink, 0, 0.083, 0.204, 0.007);
    round(0x4b4f62, 0.025, 0.064, 0.211);
    round(ink, 0.082, 0.852, 0.079, 0.008);
    round(accent, 0.121, 0.792, 0.082);
    for (let s of sides)
      for (let i = 0; i < 4; i++) {
        const diamond = steps(7, (t) => [
          s * 0.076 * sin(pi * (t - 0.5)),
          0.125 + 0.17 * (t + i),
          0.064 * cos(pi * (t - 0.5)),
        ]);
        path(blade, trim, diamond, 0.03, 0, 6);
        path(
          blade,
          trim,
          diamond.map(([x, y, z]) => [x, y, -z]),
          0.03,
          0,
          6,
        );
      }
    round(steel, 0.823, 0.86, 0.085, 0.005);
    for (let s of sides) ell(blade, white, 0, 0.78, s * 0.071, 0.017, 0.017, 0.012, 0, 10);
    for (let y of [-0.627, -1.498]) round(0x593647, y, y + 0.129, 0.118, 0.006);
  }
  // A cut gem has four differently coloured faces on either side of its girdle.
  function jewel(parent, x, y, z, w, h, rim, tones, angle = 0, double = false) {
    const g = group(parent, x, y, z);
    g.rotation.z = angle;
    const outline = [
      [0, h],
      [-w, 0.019 * h],
      [0, -h],
      [w, 0.019 * h],
    ];
    const thick = 0.25 * w;
    poly(g, rim, outline, 0, thick * 2, 0.008, 0.006);
    for (let s of double ? sides : [1]) {
      const p = group(g, 0, 0, s * (thick + 0.005));
      p.scale.z = s;
      const inside = outline.map(([a, b]) => [a * 0.813, b * 0.813, 0]);
      for (let i = 0; i < 4; i++) {
        const tri = new T.BufferGeometry();
        tri.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            [...inside[i], ...inside[(i + 1) % 4], -0.104 * w, 0.143 * h, 0.516 * w],
            3,
          ),
        );
        tri.computeVertexNormals();
        mesh(p, tri, tones[i]);
      }
    }
    return g;
  }
  if (space) {
    const rubber = 0x3b4966,
      blue = 0x142957;
    // Life support pack, paired tanks with hose couplings and heat vents.
    const pack = group(frame, 0, 3.717, -0.497);
    pack.rotation.y = pi;
    box(pack, rubber, 0, 0, 0, 0.778, 0.951, 0.221, 0.067, 0.01);
    box(pack, steel, 0, 0, 0.119, 0.689, 0.877, 0.098, 0.074, 0.006);
    box(pack, ice, 0, 0.112, 0.185, 0.533, 0.56, 0.047, 0.034);
    box(pack, main, 0, 0.261, 0.253, 0.453, 0.126, 0.021, 0.012);
    for (let y of [-0.035, 0.033, 0.101]) box(pack, ink, 0, y, 0.253, 0.347, 0.026, 0.013, 0.005);
    for (let s of sides) {
      const g = group(pack, 0.449 * s, 0, 0.055);
      body.smooth(
        g,
        ice,
        [
          [-0.531, 0.03, 0.03],
          [-0.474, 0.113, 0.117],
          [-0.43, 0.128, 0.128],
          [0.289, 0.128, 0.128],
          [0.385, 0.114, 0.114],
          [0.436, 0.056, 0.056],
        ],
        0.009,
        18,
      );
      for (let y of [-0.315, 0.218])
        loft(
          g,
          steel,
          [
            [y, 0.138, 0.138],
            [y + 0.074, 0.138, 0.138],
          ],
          0.004,
          16,
        );
      loft(
        g,
        ink,
        [
          [0.406, 0.075, 0.073],
          [0.514, 0.069, 0.069],
        ],
        0.008,
        14,
      );
      ell(pack, s === 1 ? accent : 0x00edbe, s * 0.133, -0.293, 0.247, 0.051, 0.051, 0.022, 0.004, 14);
      const route = [
        [-s * 0.45, 4.139, -0.537],
        [-s * 0.58, 4.224, -0.425],
        [-s * 0.673, 4.383, -0.225],
        [-s * 0.592, 4.461, -0.074],
        [-s * 0.438, 4.455, 0.002],
      ];
      path(frame, rubber, route, 0.076, 0.007, 9, 19);
      const bent = new T.CatmullRomCurve3(route.map((p) => new T.Vector3(...p)));
      if (detail)
        for (let i = 0; i < 10; i++)
          path(
            frame,
            steel,
            [bent.getPoint(i * 0.098), bent.getPoint(i * 0.098 + 0.067)],
            0.082,
            0,
            8,
            2,
          );
      const band = ribbon(
        rubber,
        [
          [s * 0.37, 4.287],
          [s * 0.453, 4.034],
          [s * 0.476, 3.756],
          [s * 0.393, 3.42],
        ],
        0.127,
        0.036,
      );
      path(
        frame,
        steel,
        steps(9, (f) => band(0.5, f)),
        0.037,
      );
      const a = sleeves[s === 1 ? 1 : 0];
      wrap(a, arm, steel, -0.889, -0.786, 0.014);
      wrap(a, arm, ice, -0.86, -0.816, 0.021);
      const flag = sleeveBadge(a, 0.489, -0.19, 0.014);
      box(flag, ice, 0, 0, 0, 0.262, 0.187, 0.04, 0.015, 0.006);
      box(flag, ink, 0, 0, 0.026, 0.225, 0.144, 0.015, 0.015);
      for (let y of [-0.041, 0.041])
        box(flag, s === 1 ? 0xff5969 : 0x8cd5ff, 0, y, 0.045, 0.205, 0.041, 0.006, 0.003);
    }
    // Embroidered orbital patch and an asymmetric control pod.
    const pod = crest(-0.312, 3.863, 1, 0.127);
    box(pod, ink, 0, 0, 0, 0.266, 0.327, 0.093, 0.024, 0.007);
    box(pod, white, 0, 0.004, 0.051, 0.241, 0.289, 0.061, 0.017);
    for (let y of [0.088, 0.004]) {
      box(pod, rubber, 0, y, 0.093, 0.177, 0.051, 0.017, 0.009);
      box(pod, steel, 0, y, 0.103, 0.138, 0.022, 0.008, 0.002);
    }
    for (let i = -1; i <= 1; i++)
      ell(pod, [0xff243f, gold, cyan][i + 1], i * 0.064, -0.089, 0.091, 0.023, 0.024, 0.015, 0.003, 10);
    const planet = crest(0.306, 3.888, 1, 0.137);
    box(planet, blue, 0, 0, 0, 0.302, 0.238, 0.038, 0.023, 0.009);
    ell(planet, 0xf83753, 0, 0, 0.041, 0.092, 0.094, 0.042, 0, 17);
    ell(planet, sun, -0.016, 0.018, 0.047, 0.074, 0.071, 0.041, 0, 15);
    path(
      planet,
      ice,
      steps(18, (t) => [
        0.134 * cos(t * tau),
        0.071 * cos(t * tau) + 0.033 * sin(t * tau),
        0.06 + 0.05 * sin(t * tau),
      ]),
      0.012,
    );
    for (let s of sides) badge(planet, ice, 0.103 * s, -0.079 * s, 0.048, 0.024, 4);
    const neck = group(frame, 0, 4.246, 0);
    loft(
      neck,
      rubber,
      [
        [-0.069, 0.503, 0.356],
        [0.055, 0.565, 0.411],
        [0.119, 0.509, 0.379],
      ],
      0.007,
    );
    loft(
      neck,
      steel,
      [
        [0.012, 0.556, 0.415],
        [0.1, 0.565, 0.425],
      ],
      0.007,
    );
    wrap(frame, chest, trim, 3.289, 3.394, 0.023);
    wrap(frame, chest, white, 3.303, 3.358, 0.029);
  }
  if (tech || ghost) {
    for (let s of sides) {
      const g = sleeves[s === 1 ? 1 : 0];
      wrap(g, arm, shade, -0.341, 0.166, 0.021, 0.004);
      const line = [
        [0.416, 0.246],
        [0.24, 0.128],
        [0.231, -0.142],
        [0.36, -0.188],
        [1.62, -0.219],
        [2.62, -0.178],
        [2.829, -0.108],
        [2.77, 0.113],
        [2.65, 0.235],
      ];
      path(
        g,
        accent,
        line.map(([a, y]) => contour(arm, y, a, 0.039)),
        0.025,
        0,
        7,
        20,
      );
      for (let y of [-0.847, -0.767]) wrap(g, arm, accent, y, y + 0.029, 0.022);
      const rig = ribbon(
        shade,
        [
          [s * 0.395, 4.204],
          [s * 0.403, 3.984],
          [s * 0.364, 3.717],
          [s * 0.316, 3.533],
        ],
        0.141,
        0.065,
      );
      path(
        frame,
        accent,
        steps(9, (f) => rig(0.22, f)),
        0.016,
      );
      if (s === -1) {
        const fastener = crest(-0.377, 3.778, 1, 0.113);
        box(fastener, ink, 0, 0, 0, 0.176, 0.099, 0.061, 0.011, 0.006);
        box(fastener, 0x515969, 0, 0, 0.034, 0.148, 0.07, 0.023, 0.006);
        box(fastener, shade, 0, 0, 0.054, 0.073, 0.052, 0.02, 0.003);
      }
    }
    for (let s of [1, -1]) {
      const crestPad = crest(0, s > 0 ? 3.728 : 3.28, s, s === 1 ? 0.084 : 0.013);
      crestPad.scale.setScalar(s > 0 ? 1 : 1.34);
      for (const [r, c] of [
        [1.15, ink],
        [1, accent],
        [0.645, shade],
        [0.437, accent],
      ]) {
        poly(
          crestPad,
          c,
          [
            [-0.153 * r, 0.108 * r],
            [0.153 * r, 0.108 * r],
            [0, -0.142 * r],
          ],
          0.048 * (1.15 - r),
          0.017,
          0.006,
        );
      }
    }
    if (ghost) {
      // Fanned mineral feathers, swept backward clear of the arm pivots.
      const base = [0xb1ffff, 0x128bc5, 0x344bcc, 0x18e4df],
        opal = [0xe4d6ff, 0x7e66ff, 0x6731cc, 0xd053ff];
      for (let s of sides) {
        const wing = group(frame, s * 0.322, 3.548, -0.594);
        wing.scale.x = s;
        wing.rotation.y = s * 0.357;
        box(wing, shade, 0.017, 0.047, 0.074, 0.257, 0.446, 0.182, 0.04, 0.009);
        for (const [x, y, h, w, a, k] of [
          [0.379, 0.59, 0.795, 0.137, -0.464, 0],
          [0.611, 0.459, 0.876, 0.151, -0.827, 1],
          [0.777, 0.255, 0.857, 0.153, -1.167, 0],
          [0.758, -0.031, 0.754, 0.151, -1.511, 1],
          [0.605, -0.276, 0.621, 0.127, -1.939, 0],
          [0.446, -0.429, 0.551, 0.105, -2.286, 1],
        ])
          jewel(wing, x, y, -0.037 * k - 0.14, w, h, k ? trim : cyan, k ? opal : base, a, true);
        for (let i = 0; i < 4; i++) {
          const a = 0.741 + 0.456 * i;
          jewel(wing, 0.279 * sin(a), 0.279 * cos(a), -0.258, 0.096, 0.374, 0x94feff, base, -a, true);
        }
        jewel(wing, 0, 0, -0.318, 0.133, 0.192, shade, opal, 0.241, true);
      }
      jewel(frame, 0, 3.403, 0.453, 0.079, 0.146, accent, opal);
    }
  }
  if (cape) {
    const braid = crystal ? accent : king ? sun : gold;
    const gleam = crystal ? ice : glint;
    const jewelColors = alt ? [gleam, accent, trim, main] : [0x9affff, 0x00bfea, 0x0c51c5, 0x308dff];
    // Cascading back pleats. The lining, hem and piping use the same fold
    // function as the face of the cape to keep an even seam at any angle.
    const drape = (u, v, pad = 0) => {
      const w = 2 * u - 1,
        sag = 1 - v;
      const phase = pi * (3.2 * w + 0.19 * sin(2 * pi * v) * sag);
      const x = (0.629 + 0.427 * sag) * w + 0.045 * sag * sin(4 * v + 2 * w);
      const y = 4.217 - (king ? 2.46 : 2.205) * sag + 0.225 * w * w * sag - 0.051 * sag * cos(phase);
      const pleats = 0.244 * w * w + 0.088 * cos(phase) * (0.175 + sag) + 0.026 * cos(phase * 2);
      const soften = Math.min(1, Math.max(0, (Math.hypot(x, (v - 0.553) * 2.18) - 0.315) * 5.6));
      const z = -0.47 - 0.356 * sag + pleats * soften - pad;
      return [x, y, z];
    };
    patch(frame, main, 46, 22, drape, true);
    patch(frame, trim, 46, 22, (u, v) => drape(u, v, -0.034));
    for (const u of [0, 1]) {
      path(
        frame,
        shade,
        steps(12, (v) => drape(u, v)),
        0.044,
        0.008,
      );
      path(
        frame,
        braid,
        steps(12, (v) => drape(u, v, 0.028)),
        0.023,
      );
      path(
        frame,
        braid,
        steps(12, (v) => drape(u === 0 ? 0.034 : 0.966, v, 0.021)),
        0.012,
      );
    }
    path(
      frame,
      shade,
      steps(36, (u) => drape(u, 0)),
      0.042,
      0.008,
      7,
      52,
    );
    path(
      frame,
      braid,
      steps(36, (u) => drape(u, 0.024, 0.018)),
      0.034,
      0,
      7,
      52,
    );
    path(
      frame,
      gleam,
      steps(36, (u) => drape(u, 0.059, 0.012)),
      0.013,
      0,
      6,
      52,
    );
    for (let i = 1; i < 8; i++) {
      const u = i / 8;
      path(
        frame,
        i % 2 ? trim : shade,
        steps(12, (v) => drape(u, 0.074 + 0.875 * v, 0.008)),
        [0.004, 0.018, 0.022, 0.003],
        0,
        6,
      );
    }
    function flake(g, r) {
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6;
        const p = (x, y) => [r * (x * cos(a) - y * sin(a)), r * (x * sin(a) + y * cos(a)), 0.022];
        path(g, ice, [p(0, 0), p(0, 1)], 0.062 * r, 0, 6, 2);
        path(g, ice, [p(-0.243, 0.863), p(0, 0.611), p(0.243, 0.863)], 0.056 * r, 0, 6, 4);
      }
      ell(g, ice, 0, 0, 0.021, 0.164 * r, 0.164 * r, 0.031, 0, 10);
    }
    // Epaulettes and the velvet panels that run down from the clasp.
    for (let s of sides) {
      const panel = (u, v) => {
        const x = s * (0.063 + 0.315 * (1 - v) + u * (0.207 + 0.418 * v));
        const y = 2.793 + 1.281 * v + 0.122 * u * v;
        const z = 0.308 + 0.206 * v - 0.162 * u * u + 0.053 * sin(pi * u) * sin(pi * v);
        return [x, y, z];
      };
      patch(frame, main, 11, 16, panel, s === -1);
      for (const u of [0, 1]) {
        path(
          frame,
          shade,
          steps(9, (v) => panel(u, v)),
          0.043,
        );
        path(
          frame,
          u ? trim : braid,
          steps(12, (v) => {
            const p = panel(u, v);
            p[2] += 0.033;
            return p;
          }),
          0.032,
        );
      }
      path(
        frame,
        gleam,
        steps(12, (v) => panel(0.134, v)),
        0.013,
      );
      path(
        frame,
        trim,
        steps(12, (v) => panel(0.711, v)),
        [0.009, 0.021, 0.009],
      );
      const sleeve = sleeves[s === 1 ? 1 : 0];
      wrap(sleeve, arm, braid, -0.613, -0.558, 0.021);
      wrap(sleeve, arm, trim, -0.557, -0.537, 0.022);
      const pin = sleeveBadge(sleeve, 0.556, -0.179, 0.042);
      if (crystal) flake(pin, 0.126);
      else if (king) jewel(pin, 0, 0, 0, 0.066, 0.099, braid, jewelColors);
      else {
        badge(pin, sun, 0, 0, 0.011, 0.121);
        badge(sleeveBadge(sleeve, 1.346, -0.062, 0.021), sun, 0, 0, 0, 0.064);
        badge(sleeveBadge(sleeve, 1.663, -0.397, 0.022), sun, 0, 0, 0, 0.091);
      }
      const clasp = crest(0.389 * s, 3.812, 1, 0.109);
      if (crystal) flake(clasp, 0.125);
      if (wizard) badge(clasp, sun, 0, 0, 0.012, 0.102);
      for (let y of [3.516, 3.321, 3.113]) {
        const tack = crest(0.103 * s, y);
        ell(tack, braid, 0, 0, 0.021, 0.031, 0.032, 0.026, 0.003, 11);
      }
      chestLine(
        trim,
        [
          [s * 0.051, 3.961],
          [s * 0.081, 3.656],
          [s * 0.073, 3.377],
          [s * 0.063, 2.771],
        ],
        0.015,
        0.018,
      );
    }
    // The collar flows down in a shallow V at the breast.
    const fur = (a, r = 0) => {
      // Compress the high coat trim underneath a worn scarf.
      const covered = scarfId != null;
      const x = ((covered ? .521 : .642) + r) * sin(a),
        c = cos(a);
      return [x, (covered ? 4.19 : 4.245) - 0.245 * Math.max(0, c) ** 3 + 0.043 * abs(sin(a)), ((covered ? .38 : .478) + r) * c];
    };
    const rim = steps(24, (f) => fur(tau * f));
    path(frame, shade, rim, 0.137, 0.01, 10, 44);
    if (wizard) {
      path(
        frame,
        trim,
        steps(24, (f) => fur(tau * f, 0.058)),
        0.126,
        0,
        10,
        44,
      );
      path(
        frame,
        braid,
        steps(24, (f) => {
          const [x, y, z] = fur(tau * f, 0.142);
          return [x, y + 0.085, z];
        }),
        0.036,
        0,
        8,
        44,
      );
      path(
        frame,
        main,
        steps(24, (f) => fur(tau * f, 0.146)),
        0.068,
        0,
        9,
        44,
      );
    } else {
      path(
        frame,
        white,
        steps(24, (f) => fur(tau * f, 0.061)),
        0.123,
        0,
        9,
        44,
      );
      const tufts = mini ? 15 : 23;
      for (let k = 0; k < tufts; k++) {
        const a = (tau * (k + 0.46)) / tufts;
        const g = group(frame, ...fur(a, 0.104));
        g.rotation.y = a;
        const len = 1 + 0.16 * cos(k * 2.141);
        if (king) {
          ell(g, k % 3 ? 0xfff9f4 : 0xe7e7f6, 0, 0.014, 0, 0.143, 0.133 * len, 0.125, 0, 12);
          ell(g, white, 0.027, -0.061, 0.018, 0.082, 0.091 * len, 0.103, 0, 10);
          ell(
            g,
            0x232231,
            0.037 * cos(k),
            0.041 * sin(k * 3.13 + 0.702),
            0.118,
            0.04,
            0.021,
            0.016,
            0,
            9,
          ).rotation.z = k * 0.623;
        } else {
          const whisker = loft(
            g,
            k % 2 ? 0xe3faff : white,
            [
              [-0.235 * len, 0.002, 0.002, 0.059, 0.07],
              [-0.128, 0.078, 0.065, 0.023, 0.041],
              [-0.016, 0.126, 0.109, 0, 0.008],
              [0.082, 0.106, 0.118, -0.028, 0],
              [0.151, 0.035, 0.041, -0.048, -0.015],
            ],
            0.003,
            10,
          );
          whisker.rotation.z = sin(a) * 0.841;
          ell(g, accent, -0.011, -0.024, 0.112, 0.024, 0.078, 0.012, 0, 10).rotation.z = sin(a) * 0.994;
        }
      }
    }
    const pin = group(frame, 0, scarfId == null ? 4.002 : 3.924, 0.672);
    if (king) {
      for (let s of sides) {
        ell(pin, gold, s * 0.28, 0.024, -0.082, 0.098, 0.098, 0.073, 0.008, 15);
        ell(pin, sun, s * 0.28, 0.036, -0.027, 0.061, 0.061, 0.03, 0, 11);
      }
      for (let phase of [0, pi]) {
        path(
          pin,
          phase ? gold : sun,
          steps(24, (t) => [
            (t - 0.5) * 0.543,
            0.018 * cos(5 * tau * t + phase),
            -0.018 + 0.014 * sin(5 * tau * t + phase),
          ]),
          0.023,
          0,
          6,
          36,
        );
      }
    }
    if (wizard) {
      ell(pin, gold, 0, 0, 0, 0.143, 0.153, 0.072, 0.012, 19);
      ell(pin, sun, 0, 0, 0.048, 0.118, 0.13, 0.058, 0, 17);
      ell(pin, trim, 0, 0, 0.071, 0.092, 0.106, 0.049, 0.004, 16);
      ell(pin, main, 0, 0.018, 0.092, 0.076, 0.076, 0.044, 0, 14);
      ell(pin, gleam, -0.036, 0.053, 0.131, 0.018, 0.027, 0.007, 0, 10);
    } else {
      jewel(pin, 0, 0, 0, 0.152, 0.194, braid, jewelColors);
    }
    // The motif on the back is visible while riding downhill.
    const rear = group(frame, ...drape(0.5, 0.553, 0.022));
    rear.rotation.y = pi;
    rear.rotateX(king ? -0.141 : -0.163);
    if (wizard) {
      const moon = [];
      for (let i = 0; i <= 21; i++) {
        const t = 0.786 + (i * (tau - 1.572)) / 21;
        moon.push([0.285 * cos(t), 0.285 * sin(t)]);
      }
      for (let i = 0; i <= 18; i++) {
        const t = -1.314 - (i * (tau - 2.628)) / 18;
        moon.push([0.147 + 0.208 * cos(t), 0.208 * sin(t)]);
      }
      poly(rear, sun, moon, 0, 0.021, 0.008, 0.006);
      badge(rear, gleam, 0.181, 0.046, 0.041, 0.111, 5);
    } else if (king) {
      const xy = [
        [-0.302, 0.143],
        [-0.145, 0.042],
        [0, 0.236],
        [0.147, 0.042],
        [0.302, 0.143],
        [0.226, -0.113],
        [-0.226, -0.113],
      ];
      poly(rear, gold, xy, 0, 0.026, 0.008, 0.007);
      box(rear, sun, 0, -0.176, 0.008, 0.443, 0.047, 0.024, 0.011);
      jewel(rear, 0, 0.014, 0.031, 0.052, 0.084, gleam, jewelColors);
      for (let i of [-1, 0, 1])
        ell(rear, sun, i * 0.301, i ? 0.154 : 0.251, 0, 0.037, 0.038, 0.028, 0, 10);
    } else {
      flake(rear, 0.359);
      jewel(rear, 0, 0, 0.066, 0.063, 0.101, ice, jewelColors);
    }
    for (let [u, v, r] of [
      [0.229, 0.687, 0.076],
      [0.194, 0.361, 0.074],
      [0.365, 0.266, 0.076],
      [0.655, 0.266, 0.066],
      [0.794, 0.361, 0.078],
      [0.781, 0.687, 0.088],
      [0.5, 0.164, 0.069],
    ]) {
      const g = group(frame, ...drape(u, v, 0.029));
      g.rotation.y = pi;
      badge(g, wizard ? sun : gleam, 0, 0, 0, r, wizard ? 5 : 4);
    }
  }
}
