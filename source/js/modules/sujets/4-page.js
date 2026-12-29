/* =====================================================================
   La page « Examen pratique » : choisir un sujet, travailler dans les simulateurs, rendre, lire la correction.

   Le sujet vient de son numéro (1-societe.js). Les machines s'ouvrent dans les écrans des labs, prêtés à cette page (pme/5-ecrans.js).
   Pendant l'épreuve : rien ne dit si une demande est réussie, l'Assistant est retiré, et le temps continue si l'appli est fermée.
   Enregistré dans tssr2-sujet : { v, ad : dernier choix, e : épreuve en cours { no, ad, t0, p : l'entreprise, t : compte rendu }, r : dernière copie rendue { no, ad, min, tout, p, t, n : la note }, h : [{ no, ad, d, s, min }] }.
   ===================================================================== */
const SujetUI = (() => {
const KEY = PROG.nom('sujet'), sec = document.getElementById('sujets'), pick = document.getElementById('sjPick'); if (!sec) return {};
const esc = LabUI.esc, tx = s => typo(esc(s)), par = s => String(s).split('\n').map(tx).join('<br>'), G = Demandes, K = Correction, DUR = 135, MIN = 6e4;
let S = null, P = null, v = null, att = 0, arme = '', no = 0; const ouv = new Set();

/* ---------- Enregistrer, reprendre ---------- */
const lit = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const garde = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
/* L'entreprise de l'épreuve en cours, ou de la dernière copie rendue. Illisible : on repart du sujet neuf, sans rien inventer. */
function charge() {
  if (S) return; S = Object.assign({ v: 1, ad: 0, e: null, r: null, h: [] }, lit()); P = null; const x = S.e || S.r; document.body.classList.toggle('sans-aide', !!S.e); if (!x) { v = null; return; }
  v = Societe.tire(x.no, x.ad); try { P = Societe.ouvre(x.p); } catch (e) { console.error(e); if (S.e) { P = Societe.monte(v); toast('Les machines n\'ont pas pu être relues : elles sont comme au début du sujet.'); } else S.r = null; }
}
const ecrit = () => { clearTimeout(att); att = 0; if (!S || !S.e || !P) return; S.e.p = Societe.sauve(P); garde(); };
const note = () => { if (S && S.e && !att) att = setTimeout(ecrit, 400); };
addEventListener('pagehide', () => { if (att) ecrit(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && att) ecrit(); });
/* Une autre fenêtre a continué l'épreuve : elle a raison */
PROG.partage(KEY, {}, [], () => { clearTimeout(att); att = 0; EC.quitte(); S = null; charge(); if (!sec.hidden) accueil(); return false; });

/* ---------- Le temps ---------- */
const reste = () => S.e.t0 + DUR * MIN - Date.now(), deux = n => String(n).padStart(2, '0');
const heure = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 3600)} h ${deux(Math.floor(s % 3600 / 60))} min ${deux(s % 60)} s`; };
const duree = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${deux(m % 60)}`;
setInterval(() => { if (!S || !S.e) return; if (reste() <= 0) return rendre(1); const t = heure(reste()); document.querySelectorAll('[data-sj]').forEach(e => { if (e.textContent !== t) e.textContent = t; }); }, 500);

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
const lieu = D => D.l === 'Plan du réseau' ? 'Sur le plan du réseau' : D.l === 'À toi de trouver' ? D.l : 'Sur ' + D.l;
const dem = D => D.dem(v).map(x => `<p>${tx(x)}</p>`).join('');
const cr = () => `<label class="pm-l">Compte rendu de l'appel<textarea class="castx" rows="4" data-cr placeholder="Cause, ce que tu as changé, comment tu as vérifié.">${esc(S.e.t)}</textarea></label>`;
/* La colonne d'une machine ouverte */
function colonne(B) {
  const y = B.scrollTop, L = G.liste(v), e = S.e;
  B.innerHTML = `<header class="lb-h"><h2 class="q">${tx(v.soc)}</h2><p class="lb-m"><span>Sujet n° ${v.no}</span>${e ? `<span data-sj>${heure(reste())}</span>` : '<span>Copie rendue</span>'}</p></header>${EC.allers()}${e ? '' : '<p class="empty">Tu relis tes machines. Ce que tu changes ici ne compte plus et n\'est pas enregistré.</p>'}
   ${L.map((D, i) => `<details class="ci-notion" data-d="${D.id}"><summary><b class="sj-n">${i + 1}</b><span>${tx(D.t)}</span></summary>${dem(D)}${D.texte && e ? cr() : ''}</details>`).join('')}
   <details class="ci-notion" data-d="doc"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>`;
  B.querySelectorAll('details').forEach(d => { d.open = ouv.has(d.dataset.d); d.ontoggle = () => { d.open ? ouv.add(d.dataset.d) : ouv.delete(d.dataset.d); }; }); B.scrollTop = y; cable(B);
}
function cable(B) {
  B.querySelectorAll('[data-va]').forEach(b => { b.onclick = () => EC.va(b.dataset.va); });
  B.querySelectorAll('[data-cr]').forEach(t => { t.oninput = () => { S.e.t = t.value; note(); }; });
}

/* ---------- Commencer, rendre, abandonner ---------- */
const hasard = () => 1 + Math.floor(Math.random() * Societe.MAX);
function commence(n, ad) {
  EC.quitte(); S = Object.assign({ h: [] }, S, { ad: ad ? 1 : 0, r: null }); v = Societe.tire(n, ad); P = Societe.monte(v); S.e = { no: n, ad: ad ? 1 : 0, t0: Date.now(), p: null, t: '' }; ouv.clear(); no = 0; arme = '';
  document.body.classList.add('sans-aide'); const x = document.getElementById('bipV'); if (x && !x.hidden) x.querySelector('.bv-x').click(); ecrit(); accueil(); vHaut();
}
function rendre(tout) {
  if (!S || !S.e) return; const e = S.e; EC.quitte(); clearTimeout(att); att = 0; arme = '';
  const n = K.note(P, v, e.t), min = Math.min(DUR, Math.max(1, Math.round((Date.now() - e.t0) / MIN))), cas = v.no * 2 + v.ad;
  S.r = { no: v.no, ad: v.ad, min, tout: tout ? 1 : 0, p: Societe.sauve(P), t: e.t, n }; S.e = null; S.h.unshift({ no: v.no, ad: v.ad, d: PROG.jour(), s: n.sur20, min }); S.h.length = Math.min(S.h.length, 60); document.body.classList.remove('sans-aide'); garde();
  /* Une demande entièrement juste est une preuve. Ensuite le corrigé est ouvert : refaire le même sujet le jour même ne prouve plus rien. */
  for (const x of n.L) { if (x.id === 'panne' ? x.Q.slice(0, 2).every(q => q.got === q.p) : x.got === x.max) PREUVE('sujet', x.id, 0, { v: cas }); AIDE('sujet', x.id, cas); }
  if (sec.hidden) return toast('Le temps de l\'examen est écoulé : ta copie est rendue.'); accueil(); vHaut(); if (tout) toast('Le temps est écoulé : ta copie est rendue.');
}
function abandonne() { EC.quitte(); clearTimeout(att); att = 0; S.e = null; P = null; v = null; arme = ''; document.body.classList.remove('sans-aide'); garde(); accueil(); vHaut(); }

/* ---------- Les trois états de la page ---------- */
const nb = x => String(x).replace('.', ','), pts = (a, b) => `${nb(a)} sur ${b}`, jour = d => new Date(d * 864e5).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
function choix() {
  if (!no) no = hasard(); const c = (k, t) => `<button data-ad="${k}" aria-pressed="${S.ad === k}">${t}</button>`;
  return `<div class="card sj-choix"><h3>Nouveau sujet</h3><p>Une entreprise inventée, ${S.ad ? 'sept' : 'six'} demandes, ${duree(DUR)}. Tu travailles sur un routeur, des switchs, un serveur Windows, un serveur Linux et des postes simulés. C'est la partie pratique du bloc 2, et la durée est celle du titre.</p>
    <div class="sj-r"><div><span class="sj-l" id="sjA">Active Directory</span><div class="seg" role="group" aria-labelledby="sjA">${c(0, 'Sans')}${c(1, 'Avec')}</div></div>
    <label class="sj-l"><span class="sj-l">Numéro du sujet</span><span><input type="text" inputmode="numeric" id="sjNo" value="${no}" maxlength="4" autocomplete="off"><button class="btn mini" data-de type="button">${svgI('dice')}Un autre</button></span></label></div>
    <p class="empty">Le numéro décide de tout : noms, adresses, VLAN, demandes et panne. Le même numéro redonne le même sujet. ${S.ad ? '' : 'Choisis « Avec » quand tu auras vu les comptes et les partages Active Directory en cours.'}</p>
    <ul class="sj-reg"><li>Aucune aide, et rien ne te dit si c'est juste. L'Assistant est retiré.</li><li>Le chronomètre continue si tu fermes l'appli. À la fin du temps, ta copie est rendue comme elle est.</li><li>La correction regarde le résultat, pas tes commandes : toute solution qui marche est acceptée.</li></ul>
    <div class="actions"><button class="btn primary" data-go>Commencer l'épreuve</button></div></div>`;
}
const hist = () => S.h.length ? `<div class="card pm-doc"><h3>Tes copies</h3><div class="nl-tw"><table class="pm-t"><tr><th>Sujet</th><th>Note</th><th>Temps</th><th>Jour</th><th></th></tr>${S.h.slice(0, 12).map(x => `<tr><td>n° ${x.no}${x.ad ? ', avec Active Directory' : ''}</td><td><b>${nb(x.s)} sur 20</b></td><td>${duree(x.min)}</td><td>${jour(x.d)}</td><td><button class="link" data-re="${x.no}:${x.ad}">Refaire ce sujet</button></td></tr>`).join('')}</table></div></div>` : '';
function epreuve() {
  const L = G.liste(v);
  return `<div class="card sj-bar"><div><b>${tx(v.soc)}</b><small>Sujet n° ${v.no}</small></div><p role="timer" aria-label="Temps restant" data-sj>${heure(reste())}</p><button class="btn primary" data-rend>${arme === 'rend' ? 'Confirmer : rendre maintenant' : 'Rendre ma copie'}</button></div>
   <div class="pm-jour"><div class="pm-main">
    <div class="card sj-dos"><h3>Ta mission</h3><p>${tx(`${v.soc} ${v.act}. Tu y passes la journée comme technicien. Fais les demandes dans l'ordre que tu veux : l'appel de la fin peut être plus pressé que le reste.`)}</p>
     <ol class="sj-dem">${L.map((D, i) => `<li><b class="sj-n">${i + 1}</b><div><h4>${tx(D.t)}</h4><small>${tx(lieu(D))}</small>${dem(D)}${D.texte ? cr() : ''}</div></li>`).join('')}</ol></div>
    <p class="foot"><button class="link" data-stop>${arme === 'stop' ? 'Confirmer : abandonner, sans note' : 'Abandonner ce sujet'}</button></p></div>
    <div class="sj-cote"><div class="card pm-cote">${EC.cartes()}</div><div class="card pm-doc">${doc()}</div></div></div>`;
}
/* Ce qu'il faut retravailler : les savoir-faire qui ont coûté le plus de points */
const reprises = n => { const T = {}; n.L.forEach(D => D.Q.forEach(q => { if (q.got < q.p) T[q.s] = (T[q.s] || 0) + q.p - q.got; })); return Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 4); };
const etat = q => q.got === q.p ? ['ok', 'check', 'Juste'] : q.got ? ['mi', 'info', 'En partie'] : ['ko', 'x', 'Manqué'];
function sol(D) { return D.rep(v, P).map(([m, L]) => `<div class="sj-sol"><b>${esc(m)}</b><pre>${esc(L.join('\n'))}</pre></div>`).join(''); }
function corrige() {
  const r = S.r, n = r.n, L = G.liste(v), R = reprises(n), meil = Math.max(...S.h.map(x => x.s));
  return `<div class="card sj-note"><div class="sj-20"><b>${nb(n.sur20)}</b><span>sur 20</span></div><div><h3>${tx(v.soc)}, sujet n° ${r.no}</h3><p>${pts(n.got, n.max)} points, en ${duree(r.min)}${r.tout ? ' : le temps était écoulé' : ''}. ${S.h.length > 1 ? `Ta meilleure note : ${nb(meil)} sur 20.` : 'C\'est ta première copie.'}</p>
     <p class="empty">Ce barème est celui de l'appli, pas celui du jury. Un vrai jury écoute aussi tes explications.</p><div class="actions"><button class="btn primary" data-nv>Nouveau sujet</button><button class="btn" data-re="${r.no}:${r.ad}">Refaire celui-ci</button></div></div></div>
   ${n.casse.length ? `<div class="pm-al">${svgI('alert')}<div><p><b>Quelque chose qui marchait au début ne marche plus : ${nb(n.moins)} points en moins.</b></p>${n.casse.map(x => `<p>${tx(x)}.</p>`).join('')}</div></div>` : ''}
   <div class="pm-jour"><div class="pm-main">${n.L.map((D, i) => { const X = L[i]; return `<div class="card sj-cor"><header><h3>${i + 1}. ${tx(D.t)}</h3><b>${pts(D.got, D.max)}</b></header>
     <ul>${D.Q.map(q => { const [c, ic, t] = etat(q); return `<li data-e="${c}">${svgI(ic)}<div><span class="sr-only">${t}. </span><b>${tx(q.n)}</b>${q.d ? `<p>${tx(q.d)}</p>` : ''}</div><i>${pts(q.got, q.p)}</i></li>`; }).join('')}</ul>
     ${X.texte && r.t ? `<details class="ci-notion"><summary>${svgI('pen')}<span>Ton compte rendu</span></summary><p>${par(r.t)}</p></details>` : ''}
     <details class="ci-notion"><summary>${svgI('list')}<span>${D.id === 'panne' ? 'La cause, et une réparation' : 'La demande, et une solution'}</span></summary>${X.cause ? `<p>${tx(X.cause(v))}</p>` : dem(X)}${sol(X)}<p><b>Le piège.</b> ${tx(X.piege)}</p><p class="empty">C'est une solution parmi d'autres. Les fenêtres de Windows, ou une autre façon de faire, valent autant si le résultat est le même.</p></details></div>`; }).join('')}</div>
    <div class="sj-cote"><div class="card"><h3>À retravailler</h3>${R.length ? `<div class="sj-rep">${R.map(([k, p]) => `<button class="link" data-sav="${k}">${tx(window.SAVOIR_NOM(k))}</button><span>${window.SAVOIR_HC(k) ? 'hors cours, ' : ''}${nb(p)} point${p > 1 ? 's' : ''} perdu${p > 1 ? 's' : ''}</span>`).join('')}</div><p class="empty">Chaque lien ouvre le savoir-faire, avec les labs qui le font travailler.</p>` : '<p>Rien : tout est juste.</p>'}</div><div class="card pm-cote">${EC.cartes()}<p class="empty">Tes machines, comme tu les as rendues.</p></div></div></div>`;
}
function accueil() {
  charge(); if (EC.vue) return; if (S.e && reste() <= 0) return rendre(1); if (P) Pont.lie(P); pick.hidden = false; const f = pick.contains(document.activeElement);
  pick.innerHTML = S.e ? LabUI.tete('Examen pratique', 'L\'épreuve est en cours. La correction arrive quand tu rends ta copie.') + epreuve()
    : S.r ? LabUI.tete('Examen pratique', 'Ta copie est corrigée. Lis d\'abord les points perdus : chacun dit pourquoi.') + corrige() + hist()
    : LabUI.tete('Examen pratique', 'Un sujet neuf à chaque fois, corrigé d\'après ce que tu as vraiment obtenu sur les machines.') + choix() + hist();
  const un = (s, g) => pick.querySelectorAll(s).forEach(b => { b.onclick = () => g(b); }), sur = (k, b, t, ok) => { if (arme === k) return ok(); arme = k; b.textContent = t; setTimeout(() => { if (arme === k) { arme = ''; if (b.isConnected) b.textContent = k === 'rend' ? 'Rendre ma copie' : 'Abandonner ce sujet'; } }, 5000); };
  cable(pick); if (f && !pick.contains(document.activeElement)) Volet.corps().focus({ preventScroll: true });
  const N = document.getElementById('sjNo'), lu = () => { const x = N ? +N.value.replace(/\D/g, '') : 0; return x >= 1 && x <= Societe.MAX ? x : 0; };
  un('[data-ad]', b => { no = lu() || no; S.ad = +b.dataset.ad; garde(); accueil(); pick.querySelector(`[data-ad="${S.ad}"]`).focus(); }); un('[data-de]', () => { N.value = no = hasard(); });
  un('[data-go]', () => { const x = lu(); if (!x) { N.focus(); return toast(`Écris un numéro entre 1 et ${Societe.MAX}.`); } commence(x, S.ad); });
  un('[data-re]', b => { const [n, a] = b.dataset.re.split(':'); S.r = null; S.ad = +a; no = +n; garde(); accueil(); vHaut(); }); un('[data-nv]', () => { S.r = null; P = null; no = 0; garde(); accueil(); vHaut(); });
  un('[data-rend]', b => sur('rend', b, 'Confirmer : rendre maintenant', () => rendre(0))); un('[data-stop]', b => sur('stop', b, 'Confirmer : abandonner, sans note', abandonne)); un('[data-sav]', b => window.SAVOIR_VOIR(b.dataset.sav));
}
pick.addEventListener('labs', () => { EC.quitte(); accueil(); });
charge();
return { accueil, commence, rendre, va: EC.va, quitte: EC.quitte, get S() { return S; }, get P() { return P; }, get v() { return v; }, get vue() { return EC.vue; }, ecrit };
})();
window.SUJETS_RENDER = () => SujetUI.accueil();
