// Lien avec sw.js : fonctionnement sans réseau et mises à jour.
// Le navigateur n'accepte de lancer qu'un seul programme de ce genre, et un seul nom est autorisé ici.
const regle = window.trustedTypes?.createPolicy('muscu', { createScriptURL: u => { if (u === 'sw.js') return u; throw new TypeError('adresse refusée'); } });
let enregistrement = null;

export async function prepare() {
  if (!('serviceWorker' in navigator)) return;
  try { enregistrement = await navigator.serviceWorker.register(regle ? regle.createScriptURL('sw.js') : 'sw.js', { scope: './', updateViaCache: 'none' }); }
  catch { /* sans réseau au tout premier lancement : l'appli marche quand même */ }
}

function demande(service, question) {
  return new Promise((ok, non) => {
    const { port1, port2 } = new MessageChannel(), t = setTimeout(() => non(new Error('pas de réponse')), 8000);
    port1.onmessage = e => { clearTimeout(t); e.data.erreur ? non(new Error(e.data.erreur)) : ok(e.data); };
    service.postMessage(question, [port2]);
  });
}
const service = () => enregistrement && (enregistrement.waiting || enregistrement.active);

export async function etat() { const s = service(); return s ? demande(s, 'etat') : null; }
// Attend la fin d'un téléchargement commencé, une minute au plus : sinon l'écran dirait « aucune nouvelle version » pendant qu'elle arrive.
const arrive = s => new Promise(ok => { const t = setTimeout(ok, 60000); s.addEventListener('statechange', () => { if (s.state !== 'installing') { clearTimeout(t); ok(); } }); });
export async function cherche(enCours = () => {}) {
  if (enregistrement && navigator.onLine) await enregistrement.update().catch(() => {});
  if (enregistrement?.installing && enregistrement.active) { enCours(); await arrive(enregistrement.installing); }
  return etat();
}
export async function applique() { await demande(service(), 'applique'); location.reload(); }
export async function revient() {
  const s = enregistrement?.active || (await navigator.serviceWorker.getRegistration('./'))?.active;
  const r = s ? await demande(s, 'revient') : { impossible: true };
  if (!r.impossible) location.reload();
  return !r.impossible;
}
