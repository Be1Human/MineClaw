import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function paintedSurface() {
  const n = 128,
    rng = seeded(42509),
    bytes = new Uint8Array(n * n * 4);
  const grids = [4, 8, 16, 32].map((k) => ({ k, values: Float32Array.from({ length: k * k }, rng) }));
  function layer(x, y, grid) {
    const { k, values } = grid;
    const sx = (x * k) / n,
      sy = (y * k) / n,
      ix = Math.floor(sx),
      iy = Math.floor(sy);
    const fx = sx - ix,
      fy = sy - iy;
    const a = values[iy * k + ix],
      b = values[iy * k + ((ix + 1) % k)];
    const c = values[((iy + 1) % k) * k + ix],
      d = values[((iy + 1) % k) * k + ((ix + 1) % k)];
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const off = 4 * (y * n + x);
      bytes[off] =
        255 *
        (0.4 * layer(x, y, grids[0]) +
          0.28 * layer(x, y, grids[1]) +
          0.2 * layer(x, y, grids[2]) +
          0.12 * rng());
      bytes[off + 1] = 255 * rng();
      bytes[off + 2] = 255 * layer(x, y, grids[3]);
      bytes[off + 3] = 255;
    }
  const grain = new T.DataTexture(bytes, n, n);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.13,
    side: T.DoubleSide,
  });
  material.userData.grain = grain;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPatina = { value: grain };
    shader.vertexShader =
      'varying vec3 vPaint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vPaint=position;'
      );
    shader.fragmentShader =
      'uniform sampler2D uPatina; varying vec3 vPaint;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        [
          '#include <color_fragment>',
          'vec2 uvPaint = vec2(vPaint.x + .41*vPaint.z, vPaint.y + .69*vPaint.z);',
          'vec3 oxid = texture2D(uPatina,uvPaint*.57).rgb;',
          'vec3 speck = texture2D(uPatina,uvPaint*1.83).rgb;',
          'float mottling = .59 + oxid.r*.82 + (speck.g-.5)*.25;',
          'diffuseColor.rgb *= mottling;',
          'float chip = smoothstep(.56,.68,oxid.r) * smoothstep(.52,.74,speck.b);',
          'float streak = texture2D(uPatina,uvPaint*vec2(2.4,.14)).r;',
          'diffuseColor.rgb *= 1.0-.24*smoothstep(.54,.68,streak)*oxid.b;',
          'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.054,.052,.036),chip*.78);',
        ].join('\n')
      );
  };
  return material;
}

const vec = (a) => new T.Vector3(...a);
export class Parts {
  constructor() {
    this.primitives = {
      box: new T.BoxGeometry(1, 1, 1),
      round: new RoundedBoxGeometry(1, 1, 1, 1, 0.11),
      orb: new T.SphereGeometry(1, 16, 10),
      pipe: new T.CylinderGeometry(1, 1, 1, 12),
      hex: new T.CylinderGeometry(1, 1, 1, 6),
      rock: new T.IcosahedronGeometry(1, 0),
    };
    this.positions = [];
    this.normals = [];
    this.colors = [];
    this.transform = new T.Object3D();
    this.normalMatrix = new T.Matrix3();
    this.point = new T.Vector3();
    this.tint = new T.Color();
  }
  put(geometry, at, size, color, rotation = [0, 0, 0]) {
    const o = this.transform;
    o.position.fromArray(at);
    o.scale.fromArray(size);
    if (rotation.isQuaternion) o.quaternion.copy(rotation);
    else o.rotation.set(...rotation);
    o.updateMatrix();
    const m = o.matrix,
      nm = this.normalMatrix.getNormalMatrix(m);
    const { position, normal, color: vertexTint } = geometry.attributes,
      index = geometry.index;
    const count = index ? index.count : position.count;
    const tint = this.tint.set(color),
      v = this.point;
    for (let j = 0; j < count; j++) {
      const i = index ? index.getX(j) : j;
      v.fromBufferAttribute(position, i).applyMatrix4(m);
      this.positions.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize();
      this.normals.push(v.x, v.y, v.z);
      if (vertexTint)
        this.colors.push(
          tint.r * vertexTint.getX(i),
          tint.g * vertexTint.getY(i),
          tint.b * vertexTint.getZ(i)
        );
      else this.colors.push(tint.r, tint.g, tint.b);
    }
  }
  box(at, size, color, rot) {
    this.put(this.primitives.box, at, size, color, rot);
  }
  round(at, size, color, rot) {
    this.put(this.primitives.round, at, size, color, rot);
  }
  orb(at, radii, color, rot) {
    this.put(this.primitives.orb, at, radii, color, rot);
  }
  rock(at, radii, color, rot) {
    this.put(this.primitives.rock, at, radii, color, rot);
  }
  bar(a, b, r, color, rEnd = r, sides = 10) {
    const from = vec(a),
      to = vec(b),
      delta = to.clone().sub(from),
      len = delta.length();
    if (!len) return;
    const angle = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.divideScalar(len));
    const middle = from.lerp(to, 0.5).toArray();
    if (r === rEnd && (sides === 12 || sides === 6)) {
      this.put(
        sides === 6 ? this.primitives.hex : this.primitives.pipe,
        middle,
        [r, len, r],
        color,
        angle
      );
    } else {
      const geo = new T.CylinderGeometry(rEnd, r, len, sides);
      this.put(geo, middle, [1, 1, 1], color, angle);
      geo.dispose();
    }
  }
  cable(points, r, color, sides = 7) {
    const curve = new T.CatmullRomCurve3(points.map(vec));
    const geo = new T.TubeGeometry(curve, Math.max(9, (points.length - 1) * 6), r, sides, false);
    this.put(geo, [0, 0, 0], [1, 1, 1], color);
    geo.dispose();
  }
  finish(material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.computeBoundingSphere();
    for (const geo of Object.values(this.primitives)) geo.dispose();
    this.positions = [];
    this.normals = [];
    this.colors = [];
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

export function canvasMap(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw?.(ctx, width, height);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.NearestFilter;
  texture.minFilter = T.LinearFilter;
  return { ctx, texture };
}

export function sign(
  parent,
  at,
  size,
  lines,
  { background = '#34413a', ink = '#e3dbc0', rotation = 0 } = {}
) {
  const { texture } = canvasMap(256, 96, (c, w, h) => {
    c.fillStyle = background;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = ink;
    c.lineWidth = 2;
    c.strokeRect(6, 6, w - 12, h - 12);
    c.fillStyle = ink;
    c.font = 'bold 43px monospace';
    c.fillText(lines[0], 14, 51, 228);
    c.font = 'bold 16px monospace';
    c.fillText(lines[1] || '', 16, 77, 221);
    c.fillStyle = '#807762';
    [
      [8, 8],
      [246, 8],
      [8, 86],
      [246, 86],
    ].forEach(([x, y]) => c.fillRect(x, y, 3, 3));
  });
  const m = new T.Mesh(
    new T.PlaneGeometry(...size),
    new T.MeshStandardMaterial({ map: texture, roughness: 0.85 })
  );
  m.position.fromArray(at);
  m.rotation.y = rotation;
  parent.add(m);
  return m;
}

export function softMap() {
  return canvasMap(64, 64, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,.9)');
    g.addColorStop(0.37, 'rgba(255,255,255,.52)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  }).texture;
}
