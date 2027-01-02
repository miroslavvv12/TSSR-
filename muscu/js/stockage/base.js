// Accès à la base du téléphone (IndexedDB). Tout ce qui entre dans « documents » et « copies » est déjà chiffré.
const NOM = 'muscu-coffre', VERSION_BASE = 1;
let base = null;

const attend = r => new Promise((ok, non) => { r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });

export async function ouvre() {
  if (base) return base;
  const r = indexedDB.open(NOM, VERSION_BASE);
  r.onupgradeneeded = e => {
    if (e.oldVersion < 1) {
      r.result.createObjectStore('entete');
      r.result.createObjectStore('documents', { keyPath: 'id' });
      r.result.createObjectStore('copies', { autoIncrement: true });
    }
  };
  base = await attend(r);
  base.onversionchange = () => { base.close(); base = null; };
  base.onclose = () => { base = null; };
  return base;
}

export async function lit(magasin, cle) {
  return attend((await ouvre()).transaction(magasin).objectStore(magasin).get(cle));
}

export async function litTout(magasin) {
  const m = (await ouvre()).transaction(magasin).objectStore(magasin);
  const [valeurs, cles] = await Promise.all([attend(m.getAll()), attend(m.getAllKeys())]);
  return valeurs.map((v, i) => ({ cle: cles[i], valeur: v }));
}

// Tout passe, ou rien : « fait » reçoit les magasins et ne doit rien attendre d'autre que la base.
export async function ecrit(magasins, fait) {
  const b = await ouvre();
  return new Promise((ok, non) => {
    const t = b.transaction(magasins, 'readwrite', { durability: 'strict' });
    t.oncomplete = () => ok();
    t.onerror = t.onabort = () => non(t.error || new Error('écriture annulée'));
    try { fait(...magasins.map(m => t.objectStore(m))); } catch (e) { t.abort(); non(e); }
  });
}

export async function detruit() {
  if (base) { base.close(); base = null; }
  const r = indexedDB.deleteDatabase(NOM);
  await attend(r);
}
