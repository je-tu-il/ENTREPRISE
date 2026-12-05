# Visites 3D

Chaque projet possède une vitrine autonome dans son dossier site-3d/dist. Les cinq vitrines partagent le moteur Three.js, mais leurs scènes, leurs objets et leurs textes sont propres à chaque projet.

| Vitrine | Entrée locale |
| --- | --- |
| VoxelPrint | [Site 3D](../Obj3D/site-3d/dist/index.html) |
| PersoAI | [Site 3D](../PersoAI/site-3d/dist/index.html) |
| PixelThings | [Site 3D](../Pixelthings/site-3d/dist/index.html) |
| QuantiquePrime | [Site 3D](../QuantiquePrime/site-3d/dist/index.html) |
| PrivacyGuard | [Site 3D](../Vie_Privée/site-3d/dist/index.html) |

## Régénérer les vitrines

Depuis la racine du dépôt, lancez la commande suivante avec Node.js 22 pour recopier le moteur et produire les pages statiques.

```powershell
node visites-3d/build.mjs
```

Servez le dossier dist voulu sur HTTP pour ouvrir sa page. Par exemple, pour VoxelPrint avec le Python du projet sous Windows :

```powershell
venv/Scripts/python.exe -m http.server 41897 --bind 127.0.0.1 --directory Obj3D/site-3d/dist
```

Ouvrez http://127.0.0.1:41897. Utilisez les stations pour vous déplacer, le glisser pour tourner la caméra et les flèches ou ZQSD pour explorer librement. Le menu Commandes est disponible dans chaque expérience.

Les textes et palettes sont dans worlds.mjs, les décors dans scene.mjs et la navigation dans visit.mjs. Les vitrines chargent leur propre copie de Three.js 0.160.1, fournie avec sa licence MIT.
