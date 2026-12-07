import * as T from 'three';
import { paintedSurface, seeded, softMap } from './model.js';
import { buildEnvironment } from './environment.js';
import { buildOperator } from './operator.js';

function air(scene, vent) {
  const rng = seeded(29040),
    soft = softMap();
  const positions = new Float32Array(135 * 3);
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = (rng() - 0.5) * 10.5;
    positions[i + 1] = 0.28 + rng() * 4.4;
    positions[i + 2] = (rng() - 0.5) * 6.2;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  const motes = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.041,
      color: '#e9dfb4',
      map: soft,
      transparent: true,
      opacity: 0.69,
      depthWrite: false,
    })
  );
  scene.add(motes);
  const puffs = [];
  for (let i = 0; i < 7; i++) {
    const mat = new T.SpriteMaterial({
      map: soft,
      color: '#c7c2a7',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new T.Sprite(mat);
    scene.add(sprite);
    puffs.push(sprite);
  }
  return (time) => {
    motes.position.set(
      0.08 * Math.sin(time * 0.55),
      0.085 * Math.sin(time * 0.37),
      0.09 * Math.sin(time * 0.29)
    );
    puffs.forEach((s, i) => {
      const life = (time * 0.36 + i / 7) % 1,
        drift = life * life;
      s.position.set(vent.x + life * 0.94, vent.y + life * 0.19 + drift * 0.2, vent.z + life * 0.22);
      s.scale.set(0.18 + 0.55 * life, 0.12 + 0.3 * life, 1);
      s.material.opacity =
        0.15 * Math.sin(life * Math.PI) * (0.57 + 0.43 * Math.sin(time * 0.72 + i * 0.13));
    });
  };
}

function disposeScenes(...scenes) {
  const materials = new Set(),
    geometries = new Set(),
    textures = new Set();
  for (const scene of scenes)
    scene.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.isInstancedMesh) o.dispose();
      if (o.material) for (const m of [].concat(o.material)) materials.add(m);
    });
  for (const m of materials) {
    for (const value of [...Object.values(m), ...Object.values(m.userData)])
      if (value?.isTexture) textures.add(value);
    m.dispose();
  }
  for (const g of geometries) g.dispose();
  for (const tex of textures) tex.dispose();
}

export function createRailway(canvas, initial, onPick, onGraphics) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const world = new T.Scene();
  world.background = new T.Color('#182921');
  world.fog = new T.Fog('#2b3d35', 19.4, 32.5);
  const camera = new T.OrthographicCamera(-6, 6, 3.5, -3.5, 0.1, 70);
  const center = new T.Vector3(-0.06, 1.83, -0.09);
  camera.position.copy(center).add(new T.Vector3(-9.0, 8.25, 12.9));
  camera.lookAt(center);
  const hemi = new T.HemisphereLight('#bed6d0', '#596351', 1.21);
  const sun = new T.DirectionalLight('#fff0d5', 3.75);
  sun.position.set(4.6, 8.5, 3.4);
  sun.target.position.set(0.1, 0.1, -0.25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6.5, bottom: -6.5, near: 0.1, far: 25 });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00022;
  world.add(hemi, sun, sun.target);
  const root = new T.Group();
  world.add(root);
  const clock = { value: 0 },
    surface = paintedSurface(),
    station = buildEnvironment(root, surface, clock);
  const animatePerson = buildOperator(root, surface),
    animateAir = air(world, station.vent);
  const target = new T.WebGLRenderTarget(1, 1, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    magFilter: T.NearestFilter,
    minFilter: T.NearestFilter,
    generateMipmaps: false,
  });
  const output = new T.Scene(),
    screenCamera = new T.Camera();
  const finish = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uScene: { value: target.texture }, uPixels: { value: new T.Vector2(1, 1) } },
    vertexShader: 'varying vec2 uvScreen; void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: [
      'uniform sampler2D uScene; uniform vec2 uPixels;varying vec2 uvScreen;',
      'float dither(vec2 p){vec2 a=mod(p,2.);return (2.*a.x+3.*a.y-4.*a.x*a.y);}',
      'void main(){vec2 px=floor(uvScreen*uPixels);vec3 linearCol=texture2D(uScene,(px+.5)/uPixels).rgb;',
      'float vignette=1.-.18*pow(length((uvScreen-.5)*1.34),1.7);',
      'linearCol*=vignette;gl_FragColor=vec4(linearCol,1.);',
      '#include <colorspace_fragment>',
      'float grain=(dither(px)*4.+dither(floor(px*.5)))/16.-.46;',
      'gl_FragColor.rgb=floor(gl_FragColor.rgb*116.+.5+grain*.62)/116.;}',
    ].join('\n'),
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), finish);
  quad.frustumCulled = false;
  output.add(quad);
  let state = initial,
    frame = 0,
    last = null,
    disposed = false,
    lost = false;
  const abort = new AbortController(),
    listen = { signal: abort.signal },
    picker = new T.Raycaster(),
    pointer = new T.Vector2();
  function resize() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    const aspect = w / h,
      height = Math.max(6.48, (aspect < 1 ? 7.25 : 9.05) / aspect);
    camera.left = (-height * aspect) / 2;
    camera.right = -camera.left;
    camera.top = height / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const ratio = Math.min(0.82, 565 / Math.min(w, h));
    const rw = Math.max(1, Math.round(w * ratio)),
      rh = Math.max(1, Math.round(h * ratio));
    target.setSize(rw, rh);
    finish.uniforms.uPixels.value.set(rw, rh);
  }
  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = null;
  }
  function loop(stamp) {
    frame = 0;
    if (disposed || lost || document.hidden) {
      last = null;
      return;
    }
    const dt = last === null ? 0 : (stamp - last) / 1000;
    last = stamp;
    clock.value += dt;
    animatePerson(clock.value, dt, state);
    animateAir(clock.value);
    renderer.setRenderTarget(target);
    renderer.render(world, camera);
    renderer.setRenderTarget(null);
    renderer.render(output, screenCamera);
    frame = requestAnimationFrame(loop);
  }
  function start() {
    if (!frame && !disposed && !lost && !document.hidden) frame = requestAnimationFrame(loop);
  }
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    pointer.set((2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height);
    picker.setFromCamera(pointer, camera);
    return !!picker.intersectObject(station.pick, false).length;
  }
  let pressed = null;
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      pressed = !lost && e.isPrimary && e.button === 0 && hit(e) ? e.pointerId : null;
    },
    listen
  );
  canvas.addEventListener(
    'pointerup',
    (e) => {
      const complete = pressed === e.pointerId;
      pressed = null;
      if (complete && !lost && hit(e)) onPick();
    },
    listen
  );
  canvas.addEventListener(
    'pointercancel',
    () => {
      pressed = null;
    },
    listen
  );
  canvas.addEventListener(
    'pointerleave',
    () => {
      pressed = null;
      canvas.style.cursor = '';
    },
    listen
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') canvas.style.cursor = !lost && hit(e) ? 'pointer' : '';
    },
    listen
  );
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      lost = true;
      pressed = null;
      stop();
      onGraphics('lost');
    },
    listen
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      lost = false;
      station.update(state);
      resize();
      renderer.shadowMap.needsUpdate = true;
      onGraphics('ready');
      start();
    },
    listen
  );
  function resetClock() {
    stop();
    start();
  }
  document.addEventListener('visibilitychange', resetClock, listen);
  window.addEventListener('focus', resetClock, listen);
  const observer = new ResizeObserver(() => {
    if (!lost && !disposed) resize();
  });
  observer.observe(canvas);
  station.update(state);
  root.updateMatrixWorld(true);
  resize();
  renderer.shadowMap.needsUpdate = true;
  start();
  return {
    update(next) {
      state = next;
      if (!lost) station.update(next);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      abort.abort();
      observer.disconnect();
      disposeScenes(world, output);
      sun.shadow.dispose();
      target.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
