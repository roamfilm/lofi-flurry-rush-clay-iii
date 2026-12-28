// Each item has one print, shared by the dressing room and all the riders on course.
const { makeBoard, makeScarf, drawScarfPattern } = (() => {
  const tau = Math.PI * 2,
    sin = Math.sin,
    cos = Math.cos;
  const swatches = new Map(),
    prints = new Map(),
    metallic = '#101e3e',
    snow = '#fffdf5';
  const accents = {
    0: ['#053ed0', '#60eaff'],
    1: ['#bd2109', '#ffc646'],
    2: ['#006483', '#89ffdd'],
    3: ['#840747', '#ff9bd1'],
    4: ['#e4260e', '#fff879'],
    5: ['#01877c', '#b2ffdc'],
    6: ['#310991', '#ffacfa'],
    7: ['#070f3d', '#b9acff'],
    8: ['#060c26', '#ffac40'],
    9: ['#e86900', '#fff297'],
    27: ['#aa0644', '#ffacc6'],
    28: ['#0748af', '#b4ffff'],
    29: ['#005f60', '#e1ff84'],
    30: ['#d43d81', '#ffe2ef'],
    31: ['#a84607', '#ffff97'],
    32: ['#4306a1', '#ffcf53'],
    33: ['#2581cf', '#e7ffff'],
    34: ['#007171', '#c8ffef'],
    36: ['#5923bd', '#4fffff'],
    37: ['#085295', '#fda3ff'],
    38: ['#903033', '#ffce7e'],
    39: ['#ac213a', '#ffcc71'],
    40: ['#0f347c', '#7ff1ff'],
    41: ['#194cbd', '#b0fdff'],
    42: ['#245a41', '#e6ff77'],
    43: ['#257152', '#ffef8d'],
    44: ['#191734', '#51ffea'],
    45: ['#42146a', '#ffabef'],
    46: ['#de2249', '#ffe57c'],
    47: ['#e23519', '#fff777'],
    48: ['#752589', '#ffb34c'],
    49: ['#ab1557', '#fff467'],
    50: ['#00464a', '#f8ef62'],
    51: ['#035f54', '#8dffcb'],
    52: ['#17194a', '#ff9ed6'],
    53: ['#20205b', '#9ee4ff'],
    54: ['#420b3f', '#ff9c69'],
    55: ['#8c0522', '#ffcb28'],
    56: ['#18448b', '#d0fffe'],
    57: ['#3375a8', '#eeffff'],
    58: ['#0c4094', '#ebff68'],
    59: ['#063376', '#daff60'],
    60: ['#c83539', '#ffff8d'],
    61: ['#d06214', '#ffffaf'],
    71: ['#6e1037', '#ffd36b'],
    72: ['#03463d', '#ffd367'],
  };
  function mix(a, b, t) {
    const f = (c, i) => parseInt(c.slice(i, i + 2), 16);
    return (
      '#' +
      [1, 3, 5]
        .map((i) =>
          Math.round(f(a, i) * (1 - t) + f(b, i) * t)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  }
  function design(id, outfit) {
    const [title, type, price, base, level] = Core.gear[id];
    let main = base,
      [shade, light] = accents[id] || [mix(base, metallic, 0.57), mix(base, snow, 0.59)];
    let name = title.toLowerCase();

    return {
      id,
      name,
      main,
      shade,
      light,
      type,
      price,
      level,
      key: name === 'binding' ? main + shade : id === 1 ? name : id,
    };
  }

  // Draw in deck coordinates, with the tips centred on 128 and 896.
  function painter(c, d) {
    const { main, shade, light, name } = d;
    const random = Core.random([d.id, name, d.level, d.price].join('/'));
    function grad(x, y, u, v, ...stops) {
      const g = c.createLinearGradient(x, y, u, v);
      stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
      return g;
    }
    function path(points) {
      c.beginPath();
      c.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
    }
    function poly(color, ...points) {
      path(points);
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    function line(color, w, ...points) {
      path(points);
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke();
    }
    function circle(color, x, y, r, w = 0) {
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      if (w) {
        c.strokeStyle = color;
        c.lineWidth = w;
        c.stroke();
      } else {
        c.fillStyle = color;
        c.fill();
      }
    }
    function at(x, y, angle, draw) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      draw();
      c.restore();
    }
    function around(n, draw, rot = 0) {
      for (let i = 0; i < n; i++) at(0, 0, (i * tau) / n + rot, () => draw(i));
    }
    function star(x, y, size, color = snow, points = 4, rot = 0) {
      at(x, y, rot, () =>
        poly(
          color,
          ...Array.from({ length: 2 * points }, (_, i) => {
            const a = (i * Math.PI) / points,
              r = size * (i % 2 ? (points === 4 ? 0.33 : 0.48) : 1);
            return [sin(a) * r, -cos(a) * r];
          }),
        ),
      );
    }
    function scatter(count, scale = 1) {
      for (let i = 0; i < count; i++) {
        const x = random() * 1024,
          y = random() * 256,
          r = scale * (2 + random() * 4);
        if (i % 4) circle(snow + 'ab', x, y, r * 0.6);
        else star(x, y, r * 2.3, i % 3 ? snow : light);
      }
    }
    function tips(draw) {
      at(128, 128, 0, draw);
      at(896, 128, 0, () => {
        c.scale(-1, 1);
        draw();
      });
    }
    function stripe(x, width, tilt, color) {
      poly(color, [x + tilt, -1], [x + tilt + width, -1], [x - tilt + width, 257], [x - tilt, 257]);
    }
    function crystal(x, y, r, color) {
      at(x, y, 0, () => {
        c.scale(r / 80, r / 80);
        c.lineJoin = 'round';
        c.lineCap = 'round';
        around(6, () => {
          line(color, 9, [0, 0], [0, -75]);
          line(color, 8, [-18, -57], [0, -41], [18, -57]);
          line(color, 6, [-14, -35], [0, -24], [14, -35]);
          poly(color, [0, -64], [9, -74], [0, -83], [-9, -74]);
        });
        circle(color, 0, 0, 16);
      });
    }
    function gem(x, y, r, color) {
      at(x, y, 0, () => {
        c.scale(r / 70, r / 70);
        poly(color, [-72, -20], [-46, -55], [46, -55], [72, -20], [0, 64]);
        poly(snow, [-72, -20], [-46, -55], [-25, -20], [0, -55], [25, -20], [46, -55], [72, -20]);
        poly('#ffffffa6', [-25, -20], [25, -20], [0, 64]);
        poly('#ffffff56', [-72, -20], [-25, -20], [0, 64]);
        line(snow, 4, [-72, -20], [-46, -55], [46, -55], [72, -20], [0, 64], [-72, -20]);
      });
    }
    function peaks() {
      for (let i = 0; i < 12; i++) {
        const x = i * 95 - 30,
          y = 50 + random() * 106;
        poly('#e6ffff42', [x - 113, 224], [x, y], [x + 100, 224]);
      }
      tips(() => {
        for (const [x, y, r] of [
          [55, -47, 105],
          [-70, -29, 100],
          [-11, -81, 154],
        ]) {
          poly(light, [x - r, y + r * 1.46], [x, y], [x + r, y + r * 1.46]);
          poly(
            shade,
            [x - r, y + r * 1.46],
            [x, y],
            [x - r * 0.12, y + r * 0.7],
            [x + r * 0.48, y + r * 1.46],
          );
          poly(main, [x, y], [x + r, y + r * 1.46], [x + r * 0.6, y + r * 1.46]);
          poly(
            snow,
            [x - r * 0.47, y + r * 0.68],
            [x, y],
            [x + r * 0.34, y + r * 0.5],
            [x + r * 0.09, y + r * 0.33],
            [x + r * 0.07, y + r * 0.48],
            [x - r * 0.09, y + r * 0.29],
          );
        }
        poly(main, [-132, 62], [60, 89], [138, 53], [187, 143], [-140, 143]);
        line(light, 6, [-128, 68], [-24, 84], [144, 59]);
        star(43, -62, 15);
        star(-71, -74, 8);
      });
    }
    function waves(aurora) {
      for (let i = 0; i < 5; i++) {
        const y = 65 + 40 * i,
          w = i % 2 === 0 ? light : main;
        c.beginPath();
        c.moveTo(-5, 270);
        c.lineTo(-5, y - 14);
        for (let j = 0; j < 3; j++) {
          const x = j * 360;
          c.bezierCurveTo(x + 86, y - 140 + i * 13, x + 202, y + 70, x + 360, y - 14);
        }
        c.lineTo(1080, 270);
        c.fillStyle = grad(0, y - 55, 0, y + 42, w, main, shade);
        c.fill();
        c.strokeStyle = i % 2 === 0 ? snow + 'ad' : light;
        c.lineWidth = 4;
        c.stroke();
      }
      if (aurora) {
        for (let i = 0; i < 36; i++) {
          let x = i * 30,
            y = 234 - random() * 65;
          poly(
            '#062e4f',
            [x - 29, 260],
            [x - 17, y + 43],
            [x - 24, y + 43],
            [x - 9, y + 23],
            [x - 16, y + 23],
            [x, y - 9],
            [x + 16, y + 23],
            [x + 9, y + 23],
            [x + 24, y + 43],
            [x + 17, y + 43],
            [x + 29, 260],
          );
        }
        tips(() => crystal(0, -9, 60, snow));
      } else {
        tips(() => {
          gem(-8, -5, 66, shade);
          for (let j = 0; j < 8; j++)
            circle(snow, random() * 155 - 75, random() * 154 - 75, 3 + random() * 7, 2);
        });
      }
    }
    function fire() {
      tips(() => {
        for (let y of [-126, -32, 63]) {
          at(-84, y, 0, () => {
            for (let i = 0; i < 3; i++) {
              c.scale(0.82, 0.8);
              c.translate(0, 9);
              c.beginPath();
              c.moveTo(-64, -6);
              c.bezierCurveTo(72, -40, 119, 45, 362, 12);
              c.bezierCurveTo(272, 68, 166, 78, 97, 55);
              c.bezierCurveTo(120, 82, 149, 100, 192, 95);
              c.bezierCurveTo(95, 125, 19, 40, -69, 70);
              c.fillStyle = [shade, light, main][i];
              c.fill();
            }
          });
        }
        circle(shade, -12, 0, 62);
        circle(light, -12, 0, 53);
        poly(main, [3, -46], [-46, 7], [-13, 7], [-25, 46], [22, -6], [-7, -6]);
      });
    }
    function showers(arrows = false) {
      tips(() => {
        for (let i = 0; i < 11; i++) {
          const x = random() * 320 - 64,
            y = random() * 265 - 130,
            w = random() * 12 + 4;
          poly(i % 3 === 0 ? snow : light + 'a0', [x, y], [x + 230, y - 76], [x + w, y + w]);
          star(x, y, w * 1.3);
        }
        if (!arrows) {
          poly(light, [-30, 18], [194, -83], [23, 17], [168, -2], [-21, 42]);
          star(-12, 17, 74, shade, 5, -0.2);
          star(-12, 17, 66, snow, 5, -0.2);
          star(-12, 17, 39, light, 5, -0.2);
        }
      });
    }
    function eclipse() {
      tips(() => {
        const halo = c.createRadialGradient(0, 0, 50, 0, 0, 115);
        [snow, '#ff9b1c', '#ef425881', '#ff4c4600'].forEach((s, i) => halo.addColorStop(i / 3, s));
        circle(halo, 0, 0, 115);
        circle(snow, 0, 0, 63);
        circle(shade, -6, -7, 58);
        at(0, 0, -0.41, () => {
          c.beginPath();
          c.ellipse(0, 0, 130, 20, 0, 0, Math.PI);
          c.strokeStyle = light;
          c.lineWidth = 5;
          c.stroke();
          line(snow, 2, [-164, 10], [182, 10]);
          star(54, 10, 27);
        });
      });
    }
    function peppermint() {
      for (let x = -100; x < 1200; x += 115) {
        stripe(x, 36, 64, snow);
        stripe(x + 45, 8, 64, snow);
        stripe(x + 86, 20, 64, shade + '7c');
      }
      tips(() => {
        circle(shade, 0, 0, 80);
        circle(snow, 0, 0, 73);
        around(8, () => {
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(14, -44, 62, -27);
          c.arc(0, 0, 67, -0.41, -0.02);
          c.quadraticCurveTo(21, -26, 0, 0);
          c.fillStyle = main;
          c.fill();
        });
      });
    }
    function sun() {
      tips(() => {
        around(20, () => poly(light, [0, -40], [-9, -74], [0, -152], [9, -74]));
        circle(shade, 0, 0, 68);
        circle(light, 0, 0, 59, 5);
        poly(main, [-42, -24], [-16, -7], [0, -36], [16, -7], [42, -24], [30, 17], [-30, 17]);
        line(light, 8, [-29, 29], [29, 29]);
        star(0, 0, 11);
        for (let [x, y] of [
          [-42, -24],
          [0, -36],
          [42, -24],
        ])
          circle(snow, x, y, 5);
      });
    }
    function facets() {
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 16; i++) {
          const x = 70 * i - 26 * j,
            y = 70 * j;
          poly(i % 2 ? '#ffffff55' : shade + '48', [x, y], [x + 70, y], [x + 44, y + 70]);
          poly(j % 2 ? '#ffffff88' : shade + '25', [x, y], [x - 26, y + 70], [x + 44, y + 70]);
        }
      tips(() => {
        crystal(0, 0, 86, shade);
        crystal(0, 0, 72, snow);
      });
    }
    function prism() {
      const colors = ['#ff3cac', '#ff8338', '#fff35d', '#83ffbd', '#42d7ff', '#7654ff'];
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 6; j++) {
          const k = i * 538 + j * 39;
          stripe(k + 78, 40, -105, colors[j]);
        }
      tips(() => {
        poly(shade, [-8, -86], [84, 66], [-100, 66]);
        poly(light, [-8, -63], [64, 55], [-80, 55]);
        gem(-8, 7, 39, main);
      });
    }
    function koi() {
      // The white koi turn towards the curl of the water on both ends.
      for (let j = 0; j < 6; j++)
        for (let i = -1; i < 12; i++) {
          const x = i * 100 + (j % 2) * 50;
          for (let r = 23; r < 54; r += 10) circle(light + '7a', x, j * 56, r, 3);
        }
      tips(() => {
        circle(shade, -8, 0, 86);
        circle(light, -8, 0, 79, 3);
        at(-12, -8, 0.79, () => {
          c.fillStyle = snow;
          c.beginPath();
          c.moveTo(-63, -22);
          c.bezierCurveTo(-64, -61, 17, -67, 38, 28);
          c.bezierCurveTo(42, 43, 60, 45, 85, 38);
          c.bezierCurveTo(74, 69, 52, 50, 46, 50);
          c.bezierCurveTo(46, 62, 38, 78, 13, 81);
          c.bezierCurveTo(28, 61, 40, 34, 14, 21);
          c.bezierCurveTo(-8, 5, -68, 14, -63, -22);
          c.fill();
          poly(snow, [-29, -36], [-21, -74], [5, -37]);
          poly(snow, [-23, 3], [-26, 31], [5, 3]);
          for (let [x, y, r] of [
            [-30, -23, 16],
            [-5, -12, 9],
            [16, 1, 11],
          ])
            circle(main, x, y, r);
          circle(metallic, -49, -30, 5);
          circle(metallic, -47, -13, 5);
        });
        circle(snow, -61, -65, 5);
      });
    }
    function tide() {
      for (let i = 0; i < 8; i++) {
        const pts = Array.from({ length: 85 }, (_, k) => [
          k * 13,
          151 + i * 16 + sin(k * 0.37 + i * 0.32) * 18,
        ]);
        line(i % 3 === 0 ? snow : light + 'a6', i % 3 === 0 ? 6 : 3, ...pts);
      }
      tips(() => {
        circle(light, -7, -22, 68);
        circle(snow, -7, -22, 53);
        circle(main, 17, -34, 54);
        star(23, -16, 22, snow);
        star(58, -57, 11, snow);
        for (let i = 0; i < 3; i++)
          line(i === 1 ? light : snow, 6, [-50 + 13 * i, 60 + i * 15], [56 - 14 * i, 60 + i * 15]);
      });
    }
    function sprig(x, y, r, angle) {
      at(x, y, angle, () => {
        c.scale(r / 80, r / 80);
        c.beginPath();
        c.moveTo(0, 80);
        c.quadraticCurveTo(-92, -4, 0, -80);
        c.quadraticCurveTo(92, -4, 0, 80);
        c.fillStyle = light;
        c.fill();
        line(shade, 4, [0, 86], [0, -52]);
        for (let i = 0; i < 3; i++)
          line(shade, 3, [-28, -39 + i * 30], [0, -10 + i * 30], [28, -39 + i * 30]);
      });
    }
    function blossom() {
      const orchid = name === 'orchid veil';
      for (let i = 0; i < 7; i++) {
        const x = 52 + i * 157,
          y = 128 + 29 * sin(i * 1.72);
        sprig(x + 53, y - 16, 55, 0.71);
        at(x, y, i * 0.8, () => {
          around(5, () => {
            c.beginPath();
            c.ellipse(0, -30, 21, 32, 0, 0, tau);
            c.fillStyle = orchid ? light : snow;
            c.fill();
            c.strokeStyle = shade;
            c.lineWidth = 2;
            c.stroke();
            line(main, 3, [0, -15], [0, -42]);
          });
          star(0, 0, orchid ? 32 : 22, shade, 5);
          circle('#ffef86', 0, 0, 8);
        });
      }
    }
    function matcha() {
      peaks();
      tips(() => {
        circle(shade, -9, 0, 72);
        circle(main, -9, 0, 66, 4);
        sprig(-27, -12, 46, -0.59);
        sprig(12, 10, 51, 0.65);
      });
    }
    function opal() {
      facets();
      tips(() => {
        circle(shade, -9, 0, 91);
        circle(main, -9, 0, 80, 4);
        gem(-9, -3, 62, grad(-40, -25, 46, 8, '#38e1ff', '#ff65c8', light));
        star(-64, -39, 22);
        star(45, 32, 12);
      });
    }
    function sunset() {
      c.fillStyle = grad(0, 0, 0, 256, shade, main, light, main, shade);
      c.fillRect(0, 0, 1024, 256);
      tips(() => {
        const daybreak = name === 'daybreak';
        if (daybreak) around(24, () => poly(snow + '7e', [0, -52], [10, -192], [-10, -192]));
        circle(light, -7, -14, 77);
        circle(snow, -7, -14, 65);
        for (let i = 0; i < 7; i++) line(main, 3 + i, [-91, -29 + i * 15], [81, -29 + i * 15]);
        if (daybreak) {
          poly(shade, [-135, 45], [-65, 9], [-25, 36], [27, -6], [136, 61], [136, 150], [-135, 150]);
          poly(snow, [-10, 24], [27, -6], [58, 15], [23, 4], [12, 17], [12, 12]);
        } else for (let i = 0; i < 9; i++) line(shade, 3, [-135 + i * 30, 130], [0, 45]);
        for (let i = 0; i < 4; i++) line(shade, 3, [-136, 45 + i * i * 8], [136, 45 + i * i * 8]);
      });
    }
    function scales() {
      for (let j = 0; j < 7; j++)
        for (let i = -1; i < 14; i++) {
          const x = i * 84 + 42 * (j % 2),
            y = 255 - j * 46;
          for (let r of [53, 33, 20]) {
            circle(r === 20 ? shade : main, x, y, r);
            circle(r === 53 ? shade : light, x, y, r, 4);
          }
        }
    }
    function dragon() {
      scales();
      tips(() => {
        at(-5, 2, -0.23, () => {
          circle(shade, 0, 0, 85);
          circle(light, 0, 0, 77, 3);
          poly(
            main,
            [-69, -18],
            [-34, -14],
            [-24, -43],
            [-61, -76],
            [6, -54],
            [30, -91],
            [24, -48],
            [55, -54],
            [40, -27],
            [69, -24],
            [38, -5],
            [53, 9],
            [24, 11],
            [30, 30],
            [1, 13],
            [-15, 16],
            [-21, 32],
            [-40, 11],
            [-58, 18],
          );
          poly(light, [-10, -18], [24, -36], [9, -13]);
          circle(shade, 4, -20, 4);
          poly(snow, [-51, 4], [-33, 9], [-43, 20]);
          line(light, 6, [-43, 18], [-9, 29], [28, 46], [58, 38]);
          line(light, 4, [-18, 25], [-20, 48], [4, 66]);
          circle(shade, -54, -7, 4);
        });
      });
    }
    function orbit() {
      scatter(100);
      tips(() => {
        at(-9, 0, -0.39, () => {
          circle(grad(0, -69, 0, 66, snow, light, main, shade), 0, 0, 68);
          c.beginPath();
          c.ellipse(0, 0, 110, 25, 0, -0.6, Math.PI + 0.6);
          c.strokeStyle = snow;
          c.lineWidth = 11;
          c.stroke();
          circle(light, 93, 8, 9);
          star(-48, -71, 17);
        });
      });
    }
    function voltage() {
      for (let i = 0; i < 8; i++)
        line(
          i % 2 === 0 ? light : shade,
          6,
          [0, i * 40 - 26],
          [125, i * 40 + 6],
          [198, i * 40 - 20],
          [821, i * 40 - 20],
          [910, i * 40 + 6],
          [1024, i * 40 - 26],
        );
      tips(() => {
        circle(shade, -9, 0, 75);
        circle(main, -9, 0, 66, 5);
        poly(light, [25, -62], [-53, 7], [-18, 7], [-44, 62], [35, -9], [-4, -9]);
      });
    }
    // A brass sleigh bell inside a sprig of holly, repeated at the two tips.
    // Its polished lip and leather loop are deliberately broad at race scale.
    function sleighBell() {
      const gold = grad(-54, 0, 52, 0, '#ed8a1c', '#fff8a9', '#ffc64b', '#db6310', '#ffcf50');
      const ink = '#4a1b27';
      function finish(fill, edge, width) {
        c.fillStyle = fill;
        c.fill();
        c.strokeStyle = edge;
        c.lineWidth = width;
        c.stroke();
      }
      function oval(x, y, rx, ry, fill, edge, width) {
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, 0, tau);
        finish(fill, edge, width);
      }
      c.lineJoin = c.lineCap = 'round';
      oval(0, -38, 13, 18, '#09533a', ink, 12);
      oval(0, -38, 13, 18, '#09533a', gold, 5);
      c.beginPath();
      c.moveTo(-54, 36);
      c.bezierCurveTo(-32, 15, -46, -37, 0, -37);
      c.bezierCurveTo(46, -37, 32, 15, 54, 36);
      c.closePath();
      finish(gold, ink, 5);
      line('#ffef92', 7, [-42, 21], [-23, 15], [2, 13], [24, 15], [42, 21]);
      line('#923320', 5, [-43, 22], [-23, 17], [2, 15], [24, 17], [43, 22]);
      oval(0, 37, 56, 15, gold, ink, 5);
      oval(0, 40, 45, 9, '#712825', '#ed9826', 3);
      circle(ink, 0, 47, 15);
      circle(grad(-11, 35, 11, 58, '#fffbad', '#f99721', '#cf6011'), 0, 47, 11);
      circle(snow, -4, 42, 3);
      star(-22, -6, 16, '#fffce0');
      at(1, -42, 0.22, () => {
        for (const side of [-1, 1]) {
          c.save();
          c.scale(side, 1);
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(11, -18, 26, -23);
          c.quadraticCurveTo(29, -16, 48, -29);
          c.quadraticCurveTo(47, -20, 59, -16);
          c.quadraticCurveTo(43, -12, 43, 1);
          c.quadraticCurveTo(28, -2, 26, 6);
          c.quadraticCurveTo(14, 0, 0, 0);
          finish(grad(0, -21, 8, 7, '#a4ea67', '#28ad68', '#037761'), '#083928', 4);
          line('#094d40', 3, [8, -2], [29, -9], [45, -18]);
          line('#d6f47c', 2, [14, -6], [25, -16]);
          c.restore();
        }
        for (const [x, y] of [
          [-10, -5],
          [9, -9],
          [3, 8],
        ]) {
          circle(ink, x, y, 13);
          circle(grad(x, y - 11, x, y + 11, '#ff6b4b', '#fc1939', '#9f0430'), x, y, 10);
          circle('#fff7bc', x - 3, y - 5, 3);
        }
      });
    }
    function sleighRide() {
      const ivory = '#fff9de',
        fir = '#005543',
        spruce = '#023442';
      c.fillStyle = grad(0, 0, 32, 256, '#e81b40', '#ac0634', shade);
      c.fillRect(0, 0, 1024, 256);
      // Two thin diagonal weaves make a red-on-red tartan under the foil.
      for (let x = -150; x <= 1200; x += 88) {
        stripe(x, 18, 88, '#ff784927');
        stripe(x + 22, 4, 88, '#ffdda439');
        stripe(x + 6, 14, -88, '#44051c35');
        stripe(x + 26, 3, -88, '#ffde782d');
      }
      scatter(100, 0.92);
      // Follow the ski's waist and flared ends with a candy cane border.
      for (const s of [-1, 1]) {
        const edge = [];
        for (let i = 0; i <= 160; i++) {
          const a = (i * Math.PI) / 160,
            x = -2.13 * cos(a),
            r = Math.abs(x);
          const curve = Math.max(0, (r - 1.64) / 0.49);
          const w =
            (0.478 + Math.min(1, r / 1.68) ** 2 * 0.067) * Math.sqrt(Math.max(0, 1 - curve ** 2));
          edge.push([512 + (1024 * x) / 4.26, 128 + (s * (0.028 + 0.949 * w) * 256) / 1.09]);
        }
        line(shade, 69, ...edge);
        line(light, 61, ...edge);
        line(spruce, 53, ...edge);
        line(ivory, 43, ...edge);
        c.setLineDash([23, 21]);
        line('#dd1330', 43, ...edge);
        c.setLineDash([]);
        line('#ffce68', 13, ...edge);
      }
      tips(() => {
        const gold = grad(0, -91, 32, 90, '#ffc246', ivory, '#eda12c', '#ffed9b');
        for (const s of [-1, 1]) {
          at(0, 0, 0, () => {
            c.scale(1, s);
            poly(light, [82, 8], [154, 73], [321, 54], [331, 64], [151, 87]);
            poly(ivory, [78, -5], [154, 49], [318, 35], [341, 40], [152, 68]);
            star(146, 24, 13, light);
          });
        }
        at(9, 0, 0, () => {
          circle(shade, 0, 0, 101);
          circle(gold, 0, 0, 96);
          circle(grad(-8, -90, 14, 75, '#003e43', '#078166', '#003742'), 0, 0, 87);
          circle('#168d76', 0, 0, 74, 2);
          around(48, (i) => {
            if (i % 6 === 0) star(0, -82, 5, ivory);
            else circle(light, 0, -82, 1.8);
          });
          at(2, 4, -0.31, sleighBell);
          star(-67, -53, 17, ivory);
          star(64, 24, 11, light);
          star(-72, 47, 8, light);
        });
      });
      for (const x of [356, 668]) {
        circle(spruce, x, 128, 89);
        circle(light, x, 128, 88, 5);
        at(x, 128, 0, () => around(32, () => line(ivory, 3, [0, 81], [0, 72])));
      }
      at(512, 128, 0, () => {
        poly(light, [-80, 0], [0, -93], [80, 0], [0, 93]);
        poly(fir, [-71, 0], [0, -83], [71, 0], [0, 83]);
        crystal(0, 0, 54, ivory);
        circle(shade, 0, 0, 11);
        star(0, 0, 12, light);
        for (const x of [-78, 78]) star(x, 0, 12, ivory);
      });
    }
    function circuits(fabric){
      const k=(d.id-112)%3,neon=['#23fbff','#ffcd26','#ff39e1'][k];
      if(k===1){
        // Sunburst lacquer on the deck. The scarf uses overlapping gilded waves.
        c.fillStyle=grad(0,0,0,256,'#300420','#a51811','#ec3811','#520a19');c.fillRect(0,0,1024,256);
        for(let row=-1;row<=4;row++)for(let j=-1;j<10;j++){
          const x=j*128+(row%2)*64,y=row*58+61;
          circle('#560a1b',x,y,65);
          for(let r=62;r>9;r-=13)circle(r===62?'#ffbc35':'#c63915',x,y,r,r===62?6:4);
        }
        if(fabric){
          for(let j=0;j<6;j++){
            const x=j*180+48;
            poly('#820b0e',[x-67,128],[x,47],[x+67,128],[x,209]);
            circle(neon,x,128,39,6);
            star(x,128,32,'#ffef9f',8);
          }
        }else{
          for(let j=0;j<2;j++)at(j?896:128,128,j*Math.PI,()=>{
            for(let i=0;i<6;i++){
              const u=i*15;
              line(i%2?'#fff3aa':'#ff8c0b',9,[0,0],[179+i*8,-105+u*2],[273+i*5,-96+u*2]);
            }
          });
          at(512,128,0,()=>{
            circle('#290a25',0,0,123);
            around(16,()=>poly(neon,[-9,-76],[0,-119],[9,-76]));
            circle('#fff185',0,0,73);circle('#e73613',0,0,57);circle('#ffcc29',0,0,39);
          });
        }
        for(const y of [12,244]){line(neon,10,[0,y],[1024,y]);line('#fff2af',2,[0,y+6],[1024,y+6])}
        return;
      }
      if(k===2){
        // Iridescent wing membranes with honeycomb channels and a split stinger.
        c.fillStyle=grad(0,0,1024,256,'#380961','#100929','#662ed2','#110725','#670877');c.fillRect(0,0,1024,256);
        const cells=(x,y,r)=>Array.from({length:6},(_,i)=>[x+r*cos(i*tau/6),y+r*sin(i*tau/6)]);
        for(let i=-1;i<22;i++)for(let j=-1;j<6;j++){
          const x=51*i,y=59*j+(i%2)*29.5,bright=(i+2*j)%5===0;
          poly(bright?neon:'#7841bd',...cells(x,y,32));poly(bright?'#98289b':'#170e38',...cells(x,y,28));
          if(bright)poly('#f990ff',...cells(x,y,11));
        }
        for(let j=0;j<2;j++)at(j?1024:0,128,j*Math.PI,()=>{
          for(const s of [-1,1]){
            poly('#321768',[18,0],[240,118*s],[466,69*s],[225,52*s]);
            line(neon,11,[16,0],[239,88*s],[487,57*s]);
            line('#f7cbff',4,[12,0],[220,47*s],[420,35*s]);
          }
        });
        poly(neon,...cells(512,128,98));poly('#0b0c31',...cells(512,128,89));
        poly('#e886ff',[445,85],[512,119],[579,85],[512,197]);
        poly('#fff1ff',[479,124],[512,141],[545,124],[512,177]);return;
      }
      c.fillStyle=grad(0,0,1024,256,shade,main,'#080f2a',main,shade);c.fillRect(0,0,1024,256);
      for(let i=-2;i<10;i++){
        const x=i*132,slant=(k===2?-1:1)*(fabric?60:94);
        poly(i%2?'#070d28':'#172449',[x,-2],[x+81,-2],[x+slant+81,258],[x+slant,258]);
        line(neon,7,[x,0],[x+slant,256]);
        if(i%2)line('#fff',3,[x+14,0],[x+slant+14,256]);
      }
      for(let j=0;j<2;j++){
        c.save();if(j){c.translate(1024,256);c.rotate(Math.PI)}
        for(let n=0;n<3;n++){
          const a=32+n*18;
          line(neon,7,[0,a],[178-n*28,a],[218-n*28,a+34],[328-n*28,a+34]);
          circle('#ffffff',328-n*28,a+34,7);
        }
        c.restore();
      }
      for(let y of [12,244])line(neon,12,[0,y],[1024,y]);
      if(fabric){
        for(let j=0;j<8;j++){
          const x=94+j*124;
          line('#d8feff',9,[x-28,126],[x,106],[x-12,155],[x+29,124]);
        }
        return;
      }
      circle('#091230',512,128,113);circle(neon,512,128,99,6);
      poly(neon,[540,42],[449,137],[506,137],[479,211],[576,101],[522,101]);
    }
    function board() {
      if(Core.cyber(d.id))return circuits(false);
      if (name === 'sleigh ride') return sleighRide();
      c.fillStyle = grad(0, 20, 20, 256, mix(main, light, 0.3), main, main, shade);
      c.fillRect(0, 0, 1024, 256);
      if(d.id>=100){
        c.fillStyle=grad(0,0,1024,256,shade,main,light,main,shade);c.fillRect(0,0,1024,256);
        for(let j=0;j<11;j++){
          const x=j*94+40;
          if(d.id%3===1)poly('#ffe4a1',[x,42],[x-43,180],[x+43,180]);
          else if(d.id%3===2)crystal(x,128,46,'#efffff');
          else poly('#ffdd8b',[x,38],[x-32,128],[x,218],[x+32,128]);
        }
        for(const y of [26,224])line('#ffe099',8,[0,y],[1024,y]);
        return;
      }
      switch (name) {
        case 'glacier':
          peaks();
          break;
        case 'sea glass':
          waves(false);
          break;
        case 'solar flare':
          fire();
          break;
        case 'starfall':
          showers();
          break;
        case 'eclipse':
          eclipse();
          break;
        case 'candy cane':
          peppermint();
          break;
        case 'aurora':
          waves(true);
          break;
        case 'sun king':
          sun();
          break;
        case 'ice crystal':
          facets();
          break;
        case 'prism drift':
          prism();
          break;
        case 'koi circuit':
          koi();
          break;
        case 'moon tide':
          tide();
          break;
        case 'matcha run':
          matcha();
          break;
        case 'black opal':
          opal();
          break;
        case 'heatwave':
          for (let y = 0; y < 288; y += 31) {
            const pts = Array.from({ length: 110 }, (_, i) => [
              i * 10,
              y + 16 * sin(i * 0.51 + y * 0.015),
            ]);
            line(y % 2 ? light : shade, 10, ...pts);
          }
          tips(() => {
            circle(shade, -11, 0, 82);
            circle(light, -11, 0, 74, 4);
            at(-11, -7, -0.07, () => {
              c.scale(0.58, 0.58);
              for (let i of [-1, 0, 1]) {
                c.beginPath();
                c.moveTo(-50 * i, 72);
                c.bezierCurveTo(-50 * i - 63, 42, -50 * i + 56, -19, -50 * i, -49);
                c.strokeStyle = i ? light : snow;
                c.lineWidth = 20;
                c.stroke();
              }
            });
          });
          break;
        case 'afterglow':
        case 'daybreak':
          sunset();
          break;
        case 'sea dragon':
          dragon();
          break;
        case 'deep orbit':
          orbit();
          break;
        case 'red shift':
          showers(true);
          tips(() => {
            circle(shade, -12, 0, 80);
            for (let x of [-42, -5, 32])
              line(x === -5 ? snow : light, 16, [x + 8, -54], [x - 24, 0], [x + 8, 54]);
          });
          break;
        case 'icebreaker':
          peaks();
          tips(() => {
            circle(shade, -9, 14, 65);
            crystal(-9, 14, 51, snow);
          });
          break;
        case 'wild current':
          voltage();
          break;
        default:
          [facets, peaks, showers, sun, prism, fire, eclipse][Core.hash(name) % 7]();
      }
      scatter(68, 0.86);
      for (const s of [-1, 1]) {
        at(512, 128, 0, () => {
          c.scale(s, 1);
          c.translate(-512, -128);
          stripe(222, 97, 43, shade + '96');
          stripe(224, 23, 43, snow);
          stripe(264, 47, 43, snow);
          stripe(319, 5, 43, light);
          circle(shade, 356, 128, 94, 6);
          circle(light, 356, 128, 89, 3);
          for (let i = 0; i < 32; i++)
            at(356, 128, (tau * i) / 32, () => line(snow, 3, [0, 83], [0, i % 4 === 0 ? 71 : 78]));
        });
      }
      // The split peak stamp stays visible between both bindings.
      at(512, 128, 0, () => {
        poly(shade, [0, -61], [57, 0], [0, 61], [-57, 0]);
        line(light, 4, [0, -53], [50, 0], [0, 53], [-50, 0], [0, -53]);
        poly(snow, [-35, 13], [-7, -26], [2, -13], [-18, 13]);
        poly(light, [-10, 13], [13, -17], [34, 13], [19, 13], [13, 5], [8, 13]);
      });
    }
    function paisley() {
      for (let i = 0; i < 7; i++) {
        const x = 55 + i * 153;
        at(x, 130, i % 2 ? 0.26 : Math.PI + 0.26, () => {
          c.beginPath();
          c.moveTo(-22, -77);
          c.bezierCurveTo(92, -38, 58, 88, -7, 75);
          c.bezierCurveTo(-68, 64, -54, 0, -8, -9);
          c.bezierCurveTo(24, -17, -3, -66, -22, -77);
          c.fillStyle = shade;
          c.fill();
          c.lineWidth = 6;
          c.strokeStyle = light;
          c.stroke();
          circle(light, -4, 30, 29, 4);
          star(-4, 30, 21, snow, 6);
          for (const [u, v] of [
            [21, -7],
            [22, -24],
            [14, -41],
          ])
            circle(light, u, v, 4);
        });
        star(x + 78, 68, 14, light);
        star(x + 74, 190, 18, snow);
        circle(snow, x + 78, 127, 5);
      }
    }
    function moon() {
      for (let x = 72; x < 1060; x += 215) {
        circle(light, x, 126, 57);
        circle(main, x + 27, 104, 55);
        star(x + 41, 96, 24, snow, 5);
        star(x + 99, 165, 16, light);
        line('#ffffff99', 2, [x + 59, 128], [x + 99, 165], [x + 124, 93]);
        circle(snow, x + 124, 93, 6);
      }
      scatter(58, 0.86);
    }
    function fruit() {
      for (let x = 80; x < 1080; x += 220) {
        at(x, 132, -0.25, () => {
          c.beginPath();
          c.moveTo(0, 60);
          c.bezierCurveTo(-147, -62, -10, -65, 0, -24);
          c.bezierCurveTo(10, -65, 147, -62, 0, 60);
          c.fillStyle = shade;
          c.fill();
          c.lineWidth = 5;
          c.strokeStyle = snow;
          c.stroke();
          poly(
            '#aaffa3',
            [0, -22],
            [-45, -44],
            [-17, -44],
            [-19, -71],
            [0, -51],
            [19, -71],
            [17, -44],
            [45, -44],
          );
          for (let [x, y] of [
            [0, -4],
            [-26, -4],
            [26, -4],
            [-12, 17],
            [12, 17],
            [0, 35],
          ])
            circle(light, x, y, 4);
        });
        at(x + 110, 118, 0, () => {
          around(5, () => circle(light, 0, -19, 13));
          circle(snow, 0, 0, 11);
        });
      }
    }
    function royal() {
      for (let x = 64; x < 1100; x += 166) {
        at(x, 128, 0, () => {
          line(light, 7, [0, -82], [72, 0], [0, 82], [-72, 0], [0, -82]);
          poly(light, [0, -48], [-15, -25], [0, 11], [15, -25]);
          for (let i of [-1, 1])
            poly(light, [0, 14], [22 * i, -15], [37 * i, -6], [30 * i, 8], [24 * i, 0]);
          line(light, 8, [-21, 20], [21, 20]);
          star(0, 33, 12);
        });
        circle(snow, x + 82, 128, 6);
      }
    }
    function flames() {
      for (let i = 0; i < 7; i++)
        at(46 + i * 155, 115, 0.14, () => {
          const color = name === 'fireside' ? shade : light;
          for (let i = 0; i < 2; i++) {
            c.beginPath();
            c.moveTo(-35, 83);
            c.bezierCurveTo(-106, 22, -27, -12, -42, -65);
            c.quadraticCurveTo(-12, -45, -18, -11);
            c.bezierCurveTo(42, -61, -18, -76, 24, -109);
            c.bezierCurveTo(18, -53, 55, -56, 44, 9);
            c.quadraticCurveTo(72, -15, 62, -44);
            c.bezierCurveTo(102, 11, 56, 81, 20, 85);
            c.fillStyle = i ? main : color;
            c.fill();
            c.translate(-2, 49);
            c.scale(0.54, 0.54);
          }
        });
    }
    function mist() {
      for (let i = 0; i < 5; i++) {
        const pts = Array.from({ length: 87 }, (_, k) => [
          k * 12,
          59 + i * 35 + sin(k * 0.174 + i * 0.41) * 18,
        ]);
        line(i % 2 ? snow : light + 'b8', i % 2 ? 7 : 13, ...pts);
      }
      if (name === 'polar mist') for (let x = 24; x < 1050; x += 184) crystal(x, 127, 58, snow);
      else
        for (let x = 72; x < 1050; x += 137) {
          circle(light, x, 127, 21, 5);
          circle(snow, x - 21, 91, 9, 3);
        }
    }
    function orchard() {
      for (let x = 82; x < 1050; x += 165) {
        const lemon = name === 'pink lemonade';
        if (lemon) {
          circle(snow, x, 128, 59);
          circle(light, x, 128, 53);
          at(x, 128, 0.2, () =>
            around(8, () => {
              line(snow, 5, [0, 0], [0, -53]);
              circle('#ffd51c', 12, -31, 6);
            }),
          );
        } else {
          circle(light, x, 143, 58);
          circle(shade, x, 145, 49);
          circle(main, x + 3, 138, 44);
          star(x, 88, 32, '#9cff82', 5);
          star(x - 19, 127, 12, snow);
        }
        star(x + 72, 185, 12, light);
      }
    }
    function peppermintKnit() {
      const ivory = '#fff9e4',
        berry = '#d80438',
        plum = '#820e33';
      // A seam-free 1:1:1 repeat. The central flake lines up at the throat.
      const pitch = 1024 / 3;
      for (let i = 0; i < 3; i++) {
        const x = (i + 0.5) * pitch;
        at(x, 128, 0, () => {
          const stitch = 8.5;
          function knit(u, v, color) {
            const x = stitch * u,
              y = stitch * v;
            poly(
              color,
              [x - 4.35, y - 5.3],
              [x, y - 3.2],
              [x + 4.35, y - 5.3],
              [x + 4.1, y + 3.2],
              [x, y + 5.4],
              [x - 4.1, y + 3.2],
            );
            line('#1743381c', 1.35, [x - 3, y - 3], [x, y + 3], [x + 3, y - 3]);
          }
          // The motifs are individual V-shaped stitches, including the stars.
          around(4, () => {
            for (let j = 2; j <= 9; j++) {
              knit(0, -j, ivory);
              if (j <= 7) knit(j, -j, ivory);
            }
            for (let side of [-1, 1]) {
              for (let j = 1; j <= 2; j++) {
                knit(side * j, -5 - j, ivory);
                knit(side * j, -8 - j, ivory);
                if (side > 0) {
                  knit(4 + j, -4, ivory);
                  knit(4, -4 - j, ivory);
                }
              }
              knit(side, -3, ivory);
              knit(3 * side, -2, ivory);
              knit(3 * side, -3, ivory);
              knit(7 * side, -2, light);
              knit(8 * side, -3, light);
              knit(9 * side, -2, light);
              knit(8 * side, -1, light);
            }
            knit(-1, -1, light);
            knit(0, -1, light);
          });
          knit(0, 0, berry);
          for (let side of [-1, 1]) {
            at(0, 0, 0, () => {
              c.scale(side, 1);
              for (const [pos, width, col] of [
                [98, 6, shade],
                [106, 7, light],
                [117, 8, ivory],
                [125, 49, berry],
                [127, 4, plum],
                [138, 4, '#ff7c55'],
              ]) {
                c.fillStyle = col;
                c.fillRect(pos, -128, width, 256);
              }
              for (let row = -3; row <= 3; row++) {
                const y = 45 * row;
                poly(light, [145, y], [161, y - 18], [178, y], [161, y + 18]);
                poly(plum, [151, y], [161, y - 10], [171, y], [161, y + 10]);
                star(161, y, 9, ivory);
              }
            });
          }
        });
      }
      // Make the red and gold horizontal piping visible even on a small sprite.
      for (const side of [-1, 1])
        at(512, 128, 0, () => {
          c.scale(1, side);
          line(shade, 16, [-512, 95], [512, 95]);
          line(light, 6, [-512, 94], [512, 94]);
          line(berry, 27, [-512, 115], [512, 115]);
          line(ivory, 4, [-512, 103], [512, 103]);
        });
    }
    function scarf() {
      if(Core.cyber(d.id))return circuits(true);
      c.fillStyle = grad(0, 0, 0, 256, shade, main, main, main, shade);
      c.fillRect(0, 0, 1024, 256);
      const night = name === 'midnight ninja';
      const trim = night ? light : snow;
      switch (name) {
        case 'holly stripe': case 'starlit velvet': case 'gilded knit': case 'cinnamon twist': case 'frost lace': case 'sugarplum':
          for(let x=0;x<1100;x+=94) {
            line('#fff6df',16,[x,0],[x-62,256]);
            line('#ffcc50',6,[x+25,0],[x-37,256]);
          }
          break;
        case 'peppermint':
          peppermintKnit();
          break;
        case 'dust rider':
          paisley();
          break;
        case 'midnight ninja':
          for (let j = 0; j < 10; j++) {
            const x = j * 120 - 50;
            line(shade, 10, [x, 0], [x + 115, 128], [x, 256]);
            line('#ffffff23', 4, [x + 10, 0], [x + 125, 128], [x + 10, 256]);
          }
          break;
        case 'fireside':
        case 'phoenix fire':
          flames();
          break;
        case 'midnight':
          moon();
          break;
        case 'berry blast':
          fruit();
          break;
        case 'royal violet':
          royal();
          break;
        case 'rose quartz':
          facets();
          for (let x = 32; x < 1024; x += 205) gem(x, 128, 57, shade);
          break;
        case 'northern lights':
          waves(true);
          scatter(20);
          break;
        case 'golden hour':
          for (let x = 102; x < 1080; x += 204) {
            at(x, 127, 0, () => around(14, () => poly(light, [0, -87], [-7, -46], [7, -46])));
            circle(light, x, 127, 37);
            circle(snow, x, 127, 26, 4);
          }
          break;
        case 'mint twist':
          for (let x = -130; x < 1180; x += 150) {
            stripe(x, 44, 78, light);
            stripe(x + 17, 17, 78, snow);
            stripe(x + 68, 17, 78, snow);
            stripe(x + 103, 32, 78, shade + '92');
          }
          break;
        case 'persimmon':
        case 'pink lemonade':
          orchard();
          break;
        case 'sea mist':
        case 'polar mist':
          mist();
          break;
        case 'pear blossom':
        case 'orchid veil':
          blossom();
          break;
        case 'mango stripe':
          for (let x = -150; x < 1120; x += 205) {
            stripe(x, 58, -44, light);
            stripe(x + 64, 12, -44, snow);
            stripe(x + 100, 78, -44, shade);
          }
          break;
        case 'emerald silk':
          scales();
          break;
        case 'starlight':
          scatter(92);
          for (let x = 80; x < 1080; x += 162) {
            const y = 132 + 41 * sin(x);
            star(x, y, 61, light, 8);
            star(x, y, 38, snow, 8);
          }
          break;
        case 'solstice':
          for (let x = 57; x < 1120; x += 155)
            at(x, 132, 0, () => {
              around(12, () => poly(light, [-7, -41], [0, -83], [7, -41]));
              circle(shade, 0, 0, 40);
              circle(light, 0, 0, 34);
              circle(shade, 15, -6, 29);
              star(14, -5, 16);
            });
          break;
        case 'neon pulse':
          for (let x = 0; x < 1024; x += 148) {
            const pts = [
              [x, 133],
              [x + 37, 133],
              [x + 67, 55],
              [x + 94, 191],
              [x + 111, 133],
              [x + 148, 133],
            ];
            line(shade, 26, ...pts);
            line(light, 12, ...pts);
            line(snow, 5, ...pts);
          }
          break;
        case 'blue comet':
        case 'comet tail':
          showers();
          scatter(54);
          for (let x = 290; x < 800; x += 225) {
            poly(light, [x, 138], [x + 210, 41], [x + 78, 119], [x + 155, 112], [x + 2, 160]);
            star(x, 147, 44, snow, 5);
          }
          break;
        case 'binding':
          break;
        case 'tangerine':
          for (let x = -20; x < 1060; x += 126) line('#ffab4644', 16, [x, 0], [x + 75, 128], [x, 256]);
          break;
        default:
          [moon, paisley, fruit, royal, facets, showers, fire][Core.hash(name) % 7]();
      }
      if (!['dust rider', 'fireside', 'midnight ninja', 'peppermint'].includes(name)) {
        stripe(771, 56, 40, trim);
        stripe(850, 25, 40, trim);
        stripe(891, 7, 40, light);
      }
      for (const i of [0, 1]) {
        const y = i ? 256 : 0,
          j = i ? -1 : 1;
        line(shade, 26, [0, y], [1024, y]);
        line(light, 7, [0, y + 14 * j], [1024, y + 14 * j]);
        c.setLineDash([11, 6]);
        line(trim + 'c7', 3, [0, y + 24 * j], [1024, y + 24 * j]);
        c.setLineDash([]);
        if (name !== 'peppermint') line(trim, 7, [982 + 24 * i, 0], [982 + 24 * i, 256]);
      }
      // The alternating stitch directions keep the ribs legible on the bends.
      c.lineWidth = 2;
      for (let j = 0; j < 2; j++) {
        c.beginPath();
        for (let x = 0; x < 1028; x += 9)
          for (let y = 0; y <= 256; y += 9) {
            c.moveTo(x + j * 3, y);
            c.lineTo(x + (1 - j) * 3, y + 6);
          }
        c.strokeStyle = j ? '#22094b12' : '#ffffff21';
        c.stroke();
      }
    }
    return { board, scarf };
  }
  function swatch(d) {
    if (swatches.has(d.key)) return swatches.get(d.key);
    const canvas = document.createElement('canvas');
    const scale = d.name === 'binding' ? 0.25 : 1;
    canvas.width = 1024 * scale;
    canvas.height = 256 * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    const p = painter(ctx, d);
    if (d.type === 0) p.board();
    else p.scarf();
    swatches.set(d.key, canvas);
    return canvas;
  }
  // The illustrated collar and tail use the same print as the inspection view.
  // The caller clips the fabric to the silhouette and may rotate or mirror it.
  function drawScarfPattern(context, id, x, y, w, h) {
    if (Core.gear[id]?.[1] !== 1 || !w || !h) return;
    context.drawImage(swatch(design(id)), x, y, w, h);
  }
  function fabric(T, d) {
    if (prints.has(d.key)) return prints.get(d.key);
    const map = new T.CanvasTexture(swatch(d));
    map.name = d.name;
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mat = new T.MeshStandardMaterial({
      map,
      roughness: d.type === 0 ? 0.32 : 0.89,
      metalness: d.type === 0 ? 0.058 : 0,
    });
    mat.name = d.name;
    prints.set(d.key, mat);
    return mat;
  }

  // This repeating sidewall is visible while the top sheet is foreshortened.
  function candySidewall(T) {
    const key = 'sleigh-edge';
    if (prints.has(key)) return prints.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const c = canvas.getContext('2d');
    c.fillStyle = '#eb153a';
    c.fillRect(0, 0, 256, 64);
    c.transform(1, 0, -0.78, 1, 0, 0);
    for (let u of [0, 256]) {
      c.fillStyle = '#fff9df';
      c.fillRect(u + 28, 0, 100, 64);
      c.fillRect(u + 148, 0, 15, 64);
      c.fillStyle = '#ffba3c';
      c.fillRect(u + 218, 0, 9, 64);
    }
    const map = new T.CanvasTexture(canvas);
    map.wrapS = T.RepeatWrapping;
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mat = new T.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0.07 });
    mat.name = key;
    prints.set(key, mat);
    return mat;
  }

  // One indexed surface can have a separate set of UVs on its reverse.
  function geometry(T) {
    const xyz = [],
      uv = [],
      tri = [];
    function add(x, y, z, u, v) {
      if (u !== undefined) uv.push(u, v);
      xyz.push(x, y, z);
      return xyz.length / 3 - 1;
    }
    function quad(a, b, c, d, reverse = false) {
      if (reverse) tri.push(a, d, b, b, d, c);
      else tri.push(a, b, d, b, c, d);
    }
    function finish() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
      if (uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(tri);
      g.computeVertexNormals();
      return g;
    }
    return { add, quad, finish };
  }
  function makeBoard(K, deck, mini, boardId = 0) {
    const { T, group, loft, mesh, tube, ink, white } = K;
    const d = design(boardId),
      { main, shade, light } = d;
    const n = mini ? 26 : 72,
      m = mini ? 4 : 16;
    const cut = [8, 31, 36, 44, 50, 54, 56, 58].includes(boardId);
    const wide = [2, 4, 27, 38, 40, 42, 52, 60, 71].includes(boardId);
    function section(i, scale) {
      const t = (i / n - 0.5) * Math.PI,
        x = 2.13 * sin(t),
        a = Math.abs(x);
      const u = Math.max(0, (a - 1.5) / 0.63),
        q = Math.max(0, (a - 1.64) / 0.49);
      const waist = 0.478 + Math.pow(Math.min(a / 1.68, 1), 2) * 0.067;
      const shape=boardId===115?.31:boardId===116?.59:boardId===117?.86:cut?.27:wide?.55:.42;
      const w = waist * Math.pow(Math.max(0,1-q*q),shape)*(boardId===116?1.09:1);
      return { x: x * scale, y: 0.228 * u * u, w: (0.028 + 0.949 * w) * scale };
    }
    const face = geometry(T);
    for (let bottom of [false, true]) {
      for (let i = 0; i <= n; i++) {
        const { x, y, w } = section(i, bottom ? 0.991 : 0.984);
        for (let j = 0; j <= m; j++) {
          const z = w * ((2 * j) / m - 1);
          const k = face.add(
            x,
            y - (bottom ? 0.115 : 0),
            z,
            0.5 + x / 4.26,
            0.5 + (bottom ? z : -z) / 1.09,
          );
          if (i && j) face.quad(k - m - 2, k - m - 1, k, k - 1, bottom);
        }
      }
    }
    const print = mesh(deck, face.finish(), fabric(T, d));
    print.name = d.name + ' · twin tip';
    print.receiveShadow = true;
    print.castShadow = true;

    // Talon edge, dyed laminate, thin bevel and the raised top sheet.
    function rail(color, profile) {
      const g = geometry(T),
        count = 2 * (n + 1);
      for (let j = 0; j < profile.length; j++) {
        const [h, s] = profile[j];
        for (let i = 0; i < count; i++) {
          const front = i <= n,
            { x, y, w } = section(front ? i : count - 1 - i, s);
          const k = g.add(x, y + h, front ? w : -w),
            next = i === count - 1 ? k + 1 - count : k + 1;
          if (j) g.quad(k - count, next - count, next, k);
        }
      }
      mesh(deck, g.finish(), color);
    }
    rail(ink, [
      [-0.115, 0.991],
      [-0.106, 0.998],
      [-0.086, 1],
    ]);
    if(Core.cyber(boardId)){
      const color=[0x20ffff,0xffcf13,0xff42dc][boardId-115];
      rail(color,[[-.089,1.007],[-.034,1.011],[-.026,1.003]]);
      for(const s of [-1,1])for(const b of [-1,1]){
        const g=group(deck,1.46*s,.041,.325*b);g.rotation.y=s<0?Math.PI:0;
        if(boardId===116){
          for(let j=0;j<3;j++){
            const x=j*.142-.19,y=j*.021;
            K.poly(g,0x63112a,[[x,y],[x+.19,y+.01],[x+.24,.255-j*.027],[x+.063,y+.13]],0,.094);
            K.poly(g,color,[[x+.054,y+.057],[x+.191,.182-j*.019],[x+.155,y+.064]],0,.123);
          }
        }else if(boardId===117){
          g.rotation.y+=s*b*.51;
          K.poly(g,0x470c7d,[[-.25,0],[.29,.09],[.666,.34],[.11,.25]],0,.078);
          K.poly(g,color,[[-.128,.073],[.558,.303],[.145,.161]],0,.1);
          K.poly(g,0xefbbff,[[.023,.126],[.4,.235],[.18,.183]],0,.111);
        }else{
          K.poly(g,0xc9eeff,[[-.25,0],[.14,.02],[.455,.22],[.1,.177],[-.254,.092]],0,.092);
          K.poly(g,ink,[[-.169,.068],[.32,.185],[.04,.086]],0,.12);
          K.poly(g,color,[[-.121,.064],[.245,.162],[.038,.09]],0,.14);
        }
      }
    }
    if (boardId === 71) {
      // Unroll by actual arc length to keep the stripes the same width at
      // the upturned tips. Duplicate the first pair to close the UV seam.
      const g = geometry(T),
        ring = [];
      for (let side of [1, -1])
        for (let i = 0; i <= n; i++) {
          const { x, y, w } = section(side === 1 ? i : n - i, 1);
          ring.push(new T.Vector3(x, y, side * w));
        }
      ring.push(ring[0]);
      const distance = [0];
      for (let i = 1; i < ring.length; i++)
        distance.push(distance.at(-1) + ring[i].distanceTo(ring[i - 1]));
      for (let i = 0; i < ring.length; i++) {
        const { x, y, z } = ring[i],
          u = (distance[i] / distance.at(-1)) * 27;
        const k = g.add(x, y - 0.073, z, u, 0);
        g.add(x, y - 0.026, z, u, 1);
        if (i) g.quad(k - 2, k, k + 1, k - 1);
      }
      mesh(deck, g.finish(), candySidewall(T));
      rail('#ed9426', [
        [-0.086, 1],
        [-0.073, 1],
      ]);
      rail(light, [
        [-0.026, 1],
        [-0.013, 1],
        [-0.007, 0.995],
      ]);
      rail('#062d37', [
        [-0.007, 0.995],
        [0, 0.984],
      ]);
    } else if (mini)
      rail(main, [
        [-0.086, 1],
        [-0.012, 1],
        [0, 0.984],
      ]);
    else {
      rail('#a8cbea', [
        [-0.086, 1],
        [-0.073, 1],
      ]);
      rail(shade, [
        [-0.073, 1],
        [-0.059, 1],
      ]);
      rail(main, [
        [-0.059, 1],
        [-0.026, 1],
      ]);
      rail(light, [
        [-0.026, 1],
        [-0.016, 0.999],
        [-0.008, 0.995],
      ]);
      rail(ink, [
        [-0.008, 0.995],
        [0, 0.984],
      ]);
    }
    // Both rider meshes plant the soles at y=.032 in deck space. Keep the
    // straps on the same pivot as those soles, including spins and landings.
    function binding(pad,side) {
      const rubber=mix(metallic,shade,.34), trim=mix(light,snow,.2);
      // Form a padded arch with open ends at the base, so nothing protrudes
      // through the underside of the board. The ankle strap leans forwards.
      function band(ankle) {
        const x=side*(ankle?-.012:.024), z=ankle?-.123:.17;
        const arc=group(pad,x,.063,z), w=ankle?.272:.296, h=ankle?.411:.225;
        const width=ankle?.147:.113, steps=mini?10:20;
        arc.rotation.x=ankle?.576:.145;
        function layer(color,inner,outer,depth) {
          const shape=[];
          for(const off of [outer,inner])for(let i=0;i<=steps;i++){
            const t=(i/steps-.5)*Math.PI*(off===inner?-1:1);
            shape.push([(w+off)*sin(t),(h+off)*Math.sqrt(Math.max(0,cos(t)))]);
          }
          K.poly(arc,color,shape,0,depth,0);
        }
        layer(rubber,-.031,0,width);
        layer(main,-.003,.009,width*.66);
        if(!mini)layer(trim,.006,.013,width*.14);
        for(const edge of [-1,1]){
          const mount=group(pad,x+edge*(w-.022),0,z);
          loft(mount,rubber,[[.012,.037,.088],[.08,.045,.083],[.136,.036,.055]],0,10);
          if(!mini)K.ell(mount,trim,edge*.04,.071,0,.012,.02,.02,0,9);
        }
        // The ratchet sits on the outer edge of each foot.
        const clip=group(arc,side*w*.79,h*.805,0);
        clip.rotation.z=-side*(ankle?.72:.5);
        const buckle=group(clip,0,.015,0);
        loft(buckle,ink,[[-.029,.071,width*.67],[.021,.075,width*.69],[.04,.063,width*.61]],0,8);
        loft(buckle,trim,[[.039,.054,width*.5],[.054,.05,width*.47]],0,8);
        if(!mini)loft(buckle,shade,[[.054,.017,width*.37],[.058,.013,width*.35]],0,8);
      }
      band(false);
      band(true);
      // Highback wraps the heel instead of passing through the ankle.
      const back=[[-.257,.09,-.14],[-.226,.185,-.318],[-.131,.26,-.385],[0,.286,-.4],
        [.131,.26,-.385],[.226,.185,-.318],[.257,.09,-.14]];
      tube(pad,rubber,back,.046,0,8,16);
      tube(pad,main,back.map(([x,y,z])=>[x,y+.024,z-.031]),.021,0,7,16);
      if(!mini)tube(pad,trim,back.map(([x,y,z])=>[x,y+.044,z-.024]),.008,0,6,16);
    }
    for (let side of [-1, 1]) {
      const pad = group(deck, .717 * side, 0, .085);
      pad.rotation.y = side * .14;
      binding(pad,side);
      loft(
        pad,
        ink,
        [
          [-0.003, 0.301, 0.404],
          [0.008, 0.323, 0.415],
          [0.022, 0.319, 0.413],
        ],
        0,
        34,
      );
      loft(
        pad,
        light,
        [
          [0.022, 0.318, 0.412],
          [0.028, 0.309, 0.401],
        ],
        0,
        34,
      );
      loft(
        pad,
        shade,
        [
          [0.028, 0.309, 0.401],
          [0.032, 0.302, 0.396],
        ],
        0,
        34,
      );
      if (mini) continue;
      // Six ribs drain snow off the toe box. A toothed dial under the instep
      // marks the binding angle, with four recessed mounting bolts.
      const plate = group(pad, 0, 0.033, 0);
      plate.rotation.x = -Math.PI / 2;
      const rubber = mix(shade, metallic, 0.64),
        steel = mix(light, metallic, 0.45);
      for (let s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const w = 0.185 - 0.035 * i,
            z = s * (0.145 + 0.058 * i),
            f = s * 0.035;
          K.poly(
            plate,
            rubber,
            [
              [-w, z],
              [0, z + f],
              [w, z],
              [w - 0.022, z + f],
              [0, z + 2 * f],
              [-w + 0.022, z + f],
            ],
            0,
            0.006,
            0.001,
          );
        }
      }
      loft(
        pad,
        ink,
        [
          [0.032, 0.163, 0.163],
          [0.036, 0.16, 0.16],
        ],
        0,
        40,
      );
      loft(
        pad,
        steel,
        [
          [0.036, 0.146, 0.146],
          [0.038, 0.145, 0.145],
        ],
        0,
        36,
      );
      loft(
        pad,
        rubber,
        [
          [0.038, 0.124, 0.124],
          [0.04, 0.124, 0.124],
        ],
        0,
        32,
      );
      for (let angle = 0; angle < 16; angle++) {
        const tab = group(pad, 0, 0.038, 0);
        tab.rotation.y = (tau * angle) / 16;
        const mark = group(tab, 0, 0, 0.14);
        loft(
          mark,
          angle % 4 === 0 ? light : ink,
          [
            [0, 0.011, 0.019],
            [0.002, 0.01, 0.019],
          ],
          0,
          6,
        );
      }
      for (let u of [-1, 1])
        for (let v of [-1, 1]) {
          const lug = group(pad, 0.053 * u, 0.04, 0.053 * v);
          loft(
            lug,
            steel,
            [
              [0, 0.03, 0.03],
              [0.002, 0.026, 0.026],
            ],
            0,
            8,
          );
          loft(
            lug,
            ink,
            [
              [0.002, 0.014, 0.014],
              [0.003, 0.014, 0.014],
            ],
            0,
            6,
          );
        }
      const heel = [
        [-0.255, 0.045, -0.069],
        [-0.222, 0.092, -0.221],
        [-0.111, 0.122, -0.362],
        [0, 0.126, -0.395],
        [0.111, 0.122, -0.362],
        [0.222, 0.092, -0.221],
        [0.255, 0.045, -0.069],
      ];
      tube(pad, ink, heel, [0.031, 0.035, 0.041, 0.046, 0.041, 0.035, 0.031], 0.004, 10, 23);
      tube(
        pad,
        light,
        heel.map(([x, y, z]) => [x, y + 0.028, z - 0.005]),
        0.017,
        0,
        8,
        23,
      );
      for (let j of [-1, 1]) {
        const x = j * 0.277;
        for (let k of [-1, 1]) {
          const bolt = group(pad, x * 0.964, 0.02, k * 0.074);
          loft(
            bolt,
            ink,
            [
              [0, 0.031, 0.031],
              [0.021, 0.028, 0.028],
            ],
            0,
            8,
          );
          loft(
            bolt,
            '#d7eeff',
            [
              [0.021, 0.019, 0.019],
              [0.029, 0.016, 0.016],
            ],
            0,
            6,
          );
          loft(
            bolt,
            metallic,
            [
              [0.029, 0.008, 0.008],
              [0.031, 0.008, 0.008],
            ],
            0,
            6,
          );
        }
        for (let i = 0; i < 4; i++) {
          const z = -0.037 + i * 0.022;
          tube(
            pad,
            white,
            [
              [x * 0.92, 0.033, z],
              [x, 0.028, z],
              [x * 1.048, 0.014, z],
            ],
            0.005,
            0,
            5,
            3,
          );
        }
      }
    }
    return deck;
  }
  function makeScarf(K, torso, mini, scarfId = 1, outfitId = 10) {
    const { T, group, ell, tube, mesh } = K;
    const d = design(scarfId, outfitId),
      mat = fabric(T, d);
    const knot = true;
    const short = !knot && outfitId !== 10;
    const kerchief = scarfId===119||['dust rider', 'midnight ninja', 'fireside'].includes(d.name);
    const width = short ? .138 : scarfId===119 ? .247 : scarfId===118 ? .179 : .205,
      length = short ? .776 : scarfId===119 ? 1.39 : scarfId===120 ? 1.92 : 1.686;
    const outer = Core.cyber(outfitId) || ![0,10,11,14,24].includes(Core.gear[outfitId]?.[8]??outfitId);
    const tail = group(torso, outer?-.58:-.545, -.052, outer?-.318:-.265);
    tail.name = d.name + ' · streamers';
    const links = [];
    if (knot) {
      const collar = geometry(T),
        n = mini ? 28 : 84,
        m = mini ? 10 : 28;
      // Allow for thick coat trim and the raised rim of the winter capes.
      const royal=[23,25,26].includes(Core.gear[outfitId]?.[8]??outfitId);
      // Two soft rolls follow the clavicle. The wrap crosses high at the knot
      // and drops into a point at the sternum for a bandanna.
      function fold(a, t) {
        const x = sin(a),
          z = cos(a),
          front = Math.max(0, z);
        const dip = kerchief ? Math.max(0, 1 - 1.26 * Math.abs(x)) * front : front * front;
        const low = -.148 - .014*x - (kerchief ? .31 : .178)*dip;
        const high = .084 - .022*x - .049*front;
        const y = low + (high - low) * t + 0.018 * sin(a * 3 + 0.63 * t) - 0.032 * x * sin(3.15 * t);
        const roll = Math.sin(Math.PI * t);
        const ridge = 0.018 * cos(t * 12.1 + x * 1.84) * roll;
        const puff = 0.075 * roll + ridge + 0.007 * sin(5 * a + 3 * t) + 0.005 * cos(9 * a);
        // Follow the full elliptical shoulder line, keeping the bottom seam
        // proud of the chest even between the sternum and the arm sockets.
        const gap=outer ? (royal?.15:.094) : .028;
        const rx=.715-.243*t+puff+gap*(1-.34*t);
        const rz=.457-.071*t+.61*puff+gap+front*(.056+.052*dip);
        return [x*rx,y,z*rz];
      }
      const lining = geometry(T);
      for (let j = -1; j <= m + 1; j++)
        for (let i = 0; i <= n; i++) {
          const a = tau * (i / n - 0.5),
            v = Math.max(0, Math.min(j / m, 1));
          const p = fold(a, v);
          if (j === -1 || j === m + 1) {
            p[0] *= 0.59;
            p[1] += j === -1 ? 0.035 : -0.04;
            p[2] *= 0.54;
            const k = lining.add(...p);
            if (j === m + 1 && i) lining.quad(k - n - 2, k - n - 1, k, k - 1, true);
          }
          const k = collar.add(...p, i / n, v);
          if (j !== -1 && i) collar.quad(k - n - 2, k - n - 1, k, k - 1);
        }
      mesh(torso, lining.finish(), d.shade);
      const bib = mesh(torso, collar.finish(), mat);
      bib.name = d.name + ' · collar';
      bib.castShadow = bib.receiveShadow = true;
      if (!mini) {
        const rim = (t, r, c) =>
          tube(
            torso,
            c,
            Array.from({ length: 41 }, (_, i) => fold((i / 40 - 0.5) * tau, t)),
            r,
            0,
            7,
            72,
          );
        rim(0, 0.014, d.shade);
        rim(1, 0.011, d.main);
      }
      // The scarf comes out underneath the loop, at the back of the left shoulder.
      const tie = group(tail, -0.004, 0, 0.046);
      ell(tie, d.shade, 0, -0.007, 0, 0.152, 0.113, 0.136, 0.008, 20);
      ell(tie, d.main, 0, 0.018, 0.018, 0.162, 0.106, 0.112, 0.006, 20).rotation.z = -0.41;
      if (!mini)
        tube(
          tie,
          d.light,
          [
            [-0.159, 0.032, 0.018],
            [-0.119, 0.076, 0.069],
            [-0.059, 0.112, 0.045],
            [0, 0.119, 0.021],
            [0.102, 0.081, -0.008],
          ],
          0.01,
          0,
          7,
          15,
        );
    }

    // Keep the eight independent animation channels while bending a continuous
    // piece of fabric. Every section has its own twist, camber and rolled edges.
    const cloth = geometry(T),
      si = [],
      sw = [];
    const rows = mini ? 16 : 52,
      count = mini ? 6 : 21,
      ring = count * 2;
    const step = length / 8;
    for (let i = 0; i < 8; i++) {
      const b = new T.Bone();
      b.name = 'Scarf ' + i;
      b.position.z = i ? step : 0;
      (links.at(-1) || tail).add(b);
      links.push(b);
    }
    function vertex(p, u, v) {
      const w = Math.min(7, Math.max(0, p[2] / step - 0.5));
      const a = Math.floor(w),
        b = Math.min(7, a + 1),
        f = w - a;
      si.push(a, b, 0, 0);
      sw.push(1 - f, f, 0, 0);
      return cloth.add(...p, u, v);
    }
    function clothPoint(t, x, h) {
      const w = width * (0.6 + 0.39 * Math.min(1, 3.4 * t) + 0.051 * sin(t * 11.3));
      const angle = -0.76 - 0.38 * sin(t * 4.1 + 0.1) + 0.13 * cos(12 * t);
      const s = x * w;
      const offset = h + 0.016 * sin(5 * x + t * 4) + 0.011 * cos(2.6 * x - t * 6);
      return [
        s * cos(angle) - offset * sin(angle),
        s * sin(angle) + offset * cos(angle) + 0.055 * sin(t * 7.58) - 0.072 * t,
        length*t+(scarfId===120?.32*Math.abs(x)-.21:scarfId===118?.21*x:.045*(x*.58+.4*sin(x*5)))*t**4,
      ];
    }
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      for (let i = 0; i < ring; i++) {
        const a = (i * Math.PI) / count;
        const x = -cos(a);
        const h = 0.022 * Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.53;
        const k = vertex(clothPoint(t, x, h), t, 0.5 - 0.5 * x);
        const next = i === ring - 1 ? k + 1 - ring : k + 1;
        if (j) cloth.quad(k - ring, k, next, next - ring);
      }
    }
    // Turned-under hem on each end.
    for (let j of [0, rows])
      for (let i = 0; i < count; i++) {
        const a = j * ring + i,
          b = j * ring + ((ring - i) % ring);
        cloth.quad(a, a + 1, b === j * ring ? b + ring - 1 : b - 1, b, j === rows);
      }
    // Woven tassels share the last bone. Unequal lengths give a loose finish.
    const fringe = scarfId===120||scarfId===118 ? 0 : mini ? 5 : short ? 6 : 10;
    const strands = mini ? 4 : 8,
      steps = mini ? 3 : 9;
    for (let j = 0; j < fringe; j++) {
      const x = (2 * j + 1) / fringe - 1,
        p = clothPoint(1, x, 0);
      const len = (short ? 0.072 : 0.156) * (0.76 + 0.22 * cos(5 * j) + 0.17 * sin(2 * j));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps,
          r = ((0.69 + 0.13 * cos(16 * t)) * (i === steps ? 0.075 : 1) * width) / fringe;
        const w = 0.015 * sin(j + 4 * t) * t;
        for (let m = 0; m < strands; m++) {
          const a = (m * tau) / strands;
          const k = vertex(
            [
              p[0] + r * cos(a) + w + x * 0.019 * t,
              p[1] + r * sin(a) + 0.013 * sin(8 * j + t) * t,
              p[2] - 0.009 + len * t,
            ],
            scarfId === 72 ? [0.967, 0.951, 0.941, 0.928][j % 4] : j % 3 === 0 ? 0.961 : 0.702,
            0.5 - 0.31 * cos(a),
          );
          const next = m === strands - 1 ? k + 1 - strands : k + 1;
          if (i) cloth.quad(k - strands, next - strands, next, k);
        }
      }
    }
    const g = cloth.finish();
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
    const ribbon = new T.SkinnedMesh(g, mat);
    ribbon.name = d.name + ' · scarf';
    tail.add(ribbon);
    tail.updateWorldMatrix(true, true);
    ribbon.bind(new T.Skeleton(links));
    ribbon.castShadow = ribbon.receiveShadow = true;
    ribbon.frustumCulled = false;
    return { tail, links };
  }
  return { makeBoard, makeScarf, drawScarfPattern };
})();
