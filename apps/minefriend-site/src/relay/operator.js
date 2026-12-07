import * as T from 'three';
import { Parts } from './model.js';

function tailored(rings, pleats = 0) {
  const n = 32,
    pos = [],
    col = [];
  const vertex = (r, i) => {
    const a = (i * 2 * Math.PI) / n,
      f = 1 + pleats * (i % 2 ? 0.78 : -0.78);
    return [Math.sin(a) * r[1] * f, r[0], Math.cos(a) * r[2] * f + (r[3] || 0)];
  };
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < n; i++) {
      const a = vertex(rings[j - 1], i),
        b = vertex(rings[j - 1], i + 1),
        c = vertex(rings[j], i),
        d = vertex(rings[j], i + 1);
      pos.push(...a, ...b, ...c, ...b, ...d, ...c);
      for (const k of [i, i + 1, i, i + 1, i + 1, i]) {
        const v = pleats ? (k % 2 ? 0.73 : 1.025) : 1;
        col.push(v, v, v);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function buildOperator(root, material) {
  const person = new T.Group();
  person.position.set(0.46, 0.047, 1.64);
  person.rotation.y = 0.43;
  root.add(person);
  const skin = '#ccb193',
    brightSkin = '#e1c5a4',
    hair = '#252f2b',
    blue = '#506e82',
    shirt = '#e9ece1',
    shoe = '#524d40';
  const legs = new Parts();
  for (const s of [-1, 1]) {
    const x = s * 0.104,
      z = s * 0.07;
    legs.bar([x, 0.91, z], [x * 1.12, 0.49, z - 0.015], 0.081, brightSkin, 0.062, 12);
    legs.orb([x * 1.12, 0.48, z - 0.012], [0.064, 0.07, 0.068], brightSkin);
    legs.bar([x * 1.12, 0.49, z], [x * 1.32, 0.16, z + 0.025], 0.064, skin, 0.043, 12);
    legs.bar([x * 1.32, 0.21, z + 0.025], [x * 1.32, 0.122, z + 0.025], 0.049, '#bab7a1', 0.052, 12);
    legs.round([x * 1.32, 0.102, z - 0.033], [0.128, 0.135, 0.255], shoe, [-0.06, 0, 0]);
    legs.round([x * 1.32, 0.052, z - 0.039], [0.14, 0.048, 0.271], '#363a32');
  }
  const skirt = tailored(
    [
      [0.7, 0.295, 0.219],
      [0.73, 0.292, 0.215],
      [0.87, 0.238, 0.178],
      [1.09, 0.173, 0.135],
    ],
    0.093
  );
  legs.put(skirt, [0, 0, 0], [1, 1, 1], blue);
  skirt.dispose();
  person.add(legs.finish(material));
  const upper = new T.Group();
  person.add(upper);
  const b = new Parts();
  const bodice = tailored([
    [1.05, 0.171, 0.134],
    [1.12, 0.153, 0.132],
    [1.28, 0.18, 0.144, -0.012],
    [1.4, 0.219, 0.14, -0.025],
    [1.46, 0.171, 0.113, -0.029],
    [1.48, 0.085, 0.082, -0.019],
  ]);
  b.put(bodice, [0, 0, 0], [1, 1, 1], shirt);
  bodice.dispose();
  const belt = tailored([
    [1.05, 0.177, 0.139],
    [1.105, 0.168, 0.141],
  ]);
  b.put(belt, [0, 0, 0], [1, 1, 1], '#384b52');
  belt.dispose();
  b.bar([0, 1.42, -0.03], [0, 1.56, -0.038], 0.078, skin, 0.066, 12);
  for (const s of [-1, 1]) {
    b.orb([s * 0.19, 1.375, -0.028], [0.104, 0.103, 0.106], shirt, [0, 0, -s * 0.17]);
    b.bar([s * 0.195, 1.37, -0.025], [s * 0.225, 1.25, -0.075], 0.089, shirt, 0.072, 12);
    b.bar([s * 0.225, 1.25, -0.075], [s * 0.23, 1.14, -0.15], 0.063, brightSkin, 0.049, 12);
    b.cable(
      [
        [s * 0.139, 1.11, 0.101],
        [s * 0.1, 1.34, 0.123],
        [s * 0.151, 1.456, 0.028],
        [s * 0.15, 1.431, -0.103],
        [s * 0.108, 1.27, -0.153],
      ],
      0.021,
      '#444a40'
    );
  }
  // Canvas tool pack: leather flap, brass buckles, rolled fabric and a probe.
  b.round([0, 1.24, 0.164], [0.309, 0.325, 0.172], '#635747', [0.09, 0, 0]);
  b.round([0, 1.348, 0.207], [0.315, 0.132, 0.113], '#806a4c', [0.18, 0, 0]);
  b.round([-0.043, 1.183, 0.257], [0.167, 0.121, 0.055], '#746047');
  for (const x of [-0.101, 0.095]) {
    b.box([x, 1.267, 0.257], [0.027, 0.129, 0.021], '#4d4c40');
    b.box([x, 1.254, 0.268], [0.046, 0.034, 0.013], '#b49a67');
  }
  b.bar([0.145, 1.19, 0.196], [0.26, 1.63, 0.169], 0.018, '#746650', 0.014, 8);
  b.bar([0.24, 1.56, 0.175], [0.28, 1.72, 0.164], 0.026, '#9d8a68', 0.012, 8);
  upper.add(b.finish(material));
  const head = new T.Group();
  head.position.set(0, 1.49, -0.028);
  upper.add(head);
  const h = new Parts();
  h.orb([0, 0.118, -0.034], [0.131, 0.159, 0.12], brightSkin);
  h.orb([0, 0.147, 0.006], [0.151, 0.166, 0.137], hair, [0.04, 0, 0]);
  h.orb([-0.014, 0.164, -0.052], [0.148, 0.119, 0.107], hair, [-0.2, 0.11, 0.12]);
  for (const s of [-1, 1]) {
    h.orb([s * 0.114, 0.104, -0.03], [0.049, 0.124, 0.091], '#30352f', [0.03, 0, s * 0.13]);
    h.orb([s * 0.086, 0.083, 0.056], [0.064, 0.119, 0.064], hair, [0.12, 0, -s * 0.08]);
    h.orb([s * 0.07, 0.117, -0.133], [0.021, 0.01, 0.008], '#3b3a31');
  }
  for (let i = 0; i < 8; i++) {
    const a = (i - 3.5) * 0.29,
      x = Math.sin(a) * 0.125,
      z = 0.021 + Math.cos(a) * 0.093;
    h.cable(
      [
        [x * 0.43, 0.286, z * 0.42],
        [x * 0.85, 0.218, z],
        [x, 0.101, z + 0.007],
        [x * 0.94, 0.043, z - 0.009],
      ],
      0.006,
      i % 2 ? '#3f4438' : '#45493d',
      4
    );
  }
  h.orb([0, 0.091, -0.144], [0.023, 0.03, 0.021], skin);
  head.add(h.finish(material));
  const arms = [];
  for (const sign of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(sign * 0.23, 1.15, -0.145);
    const fore = new Parts();
    fore.bar([0, 0, 0], [-sign * 0.032, -0.057, -0.193], 0.05, brightSkin, 0.035, 12);
    fore.orb([-sign * 0.035, -0.055, -0.221], [0.05, 0.031, 0.072], brightSkin, [0.15, 0, 0]);
    for (let j = 0; j < 4; j++)
      fore.bar(
        [-sign * 0.04 + (j - 1.5) * 0.017, -0.053, -0.244],
        [-sign * 0.04 + (j - 1.5) * 0.017, -0.071, -0.291 + 0.006 * Math.abs(j - 1)],
        0.009,
        brightSkin,
        0.007,
        6
      );
    arm.add(fore.finish(material));
    upper.add(arm);
    arms.push(arm);
  }
  let faceLift = 0;
  return (time, dt, state) => {
    const linked = state.phase === 'linked';
    faceLift = T.MathUtils.damp(faceLift, linked ? 1 : 0, 4, dt);
    head.rotation.x = -0.12 + faceLift * 0.31 + 0.016 * Math.sin(time * 1.18);
    head.rotation.y = 0.11 + faceLift * 0.54 + 0.024 * Math.sin(time * 0.81);
    upper.position.y = Math.sin(time * 1.75) * 0.007;
    upper.rotation.x = -0.028 + 0.008 * Math.sin(time * 1.21);
    arms.forEach((arm, i) => {
      arm.rotation.x =
        (1 - faceLift) * (0.061 * Math.sin(time * (state.phase === 'tuning' ? 6.3 : 3.9) + i * 2.4)) -
        0.12 * faceLift;
    });
  };
}
