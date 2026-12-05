import * as T from './three.module.min.js';

const TAU = Math.PI * 2;
const vector = (x, y, z) => new T.Vector3(x, y, z);
const box = new T.BoxGeometry();
const sphere = new T.SphereGeometry(1, 24, 16);
const circle = new T.CylinderGeometry(1, 1, 1, 80);

export const scenery = {
  obj3d: { stations: [[2, 0, 0], [9, 0, -9], [-4, 0, -17]], sky: '#bc7357', ground: '#382423', camera: [-3.6, 2.25, 16, 1.37, -.19] },
  persoai: { stations: [[2, 1, 0], [-4, .45, -12], [8, 1.2, -22]], sky: '#4e4dae', ground: '#171338', camera: [-4.6, 2.9, 16, 1.31, .06] },
  pixelthings: { stations: [[3, 0, 0], [9, 0, -11], [-6, 0, -17]], sky: '#624d9a', ground: '#251a3f', camera: [-3.9, 2.3, 16, 1.29, .23] },
  quantiqueprime: { stations: [[2, 0, 0], [10, 0, -13], [-5, 0, -22]], sky: '#247a89', ground: '#101f2a', camera: [-4.3, 2.4, 17, 1.35, .02] },
  'vie-privee': { stations: [[2, 0, 0], [8, 0, -12], [-6, 0, -19]], sky: '#3e8069', ground: '#142f29', camera: [-4.2, 2.2, 16, 1.34, -.07] },
};

export function reflectionStudio(renderer, world) {
  const lighting = new T.Scene();
  lighting.background = new T.Color('#292635');
  const panel = new T.PlaneGeometry(1, 1);
  function card(color, intensity, x, y, z, width, height) {
    const shade = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity) });
    const object = new T.Mesh(panel, shade);
    object.position.set(x, y, z);
    object.scale.set(width, height, 1);
    object.lookAt(0, 0, 0);
    lighting.add(object);
  }
  card('#fff4e5', 6, -6, 5, 3, 7, 4);
  card(world.accent, 3, 5, 1, -6, 3, 10);
  card('#b4c9ff', 5, 2, 9, 0, 11, 3);
  const generator = new T.PMREMGenerator(renderer);
  const target = generator.fromScene(lighting, .08);
  generator.dispose();
  panel.dispose();
  for (const object of lighting.children) object.material.dispose();
  return target;
}

export function buildScenery(scene, world, mats, animations) {
  const layout = scenery[world.slug];
  const { base, dark, accent, light, contrast } = mats;
  const metal = new T.MeshStandardMaterial({ color: layout.ground, metalness: .48, roughness: .37 });
  const enamel = new T.MeshPhysicalMaterial({
    color: layout.sky, metalness: .54, roughness: .29, clearcoat: .65, clearcoatRoughness: .26,
    emissive: world.accent, emissiveIntensity: .025,
  });
  const sky = new T.Mesh(new T.SphereGeometry(112, 28, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { floorColor: { value: new T.Color(world.dark) }, glow: { value: new T.Color(layout.sky) } },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }
    `,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 floorColor;
      uniform vec3 glow;
      void main() {
        vec3 ray = normalize(direction);
        float horizon = exp(-abs(ray.y + .045) * 5.6);
        float light = pow(max(0.0, dot(ray,normalize(vec3(.39,.01,-1.0)))), 3.8);
        float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))) * 43758.5453) - .5;
        gl_FragColor = vec4(mix(floorColor * .54,glow,horizon * (.14 + light * .69)) + grain * .018,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  sky.renderOrder = -100;
  scene.add(sky);

  function mesh(parent, geometry, material, pos, size = [1, 1, 1]) {
    const object = new T.Mesh(geometry, material);
    object.position.fromArray(pos);
    object.scale.fromArray(size);
    parent.add(object);
    return object;
  }
  function tube(parent, points, material, width, closed = false, segments = 92) {
    const curve = new T.CatmullRomCurve3(points, closed);
    return mesh(parent, new T.TubeGeometry(curve, segments, width, 10, closed), material, [0, 0, 0]);
  }
  function arch(x, z, width, height, material, depth = .17) {
    const points = Array.from({ length: 28 }, (_, i) => {
      const t = i / 27 * Math.PI;
      return vector(x + Math.cos(t) * width, -.55 + Math.sin(t) * height, z);
    });
    return tube(scene, points, material, depth, false, 40);
  }
  function disk(x, z, y, radius, height, material) {
    return mesh(scene, circle, material, [x, y, z], [radius, height, radius]);
  }

  if (world.slug !== 'persoai') {
    mesh(scene, box, metal, [0, -1.06, -13], [114, .9, 110]);
  }

  switch (world.slug) {
    case 'obj3d': {
      // Sintered ribbons rise from the workbench, with light catching exposed edges.
      const ribbons = new T.Group();
      ribbons.position.set(3.2, 0, -1.8);
      scene.add(ribbons);
      for (let layer = 0; layer < 25; layer++) {
        const points = Array.from({ length: 76 }, (_, i) => {
          const t = i / 76 * TAU;
          const radius = 3.8 + .6 * Math.sin(t * 3 + layer * .14);
          return vector(Math.cos(t) * radius + layer * .028, .1 + layer * .205 + Math.sin(t * 2 + layer * .11) * .75, Math.sin(t) * radius * .9);
        });
        tube(ribbons, points, layer % 8 === 1 ? contrast : enamel, layer % 8 === 1 ? .075 : .095, true);
      }
      animations.push(t => { ribbons.rotation.y = Math.sin(t * .22) * .16; });
      for (let i = 0; i < 13; i++) {
        const x = (i - 6) * 3.65;
        mesh(scene, box, i % 2 ? metal : dark, [x, 2.5, -29], [3.4, 7.8, .65]);
        mesh(scene, box, enamel, [x + 1.72, 2.2, -28.6], [.033, 6, .05]);
      }
      break;
    }
    case 'persoai': {
      const core = new T.Group();
      core.position.set(2.6, 3.1, -1.35);
      scene.add(core);
      const shell = mesh(core, new T.TorusKnotGeometry(2.32, .44, 168, 22, 2, 3), enamel, [0, 0, 0]);
      const orbit = new T.Group();
      core.add(orbit);
      for (let i = 0; i < 66; i++) {
        const a = i * .38197 * TAU;
        const y = 1 - i / 65 * 2;
        const radius = Math.sqrt(1 - y * y) * 3.62;
        mesh(orbit, sphere, i % 8 === 0 ? accent : enamel, [Math.cos(a) * radius, y * 3.62, Math.sin(a) * radius], [.08, .08, .08]);
      }
      animations.push(t => {
        shell.rotation.set(t * .13, t * .19, -.22);
        orbit.rotation.y = -t * .085;
      });
      for (const [x, y, z] of layout.stations) {
        disk(x, z, y - .69, 2.8, .31, enamel);
        disk(x, z, y - 1.08, 2.48, .16, dark);
      }
      for (let i = 0; i < 15; i++) {
        const x = Math.sin(i * 2.4) * (12 + i);
        const z = -8 - i * 2.3;
        const size = .65 + Math.sin(i * 2.1) ** 2 * 1.45;
        mesh(scene, new T.IcosahedronGeometry(size, 0), i % 3 ? dark : enamel, [x, Math.sin(i) * 5, z]);
      }
      break;
    }
    case 'pixelthings': {
      const tower = new T.Group();
      tower.position.set(4.05, 2.3, -1.6);
      scene.add(tower);
      const geometry = new T.BoxGeometry(.83, .83, .83);
      const cubes = [];
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) {
        if (Math.abs(x) + Math.abs(y) + Math.abs(z) > 5 || ((x + y + z) % 4 === 0 && y > -3)) continue;
        const shade = [enamel, contrast, accent, dark][Math.abs(x * 13 + y * 7 + z * 3) % 4];
        const unit = mesh(tower, geometry, shade, [x * .9, y * .855, z * .86]);
        cubes.push({ unit, y: unit.position.y, phase: x * .6 + z * .8 });
      }
      animations.push(t => {
        tower.rotation.y = .3 + Math.sin(t * .35) * .18;
        for (const { unit, y, phase } of cubes) unit.position.y = y + .14 * Math.sin(t * 1.4 + phase);
      });
      for (let i = 0; i < 29; i++) {
        const x = (i % 7 - 3) * 6.3;
        const height = 1 + (i * 13 % 9) * .78;
        mesh(scene, box, i % 8 === 0 ? enamel : dark, [x, height / 2 - .6, -26 - Math.floor(i / 7) * 4], [4.8, height, 3.3]);
      }
      break;
    }
    case 'quantiqueprime': {
      const reactor = new T.Group();
      reactor.position.set(3.1, 2.8, -1.1);
      scene.add(reactor);
      const nucleus = mesh(reactor, new T.OctahedronGeometry(1.43, 0), enamel, [0, 0, 0], [1, 1.42, 1]);
      const rings = [];
      for (let i = 0; i < 5; i++) {
        const loop = new T.Group();
        reactor.add(loop);
        const radius = 2.22 + i * .39;
        for (let part = 0; part < 4; part++) {
          const piece = mesh(loop, new T.TorusGeometry(radius, i % 2 ? .085 : .039, 10, 34, 1.37), i % 2 ? enamel : accent, [0, 0, 0]);
          piece.rotation.z = part * Math.PI / 2;
        }
        rings.push(loop);
      }
      animations.push(t => {
        nucleus.rotation.set(t * .16, t * .27, t * .09);
        rings.forEach((loop, i) => loop.rotation.set(.33 + i * .62 + t * .16, t * (.1 + i * .018), i * .27));
      });
      for (let z = 3; z >= -36; z -= 6) {
        for (const x of [-14, 14]) mesh(scene, box, metal, [x, 4.2, z], [.65, 9.4, .67]);
        mesh(scene, box, enamel, [0, 8.5, z], [28, .12, .18]);
      }
      break;
    }
    case 'vie-privee': {
      const panels = new T.Group();
      panels.position.set(3, .17, -1.2);
      scene.add(panels);
      const geometry = new T.SphereGeometry(3.5, 48, 20, .09, 1.41, .15, 2.38);
      for (let i = 0; i < 4; i++) {
        const panel = mesh(panels, geometry, i % 2 ? enamel : metal, [0, 2.1, 0], [1, 1.02, .87]);
        panel.material.side = T.DoubleSide;
        panel.rotation.y = i * TAU / 4;
      }
      const core = mesh(panels, sphere, light, [0, 2.18, 0], [1.32, 1.32, 1.32]);
      animations.push(t => {
        panels.rotation.y = .34 + Math.sin(t * .36) * .31;
        core.position.y = 2.18 + Math.sin(t * 1.34) * .19;
      });
      for (let i = 0; i < 10; i++) {
        arch(0, -6 - i * 3.2, 11 - i * .45, 7.8 - i * .34, i % 3 === 0 ? enamel : metal, i % 3 === 0 ? .12 : .21);
      }
      break;
    }
  }

  const route = [vector(-2, -.55, 10), ...layout.stations.map(([x, y, z]) => vector(x, y - .56, z))];
  if (world.slug !== 'persoai') {
    tube(scene, route, enamel, .038);
    const edge = route.map(point => point.clone().add(vector(.26, .008, 0)));
    tube(scene, edge, base, .023);
  }
}
