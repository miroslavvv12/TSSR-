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

// Quand l'appli revient au premier plan, iOS a parfois coupé la connexion à la base : le premier accès échoue.
// On la rouvre, et on recommence une seule fois. Une vraie panne (plus de place, par exemple) n'est pas rejouée.
const COUPURES = ['InvalidStateError', 'UnknownError', 'AbortError'];
async function avecBase(f) {
  try { return await f(await ouvre()); }
  catch (e) { if (!COUPURES.includes(e?.name)) throw e; try { base?.close(); } catch { /* déjà fermée */ } base = null; return f(await ouvre()); }
}

export const lit = (magasin, cle) => avecBase(b => attend(b.transaction(magasin).objectStore(magasin).get(cle)));

export const litTout = magasin => avecBase(async b => {
  const m = b.transaction(magasin).objectStore(magasin), [valeurs, cles] = await Promise.all([attend(m.getAll()), attend(m.getAllKeys())]);
  return valeurs.map((v, i) => ({ cle: cles[i], valeur: v }));
});

// Tout passe, ou rien : « fait » reçoit les magasins et ne doit rien attendre d'autre que la base.
export const ecrit = (magasins, fait) => avecBase(b => new Promise((ok, non) => {
  const t = b.transaction(magasins, 'readwrite', { durability: 'strict' });
  t.oncomplete = () => ok();
  t.onerror = t.onabort = () => non(t.error || new Error('écriture annulée'));
  try { fait(...magasins.map(m => t.objectStore(m))); } catch (e) { non(e); t.abort(); }
}));

export async function detruit() {
  if (base) { base.close(); base = null; }
  const r = indexedDB.deleteDatabase(NOM);
  await attend(r);
}
