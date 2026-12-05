import * as T from './three.module.min.js';
import { buildScenery, scenery } from './scenery.mjs';

const TAU = Math.PI * 2;
const V = (x, y, z) => new T.Vector3(x, y, z);
const box = new T.BoxGeometry();
const ring = new T.TorusGeometry(1, .018, 8, 80);
const sphere = new T.SphereGeometry(1, 24, 16);
const gem = new T.IcosahedronGeometry(1, 0);
const pillar = new T.CylinderGeometry(1, 1, 1, 48);
const random = n => (Math.sin(n * 78.233 + 5.2) * 43758.5453) % 1 * .5 + .5;

export function makeScene(world) {
  const scene = new T.Scene();
  const layout = scenery[world.slug];
  scene.fog = new T.FogExp2(layout.sky, .033);
  const material = (color, glow = 0, metalness = .3) => new T.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: glow, metalness, roughness: .34,
  });
  const base = material(world.hue, .075, .58);
  const dark = material(world.dark, .06, .48);
  const accent = material(world.accent, .24, .45);
  const light = material('#fff8e9', .28);
  const contrast = material({ obj3d: '#df6042', persoai: '#83e7ff', pixelthings: '#f279dc', quantiqueprime: '#4d79ef', 'vie-privee': '#e5c181' }[world.slug], .45);
  const mesh = (parent, geo, mat, x, y, z, sx = 1, sy = sx, sz = sx) => {
    const object = new T.Mesh(geo, mat);
    object.position.set(x, y, z);
    object.scale.set(sx, sy, sz);
    parent.add(object);
    return object;
  };
  const beam = (parent, a, b, mat, width = .035) => {
    const direction = b.clone().sub(a);
    const mid = a.clone().lerp(b, .5);
    const object = mesh(parent, box, mat, mid.x, mid.y, mid.z, width, direction.length(), width);
    object.quaternion.setFromUnitVectors(V(0, 1, 0), direction.normalize());
    return object;
  };
  const hoop = (parent, mat, x, y, z, radius, flat = true) => {
    const object = mesh(parent, ring, mat, x, y, z, radius);
    if (flat) object.rotation.x = Math.PI / 2;
    return object;
  };

  scene.add(new T.HemisphereLight('#f0e2ff', world.hue, 1.12));
  for (const [color, position, intensity] of [[world.accent, V(-5, 12, 9), 2.35], ['#9facff', V(12, 8, -15), 1.95]]) {
    const sun = new T.DirectionalLight(color, intensity);
    sun.position.copy(position);
    scene.add(sun);
  }
  const positions = layout.stations.map(([x, y, z]) => V(x, y, z));
  const shape = world.slug === 'pixelthings' ? box : pillar;
  const stations = [];
  const animations = [];
  for (const [index, position] of positions.entries()) {
    const platform = new T.Group();
    platform.position.copy(position);
    scene.add(platform);
    const width = shape === box ? 6.3 : 3.15;
    mesh(platform, shape, base, 0, -.47, 0, width + .27, .27, width + .27);
    mesh(platform, shape, accent, 0, -.25, 0, width + .12, .07, width + .12);
    mesh(platform, shape, dark, 0, -.12, 0, width, .2, width);
    if (shape === pillar) hoop(platform, base, 0, .014, 0, 2.55);
    for (let peg = 0; peg < 8; peg++) {
      const angle = peg * TAU / 8;
      mesh(platform, box, peg % 2 ? base : accent, Math.cos(angle) * 2.82, .045, Math.sin(angle) * 2.82, .18, .08, .18);
    }
    const model = new T.Group();
    platform.add(model);
    const kind = world.stations[index][3];
    switch (kind) {
      case 'illusion':
        for (let i = 0; i < 17; i++) {
          const angle = i * .37;
          const slab = mesh(model, box, i % 4 === 0 ? light : accent, 0, .25 + i * .135, 0, 2.52, .107, .72);
          slab.rotation.y = angle;
        }
        mesh(model, pillar, base, 0, .13, 0, 1.44, .25, 1.44);
        break;
      case 'terrain':
      case 'trace': {
        const heightAt = (x, z) => .18 + 1.58 * Math.exp(-((x - .37) ** 2 + (z + .54) ** 2) / .95)
          + .63 * Math.exp(-((x + .75) ** 2 + (z - .35) ** 2) / .58);
        const strata = new Map([[light, []], [accent, []], [base, []]]);
        for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) {
          const height = heightAt(x * .24, z * .24);
          strata.get(height > 1.3 ? light : height > .63 ? accent : base).push([x * .24, height, z * .24]);
        }
        const tile = new T.Object3D();
        for (const [layerMaterial, tiles] of strata) {
          const layer = new T.InstancedMesh(box, layerMaterial, tiles.length);
          tiles.forEach(([x, height, z], index) => {
            tile.position.set(x, height / 2, z);
            tile.scale.set(.231, height, .231);
            tile.updateMatrix();
            layer.setMatrixAt(index, tile.matrix);
          });
          model.add(layer);
        }
        if (kind === 'trace') {
          const points = Array.from({ length: 19 }, (_, i) => {
            const x = (i - 9) * .145;
            const z = Math.sin(i * .39) * .65;
            return V(x, heightAt(x, z) + .13, z);
          });
          const tube = new T.TubeGeometry(new T.CatmullRomCurve3(points), 64, .037, 8, false);
          mesh(model, tube, new T.MeshBasicMaterial({ color: '#b7fff8' }), 0, 0, 0);
          for (const p of [points[0], points.at(-1)]) mesh(model, sphere, light, p.x, p.y, p.z, .08);
        }
        break;
      }
      case 'orb':
      case 'crystal': {
        const core = mesh(model, kind === 'orb' ? new T.IcosahedronGeometry(1, 2) : gem, accent, 0, 1.62, 0, 1, kind === 'orb' ? 1 : 1.38, 1);
        const wire = new T.LineSegments(new T.WireframeGeometry(core.geometry), new T.LineBasicMaterial({ color: world.accent, transparent: true, opacity: .46 }));
        wire.scale.setScalar(1.09);
        core.add(wire);
        for (let i = 0; i < 3; i++) {
          const loop = hoop(model, i === 1 ? contrast : accent, 0, 1.62, 0, 1.38 + i * .2, false);
          loop.rotation.set(i * .58 + .2, i * .7, 0);
          animations.push(t => { loop.rotation.z = t * (.2 + i * .1); loop.rotation.y = i * .7 + t * .18; });
        }
        animations.push(t => { core.rotation.y = t * .35; core.position.y = 1.62 + .12 * Math.sin(t * 1.4); });
        break;
      }
      case 'network': {
        const nodes = Array.from({ length: 18 }, (_, i) => V(Math.cos(i * 2.4) * 1.3, .45 + i * .135, Math.sin(i * 2.4) * 1.3));
        nodes.forEach((point, i) => {
          const body = mesh(model, gem, i % 4 ? accent : contrast, point.x, point.y, point.z, .12);
          beam(model, point, nodes[(i + 3) % nodes.length], base);
          animations.push(t => body.scale.setScalar(.105 + .045 * (1 + Math.sin(t * 2 - i))));
        });
        break;
      }
      case 'wave':
        for (let i = 0; i < 27; i++) {
          const bar = mesh(model, box, i % 3 === 0 ? contrast : accent, (i - 13) * .146, 1.31, 0, .095, .7, .14);
          animations.push(t => { bar.scale.y = .16 + Math.abs(Math.sin(i * .29 + t * 2.6)) * (1.55 - Math.abs(i - 13) * .09); });
        }
        break;
      case 'sprite': {
        const pattern = ['  yyyy  ', ' yppppy ', 'ypwppwpy', 'yppppppy', 'yppppppy', ' yyyyyy ', '  y  y  '];
        pattern.forEach((row, y) => Array.from(row).forEach((cell, x) => {
          if (cell !== ' ') mesh(model, box, { y: accent, p: contrast, w: light }[cell], (x - 3.5) * .36, 2.76 - y * .36, 0, .343, .343, .62);
        }));
        mesh(model, box, base, 0, .21, 0, 3.32, .42, 1.45);
        break;
      }
      case 'printer': {
        for (const x of [-1.25, 1.25]) mesh(model, box, contrast, x, 1.47, 0, .2, 2.7, .25);
        mesh(model, box, accent, 0, 2.79, 0, 2.7, .19, .23);
        mesh(model, box, base, 0, .18, 0, 3, .34, 1.9);
        for (let i = 0; i < 8; i++) mesh(model, box, i % 2 ? contrast : accent, 0, .43 + i * .12, 0, 1.14 - i * .082, .098, .96 - i * .07);
        const carriage = mesh(model, box, light, 0, 1.57, 0, .38, .32, .4);
        mesh(model, box, base, 0, 1.69, 0, 2.5, .067, .14);
        animations.push(t => { carriage.position.x = Math.sin(t * 1.4) * .88; });
        break;
      }
      case 'blocks':
        for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) {
          const rise = Math.round(random(x * 7 + z) * (7 - Math.abs(x) - Math.abs(z)));
          for (let y = 0; y < rise; y++) mesh(model, box, [base, contrast, accent][Math.floor(random(x * 26 + z * 5 + y) * 3)], x * .44, .22 + y * .44, z * .44, .41);
        }
        break;
      case 'lattice':
        for (let y = 0; y <= 4; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) {
          if (Math.abs(x) + Math.abs(z) + Math.abs(y - 2) > 4) continue;
          const p = V(x * .54 + (y % 2) * .18, .36 + y * .54, z * .54);
          mesh(model, gem, (x + y + z) % 3 ? accent : contrast, p.x, p.y, p.z, .075);
          if (y < 4) beam(model, p, p.clone().add(V(.23, .54, -.23)), base, .023);
        }
        break;
      case 'relay': {
        for (const x of [-1.25, 1.25]) {
          mesh(model, box, base, x, .71, 0, .58, 1.42, .61);
          mesh(model, gem, accent, x, 1.73, 0, .42);
        }
        const curve = new T.QuadraticBezierCurve3(V(-1.25, 1.73, 0), V(0, 3.08, .13), V(1.25, 1.73, 0));
        mesh(model, new T.TubeGeometry(curve, 30, .024, 6, false), base, 0, 0, 0);
        const packets = Array.from({ length: 3 }, () => mesh(model, sphere, accent, 0, 0, 0, .11));
        animations.push(t => packets.forEach((packet, i) => packet.position.copy(curve.getPoint((t * .44 + i / 3) % 1))));
        break;
      }
      case 'radar': {
        for (let i = 1; i <= 4; i++) hoop(model, i % 2 ? accent : base, 0, .41, 0, i * .46);
        mesh(model, pillar, dark, 0, .18, 0, 1.93, .3, 1.93);
        for (let i = 0; i < 9; i++) {
          const radius = .32 + random(i) * 1.38;
          mesh(model, sphere, i % 3 ? accent : contrast, Math.cos(i * 3) * radius, .43, Math.sin(i * 3) * radius, .07);
        }
        const sweep = new T.Group();
        model.add(sweep);
        beam(sweep, V(0, .5, 0), V(1.84, .5, 0), accent, .045);
        animations.push(t => { sweep.rotation.y = t * 1.15; });
        break;
      }
      case 'vault':
        mesh(model, box, base, 0, 1.15, 0, 2.15, 2.3, 1.4);
        mesh(model, box, dark, 0, 1.15, .73, 1.86, 2.03, .15);
        hoop(model, accent, 0, 1.23, .85, .58, false);
        hoop(model, base, 0, 1.23, .86, .73, false);
        for (let i = 0; i < 6; i++) {
          const a = i * TAU / 6;
          beam(model, V(0, 1.23, .86), V(.55 * Math.cos(a), 1.23 + .55 * Math.sin(a), .86), accent);
        }
        mesh(model, gem, light, 0, 1.23, .89, .14);
        break;
      case 'beacon':
        for (let i = 0; i < 3; i++) {
          const x = (i - 1) * 1.02;
          const y = 1.4 + (i % 2) * .8;
          mesh(model, pillar, base, x, y / 2, 0, .24, y, .24);
          mesh(model, gem, i === 1 ? contrast : accent, x, y + .29, 0, .28);
          const pulse = hoop(model, accent, x, y + .27, 0, .42);
          animations.push(t => pulse.scale.setScalar(.42 + .08 * Math.sin(t * 2 + i)));
        }
        break;
    }
    stations.push({ position, model, marker: position.clone().add(V(0, kind === 'radar' ? 1.3 : 3.34, 0)) });
  }

  buildScenery(scene, world, { base, dark, accent, light, contrast }, animations);

  const dust = new T.BufferGeometry();
  const coordinates = [];
  for (let i = 0; i < 460; i++) coordinates.push((random(i) - .5) * 114, random(i + 460) * 23, (random(i + 920) - .5) * 95);
  dust.setAttribute('position', new T.Float32BufferAttribute(coordinates, 3));
  const particles = new T.Points(dust, new T.PointsMaterial({ color: world.accent, transparent: true, opacity: .42, size: .047 }));
  scene.add(particles);
  animations.push(t => { particles.rotation.y = t * .014; });
  return { scene, stations, animations };
}
