// Construction des écrans. Un texte devient toujours du texte : jamais de HTML fabriqué à partir d'une saisie.
const SVG = 'http://www.w3.org/2000/svg';

// Une ligne ne commence jamais par « : », « ? » ou un guillemet fermant, et un nombre reste avec son unité.
const typo = t => t.replace(/« /g, '«\u00a0').replace(/ (?=[»:;!?%](?!\w))/g, '\u00a0').replace(/(\d h) (?=\d)/g, '$1\u00a0').replace(/(\d) (?=(?:kg|g|kcal|min|h|s|cm|cl|ml|€)(?![\wà-ÿ]))/g, '$1\u00a0');
export function h(balise, attributs = {}, ...enfants) {
  const e = document.createElement(balise);
  for (const [k, v] of Object.entries(attributs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) { if (typeof v !== 'function') throw new TypeError(k); e.addEventListener(k.slice(2), v); }
    else if (k === 'class') e.className = v;
    else if (k === 'valeur') e.value = v;
    else if (['style', 'srcdoc', 'href', 'src', 'action'].includes(k)) throw new TypeError('attribut refusé : ' + k);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.flat().filter(x => x !== null && x !== undefined && x !== false).map(x => typeof x === 'string' ? typo(x) : x));
  return e;
}

const TRAITS = {
  muscu: 'M3 9v6M6 6.5v11M18 6.5v11M21 9v6M6 12h12',
  calories: 'M5 11h14a7 7 0 0 1-14 0zM9 21h6M12 11V7m0 0c0-2.5 2-4 4.5-4C16.5 5.5 14.5 7 12 7z',
  progres: 'M4 20V4M4 20h16M8 16l4-5 3 3 5-7',
  reglages: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  course: 'M14.500 5.500a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600zM8 9.500l4-2 3 2 1 2.500 3 1M12 7.500l-1.500 5.500 3.500 2.500-.5 5.500M10.500 13l-2 3.500H4.500', velo: 'M5.700 20.200a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM18.300 20.200a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5.700 16.200l3.600-7.200h6.200l2.800 7.200M9.300 9l3 7.200 3.200-7.200-.9-3h2.700M7.500 6h3', lieu: 'M12 21c4-4.500 6.500-7.700 6.500-11a6.500 6.500 0 0 0-13 0c0 3.300 2.500 6.500 6.500 11zM12 12a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z', nuit: 'M19.500 14A8 8 0 0 1 10 4.500 8 8 0 1 0 19.500 14z', fichier: 'M6 3h8l4 4v14H6zM14 3v4h4M12 11v6M9.500 14.500L12 17l2.500-2.500',
  tourne: 'M4.5 12c0-2 3.4-3.6 7.5-3.6s7.5 1.6 7.5 3.6-3.4 3.6-7.5 3.600M14.5 13l-3 2.6 3 2.6', menu: 'M4 7h16M4 12h16M4 17h16', courses: 'M4 5h2l2 10h9l2-7H7M10 19.500v.1M16 19.500v.1', repas: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 1-3 3.5-3 6.500S15.5 13 17 13zM17 13v8', balance: 'M5 5h14v14H5zM9 9.500a4 4 0 0 1 6 0M12 11.500l1.5-2', epaule: 'M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM5 20v-4a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v4M9 16v4M15 16v4', chrono: 'M12 21a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM12 10v4l2.5 1.500M9.5 3h5', liste: 'M8 7h12M8 12h12M8 17h12M4 7v.1M4 12v.1M4 17v.1', copie: 'M9 9h11v11H9zM5 15H4V4h11v1', poubelle: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5',
  retour: 'M15 5l-7 7 7 7', suite: 'M9 5l7 7-7 7', efface: 'M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4',
  visage: 'M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M9 9v1.5M15 9v1.5M12 9v4h-1M9 15.5c1.8 1.4 4.2 1.4 6 0',
  hors: 'M4 4l16 16M8.5 15.5a5 5 0 0 1 7 0M5.5 12a10 10 0 0 1 4-2.3M14 9.5a10 10 0 0 1 4.5 2.5M12 19v.1M2.5 8.5A14 14 0 0 1 6 6.3M10.5 5a14 14 0 0 1 11 3.5',
  plus: 'M12 5v14M5 12h14', moins: 'M5 12h14', etoile: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 9.700l5.9-.8z', pause: 'M8 5v14M16 5v14', lecture: 'M7 4.5l12 7.5-12 7.5z', livre: 'M12 7c-2-1.600-4.700-2-8-2v13c3.300 0 6 .4 8 2 2-1.600 4.700-2 8-2V5c-3.300 0-6 .4-8 2zM12 7v13', lien: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1-1', calendrier: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', haut: 'M6 14l6-6 6 6', bas: 'M6 10l6 6 6-6', melange: 'M3 7h3.5c4 0 6 10 10.5 10H21M3 17h3.5c1.6 0 2.9-1.6 4-3.5M14 9.5c.9-1.5 1.9-2.5 3-2.5H21M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5', croix: 'M6 6l12 12M18 6L6 18', loupe: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.2 16.2L21 21', code: 'M4 6v12M8 6v12M11 6v12M15 6v12M17.5 6v12M20 6v12', partage: 'M12 15V4M8 7.5L12 3.5l4 4M6 11H5v9h14v-9h-1', crayon: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  attention: 'M12 4l9 16H3zM12 10v4.5M12 17.2v.1', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.600v.1', ok: 'M5 12.5l4.5 4.5L19 7.5', cadenas: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
};
export function icone(nom) {
  const s = document.createElementNS(SVG, 'svg'), p = document.createElementNS(SVG, 'path');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'icone' })) s.setAttribute(k, v);
  p.setAttribute('d', TRAITS[nom]);
  s.append(p);
  return s;
}

export const montre = noeud => { document.getElementById('appli').replaceChildren(noeud); window.scrollTo(0, 0); for (const b of noeud.querySelectorAll('.bande')) { const c = b.querySelector('[aria-checked=true], [aria-pressed=true]'); if (c && c.offsetLeft + c.offsetWidth > b.clientWidth) b.scrollLeft = c.offsetLeft - (b.clientWidth - c.offsetWidth) / 2; } noeud.querySelector('[data-depart]')?.focus({ preventScroll: true }); };

let compteur = 0;
// Écran : titre, contenu, puis les boutons en bas, à portée de pouce.
export function page({ titre, retour, actions = [], classe = '' }, ...contenu) {
  return h('main', { class: 'page ' + classe },
    h('header', { class: 'tete' }, retour && h('button', { class: 'rond', 'aria-label': 'Retour', onclick: retour }, icone('retour')), h('h1', { tabindex: '-1', 'data-depart': !retour }, titre)),
    h('div', { class: 'contenu' }, ...contenu),
    actions.length ? h('footer', { class: 'actions' }, ...actions) : null);
}

// Un bouton ne peut pas être lancé deux fois, et dit pourquoi si ça échoue.
export function bouton(nom, fait, { genre = 'principal', erreur } = {}) {
  const b = h('button', { class: 'bouton ' + genre, type: 'button' }, nom);
  b.addEventListener('click', async () => {
    if (b.getAttribute('aria-busy')) return;
    b.setAttribute('aria-busy', 'true');
    try { await fait(b); } catch (e) { console.error(e); (erreur || annonce)('Ça n\'a pas marché. Rien n\'a été modifié.'); } finally { b.removeAttribute('aria-busy'); }
  });
  return b;
}

export function champ({ nom, type = 'text', mode, unite, aide, valeur = '', complete = 'off', max = 60, lignes = 0 }) {
  const id = 'c' + (++compteur);
  const saisie = h(lignes ? 'textarea' : 'input', { id, ...(lignes ? { rows: lignes } : { type }), inputmode: mode, autocomplete: complete, autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: max, valeur, 'aria-describedby': id + 'e' });
  const alerte = h('p', { class: 'erreur', id: id + 'e', role: 'alert' });
  const noeud = h('div', { class: 'champ' }, h('label', { for: id }, nom), aide && h('p', { class: 'aide' }, aide),
    h('div', { class: 'saisie' }, saisie, unite && h('span', { class: 'unite' }, unite)), alerte);
  saisie.addEventListener('input', () => dit(''));
  const dit = t => { alerte.textContent = t; saisie.setAttribute('aria-invalid', t ? 'true' : 'false'); if (t) saisie.focus(); return false; };
  return { noeud, saisie, dit, get valeur() { return saisie.value; } };
}

export function choix({ nom, options, valeur, change }) {
  const id = 'g' + (++compteur);
  let actuel = valeur;
  const boutons = options.map(([v, t, d]) => h('button', { type: 'button', role: 'radio', class: 'option', 'aria-checked': String(v === valeur), onclick: () => {
    actuel = v; boutons.forEach((b, i) => b.setAttribute('aria-checked', String(options[i][0] === v))); alerte.textContent = ''; change?.(v);
  } }, t, d && h('small', {}, d)));
  const alerte = h('p', { class: 'erreur', role: 'alert' });
  const noeud = h('div', { class: 'champ' }, nom && h('p', { class: 'etiquette', id }, nom), h('div', { class: 'options', role: 'radiogroup', 'aria-labelledby': nom && id }, ...boutons), alerte);
  return { noeud, dit: t => { alerte.textContent = t; return false; }, get valeur() { return actuel; } };
}

// Message bref, lu aussi par VoiceOver.
export function annonce(t) {
  let z = document.getElementById('annonce');
  if (!z) z = h('div', { id: 'annonce', role: 'status' });
  // Une fenêtre ouverte passe devant tout le reste de la page : le message se met dedans.
  const hote = [...document.querySelectorAll('dialog[open]')].at(-1) || document.body; if (z.parentNode !== hote) hote.append(z);
  z.textContent = t; z.classList.add('vue');
  clearTimeout(z.fin); z.fin = setTimeout(() => z.classList.remove('vue'), 4500);
}

// Fenêtre du bas. Renvoie la valeur du bouton touché, ou null si elle est fermée.
export function feuille({ titre, texte, boutons = [['J\'ai compris', true]], danger = false }) {
  return new Promise(ok => {
    const d = h('dialog', { class: 'feuille', 'aria-label': titre });
    const ferme = d.ferme = v => { d.close(); d.remove(); ok(v); };
    d.append(h('h2', { tabindex: '-1', autofocus: true }, titre), ...[texte].flat().map(t => typeof t === 'string' ? h('p', {}, t) : t),
      h('div', { class: 'pile' }, ...boutons.map(([t, v], i) => h('button', { type: 'button', class: 'bouton ' + (i || v === null ? 'discret' : danger ? 'danger' : 'principal'), onclick: () => ferme(v) }, t))));
    d.addEventListener('cancel', e => { e.preventDefault(); ferme(null); });
    d.addEventListener('click', e => { if (e.target === d) ferme(null); });
    document.body.append(d); d.showModal();
  });
}

// Listes de réglages : une ligne qui ouvre un écran, ou une bascule oui / non.
export const ligne = ({ nom, detail, valeur, ouvre, rouge }) => h(ouvre ? 'button' : 'div', { ...(ouvre ? { type: 'button', onclick: ouvre } : {}), class: 'ligne' + (rouge ? ' rouge' : '') },
  h('span', { class: 'corps' }, nom, detail && h('small', {}, detail)), valeur && h('span', { class: 'valeur' }, valeur), ouvre && !rouge && icone('suite'));
export function bascule({ nom, detail, valeur, change }) {
  const b = h('button', { type: 'button', class: 'ligne', role: 'switch', 'aria-checked': String(valeur) }, h('span', { class: 'corps' }, nom, detail && h('small', {}, detail)), h('span', { class: 'bascule', 'aria-hidden': 'true' }));
  b.addEventListener('click', async () => {
    const v = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', String(v));
    try { if (await change(v) === false) b.setAttribute('aria-checked', String(!v)); } catch (e) { console.error(e); b.setAttribute('aria-checked', String(!v)); annonce('Ça n\'a pas marché. Rien n\'a été modifié.'); }
  });
  return b;
}
export const liste = (...lignes) => h('div', { class: 'liste' }, ...lignes);
export const section = (titre, ...contenu) => h('section', { class: 'section' }, titre && h('h2', {}, titre), ...contenu);
// Choix parmi plusieurs réponses, dans une fenêtre du bas.
export const choisis = (titre, options, actuel, texte = []) => feuille({ titre, texte: [...[texte].flat(), h('div', { class: 'pile', role: 'radiogroup', 'aria-label': titre }, ...options.map(([v, t, d]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === actuel), class: 'option grande', onclick: e => e.target.closest('dialog').ferme(v) }, t, d && h('small', {}, d))))], boutons: [['Annuler', null]] });
