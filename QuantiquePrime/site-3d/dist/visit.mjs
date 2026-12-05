import * as T from './three.module.min.js';
import world from './world.mjs';
import { makeScene } from './scene.mjs';
import { reflectionStudio, scenery } from './scenery.mjs';

const $ = id => document.getElementById(id);
const view = $('view');
const intro = $('intro');
const details = $('details');
const dialog = $('controls');
const overview = $('overview');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let selected = -1;
let mode = 'intro';
let engine;
let opener;

function stationButton(station, i, marker = false) {
  const button = document.createElement('button');
  if (marker) button.className = 'marker';
  const number = document.createElement('span');
  number.textContent = String(i + 1).padStart(2, '0');
  number.setAttribute('aria-hidden', 'true');
  button.append(number, station[0]);
  button.onclick = () => select(i, marker ? routes[i] : button);
  return button;
}

const routes = world.stations.map((station, i) => stationButton(station, i));
const markers = world.stations.map((station, i) => stationButton(station, i, true));
$('route').append(...routes);
$('markers').append(...markers);
markers.forEach(marker => { marker.hidden = true; });

function display(nextMode) {
  mode = nextMode;
  document.body.dataset.mode = mode;
  intro.hidden = mode !== 'intro';
  details.hidden = mode !== 'station';
  overview.hidden = mode === 'intro';
  routes.forEach((route, i) => route.setAttribute('aria-current', String(i === selected)));
}

function select(index, source = routes[index]) {
  const [label, title, copy] = world.stations[index];
  selected = index;
  opener = source;
  $('station-label').textContent = label;
  $('station-title').textContent = title;
  $('station-copy').textContent = copy;
  display('station');
  $('next').textContent = index === world.stations.length - 1 ? 'Revenir ? la premi?re station' : 'Station suivante';
  details.getAnimations().forEach(animation => animation.cancel());
  if (!reduce.matches) details.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' });
  $('close').focus({ preventScroll: true });
  engine?.travel(index);
}

function showOverview(home = false, focus = true) {
  selected = -1;
  display(home ? 'intro' : 'free');
  engine?.travel(-1);
  if (focus) (home ? $('enter') : routes[0]).focus({ preventScroll: true });
}

function closeDetails() {
  showOverview(false, false);
  opener?.focus({ preventScroll: true });
}

$('enter').onclick = () => select(0, routes[0]);
$('overview').onclick = () => showOverview();
$('home').onclick = () => showOverview(true);
$('close').onclick = closeDetails;
$('help').onclick = () => dialog.showModal();
$('inspect').onclick = () => engine?.rotateModel(selected);
$('next').onclick = () => select((selected + 1) % world.stations.length, routes[(selected + 1) % world.stations.length]);
window.addEventListener('keydown', event => {
  if (dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
  if (['1', '2', '3'].includes(event.key)) select(Number(event.key) - 1);
  if (event.key === 'Escape' && mode === 'station') closeDetails();
});

function start() {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    showFallback();
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    reflection.dispose();
    reflection = reflectionStudio(renderer, world);
    scene.environment = reflection.texture;
    $('fallback').hidden = true;
    $('inspect').hidden = false;
  });
  view.append(renderer.domElement);
  const { scene, stations, animations } = makeScene(world);
  let reflection = reflectionStudio(renderer, world);
  scene.environment = reflection.texture;
  const layout = scenery[world.slug];
  const camera = new T.PerspectiveCamera(43, 1, .1, 160);
  const aim = new T.Vector3();
  const goal = new T.Spherical();
  const desired = new T.Vector3();
  const current = new T.Spherical();
  const offset = new T.Vector3();
  const projected = new T.Vector3();
  const keys = new Map([
    ['KeyW', [0, -1]], ['KeyZ', [0, -1]], ['ArrowUp', [0, -1]],
    ['KeyS', [0, 1]], ['ArrowDown', [0, 1]],
    ['KeyA', [-1, 0]], ['KeyQ', [-1, 0]], ['ArrowLeft', [-1, 0]],
    ['KeyD', [1, 0]], ['ArrowRight', [1, 0]],
  ]);
  const held = new Set();
  const targetRotation = stations.map(() => 0);
  let pointer;
  let previousTime;
  let flight;
  reduce.addEventListener('change', () => { if (reduce.matches) flight = undefined; });
  const drift = new T.Vector2();
  const parallax = new T.Vector2();
  const mobile = () => view.clientWidth <= 780;
  function travel(index, instant = false) {
    if (index < 0) {
      const [x, y, distance, pitch, yaw] = layout.camera;
      if (mode === 'intro') {
        desired.set(mobile() ? 2 : x, mobile() ? -1.6 : y, 0);
        goal.set(mobile() ? distance + 2.5 : distance, pitch, yaw);
      } else {
        desired.set(1, .4, -9);
        goal.set(mobile() ? 34 : 36, .86, .28);
      }
    } else {
      const station = stations[index];
      const y = world.slug === 'vie-privee' && index === 0 ? .8 : 1.23;
      desired.copy(station.position).add(new T.Vector3(mobile() ? 0 : -1.02, mobile() ? y - 1.47 : y, 0));
      goal.set(mobile() ? 8.6 : 7.3, index === 0 ? 1.03 : 1.12, [-.66, .52, -.29][index]);
    }
    goal.theta = current.theta + Math.atan2(Math.sin(goal.theta - current.theta), Math.cos(goal.theta - current.theta));
    flight = undefined;
    if (instant || reduce.matches) {
      aim.copy(desired);
      current.copy(goal);
    } else {
      const distance = aim.distanceTo(desired);
      flight = { from: aim.clone(), orbit: current.clone(), elapsed: 0, duration: Math.min(2.3, 1.25 + distance * .039) };
    }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = view;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.fov = mobile() ? 54 : 43;
    camera.updateProjectionMatrix();
    if (mode !== 'free') travel(selected);
  }
  window.addEventListener('resize', resize);
  resize();
  travel(-1, true);

  const beginFree = () => {
    if (mode === 'intro') display('free');
  };

  view.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointer) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    view.setPointerCapture(event.pointerId);
  });
  view.addEventListener('pointerleave', () => drift.set(0, 0));
  view.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) {
      if (event.pointerType === 'mouse') drift.set(event.clientX / view.clientWidth - .5, event.clientY / view.clientHeight - .5);
      return;
    }
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!dx && !dy) return;
    beginFree();
    flight = undefined;
    goal.theta -= dx * .006;
    goal.phi = T.MathUtils.clamp(goal.phi - dy * .006, .40, 1.44);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  view.addEventListener('lostpointercapture', event => {
    if (pointer?.id === event.pointerId) pointer = undefined;
  });
  window.addEventListener('keydown', event => {
    if (dialog.open || event.altKey || event.ctrlKey || event.metaKey || !keys.has(event.code)) return;
    event.preventDefault();
    beginFree();
    flight = undefined;
    held.add(event.code);
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  dialog.addEventListener('close', () => held.clear());

  function update(time) {
    const dt = Math.min(.04, (time - (previousTime ?? time)) / 1000);
    previousTime = time;
    const smooth = reduce.matches ? 1 : 1 - Math.exp(-dt * 4.65);
    let dx = 0;
    let dz = 0;
    for (const code of held) {
      const [x, z] = keys.get(code);
      dx += x;
      dz += z;
    }
    if ((dx || dz) && !dialog.open) {
      const scale = 7.5 * dt / Math.hypot(dx, dz);
      desired.x = T.MathUtils.clamp(desired.x + (dx * Math.cos(goal.theta) + dz * Math.sin(goal.theta)) * scale, -22, 23);
      desired.z = T.MathUtils.clamp(desired.z + (-dx * Math.sin(goal.theta) + dz * Math.cos(goal.theta)) * scale, -20, 20);
    }
    if (flight && !reduce.matches) {
      flight.elapsed += dt;
      const progress = Math.min(flight.elapsed / flight.duration, 1);
      const ease = progress * progress * (3 - 2 * progress);
      const lift = Math.sin(progress * Math.PI);
      aim.lerpVectors(flight.from, desired, ease);
      current.set(
        T.MathUtils.lerp(flight.orbit.radius, goal.radius, ease) + lift * 2.4,
        T.MathUtils.lerp(flight.orbit.phi, goal.phi, ease) - lift * .13,
        T.MathUtils.lerp(flight.orbit.theta, goal.theta, ease) + lift * .21,
      );
      if (progress === 1) flight = undefined;
    } else {
      aim.lerp(desired, smooth);
      current.set(
        T.MathUtils.lerp(current.radius, goal.radius, smooth),
        T.MathUtils.lerp(current.phi, goal.phi, smooth),
        T.MathUtils.lerp(current.theta, goal.theta, smooth),
      );
    }
    parallax.lerp(drift, smooth);
    camera.position.copy(aim).add(offset.setFromSpherical(current));
    if (!reduce.matches && !pointer) {
      camera.position.x += parallax.x * .58 + Math.sin(time / 3000) * (mode === 'intro' ? .19 : .06);
      camera.position.y -= parallax.y * .37;
    }
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    if (!reduce.matches || time === 0) animations.forEach(animate => animate(reduce.matches ? 0 : time / 1000));
    stations.forEach((station, i) => {
      station.model.rotation.y = T.MathUtils.lerp(station.model.rotation.y, targetRotation[i], smooth);
      projected.copy(station.marker).project(camera);
      const x = (projected.x / 2 + .5) * view.clientWidth;
      const y = (.5 - projected.y / 2) * view.clientHeight;
      const visible = projected.z < 1 && projected.z > -1 && x > 64 && x < view.clientWidth - 64
        && y > 72 && y < view.clientHeight - (mobile() ? 145 : 105)
        && (mode !== 'intro' || (mobile() ? y < view.clientHeight * .42 : x > view.clientWidth * .53))
        && mode === 'free';
      markers[i].hidden = !visible || !$('fallback').hidden;
      markers[i].style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)';
    });
    renderer.render(scene, camera);
  }

  update(0);
  renderer.setAnimationLoop(update);
  return { travel, rotateModel: i => { targetRotation[i] += Math.PI / 3; } };
}

function showFallback() {
  markers.forEach(marker => { marker.hidden = true; });
  $('fallback').hidden = false;
  $('inspect').hidden = true;
}

display('intro');
try {
  engine = start();
} catch (error) {
  console.error(error);
  view.replaceChildren();
  showFallback();
}
