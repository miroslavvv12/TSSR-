// Saisie du code : un pavé de chiffres dans l'appli (rien ne passe par le clavier), ou un champ pour un code long.
import { h, montre, page, bouton, champ, icone } from './dom.js';
import { LONGUEUR_CODE } from '../securite/codes.js';

// valide(code) renvoie un message d'erreur, ou rien si l'écran suivant a pris la main.
export function ecranCode({ titre, texte, type, valide, retour, faceId, liens = [], attente = 0 }) {
  return type === 'long' ? codeLong({ titre, texte, valide, retour, faceId, liens, attente }) : pave({ titre, texte, valide, retour, faceId, liens, attente });
}

function decompte(alerte, secondes, fini) {
  const fin = Date.now() + secondes * 1000;
  const dit = () => {
    const r = Math.ceil((fin - Date.now()) / 1000);
    if (r <= 0) { clearInterval(t); alerte.textContent = ''; fini(); return; }
    alerte.textContent = `Trop de codes faux. Réessaie dans ${r >= 60 ? Math.ceil(r / 60) + ' min' : r + ' s'}.`;
  };
  const t = setInterval(() => alerte.isConnected ? dit() : clearInterval(t), 500);
  dit();
}

function pave({ titre, texte, valide, retour, faceId, liens, attente }) {
  let code = '', bloque = false;
  const points = Array.from({ length: LONGUEUR_CODE }, () => h('i', {}));
  const alerte = h('p', { class: 'erreur centre', role: 'alert' });
  const voyant = h('div', { class: 'points', role: 'img', 'aria-label': 'Aucun chiffre saisi' }, ...points);
  const montrePoints = () => { points.forEach((p, i) => p.classList.toggle('plein', i < code.length)); voyant.setAttribute('aria-label', `${code.length} chiffres sur ${LONGUEUR_CODE}`); };
  const gele = oui => { bloque = oui; touches.forEach(t => { t.disabled = oui; }); };
  async function tape(c) {
    if (bloque || code.length >= LONGUEUR_CODE) return;
    code += c; alerte.textContent = ''; montrePoints();
    if (code.length < LONGUEUR_CODE) return;
    const essai = code; gele(true); ecran.setAttribute('aria-busy', 'true');
    const r = await valide(essai).catch(e => { console.error(e); return 'Ça n\'a pas marché. Réessaie.'; });
    code = ''; montrePoints(); gele(false); ecran.removeAttribute('aria-busy');
    suite(r);
  }
  function suite(r) {
    if (!r) return;
    if (typeof r === 'string') { alerte.textContent = r; return; }
    gele(true); decompte(alerte, r.attente, () => gele(false));
  }
  const efface = () => { if (!bloque) { code = code.slice(0, -1); montrePoints(); } };
  const touche = c => h('button', { type: 'button', class: 'touche', onclick: () => tape(c) }, c);
  const touches = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(touche);
  const gauche = faceId ? h('button', { type: 'button', class: 'touche discrete', 'aria-label': 'Ouvrir avec Face ID', onclick: async () => suite(await faceId()) }, icone('visage')) : h('span', {});
  touches.push(touche('0'));
  const droite = h('button', { type: 'button', class: 'touche discrete', 'aria-label': 'Effacer le dernier chiffre', onclick: efface }, icone('efface'));
  const ecran = page({ titre, retour, classe: 'ecran-code' }, texte && h('p', { class: 'chapeau' }, texte), voyant, alerte,
    h('div', { class: 'pave' }, ...touches.slice(0, 9), gauche, touches[9], droite), ...liens);
  ecran.addEventListener('keydown', e => { if (/^\d$/.test(e.key)) tape(e.key); else if (e.key === 'Backspace') efface(); });
  montre(ecran);
  if (attente) suite({ attente });
  ecran.tabIndex = -1; ecran.focus({ preventScroll: true });
}

function codeLong({ titre, texte, valide, retour, faceId, liens, attente }) {
  const c = champ({ nom: 'Code', type: 'password', max: 128 });
  const va = bouton('Continuer', async () => suite(await valide(c.valeur)));
  function suite(r) {
    if (!r) return;
    c.saisie.value = '';
    if (typeof r === 'string') return c.dit(r);
    va.disabled = true; decompte(c.noeud.querySelector('.erreur'), r.attente, () => { va.disabled = false; });
  }
  c.saisie.addEventListener('keydown', e => { if (e.key === 'Enter') va.click(); });
  montre(page({ titre, retour, actions: [faceId && bouton('Ouvrir avec Face ID', async () => suite(await faceId()), { genre: 'discret' }), va].filter(Boolean) }, texte && h('p', { class: 'chapeau' }, texte), c.noeud, ...liens));
  if (attente) suite({ attente }); else c.saisie.focus();
}
