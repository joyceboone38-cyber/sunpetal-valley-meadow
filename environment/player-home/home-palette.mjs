// Sunpetal Home V6. Same public API and option IDs as V5.
// Pass the existing THREE module, an individual cloned GLTF scene, palette JSON,
// and an absolute directory URL ending in '/'. Never share mutable home materials.
export function createHomePalette(THREE, root, palette, baseURL) {
  const known = new Set(Object.values(palette.categories).flatMap(options =>
    options.flatMap(o => Object.keys(o.materials))));
  const byName = new Map(), clones = new Map(), originals = new Map(), cache = new Map();
  const loader = new THREE.TextureLoader();
  let selection = {...palette.default}, generation = 0, disposed = false;
  const own = m => {
    if (!m || !known.has(m.name)) return m;
    if (!clones.has(m)) {
      const c = m.clone(); clones.set(m, c);
      originals.set(c, {map: c.map, color: c.color.clone()});
      if (!byName.has(c.name)) byName.set(c.name, []);
      byName.get(c.name).push(c);
    }
    return clones.get(m);
  };
  root.traverse(o => {
    if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
  });
  for (const name of known) if (!byName.has(name)) throw new Error('Missing V6 material: ' + name);
  function texture(path) {
    const url = new URL(path, baseURL).href;
    if (!cache.has(url)) cache.set(url, loader.loadAsync(url).then(t => {
      t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
      if (disposed) t.dispose();
      return t;
    }).catch(err => { cache.delete(url); throw err; }));
    return cache.get(url);
  }
  async function apply(choices = {}) {
    if (disposed) throw new Error('Palette disposed');
    for (const k of Object.keys(choices)) if (!(k in palette.categories)) throw new Error('Unknown category: ' + k);
    const next = {...selection, ...choices};
    // Validate before loading. Never request default maps: use the original embedded textures.
    const options = Object.entries(palette.categories).map(([cat, options]) => {
      const opt = options.find(v => v.id === next[cat]);
      if (!opt) throw new Error('Invalid option: ' + cat + '/' + next[cat]);
      return [cat, opt];
    });
    const token = ++generation, updates = [];
    for (const [cat, opt] of options) {
      const isDefault = opt.id === palette.default[cat];
      // All categories are evaluated so a new apply can safely supersede an outstanding one.
      for (const [name, entry] of Object.entries(opt.materials)) {
        updates.push({name, entry, isDefault, map: !isDefault && entry.texture ? texture(entry.texture) : Promise.resolve(null)});
      }
    }
    const maps = await Promise.all(updates.map(u => u.map));
    if (disposed || token !== generation) return false;
    updates.forEach(({name, entry, isDefault}, i) => byName.get(name).forEach(m => {
      if (isDefault) {const source = originals.get(m); m.map = source.map; m.color.copy(source.color);}
      else {m.map = maps[i]; m.color.set(entry.color);}
      m.needsUpdate = true;
    }));
    selection = next;
    return true;
  }
  return {
    apply, get selection() {return {...selection};},
    dispose() {
      if (disposed) return;
      disposed = true; ++generation;
      // The scene is normally discarded by the caller. Restore its original materials so
      // disposing a preview doesn't invalidate any material shared by another home.
      const reverse = new Map([...clones].map(([original, clone]) => [clone, original]));
      root.traverse(o => {if(o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(m => reverse.get(m) || m) : reverse.get(o.material) || o.material;});
      for (const m of clones.values()) m.dispose();
      for (const p of cache.values()) p.then(t => t.dispose()).catch(() => {});
      cache.clear();
    }
  };
}
