import * as T from 'three';
import { Parts, seeded, canvasMap, sign, softMap } from './model.js';
import { growFoliage } from './foliage.js';
import { paintScope } from './scope.js';

const olive = '#717866',
  ivory = '#b0ae92',
  shade = '#334037',
  iron = '#57564a',
  rust = '#805940',
  black = '#2c3531';

function wear(parent, at, size, rotation, seed) {
  const rng = seeded(seed);
  const { texture } = canvasMap(192, 160, (c, w, h) => {
    for (let i = 0; i < 740; i++) {
      const x = rng() * w,
        y = rng() * h,
        edge = Math.min(x, w - x, y, h - y) / 40;
      if (rng() < Math.min(0.88, edge)) continue;
      c.fillStyle = i % 5 ? 'rgba(55,53,40,.46)' : 'rgba(209,205,172,.64)';
      c.fillRect(x, y, 0.6 + rng() * 3, 0.6 + rng() * 2);
    }
    for (let i = 0; i < 22; i++) {
      const x = rng() * w,
        y = rng() * h * 0.35,
        len = 4 + rng() * 37;
      const g = c.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, 'rgba(62,58,38,.29)');
      g.addColorStop(1, 'rgba(62,58,38,0)');
      c.fillStyle = g;
      c.fillRect(x, y, 0.7 + rng() * 2.1, len);
    }
  });
  const mesh = new T.Mesh(
    new T.PlaneGeometry(...size),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  mesh.position.fromArray(at);
  mesh.rotation.y = rotation;
  parent.add(mesh);
}

function earthAndRails(root, p) {
  const rng = seeded(8837),
    rnd = (a, b) => a + (b - a) * rng();
  p.round([0, -0.38, 0.02], [10.95, 0.78, 7.66], '#534e3e');
  p.box([0, -0.07, 0.02], [10.84, 0.15, 7.56], '#66664e');
  for (let i = 0; i < 630; i++) {
    const x = rnd(-5.38, 5.38),
      z = rnd(-3.65, 3.74),
      track = z > 2.13;
    const scale = rnd(0.027, track ? 0.118 : 0.14);
    p.rock(
      [x, 0.019, z],
      [scale * rnd(1, 2), scale * rnd(0.24, 0.7), scale],
      ['#9b9a7e', '#6b7262', '#807c65', '#4d5b4f', '#80715b'][i % 5],
      [rng(), rng() * 6, rng()]
    );
  }
  for (let i = 0; i < 68; i++) {
    const x = rnd(-5.3, 5.3),
      z = rnd(-3.5, 3.6),
      s = rnd(0.14, 0.48);
    p.rock([x, -0.017, z], [s, 0.04, s * rnd(0.5, 1.5)], i % 3 ? '#787761' : '#605f4b', [
      0,
      rng() * 6,
      0,
    ]);
  }
  for (let i = 0; i < 90; i++) {
    const x = rnd(-5.37, 5.37),
      z = 3.79 + rnd(-0.018, 0.016);
    p.rock(
      [x, rnd(-0.6, -0.12), z],
      [rnd(0.055, 0.3), rnd(0.025, 0.08), 0.03],
      i % 3 ? '#6a6553' : '#3c4136',
      [0, 0, rnd(-0.32, 0.32)]
    );
  }
  // The ballast, ties, rail feet, webs and shiny running surfaces sit at distinct heights.
  p.box([0, 0.025, 2.94], [10.82, 0.07, 1.58], '#66685b');
  for (let i = 0; i < 1090; i++) {
    const x = rnd(-5.36, 5.36),
      z = rnd(2.12, 3.75),
      r = rnd(0.018, 0.062);
    p.rock([x, 0.066, z], [r * 1.35, r * 0.68, r], ['#777a6d', '#9b9980', '#535e55', '#898571'][i % 4], [
      rng(),
      rng() * 6,
      rng(),
    ]);
  }
  const tieG = new T.BoxGeometry(0.23, 0.12, 1.61);
  const wood = canvasMap(64, 128, (c, w, h) => {
    c.fillStyle = '#b8b2a2';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
      c.fillStyle = i % 4 ? 'rgba(49,44,38,.20)' : 'rgba(222,218,196,.5)';
      c.fillRect(rng() * w, rng() * h, 1, 3 + rng() * 45);
    }
  }).texture;
  const ties = new T.InstancedMesh(tieG, new T.MeshStandardMaterial({ map: wood, roughness: 1 }), 26);
  const o = new T.Object3D(),
    col = new T.Color();
  for (let i = 0; i < 26; i++) {
    const x = -5.22 + i * 0.418;
    o.position.set(x, 0.12, 2.95);
    o.rotation.y = rnd(-0.028, 0.028);
    o.updateMatrix();
    ties.setMatrixAt(i, o.matrix);
    ties.setColorAt(i, col.set(['#715d48', '#584f3e', '#817058', '#615a47'][i % 4]));
    for (const z of [2.54, 3.36]) {
      p.box([x, 0.192, z], [0.2, 0.028, 0.23], '#5b5345');
      p.box([x - 0.052, 0.212, z + 0.08], [0.049, 0.037, 0.04], '#635d4c');
    }
  }
  ties.receiveShadow = ties.castShadow = true;
  root.add(ties);
  for (const z of [2.54, 3.36]) {
    p.box([0, 0.219, z], [10.88, 0.031, 0.143], rust);
    p.box([0, 0.275, z], [10.88, 0.109, 0.051], '#77543e');
    p.round([0, 0.341, z], [10.91, 0.045, 0.087], '#b0a68b');
  }
  for (const x of [-4.8, -1.6, 1.6, 4.8])
    for (const z of [2.54, 3.36]) {
      p.box([x, 0.281, z + 0.039], [0.25, 0.065, 0.022], '#514d41');
      for (const dx of [-0.065, 0.065])
        p.box([x + dx, 0.281, z + 0.058], [0.026, 0.028, 0.024], '#a1987e');
    }
  const shadow = new T.Mesh(
    new T.PlaneGeometry(14, 11),
    new T.MeshBasicMaterial({
      map: softMap(),
      transparent: true,
      opacity: 0.72,
      color: '#070f0d',
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.79;
  root.add(shadow);
}

function backdrop(root, p) {
  const rng = seeded(5567),
    rnd = (a, b) => a + (b - a) * rng();
  for (let i = 0; i < 8; i++) {
    const x = -4.76 + i * 1.36;
    p.round([x, 2.06, -3.77], [1.32, 4.18, 0.23], ['#62705f', '#657061', '#596b61', '#657468'][i % 4]);
    p.box([x, 1.2, -3.634], [1.28, 0.023, 0.014], '#849080');
    for (let j = 0; j < 25; j++) {
      const dx = rnd(-0.61, 0.61),
        h = rnd(0.08, 1.03),
        y = rnd(0.6, 4.04);
      p.box([x + dx, y - h / 2, -3.642], [rnd(0.007, 0.052), h, 0.022], j % 3 ? '#536454' : '#79816d');
    }
  }
  for (let i = 0; i < 4; i++) {
    const z = -3.5 + i * 1.27;
    p.box([5.39, 1.94, z], [0.18, 3.94, 1.24], i % 2 ? '#52645a' : '#5c6c62');
    for (const y of [0.31, 1.84, 3.35]) p.box([5.286, y, z], [0.042, 0.035, 1.24], '#778274');
    for (let k = 0; k < 15; k++)
      p.box(
        [5.29, rnd(0.5, 3.65), z + rnd(-0.58, 0.58)],
        [0.019, rnd(0.08, 0.85), rnd(0.01, 0.04)],
        '#4e6051'
      );
  }
  for (let i = 0; i < 21; i++) {
    const x = -3.52 + i * 0.142;
    p.box([x, 1.85, -3.34], [0.085, 3.55, 0.19], i % 3 ? '#37473e' : '#4a5647');
  }
  for (const z of [-1.43, -1.28]) {
    p.bar([5.13, 0.3, z], [5.13, 3.65, z], 0.042, '#525c50', 0.042, 10);
    p.cable(
      [
        [5.13, 3.62, z],
        [5.08, 3.82, z],
        [4.85, 3.94, z + 0.03],
      ],
      0.043,
      iron
    );
  }
  // Riveted gantry, hanging service wires and old ceramic insulators.
  for (const [x, z, h] of [
    [-4.8, -0.18, 5.12],
    [-3.92, -3.16, 5.2],
    [0.92, -2.98, 5.0],
    [3.13, -2.92, 5.19],
    [5.0, -0.92, 4.66],
  ]) {
    p.box([x, 0.1, z], [0.46, 0.18, 0.43], '#646856');
    p.box([x, h * 0.5, z], [0.12, h, 0.22], rust);
    for (const dz of [-0.105, 0.105]) p.box([x, h * 0.5, z + dz], [0.22, h, 0.032], '#775b43');
    p.box([x, h - 0.27, z + 0.12], [0.36, 0.32, 0.042], iron);
    p.bar([x, h - 0.65, z], [x + 0.42, h - 0.1, z], 0.044, iron, 0.041, 6);
    for (const y of [0.32, 0.51, 2.25, h - 0.25])
      p.box([x - 0.054, y, z + 0.14], [0.036, 0.036, 0.022], '#b29a72');
    p.box([x, h, z], [0.69, 0.11, 0.22], '#7f7257');
    for (const dx of [-0.21, 0.21]) {
      p.bar([x + dx, h, z], [x + dx, h + 0.23, z], 0.027, black, 0.023, 6);
      for (let s = 0; s < 3; s++) p.orb([x + dx, h + 0.085 + 0.045 * s, z], [0.064, 0.029, 0.062], ivory);
    }
  }
  for (const z of [-3.07, -2.83]) p.box([0.58, 4.94, z], [9.22, 0.13, 0.12], '#74674f');
  for (let k = 0; k < 3; k++) {
    const z = -3.02 + k * 0.15;
    p.cable(
      [
        [-4.75, 5.12, z],
        [-2.3, 4.65 - k * 0.08, z + 0.1],
        [0.9, 5.1, z],
        [2.05, 4.86, z],
        [3.1, 5.31, z],
        [5, 4.79, z + 0.15],
      ],
      0.014,
      black,
      5
    );
  }
  p.cable(
    [
      [-4.82, 5.2, -0.15],
      [-4.68, 4.68, -1.51],
      [-3.9, 5.27, -3.16],
    ],
    0.029,
    '#393c32',
    6
  );
  // Service fence behind the sunlit grass.
  for (const x of [2.72, 3.6, 4.48, 5.31]) p.bar([x, 0, -1.3], [x, 1.53, -1.3], 0.039, iron, 0.035, 8);
  for (const y of [0.24, 0.86, 1.4]) p.bar([2.7, y, -1.3], [5.35, y, -1.3], 0.021, iron, 0.021, 6);
  for (let i = 0; i < 30; i++) {
    const x = 2.72 + i * 0.089;
    p.bar(
      [x, 0.25, -1.3],
      [Math.min(5.34, x + 0.47), 0.25 + Math.min(0.47, 5.34 - x) * 2.4, -1.3],
      0.006,
      '#7c8170',
      0.006,
      4
    );
  }
  sign(root, [3.55, 1.04, -1.26], [0.52, 0.22], ['R-07', 'RELAY LINE'], {
    background: '#8a7955',
    ink: '#282e24',
  });
}

function machine(root, p) {
  const machine = new T.Group();
  machine.position.set(-1.58, 0, -1.52);
  machine.rotation.y = -0.12;
  root.add(machine);
  const b = new Parts();
  // A heavy armature, several generations of repair plates, two service pods.
  b.round([0, 0.23, -0.08], [1.62, 0.42, 1.12], '#4f5447');
  for (const x of [-0.57, 0.57]) {
    b.bar([x, 0.31, 0.06], [x * 0.72, 1.28, -0.08], 0.17, '#586251', 0.19, 10);
    b.bar([x, 0.37, 0.2], [x * 0.69, 1.38, 0.12], 0.071, '#9d9c80', 0.069, 10);
    b.orb([x * 0.72, 1.22, -0.04], [0.3, 0.28, 0.29], shade);
  }
  b.round([0, 1.49, -0.15], [1.28, 0.84, 1.1], '#59614f', [0.08, 0, -0.03]);
  for (let i = 0; i < 6; i++)
    b.round([0, 1.24 + i * 0.105, 0.431], [0.92 - i * 0.04, 0.041, 0.045], '#343d34', [0, 0, -0.04]);
  b.round([0, 2.1, -0.12], [1.5, 0.65, 1.1], olive, [0.16, 0, -0.09]);
  b.round([0.05, 2.07, 0.4], [0.91, 0.61, 0.19], ivory, [0.19, 0, -0.1]);
  b.round([-0.47, 2.04, 0.43], [0.19, 0.49, 0.13], '#7f8670', [0.19, 0, -0.1]);
  b.bar([0, 2.3, -0.07], [0, 2.58, 0.04], 0.25, shade, 0.3, 12);
  for (const x of [-0.37, 0.42])
    b.bar([x, 2.19, 0.08], [x * 0.63, 2.67, 0.19], 0.071, '#a9a58a', 0.067, 12);
  b.round([-0.03, 2.81, -0.015], [1.44, 0.74, 1.21], '#959b83', [0.14, -0.03, -0.12]);
  b.round([-0.04, 3.065, -0.035], [1.31, 0.27, 1.04], '#a9ab91', [0.14, -0.03, -0.11]);
  b.round([-0.12, 3.173, -0.12], [0.86, 0.09, 0.81], '#9aa48e', [0.125, -0.035, -0.12]);
  b.round([0.37, 3.096, 0.103], [0.31, 0.115, 0.58], '#677664', [0.17, -0.02, -0.28]);
  b.round([-0.47, 3.104, 0.05], [0.27, 0.12, 0.7], '#808f77', [0.15, -0.02, 0.21]);
  for (let i = 0; i < 6; i++)
    b.box([-0.28 + i * 0.09, 3.247, -0.26], [0.048, 0.023, 0.24], '#535f50', [0.13, -0.03, -0.11]);
  for (const s of [-1, 1]) {
    b.round([s * 0.523, 2.66, 0.44], [0.225, 0.24, 0.29], '#73816e', [0.22, s * 0.23, -0.13 + s * 0.21]);
    b.cable(
      [
        [s * 0.53, 2.99, 0.32],
        [s * 0.63, 2.83, 0.43],
        [s * 0.57, 2.62, 0.46],
        [s * 0.4, 2.54, 0.34],
      ],
      0.026,
      '#505c4e'
    );
    b.box([s * 0.45, 2.61, 0.52], [0.061, 0.075, 0.045], '#989579', [0.12, 0, -0.12]);
  }
  b.round([-0.11, 2.79, 0.568], [1.1, 0.315, 0.14], '#3a443c', [0.1, -0.03, -0.1]);
  b.round([-0.1, 2.8, 0.647], [0.9, 0.17, 0.05], '#202d28', [0.1, 0, -0.1]);
  for (const x of [-0.67, 0.64]) {
    b.orb([x, 2.81, -0.03], [0.18, 0.26, 0.3], olive);
    b.bar([x, 2.81, 0.02], [x * 1.16, 2.81, 0.02], 0.16, iron, 0.155, 12);
  }
  for (let j = 0; j < 9; j++)
    b.box([0.55, 2.86 - 0.036 * j, 0.46], [0.115, 0.016, 0.08], '#4b5649', [0.17, 0, -0.12]);
  for (const [x, y, z] of [
    [-0.54, 3.16, 0.18],
    [0.37, 3.13, 0.22],
    [0.29, 2.29, 0.52],
    [-0.39, 2.23, 0.48],
  ])
    b.orb([x, y, z], [0.04, 0.03, 0.028], '#6b6752');
  // The articulated left pod has a light, concentric rings and a ribbed coupling.
  for (const [side, height] of [
    [-1, 1.49],
    [1, 1.88],
  ]) {
    const x = side * 1.0;
    b.bar([side * 0.56, 2.1, -0.16], [x, height + 0.1, 0], 0.23, shade, 0.2, 12);
    b.orb([x, height + 0.12, -0.04], [0.37, 0.33, 0.39], iron);
    b.round([x * 1.14, height + 0.07, 0.09], [0.71, 0.48, 0.93], '#828978', [0.14, 0, side * 0.16]);
    b.bar([x * 1.14, height + 0.02, 0.38], [x * 1.15, height - 0.02, 0.65], 0.218, '#505b50', 0.197, 14);
    b.bar([x * 1.15, height - 0.02, 0.62], [x * 1.15, height - 0.026, 0.69], 0.145, '#292f28', 0.14, 12);
    b.cable(
      [
        [side * 0.68, 2.03, 0.13],
        [side * 0.9, 1.64, 0.38],
        [x * 1.1, height - 0.08, 0.55],
      ],
      0.052,
      black
    );
  }
  machine.add(b.finish(p));
  const eyeMat = new T.MeshBasicMaterial({ color: '#ff9451' }),
    eyeGroup = new T.Group();
  eyeGroup.rotation.z = -0.1;
  eyeGroup.position.set(-0.1, 2.806, 0.681);
  for (let i = 0; i < 6; i++) {
    const slit = new T.Mesh(new T.BoxGeometry(0.085, 0.055 + (i % 3) * 0.021, 0.026), eyeMat);
    slit.position.x = -0.32 + i * 0.134;
    eyeGroup.add(slit);
  }
  machine.add(eyeGroup);
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: softMap(),
      color: '#70f897',
      transparent: true,
      opacity: 0.38,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.position.set(-0.11, 2.81, 0.72);
  glow.scale.set(1.08, 0.38, 1);
  machine.add(glow);
  const pods = [];
  for (const [x, y] of [
    [-1.15, 1.467],
    [1.15, 1.855],
  ]) {
    const lens = new T.Mesh(
      new T.SphereGeometry(0.08, 12, 8),
      new T.MeshBasicMaterial({ color: '#e38d55' })
    );
    lens.scale.set(1, 0.73, 0.42);
    lens.position.set(x, y, 0.708);
    machine.add(lens);
    pods.push(lens);
  }
  sign(machine, [0.02, 2.15, 0.517], [0.38, 0.15], ['07', 'SERVICE'], {
    background: '#b5b39a',
    ink: '#484b3d',
  });
  return { eyeMat, pods, glow, vent: new T.Vector3(-0.54, 2.75, -0.93) };
}

function terminals(root, p) {
  const x = 0.02,
    z = 0.54;
  // A service desk stands on four legs; side vents and the tube's deep bezel remain visible in profile.
  for (const dx of [-0.46, 0.45])
    for (const dz of [-0.26, 0.27]) {
      p.box([x + dx, 0.55, z + dz], [0.065, 1.07, 0.073], '#585d50');
      p.box([x + dx, 0.065, z + dz], [0.12, 0.085, 0.13], iron);
    }
  p.round([x, 1.08, z + 0.09], [1.13, 0.13, 0.87], olive);
  p.round([x, 1.61, z], [1.17, 0.91, 0.86], '#a9ad97');
  p.round([x, 1.64, z - 0.37], [0.92, 0.72, 0.47], '#899581', [-0.09, 0, 0]);
  p.round([x, 1.65, z + 0.411], [1.09, 0.79, 0.073], '#b9bca4');
  p.round([x - 0.026, 1.66, z + 0.454], [0.891, 0.61, 0.058], '#4b584b');
  p.round([x - 0.026, 1.66, z + 0.477], [0.829, 0.554, 0.042], '#25392e');
  p.box([x, 1.23, z + 0.453], [0.93, 0.026, 0.014], '#777f6f');
  for (let i = 0; i < 9; i++)
    p.box([x - 0.587, 1.68, z - 0.29 + i * 0.062], [0.011, 0.32, 0.025], '#47584c');
  for (let i = 0; i < 5; i++)
    p.box([x + 0.49, 1.42 + i * 0.061, z + 0.46], [0.06, 0.023, 0.023], '#606954');
  wear(root, [x - 0.587, 1.615, z + 0.015], [0.59, 0.65], -Math.PI / 2, 913);
  for (const dx of [-0.45, 0.43]) p.box([x + dx, 1.294, z + 0.454], [0.036, 0.033, 0.018], '#655f50');
  sign(root, [x + 0.21, 1.317, z + 0.466], [0.22, 0.066], ['R/07', 'FIELD CRT'], {
    background: '#8e957f',
    ink: '#475146',
  });
  p.round([x, 1.075, z + 0.59], [1.07, 0.092, 0.48], ivory, [0.09, 0, 0]);
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 12; col++)
      p.round(
        [x - 0.423 + col * 0.075, 1.132 - row * 0.007, z + 0.421 + row * 0.072],
        [0.065, 0.033, 0.054],
        row === 3 && col > 2 && col < 9 ? '#9b9e87' : '#657060',
        [0.1, 0, 0]
      );
  const screenMap = canvasMap(192, 128);
  screenMap.texture.minFilter = T.LinearMipmapLinearFilter;
  screenMap.texture.generateMipmaps = true;
  const screen = new T.Mesh(
    new T.PlaneGeometry(0.785, 0.515),
    new T.MeshBasicMaterial({ map: screenMap.texture, toneMapped: false })
  );
  screen.position.set(x - 0.026, 1.664, z + 0.501);
  root.add(screen);
  const area = new T.Mesh(
    new T.BoxGeometry(1.16, 1.08, 1.05),
    new T.MeshBasicMaterial({ visible: false })
  );
  area.position.set(x, 1.55, z + 0.12);
  root.add(area);
  const cx = 1.62,
    cz = -0.25;
  p.round([cx, 1.01, cz], [0.95, 1.98, 0.8], '#aaab8f');
  p.round([cx, 1.05, cz + 0.408], [0.86, 1.68, 0.045], '#b7b49a');
  p.round([cx, 2.29, cz - 0.09], [0.84, 0.66, 0.68], ivory);
  p.round([cx + 0.024, 2.34, cz + 0.257], [0.55, 0.37, 0.05], '#545d4e');
  p.box([cx, 2.72, cz - 0.04], [0.98, 0.066, 0.82], '#c3bda1');
  wear(root, [cx, 1.05, cz + 0.439], [0.78, 1.57], 0, 9284);
  wear(root, [cx - 0.479, 1.02, cz], [0.68, 1.74], -Math.PI / 2, 1644);
  for (let j = 0; j < 3; j++) {
    p.bar(
      [cx - 0.17 + j * 0.17, 2.32, cz + 0.284],
      [cx - 0.17 + j * 0.17, 2.32, cz + 0.317],
      0.049,
      '#879480',
      0.05,
      12
    );
    p.box([cx - 0.17 + j * 0.17, 2.24, cz + 0.29], [0.05, 0.017, 0.03], '#8b907d');
  }
  for (let i = 0; i < 11; i++) p.box([cx, 0.75 + i * 0.062, cz + 0.443], [0.67, 0.026, 0.034], '#6e7360');
  p.round([cx + 0.26, 1.47, cz + 0.45], [0.06, 0.21, 0.043], iron);
  sign(root, [cx, 1.75, cz + 0.44], [0.56, 0.19], ['R / 07', 'EASTERN RAIL'], {
    background: '#a69d79',
    ink: '#424a3c',
  });
  for (let i = 0; i < 5; i++) {
    const a = -1.61 + (i - 2) * 0.19;
    p.cable(
      [
        [a, 1.57 + i * 0.16, -0.98],
        [a + 0.09, 1.22, -0.64],
        [a + 0.26, 0.45, -0.19],
        [a + 0.61, 0.15, 0.2],
        [-0.48 + i * 0.105, 0.28, 0.36],
        [-0.4 + i * 0.14, 1.15, 0.41],
      ],
      i < 2 ? 0.041 : 0.025,
      i % 2 ? '#43483b' : '#373f35'
    );
  }
  for (let k = 0; k < 2; k++)
    p.cable(
      [
        [-2.7, 1.44, -0.82],
        [-2.72, 0.95, -0.48],
        [-2.48, 0.32, 0.13],
        [-1.9, 0.13, 0.64],
        [-1.16, 0.16, 0.79],
        [-0.41, 0.9, 0.84],
      ],
      0.035 + k * 0.009,
      k ? '#635e48' : '#43483c'
    );
  p.cable(
    [
      [-1.25, 2.49, -1.19],
      [-0.78, 1.91, -0.81],
      [-0.48, 0.78, -0.3],
      [0.34, 0.32, -0.22],
      [1.47, 1.02, -0.54],
    ],
    0.044,
    '#4c5043'
  );
  p.round([-3.61, 0.52, 1.02], [0.68, 0.98, 0.58], '#858e78');
  p.box([-3.61, 0.64, 1.327], [0.49, 0.52, 0.023], '#5c685a');
  for (let k = 0; k < 5; k++) p.box([-3.61, 0.47 + k * 0.069, 1.343], [0.37, 0.025, 0.014], shade);
  return { screenMap, pick: area };
}

export function buildEnvironment(root, material, clock) {
  const p = new Parts();
  earthAndRails(root, p);
  backdrop(root, p);
  const device = machine(root, material),
    term = terminals(root, p);
  growFoliage(root, p, clock);
  root.add(p.finish(material));
  const contactMaterial = new T.MeshBasicMaterial({
    map: softMap(),
    color: '#151d13',
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
  });
  for (const [x, z, w, d] of [
    [0, 0.52, 2, 1.65],
    [1.6, -0.22, 1.48, 1.32],
    [-1.63, -1.38, 2.4, 1.72],
    [0.6, 1.6, 0.95, 0.59],
  ]) {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), contactMaterial);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.078, z);
    root.add(m);
  }
  function update(state) {
    const { ctx, texture } = term.screenMap;
    if (state.phase === 'tuning') {
      paintScope(ctx, 192, 128, state, true);
      if (state.report === 'mismatch') {
        ctx.fillStyle = '#ffe8b8';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('RECHECK', 5, 16);
      }
    } else {
      const linked = state.phase === 'linked';
      ctx.fillStyle = linked ? '#214e39' : '#0d2e25';
      ctx.fillRect(0, 0, 192, 128);
      ctx.fillStyle = '#b4f3bc';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(linked ? 'RX / ACK' : 'RELAY / 07', 9, 25);
      ctx.fillRect(9, 33, 165, 2);
      ctx.font = '13px monospace';
      ctx.fillText(linked ? 'LINK ESTABLISHED' : 'CARRIER SEARCH', 9, 55);
      ctx.fillText(linked ? 'MESSAGE RECEIVED' : '> STAND BY _', 9, 79);
      for (let j = 0; j < 11; j++) ctx.fillRect(10 + j * 13, 113 - ((j * 7) % 16), 7, 4 + ((j * 7) % 16));
    }
    ctx.fillStyle = 'rgba(5,18,25,.18)';
    for (let y = 1; y < 128; y += 3) ctx.fillRect(0, y, 192, 1);
    texture.needsUpdate = true;
    device.eyeMat.color.set(
      state.phase === 'linked' ? '#a3ff96' : state.report === 'mismatch' ? '#ff9a5b' : '#6fe596'
    );
    device.glow.material.color.copy(device.eyeMat.color);
    device.glow.material.opacity = state.phase === 'linked' ? 0.64 : 0.37;
    device.pods.forEach((m, i) =>
      m.material.color.set(
        state.phase === 'linked' || (state.phase === 'tuning' && state.dials[i] === state.target[i])
          ? '#93ff9c'
          : '#e98048'
      )
    );
  }
  return { update, pick: term.pick, vent: device.vent };
}
