// All accessories are built in the head's local frame. A meridian at angle zero
// faces forward. Curved trims follow the same profiles as their supporting fabric.
function makeHeadwear(K, head, mini, outfit = 10, variant = outfit) {
  const { T, group, ell, loft, tube, mesh, poly, ink, white } = K;
  const [name, , , cloth, , kind, accent] = Core.gear[variant] || Core.gear[outfit] || Core.gear[10];
  const alternate = variant !== outfit;
  if (!kind || kind === 'classic') return;
  const hat = group(head);
  hat.name = name;
  const { sin, cos, PI, abs, sqrt } = Math,
    tau = 2 * PI,
    sides = [-1, 1];
  const gold = 0xffb91c,
    honey = 0xe47909,
    light = 0xffed76,
    black = 0x10111d;
  const samples = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n));
  function stroke(p, c, pts, w, steps, edge = 0) {
    return tube(p, c, pts, w, edge, 8, steps || Math.max(8, pts.length * 2));
  }
  function loop(p, c, fn, w, n = 40, edge = 0) {
    const pts = samples(mini ? Math.ceil(n * 0.48) : n, (i, m) => fn((i * tau) / m));
    return stroke(p, c, [...pts, pts[0]], w, n, edge);
  }
  function ball(p, c, x, y, z, r, edge = 0, n = 14) {
    return ell(p, c, x, y, z, r, r, r, edge, n);
  }
  // Profile lofts allow an upturned brim, gathered seams, and asymmetrical folds.
  function surface(p, c, rows, edge = 0, closed = true) {
    const xyz = [],
      ids = [],
      n = rows[0].length;
    for (let j = 0; j < rows.length; j++)
      for (let i = 0; i < n; i++) {
        xyz.push(...rows[j][i]);
        if (j === 0 || (!closed && i === n - 1)) continue;
        const a = (j - 1) * n + i,
          b = (j - 1) * n + ((i + 1) % n);
        ids.push(a, b, a + n, b, b + n, a + n);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    geo.setIndex(ids);
    geo.computeVertexNormals();
    return mesh(p, geo, c, edge);
  }
  function revolve(p, c, profile, fn, edge = 0.009, n = 48) {
    const m = mini ? Math.max(14, Math.round(n * 0.44)) : n;
    return surface(
      p,
      c,
      profile.map((row) => samples(m, (i) => fn((i * tau) / m, ...row))),
      edge,
    );
  }
  function polar(a, w, d, h, z = -0.033) {
    return [w * sin(a), h, z + d * cos(a)];
  }
  function sash(p, c, w, d, h, base, edge = 0.009) {
    const pt = (a, r, k) => polar(a, w + r, d + r, base(a) + k * h);
    revolve(
      p,
      c,
      [
        [-0.061, 0.05],
        [-0.018, 0],
        [-0.004, 0.04],
        [0.002, 0.15],
        [0.004, 0.47],
        [0.001, 0.87],
        [-0.004, 0.96],
        [-0.013, 1],
        [-0.071, 0.95],
        [-0.061, 0.05],
      ],
      pt,
      edge,
    );
    return pt;
  }
  function star(p, c, x, y, z, r, rot = 0, edge = 0) {
    let s = group(p, x, y, z);
    s.rotation.z = rot;
    poly(
      s,
      c,
      samples(10, (i) => {
        const k = (i % 2 ? 0.48 : 1) * r;
        return [sin((PI * i) / 5) * k, cos((PI * i) / 5) * k];
      }),
      0,
      0.012,
      r * 0.043,
      edge,
    );
    return s;
  }
  function pom(p, x, y, z, r, c, tip) {
    ball(p, c, x, y, z, r * 0.93, 0.009, 18);
    const n = mini ? 9 : 25;
    for (let i = 0; i < n; i++) {
      const v = ((i + 0.5) * 2) / n - 1,
        u = sqrt(1 - v * v),
        a = i * 2.4,
        k = r * 0.743;
      ball(
        p,
        i % 4 ? c : tip,
        x + k * u * sin(a),
        y + k * v,
        z + k * u * cos(a),
        r * (0.31 + 0.066 * sin(a * 5)),
        0.005,
        11,
      );
    }
  }

  if (kind === 'pom') {
    // Ribbed wool, slouched crown, rolled cuff, and an off-centre pom-pom.
    const seam = 0xae3416;
    const crown = [
      [0.17, 0.345, 0.345, 0],
      [0.27, 0.389, 0.373, 0],
      [0.35, 0.37, 0.36, -0.016],
      [0.422, 0.328, 0.31, -0.041],
      [0.472, 0.268, 0.265, -0.066],
      [0.513, 0.192, 0.202, -0.09],
      [0.537, 0.119, 0.128, -0.116],
      [0.546, 0.045, 0.054, -0.131],
      [0.547, 0, 0, -0.143],
    ];
    const top = (a, y, w, d, x) => [x + w * sin(a), y, d * cos(a) - 0.05 - (y - 0.28) * 0.22];
    revolve(hat, cloth, crown, top, 0.01);
    if (!mini)
      for (let i = 0; i < 18; i++) {
        const a = (tau * i) / 18;
        stroke(
          hat,
          seam,
          crown.slice(1, -1).map((row) => top(a, ...row)),
          0.0048,
          13,
        );
      }
    const base = (a) => 0.178 + 0.087 * cos(a) + 0.016 * sin(a);
    const cuff = sash(hat, 0xff6720, 0.42, 0.411, 0.119, base, 0.011);
    loop(hat, seam, (a) => cuff(a, -0.006, 0.96), 0.007);
    for (let i = 0; i < (mini ? 16 : 26); i++) {
      let a = (tau * i) / (mini ? 16 : 26);
      stroke(
        hat,
        seam,
        [
          cuff(a, -0.004, 0.025),
          cuff(a - 0.006, 0.003, 0.19),
          cuff(a - 0.025, 0.005, 0.6),
          cuff(a - 0.049, -0.002, 0.94),
        ],
        0.0057,
        7,
      );
      if (!mini)
        stroke(
          hat,
          0xff9640,
          [cuff(a + 0.035, 0.001, 0.12), cuff(a + 0.02, 0.004, 0.48), cuff(a - 0.018, 0.001, 0.88)],
          0.0041,
          6,
        );
    }
    pom(hat, -0.165, 0.506, -0.191, 0.134, white, 0xe4e6f6);
  }

  if (kind === 'visor') {
    const belt = sash(
      hat,
      alternate ? 0x004642 : 0x272633,
      0.436,
      0.421,
      0.12,
      (a) => 0.169 + 0.069 * cos(a),
    );
    for (let s of sides) {
      const tab = group(hat, s * 0.385, 0.267, 0.197);
      tab.rotation.y = s * 1.08;
      tab.rotation.z = -s * 0.16;
      poly(
        tab,
        black,
        [
          [-0.094, -0.074],
          [0.094, -0.074],
          [0.094, 0.074],
          [-0.094, 0.074],
        ],
        0,
        0.04,
        0.007,
        0.008,
      );
      poly(
        tab,
        white,
        [
          [-0.081, -0.034],
          [-0.04, 0.024],
          [-0.028, 0.013],
          [-0.012, 0.042],
          [0.014, 0.01],
          [0.032, 0.025],
          [0.077, -0.034],
          [0.031, -0.002],
          [0.013, -0.018],
          [-0.01, 0.012],
          [-0.026, -0.011],
          [-0.038, -0.004],
        ],
        0.031,
        0.005,
        0,
      );
    }
    loop(hat, 0x4a4957, (a) => belt(a, 0.002, 0.83), 0.005);
    // Double gasket and a curved wraparound lens with baked sunset reflections.
    const lens = (t, u, z = 0) => {
      const x = (u * 2 - 1) * (0.273 + 0.068 * Math.pow(Math.max(0, 1 - (2 * t - 1) ** 4), 0.34));
      return [
        x,
        0.231 + 0.214 * t + 0.09 * Math.exp(-((x / 0.061) ** 2)) * (1 - t) ** 2 - 0.34 * x * x,
        0.448 - 1.06 * x * x + z,
      ];
    };
    const layers = mini ? 11 : 25;
    const bands = alternate
      ? [0x005563, cloth, accent, 0x6cff6c, 0x008d75, cloth, 0xd8ff66]
      : [cloth, 0xff4419, 0xffa810, 0xff4c10, cloth, 0xff6e11, 0xffb70e];
    const stops = (t) => [
      0,
      0.125 + 0.217 * t,
      0.25 + 0.217 * t,
      0.394 + 0.215 * t,
      0.533 + 0.198 * t,
      0.617 + 0.198 * t,
      0.692 + 0.169 * t,
      1,
    ];
    for (let k = 0; k < bands.length; k++) {
      surface(
        hat,
        bands[k],
        samples(layers, (i, n) => {
          const t = (1 - cos((i * PI) / (n - 1))) / 2,
            steps = stops(t);
          return samples(mini ? 3 : 6, (j, m) =>
            lens(t, steps[k] + ((steps[k + 1] - steps[k]) * j) / (m - 1)),
          );
        }),
        0,
        false,
      );
    }
    const path = (z) => [
      ...samples(19, (i) => lens(0, i / 18, z)),
      ...samples(15, (i) => lens((1 - cos(((i + 1) * PI) / 16)) / 2, 1, z)),
      ...samples(19, (i) => lens(1, 1 - i / 18, z)),
      ...samples(15, (i) => lens((1 + cos(((i + 1) * PI) / 16)) / 2, 0, z)),
    ];
    // At a rounded corner the top and bottom are narrowed only at the ends.
    const border = (z) => {
      const edge = path(z);
      return [...edge, edge[0]];
    };
    stroke(hat, black, border(-0.048), 0.049, 84, 0.009);
    stroke(hat, ink, border(-0.009), 0.024, 84);
    stroke(hat, alternate ? accent : 0xffc51e, border(0.003), 0.013, 84);
  }

  if (kind === 'shades') {
    // Each lens has a separate acetate frame, inset glass, and a silver reflection.
    const rim = [
      [-0.158, 0.085],
      [-0.113, 0.104],
      [-0.028, 0.111],
      [0.092, 0.108],
      [0.159, 0.098],
      [0.169, 0.078],
      [0.163, 0.043],
      [0.145, -0.046],
      [0.119, -0.086],
      [0.082, -0.102],
      [0.01, -0.109],
      [-0.056, -0.102],
      [-0.109, -0.072],
      [-0.14, -0.023],
      [-0.156, 0.031],
    ];
    for (let s of sides) {
      const lens = group(hat, s * 0.173, 0.073, 0.437);
      lens.rotation.y = s * 0.288;
      lens.scale.x = s;
      poly(lens, black, rim, 0, 0.045, 0.008, 0.009);
      poly(
        lens,
        0x060916,
        rim.map(([x, y]) => [x * 0.84, y * 0.84]),
        0.032,
        0.011,
        0.007,
      );
      const shine = group(lens);
      shine.scale.x = s;
      poly(
        shine,
        0x7e8393,
        [
          [-0.092, -0.06],
          [-0.057, -0.08],
          [0.053, 0.089],
          [0.001, 0.091],
        ],
        0.046,
        0.003,
        0,
      );
      if (!mini)
        poly(
          shine,
          0xc5c8da,
          [
            [-0.109, -0.036],
            [-0.105, -0.049],
            [-0.016, 0.091],
            [-0.026, 0.09],
          ],
          0.046,
          0.003,
          0,
        );
      stroke(
        hat,
        black,
        [
          [s * 0.32, 0.136, 0.388],
          [s * 0.363, 0.144, 0.324],
          [s * 0.4, 0.141, 0.189],
          [s * 0.422, 0.125, 0.089],
          [s * 0.42, 0.076, -0.008],
        ],
        0.019,
        15,
        0.007,
      );
      ball(lens, 0x77798c, 0.147, 0.061, 0.033, 0.008);
    }
    stroke(
      hat,
      black,
      [
        [-0.056, 0.129, 0.468],
        [0, 0.147, 0.48],
        [0.056, 0.129, 0.468],
      ],
      0.027,
      8,
      0.007,
    );
  }

  if (kind === 'ninja') {
    const base = (a) => 0.195 + 0.011 * cos(a) - 0.024 * sin(a) - 0.031 * sin(a) ** 2;
    const wrap = sash(hat, 0x232632, 0.439, 0.443, 0.162, base, 0.011);
    const side = (a, r, t) => wrap(a, r, t);
    // The orange tie runs into a knot at the left temple.
    surface(
      hat,
      accent,
      [0.08, 0.53, 0.86].map((t) => samples(20, (i) => side(-2.64 + (1.89 * i) / 19, 0.005, t))),
      0,
      false,
    );
    for (let t of [0.09, 0.86])
      stroke(
        hat,
        ink,
        samples(14, (i) => side(-2.64 + (1.89 * i) / 13, 0.006, t)),
        0.005,
        23,
      );
    stroke(
      hat,
      0xb03a0d,
      samples(10, (i) => side(-2.13 + (1.35 * i) / 9, 0.007, 0.35 + 0.11 * sin(i / 4))),
      0.006,
      14,
    );
    for (let [k, c] of [
      [1, 0xffe9b1],
      [0.74, black],
      [0.47, gold],
      [0.26, 0x40284a],
    ]) {
      poly(
        hat,
        c,
        [
          [0, 0.288 + 0.072 * k],
          [0.091 * k, 0.288],
          [0, 0.288 - 0.072 * k],
          [-0.091 * k, 0.288],
        ],
        0.417 + (1 - k) * 0.033,
        0.011,
        0.002,
      );
    }
    ell(hat, accent, -0.382, 0.194, -0.218, 0.091, 0.068, 0.063, 0.009).rotation.z = 0.45;
    const tie = group(hat, -0.384, 0.189, -0.212);
    tie.rotation.y = -0.54;
    poly(
      tie,
      accent,
      [
        [0, 0.032],
        [-0.092, 0.042],
        [-0.149, 0.031],
        [-0.222, -0.042],
        [-0.266, -0.061],
        [-0.179, -0.08],
        [-0.13, -0.074],
        [-0.071, -0.032],
        [0, -0.019],
      ],
      0,
      0.018,
      0.01,
      0.01,
    );
    poly(
      tie,
      accent,
      [
        [0, 0.006],
        [-0.052, -0.092],
        [-0.143, -0.137],
        [-0.207, -0.254],
        [-0.109, -0.236],
        [-0.032, -0.173],
        [0.008, -0.098],
        [0.016, -0.018],
      ],
      -0.031,
      0.022,
      0.011,
      0.009,
    );
    stroke(
      tie,
      0xc63409,
      [
        [0, 0, 0.023],
        [-0.091, 0.006, 0.022],
        [-0.16, -0.028, 0.021],
      ],
      [0.004, 0.008, 0.001],
      8,
    );
  }

  if (kind === 'frog' || kind === 'cat' || kind === 'space') {
    const suit = kind === 'space',
      frog = kind === 'frog';
    const main = alternate ? cloth : suit ? accent : frog ? 0x68dd67 : 0xff83a7;
    const trim = alternate ? accent : suit ? 0xbccce4 : frog ? 0x258947 : 0xd44273;
    // From the rolled lip of the opening, around the cheeks, to the nape.
    // The lower edge recedes so the animal hoods clear the beard and collar.
    const shell = (a, w, h, z, tilt = 0) => {
      const v = cos(a),
        u = sin(a),
        side = u * u;
      const rear = Math.max(0, -z);
      return [
        w * u * (1 + (suit ? 0 : 0.104) * Math.max(0, -v)),
        (suit ? -0.015 : -0.09) +
          h * v +
          (suit ? 0 : 0.05) * v ** 4 * Math.min(1, h / 0.4) -
          rear * (suit ? 0.146 : 0.097),
        z + tilt * v - (suit ? 0.116 : 0.128) * side * Math.min(1, abs(tilt) * 9) - rear * 0.051,
      ];
    };
    const lip = suit ? [0.456, 0.431, 0.391, -0.057] : [0.492, 0.401, 0.231, 0.127];
    const shoulder = suit ? [0.54, 0.527, 0.274, 0.022] : [0.557, 0.513, 0.11, 0.136];
    const inset = ([w, h, z, t], extra, dz) => [w + extra, h + extra, z + dz, t];
    revolve(
      hat,
      main,
      [
        inset(lip, 0.008, -0.061),
        lip,
        inset(lip, 0.021, 0.009),
        inset(lip, 0.049, -0.009),
        shoulder,
        [suit ? 0.563 : 0.579, 0.548, 0.022, 0.092],
        [0.563, 0.54, -0.158, 0.048],
        [0.516, 0.501, -0.309, 0.005],
        [0.41, 0.421, -0.426],
        [0.281, 0.305, -0.517],
        [0.155, 0.177, -0.566],
        [0.048, 0.055, -0.585],
        [0, 0, -0.588],
      ],
      shell,
      0.011,
      64,
    );
    const ring = (c, d, dz, r) => loop(hat, c, (a) => shell(a, ...inset(lip, d, dz)), r, 56);
    ring(ink, 0, 0, suit ? 0.024 : 0.012);
    ring(trim, 0.014, 0.006, suit ? 0.016 : 0.01);
    ring(main, 0.026, 0.008, suit ? 0.018 : 0.012);
    if (suit) {
      ring(0xe0eafa, 0.039, -0.002, 0.011);
      const axis = group(hat, 0, -0.401, -0.04);
      const seam = (y, w, d) => (a) => polar(a, w, d, y + 0.042 * (1 - cos(a)), 0.033);
      const base = (a, r, h) => seam(h, 0.525 + r, 0.465 + r)(a);
      revolve(
        axis,
        alternate ? 0x6668c6 : 0xd4e1f4,
        [
          [-0.092, -0.103],
          [-0.014, -0.103],
          [0.008, -0.082],
          [0.016, -0.03],
          [0.013, -0.004],
          [-0.009, 0.015],
          [-0.088, 0.026],
          [-0.092, -0.103],
        ],
        base,
        0.01,
      );
      loop(axis, 0x334259, (a) => base(a, -0.012, -0.102), 0.011, 48);
      loop(axis, white, (a) => base(a, 0.008, 0.003), 0.009, 48);
      poly(
        axis,
        0x243046,
        [
          [-0.095, -0.068],
          [0.095, -0.068],
          [0.095, -0.022],
          [-0.095, -0.022],
        ],
        0.516,
        0.015,
        0.008,
      );
      poly(
        axis,
        0x647d8e,
        [
          [-0.075, -0.056],
          [0.075, -0.056],
          [0.075, -0.03],
          [-0.075, -0.03],
        ],
        0.528,
        0.006,
        0.003,
      );
      // Rear pressure seal and ridged service pack.
      loop(hat, 0x8b9ab8, (a) => shell(a, 0.519, 0.5, -0.307, 0.005), 0.008);
      const pack = group(hat, 0, -0.069, -0.595);
      pack.rotation.y = PI;
      poly(
        pack,
        0xbec9dc,
        [
          [-0.159, -0.096],
          [0.159, -0.096],
          [0.159, 0.08],
          [0.121, 0.112],
          [-0.121, 0.112],
          [-0.159, 0.08],
        ],
        0,
        0.064,
        0.019,
        0.008,
      );
      for (let i = -1; i <= 1; i++)
        stroke(
          pack,
          ink,
          [
            [-0.091, i * 0.046, 0.052],
            [0.091, i * 0.046, 0.052],
          ],
          0.012,
          4,
        );
      for (let s of sides) {
        const hub = group(hat, s * 0.521, 0.013, 0.097);
        hub.rotation.y = s * 1.49;
        const axle = group(hub);
        axle.rotation.x = PI / 2;
        function disc(c, z, r, d, edge = 0) {
          loft(
            axle,
            c,
            [
              [z - d, r * 0.89, r * 0.89],
              [z - d * 0.77, r, r],
              [z - d * 0.32, r, r],
              [z, r * 0.91, r * 0.91],
            ],
            edge,
            28,
          );
        }
        disc(0x455064, 0.035, 0.18, 0.114, 0.009);
        disc(alternate ? 0x686cc9 : white, 0.083, 0.164, 0.107, 0.009);
        disc(0xb3c0dc, 0.098, 0.146, 0.024);
        disc(ink, 0.114, 0.111, 0.032);
        disc(alternate ? accent : cloth, 0.123, 0.095, 0.023);
        disc(alternate ? 0x11c8f5 : gold, 0.128, 0.065, 0.022);
        ell(hub, light, -0.019, 0.024, 0.13, 0.013, 0.023, 0.005, 0, 12).rotation.z = -0.48;
        for (let j = 0; j < 3; j++) {
          const a = s * (0.544 + j * 0.235),
            v = base(a, 0.02, -0.048);
          const rivet = group(axis, ...v);
          rivet.rotation.y = a;
          ell(rivet, ink, 0, 0, 0, 0.029, 0.029, 0.014, 0, 12);
          ell(rivet, 0x627795, 0, 0, 0.01, 0.018, 0.018, 0.009, 0, 10);
        }
        stroke(
          hat,
          alternate ? accent : 0x8798b5,
          [
            shell(s * 0.896, ...shoulder),
            shell(s * 0.857, 0.563, 0.548, 0.022, 0.092),
            shell(s * 0.745, 0.563, 0.54, -0.158, 0.048),
            shell(s * 0.559, 0.516, 0.501, -0.309, 0.005),
            shell(s * 0.394, 0.41, 0.421, -0.426),
          ],
          0.0064,
          18,
        );
        const lightPod = group(hat, s * 0.26, 0.462, 0.193);
        lightPod.rotation.set(-1.24, 0, -s * 0.483, 'ZXY');
        ell(lightPod, ink, 0, 0, 0, 0.063, 0.043, 0.029, 0.006, 16);
        ell(lightPod, alternate ? accent : cloth, 0, 0, 0.014, 0.052, 0.037, 0.023, 0, 16);
        ell(lightPod, alternate ? white : gold, 0, 0.001, 0.029, 0.036, 0.025, 0.012, 0, 12);
      }
    } else if (frog) {
      for (let s of sides) {
        const x = s * 0.249;
        ball(hat, main, x, 0.436, 0.085, 0.168, 0.011, 25);
        ell(hat, white, x, 0.459, 0.184, 0.121, 0.126, 0.099, 0.008, 22);
        ell(hat, 0x070817, x, 0.468, 0.258, 0.084, 0.086, 0.044, 0.007, 20);
        ball(hat, white, x + 0.023, 0.498, 0.298, 0.022);
        ell(hat, ink, s * 0.049, 0.405, 0.349, 0.012, 0.022, 0.013, 0, 14).rotation.z = -s * 0.82;
        const cheek = group(hat, s * 0.305, 0.326, 0.266);
        cheek.rotation.set(-0.61, s * 0.59, -s * 0.22);
        ell(cheek, 0xff8494, 0, 0, 0, 0.072, 0.043, 0.023, 0, 20);
        for (let j = 0; j < 3; j++) {
          const a = (1.01 + 0.297 * j) * s;
          const [x, y, z] = shell(a, ...inset(lip, 0.061, -0.047));
          const spot = group(hat, x, y, z);
          spot.rotation.y = s * 0.83;
          ell(spot, 0x219752, 0, 0, 0, 0.047, 0.071 - 0.008 * j, 0.017, 0, 16).rotation.z =
            -s * (0.38 - 0.27 * j);
        }
        for (let j = 0; j < 3; j++) {
          const spot = group(hat, s * (0.303 + j * 0.101), 0.264 - j * 0.16, -0.431 + j * 0.043);
          spot.rotation.set(0.44 - j * 0.25, -s * (0.62 + j * 0.24), 0);
          ell(spot, 0x25a35a, 0, 0, 0, 0.068, 0.089, 0.031, 0, 16);
        }
      }
    } else {
      for (let s of sides) {
        const ear = group(hat, s * 0.332, 0.362, 0.029);
        ear.scale.x = s;
        loft(
          ear,
          main,
          [
            [-0.191, 0.19, 0.104],
            [-0.076, 0.185, 0.106],
            [0.018, 0.166, 0.096, 0.016],
            [0.108, 0.129, 0.078, 0.043],
            [0.186, 0.083, 0.06, 0.064],
            [0.234, 0.042, 0.036, 0.079],
            [0.246, 0.02, 0.017, 0.084],
            [0.251, 0.003, 0.003, 0.085],
          ],
          0.011,
          28,
        );
        const inner = [
          [-0.093, 0.039],
          [0.084, 0.197],
          [0.114, 0.114],
          [0.13, 0.014],
          [0.109, -0.059],
        ];
        const fold = group(ear, 0, 0, 0.094);
        fold.rotation.x = -0.22;
        poly(fold, alternate ? 0x2c1c78 : 0x98345b, inner, 0, 0.023, 0.014);
        poly(
          fold,
          accent,
          inner.map(([x, y]) => [0.041 + (x - 0.041) * 0.89, 0.051 + (y - 0.051) * 0.87]),
          0.011,
          0.017,
          0.009,
        );
        const smile = [
          [0, 0.405, 0.361],
          [s * 0.022, 0.39, 0.375],
          [s * 0.065, 0.388, 0.372],
          [s * 0.099, 0.41, 0.348],
        ];
        stroke(hat, 0x51233b, smile, 0.008, 13);
        for (let j = 0; j < 2; j++) {
          const line = samples(6, (i, n) => {
            const t = i / (n - 1),
              d = 0.056 + 0.009 * sin(PI * t) - 0.034 * j;
            return shell(s * (0.253 + 0.326 * t), ...inset(lip, d, 0.014 - (d - 0.024) * 0.62));
          });
          stroke(hat, 0x51233b, line, [0.004, 0.008, 0.004], 11);
        }
        for (let j = 0; j < 3; j++) {
          const a = (1.35 + 0.19 * j) * s;
          const stripe = samples(8, (i, n) => {
            const t = i / (n - 1);
            return shell(
              a + s * (0.074 - 0.049 * j) * t,
              0.58 - t ** 3 * 0.068,
              0.55 - t ** 3 * 0.106,
              -0.098 + 0.33 * t,
              0.104,
            );
          });
          stroke(hat, alternate ? 0x422384 : 0x923658, stripe, [0.024, 0.023, 0.018, 0.001], 12);
        }
      }
      poly(
        hat,
        alternate ? accent : 0xb73563,
        [
          [-0.031, 0.43],
          [0.031, 0.43],
          [0, 0.404],
        ],
        0.348,
        0.026,
        0.006,
      );
    }
  }

  if (kind === 'duck') {
    const yellow = 0xffdf45;
    const dome = (a, w, d, h, bend = 0) => polar(a, w, d, h + bend * cos(a));
    revolve(
      hat,
      yellow,
      [
        [0.315, 0.321, 0.178, 0.08],
        [0.443, 0.409, 0.173, 0.104],
        [0.461, 0.441, 0.193, 0.105],
        [0.454, 0.433, 0.253, 0.083],
        [0.431, 0.418, 0.322, 0.078],
        [0.388, 0.381, 0.386, 0.062],
        [0.327, 0.319, 0.44, 0.048],
        [0.236, 0.228, 0.497, 0.024],
        [0.132, 0.131, 0.534, 0.006],
        [0, 0, 0.55],
      ],
      dome,
      0.011,
    );
    loop(hat, cloth, (a) => dome(a, 0.454, 0.434, 0.181, 0.104), 0.014, 44);
    for (let s of sides) {
      const flap = group(hat, s * 0.345, 0.18, -0.166);
      flap.scale.x = s;
      loft(
        flap,
        yellow,
        [
          [-0.232, 0.027, 0.064, 0.053],
          [-0.201, 0.063, 0.092, 0.054],
          [-0.152, 0.078, 0.107, 0.054],
          [-0.083, 0.086, 0.111, 0.029],
          [0.014, 0.085, 0.139, 0.001],
          [0.089, 0.068, 0.202, -0.034],
          [0.16, 0.03, 0.087, -0.062],
        ],
        0.009,
        21,
      );
      const cord = [
        [s * 0.356, 0.232, 0.177],
        [s * 0.402, 0.136, 0.21],
        [s * 0.423, -0.004, 0.264],
        [s * 0.451, -0.162, 0.303],
        [s * 0.429, -0.325, 0.291],
      ];
      stroke(hat, yellow, cord, [0.046, 0.041, 0.038, 0.037, 0.024], 20, 0.009);
      pom(hat, s * 0.428, -0.353, 0.291, 0.095, cloth, yellow);
      ell(hat, 0x16121b, s * 0.166, 0.452, 0.305, 0.045, 0.044, 0.031, 0.007, 18);
      ball(hat, white, s * 0.166 - 0.012, 0.466, 0.336, 0.009);
    }
    // Orange two-piece bill and a swept tuft of down.
    ell(hat, 0xf56808, 0, 0.337, 0.414, 0.161, 0.034, 0.087, 0.008);
    ell(hat, 0x892902, 0, 0.351, 0.43, 0.174, 0.013, 0.099);
    loft(
      hat,
      0xff8a0d,
      [
        [0.353, 0.168, 0.115, 0, 0.409],
        [0.365, 0.182, 0.117, 0, 0.407],
        [0.382, 0.161, 0.102, 0, 0.398],
        [0.397, 0.104, 0.078, 0, 0.393],
        [0.422, 0.071, 0.057, 0, 0.39],
        [0.437, 0.036, 0.033, 0, 0.383],
        [0.44, 0.003, 0.003, 0, 0.38],
      ],
      0.008,
      32,
    );
    for (let s of sides) ball(hat, black, s * 0.037, 0.408, 0.459, 0.008);
    for (let i = 0; i < 3; i++) {
      ell(
        hat,
        yellow,
        -0.031 - i * 0.038,
        0.554 - i * 0.017,
        0.083 - i * 0.077,
        0.037,
        0.093,
        0.034,
        0.008,
        16,
      ).rotation.z = 0.91 + i * 0.27;
    }
  }

  if (kind === 'sailor') {
    const low = (a) => 0.215 + 0.06 * cos(a) + 0.03 * sin(a);
    const tape = sash(hat, cloth, 0.391, 0.395, 0.08, low);
    loop(hat, white, (a) => tape(a, 0.005, 0.51), 0.013, 48);
    const beret = (a, w, h) => polar(a, w, w * 0.95, low(a) + h);
    revolve(
      hat,
      white,
      [
        [0.32, 0.068],
        [0.392, 0.079],
        [0.45, 0.105],
        [0.474, 0.128],
        [0.474, 0.164],
        [0.448, 0.202],
        [0.386, 0.248],
        [0.297, 0.282],
        [0.184, 0.306],
        [0.098, 0.315],
        [0, 0.316],
      ],
      beret,
      0.011,
    );
    loop(hat, 0xc9cee6, (a) => beret(a, 0.467, 0.12), 0.007);
    if (!mini)
      for (let i = 1; i <= 5; i++) {
        let a = (i * tau) / 6;
        stroke(
          hat,
          0xd4d9eb,
          [
            [0.474, 0.16],
            [0.448, 0.202],
            [0.386, 0.248],
            [0.297, 0.282],
            [0.184, 0.306],
            [0.098, 0.315],
            [0, 0.316],
          ].map(([w, h]) => beret(a, w, h)),
          0.0045,
          14,
        );
      }
    const anchor = group(hat, 0, 0.462, 0.409);
    anchor.rotation.x = -0.55;
    loop(anchor, cloth, (a) => [0.017 * sin(a), 0.063 + 0.017 * cos(a), 0.004], 0.0075, 16);
    stroke(
      anchor,
      cloth,
      [
        [0, 0.049, 0.005],
        [0, -0.06, 0.005],
      ],
      0.008,
      5,
    );
    stroke(
      anchor,
      cloth,
      [
        [-0.041, 0.024, 0.006],
        [0, 0.024, 0.006],
        [0.041, 0.024, 0.006],
      ],
      0.0075,
      6,
    );
    for (let s of sides) {
      stroke(
        anchor,
        cloth,
        [
          [0, -0.061, 0.005],
          [s * 0.038, -0.051, 0.006],
          [s * 0.071, -0.02, 0.005],
        ],
        0.008,
        8,
      );
      poly(
        anchor,
        cloth,
        [
          [s * 0.079, 0.003],
          [s * 0.049, -0.014],
          [s * 0.081, -0.033],
        ],
        0.006,
        0.008,
        0.001,
      );
    }
  }

  if (kind === 'west') {
    const leather = 0x854124,
      dark = 0x502318;
    // Pinched cattleman's crown with a centre crease and a woven gold hatband.
    const pinch = (a, w, d, h, t = 0) => polar(a, w, d, h + t * sin(a) ** 2);
    revolve(
      hat,
      leather,
      [
        [0.378, 0.357, 0.247],
        [0.367, 0.364, 0.311],
        [0.346, 0.346, 0.405, 0.027],
        [0.304, 0.324, 0.502, 0.046],
        [0.269, 0.298, 0.552, 0.06],
        [0.226, 0.249, 0.568, 0.057],
        [0.187, 0.201, 0.548, 0.037],
        [0.119, 0.145, 0.509, 0.028],
        [0, 0, 0.506],
      ],
      pinch,
      0.011,
    );
    const rim = (a, r, h) =>
      polar(
        a,
        r,
        0.79 * r,
        0.28 + h + 0.163 * (r / 0.621) ** 3 * sin(a) ** 6 + 0.021 * cos(2 * a) - 0.026 * cos(a),
      );
    revolve(
      hat,
      leather,
      [
        [0.244, -0.019],
        [0.429, -0.02],
        [0.543, -0.022],
        [0.611, -0.016],
        [0.628, 0],
        [0.624, 0.015],
        [0.61, 0.022],
        [0.548, 0.024],
        [0.443, 0.022],
        [0.281, 0.018],
      ],
      rim,
      0.011,
      64,
    );
    loop(hat, 0xdf8741, (a) => rim(a, 0.625, 0.012), 0.009, 64);
    const tie = sash(hat, dark, 0.37, 0.373, 0.072, () => 0.296);
    for (let s of sides) {
      loop(
        hat,
        s === 1 ? gold : light,
        (a) => tie(a, 0.006 + s * 0.005 * sin(a * 16), 0.5 + s * 0.239 * cos(a * 16)),
        0.013,
        mini ? 48 : 128,
        0.004,
      );
    }
    const badge = group(hat, 0, 0.396, 0.32);
    badge.rotation.x = -0.225;
    star(badge, dark, 0, 0, 0.005, 0.099, 0, 0.006);
    star(badge, gold, 0, 0, 0.018, 0.086);
    star(badge, light, 0, 0, 0.029, 0.068);
    ball(badge, 0xffc542, 0, 0, 0.026, 0.021);
  }

  if (kind === 'pirate') {
    const red = 0xe31d36,
      dark = 0x670c21;
    const tie = sash(hat, red, 0.427, 0.414, 0.089, (a) => 0.188 + 0.074 * cos(a));
    loop(hat, 0x9e0b2d, (a) => tie(a, 0.004, 0.28), 0.006);
    loft(
      hat,
      dark,
      [
        [0.24, 0.441, 0.39, 0, -0.032],
        [0.347, 0.418, 0.37, 0, -0.037],
        [0.44, 0.352, 0.306, 0, -0.051],
        [0.516, 0.271, 0.221, 0, -0.061],
        [0.558, 0.178, 0.157, 0, -0.056],
        [0.581, 0.094, 0.077, 0, -0.052],
        [0.586, 0, 0, 0, -0.043],
      ],
      0.01,
    );
    // Lobes of the tricorn sweep up from a single continuous, turned brim.
    const brim = (a, r, t) => {
      const tip = 0.5 + 0.5 * cos(3 * a);
      return polar(
        a,
        0.447 + 0.149 * t + r,
        0.417 + 0.081 * t + r,
        0.255 + 0.082 * cos(a) + 0.021 * sin(a) ** 2 + (0.062 + 0.203 * tip ** 1.6) * t,
      );
    };
    revolve(
      hat,
      cloth,
      [
        [-0.104, 0],
        [-0.018, -0.05],
        [0.005, 0.024],
        [0.019, 0.236],
        [0.019, 0.569],
        [0.01, 0.896],
        [0, 1],
        [-0.025, 0.998],
        [-0.032, 0.9],
        [-0.041, 0.52],
        [-0.07, 0.011],
      ],
      brim,
      0.011,
      72,
    );
    loop(hat, gold, (a) => brim(a, 0.001, 0.997), 0.018, 72, 0.007);
    loop(hat, light, (a) => brim(a, 0.013, 1.01), 0.005, 72);
    const flag = group(hat, 0, 0.478, 0.457);
    flag.scale.setScalar(1.09);
    flag.rotation.x = 0.23;
    for (let s of sides) {
      stroke(
        flag,
        white,
        [
          [-0.094, -0.051 * s, 0],
          [0.094, 0.051 * s, 0],
        ],
        0.009,
        7,
      );
      for (let d of sides)
        for (let k of sides)
          ball(
            flag,
            white,
            0.094 * d + d * k * 0.004,
            0.051 * d * s - s * d * k * 0.009,
            0,
            0.012,
            0,
            10,
          );
    }
    ell(flag, white, 0, 0.011, 0.01, 0.069, 0.063, 0.03, 0.007, 22);
    poly(
      flag,
      white,
      [
        [-0.042, 0.011],
        [0.042, 0.011],
        [0.032, -0.057],
        [-0.032, -0.057],
      ],
      0.021,
      0.024,
      0.006,
    );
    for (let s of sides) {
      ell(flag, black, s * 0.028, 0.011, 0.039, 0.021, 0.022, 0.009, 0, 14);
      stroke(
        flag,
        black,
        [
          [s * 0.011, -0.043, 0.04],
          [s * 0.011, -0.061, 0.04],
        ],
        0.0035,
        5,
      );
    }
    poly(
      flag,
      black,
      [
        [0, -0.009],
        [-0.009, -0.029],
        [0.009, -0.029],
      ],
      0.041,
      0.003,
      0,
    );
    const knot = group(hat, -0.416, 0.122, -0.106);
    ell(knot, red, 0, 0, 0, 0.065, 0.062, 0.062, 0.009, 16);
    for (let i = 0; i < 2; i++) {
      const tail = group(knot, 0, 0, -i * 0.052);
      tail.rotation.z = i * 0.619;
      poly(
        tail,
        red,
        [
          [0, 0.036],
          [-0.099, 0.018],
          [-0.168, -0.051],
          [-0.202, -0.119],
          [-0.106, -0.094],
          [-0.031, -0.054],
          [0.011, -0.031],
        ],
        0,
        0.018,
        0.008,
        0.009,
      );
      stroke(
        tail,
        cloth,
        [
          [0, 0, 0.021],
          [-0.08, -0.018, 0.018],
          [-0.132, -0.064, 0.018],
        ],
        [0.006, 0.009, 0.001],
        9,
      );
    }
    const hoop = group(hat, -0.458, -0.043, 0.036);
    hoop.rotation.y = -0.28;
    loop(hoop, gold, (a) => [0.038 * sin(a), 0.059 * cos(a), 0], 0.012, 22, 0.007);
    ball(hoop, light, 0, 0.046, 0.015, 0.014);
  }

  if (kind === 'mage') {
    const violet = alternate ? 0x74164f : 0x482099;
    const rim = (a, w, h) =>
      polar(a, w, w * 0.88, 0.238 + 0.065 * cos(a) + 0.093 * sin(a) + h + 0.018 * cos(2 * a + 0.6));
    revolve(
      hat,
      violet,
      [
        [0.231, -0.024],
        [0.411, -0.023],
        [0.534, -0.021],
        [0.564, -0.01],
        [0.571, 0.011],
        [0.55, 0.032],
        [0.445, 0.049],
        [0.364, 0.035],
        [0.239, 0.012],
      ],
      rim,
      0.012,
      60,
    );
    loop(hat, accent, (a) => rim(a, 0.565, 0.018), 0.011, 54);
    const cone = (a, x, h, w, d, lean, tilt = 0) => [
      x + w * sin(a) * cos(lean),
      h + w * sin(a) * sin(lean) + tilt * cos(a),
      d * cos(a) - 0.047,
    ];
    const fold = [
      [0, 0.249, 0.404, 0.369, 0.211, 0.055],
      [-0.026, 0.364, 0.359, 0.335, 0.28, 0.036],
      [-0.076, 0.456, 0.305, 0.281, 0.329, 0.026],
      [-0.138, 0.536, 0.233, 0.234, 0.437, 0.013],
      [-0.228, 0.598, 0.155, 0.175, 0.957],
      [-0.327, 0.605, 0.101, 0.13, 1.616],
      [-0.406, 0.561, 0.076, 0.091, 2.188],
      [-0.477, 0.487, 0.053, 0.065, 2.532],
      [-0.491, 0.404, 0.028, 0.032, 2.994],
      [-0.496, 0.362, 0.004, 0.003, PI],
    ];
    revolve(hat, cloth, fold, cone, 0.011, 44);
    if (!mini)
      for (let a of [-2.6, -1.48, 1.12, 2.53]) {
        stroke(
          hat,
          violet,
          fold.slice(0, -1).map((row) => cone(a, ...row)),
          [0.009, 0.009, 0.004, 0.002],
          23,
        );
      }
    const moon = group(hat, -0.092, 0.488, 0.242);
    moon.rotation.set(-0.649, 0.039, 0.074);
    const crescent = [];
    for (let i = 0; i <= 24; i++) {
      const a = 1.518 + (i * (tau - 1.96)) / 24;
      crescent.push([0.109 * cos(a), 0.109 * sin(a)]);
    }
    for (let i = 1; i <= 18; i++) {
      const a = -0.945 - (i * 3.34) / 18;
      crescent.push([0.047 + 0.089 * cos(a), 0.036 + 0.089 * sin(a)]);
    }
    poly(moon, alternate ? accent : 0xffdf41, crescent, 0, 0.019, 0.001);
    for (let [x, y, z, r, turn, tilt] of [
      [0.135, 0.483, 0.204, 0.055, 0.361, -0.58],
      [-0.262, 0.386, 0.196, 0.052, -0.724, -0.312],
      [-0.308, 0.558, 0.099, 0.033, -0.469, -0.309],
      [0.267, 0.389, 0.164, 0.034, 0.792, -0.39],
      [-0.392, 0.548, -0.052, 0.032, -1.857, -0.32],
      [-0.111, 0.446, -0.339, 0.068, 3.14, -0.548],
      [0.18, 0.394, -0.273, 0.045, 2.56, -0.32],
    ]) {
      const pin = group(hat, x, y, z);
      pin.rotation.set(tilt, turn, -0.16, 'YXZ');
      star(pin, alternate ? accent : 0xffde38, 0, 0, 0, r);
    }
    ball(hat, gold, -0.495, 0.367, -0.045, 0.03, 0.007);
    stroke(
      hat,
      gold,
      [
        [-0.495, 0.363, -0.045],
        [-0.508, 0.291, -0.045],
      ],
      0.009,
      5,
      0.006,
    );
    star(hat, gold, -0.51, 0.25, -0.045, 0.074, 0.099, 0.009);
    star(hat, light, -0.51, 0.25, -0.033, 0.054, 0.099);
  }

  if (kind === 'king' || kind === 'ice' || kind === 'phantom') {
    const royal = kind === 'king',
      ghost = kind === 'phantom';
    const metal = alternate ? (royal ? accent : cloth) : royal ? gold : ghost ? 0x352260 : 0x49ddff;
    const trim = alternate ? 0xffface : royal ? light : ghost ? accent : 0xc8ffff;
    const lower = alternate ? cloth : royal ? honey : ghost ? 0x7c4ded : 0x008fc8;
    const colorway = alternate
      ? royal
        ? [accent, 0x11deb4, cloth, 0x37f199]
        : [accent, 0xffbe00, 0xf95109, 0xffed0b]
      : royal
        ? [0x58e6ff, 0x2289ef, 0x0a42ad, 0x24b8ff]
        : ghost
          ? [0xf7dfff, 0xbd88ff, 0x7022de, 0xed98ff]
          : [0xd9ffff, 0x1ceefb, 0x0493d9, 0x40dafa];
    // Individually cut facets retain their contrasting colours from any angle.
    function jewel(p, w, h, d, colors, setting) {
      const outline = [
        [0, h],
        [w, 0],
        [0, -h],
        [-w, 0],
      ];
      if (setting)
        poly(
          p,
          setting,
          outline.map(([x, y]) => [x * 1.22, y * 1.22]),
          0,
          0.037,
          0.005,
          0.008,
        );
      const tip = setting ? 0.021 : 0;
      for (let i = 0; i < 4; i++) {
        const a = [...outline[i], tip],
          b = [...outline[(i + 1) % 4], tip];
        const front = [-w * 0.135, h * 0.054, d + tip],
          rear = [0, 0, -d * 0.69];
        let g = new T.BufferGeometry();
        g.setAttribute(
          'position',
          new T.Float32BufferAttribute([...b, ...a, ...front, ...a, ...b, ...rear], 3),
        );
        g.computeVertexNormals();
        mesh(p, g, colors[i]);
        if (!mini) stroke(p, 0xeaffff, [a, front], 0.0027, 3);
      }
      if (!setting) stroke(p, ink, [...outline.map(([x, y]) => [x, y, 0]), [0, h, 0]], 0.005, 16);
    }
    const base = (a) => 0.237 + 0.044 * cos(a);
    const crown = (a, r, k) => polar(a, 0.429 + r, 0.421 + r, base(a) + k);
    const arc = (a, r, h) => {
      const crest = (1 - Math.pow(abs(sin(5 * a)), 0.47)) * (royal ? 0.124 : ghost ? 0.045 : 0.059);
      return crown(a, r + crest * h * 0.28, h * ((ghost ? 0.11 : 0.084) + crest));
    };
    revolve(
      hat,
      metal,
      [
        [-0.089, 0.05],
        [-0.015, 0],
        [0.002, 0.044],
        [0.009, 0.38],
        [0.006, 0.934],
        [0.001, 1],
        [-0.028, 1],
        [-0.036, 0.88],
        [-0.076, 0.08],
      ],
      arc,
      0.009,
      mini ? 68 : 150,
    );
    loop(hat, lower, (a) => crown(a, 0, 0.01), 0.016, 52, 0.007);
    loop(hat, trim, (a) => crown(a, 0.004, 0.022), 0.008, 52);
    loop(hat, trim, (a) => arc(a, 0.005, 1), 0.009, mini ? 60 : 150);
    if (ghost) {
      // A domed velvet skullcap cradles the two curling crystal horns.
      loft(
        hat,
        0x312459,
        [
          [0.262, 0.386, 0.364, 0, -0.031],
          [0.338, 0.367, 0.343, 0, -0.03],
          [0.402, 0.291, 0.26, 0, -0.03],
          [0.449, 0.197, 0.183, 0, -0.046],
          [0.476, 0.099, 0.091, 0, -0.057],
          [0.483, 0.003, 0.003, 0, -0.06],
        ],
        0.009,
      );
      for (let s of sides) {
        const horn = group(hat);
        horn.scale.x = s;
        const ridge = (a, x, y, z, r, lean) => [
          x + cos(lean) * sin(a) * r,
          y - sin(lean) * sin(a) * r,
          z + cos(a) * r,
        ];
        const path = [
          [0.24, 0.302, 0.023, 0.123, 0.94],
          [0.31, 0.354, 0.01, 0.117, 0.927],
          [0.398, 0.407, -0.012, 0.092, 0.801],
          [0.448, 0.474, -0.045, 0.071, 0.412],
          [0.469, 0.551, -0.074, 0.055, 0.112],
          [0.462, 0.597, -0.096, 0.041, -0.056],
        ];
        revolve(horn, 0x5332a6, path, ridge, 0.011, 26);
        for (let i = 1; i < 5; i++) {
          loop(
            horn,
            i === 1 ? 0x9c7bff : accent,
            (a) => ridge(a, ...path[i]),
            i === 1 ? 0.019 : 0.009,
            27,
          );
        }
        const tip = group(horn, 0.45, 0.614, -0.09);
        tip.rotation.set(-0.223, 0, 0.22);
        jewel(tip, 0.061, 0.145, 0.068, [0xc4fff2, 0x12ebcb, 0x017c94, 0x56ffdd]);
      }
    }
    const count = ghost ? 5 : 10;
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count;
      const focus = i === 0;
      const stone = group(
        hat,
        ...crown(a, focus ? 0.033 : 0.015, focus ? 0.132 : ghost ? 0.084 : 0.129),
      );
      stone.rotation.y = a;
      stone.rotation.x = focus ? 0 : 0.244;
      const w = focus ? 0.071 : ghost ? 0.046 : royal ? 0.051 : 0.074;
      const h = focus ? 0.116 : ghost ? 0.071 : royal ? 0.092 : 0.114;
      jewel(
        stone,
        w,
        h,
        w * 0.77,
        colorway,
        focus ? (alternate ? accent : ghost ? 0x65ffe6 : royal ? gold : 0xd2fbff) : null,
      );
      const b = a + PI / count;
      const inset = group(hat, ...crown(b, 0.01, 0.061));
      inset.rotation.y = b;
      if (royal || ghost) {
        ball(inset, alternate ? cloth : royal ? 0x169ff7 : 0x69ffeb, 0, 0, 0, 0.021, 0.005, 12);
        if (!mini) ball(inset, white, -0.003, 0.008, 0.018, 0.006, 0, 8);
      } else {
        inset.rotation.x = 0.221;
        inset.position.y += 0.031;
        jewel(
          inset,
          0.051,
          0.083,
          0.044,
          alternate
            ? [0xfff8c1, 0xffd563, 0xf87a0e, 0xfff7b3]
            : [0x8effff, 0x4fdcf6, 0x089ce0, 0x96fdff],
        );
      }
    }
  }

  if (kind === 'phones') {
    const bass = outfit === 12,
      rim = bass ? cloth : accent;
    const body = alternate ? (bass ? accent : cloth) : bass ? 0x163b29 : 0x1d2536;
    const metal = alternate ? 0xffcee5 : bass ? 0xb1d99b : 0x566074;
    const arch = (a, r, z) => [(0.481 + r) * sin(a), 0.12 + (0.417 + r) * cos(a), z - 0.051];
    const arc = (r, z) => samples(mini ? 17 : 39, (i, n) => arch((i / (n - 1) - 0.5) * 2.97, r, z));
    const cross = [
      [-0.038, 0.044],
      [-0.03, 0.06],
      [0.015, 0.062],
      [0.029, 0.056],
      [0.037, 0.041],
      [0.037, -0.042],
      [0.029, -0.055],
      [0.016, -0.061],
      [-0.025, -0.061],
      [-0.038, -0.046],
      [-0.038, 0.044],
    ];
    surface(
      hat,
      body,
      cross.map(([r, z]) => arc(r, z)),
      0.01,
      false,
    );
    surface(hat, rim, [arc(0.038, 0.026), arc(0.038, -0.026)], 0, false);
    stroke(hat, rim, arc(0.019, 0.06), 0.008, 38);
    for (let s of sides) {
      const ear = group(hat, s * 0.455, 0.082, -0.007);
      ear.rotation.y = s * 1.32;
      poly(
        ear,
        black,
        [
          [-0.069, 0.106],
          [0.069, 0.106],
          [0.054, 0.211],
          [-0.059, 0.211],
        ],
        0.016,
        0.084,
        0.009,
        0.008,
      );
      poly(
        ear,
        bass ? metal : rim,
        [
          [-0.04, 0.168],
          [0.04, 0.168],
          [0.036, 0.204],
          [-0.04, 0.204],
        ],
        0.063,
        0.006,
        0.003,
      );
      const dial = group(ear);
      dial.rotation.x = PI / 2;
      function cup(c, rows, edge = 0) {
        loft(
          dial,
          c,
          rows.map(([h, r]) => [h, r * 0.88, r]),
          edge,
          32,
        );
      }
      cup(
        black,
        [
          [-0.099, 0.127],
          [-0.09, 0.158],
          [-0.056, 0.18],
          [-0.01, 0.184],
          [0.007, 0.176],
          [0.021, 0.15],
        ],
        0.01,
      );
      cup(0x374154, [
        [0.007, 0.161],
        [0.019, 0.175],
        [0.03, 0.175],
        [0.041, 0.153],
      ]);
      cup(
        body,
        [
          [0.026, 0.154],
          [0.035, 0.173],
          [0.068, 0.17],
          [0.088, 0.151],
          [0.098, 0.131],
        ],
        0.009,
      );
      cup(
        rim,
        [
          [0.072, 0.156],
          [0.08, 0.161],
          [0.098, 0.155],
          [0.108, 0.143],
          [0.109, 0.129],
        ],
        0.007,
      );
      cup(alternate ? body : bass ? 0x094722 : 0x101a31, [
        [0.104, 0.127],
        [0.111, 0.128],
        [0.116, 0.118],
        [0.118, 0.106],
      ]);
      if (!mini)
        loop(
          ear,
          alternate ? white : bass ? 0xbdff76 : 0x82faff,
          (a) => [0.122 * sin(a), 0.139 * cos(a), 0.108],
          0.004,
          28,
        );
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.033,
          y = -0.043 + [0.041, 0.071, 0.114, 0.075, 0.041][i + 2];
        poly(
          ear,
          bass ? white : rim,
          [
            [x - 0.009, -0.043],
            [x + 0.009, -0.043],
            [x + 0.009, y],
            [x - 0.009, y],
          ],
          0.12,
          0.005,
          0.0014,
        );
      }
    }
  }
}
