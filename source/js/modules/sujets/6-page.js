/* =====================================================================
   La page « Examen complet » : choisir un sujet, travailler dans les simulateurs, répondre au questionnaire, passer l'entretien, lire la correction. On peut aussi ne passer que la partie pratique.

   Le sujet vient de son numéro (1-societe.js). Les machines s'ouvrent dans les écrans des labs, prêtés à cette page (pme/5-ecrans.js).
   Pendant l'épreuve : rien ne dit si une demande est réussie, l'Assistant est retiré, et le temps continue si l'appli est fermée.
   Trois blocs du titre au choix (bl : 1 support, 2 infrastructure, 3 maintien ; absent d'une ancienne copie = 2), chacun avec ses durées. Trois parties : ph '' la pratique, 'q' le questionnaire (4-questions.js), 'o' l'entretien (5-entretien.js). Entre deux parties, f vaut 1 : le temps est arrêté, et la correction reste cachée.
   Enregistré dans tssr2-sujet : { v, ad, cp, bl : derniers choix (cp : examen complet),
     e : épreuve en cours { no, ad, bl, c : complet, ph, f, t0, p : l'entreprise, tx : les textes écrits, par demande, m : { p, q, o } minutes, n : la note de la pratique, q : les questions, rq : les réponses, o : les sujets de l'entretien, ro : les réponses, k : l'étape },
     r : dernière copie rendue { no, ad, bl, min, tout, p, tx, n, q, o : les notes du questionnaire et de l'entretien, g : la note globale }, h : [{ no, ad, bl, d, s, min, g }] }.
   ===================================================================== */
const SujetUI = (() => {
const KEY = PROG.nom('sujet'), sec = document.getElementById('sujets'), pick = document.getElementById('sjPick'); if (!sec) return {};
const esc = LabUI.esc, tx = s => typo(esc(s)), par = s => String(s).split('\n').map(tx).join('<br>'), G = Demandes, K = Correction, J = Entretien, DURS = { 1: { '': 135, q: 30, o: 30 }, 2: { '': 135, q: 45, o: 30 }, 3: { '': 105, q: 45, o: 30 } }, NOMS = { '': 'Partie pratique', q: 'Questionnaire', o: 'Entretien' }, MIN = 6e4;
const BLOC = { 1: ['Support', 'Tu mets des postes en service, tu dépannes une personne, tu écris au personnel et tu tiens le parc à jour.'], 2: ['Infrastructure', 'Tu travailles sur un routeur, des switchs, un serveur Windows et un serveur Linux.'], 3: ['Maintien', 'Tu restaures, tu automatises, tu mets à jour, tu surveilles et tu protèges ce qui existe déjà.'] }, bl = x => x && BLOC[x.bl] ? x.bl : 2, DUR = () => DURS[bl(v || S)], nbQ = b => Object.values(Questions.NB[b]).reduce((a, x) => a + x, 0), MOTS = { 10: 'Dix', 12: 'Douze' };
let S = null, P = null, v = null, att = 0, arme = '', no = 0, vu = 'p'; const ouv = new Set();

/* ---------- Enregistrer, reprendre ---------- */
const lit = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const garde = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
/* L'entreprise de l'épreuve en cours, ou de la dernière copie rendue. Illisible : on repart du sujet neuf, sans rien inventer. */
function charge() {
  if (S) return; S = Object.assign({ v: 1, ad: 0, cp: 1, bl: 2, e: null, r: null, h: [] }, lit()); P = null; const x = S.e || S.r; document.body.classList.toggle('sans-aide', !!S.e); if (!x) { v = null; return; }
  if (!x.tx) { x.tx = x.t ? { panne: x.t } : {}; delete x.t; } v = Societe.tire(x.no, x.ad, bl(x)); try { P = Societe.ouvre(x.p); } catch (e) { console.error(e); if (S.e) { P = Societe.monte(v); toast('Les machines n\'ont pas pu être relues : elles sont comme au début du sujet.'); } else S.r = null; }
}
const ecrit = () => { clearTimeout(att); att = 0; if (!S || !S.e || !P) return; if (!phase() && !S.e.f) S.e.p = Societe.sauve(P); garde(); };
const note = () => { if (S && S.e && !att) att = setTimeout(ecrit, 400); };
addEventListener('pagehide', () => { if (att) ecrit(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && att) ecrit(); });
/* Une autre fenêtre a continué l'épreuve : elle a raison */
PROG.partage(KEY, {}, [], () => { clearTimeout(att); att = 0; EC.quitte(); S = null; charge(); if (!sec.hidden) accueil(); return false; });

/* ---------- Le temps ---------- */
const phase = () => S.e.ph || '', reste = () => S.e.f ? Infinity : S.e.t0 + DUR()[phase()] * MIN - Date.now(), deux = n => String(n).padStart(2, '0');
const heure = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 3600)} h ${deux(Math.floor(s % 3600 / 60))} min ${deux(s % 60)} s`; };
const duree = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${deux(m % 60)}`;
setInterval(() => { if (!S || !S.e || S.e.f) return; if (reste() <= 0) return rendre(1); const t = heure(reste()); document.querySelectorAll('[data-sj]').forEach(e => { if (e.textContent !== t) e.textContent = t; }); }, 500);

/* ---------- Les écrans ---------- */
const SOUS = { net: () => 'Routeur, switchs, câbles et les autres postes', srv: () => 'Annuaire, DNS, DHCP · Windows Server', cli: () => `Poste de ${v.gens[0].p} ${v.gens[0].n} · Windows 11`, lin: () => 'Intranet · Debian 12' };
const EC = Ecrans({ sec, pick, nom: 'L\'examen', P: () => P, sous: k => SOUS[k](), brief: B => colonne(B), fait() {}, note, revient: () => accueil(), seul: () => !!(S && S.e) });

/* ---------- Le dossier ---------- */
const tab = T => `<div class="nl-tw"><table class="pm-t"><tr>${T[0].map(x => `<th>${esc(x)}</th>`).join('')}</tr>${T.slice(1).map(l => `<tr>${l.map((x, i) => `<td data-l="${esc(T[0][i])}"${x ? '' : ' class="pm-nul"'}>${tx(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
function doc() {
  const n = Societe.noms(v), b = v.b + '.', g = v.gens, h = x => `<h3 class="pm-h4">${x}</h3>`, li = L => `<ul>${L.map(x => `<li>${tx(x)}</li>`).join('')}</ul>`;
  return h('Machines') + tab([['Machine', 'Adresse', 'Rôle', 'Branchée sur'], [n.r, b + '254', 'Routeur, sortie vers Internet', `${n.s1}, Gi0/1`], [n.s1, b + '2', 'Switch des bureaux', ''], [n.s2, b + '3', 'Switch de l\'étage', `${n.s1}, Gi0/2`], ['SRV-DC1', b + '10', 'Annuaire tssr.lan, DNS, DHCP (Windows Server)', `${n.s1}, Fa0/1`], ['SRV-WEB', b + '30', 'Intranet : nginx, site dans /var/www/intranet (Debian 12)', `${n.s1}, Fa0/2`], ['CLI-W11', 'DHCP', `Poste de ${g[0].p} ${g[0].n}`, `${n.s1}, Fa0/3`], ['PC-ADMIN', b + '20', 'Ton poste', `${n.s1}, Fa0/4`], [n.a, 'DHCP', `Poste de ${g[1].p} ${g[1].n}`, `${n.s2}, Fa0/1`], [`${n.n1}, ${n.n2}`, '', 'Postes neufs, pas encore réglés', `${n.s2}, Fa0/${v.pa} et Fa0/${v.pb}`]])
    + h('Réseau des bureaux') + li([`VLAN ${v.vb}, ${b}0/24, passerelle ${b}254.`, `SRV-DC1 donne les adresses ${b}100 à ${b}199.`, 'Les liens entre les switchs et vers le routeur sont des trunks avec une liste de VLAN autorisés.', 'Le routeur traduit les adresses privées vers Internet (NAT).'])
    + h('Noms du DNS') + tab([['Nom', 'Type', 'Mène à'], ['srv-web.tssr.lan', 'A', b + '30'], ['intranet.tssr.lan', 'CNAME (alias)', 'srv-web.tssr.lan']])
    + h('Personnes') + tab([['Nom', 'Service', 'Compte'], ...g.map(x => [`${x.p} ${x.n}`, x.s, x.sam])])
    + h('Accès') + li(['SRV-DC1 : la session Administrateur est déjà ouverte.', `CLI-W11 : le compte d'une personne, mot de passe ${P.mdp} (donné pour la simulation). PowerShell y est ouvert sans session.`, 'SRV-WEB : compte dimitri, mot de passe tssr (sudo le demande).', 'Routeur et switchs : console, sans mot de passe dans cette simulation.']);
}
const lieu = D => D.l === 'Plan du réseau' ? 'Sur le plan du réseau' : D.l === 'À toi de trouver' || D.id === 'annonce' ? D.l : 'Sur ' + D.l;
const dem = D => D.dem(v).map(x => `<p>${tx(x)}</p>`).join('');
const cr = D => `<label class="pm-l">${tx(D.texte.l)}<textarea class="castx" rows="${D.id === 'annonce' ? 7 : 4}" data-cr="${D.id}" placeholder="${esc(D.texte.ph)}">${esc(S.e.tx[D.id] || '')}</textarea></label>`;
/* La colonne d'une machine ouverte */
function colonne(B) {
  const y = B.scrollTop, L = G.liste(v), e = S.e;
  B.innerHTML = `<header class="lb-h"><h2 class="q">${tx(v.soc)}</h2><p class="lb-m"><span>Bloc ${v.bl}, sujet n° ${v.no}</span>${e ? `<span data-sj>${heure(reste())}</span>` : '<span>Copie rendue</span>'}</p></header>${EC.allers()}${e ? '' : '<p class="empty">Tu relis tes machines. Ce que tu changes ici ne compte plus et n\'est pas enregistré.</p>'}
   ${L.map((D, i) => `<details class="ci-notion" data-d="${D.id}"><summary><b class="sj-n">${i + 1}</b><span>${tx(D.t)}</span></summary>${dem(D)}${D.texte && e ? cr(D) : ''}</details>`).join('')}
   <details class="ci-notion" data-d="doc"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>`;
  B.querySelectorAll('details').forEach(d => { d.open = ouv.has(d.dataset.d); d.ontoggle = () => { d.open ? ouv.add(d.dataset.d) : ouv.delete(d.dataset.d); }; }); B.scrollTop = y; cable(B);
}
function cable(B) {
  B.querySelectorAll('[data-va]').forEach(b => { b.onclick = () => EC.va(b.dataset.va); });
  B.querySelectorAll('[data-cr]').forEach(t => { t.oninput = () => { S.e.tx[t.dataset.cr] = t.value; note(); }; });
}

/* ---------- Commencer, rendre, abandonner ---------- */
const hasard = () => 1 + Math.floor(Math.random() * Societe.MAX);
function commence(n, ad, cp, b) {
  EC.quitte(); S = Object.assign({ h: [] }, S, { ad: ad ? 1 : 0, bl: BLOC[b] ? b : 2, r: null }); v = Societe.tire(n, ad, S.bl); P = Societe.monte(v); S.e = { no: n, ad: ad ? 1 : 0, bl: S.bl, c: cp ? 1 : 0, ph: '', t0: Date.now(), p: null, tx: {}, m: {} }; ouv.clear(); no = 0; arme = '';
  document.body.classList.add('sans-aide'); const x = document.getElementById('bipV'); if (x && !x.hidden) x.querySelector('.bv-x').click(); ecrit(); accueil(); vHaut();
}
/* Rendre la partie en cours. Dans un examen complet, la suivante attend, et rien n'est corrigé à l'écran avant la fin. */
function rendre(tout) {
  if (!S || !S.e || S.e.f) return; const e = S.e, ph = phase(); EC.quitte(); clearTimeout(att); att = 0; arme = ''; e.m = e.m || {}; e.m[ph || 'p'] = Math.min(DUR()[ph], Math.max(1, Math.round((Date.now() - e.t0) / MIN)));
  if (!ph) { e.p = Societe.sauve(P); e.n = K.note(P, v, e.tx); e.n.tout = tout ? 1 : 0; }
  if (ph === 'o' || !e.c) return finit(tout);
  e.ph = ph ? 'o' : 'q'; e.f = 1; garde(); if (tout) toast(`${NOMS[ph]} : le temps est écoulé, ta copie est rendue.`); if (sec.hidden) return; accueil(); vHaut();
}
/* Le questionnaire et l'entretien sont préparés au moment où ils commencent : le jury a la copie sous les yeux */
function suite() {
  const e = S.e; if (e.ph === 'q') { e.q = Questions.tire(v); e.rq = e.q.map(() => ''); } else { e.o = J.tire(v, e.n); e.ro = e.o.map(() => ({ a: '', b: '', c: '' })); e.k = 0; }
  Pont.lie(P); e.f = 0; e.t0 = Date.now(); arme = ''; garde(); accueil(); vHaut();
}
/* Toutes les notes, d'un coup */
function finit(tout) {
  const e = S.e, n = e.n, cas = v.no * 2 + v.ad + (v.bl === 2 ? 0 : v.bl * 1e5), q = e.rq ? Questions.note(e.q, e.rq) : null, o = e.ph === 'o' && e.ro && !e.f ? J.note(P, v, n, e.o, e.ro) : null, g = q && o ? J.global(n, q, o) : null;
  S.r = { no: v.no, ad: v.ad, bl: v.bl, min: e.m.p, m: e.m, tout: n.tout, p: e.p, tx: e.tx, n, q, o, g }; S.e = null; vu = 'p'; arme = ''; S.h.unshift({ no: v.no, ad: v.ad, bl: v.bl, d: PROG.jour(), s: n.sur20, min: e.m.p, g }); S.h.length = Math.min(S.h.length, 60); document.body.classList.remove('sans-aide'); garde();
  /* Une demande entièrement juste est une preuve (le ticket écrit d'un dépannage, lu par recherche de mots, ne compte pas). Ensuite le corrigé est ouvert : refaire le même sujet le jour même ne prouve plus rien. */
  for (const x of n.L) { if (x.id === 'panne' || x.id === 'depanne' ? x.Q.slice(0, 2).every(q => q.got === q.p) : x.got === x.max) PREUVE('sujet', x.id, 0, { v: cas }); AIDE('sujet', x.id, cas); }
  if (sec.hidden) return toast('Le temps de l\'examen est écoulé : ta copie est rendue.'); accueil(); vHaut(); if (tout) toast('Le temps est écoulé : ta copie est rendue.');
}
function abandonne() { EC.quitte(); clearTimeout(att); att = 0; S.e = null; P = null; v = null; arme = ''; document.body.classList.remove('sans-aide'); garde(); accueil(); vHaut(); }

/* ---------- Les trois états de la page ---------- */
const nb = x => String(x).replace('.', ','), pts = (a, b) => `${nb(a)} sur ${b}`, jour = d => new Date(d * 864e5).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
function choix() {
  if (!no) no = hasard(); const D = DURS[S.bl], c = (k, t) => `<button data-ad="${k}" aria-pressed="${S.ad === k}">${t}</button>`;
  return `<div class="card sj-choix"><h3>Nouveau sujet</h3><p>Une entreprise inventée, ${S.ad ? 'sept' : 'six'} demandes sur des machines simulées. ${BLOC[S.bl][1]}</p>
    <div class="sj-r"><div><span class="sj-l" id="sjB">Bloc du titre</span><div class="seg" role="group" aria-labelledby="sjB">${Object.keys(BLOC).map(b => `<button data-bl="${b}" aria-pressed="${S.bl === +b}">${b} · ${BLOC[b][0]}</button>`).join('')}</div></div></div>
    <ol class="sj-et sj-et3">${Object.keys(NOMS).slice(0, S.cp ? 3 : 1).map((k, i) => `<li><b class="sj-n">${i + 1}</b><span><b>${NOMS[k]}</b><small>${[S.ad ? 'Les sept demandes, sur les machines' : 'Les six demandes, sur les machines', 'Calculs, sorties à lire, documentation en anglais', 'Le jury t\'interroge sur ce que tu as fait'][i]}</small></span><i>${duree(D[k])}</i></li>`).join('')}</ol>
    <div class="sj-r"><div><span class="sj-l" id="sjC">Épreuve</span><div class="seg" role="group" aria-labelledby="sjC"><button data-cp="1" aria-pressed="${!!S.cp}">Examen complet</button><button data-cp="0" aria-pressed="${!S.cp}">Pratique seule</button></div></div>
    <div><span class="sj-l" id="sjA">Active Directory</span><div class="seg" role="group" aria-labelledby="sjA">${c(0, 'Sans')}${c(1, 'Avec')}</div></div>
    <label class="sj-l"><span class="sj-l">Numéro du sujet</span><span><input type="text" inputmode="numeric" id="sjNo" value="${no}" maxlength="4" autocomplete="off"><button class="btn mini" data-de type="button">${svgI('dice')}Un autre</button></span></label></div>
    <div class="actions"><button class="btn primary" data-go>Commencer l'épreuve</button></div>
    <p class="empty">Le numéro décide de tout : noms, adresses, VLAN, demandes et panne. Le même numéro redonne le même sujet. ${S.ad ? '' : 'Choisis « Avec » quand tu auras vu les comptes et les partages Active Directory en cours.'}</p>
    <ul class="sj-reg"><li>Aucune aide, et rien ne te dit si c'est juste avant la fin. L'Assistant est retiré.</li><li>Le chronomètre continue si tu fermes l'appli. À la fin du temps, ta copie est rendue comme elle est.</li>${S.cp ? '<li>Entre deux parties, le temps s\'arrête : tu peux faire une pause, ou continuer un autre jour.</li>' : ''}<li>La correction regarde le résultat, pas tes commandes : toute solution qui marche est acceptée.</li></ul></div>`;
}
const hist = () => S.h.length ? `<div class="card pm-doc"><h3>Tes copies</h3><div class="nl-tw"><table class="pm-t"><tr><th>Bloc</th><th>Sujet</th><th>Examen complet</th><th>Pratique</th><th>Temps</th><th>Jour</th><th></th></tr>${S.h.slice(0, 12).map(x => `<tr><td>${bl(x)} · ${BLOC[bl(x)][0]}</td><td>n° ${x.no}${x.ad ? ', avec Active Directory' : ''}</td><td>${x.g != null ? `<b>${nb(x.g)} sur 20</b>` : '<span class="empty">pratique seule</span>'}</td><td>${nb(x.s)} sur 20</td><td>${duree(x.min)}</td><td>${jour(x.d)}</td><td><button class="link" data-re="${x.no}:${x.ad}:${bl(x)}">Refaire ce sujet</button></td></tr>`).join('')}</table></div></div>` : '';
const RENDS = () => ({ '': 'Rendre ma copie', q: 'Rendre le questionnaire', o: 'Arrêter l\'entretien' }[phase()]);
const barre = () => `<div class="card sj-bar"><div><b>${tx(v.soc)}</b><small>Bloc ${v.bl}, sujet n° ${v.no}${S.e.c ? ` · ${NOMS[phase()]}` : ''}</small></div><p role="timer" aria-label="Temps restant" data-sj>${heure(reste())}</p><button class="btn${phase() === 'o' ? '' : ' primary'}" data-rend>${arme === 'rend' ? 'Confirmer : rendre maintenant' : RENDS()}</button></div>`;
const quitter = () => `<p class="foot"><button class="link" data-stop>${arme === 'stop' ? 'Confirmer : abandonner, sans note' : 'Abandonner ce sujet'}</button></p>`;
/* Entre deux parties */
function pause() {
  const e = S.e, q = e.ph === 'q';
  return `<div class="card sj-choix"><h3>${tx(v.soc)} : bloc ${v.bl}, sujet n° ${v.no}</h3><ol class="sj-et">${Object.keys(NOMS).map((k, i) => { const m = e.m[k || 'p']; return `<li${k === e.ph ? ' aria-current="step"' : ''}><b class="sj-n">${m ? svgI('check') : i + 1}</b><span><b>${NOMS[k]}</b><small>${m ? `rendu, en ${duree(m)}` : k === e.ph ? 'à toi, quand tu veux' : 'ensuite'}</small></span><i>${duree(DUR()[k])}</i></li>`; }).join('')}</ol>
    <p>${q ? MOTS[nbQ(v.bl)] + ' questions, sur une seule page. Tu réponds dans l\'ordre que tu veux, et tu peux revenir en arrière. Prends une feuille pour les calculs.' : 'Le jury a regardé tes machines. Il pose cinq questions sur ce que tu as fait, une relance pour chacune, et te demande de montrer une preuve. Il n\'y a pas de retour en arrière.'}</p>
    <p class="empty">${q ? 'Tes machines sont fermées et ta note est cachée jusqu\'à la fin.' : 'Réponds d\'abord à voix haute, puis écris l\'essentiel : la correction lit ce que tu as écrit.'} Le temps est arrêté.</p>
    <div class="actions"><button class="btn primary" data-suite>${q ? 'Commencer le questionnaire' : 'Commencer l\'entretien'}</button><button class="btn" data-tot>${arme === 'tot' ? 'Confirmer : finir ici' : 'Finir ici et voir la correction'}</button></div></div>${quitter()}`;
}
/* Le questionnaire : une page, comme sur papier */
const sortie = d => `<figure class="sj-out"><figcaption>${tx(d.t)}</figcaption><pre tabindex="0">${esc(d.x)}</pre></figure>`;
function questions() {
  const e = S.e; let f = '';
  return `${barre()}<div class="card sj-dos sj-q">${e.q.map((Q, i) => { const T0 = f === Q.f ? '' : `<h3>${Questions.TITRES[f = Q.f]}</h3>`; return `${T0}${Q.doc && Q.f === 'anglais' ? sortie(Q.doc) : ''}<fieldset data-i="${i}"><legend><b class="sj-n">${i + 1}</b><span>${tx(Q.q)}</span></legend>${Q.doc && Q.f !== 'anglais' ? sortie(Q.doc) : ''}
    ${Q.o ? Q.o.map((o, j) => `<label class="sj-o"><input type="radio" name="sjq${i}" value="${j}"${String(e.rq[i]) === String(j) ? ' checked' : ''}><span>${tx(o)}</span></label>`).join('') : `<label class="sj-rep1"><span class="sr-only">Ta réponse à la question ${i + 1}</span><input type="text" data-rq="${i}" value="${esc(e.rq[i])}" autocomplete="off" spellcheck="false" placeholder="Ta réponse"></label>`}</fieldset>`; }).join('')}</div>
   <div class="card sj-fin"><p data-nr>${sansRep()}</p><button class="btn primary" data-rend>${arme === 'rend' ? 'Confirmer : rendre maintenant' : RENDS()}</button></div>${quitter()}`;
}
const sansRep = () => { const n = S.e.rq.filter(x => x === '').length; return n ? `${n} question${n > 1 ? 's' : ''} sans réponse.` : 'Toutes les questions ont une réponse.'; };
/* L'entretien : une question à la fois, puis sa relance et la preuve */
function entretien() {
  const e = S.e, i = e.k >> 1, x = e.o[i], r = e.ro[i], D = G.TOUT[x.id], der = e.k === e.o.length * 2 - 1;
  const zone = (c, t) => `<label class="pm-l"><span class="sr-only">${t}</span><textarea class="castx" rows="6" data-ro="${c}" placeholder="Réponds à voix haute, puis écris l'essentiel ici.">${esc(r[c])}</textarea></label>`;
  return `${barre()}<div class="card sj-dos sj-ent"><p class="sj-l">Question ${i + 1} sur ${e.o.length}${e.k % 2 ? ', la relance' : ''}</p>
    ${e.k % 2 ? `<blockquote>${tx(x.rq)}</blockquote>${zone('b', 'Ta réponse à la relance')}<blockquote>${tx(x.pq)}</blockquote><label class="pm-l">La commande que tu taperais, sur ${esc(x.pm)}<input type="text" class="sj-cmd" data-ro="c" value="${esc(r.c)}" autocomplete="off" spellcheck="false"></label>`
    : `<blockquote>${tx(x.q)}</blockquote><details class="ci-notion"><summary>${svgI('doc')}<span>Relire la demande</span></summary>${dem(D)}</details>${zone('a', 'Ta réponse')}`}
    <div class="actions"><button class="btn primary" data-pas>${der ? 'Finir l\'entretien' : e.k % 2 ? 'Question suivante' : 'J\'ai fini de répondre'}</button></div></div>${quitter()}`;
}
function epreuve() {
  const L = G.liste(v);
  return `${barre()}
   <div class="pm-jour"><div class="pm-main">
    <div class="card sj-dos"><h3>Ta mission</h3><p>${tx(`${v.soc} ${v.act}. Tu y passes la journée comme technicien. Fais les demandes dans l'ordre que tu veux : l'appel de la fin peut être plus pressé que le reste.`)}</p>
     <ol class="sj-dem">${L.map((D, i) => `<li><b class="sj-n">${i + 1}</b><div><h4>${tx(D.t)}</h4><small>${tx(lieu(D))}</small>${dem(D)}${D.texte ? cr(D) : ''}</div></li>`).join('')}</ol></div>
    ${quitter()}</div>
    <div class="sj-cote"><div class="card pm-cote">${EC.cartes()}</div><div class="card pm-doc">${doc()}</div></div></div>`;
}
/* Ce qu'il faut retravailler : les savoir-faire qui ont coûté le plus de points */
const reprises = r => { const T = {}, perd = q => { if (q.got < q.p) T[q.s] = (T[q.s] || 0) + q.p - q.got; }; r.n.L.forEach(D => D.Q.forEach(perd)); if (r.q) r.q.L.forEach(perd); return Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 4); };
const etat = q => q.got === q.p ? ['ok', 'check', 'Juste'] : q.got ? ['mi', 'info', 'En partie'] : ['ko', 'x', 'Manqué'];
function sol(D) { return D.rep(v, P).map(([m, L]) => `<div class="sj-sol"><b>${esc(m)}</b><pre>${esc(L.join('\n'))}</pre></div>`).join(''); }
/* La correction du questionnaire */
const repQ = (Q, a) => a === '' ? 'aucune' : Q.o ? Q.o[+a] : a;
function corQ(q) {
  let f = ''; return `<div class="card sj-cor sj-q"><header><h3>Questionnaire</h3><b>${pts(q.got, q.max)}</b></header>${q.L.map((Q, i) => { const [c, ic, t] = etat(Q), T0 = f === Q.f ? '' : `<h4>${Questions.TITRES[f = Q.f]}</h4>`; return `${T0}${Q.doc && Q.f === 'anglais' ? sortie(Q.doc) : ''}<ul><li data-e="${c}">${svgI(ic)}<div><span class="sr-only">${t}. </span><b>${i + 1}. ${tx(Q.q)}</b>${Q.doc && Q.f !== 'anglais' ? `<details class="ci-notion"><summary>${svgI('list')}<span>${tx(Q.doc.t)}</span></summary>${sortie(Q.doc)}</details>` : ''}
    <p>${Q.got ? '' : `Ta réponse : ${tx(repQ(Q, Q.a))}. `}<strong>Réponse : ${tx(Q.o ? Q.o[Q.r] : Q.r)}.</strong> ${tx(Q.d)}</p></div><i>${pts(Q.got, Q.p)}</i></li></ul>`; }).join('')}</div>`;
}
/* La correction de l'entretien : l'élève peut corriger ce que la recherche de mots n'a pas vu */
function corO(o) {
  const coche = (x, i, k) => `<ul class="sj-pt">${x.map((p, j) => `<li><label><input type="checkbox" data-pt="${i}:${k}:${j}"${J.vaut(p) ? ' checked' : ''}><span>${tx(p[0])}</span></label></li>`).join('')}</ul>`, rep = a => a ? `<p class="sj-dit">${par(a)}</p>` : '<p class="empty">Tu n\'as rien écrit.</p>', mod = m => `<details class="ci-notion"><summary>${svgI('mic')}<span>Ce qu'un bon candidat répond</span></summary><p>${tx(m)}</p></details>`;
  return `<div class="card sj-cor"><header><h3>Entretien</h3><b data-og>${pts(o.got, o.max)}</b></header><p>L'appli cherche des mots dans ce que tu as écrit : elle peut se tromper dans les deux sens. Relis chaque point et corrige la case, comme le ferait un jury exigeant. <span data-os>${soi(o)}</span></p></div>
   ${o.L.map((x, i) => `<div class="card sj-cor sj-ent"><header><h3>${i + 1}. ${tx(x.t)}</h3><b data-ox="${i}">${pts(x.got, x.max)}</b></header><blockquote>${tx(x.q)}</blockquote>${rep(x.a)}${coche(x.P, i, 'P')}${mod(x.m)}
     <blockquote>${tx(x.r.q)}</blockquote>${rep(x.r.a)}${coche(x.r.P, i, 'r')}${mod(x.r.m)}
     <blockquote>${tx(x.c.q)}</blockquote><ul><li data-e="${x.c.ok ? 'ok' : 'ko'}">${svgI(x.c.ok ? 'check' : 'x')}<div><b>${x.c.a ? `Sur ${esc(x.c.m)} : <code>${esc(x.c.a)}</code>` : 'Aucune commande.'}</b><p>${x.c.ok ? `La réponse le montre.${x.c.mod ? ' Pas sur tes machines, où ce n\'est pas en place, mais sur l\'entreprise corrigée.' : ''}` : `${x.c.a ? 'La réponse ne montre pas ce qui est demandé. ' : ''}Par exemple : <code>${esc(x.c.ex)}</code>`}</p>${x.c.x ? sortie({ t: x.c.m, x: x.c.x }) : ''}</div><i>${pts(x.c.ok ? 2 : 0, 2)}</i></li></ul></div>`).join('')}`;
}
const soi = o => o.soi ? `Tu as changé ${o.soi} case${o.soi > 1 ? 's' : ''}.` : '';
function corrige() {
  const r = S.r, n = r.n, L = G.liste(v), R = reprises(r), g = r.g != null, autres = S.h.slice(1).filter(x => bl(x) === v.bl).map(x => g ? x.g : x.s).filter(x => x != null);
  return `<div class="card sj-note"><div class="sj-20"><b>${nb(g ? r.g : n.sur20)}</b><span>sur 20</span></div><div><h3>${tx(v.soc)} : bloc ${v.bl}, sujet n° ${r.no}</h3><p>${g ? `La pratique compte pour 60 %, le questionnaire et l'entretien pour 20 % chacun.` : `Partie pratique : ${pts(n.got, n.max)} points, en ${duree(r.min)}${r.tout ? ' : le temps était écoulé' : ''}.`} ${autres.length ? `Ta meilleure note d'avant sur ce bloc : ${nb(Math.max(...autres))} sur 20.` : 'C\'est ta première copie sur ce bloc.'}</p>
     <p class="empty">Ce barème est celui de l'appli, pas celui du jury.${g ? ' Un vrai jury ne calcule pas de moyenne : il juge l\'ensemble.' : ' Un vrai jury écoute aussi tes explications.'}</p><div class="actions"><button class="btn primary" data-nv>Nouveau sujet</button><button class="btn" data-re="${r.no}:${r.ad}:${bl(r)}">Refaire celui-ci</button></div></div></div>
   ${r.q || r.o ? `<div class="seg sj-vue" role="group" aria-label="Partie à relire">${[['p', 'Pratique', n], ['q', 'Questionnaire', r.q], ['o', 'Entretien', r.o]].filter(x => x[2]).map(([k, t, x]) => `<button data-vu="${k}" aria-pressed="${k === vu}">${t} : ${nb(x.sur20)} sur 20</button>`).join('')}</div>` : ''}
   ${vu === 'p' && n.casse.length ? `<div class="pm-al">${svgI('alert')}<div><p><b>Quelque chose qui marchait au début ne marche plus : ${nb(n.moins)} points en moins.</b></p>${n.casse.map(x => `<p>${tx(x)}.</p>`).join('')}</div></div>` : ''}
   <div class="pm-jour"><div class="pm-main">${vu === 'q' && r.q ? corQ(r.q) : vu === 'o' && r.o ? corO(r.o) : n.L.map((D, i) => { const X = L[i]; return `<div class="card sj-cor"><header><h3>${i + 1}. ${tx(D.t)}</h3><b>${pts(D.got, D.max)}</b></header>
     <ul>${D.Q.map(q => { const [c, ic, t] = etat(q); return `<li data-e="${c}">${svgI(ic)}<div><span class="sr-only">${t}. </span><b>${tx(q.n)}</b>${q.d ? `<p>${tx(q.d)}</p>` : ''}</div><i>${pts(q.got, q.p)}</i></li>`; }).join('')}</ul>
     ${X.texte && r.tx[D.id] ? `<details class="ci-notion"><summary>${svgI('pen')}<span>Ce que tu as écrit</span></summary><p>${par(r.tx[D.id])}</p></details>` : ''}
     <details class="ci-notion"><summary>${svgI('list')}<span>${X.cause ? 'La cause, et une réparation' : D.id === 'annonce' ? 'La demande, et un message possible' : 'La demande, et une solution'}</span></summary>${X.cause ? `<p>${tx(X.cause(v))}</p>` : dem(X)}${sol(X)}<p><b>Le piège.</b> ${tx(X.piege)}</p><p class="empty">C'est une solution parmi d'autres. Les fenêtres de Windows, ou une autre façon de faire, valent autant si le résultat est le même.</p></details></div>`; }).join('')}</div>
    <div class="sj-cote"><div class="card"><h3>À retravailler</h3>${R.length ? `<div class="sj-rep">${R.map(([k, p]) => `<button class="link" data-sav="${k}">${tx(window.SAVOIR_NOM(k))}</button><span>${window.SAVOIR_HC(k) ? 'hors cours, ' : ''}${nb(p)} point${p > 1 ? 's' : ''} perdu${p > 1 ? 's' : ''}</span>`).join('')}</div><p class="empty">Chaque lien ouvre le savoir-faire, avec les labs qui le font travailler.</p>` : '<p>Rien : tout est juste.</p>'}</div><div class="card pm-cote">${EC.cartes()}<p class="empty">Tes machines, comme tu les as rendues.</p></div></div></div>`;
}
const compteQ = () => { note(); const n = pick.querySelector('[data-nr]'); if (n) n.textContent = typo(sansRep()); };
/* Une case corrigée par l'élève : la note suit, et l'appli dit combien de cases il a changées */
function corriges(t) {
  const [i, k, j] = t.dataset.pt.split(':'), r = S.r, x = r.o.L[+i], p = (k === 'P' ? x.P : x.r.P)[+j]; p[2] = t.checked ? 1 : 0; J.compte(r.o); if (r.g != null) { r.g = J.global(r.n, r.q, r.o); const h = S.h[0]; if (h && h.no === r.no && h.ad === r.ad && bl(h) === bl(r)) h.g = r.g; } garde();
  const dit = (s, y) => { const e = pick.querySelector(s); if (e) e.textContent = typo(y); }; dit('[data-og]', pts(r.o.got, r.o.max)); dit(`[data-ox="${i}"]`, pts(x.got, x.max)); dit('[data-os]', soi(r.o)); dit('[data-vu="o"]', `Entretien : ${nb(r.o.sur20)} sur 20`); if (r.g != null) dit('.sj-20 b', nb(r.g));
}
function accueil() {
  charge(); if (EC.vue) return; if (S.e && reste() <= 0) return rendre(1); if (P) Pont.lie(P); pick.hidden = false; const f = pick.contains(document.activeElement);
  pick.innerHTML = S.e ? LabUI.tete('Examen complet', S.e.c ? 'La correction arrive à la fin des trois parties.' : 'La correction arrive quand tu rends ta copie.') + (S.e.f ? pause() : { '': epreuve, q: questions, o: entretien }[phase()]())
    : S.r ? LabUI.tete('Examen complet', 'Ta copie est corrigée. Lis d\'abord les points perdus : chacun dit pourquoi.') + corrige() + hist()
    : LabUI.tete('Examen complet', 'Un sujet neuf à chaque fois, corrigé d\'après ce que tu as obtenu.') + choix() + hist();
  const un = (s, g) => pick.querySelectorAll(s).forEach(b => { b.onclick = () => g(b); }), sur = (k, b, t, ok) => { if (arme === k) return ok(); arme = k; const nom = b.textContent; b.textContent = t; setTimeout(() => { if (arme === k) { arme = ''; if (b.isConnected) b.textContent = nom; } }, 5000); };
  cable(pick); if (f && !pick.contains(document.activeElement)) Volet.corps().focus({ preventScroll: true });
  const N = document.getElementById('sjNo'), lu = () => { const x = N ? +N.value.replace(/\D/g, '') : 0; return x >= 1 && x <= Societe.MAX ? x : 0; };
  un('[data-ad]', b => { no = lu() || no; S.ad = +b.dataset.ad; garde(); accueil(); pick.querySelector(`[data-ad="${S.ad}"]`).focus(); }); un('[data-de]', () => { N.value = no = hasard(); });
  un('[data-go]', () => { const x = lu(); if (!x) { N.focus(); return toast(`Écris un numéro entre 1 et ${Societe.MAX}.`); } commence(x, S.ad, S.cp, S.bl); });
  un('[data-bl]', b => { no = lu() || no; S.bl = +b.dataset.bl; garde(); accueil(); pick.querySelector(`[data-bl="${S.bl}"]`).focus(); });
  un('[data-re]', b => { const [n, a, k] = b.dataset.re.split(':'); S.r = null; v = P = null; S.ad = +a; S.bl = +k || 2; no = +n; garde(); accueil(); vHaut(); }); un('[data-nv]', () => { S.r = null; v = P = null; no = 0; garde(); accueil(); vHaut(); });
  un('[data-cp]', b => { no = lu() || no; S.cp = +b.dataset.cp; garde(); accueil(); pick.querySelector(`[data-cp="${S.cp}"]`).focus(); });
  un('[data-suite]', suite); un('[data-tot]', b => sur('tot', b, 'Confirmer : finir ici', () => finit(0))); un('[data-pas]', () => { if (++S.e.k >= S.e.o.length * 2) { S.e.k--; return rendre(0); } garde(); accueil(); vHaut(); const t = pick.querySelector('[data-ro]'); if (t) t.focus({ preventScroll: true }); });
  pick.querySelectorAll('[data-rq]').forEach(t => { t.oninput = () => { S.e.rq[+t.dataset.rq] = t.value.trim(); compteQ(); }; }); pick.querySelectorAll('.sj-o input').forEach(t => { t.onchange = () => { S.e.rq[+t.closest('[data-i]').dataset.i] = +t.value; compteQ(); }; });
  pick.querySelectorAll('[data-ro]').forEach(t => { t.oninput = () => { S.e.ro[S.e.k >> 1][t.dataset.ro] = t.value; note(); }; });
  un('[data-vu]', b => { vu = b.dataset.vu; accueil(); pick.querySelector(`[data-vu="${vu}"]`).focus({ preventScroll: true }); }); pick.querySelectorAll('[data-pt]').forEach(t => { t.onchange = () => corriges(t); });
  un('[data-rend]', b => sur('rend', b, 'Confirmer : rendre maintenant', () => rendre(0))); un('[data-stop]', b => sur('stop', b, 'Confirmer : abandonner, sans note', abandonne)); un('[data-sav]', b => window.SAVOIR_VOIR(b.dataset.sav));
}
pick.addEventListener('labs', () => { EC.quitte(); accueil(); });
charge();
return { accueil, commence, rendre, suite, finit, va: EC.va, quitte: EC.quitte, get S() { return S; }, get P() { return P; }, get v() { return v; }, get vue() { return EC.vue; }, ecrit };
})();
window.SUJETS_RENDER = () => SujetUI.accueil();
