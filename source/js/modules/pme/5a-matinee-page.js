/* =====================================================================
   La matinée au support, à l'écran : la file des tickets, l'horloge, les copies, le bilan. Le moteur est dans 3d-matinee.js.
   MatinPage(X) reçoit de 5-page.js ce dont elle a besoin : { S, P (lus à chaque fois), pose(p) change l'entreprise, ecrit, note, accueil, va, quitte, vue, esc, tx, par, vg, ouvreTicket }.
   file() : la carte complète, à l'accueil. barre() : la même en court, en haut de la colonne d'une machine. cable(B) branche les boutons des deux.
   ===================================================================== */
const MatinPage = X => {
const M = Matin, K = Tickets, G = PME.GENS, { esc, tx, par, vg } = X, m = () => X.S.m;
let ouvA = 0, arme = '', refus = null;
const reste = t => { const p = M.jugee(t); if (p == null || t.re != null) return ''; const n = M.limite(t, p) - m().h; return n >= 0 ? `reste ${M.duree(n)}` : `dépassé de ${M.duree(-n)}`; };
const etat = t => t.fh != null ? `fermé à ${M.heure(t.fh)}` : t.re != null ? `remarche depuis ${M.heure(t.re)}, reste à finir` : reste(t);
const puce = t => { const p = M.jugee(t); return `<i class="pm-p" data-p="${p || 0}">${p ? 'P' + p : 'À trier'}</i>`; }, la = () => m().T.map((t, k) => k).filter(k => m().T[k].la);
const casses = () => m().inc.filter(i => i.fin == null);
const appels = () => casses().length ? `<div class="pm-al" role="alert">${svgI('alert')}<div>${casses().map(i => `<p><b>${M.heure(i.h)}</b> ${tx(i.x)}</p>`).join('')}<p>Ce n'était pas dans tes tickets. Regarde ce qui vient de changer.</p></div></div>` : '';

/* ---------- En court, dans la colonne d'une machine ---------- */
const barre = () => `<div class="pm-mb" data-mb>${barreIn()}</div>`;
const barreIn = () => `<p><b>${M.heure(m().h)}</b><span>${m().T.filter(t => t.fh != null).length} ticket${m().T.filter(t => t.fh != null).length > 1 ? 's' : ''} fermé${m().T.filter(t => t.fh != null).length > 1 ? 's' : ''} sur 3</span></p>${la().map(k => { const t = m().T[k]; return `<button data-mk="${k}" aria-pressed="${m().k === k}"${t.fh != null ? ' disabled' : ''}>${puce(t)}<span><b>${esc(K.prenom(t.w))}</b><small>${tx(etat(t) || 'priorité à fixer')}</small></span></button>`; }).join('')}${appels()}<button class="btn mini" data-mf>File des tickets et copies</button>`;

/* ---------- En entier, à l'accueil ---------- */
const choixDe = (k, q, L, v) => `<div class="pm-tri" role="group" aria-label="${q}"><span>${q}</span>${L.map(([n, d], i) => `<button class="chip" data-tri="${k}:${q[0]}:${i}" aria-pressed="${v === i}" title="${esc(d)}">${tx(n)}</button>`).join('')}</div>`;
function ligne(k) {
  const t = m().T[k], T = K.get(t.id), p = M.jugee(t), q = M.de(m(), k).qi, act = m().k === k, fini = t.fh != null;
  return `<li class="pm-lt" data-l="${k}"${act ? ' data-act' : ''}${fini ? ' data-fini' : ''}><div class="pm-lh">${puce(t)}<b>${esc(G[t.w].n)}</b><small>arrivé à ${M.heure(t.arr)}${etat(t) ? ', ' + tx(etat(t)) : ''}</small></div>${fini ? '' : `<blockquote class="pm-msg">${par(t.msg)}</blockquote>
   <div class="pm-qs">${t.q[q] ? `<div class="pm-qr"><b>${tx(T.questions[q][0])}</b><p>${tx(t.q[q])}</p></div>` : `<button class="chip" data-tou="${k}">${tx(T.questions[q][0])}</button>`}${t.pq ? `<div class="pm-qr"><b>Qu'est-ce qui presse ? Avez-vous une autre solution ?</b><p>${tx(t.pq)}</p></div>` : `<button class="chip" data-pre="${k}">Qu'est-ce qui presse ? Avez-vous une autre solution ?</button>`}</div>
   ${choixDe(k, 'Impact', M.IMPACT, t.im)}${choixDe(k, 'Urgence', M.URGENCE, t.ur)}
   <div class="actions">${act ? '<button class="btn" data-vf>Voir sa fiche</button>' : `<button class="btn primary" data-mk="${k}"${p == null ? ' disabled' : ''}>${m().pris.some(x => x.k === k) ? 'Reprendre ce ticket' : 'Prendre ce ticket'}</button>`}<span class="empty">${p == null ? 'Choisis d\'abord l\'impact et l\'urgence.' : `Priorité P${p} : ça doit remarcher avant ${M.heure(M.limite(t, p))}.`}</span></div>`}</li>`;
}
const tableau = () => `<div class="nl-tw"><table class="pm-t pm-pr"><tr><th>Impact</th>${M.URGENCE.map(x => `<th>${tx(x[0])}</th>`).join('')}</tr>${M.IMPACT.map((x, i) => `<tr><td data-l="Impact"><b>${tx(x[0])}</b></td>${M.URGENCE.map((u, j) => `<td data-l="${esc(u[0])}">P${M.PRIO[i][j]}</td>`).join('')}</tr>`).join('')}</table></div>`;
const regles = () => `${tableau()}<ul>${[...M.IMPACT, ...M.URGENCE].map(([a, b]) => `<li><b>${tx(a)}</b> : ${tx(b)}.</li>`).join('')}<li>Délais : ${Object.entries(M.DELAI).map(([p, n]) => `P${p}, ${M.duree(n)}`).join(' ; ')}. Ils comptent depuis l'arrivée du ticket jusqu'à ce que ça remarche.</li></ul>`;
const notion = () => { const n = M.NOTION; return `${n.p.map(x => `<p>${tx(x)}</p>`).join('')}<h3 class="pm-h4">Les mots à connaître</h3><dl>${n.mots.map(([a, b]) => `<dt>${tx(a)}</dt><dd>${tx(b)}</dd>`).join('')}</dl><p class="empty">${tx(n.but)} À savoir avant : ${tx(n.pre)}</p><p class="empty">${tx(window.SAVOIRS_TXT('pme', M.id))} Hors cours. Sources lues le ${n.lu} : ${n.sources.map(([a, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${tx(a)}</a>`).join(', ')}.</p>`; };
const copies = () => `<p class="empty">Pendant la matinée, les boutons « Annuler » des machines sont retirés : en vrai, ils n'existent pas. Pour revenir en arrière, il faut une copie faite avant.</p><ul class="pm-cop">${Object.entries(M.COPIES).map(([id, [g, a, b]]) => { const c = m().cop[id]; return `<li><b>${id}</b><small>${c ? `copie de ${M.heure(c.h)}` : 'aucune copie'}</small><button class="btn mini" data-cop="${id}">Copier, ${a} min</button>${c ? `<button class="btn mini" data-rem="${id}">${arme === id ? 'Confirmer' : `Remettre, ${b} min`}</button>` : ''}</li>`; }).join('')}</ul>${Object.entries(M.VRAIE).map(([g, x]) => `<p class="empty">${{ net: 'Routeurs et switchs', lin: 'SRV-WEB', dc: 'SRV-DC1' }[g]}. ${tx(x)}</p>`).join('')}`;
const passe = L => `<ul class="pm-ev">${L.map(e => `<li data-k="${e.k}"><b>${M.heure(e.h)}</b><span>${tx(e.x)}</span></li>`).join('')}</ul>`;
const NOMA = ['Question pour t\'orienter', 'Méthode', 'Réponse expliquée'], BA = ['Par quoi commencer ? Un indice', 'Voir la méthode', 'Voir la réponse', 'Cacher'];
function file() {
  const x = m(), s = M.S[x.s], tous = x.T.every(t => t.fh != null), nf = x.T.filter(t => !t.la).length;
  return `<div class="card pm-matin" data-mfile><header><div><span class="eyebrow">Une matinée au support${x.seul ? ', sans aide' : ''}</span><h2 class="q">${tx(s.t)}</h2></div><p class="pm-hor" role="timer" aria-label="Heure simulée"><b>${M.heure(x.h)}</b><small>heure simulée</small></p></header>
   <p>Fixe la priorité de chaque ticket, puis choisis par lequel commencer. Tu peux changer de ticket quand tu veux. Une question ou un test prend ${M.COUT.t} min, un changement ${M.COUT.m} min. Lire et réfléchir ne coûte rien.</p>
   ${s.elec ? `<p class="pm-avis">${svgI('info')}<span>${x.el ? 'L\'électricien est passé.' : `À savoir : à ${M.heure(s.elec)}, l'électricien coupe une minute l'armoire réseau du siège. R-SIEGE et SW-SIEGE vont redémarrer. Les serveurs sont sur onduleur (une batterie) : eux restent allumés.`}</span></p>` : ''}
   ${appels()}<ol class="pm-lts">${la().map(ligne).join('')}</ol>${nf ? `<p class="empty">La matinée ne fait que commencer : d'autres tickets peuvent arriver.</p>` : ''}
   ${x.seul || tous ? '' : `<div>${ouvA ? `<div class="hint texte"><b>${NOMA[ouvA - 1]}</b><br>${tx(M.aide(x, ouvA))}</div>` : ''}<button class="link" data-ma>${BA[ouvA]}</button></div>`}
   ${refus ? `<div class="pm-al" role="alert">${svgI('alert')}<div>${refus.map(r => `<p>${tx(r)}</p>`).join('')}</div></div>` : ''}
   <details class="ci-notion" data-d="mr"${x.pris.length ? '' : ' open'}><summary>${svgI('list')}<span>Le tableau des priorités et les délais</span></summary>${regles()}</details>
   <details class="ci-notion" data-d="mn"><summary>${svgI('book')}<span>La notion : impact, urgence, priorité</span></summary>${notion()}</details>
   <details class="ci-notion" data-d="mc"><summary>${svgI('redo')}<span>Copies et retour en arrière</span></summary>${copies()}</details>
   <details class="ci-notion" data-d="me"><summary>${svgI('clock')}<span>Ce qui s'est passé ce matin</span></summary>${passe(x.ev.slice().reverse())}</details>
   <div class="actions"><button class="btn${tous ? ' primary' : ''}" data-mfin${tous ? '' : ' disabled'}>Finir la matinée</button><button class="btn" data-mstop>${arme === 'stop' ? 'Confirmer : abandonner' : 'Abandonner la matinée'}</button></div></div>`;
}

/* ---------- Le bilan ---------- */
function noteHtml(o) { const d = L => `<div><ul>${L.map(c => `<li data-n="${c.p >= c.m ? 'plein' : c.p ? 'part' : 'nul'}"><b>${tx(c.n)}</b><i>${vg(c.p)} / ${c.m}</i><span>${tx(c.x)}</span></li>`).join('')}</ul></div>`; return `<h3>Ta note : ${vg(o.n)} sur 20</h3><div class="pm-note">${d(o.L.slice(0, 4))}${d(o.L.slice(4))}</div>${o.n < 10 ? '<p class="empty">Une note sous 10 sur 20 : dans tes compétences, cette matinée compte comme « guidée ».</p>' : ''}`; }
function bilan(f) {
  const s = M.S[f.s], B = M.BILAN;
  return `<div class="card pm-fin"><div class="ci-done">${svgI('check')}Matinée finie à ${M.heure(f.h)}. ${tx(f.txt)}</div>${noteHtml(f.no)}
   <h3>Tes trois tickets</h3><div class="nl-tw"><table class="pm-t"><tr><th>Ticket</th><th>Ta priorité</th><th>La bonne</th><th>Limite</th><th>Remarchait à</th></tr>${f.T.map((t, k) => { const p = M.PRIO[s.T[k].imp][s.T[k].urg]; return `<tr><td><b>${esc(G[t.w].n)}</b><br>« ${tx(K.get(t.id).t)} »</td><td>P${t.p}</td><td>P${p}</td><td>${M.heure(t.arr + M.DELAI[p])}</td><td>${M.heure(t.re)}</td></tr>`; }).join('')}</table></div><ul>${s.T.map(x => `<li><b>${esc(G[x.w].n)}</b> : ${tx(x.vrai)}</li>`).join('')}</ul>
   ${f.T.map(t => { const c = K.cause(t); return `<details class="ci-notion"><summary>${svgI('list')}<span>${esc(G[t.w].n)} : la cause, un modèle, ta démarche</span></summary><p><b>Cause.</b> ${tx(c.cause)}</p><p><b>Fait.</b> ${tx(c.fait)}</p><p><b>Vérifié.</b> ${tx(K.get(t.id).verifie)}</p><p><b>Ton compte rendu.</b> ${par([t.rep.c, t.rep.a, t.rep.v].join('\n'))}</p>${t.dem ? `<ul>${t.dem.map(d => `<li><b>${tx(d.n)}, ${vg(d.p)} sur ${d.m}.</b> ${tx(d.x)}</li>`).join('')}</ul>` : ''}</details>`; }).join('')}
   <details class="ci-notion"><summary>${svgI('clock')}<span>Le déroulé de ta matinée</span></summary>${passe(f.ev)}</details>
   ${X.brouillon(f)}<h3>À retenir</h3><ul>${B.retenir.map(x => `<li>${tx(x)}</li>`).join('')}</ul><h3>Le piège classique</h3><p>${tx(B.piege)}</p><h3>Dans une vraie entreprise</h3><p>${tx(B.vrai)}</p>
   <div class="actions"><button class="btn primary" data-matin="1">Une autre matinée, sans aide</button><button class="btn" data-ok>Terminé</button></div></div>`;
}
const carte = () => { const F = X.S.f[M.id] || [], n = F.length, d = F[n - 1]; return `<div class="card pm-carte"><span class="eyebrow">Environ ${M.min} min${n ? ` · réussie ${n} fois · dernière note : ${vg(d.n)} sur 20` : ''}</span><h3>${tx(M.t)}</h3><p>Trois tickets, un seul technicien. Tu fixes les priorités, tu tiens les délais, et une erreur gêne vraiment quelqu'un. Quatre matinées différentes, avec des pannes tirées au hasard. ${n ? '' : 'À faire après un ou deux tickets seuls.'}</p><div class="actions">${n ? '<button class="btn primary" data-matin="1">Autre matinée, sans aide</button><button class="btn" data-matin="">Avec aide</button>' : '<button class="btn primary" data-matin="">Commencer la matinée</button>'}</div></div>`; };

/* ---------- Les gestes ---------- */
/* Après chaque geste : le temps a passé, quelqu'un arrive ou appelle. Seules les barres se redessinent : le texte en cours de frappe ne bouge pas. */
function apres(tout) { if (!m()) return; const N = M.regarde(X.P, m(), tout); N.forEach(x => toast(typo(x))); document.querySelectorAll('[data-mb]').forEach(e => { e.innerHTML = barreIn(); prises(e); }); const e = document.querySelector('#pmPick [data-mfile]');
  if (e && !e.contains(document.activeElement)) { const D = [...e.querySelectorAll('details[open]')].map(d => d.dataset.d); e.outerHTML = file(); const n = document.querySelector('#pmPick [data-mfile]'); n.querySelectorAll('details').forEach(d => { d.open = D.includes(d.dataset.d); }); cable(n); }
  if (N.length && X.vue === 'net') NetLab.maj(); return N; }
function prend(k) {
  const t = m().T[k]; if (M.jugee(t) == null) { X.quitte(); X.accueil(); const e = document.querySelector(`[data-l="${k}"]`); if (e) { e.scrollIntoView({ block: 'center' }); const b = e.querySelector('button'); if (b) b.focus({ preventScroll: true }); } return toast('Fixe d\'abord la priorité de ce ticket.'); }
  refus = null; M.prend(X.P, m(), k); X.ouvreTicket(k); apres(); X.ecrit(); X.redis(); if (!X.vue) fiche();
}
/* À l'accueil, la fiche du ticket est sous la file : on y va */
function fiche() { const F = document.getElementById('pmFiche'); if (!F) return; F.scrollIntoView({ block: 'start' }); const b = F.querySelector('[data-q],button'); if (b) b.focus({ preventScroll: true }); }
function prises(B) { B.querySelectorAll('[data-mk]').forEach(b => { b.onclick = () => prend(+b.dataset.mk); }); B.querySelectorAll('[data-mf]').forEach(b => { b.onclick = () => { X.quitte(); X.accueil(); vHaut(); }; }); }
function cable(B) {
  const tous = (s, f) => B.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); }), refait = foc => { apres(); X.ecrit(); X.accueil(); if (foc) { const e = document.querySelector(foc); if (e) e.focus({ preventScroll: true }); } }, x = m(); prises(B);
  tous('[data-tou]', b => { M.touche(X.P, x, +b.dataset.tou); refait(`[data-l="${b.dataset.tou}"] [data-tri]`); }); tous('[data-pre]', b => { M.presse(x, +b.dataset.pre); refait(`[data-l="${b.dataset.pre}"] [data-tri]`); });
  tous('[data-tri]', b => { const [k, q, i] = b.dataset.tri.split(':'); x.T[k][q === 'I' ? 'im' : 'ur'] = +i; refait(`[data-tri="${b.dataset.tri}"]`); });
  tous('[data-vf]', fiche); tous('[data-ma]', () => { ouvA = (ouvA + 1) % 4; if (ouvA) { x.am = Math.max(x.am, ouvA === 3 ? 2 : 1); AIDE('pme', M.id, x.s); } refait('[data-ma]'); });
  tous('[data-cop]', b => { M.copie(X.P, x, b.dataset.cop); toast(`Copie de ${b.dataset.cop} faite.`); refait(`[data-cop="${b.dataset.cop}"]`); });
  tous('[data-rem]', b => { const id = b.dataset.rem; if (arme !== id) return sur(id); arme = ''; M.remet(X.P, x, id); X.pose(X.P); toast(`${id} est comme à ${M.heure(x.cop[id].h)}.`); refait(`[data-cop="${id}"]`); });
  tous('[data-mstop]', () => { if (arme !== 'stop') return sur('stop'); arme = ''; X.arrete(); });
  tous('[data-mfin]', () => { const r = M.finit(X.P, x); if (!r.ok) { refus = ['La matinée ne peut pas finir : quelque chose ne va pas dans l\'entreprise.', ...r.grave]; r.N.forEach(n => toast(typo(n))); return refait('[data-mfin]'); } refus = null; X.finit(); });
}
function sur(k) { arme = k; X.accueil(); const e = document.querySelector(k === 'stop' ? '[data-mstop]' : `[data-rem="${k}"]`); if (e) e.focus({ preventScroll: true }); setTimeout(() => { if (arme === k) { arme = ''; if (m() && !X.vue) X.accueil(); } }, 5000); }
const neuf = () => { ouvA = 0; arme = ''; refus = null; };
return { barre, file, cable, prises, apres, bilan, carte, neuf };
};
