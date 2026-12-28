// Centimetre-scale design coordinates. All dimensions below are in reference units.
const IceKit = (() => {
  const T = THREE,
    pi = Math.PI,
    ink = 0x08152b,
    white = 0xf9fcff,
    blue = 0x6da3db;
  const solids = new Map(),
    ballGeo = new Map();
  const heroMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.79,
    metalness: 0.012,
  });
  const smallMaterial = new T.MeshLambertMaterial({ vertexColors: true });
  const lineMaterial = new T.MeshBasicMaterial({ color: ink, side: T.BackSide });
  function solid(c) {
    if (c && c.isMaterial) return c;
    if (!solids.has(c)) {
      let mat = new T.MeshLambertMaterial({ color: c });
      mat.userData.solid = true;
      solids.set(c, mat);
    }
    return solids.get(c);
  }
  function group(parent, x = 0, y = 0, z = 0) {
    let g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function mesh(parent, geometry, color, outline = 0) {
    const o = new T.Mesh(geometry, solid(color));
    o.userData.inkWidth = outline;
    parent.add(o);
    return o;
  }
  function rings(rows, n, cap = true, loop = false) {
    let pos = [],
      ix = [],
      g = new T.BufferGeometry();
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j],
        p = j * n;
      for (let i = 0; i < n; i++) {
        pos.push(...row[i]);
        if (j === 0 && !loop) continue;
        let last = j === 0 ? (rows.length - 1) * n : p - n,
          b = (i + 1) % n;
        ix.push(last + i, last + b, p + i, p + i, last + b, p + b);
      }
    }
    if (cap && !loop) {
      for (let j of [0, rows.length - 1]) {
        let p = j * n,
          mid = pos.length / 3,
          c = [0, 0, 0];
        for (let v of rows[j]) for (let k = 0; k < 3; k++) c[k] += v[k] / n;
        let start = mid + 1;
        pos.push(...c);
        for (let i = 0; i < n; i++) {
          pos.push(...rows[j][i]);
          let next = (i + 1) % n;
          ix.push(mid, start + (j ? i : next), start + (j ? next : i));
        }
      }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }
  function create(mini = false) {
    function ell(parent, c, x, y, z, rx, ry, rz, outline = 0, segments = 24) {
      const n = Math.max(7, Math.round(segments * (mini ? 0.4 : 1))),
        h = Math.max(5, Math.floor(n * 0.62));
      if (!ballGeo.has(n)) ballGeo.set(n, new T.SphereGeometry(1, n, h));
      let m = mesh(parent, ballGeo.get(n), c, outline);
      m.position.set(x, y, z);
      m.scale.set(rx, ry, rz);
      return m;
    }
    function loft(parent, c, rows, outline = 0, segments = 32) {
      const n = Math.max(8, Math.round(segments * (mini ? 0.43 : 1)));
      let points = rows.map(([y, rx, rz, x = 0, z = 0]) =>
        Array.from({ length: n }, (_, i) => {
          let a = (i * 2 * pi) / n;
          return [x + Math.sin(a) * Math.max(rx, 0.0001), y, z + Math.cos(a) * Math.max(rz, 0.0001)];
        }),
      );
      return mesh(parent, rings(points, n), c, outline);
    }
    function tube(parent, c, points, radius, outline = 0, segments = 10, steps = 0) {
      let v = points.map((a) => (a.isVector3 ? a.clone() : new T.Vector3(...a)));
      let closed = v.length > 3 && v[0].distanceToSquared(v.at(-1)) < 1e-10;
      if (closed) v.pop();
      let path = new T.CatmullRomCurve3(v, closed, 'centripetal');
      let n = Math.max(4, Math.round(segments * (mini ? 0.51 : 1)));
      let m = Math.max(
        v.length - 1,
        Math.round((steps || Math.max(5, v.length * 2.75)) * (mini ? 0.5 : 1)),
      );
      let normal,
        rows = [],
        P = new T.Vector3(),
        B = new T.Vector3();
      for (let k = 0; k <= (closed ? m - 1 : m); k++) {
        let t = k / m,
          p = path.getPoint(t, P),
          tangent = path.getTangent(t);
        if (!normal)
          normal = new T.Vector3(
            0,
            Math.abs(tangent.y) < 0.84 ? 1 : 0,
            Math.abs(tangent.y) < 0.84 ? 0 : 1,
          );
        normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
        B.crossVectors(tangent, normal).normalize();
        let r = radius;
        if (typeof r === 'function') r = r(t);
        if (Array.isArray(radius)) {
          let f = t * (radius.length - 1),
            j = Math.floor(f);
          r = radius[j] + ((radius[j + 1] ?? radius[j]) - radius[j]) * (f - j);
        }
        r = Math.max(0.0001, r);
        let ring = [];
        for (let i = 0; i < n; i++) {
          let a = (i * 2 * pi) / n,
            u = Math.cos(a) * r,
            v = Math.sin(a) * r;
          ring.push([
            p.x + normal.x * u + B.x * v,
            p.y + normal.y * u + B.y * v,
            p.z + normal.z * u + B.z * v,
          ]);
        }
        rows.push(ring);
      }
      return mesh(parent, rings(rows, n, !closed, closed), c, outline);
    }
    function poly(parent, color, xy, z, depth = 0.012, bevel = 0.004, outline = 0) {
      let shape = new T.Shape(xy.map((p) => new T.Vector2(...p)));
      let g = new T.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: bevel > 0 && !mini,
        bevelSegments: 2,
        bevelSize: bevel,
        bevelThickness: bevel,
        steps: 1,
      });
      g.translate(0, 0, -depth * 0.5);
      let o = mesh(parent, g, color, outline);
      o.position.z = z;
      return o;
    }
    return { T, group, ell, loft, tube, poly, mesh, ink, white, blue, mini };
  }
  // Combine each animated section into a colored surface and its reverse-facing ink silhouette.
  function pack(root, pivots, mini, bindCloth) {
    root.updateMatrixWorld(true);
    let parts = new Set([root, ...pivots]),
      batches = new Map();
    const v = new T.Vector3(),
      n = new T.Vector3(),
      mx = new T.Matrix4(),
      norm = new T.Matrix3();
    root.traverse((o) => {
      if (!o.isMesh || !o.material?.userData?.solid) return;
      let p = o.parent;
      while (!parts.has(p)) p = p.parent;
      if (!batches.has(p)) batches.set(p, []);
      batches.get(p).push(o);
    });
    for (let [pivot, nodes] of batches) {
      let inv = new T.Matrix4().copy(pivot.matrixWorld).invert();
      for (let outline of [false, true]) {
        let count = 0,
          idxCount = 0;
        for (let o of nodes) {
          if (outline && (!o.userData.inkWidth || (mini && o.userData.inkWidth < 0.01))) continue;
          let g = o.geometry;
          count += g.attributes.position.count;
          idxCount += g.index?.count ?? g.attributes.position.count;
        }
        if (!count) continue;
        let xyz = new Float32Array(count * 3),
          ns = outline ? null : new Float32Array(count * 3),
          cs = outline ? null : new Float32Array(count * 3);
        let index = count >= 65536 ? new Uint32Array(idxCount) : new Uint16Array(idxCount);
        let offset = 0,
          cursor = 0;
        for (let o of nodes) {
          if (outline && (!o.userData.inkWidth || (mini && o.userData.inkWidth < 0.01))) continue;
          let g = o.geometry,
            c = o.material.color;
          if (!g.attributes.normal) g.computeVertexNormals();
          let points = g.attributes.position,
            normal = g.attributes.normal;
          mx.multiplyMatrices(inv, o.matrixWorld);
          norm.getNormalMatrix(mx);
          for (let j = 0; j < points.count; j++) {
            v.fromBufferAttribute(points, j).applyMatrix4(mx);
            n.fromBufferAttribute(normal, j).applyNormalMatrix(norm);
            let b = (j + offset) * 3;
            if (outline) v.addScaledVector(n, o.userData.inkWidth);
            else {
              n.toArray(ns, b);
              let ao = 0.93 + 0.07 * n.y;
              cs[b] = c.r * ao;
              cs[b + 1] = c.g * ao;
              cs[b + 2] = c.b * ao;
            }
            v.toArray(xyz, b);
          }
          let ids = g.index?.array,
            len = ids ? ids.length : points.count,
            flip = mx.determinant() < 0;
          for (let j = 0; j < len; j += 3) {
            for (let k = 0; k < 3; k++) {
              let q = j + (flip ? 2 - k : k);
              index[cursor++] = offset + (ids ? ids[q] : q);
            }
          }
          offset += points.count;
        }
        let g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(xyz, 3));
        g.setIndex(new T.BufferAttribute(index, 1));
        if (!outline) {
          g.setAttribute('normal', new T.BufferAttribute(ns, 3));
          g.setAttribute('color', new T.BufferAttribute(cs, 3));
        }
        const material=outline ? lineMaterial : mini ? smallMaterial : heroMaterial;
        const m=bindCloth?.(pivot,g,material) || new T.Mesh(g,material);
        m.name = outline ? 'Contour' : 'Sculpt';
        m.castShadow = !outline;
        m.receiveShadow = !outline;
        pivot.add(m);
      }
      for (let o of nodes) o.removeFromParent();
    }
  }
  return { create, pack };
})();
