/* =====================================================================
   Le niveau administrateur, à l'écran : préparer un changement, le mener, le clore ; conduire un incident grave. Le moteur est dans 3f-administrateur.js.
   AdminPage(X) reçoit la même chose que MatinPage (5a-) : { S, P, vue, esc, tx, par, vg, ecrit, accueil, quitte, pose, finitA, arreteA, tab }.
   file() : la carte complète, à l'accueil. barre() : la même en court, dans la colonne d'une machine.
   ===================================================================== */
const AdminPage = X => {
const A = Admin, M = Matin, { esc, tx, par, vg, tab } = X, m = () => X.S.a, inc = () => m().g === 'incident', F = () => A.FICHE[m().g];
let ouvA = 0, arme = '', refus = null;
const heure = M.heure, alerte = (L, x = '') => `<div class="pm-al" role="alert">${svgI('alert')}<div>${L.map(r => `<p>${tx(r)}</p>`).join('')}${x}</div></div>`, det = (d, ic, t, h, ouvert) => `<details class="ci-notion" data-d="${d}"${ouvert ? ' open' : ''}><summary>${svgI(ic)}<span>${t}</span></summary>${h}</details>`;
const passe = L => `<ul class="pm-ev">${L.map(e => `<li data-k="${e.k}"><b>${heure(e.h)}</b><span>${tx(e.x)}</span></li>`).join('')}</ul>`;
const puces = (a, L, v) => `<div class="pm-qs">${L.map((x, i) => `<button class="chip" data-${a}="${i}" aria-pressed="${Array.isArray(v) ? v.includes(i) : v === i}">${tx(x)}</button>`).join('')}</div>`;
const texte = (k, l, d, n = 3) => `<label class="pm-l">${l}${d ? `<small>${tx(d)}</small>` : ''}<textarea class="castx" rows="${n}" data-t="${k}">${esc(m().rep[k] || '')}</textarea></label>`;
const pts = L => `<ul class="pm-pts">${L.map(x => `<li class="${x.ok ? 'ok' : ''}">${svgI(x.ok ? 'check' : 'info')}<span>${tx(x.n)}${x.d ? '<em> : déclaré par toi</em>' : x.ok ? '' : `<em> : pas trouvé dans ton texte.</em> <button class="link" data-adec="${esc(x.n)}">Je l'ai écrit autrement</button>`}</span></li>`).join('')}</ul>`;
const notion = () => { const n = F(); return `${n.p.map(x => `<p>${tx(x)}</p>`).join('')}<h3 class="pm-h4">Les mots à connaître</h3><dl>${n.mots.map(([a, b]) => `<dt>${tx(a)}</dt><dd>${tx(b)}</dd>`).join('')}</dl><p class="empty">${tx(n.but)} À savoir avant : ${tx(n.pre)}</p><p class="empty">${tx(window.SAVOIRS_TXT('pme', n.id))} Hors cours. Sources lues le ${n.lu} : ${n.sources.map(([a, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${tx(a)}</a>`).join(', ')}.</p>`; };
const copies = () => `<p class="empty">${inc() ? 'Une copie de chaque machine est faite chaque jour à midi. En remettre une efface tout ce qui a changé depuis.' : 'Les boutons « Annuler » des machines sont retirés : pour revenir en arrière, il faut une copie faite avant.'}</p><ul class="pm-cop">${Object.entries(M.COPIES).map(([id, [g, a, b]]) => { const c = m().cop[id]; return `<li><b>${id}</b><small>${c ? `copie ${c.j ? `d'${c.j}` : `de ${heure(c.h)}`}` : 'aucune copie'}</small>${inc() ? '' : `<button class="btn mini" data-acop="${id}">Copier, ${a} min</button>`}${c ? `<button class="btn mini" data-arem="${id}">${arme === id ? 'Confirmer' : `Remettre, ${b} min`}</button>` : ''}</li>`; }).join('')}</ul>${Object.entries(M.VRAIE).map(([g, x]) => `<p class="empty">${{ net: 'Routeurs et switchs', lin: 'SRV-WEB', dc: 'SRV-DC1' }[g]}. ${tx(x)}</p>`).join('')}`;
const NOMA = ['Question pour t\'orienter', 'Méthode', 'Réponse expliquée'], BA = ['Indice', 'Voir la méthode', 'Voir la réponse', 'Cacher'];
const aide = () => { const x = m(), L = inc() ? A.aideInc(x) : x.et === 0 ? A.aidePrep(x) : A.ch(x).aide(A.val(x)); return x.seul || x.et === 2 ? '' : `<div>${ouvA ? `<div class="hint texte"><b>${NOMA[ouvA - 1]}</b><br>${par(L[ouvA - 1])}</div>` : ''}<button class="link" data-aa>${BA[ouvA]}</button></div>`; };
const horloge = () => m().g === 'changement' && m().et === 0 ? '' : `<p class="pm-hor" role="timer" aria-label="Heure simulée"><b>${heure(m().h)}</b><small>heure simulée</small></p>`;
const ctl = () => m().ctl ? `<div class="pm-ctl"><p class="pm-st">Essai de ${heure(m().ctl.h)}</p><ul class="pm-pts">${m().ctl.L.map(x => `<li class="${x.ok ? 'ok' : ''}">${svgI(x.ok ? 'check' : 'x')}<span>${tx(x.n)}</span></li>`).join('')}</ul></div>` : '';
const appels = () => { const L = m().ev.filter(e => e.k === 'appel' && m().h - e.h <= 30 && (!inc() || m().re == null)).slice(-1); return L.length ? alerte(L.map(e => `${heure(e.h)} : ${e.x}`)) : ''; };
const etapes = () => `<ol class="pm-or">${m().or.map(i => `<li><span>${tx(A.ch(m()).E[i])}</span></li>`).join('')}</ol>`;
const limites = () => `<p class="pm-avis">${svgI('clock')}<span>Fin de la fenêtre : ${heure(m().fin)}. ${m().h0 + A.DECIDE < m().fin ? `À ${heure(m().h0 + A.DECIDE)}, si ça ne marche pas, tu reviens en arrière.` : 'Si ça ne marche pas d\'ici là, tu reviens en arrière avant.'}</span></p>`;
const suivant = () => m().re != null ? 'Dis à tout le monde que c\'est fini.' : `Prochain message attendu avant ${heure(A.du(m()))}.`;

/* ---------- Préparer ---------- */
function prepare() {
  const x = m(), s = A.ch(x);
  return `<blockquote class="pm-msg">${par(s.dem(A.val(x)))}</blockquote>${det('n', 'book', x.seul ? 'La notion' : 'À lire d\'abord : la notion', notion())}
   ${det('ag', 'cal', 'L\'agenda et les règles de l\'entreprise', `${tab(A.AGENDA)}${s.note ? `<p><b>Cette semaine.</b> ${tx(s.note)}</p>` : ''}<ul>${A.REGLE.map(r => `<li>${tx(r)}</li>`).join('')}</ul>`, 1)}
   <h3 class="pm-h4">1. Qui sera coupé pendant l'intervention ?</h3>${puces('im', A.SERVICES, x.im)}
   <h3 class="pm-h4">2. Quand intervenir ?</h3>${puces('cr', A.CRENEAUX.map(c => c[0]), x.cr)}
   <h3 class="pm-h4">3. Dans quel ordre ?</h3><ol class="pm-or">${x.or.map((e, i) => `<li><span>${tx(s.E[e])}</span><button class="btn mini" data-mv="${i}:-1" aria-label="Monter : ${esc(s.E[e])}"${i ? '' : ' disabled'}>${svgI('up')}</button><button class="btn mini" data-mv="${i}:1" aria-label="Descendre : ${esc(s.E[e])}"${i < x.or.length - 1 ? '' : ' disabled'}>${svgI('down')}</button></li>`).join('')}</ol>
   <h3 class="pm-h4">4. Prévenir et prévoir</h3>${texte('an', 'L\'annonce aux personnes touchées', 'Quand, quoi, combien de temps.')}${texte('ra', 'Ton retour en arrière', 'Ce que tu remets, à quel moment tu décides, qui tu préviens.')}
   ${x.al && x.al.length ? `<div class="pm-qr"><b>Alice Morel</b><p>Je ne peux pas encore accepter.</p>${x.al.map(([a, b]) => `<p><b>${tx(a)}.</b> ${tx(b)}</p>`).join('')}</div>${x.al.some(d => /annonce|retour/.test(d[0])) ? pts([...A.points(A.annonce(x), x.rep.an, x.d), ...A.points(A.RETOUR, x.rep.ra, x.d)]) : ''}` : ''}
   ${refus ? alerte(refus, '<button class="btn mini" data-aremet>Remettre l\'entreprise comme avant</button>') : ''}${aide()}
   <p class="empty">Tu peux ouvrir les machines pour regarder. Ne change rien avant l'accord d'Alice.</p><div class="actions"><button class="btn primary" data-asou>Envoyer à Alice</button>${stop()}</div>`;
}
const stop = () => `<button class="btn" data-astop>${arme === 'stop' ? 'Confirmer : abandonner' : 'Abandonner'}</button>`;
/* ---------- Intervenir ---------- */
function intervient() {
  const x = m();
  return `<p>Alice : « C'est bon pour moi, vas-y. Je reste joignable. » Un test prend ${M.COUT.t} min, un changement ${M.COUT.m} min. Lire et réfléchir ne coûte rien.</p>${limites()}${appels()}<h3 class="pm-h4">Ton plan</h3>${etapes()}
   ${det('mc', 'redo', 'Copies et retour en arrière', copies(), !Object.keys(x.cop).length)}${det('de', 'doc', 'Rappel de la demande', `<p>${par(A.ch(x).dem(A.val(x)))}</p>`)}${det('me', 'clock', 'Ce qui s\'est passé', passe(x.ev.slice().reverse()))}
   ${ctl()}${refus ? alerte(refus) : ''}${aide()}<div class="actions"><button class="btn" data-ctl>Essayer le résultat attendu, ${M.COUT.t + 1} min</button><button class="btn primary" data-afin>Terminer l'intervention</button>${stop()}</div>`;
}
/* ---------- Clore ---------- */
function clore() {
  const x = m(), f = x.re === 'fait';
  return `<div class="ci-done">${svgI('check')}${f ? 'Le changement est en place.' : 'L\'entreprise est comme avant. Le changement est reporté.'}</div>
   <h3 class="pm-h4">Quelles lignes de la documentation faut-il corriger ?</h3><p class="empty">Aucune, si rien n'a changé.</p>${puces('dl', A.LIGNES, x.doc)}
   ${texte('fi', 'Le message de fin aux personnes touchées')}${texte('c', 'Le compte rendu dans l\'historique', f ? 'Ce que tu as changé, comment tu as vérifié, comment revenir en arrière.' : 'Ce qui a bloqué, le retour en arrière, comment tu as vérifié, la suite.', 4)}
   ${x.ver ? pts([...A.points(A.FINI, x.rep.fi, x.d), ...A.points(A.crPts(x), x.rep.c, x.d)]) : ''}<div class="actions"><button class="btn primary" data-aclos>${x.ver ? 'Clore le changement' : 'Relire et clore'}</button></div>`;
}
/* ---------- L'incident grave ---------- */
const tri = (q, L, v) => `<div class="pm-tri" role="group" aria-label="${q}"><span>${q}</span>${L.map(([n, d], i) => `<button class="chip" data-gr="${q[0]}:${i}" aria-pressed="${v === i}" title="${esc(d)}">${tx(n)}</button>`).join('')}</div>`;
function conduit() {
  const x = m(), k = x.re != null ? 'fin' : x.com.length ? 'point' : 'deb';
  return `${x.re != null ? `<div class="ci-done">${svgI('check')}Tout le monde peut de nouveau travailler, depuis ${heure(x.re)}.</div>` : `<p>${tx(x.ev[0].x)}</p>`}${appels()}
   ${det('n', 'book', x.seul ? 'La notion' : 'À lire d\'abord : la notion', notion())}
   <h3 class="pm-h4">À quel point est-ce grave ?</h3>${tri('Impact', M.IMPACT, x.i)}${tri('Urgence', M.URGENCE, x.u)}${x.i != null && x.u != null ? `<p class="empty">Priorité P${M.prio(x.i, x.u)}.</p>` : ''}
   <h3 class="pm-h4">Prévenir tout le monde</h3><p class="empty">${tx(suivant())} Un message prend 3 min.</p>${x.com.length ? `<ul class="pm-ev">${x.com.map(c => `<li data-k="${c.ok ? 'ok' : ''}"><b>${heure(c.h)}</b><span>${par(c.x)}${c.ok ? '' : `<em> Il manquait : ${tx(c.non.join(', '))}.</em>`}</span></li>`).join('')}</ul>` : ''}${k === 'fin' && x.com.some(c => c.k === 'fin') ? '' : `${texte('ms', A.COM[k].t, k === 'fin' ? 'Ça remarche, et quoi faire en cas de problème.' : k === 'deb' ? 'Ce qui ne marche pas, que tu t\'en occupes, et l\'heure du prochain message.' : 'Où tu en es, et l\'heure du prochain message.')}<button class="btn mini" data-ams>Envoyer à tout le monde</button>`}
   <h3 class="pm-h4">Rétablir</h3><p>Ouvre les machines, à droite. Un test prend ${M.COUT.t} min, un changement ${M.COUT.m} min. L'onglet Historique dit ce qui a changé hier.</p>
   ${det('mc', 'redo', 'Copies et retour en arrière', copies())}${det('me', 'clock', 'Ce qui s\'est passé', passe(x.ev.slice().reverse()))}
   ${refus ? alerte(refus) : ''}${aide()}<div class="actions"><button class="btn${x.re != null ? ' primary' : ''}" data-aclot${x.re == null ? ' disabled' : ''}>Fin de l'incident</button>${stop()}</div>`;
}
const retour = () => `<div class="ci-done">${svgI('check')}Incident terminé. Reste à en tirer une leçon.</div><h3 class="pm-h4">Ce qui s'est passé, heure par heure</h3>${passe(m().ev)}
   ${texte('c', 'La cause, et ce qui a permis de rétablir', 'Des faits : quelle machine, quel réglage.')}${texte('a', 'Ce qu\'on change pour que ça n\'arrive plus', 'Une action précise. Cherche ce qui a permis l\'erreur, pas un coupable.')}${m().ver ? pts(A.bilP(m())) : ''}<div class="actions"><button class="btn primary" data-aclos>${m().ver ? 'Clore l\'incident' : 'Relire et clore'}</button></div>`;

const PH = ['Préparer', 'Intervenir', 'Clore'];
function file() {
  const x = m(), t = inc() ? 'Tout est arrêté' : A.ch(x).t;
  return `<div class="card pm-matin pm-admin" data-afile><header><div><span class="eyebrow">${inc() ? 'Incident grave' : `Changement, étape ${x.et + 1} sur 3 : ${PH[x.et].toLowerCase()}`}${x.seul ? ', sans aide' : ''}</span><h2 class="q">${tx(t)}</h2></div>${horloge()}</header>${inc() ? x.et === 2 ? retour() : conduit() : [prepare, intervient, clore][x.et]()}</div>`;
}
/* ---------- En court, dans la colonne d'une machine ---------- */
const barre = () => `<div class="pm-mb" data-ab>${barreIn()}</div>`;
function barreIn() {
  const x = m(); if (inc()) return `<p><b>${heure(x.h)}</b><span>${x.re != null ? 'tout remarche' : 'toujours coupé'}</span></p>${appels()}<p class="empty">${tx(x.et === 2 ? 'Reste à écrire le bilan.' : suivant())}</p><button class="btn mini" data-af>Messages et copies</button>`;
  if (x.et === 0) return `<p>Tu prépares un changement : regarde, mais ne change rien encore.</p><button class="btn mini" data-af>Revenir à ma préparation</button>`;
  return x.et === 2 ? `<p>L'intervention est terminée.</p><button class="btn mini" data-af>Clore le changement</button>` : `<p><b>${heure(x.h)}</b><span>fin à ${heure(x.fin)}</span></p>${appels()}${etapes()}${ctl()}<button class="btn mini" data-ctl>Essayer le résultat, ${M.COUT.t + 1} min</button><button class="btn mini" data-af>Plan et copies</button>`;
}

/* ---------- Le bilan ---------- */
function bilan(f) {
  const g = A.FICHE[f.g], s = f.g === 'incident' ? A.IN[f.s] : A.CH[f.s], v = f.g === 'incident' ? null : s.V[f.v], d = L => `<div><ul>${L.map(c => `<li data-n="${c.p >= c.m ? 'plein' : c.p ? 'part' : 'nul'}"><b>${tx(c.n)}</b><i>${vg(c.p)} / ${c.m}</i><span>${tx(c.x)}</span></li>`).join('')}</ul></div>`, n = Math.ceil(f.no.L.length / 2);
  return `<div class="card pm-fin"><div class="ci-done">${svgI('check')}${f.g === 'incident' ? 'Incident clos' : f.re === 'fait' ? 'Changement clos' : 'Changement reporté proprement'}. ${tx(f.txt)}</div>${f.g === 'incident' ? `<h3>Ce qui s'était passé</h3><p>${tx(s.cause)}</p>` : ''}
   <h3>Ta note : ${vg(f.no.n)} sur 20</h3><div class="pm-note">${d(f.no.L.slice(0, n))}${d(f.no.L.slice(n))}</div>${f.no.n < 10 ? '<p class="empty">Une note sous 10 sur 20 : dans tes compétences, cela compte comme « guidé ».</p>' : ''}
   <h3>Ton texte et un modèle</h3><div class="pm-cmp"><dl class="pm-cr"><dt>${f.g === 'incident' ? 'Cause et rétablissement' : 'Compte rendu'}</dt><dd>${par(f.rep.c || '')}</dd>${f.rep.a ? `<dt>Pour que ça n'arrive plus</dt><dd>${par(f.rep.a)}</dd>` : ''}</dl><dl class="pm-cr mod">${f.g === 'incident' ? `<dt>Cause et rétablissement</dt><dd>${tx(s.cause)} ${tx(s.fait)}</dd><dt>Pour que ça n'arrive plus</dt><dd>Un changement se prépare, se fait relire et se teste avant de partir. Une alerte de supervision aurait prévenu dès la veille au soir.</dd>` : `<dt>Fait</dt><dd>${tx(s.fait(v))}</dd><dt>Pourquoi</dt><dd>Pour ${tx(s.pourquoi)}.</dd><dt>Vérifié</dt><dd>Depuis le siège et l'agence, tout ce qui était attendu répond.</dd><dt>Retour en arrière</dt><dd>Remettre les copies faites avant l'intervention.</dd>`}</dl></div><p class="empty">L'appli cherche des mots, elle ne juge pas ton style : compare toi-même.</p>
   ${det('fe', 'clock', 'Le déroulé', passe(f.ev))}${X.brouillon(f)}<h3>À retenir</h3><ul>${g.retenir.map(x => `<li>${tx(x)}</li>`).join('')}</ul><h3>Le piège classique</h3><p>${tx(s.piege || g.piege)}</p><h3>Dans une vraie entreprise</h3><p>${tx(s.vrai || g.vrai)}</p>${f.g === 'changement' && f.re === 'fait' ? '<p class="empty">Pour que les autres tickets restent justes, la simulation remet ensuite l\'entreprise dans sa configuration habituelle.</p>' : ''}
   <div class="actions"><button class="btn primary" data-admin="${f.g}:1">${f.g === 'incident' ? 'Un autre incident' : 'Un autre changement'}, sans aide</button><button class="btn" data-ok>Terminé</button></div></div>`;
}
const CARTE = { changement: 'Trois changements à préparer, à faire accepter, puis à mener dans une fenêtre de temps. Tu choisis le moment, l\'ordre, et comment revenir en arrière.', incident: 'Toute l\'entreprise appelle en même temps. Tu préviens, tu rétablis, puis tu écris le bilan. Trois causes possibles.' };
const cartes = () => `<div class="pm-tks">${Object.values(A.FICHE).map(g => { const L = X.S.f[g.id] || [], n = L.length, d = L[n - 1]; return `<div class="card pm-tk"><span class="eyebrow">Environ ${g.min} min${n ? ` · réussi ${n} fois · dernière note : ${vg(d.n)} sur 20` : ''}</span><h3>${tx(g.t)}</h3><p>${tx(CARTE[g.id])}</p><div class="actions">${n ? `<button class="btn primary" data-admin="${g.id}:1">Un autre, sans aide</button><button class="btn" data-admin="${g.id}:">Avec aide</button>` : `<button class="btn primary" data-admin="${g.id}:">Commencer</button>`}</div></div>`; }).join('')}</div>`;

/* ---------- Les gestes ---------- */
/* Après chaque geste : le temps a passé, quelqu'un appelle. Le texte en cours de frappe ne bouge pas. */
function apres() {
  if (!m()) return; A.regarde(X.P, m()).forEach(x => toast(typo(x))); document.querySelectorAll('[data-ab]').forEach(e => { e.innerHTML = barreIn(); prises(e); });
  const e = document.querySelector('#pmPick [data-afile]'); if (e && !e.contains(document.activeElement)) { const D = [...e.querySelectorAll('details[open]')].map(d => d.dataset.d); e.outerHTML = file(); const n = document.querySelector('#pmPick [data-afile]'); n.querySelectorAll('details').forEach(d => { d.open = D.includes(d.dataset.d); }); cable(n); }
}
const essaie = () => { A.essaie(X.P, m()); apres(); X.ecrit(); };
function prises(B) { B.querySelectorAll('[data-af]').forEach(b => { b.onclick = () => { X.quitte(); X.accueil(); vHaut(); }; }); if (B.dataset.ab != null || B.querySelector('[data-ab]')) B.querySelectorAll('[data-ctl]').forEach(b => { b.onclick = () => { essaie(); const e = [...document.querySelectorAll('[data-ab] [data-ctl]')].find(x => x.getClientRects().length); if (e) e.focus({ preventScroll: true }); }; }); }
function cable(B) {
  const x = m(), tous = (s, f) => B.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); }), refait = foc => { apres(); X.ecrit(); X.accueil(); const e = foc && document.querySelector(foc); if (e) e.focus({ preventScroll: true }); }, bascule = (L, i) => { const k = L.indexOf(i); if (k < 0) L.push(i); else L.splice(k, 1); };
  B.querySelectorAll('[data-t]').forEach(b => { b.oninput = () => { x.rep[b.dataset.t] = b.value; X.note(); }; }); const court = k => { if (Tickets.assez(x.rep[k])) return false; toast('Écris au moins une phrase.'); const e = B.querySelector(`[data-t="${k}"]`); if (e) e.focus(); return true; };
  tous('[data-im]', b => { bascule(x.im, +b.dataset.im); refait(`[data-im="${b.dataset.im}"]`); }); tous('[data-cr]', b => { x.cr = +b.dataset.cr; refait(`[data-cr="${b.dataset.cr}"]`); }); tous('[data-dl]', b => { bascule(x.doc, +b.dataset.dl); refait(`[data-dl="${b.dataset.dl}"]`); });
  tous('[data-mv]', b => { const [i, d] = b.dataset.mv.split(':').map(Number), j = i + d; [x.or[i], x.or[j]] = [x.or[j], x.or[i]]; refait(`[data-mv="${j}:${d}"]:not(:disabled),[data-mv="${j}:${-d}"]`); });
  tous('[data-adec]', b => { x.d[b.dataset.adec] = 1; if (x.al) x.al = x.et === 0 ? A.defauts(x) : x.al; refait('[data-asou],[data-aclos]'); });
  tous('[data-asou]', () => { if (court('an') || court('ra')) return; Journal.suit(X.P, x.hors); const z = Journal.restes(X.P, x); if (z.length) { refus = ['Tu as déjà changé quelque chose, avant l\'accord d\'Alice :', z.slice(0, 4).join(', ') + '.']; return refait('[data-aremet]'); } refus = null; const ok = A.soumet(X.P, x); if (ok) ouvA = 0; refait(ok ? '[data-acop]' : '[data-asou]'); if (ok) { vHaut(); toast('Alice accepte ton plan.'); } });
  tous('[data-aremet]', () => { refus = null; X.remetA(); refait('[data-asou]'); });
  tous('[data-aa]', () => { ouvA = (ouvA + 1) % 4; if (ouvA) { x.am = Math.max(x.am, ouvA === 3 ? 2 : 1); AIDE('pme', F().id, x.s); } refait('[data-aa]'); });
  tous('[data-acop]', b => { M.copie(X.P, x, b.dataset.acop); toast(`Copie de ${b.dataset.acop} faite.`); refait(`[data-acop="${b.dataset.acop}"]`); });
  tous('[data-arem]', b => { const id = b.dataset.arem; if (arme !== id) return sur(id); arme = ''; M.remet(X.P, x, id); X.pose(); toast(`${id} est remis d'après sa copie.`); refait(`[data-arem="${id}"]`); });
  tous('[data-ctl]', () => { A.essaie(X.P, x); refait('[data-ctl]'); }); tous('[data-astop]', () => { if (arme !== 'stop') return sur('stop'); arme = ''; X.arreteA(); });
  tous('[data-afin]', () => { const r = A.arrete(X.P, x); if (!r.ok) { refus = ['Tu ne peux pas partir comme ça : ni le nouveau réglage ni l\'ancien ne sont complets. Finis, ou remets tes copies.', ...r.L.filter(l => !l.ok).map(l => `Pas encore : ${l.n}.`), ...r.grave]; return refait('[data-afin]'); } refus = null; refait('[data-dl]'); vHaut(); });
  tous('[data-gr]', b => { const [q, i] = b.dataset.gr.split(':'); x[q === 'I' ? 'i' : 'u'] = +i; refait(`[data-gr="${b.dataset.gr}"]`); });
  tous('[data-ams]', () => { if (court('ms')) return; A.envoie(X.P, x, x.rep.ms); x.rep.ms = ''; refait('[data-t="ms"],[data-aclot]'); });
  tous('[data-aclot]', () => { const r = A.clot(X.P, x); refus = r.ok ? null : r.grave; refait(r.ok ? '[data-t="c"]' : '[data-ams],[data-aclot]'); if (r.ok) vHaut(); });
  tous('[data-aclos]', () => { if (inc() ? court('c') || court('a') : court('fi') || court('c')) return; const P = inc() ? A.bilP(x) : [...A.points(A.FINI, x.rep.fi, x.d), ...A.points(A.crPts(x), x.rep.c, x.d)]; if (!x.ver && P.some(y => !y.ok)) { x.ver = 1; toast('Il manque peut-être quelque chose : regarde la liste.'); return refait('[data-aclos]'); } X.finitA(); });
}
function sur(k) { arme = k; X.accueil(); const e = document.querySelector(k === 'stop' ? '[data-astop]' : `[data-arem="${k}"]`); if (e) e.focus({ preventScroll: true }); setTimeout(() => { if (arme === k) { arme = ''; if (m() && !X.vue) { const f = document.activeElement; if (!f || !/TEXTAREA|INPUT/.test(f.tagName)) X.accueil(); } } }, 5000); }
const neuf = () => { ouvA = 0; arme = ''; refus = null; };
return { barre, file, cable, prises, apres, bilan, cartes, neuf };
};
