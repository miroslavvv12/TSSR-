/* =====================================================================
   La page « L'entreprise » : accueil, ticket en cours, documentation, historique.

   Les machines s'ouvrent dans les écrans des labs, prêtés le temps de la visite (5-ecrans.js).
   fait(machine, commande) : une commande vient d'être jouée, une fenêtre ouverte, un test lancé. Le journal du ticket garde les tests, et voit seul les changements.
   Pendant une matinée (S.m, 3d-matinee.js et 5a-matinee-page.js), S.t est l'un de ses trois tickets, ou rien.
   Au niveau administrateur (S.a, 3f-administrateur.js et 5b-administrateur-page.js), il n'y a pas de ticket : le journal est S.a.hors.
   Tout est enregistré dans tssr2-pme : { v, p: l'entreprise, t: ticket en cours, m: matinée en cours, a: changement ou incident en cours, fin: dernier ticket fermé, h: historique, f: réussites }.
   ===================================================================== */
const PmeUI = (() => {
const KEY = PROG.nom('pme'), sec = document.getElementById('pme'), pick = document.getElementById('pmPick'); if (!sec) return {};
const esc = LabUI.esc, tx = s => typo(esc(s)), par = s => String(s).split('\n').map(tx).join('<br>'), K = Tickets, G = PME.GENS;
let S = null, P = null, page = 'jour', att = 0, arme = '';
const SOUS = { net: 'Routeurs, switchs, câbles et les autres postes', srv: 'Annuaire, DNS, DHCP · Windows Server', cli: 'Poste de Paul Girard · Windows 11', lin: 'Intranet · Debian 12' };
const fait = (o, c) => { if (!S || !cible()) return; Journal.fait(P, cible(), o, c); apres(); note(); journal(); };
const EC = Ecrans({ sec, pick, nom: 'L\'entreprise', P: () => P, sous: k => SOUS[k], brief: B => fiche(B), fait, note: () => note(), revient: () => accueil() }), { va, quitte } = EC;
const el = id => document.getElementById(id);

/* ---------- Enregistrer, reprendre ---------- */
const lit = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
function charge() {
  if (S) return; S = lit(); if (!S.h) S = { v: 1, p: null, t: null, fin: null, h: [], f: {} };
  try { P = S.p ? PME.ouvre(S.p) : PME.neuve(); } catch (e) { console.error(e); P = PME.neuve(); S.t = null; S.m = null; S.a = null; }
  if (S.m) S.t = S.m.T[S.m.k] || null; mode();
}
/* Pendant une matinée, ce qui est fait sans ticket va dans un journal à part. Les boutons « Annuler » des simulateurs sont retirés : il faut une copie. */
const cible = () => S.t || (S.m || S.a ? (S.m || S.a).hors : null), mode = () => { const x = !!(S && (S.m || S.a)); Retour.bloque = x; document.body.classList.toggle('sans-retour', x); Matin.suis(P, S && S.m ? S.m : null); if (S && S.a) Admin.suis(P, S.a); };
/* Une matinée, un changement ou un incident : le temps passe après chaque geste */
const apres = () => { if (S.m) MP.apres(); if (S.a) AP.apres(); };
const ecrit = () => { clearTimeout(att); att = 0; if (!S || !P) return; if (cible() && Journal.suit(P, cible()).length) journal(); apres(); S.p = PME.sauve(P); try { localStorage.setItem(KEY, JSON.stringify(S.m ? Object.assign({}, S, { t: null }) : S)); } catch (e) {} };
/* Une commande change l'état : on écrit au plus tard 0,4 s après, et toujours avant de quitter la page */
const note = () => { if (!att) att = setTimeout(ecrit, 400); };
addEventListener('pagehide', () => { if (att) ecrit(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && att) ecrit(); });
/* Une autre fenêtre a travaillé dans l'entreprise : elle a raison, on repart de son état */
PROG.partage(KEY, {}, [], n => { clearTimeout(att); att = 0; const v = EC.vue; quitte(); S = null; charge(); if (v) toast('L\'entreprise a changé dans l\'autre fenêtre : la voici à jour.'); if (!sec.hidden) accueil(); return false; });
const quand = () => new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
const inscrit = (q, x, d) => { S.h.unshift({ d: d || quand(), q, x }); S.h.length = Math.min(S.h.length, 80); };

/* ---------- La fiche du ticket : à l'accueil et dans la colonne de chaque machine ---------- */
const tab = T => `<div class="nl-tw"><table class="pm-t"><tr>${T[0].map(x => `<th>${esc(x)}</th>`).join('')}</tr>${T.slice(1).map(l => `<tr>${l.map((x, i) => `<td data-l="${esc(T[0][i])}"${x ? '' : ' class="pm-nul"'}>${tx(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
const doc = () => { const D = PME.DOC; return `<h3 class="pm-h4">Machines</h3>${tab(D.mach)}<h3 class="pm-h4">Réseaux</h3>${tab(D.adr)}<h3 class="pm-h4">Noms du DNS</h3>${tab(D.noms)}<h3 class="pm-h4">Dossiers partagés</h3>${tab(D.dos)}<h3 class="pm-h4">À qui passer un ticket</h3>${tab(D.appel)}<h3 class="pm-h4">Accès</h3><ul>${D.acces(P).map(x => `<li>${tx(x)}</li>`).join('')}</ul><h3 class="pm-h4">Règles de l'entreprise</h3><ul>${D.regles.map(x => `<li>${tx(x)}</li>`).join('')}</ul>`; };
const NOMA = ['Question pour t\'orienter', 'Méthode', 'Commande expliquée'], BA = ['Indice', 'Voir la méthode', 'Voir la commande', 'Cacher'], ouvA = {};
const pts = L => `<ul class="pm-pts">${L.map(x => `<li class="${x.ok ? 'ok' : ''}">${svgI(x.ok ? 'check' : 'info')}<span>${tx(x.n)}${x.d ? '<em> : déclaré par toi</em>' : x.ok ? '' : `<em> : pas trouvé dans ton texte.</em> <button class="link" data-dec="${esc(x.n)}">Je l'ai écrit autrement</button>`}</span></li>`).join('')}</ul>`;

/* ---------- Le journal et les hypothèses ---------- */
const VERD = { '': 'Hypothèse notée', oui: 'Hypothèse confirmée', non: 'Hypothèse écartée', retire: 'Hypothèse retirée' };
/* Une ligne du journal : [genre, texte] */
function ligne(T, w, e) {
  const h = e.k === 'h' && T.hyp.find(x => x.id === e.h); return e.k === 'q' ? ['Question', tx(T.questions[e.n][0])] : h ? [VERD[e.v], tx(h.t)] : e.k === 't' ? ['Test', geste(e)] : e.k === 'm' ? ['Changement', tx(e.z.join(' ; '))] : e.k === 'g' ? [`Demandé à ${esc(K.prenom(w))}`, tx(T.gestes[e.n][0])] : e.k === 'e' ? [`${esc(K.prenom(w))} réessaie`, e.ok ? 'ça marche' : 'ça ne marche pas'] : e.k === 'b' ? ['Rappel', tx(e.x)] : e.k === 'x' ? ['Ticket passé', `${tx(`à ${K.ESC[e.a].n}`.replace('à le ', 'au '))} : ${{ ok: 'réparé chez eux', manque: 'renvoyé, il manquait quelque chose', non: 'refusé', aide: 'une piste en retour' }[e.r]}`] : ['Retour', 'tout remis comme au début du ticket'];
}
/* « fenêtre DNS sur SRV-DC1 » se lit comme une phrase, « ipconfig /all » comme une commande */
const geste = e => `${/^(fenêtre|test vers|navigateur) /.test(e.c) ? tx(e.c) : `<code>${esc(e.c)}</code>`} sur ${esc(e.o)}`;
const lignes = (T, w, J) => J.length ? `<ol class="pm-jr">${J.map(e => (([a, b]) => `<li data-k="${e.k}"><b>${a}</b><span>${b}</span></li>`)(ligne(T, w, e))).join('')}</ol>` : '<p class="empty">Rien pour l\'instant. Tes questions, tes tests et tes changements s\'écrivent ici tout seuls.</p>';
const preuves = (t, h) => { const L = K.preuves(t, h), n = L.length; return n ? `${n > 1 ? n + ' tests' : 'Un test'} à ce sujet, le dernier : ${geste(L[n - 1])}` : 'Aucun test à ce sujet pour l\'instant.'; };
/* Après un test, seuls le journal et les preuves se redessinent : le texte en cours de frappe ne bouge pas */
function journal() { const t = S && S.t; if (!t) return; const T = K.get(t.id); document.querySelectorAll('[data-jr]').forEach(e => { e.innerHTML = lignes(T, t.w, t.j || []); }); document.querySelectorAll('[data-pr]').forEach(e => { e.innerHTML = preuves(t, e.dataset.pr); }); }
function hypos(t, T) {
  const hy = t.hy || {}, L = T.hyp.filter(h => !(h.id in hy));
  return `<p class="pm-st">Ce que tu supposes</p><p class="empty">Choisis tes pistes avant de toucher à quoi que ce soit. Teste, puis dis pour chacune : confirmée ou écartée. Cela compte dans ta note.</p>${T.hyp.filter(h => h.id in hy).map(h => `<div class="pm-hy" data-v="${hy[h.id]}"><b>${tx(h.t)}</b><small data-pr="${h.id}">${preuves(t, h.id)}</small><div><button class="chip" data-hv="${h.id}:oui" aria-pressed="${hy[h.id] === 'oui'}">Confirmée</button><button class="chip" data-hv="${h.id}:non" aria-pressed="${hy[h.id] === 'non'}">Écartée</button><button class="link" data-hv="${h.id}:">Retirer</button></div></div>`).join('')}${L.length ? `<div class="pm-qs">${L.map(h => `<button class="chip" data-hp="${h.id}">${svgI('plus')}${tx(h.t)}</button>`).join('')}</div>` : ''}`;
}
/* Passer la main : à qui, et avec quel message. Niveau technicien seulement. */
function escal(t) {
  const e = t.es || {}, L = e.L || [], N = { fai: 'Au fournisseur d\'accès', alice: 'À Alice Morel' };
  return `<details class="ci-notion pm-esc" data-d="x"${L.length || e.a ? ' open' : ''}><summary>${svgI('users')}<span>Passer la main à quelqu'un</span></summary><p>Si la panne n'est pas chez nous, ou si tu es bloqué après tes tests. La documentation dit qui appeler, et ce qu'il faut donner. Ton choix compte dans la note.</p>${L.map(x => `<div class="pm-ech"><b>${N[x.a]}</b><p class="pm-cite">${par(x.x)}</p><b>Réponse</b><p>${tx(x.r)}</p></div>`).join('')}<div class="pm-qs">${Object.keys(K.ESC).map(a => `<button class="chip" data-ea="${a}" aria-pressed="${e.a === a}">${N[a]}</button>`).join('')}</div>${e.a ? `<p class="empty">${tx(K.ESC[e.a].q)}</p><textarea class="castx" rows="4" data-ex aria-label="Ton message ${N[e.a].replace(/^./, c => c.toLowerCase())}" placeholder="Bonjour, …">${esc(e.x || '')}</textarea><button class="btn mini" data-ee>Envoyer</button>` : ''}</details>`;
}
const titre = (x, w) => typeof x === 'function' ? x(w) : x;
function etape(t, T, i, e, on) {
  const x = T.etapes[i], w = t.w, k = ouvA[i] || 0; let h = '';
  if (i === 0) h = `<div class="pm-qs">${T.questions.map(([q], n) => t.q[n] ? `<div class="pm-qr"><b>${tx(q)}</b><p>${tx(t.q[n])}</p></div>` : `<button class="chip" data-q="${n}">${tx(q)}</button>`).join('')}</div>`;
  if (i === 1) h = `${t.hy ? hypos(t, T) : ''}${T.gestes ? `<p class="pm-st">Ce que ${esc(K.prenom(w))} peut faire pour toi</p><div class="pm-qs">${T.gestes.map(([g], n) => `<button class="chip" data-g="${n}">${tx(g)}</button>${t.g && t.g.n === n ? `<div class="pm-qr"><p>${tx(t.g.x)}</p></div>` : ''}`).join('')}</div>` : ''}${T.niv === 2 ? escal(t) : ''}<p class="pm-st">Est-ce réparé ?</p>${t.ess.length ? `<div class="pm-qr"><b>${esc(G[w].n)}</b><p>${tx(t.ess[t.ess.length - 1].x)}</p></div>` : ''}<button class="btn mini" data-ess>${svgI('redo')}Demander à ${esc(K.prenom(w))} de réessayer</button>`;
  if (i === 2 && on) h = t.rep.fu ? `<p class="pm-cite">${par(t.rep.u)}</p>${pts(K.points(t).rep)}<button class="link" data-re="fu">Modifier</button>` : `<textarea class="castx" rows="4" data-r="u" aria-label="Ta réponse à ${esc(K.prenom(w))}" placeholder="Bonjour, …">${esc(t.rep.u)}</textarea><button class="btn mini" data-env="fu">Envoyer la réponse</button>`;
  if (i === 3 && on) h = t.rep.fc ? `<dl class="pm-cr"><dt>Cause</dt><dd>${par(t.rep.c)}</dd><dt>Ce que tu as fait</dt><dd>${par(t.rep.a)}</dd><dt>Vérification</dt><dd>${par(t.rep.v)}</dd></dl>${pts(K.points(t).cr)}<button class="link" data-re="fc">Modifier</button>` : [['c', 'La cause : quelle machine, quel réglage ?'], ['a', 'Ce que tu as changé'], ['v', 'Comment tu as vérifié']].map(([c, l]) => `<label class="pm-l">${l}<textarea class="castx" rows="2" data-r="${c}">${esc(t.rep[c])}</textarea></label>`).join('') + '<button class="btn mini" data-env="fc">Enregistrer le compte rendu</button>';
  if (i > 1 && !on) h = '<p class="empty">Après la réparation.</p>';
  return `<li class="${e ? 'ok' : ''}" data-i="${i}"><span class="mk" aria-hidden="true">${e ? '✓' : '○'}</span><div class="tx">${tx(titre(x.t, w))}</div>${t.seul || !on || e ? '' : `<button class="link hb" data-a="${i}">${BA[k]}</button>`}<div class="pm-c">${h}</div>${k ? `<div class="hint texte"><b>${NOMA[k - 1]}</b><br>${par(x.a(w, K.cause(t))[k - 1])}</div>` : ''}</li>`;
}
/* Ce qui manque encore, ou ce que la réparation a cassé ailleurs */
let alerte = null;
const haut = B => B.id === 'pmFiche' ? '' : S.m ? MP.barre() : S.a ? AP.barre() : '';
function fiche(B) {
  const t = S.t; B.dataset.pm = 1;
  if (!t && S.m) { B.innerHTML = `<header class="lb-h"><h2 class="q">Aucun ticket pris</h2></header>${EC.allers()}${haut(B)}<p>Tu peux regarder les machines. Le temps passe quand même : chaque test et chaque changement compte.</p><details class="ci-notion"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>`; return cable(B); }
  if (S.a) { B.innerHTML = `<header class="lb-h"><h2 class="q">${tx(S.a.g === 'incident' ? 'Tout est arrêté' : Admin.ch(S.a).t)}</h2></header>${EC.allers()}${haut(B)}${S.a.g === 'incident' ? '' : `<details class="ci-notion" data-dem><summary>${svgI('send')}<span>La demande d'Alice</span></summary><p>${par(Admin.ch(S.a).dem(Admin.val(S.a)))}</p></details>`}<details class="ci-notion"><summary>${svgI('clock')}<span>Derniers changements notés</span></summary><ul class="pm-h">${S.h.slice(0, 5).map(hist).join('')}</ul></details><details class="ci-notion"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>`; return cable(B); }
  if (!t) { B.innerHTML = `<header class="lb-h"><h2 class="q">${tx(PME.NOM)}</h2><p class="lb-m"><span>Visite libre, aucun ticket en cours</span></p></header>${EC.allers()}<p>Tu peux tout ouvrir et tout essayer. Débranche un câble sur le plan, puis regarde ce qui se passe sur les machines.</p><p class="empty">Ce que tu changes reste. Pour prendre un ticket, l'entreprise doit marcher : l'accueil peut la remettre en état.</p><details class="ci-notion"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>`; return cable(B); }
  if (t.filet) return filet(B, t);
  const T = K.get(t.id), e = K.etapes(t), n = T.notion, y = B.scrollTop, D = [...B.querySelectorAll('details[open]')].map(d => d.dataset.d), neuf = B.dataset.t !== String(t.deb); B.dataset.t = t.deb;
  B.innerHTML = `<header class="lb-h"><h2 class="q">${tx(titreT(t))}</h2><p class="lb-m"><span>Ticket simulé, environ ${T.min} min</span><span>${(k => `${k} étape${k > 1 ? 's' : ''} sur 4`)(e.filter(Boolean).length)}</span></p></header>${EC.allers()}${haut(B)}${t.seul && !S.m ? `<p class="lx-var">${svgI('timer')}Sans aide.</p>` : ''}
   <blockquote class="pm-msg">${par(t.msg || T.msg(t.w))}<footer>Poste ${esc(G[t.w].poste)}, ${tx(G[t.w].lieu)}</footer></blockquote>
   <details class="ci-notion" data-d="n"><summary>${svgI('book')}<span>${t.seul ? 'La notion de ce ticket' : 'À lire d\'abord : la notion'}</span></summary>${n.p.map(x => `<p>${tx(x)}</p>`).join('')}<pre class="topo">${esc(n.schema)}</pre><h3 class="pm-h4">Les mots à connaître</h3><dl>${n.mots.map(([a, b]) => `<dt>${tx(a)}</dt><dd>${tx(b)}</dd>`).join('')}</dl><p class="empty">${tx(T.but)} À savoir avant : ${tx(T.pre)}</p><p class="empty">${tx(window.SAVOIRS_TXT('pme', T.id))} Hors cours. Sources lues le ${T.lu} : ${T.sources.map(([a, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${tx(a)}</a>`).join(', ')}.</p></details>
   <ol class="ci-tasks">${T.etapes.map((x, i) => etape(t, T, i, e[i], i < 2 || e[1] || e[i])).join('')}</ol>
   ${alerte ? `<div class="pm-al" role="alert">${svgI('alert')}<div>${alerte.map(x => `<p>${tx(x)}</p>`).join('')}</div></div>` : ''}
   <div class="actions"><button class="btn${e.every(Boolean) ? ' primary' : ''}" data-fin${e.every(Boolean) ? '' : ' disabled'}>Fermer le ticket</button>${S.m ? '' : `<button class="btn" data-deb>${arme === 'deb' ? 'Confirmer : tout remettre comme au début' : 'Revenir au début du ticket'}</button>`}</div>
   ${t.j ? `<details class="ci-notion" data-d="j"><summary>${svgI('list')}<span>Ton journal : questions, tests, changements</span></summary><div data-jr>${lignes(T, t.w, t.j)}</div></details>` : ''}<details class="ci-notion" data-d="d"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>
   <details class="ci-notion" data-d="h"><summary>${svgI('clock')}<span>Derniers changements notés</span></summary><ul class="pm-h">${S.h.slice(0, 5).map(hist).join('')}</ul></details>`;
  if (!neuf) { B.querySelectorAll('details').forEach(d => { d.open = D.includes(d.dataset.d); }); B.scrollTop = y; } cable(B);
}
/* Sans filet (4a-sans-filet.js) : le message, le téléphone, la documentation. Ni étape, ni hypothèse, ni notion, ni verdict avant la fin. */
function filet(B, t) {
  const T = K.get(t.id), w = t.w, pn = esc(K.prenom(w)), y = B.scrollTop, D = [...B.querySelectorAll('details[open]')].map(d => d.dataset.d), neuf = B.dataset.t !== String(t.deb), r = (t.j || []).filter(e => e.k === 'b').pop(), e = t.es || {}, z = (c, l, n) => `<label class="pm-l">${l}<textarea class="castx" rows="${n}" data-r="${c}">${esc(t.rep[c])}</textarea></label>`; B.dataset.t = t.deb;
  B.innerHTML = `<header class="lb-h"><h2 class="q">Message de ${esc(G[w].n)}</h2><p class="lb-m"><span>Sans filet : ni consigne, ni aide</span></p></header>${EC.allers()}
   <blockquote class="pm-msg">${par(t.msg || T.msg(w))}<footer>Poste ${esc(G[w].poste)}, ${tx(G[w].lieu)}</footer></blockquote>${r ? `<div class="pm-al" role="alert">${svgI('alert')}<div><p>${tx(r.x)}</p><p>Le ticket est rouvert.</p></div></div>` : ''}
   <details class="ci-notion" data-d="q" open><summary>${svgI('send')}<span>Appeler ${pn}</span></summary><div class="pm-qs">${T.questions.map(([q], n) => t.q[n] ? `<div class="pm-qr"><b>${tx(q)}</b><p>${tx(t.q[n])}</p></div>` : `<button class="chip" data-q="${n}">${tx(q)}</button>`).join('')}</div>
    <p class="pm-st">Lui demander d'agir</p><div class="pm-qs">${(T.gestes || []).map(([g], n) => `<button class="chip" data-g="${n}">${tx(g)}</button>${t.g && t.g.n === n ? `<div class="pm-qr"><p>${tx(t.g.x)}</p></div>` : ''}`).join('')}<button class="chip" data-ess>Réessayer</button></div>${t.ess.length ? `<div class="pm-qr"><b>${esc(G[w].n)}</b><p>${tx(t.ess[t.ess.length - 1].x)}</p></div>` : ''}</details>
   <details class="ci-notion" data-d="x"><summary>${svgI('users')}<span>Appeler le fournisseur d'accès</span></summary>${(e.L || []).map(x => `<div class="pm-ech"><p class="pm-cite">${par(x.x)}</p><b>Réponse</b><p>${tx(x.r)}</p></div>`).join('')}<textarea class="castx" rows="4" data-ex aria-label="Ton message au fournisseur d'accès" placeholder="Bonjour, …">${esc(e.x || '')}</textarea><button class="btn mini" data-ee>Envoyer</button></details>
   <details class="ci-notion" data-d="c" open><summary>${svgI('doc')}<span>Réponse et compte rendu</span></summary>${z('u', `Ta réponse à ${pn}`, 3)}${z('c', 'La cause : quelle machine, quel réglage ?', 2)}${z('a', 'Ce que tu as changé', 2)}${z('v', 'Comment tu as vérifié', 2)}</details>
   <div class="actions"><button class="btn primary" data-ffin>J'ai terminé</button><button class="btn" data-fab>${arme === 'fab' ? 'Confirmer : abandonner' : 'Abandonner et voir la démarche'}</button></div>
   <details class="ci-notion" data-d="j"><summary>${svgI('list')}<span>Ton journal</span></summary><div data-jr>${lignes(T, w, t.j)}</div></details><details class="ci-notion" data-d="d"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>
   <details class="ci-notion" data-d="h"><summary>${svgI('clock')}<span>Derniers changements notés</span></summary><ul class="pm-h">${S.h.slice(0, 5).map(hist).join('')}</ul></details>`;
  if (!neuf) { B.querySelectorAll('details').forEach(d => { d.open = D.includes(d.dataset.d); }); B.scrollTop = y; } cable(B);
}
/* La comparaison avec un professionnel : deux déroulés, le temps perdu, les risques */
function compar(f) {
  const c = f.cmp, T = K.get(f.id), li = (e, h, x) => { const [a, b] = x; return `<li data-k="${e.k}"><i>${h} min</i><b>${a}</b><span>${b}</span></li>`; }, L = (n, m, h) => `<div><h4>${n}<b>${m} min</b></h4><ol class="pm-tps">${h}</ol></div>`;
  const pro = e => [e.k === 'q' ? 'Question' : e.k === 't' ? 'Test' : e.k === 'x' ? 'Ticket passé' : e.k === 'e' ? 'Essai' : 'Changement', `${e.q ? tx(e.q) + ' ' : e.c ? geste(e) + ' ' : ''}<em>${tx(e.x)}</em>`];
  return `<h3>${f.ab ? 'La démarche d\'un professionnel' : `${c.moi.min} min pour toi, ${c.pro.min} min pour un professionnel`}</h3><p class="empty">Ces minutes viennent d'un barème fixe, pas de ta montre : ${Filet.COUT.t} min pour un test ou une question, ${Filet.COUT.m} min pour un changement. ${f.ab ? '' : `Devant l'écran, tu as mis ${f.min} min.`}</p>
   <p>${tx(c.cle)}</p>${c.perdu.length || c.reste > 3 ? `<h3>Où tu as perdu du temps</h3><ul class="pm-pt">${c.perdu.map(x => `<li><b>${x.m} min</b><span>${tx(x.n)}</span></li>`).join('')}${c.reste > 3 ? `<li><b>${c.reste} min</b><span>Des tests ou des gestes de plus que lui, sans erreur. Avec l'habitude, ils disparaissent.</span></li>` : ''}</ul>` : f.ab ? '' : '<p>Tu n\'as pas perdu de temps : ta démarche est aussi directe que la sienne.</p>'}
   ${c.risque.length ? `<h3>Les risques que tu as pris</h3><ul>${c.risque.map(x => `<li>${tx(x)}</li>`).join('')}</ul>` : f.ab ? '' : '<p>Aucun risque inutile relevé.</p>'}
   <details class="ci-notion"${f.ab ? ' open' : ''}><summary>${svgI('list')}<span>Les deux déroulés, côte à côte</span></summary><div class="pm-cmp">${L('Toi', c.moi.min, c.moi.L.map(e => li(e, e.at, ligne(T, f.w, e))).join('') || '<li><span>Rien.</span></li>')}${L('Un professionnel', c.pro.min, c.pro.L.map(e => li(e, e.h, pro(e))).join(''))}</div><p class="empty">Son déroulé est une bonne façon de faire, pas la seule. Une autre suite de tests qui mène à la même preuve est aussi bonne.</p></details>`;
}
const hist = x => `<li><small>${esc(x.d)} · ${esc(x.q)}</small>${tx(x.x)}</li>`;
/* Redessine toutes les fiches visibles : à l'accueil, dans une colonne, ou dans la fenêtre du second écran */
const redis = B => { fiche(B); const h = el('pmFiche'); if (h && h !== B && h.isConnected) fiche(h); };
function cable(B) {
  const t = S.t, passe = () => { if (S.m) MP.apres(); note(); }, un = (s, f) => { const b = B.querySelector(s); if (b) b.onclick = () => f(b); }, tous = (s, f) => B.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); }), refait = foc => { redis(B); if (foc) { const x = B.querySelector(foc); if (x) x.focus({ preventScroll: true }); } };
  tous('[data-va]', b => va(b.dataset.va)); if (S.m) MP.prises(B); if (S.a) AP.prises(B); if (!t) return;
  tous('[data-q]', b => { K.demande(P, t, +b.dataset.q); passe(); refait('[data-q]'); });
  tous('[data-a]', b => { const i = +b.dataset.a, k = ouvA[i] = ((ouvA[i] || 0) + 1) % 4; if (k) { t.am = Math.max(t.am, k >= 3 ? 2 : 1); AIDE('pme', t.id, t.c); if (k === 3) BLOQUE.note('pme', t.id, ['diag']); note(); } refait(`[data-a="${i}"]`); });
  /* La personne agit sur son poste : la machine ouverte à l'écran montre ce qui a changé (EC.maj) */
  /* Sans filet : c'est l'élève qui dit que c'est fini. S'il se trompe, la personne rappelle. */
  un('[data-ffin]', () => { const m = ['u', 'c', 'a', 'v'].find(c => !K.assez(t.rep[c])); if (m) { toast(m === 'u' ? `Réponds d'abord à ${K.prenom(t.w)} : au moins une phrase.` : 'Remplis le compte rendu, avec une phrase par partie.'); const x = B.querySelector(`[data-r="${m}"]`); x.closest('details').open = true; x.focus(); return; } Journal.suit(P, t); const r = Filet.rappel(P, t); if (r) { note(); EC.maj(); refait('[data-ffin]'); B.scrollTop = 0; return toast(r); } t.rep.fu = t.rep.fc = 1; ferme({ reste: K.sante(P).reste }); });
  un('[data-fab]', b => { if (arme !== 'fab') { arme = 'fab'; b.textContent = 'Confirmer : abandonner'; setTimeout(() => { arme = ''; if (b.isConnected) b.textContent = 'Abandonner et voir la démarche'; }, 5000); return; } arme = ''; laisse(); });
  un('[data-ess]', () => { K.reessaie(P, t); if (S.m) Matin.essaye(S.m); alerte = null; passe(); EC.maj(); refait('[data-ess]'); });
  tous('[data-g]', b => { K.geste(P, t, +b.dataset.g); alerte = null; passe(); EC.maj(); refait(`[data-g="${b.dataset.g}"]`); });
  tous('[data-hp]', b => { K.suppose(t, b.dataset.hp, ''); note(); refait(`[data-hv="${b.dataset.hp}:oui"]`); });
  tous('[data-hv]', b => { const [h, v] = b.dataset.hv.split(':'); K.suppose(t, h, v ? t.hy[h] === v ? '' : v : null); note(); refait(v ? `[data-hv="${b.dataset.hv}"]` : `[data-hp="${h}"]`); });
  tous('[data-ea]', b => { const e = t.es = t.es || {}; e.a = e.a === b.dataset.ea ? '' : b.dataset.ea; note(); refait(e.a ? '[data-ex]' : '[data-ea]'); });
  B.querySelectorAll('[data-ex]').forEach(b => { b.oninput = () => { (t.es = t.es || {}).x = b.value; note(); }; });
  un('[data-ee]', () => { const e = t.es = t.es || {}; if (t.filet) e.a = 'fai'; if (!K.assez(e.x)) { toast('Ton message est trop court : écris au moins une phrase.'); B.querySelector('[data-ex]').focus(); return; } if (K.escalade(P, t, e.a, e.x) === 'aide') { t.am = Math.max(t.am, 1); AIDE('pme', t.id, t.c); } alerte = null; note(); EC.maj(); refait('[data-ex]'); });
  tous('[data-dec]', b => { (t.rep.d = t.rep.d || {})[b.dataset.dec] = 1; note(); refait('[data-re]'); });
  B.querySelectorAll('[data-r]').forEach(b => { b.oninput = () => { t.rep[b.dataset.r] = b.value; note(); }; });
  un('[data-re="fu"]', () => { t.rep.fu = 0; delete t.rep.d; note(); refait('[data-r="u"]'); }); un('[data-re="fc"]', () => { t.rep.fc = 0; delete t.rep.d; note(); refait('[data-r="c"]'); });
  tous('[data-env]', b => { const f = b.dataset.env, m = (f === 'fu' ? ['u'] : ['c', 'a', 'v']).find(c => !K.assez(t.rep[c])); if (m) { toast(f === 'fu' ? 'Ta réponse est trop courte : écris au moins une phrase.' : 'Remplis les trois parties, avec une phrase chacune.'); B.querySelector(`[data-r="${m}"]`).focus(); return; } t.rep[f] = 1; if (S.m) Matin.cout(S.m, Matin.COUT[f]); passe(); refait(`[data-re="${f}"]`); });
  un('[data-deb]', b => { if (arme !== 'deb') { arme = 'deb'; b.textContent = 'Confirmer : tout remettre comme au début'; setTimeout(() => { arme = ''; if (b.isConnected) b.textContent = 'Revenir au début du ticket'; }, 5000); return; } arme = ''; const v = EC.vue; quitte(); P = K.revient(t); alerte = null; ecrit(); v ? va(v) : accueil(); toast('L\'entreprise est revenue au début du ticket. Tes textes et tes questions sont gardés.'); });
  un('[data-fin]', () => { if (S.m) { const r = Matin.ferme(P, S.m); if (!r.ok) { alerte = r.grave; note(); return refait('[data-ess]'); } S.t = null; alerte = null; quitte(); MP.apres(1); ecrit(); accueil(); vHaut(); return toast('✓ Ticket fermé. Regarde la file.'); }
    const r = K.ferme(P, t); if (r.grave.length) { alerte = ['Le ticket ne peut pas être fermé : quelque chose ne va pas dans l\'entreprise.', ...r.grave]; note(); return refait('[data-ess]'); } ferme(r); });
}

/* ---------- Commencer et fermer un ticket ---------- */
const HIER = () => new Date(Date.now() - 864e5).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
function commence(id, seul, force, fil) {
  charge(); const s = K.sante(P); if (s.grave.length) { alerte = ['L\'entreprise ne marche pas normalement : ta visite l\'a changée. Répare, ou remets-la en état avant de prendre un ticket.', ...s.grave]; accueil(); return vHaut(); }
  const T = K.get(id), f = (S.f[id] || []).map(x => x.c), r = force || K.tire(id, f, Math.random(), Math.random()), j = HIER(); for (const k in ouvA) delete ouvA[k]; alerte = null; quitte();
  veille(T, j);
  S.t = K.commence(P, id, r.c, r.w, seul, r); if (fil) S.t.filet = 1; S.der = id; S.fin = S.finM = S.finA = null; ecrit(); accueil(); vHaut();
}
/* Abandonner un ticket sans filet : l'entreprise est réparée par un collègue, et la démarche est montrée. Rien n'est prouvé, et la solution a été vue. */
function laisse() {
  const t = S.t, T = K.get(t.id), c = K.cause(t), cmp = Filet.compare(P, t); AIDE('pme', t.id, t.c); BLOQUE.note('pme', t.id, ['diag']); quitte(); P = K.revient(t); c.sol(P, t.w); if (K.sante(P).grave.length) P = PME.neuve(); Pont.lie(P);
  inscrit('Alice Morel', `J'ai repris le ticket de ${G[t.w].n}. ${c.cause} ${c.fait}`); S.fin = { id: t.id, c: t.c, vi: t.vi, w: t.w, ab: 1, fil: 1, cmp, min: Math.max(1, Math.round((Date.now() - t.deb) / 6e4)) }; S.t = null; alerte = null; ecrit(); page = 'jour'; accueil(); vHaut(); toast('Ticket abandonné. Alice l\'a repris.');
}
function ferme(r) {
  const t = S.t, T = K.get(t.id), c = K.cause(t), p = K.points(t), no = Demarche.note(P, t), cmp = t.filet ? Filet.compare(P, t) : 0, h = Math.max(t.seul && !((t.es || {}).L || []).some(e => e.k === 'aide') ? 0 : t.am, no && no.d < 5 ? 1 : 0), j = PROG.jour();
  const txt = PREUVE('pme', t.id, h, { v: t.c, k: c.k }); BLOQUE.fin('pme', t.id); (S.f[t.id] = S.f[t.id] || []).push(Object.assign({ c: t.c, h, d: j }, no ? { n: no.n } : {}, cmp ? { tm: cmp.moi.min, tp: cmp.pro.min } : {})); inscrit('Toi', K.trace(t));
  S.fin = { id: t.id, c: t.c, vi: t.vi, w: t.w, dp: range(Brouillon.ticket(P, t, no, auj())), txt, rep: t.rep, reste: r.reste, no, j: t.j || [], manque: [...p.rep, ...p.cr].filter(x => !x.ok).map(x => x.n), nq: Object.keys(t.q).length, ne: t.ess.length, min: Math.max(1, Math.round((Date.now() - t.deb) / 6e4)) }; if (cmp) Object.assign(S.fin, { cmp, fil: 1 });
  S.t = null; alerte = null; quitte(); ecrit(); page = 'jour'; accueil(); if (cmp) vHaut(); toast('✓ Ticket fermé'); dispatchEvent(new Event('pme'));
}
/* Ce qu'Alice a noté la veille : des pistes neutres, dans l'historique */
function veille(T, j) { T.veille.forEach(([h, x]) => { const d = `${j} ${h}`; if (!S.h.some(y => y.d === d && y.x === x)) inscrit('Alice Morel', x, d); }); }
/* ---------- Une matinée au support ---------- */
function matin(seul, force) {
  charge(); const s = K.sante(P); if (s.grave.length) { alerte = ['L\'entreprise ne marche pas normalement : ta visite l\'a changée. Remets-la en état avant de commencer.', ...s.grave]; accueil(); return vHaut(); }
  const r = force || Matin.tire((S.f[Matin.id] || []).map(x => x.c), Math.random(), Math.random()); alerte = null; for (const k in ouvA) delete ouvA[k]; quitte(); MP.neuf();
  Matin.S[r.s].T.forEach(x => veille(K.get(x.id), HIER())); S.m = Matin.commence(P, r.s, r.c, seul, r.vi); S.t = null; S.fin = S.finM = S.finA = null; mode(); page = 'jour'; ecrit(); accueil(); vHaut();
}
/* ---------- Niveau administrateur : un changement ou un incident grave ---------- */
function admin(g, seul, force) {
  charge(); const s = K.sante(P); if (s.grave.length) { alerte = ['L\'entreprise ne marche pas normalement : ta visite l\'a changée. Remets-la en état avant de commencer.', ...s.grave]; accueil(); return vHaut(); }
  const F = Admin.FICHE[g], r = force || { s: Admin.tire((S.f[g] || []).map(x => x.c), F.C.length, Math.random()), v: Math.floor(Math.random() * 3) }; alerte = null; quitte(); AP.neuf(); S.t = null; S.fin = S.finM = S.finA = null;
  /* Un changement part toujours de la configuration de la documentation */
  if (g === 'incident') { veille({ veille: Admin.VEILLE }, HIER()); S.a = Admin.incident(P, r.s, seul); } else { if (s.reste.length) { P = PME.neuve(); Pont.lie(P); } S.a = Admin.changement(P, r.s, r.v, seul, r.r); }
  mode(); page = 'jour'; ecrit(); accueil(); vHaut();
}
const OUTILS = { get S() { return S; }, get P() { return P; }, get vue() { return EC.vue; }, esc, tx, par, vg: n => vg(n), ecrit: () => ecrit(), note: () => note(), tab: T => tab(T), brouillon: f => brouillon(f), accueil: () => accueil(), quitte, redis: () => { const B = [...document.querySelectorAll('[data-pm]')].filter(b => b.id !== 'pmFiche' && b.getClientRects().length); if (EC.vue && B.length) B.forEach(fiche); else accueil(); },
  pose: () => { Pont.lie(P); }, ouvreTicket: k => { S.t = S.m.T[k]; alerte = null; for (const i in ouvA) delete ouvA[i]; },
  /* Abandonner : l'entreprise redevient celle d'avant la matinée */
  arrete() { quitte(); P = PME.ouvre(S.m.av); S.m = null; S.t = null; mode(); alerte = null; ecrit(); accueil(); vHaut(); toast('Matinée abandonnée. L\'entreprise est comme avant.'); },
  finit() {
    const m = S.m, no = Matin.note(P, m), h = Math.max(m.seul ? 0 : Math.max(m.am, ...m.T.map(t => t.am)), no.n < 10 ? 1 : 0), txt = PREUVE('pme', Matin.id, h, { v: m.s, k: ['tickets', 'diag'] }); BLOQUE.fin('pme', Matin.id); (S.f[Matin.id] = S.f[Matin.id] || []).push({ c: m.s, h, d: PROG.jour(), n: no.n });
    m.T.forEach(t => inscrit('Toi', K.trace(t))); S.finM = { dp: range(Brouillon.matinee(P, m, no, auj())), s: m.s, h: m.h, txt, no, ev: m.ev, T: m.T.map(t => ({ id: t.id, c: t.c, vi: t.vi, w: t.w, arr: t.arr, re: t.re, p: Matin.jugee(t), rep: t.rep, dem: t.no && t.no.dem })) };
    S.m = null; S.t = null; mode(); alerte = null; quitte(); ecrit(); page = 'jour'; accueil(); vHaut(); toast('✓ Matinée finie'); dispatchEvent(new Event('pme'));
  },
  remetA() { P = PME.ouvre(S.a.av); mode(); },
  arreteA() { quitte(); P = PME.ouvre(S.a.av); S.a = null; mode(); alerte = null; ecrit(); accueil(); vHaut(); toast('Abandonné. L\'entreprise est comme avant.'); },
  finitA() {
    const a = S.a, i = a.g === 'incident', F = Admin.FICHE[a.g], no = Admin.note(P, a), h = Math.max(a.seul ? 0 : a.am, no.n < 10 ? 1 : 0), txt = PREUVE('pme', F.id, h, { v: a.s, k: i ? Admin.IN[a.s].k : Admin.CH[a.s].k }); BLOQUE.fin('pme', F.id); (S.f[F.id] = S.f[F.id] || []).push({ c: a.s, h, d: PROG.jour(), n: no.n });
    inscrit('Toi', i ? `Incident grave, de ${Matin.heure(a.h0)} à ${Matin.heure(a.re)}. ${a.rep.c} ${a.rep.a}` : `${Admin.ch(a).t}, ${a.re === 'fait' ? 'fait' : 'reporté'}. ${a.rep.c}`); S.finA = { dp: range(Brouillon.admin(P, a, no, auj())), g: a.g, s: a.s, v: a.v, re: a.re, txt, no, ev: a.ev, rep: a.rep };
    if (!i) P = PME.ouvre(a.av); S.a = null; mode(); alerte = null; quitte(); ecrit(); page = 'jour'; accueil(); vHaut(); toast(i ? '✓ Incident clos' : '✓ Changement clos'); dispatchEvent(new Event('pme'));
  } }, MP = MatinPage(OUTILS), AP = AdminPage(OUTILS);
/* La note : deux tableaux, chaque critère avec sa raison */
const vg = n => String(n).replace('.', ',');
function noteHtml(o) {
  if (!o) return ''; const T = (t, n, L) => `<div><h4>${t}<b>${vg(n)} sur 10</b></h4><ul>${L.map(c => `<li data-n="${c.p >= c.m ? 'plein' : c.p ? 'part' : 'nul'}"><b>${tx(c.n)}</b><i>${vg(c.p)} / ${c.m}</i><span>${tx(c.x)}</span></li>`).join('')}</ul></div>`;
  return `<h3>Ta note : ${vg(o.n)} sur 20</h3><div class="pm-note">${T('La démarche', o.d, o.dem)}${T('Le résultat', o.r, o.res)}</div>${o.d < 5 ? '<p class="empty">Une démarche sous 5 sur 10 : dans tes compétences, ce ticket compte comme « guidé ».</p>' : ''}`;
}
/* La fiche de carnet proposée après un ticket : les tests et les changements, à compléter avec ses mots */
function carnet(f) {
  const T = K.get(f.id), pas = e => e.k === 't' || e.k === 'e' && e.c ? `Tester : ${/^(fenêtre|test vers|navigateur) /.test(e.c) ? e.c : '`' + e.c + '`'} sur ${e.o}` : e.k === 'm' ? `Changer : ${e.z ? e.z.join(' ; ') : e.x}` : '', L = (f.cmp ? f.cmp.pro.L : f.j || []).map(pas).filter(Boolean);
  window.CARNET.neuf({ k: 'p', t: `Panne : ${T.t}`, x: [...new Set(L)].join('\n'), q: (f.rep || {}).v || '', act: ['pme', f.id] });
}
function bilan(f) {
  const T = K.get(f.id), c = K.cause(f), b = T.bilan, encore = f.fil ? '<button class="btn primary" data-hasard>Un autre cas, sans filet</button>' : `<button class="btn primary" data-seul="${f.id}">Même plainte, autre panne, sans aide</button>`;
  if (f.ab) return `<div class="card pm-fin"><h2 class="q">Ticket abandonné</h2><h3>Ce qui s'était passé</h3><p>${tx(c.cause)}</p><p>${tx(c.fait)}</p>${compar(f)}<h3>Le piège classique</h3><p>${tx(b.piege)}</p><div class="actions">${encore}<button class="btn" data-nt>Noter cette procédure</button><button class="btn" data-ok>Terminé</button></div></div>`;
  return `<div class="card pm-fin"><div class="ci-done">${svgI('check')}Ticket fermé. ${tx(f.txt)}</div><h3>Ce qui s'était passé</h3><p>${tx(c.cause)}</p><p class="empty">${f.nq} question${f.nq > 1 ? 's' : ''} posée${f.nq > 1 ? 's' : ''}, ${f.ne} essai${f.ne > 1 ? 's' : ''} demandé${f.ne > 1 ? 's' : ''} à ${esc(K.prenom(f.w))}, ${f.min} min.</p>
   ${f.cmp ? compar(f) : ''}${noteHtml(f.no)}
   ${!f.no && f.reste.length ? `<h3>Ça marche, mais il reste</h3><ul>${f.reste.map(x => `<li>${tx(x)}</li>`).join('')}</ul>` : ''}
   <h3>Ton compte rendu et un modèle</h3><div class="pm-cmp"><dl class="pm-cr"><dt>Cause</dt><dd>${par(f.rep.c)}</dd><dt>Fait</dt><dd>${par(f.rep.a)}</dd><dt>Vérifié</dt><dd>${par(f.rep.v)}</dd></dl><dl class="pm-cr mod"><dt>Cause</dt><dd>${tx(c.cause)}</dd><dt>Fait</dt><dd>${tx(c.fait)}</dd><dt>Vérifié</dt><dd>${tx(T.verifie)}</dd></dl></div>
   <p class="empty">${f.manque.length ? `Pas trouvé dans tes textes : ${tx(f.manque.map(x => x.replace(/^./, a => a.toLowerCase())).join(' ; '))}. ` : ''}L'appli cherche des mots, elle ne juge pas ton style : compare toi-même.</p>${f.j && f.j.length && !f.cmp ? `<details class="ci-notion"><summary>${svgI('list')}<span>Le déroulé de ton intervention</span></summary>${lignes(T, f.w, f.j)}</details>` : ''}
   ${brouillon(f)}<h3>À retenir</h3><ul>${b.retenir.map(x => `<li>${tx(x)}</li>`).join('')}</ul><h3>Le piège classique</h3><p>${tx(b.piege)}</p><h3>Dans une vraie entreprise</h3><p>${tx(b.vrai)}</p>
   <div class="actions">${encore}<button class="btn" data-nt>Noter cette procédure</button><button class="btn" data-ok>Terminé</button></div></div>`;
}

/* ---------- L'accueil ---------- */
const cote = () => `<div class="card pm-cote">${EC.cartes()}
  <h3>Les personnes</h3><ul class="pm-g">${Object.values(G).map(g => `<li><b>${esc(g.n)}</b><small>${tx(g.r)}, ${tx(g.lieu)}${g.poste ? ` · ${esc(g.poste)}` : ''}</small></li>`).join('')}</ul></div>`;
/* Le brouillon du dossier professionnel (6-brouillon.js) : rangé par DP_RANGE, dans 34-dossier-professionnel.js */
const auj = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const range = e => e && window.DP_RANGE(e);
const brouillon = f => f.dp ? `<p class="pm-dp">${svgI('doc')}<span>Un brouillon t'attend dans ton dossier professionnel, étiqueté « simulation ». <button class="link" data-dp="${esc(f.dp)}">Le relire</button></span></p>` : '<p class="empty">Une note sous 10 sur 20 n\'ajoute pas de brouillon à ton dossier professionnel.</p>';
/* Le titre reprend la plainte d'origine ; un autre message a son propre titre */
const titreT = t => t.mi ? `Message de ${G[t.w].n}` : `« ${K.get(t.id).t} »`;
const NIV = { 1: ['Support', 'Chaque message est vague, comme souvent. L\'appli tire une panne au hasard derrière lui, d\'abord dans une famille que tu n\'as pas encore réussie. La personne, son message et les valeurs changent aussi. À la fin, tu reçois une note : la moitié pour ta démarche, la moitié pour le résultat.'],
  2: ['Technicien', 'Ici, la panne traverse le réseau, Windows et Linux. Il peut y en avoir deux à la fois, et certaines ne sont pas chez nous : tu décides alors de passer la main, avec des preuves. À faire après deux ou trois tickets de support.'],
  3: ['Administrateur', 'Ici, tu décides. Tu prépares un changement avant de toucher, ou tu conduis un incident qui arrête tout. À faire après les tickets de technicien.'] };
const tete = n => `<div class="pm-tete"><h3>${NIV[n][0]}</h3><p>${tx(NIV[n][1])}</p></div>`;
function choix(niv) {
  return `${tete(niv)}<div class="pm-tks">` + K.T.filter(T => (T.niv || 1) === niv).map(T => { const F = S.f[T.id] || [], n = F.length, d = F.filter(x => x.n != null).pop(); return `<div class="card pm-tk"><span class="eyebrow">Environ ${T.min} min${n ? ` · ${(k => `${k} panne${k > 1 ? 's' : ''} trouvée${k > 1 ? 's' : ''}`)(new Set(F.map(x => x.c)).size)} sur ${T.C.length}` : ''}${d ? ` · dernière note : ${vg(d.n)} sur 20` : ''}</span><h3>« ${tx(T.t)} »</h3><p>${tx(T.tirage)}</p><div class="actions">${n ? `<button class="btn primary" data-seul="${T.id}">Autre panne, sans aide</button><button class="btn" data-prend="${T.id}">Avec aide</button>` : `<button class="btn primary" data-prend="${T.id}">Prendre le ticket</button>`}</div></div>`; }).join('') + '</div>';
}
/* Le mode sans filet : proposé d'abord après deux tickets réussis, sinon plus bas */
const pret = () => K.T.filter(T => (S.f[T.id] || []).length).length > 1;
const hasard = () => { const F = Object.values(S.f).flat().filter(x => x.tm).slice(-1)[0]; return `<div class="card pm-carte"><span class="eyebrow">Sans filet${F ? ` · la dernière fois : ${+F.tm} min pour toi, ${+F.tp} min pour un professionnel` : ''}</span><h3>Un cas complet, comme au travail</h3><p>Un message arrive, et c'est tout : ni étapes, ni pistes, ni aide, et l'appli ne dit pas si c'est réparé. C'est toi qui dis que tu as terminé. Ensuite, elle compare ta démarche à celle d'un professionnel : le temps perdu, les risques pris.</p>${pret() ? '' : '<p class="empty">À faire après deux tickets de support réussis : tu connaîtras déjà la maison.</p>'}<div class="actions"><button class="btn${pret() ? ' primary' : ''}" data-hasard>Commencer sans filet</button></div></div>`; };
const PAGES = [['jour', 'Aujourd\'hui'], ['doc', 'Documentation'], ['hist', 'Historique']];
function accueil() {
  charge(); if (EC.vue) return; const mf = pick.querySelector('[data-mfile],[data-afile]'), lus = mf && [...mf.querySelectorAll('details[open]')].map(d => d.dataset.d); pick.hidden = false; const TT = [...K.T, Matin, ...Object.values(Admin.FICHE)], ok = TT.filter(T => (S.f[T.id] || []).length).length;
  let h = LabUI.tete('L\'entreprise', `La ${PME.NOM}, 24 personnes, un siège et une agence. Tu en es le technicien. Elle est inventée, mais tout y est relié : un câble débranché rend vraiment le serveur injoignable.`, 'pmNb', 'Tickets réussis') + `<div class="seg" role="group" aria-label="Partie">${PAGES.map(([k, t]) => `<button data-pg="${k}" aria-pressed="${k === page}">${t}</button>`).join('')}</div>`;
  if (page === 'jour') h += `<div class="pm-jour"><div class="pm-main">${S.a ? AP.file() : S.m ? MP.file() + (S.t ? '<div class="card ci-brief" id="pmFiche"></div>' : '') : S.t ? '<div class="card ci-brief" id="pmFiche"></div>' : (S.fin ? bilan(S.fin) : '') + (S.finM ? MP.bilan(S.finM) : '') + (S.finA ? AP.bilan(S.finA) : '') + (alerte ? `<div class="pm-al" role="alert">${svgI('alert')}<div>${alerte.map(x => `<p>${tx(x)}</p>`).join('')}<button class="btn mini" data-neuf>Remettre l'entreprise en état</button></div></div>` : '') + (S.fin || S.finM || S.finA ? '' : (pret() ? hasard() : '') + (Object.values(S.f).some(F => F.length) ? MP.carte() + choix(1) : choix(1) + MP.carte()) + choix(2) + (pret() ? '' : hasard()) + tete(3) + AP.cartes())}</div>${cote()}</div>`;
  if (page === 'doc') h += `<div class="card pm-doc">${doc()}<p class="empty">La documentation dit ce qui doit être. Une panne, c'est souvent une différence entre elle et la réalité.</p></div>`;
  if (page === 'hist') h += `<div class="card pm-doc"><h3>Noter un changement</h3><label class="pm-l">Ce que tu as changé, pourquoi, et comment revenir en arrière<textarea class="castx" rows="2" id="pmNote"></textarea></label><div class="actions"><button class="btn" data-note>Ajouter à l'historique</button></div>${S.h.length ? `<ul class="pm-h">${S.h.map(hist).join('')}</ul>` : '<p class="empty">Rien pour l\'instant. Chaque ticket fermé s\'écrit ici.</p>'}</div><p class="foot"><button class="link" data-neuf>${arme === 'neuf' ? 'Confirmer : toutes les machines reviennent à leur état de départ' : 'Remettre toute l\'entreprise à son état de départ'}</button></p>`;
  pick.innerHTML = h; LabUI.prog('pmNb', ok, TT.length); if (S.m || S.a) { (S.a ? AP : MP).cable(pick); if (lus) pick.querySelectorAll('[data-mfile]>details,[data-afile]>details').forEach(d => { d.open = lus.includes(d.dataset.d); }); } const F = el('pmFiche'); if (F) fiche(F);
  const tous = (s, f) => pick.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); });
  tous('.pm-cote [data-va]', b => va(b.dataset.va)); tous('[data-pg]', b => { page = b.dataset.pg; accueil(); pick.querySelector(`[data-pg="${page}"]`).focus(); });
  tous('[data-prend]', b => commence(b.dataset.prend)); tous('[data-seul]', b => commence(b.dataset.seul, 1)); tous('[data-matin]', b => matin(b.dataset.matin ? 1 : 0)); tous('[data-nt]', () => carnet(S.fin)); tous('[data-hasard]', () => commence(K.surprise(S.f, S.der, Math.random()), 1, null, 1)); tous('[data-dp]', b => window.DP_OUVRE(b.dataset.dp)); tous('[data-admin]', b => { const [g, s] = b.dataset.admin.split(':'); admin(g, s ? 1 : 0); }); tous('[data-ok]', () => { S.fin = null; S.finM = null; S.finA = null; ecrit(); accueil(); vHaut(); });
  tous('[data-note]', () => { const v = el('pmNote').value.trim(); if (!K.assez(v)) return toast('Écris au moins une phrase.'); inscrit('Toi', v); ecrit(); accueil(); });
  tous('[data-neuf]', b => { if (page === 'hist' && arme !== 'neuf') { arme = 'neuf'; b.textContent = 'Confirmer : toutes les machines reviennent à leur état de départ'; setTimeout(() => { arme = ''; if (b.isConnected) b.textContent = 'Remettre toute l\'entreprise à son état de départ'; }, 5000); return; }
    arme = ''; P = PME.neuve(); const t = S.t || S.m || S.a; if (t) { S.t = null; S.m = null; S.a = null; mode(); } alerte = null; inscrit('Toi', `Entreprise remise à son état de départ.${t ? ' Le travail en cours est abandonné.' : ''}`); ecrit(); accueil(); toast('L\'entreprise est comme au premier jour.'); });
}
pick.addEventListener('labs', () => { quitte(); accueil(); });
return { va, accueil, commence, matin, admin, quitte, get S() { return S; }, get P() { return P; }, get vue() { return EC.vue; }, ecrit };
})();
window.PME_RENDER = () => PmeUI.accueil();
