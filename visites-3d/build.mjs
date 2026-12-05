import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { worlds } from './worlds.mjs';

const here = new URL('./', import.meta.url);
const assets = ['visit.css', 'visit.mjs', 'scene.mjs', 'scenery.mjs', 'three.module.min.js', 'THREE-LICENSE.txt', 'inter-latin.woff2', 'INTER-LICENSE.txt'];
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

for (const world of worlds) {
  const dist = new URL('../' + encodeURIComponent(world.folder) + '/site-3d/dist/', here);
  await mkdir(dist, { recursive: true });
  await Promise.all(assets.map(asset => copyFile(new URL(asset, here), new URL(asset, dist))));
  await writeFile(new URL('world.mjs', dist), 'export default ' + JSON.stringify(world, null, 2) + ';\n');
  await writeFile(new URL('index.html', dist), `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="description" content="${escape(world.intro)}">
  <meta name="theme-color" content="${world.dark}">
  <title>${world.brand} · Visite 3D</title>
  <link rel="icon" href="data:,">
  <link rel="stylesheet" href="./visit.css">
  <script type="module" src="./visit.mjs"></script>
</head>
<body data-world="${world.slug}" style="--accent:${world.accent};--dark:${world.dark}">
  <main>
    <div id="view" aria-hidden="true"></div>
    <div class="shade"></div>
    <div class="frame" aria-hidden="true"></div>
    <header>
      <button class="brand" id="home" aria-label="Retour à l’accueil"><span>${world.icon}</span>${world.brand}</button>
      <button class="outline" id="help">Commandes</button>
    </header>
    <div id="markers" aria-label="Stations dans la scène"></div>
    <section id="intro">
      <p class="eyebrow">${world.genre}</p>
      <h1>${world.title[0]}<br><em>${world.title[1]}</em></h1>
      <p class="description">${world.intro}</p>
      <button class="action" id="enter">Commencer la visite</button>
    </section>
    <section id="details" aria-labelledby="station-title" hidden>
      <button class="close outline" id="close" aria-label="Fermer la présentation">×</button>
      <p class="eyebrow" id="station-label"></p>
      <h2 id="station-title"></h2>
      <p class="description" id="station-copy"></p>
      <div class="station-actions">
        <button class="outline" id="inspect">Faire pivoter</button>
        <button class="outline" id="next">Station suivante</button>
      </div>
    </section>
    <footer>
      <nav id="route" aria-label="Itinéraire"></nav>
      <button class="outline" id="overview" hidden>Vue d’ensemble</button>
    </footer>
    <p id="fallback" hidden role="status">La 3D est indisponible sur cet appareil. Les stations restent accessibles via l’itinéraire.</p>
    <dialog id="controls">
      <form method="dialog"><button class="close outline" aria-label="Fermer les commandes">×</button></form>
      <p class="eyebrow">VISITE INTERACTIVE</p>
      <h2>Se déplacer</h2>
      <p>Choisissez une station sur l’itinéraire ou directement dans le décor.</p>
      <dl>
        <dt>ZQSD, WASD ou flèches</dt><dd>Déplacer la caméra</dd>
        <dt>Glisser à la souris ou au doigt</dt><dd>Tourner autour de la scène</dd>
        <dt>1, 2, 3</dt><dd>Rejoindre une station</dd>
        <dt>Échap</dt><dd>Quitter une station</dd>
      </dl>
    </dialog>
  </main>
  <noscript>Activez JavaScript pour explorer cette visite.</noscript>
</body>
</html>
`);
  console.log(fileURLToPath(dist));
}
