/* =====================================================================
   « Mes TP », la page : 1. coller ou décrire le TP, 2. terminer le réseau fini dans le simulateur, 3. choisir les objectifs, puis le lab est prêt.
   Lecture : LitTP (7f-) ; objectifs, contrôle et lab : MesTP (7g-) ; enregistrement : MesTp (js/app/24d-mes-tp.js) ; simulateur : NetLab (8-).
   Un TP : { id, t, txt: texte collé, lu: [doutes, déductions, tests lus], net, obj, dep, prets, ctx, dem, note, niv, min, brouillon: étape atteinte (absent quand le lab est prêt) }
   ===================================================================== */
const MesTPage = (() => {
const root = document.getElementById('netlab'), Z = document.getElementById('nlTp'); if (!root || !Z) return {};
const q = s => Z.querySelector(s), qa = s => [...Z.querySelectorAll(s)], esc = LabUI.esc, ty = s => typo(esc(s)), S = CiscoSim, B = MesTp, MAX = 60000;
const GR = [['Le plan', ['pose', 'cab']], ['Les appareils', ['host', 'secret', 'ssh', 'save']], ['Les VLAN', ['vl', 'acc', 'trk']], ['Les adresses', ['pc', 'ifip', 'srvd', 'bail']], ['Le routage', ['route']], ['Les noms', ['nom', 'page']], ['Les résultats : qui joint qui', ['ping', 'http', 'net', 'mur']]];
const DEP = [['vide', 'Plan vide', 'tu poses et tu câbles tout'], ['pose', 'Réseau câblé', 'les appareils sont posés et reliés, rien n\'est réglé'], ['adr', 'Postes déjà réglés', 'il reste les routeurs et les switchs']];
/* Un TP inventé, pour montrer ce que l'appli sait lire */
const EXEMPLE = `Relier deux agences

Appareil | Interface | Adresse IP | Masque | Passerelle
R1 | G0/0 | 192.168.10.1 | 255.255.255.0 |
R1 | G0/1 | 10.0.0.1 | 255.255.255.252 |
R2 | G0/0 | 192.168.20.1 | 255.255.255.0 |
R2 | G0/1 | 10.0.0.2 | 255.255.255.252 |
PC1 | | 192.168.10.10 | 255.255.255.0 | 192.168.10.1
PC2 | | 192.168.20.10 | 255.255.255.0 | 192.168.20.1

PC1 relié à SW1
SW1 relié à R1 G0/0
R1 G0/1 relié à R2 G0/1
R2 G0/0 relié à SW2
SW2 relié à PC2

1. Configurer les adresses des routeurs et des PC.
2. Ajouter les routes statiques sur R1 et R2.
3. PC1 doit joindre PC2.

Configuration de R1
ip route 192.168.20.0 255.255.255.0 10.0.0.2
Configuration de R2
ip route 192.168.10.0 255.255.255.0 10.0.0.1`;
let T = null, sur = '';
const plein = () => window.toast && toast('La mémoire du navigateur est pleine : ce TP n\'est pas enregistré. Supprime un TP ou un réseau libre.');
function garde() { if (T && !B.D.L.includes(T)) B.D.L.push(T); if (!B.garde()) plein(); }
const neuf = () => ({ id: 'tp-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), t: '', txt: '', lu: null, net: null, obj: null, dep: 'pose', prets: [], ctx: '', dem: [], note: '', niv: 2, min: 30, brouillon: 1 });
const nb = o => Object.keys((o && o.devs) || {}).length;
function montre() { document.getElementById('nlPick').hidden = true; document.getElementById('nlView').hidden = true; Z.hidden = false; Volet.labo(); Z.closest('.pane, main, body').scrollTo && Z.scrollIntoView({ block: 'start' }); }
function liste() { T = null; Z.hidden = true; Z.innerHTML = ''; document.getElementById('nlView').hidden = true; document.getElementById('nlPick').hidden = false; Volet.labo(); NetLab.renderList(); }
/* Ouvrir une carte : '' = nouveau ; un lab prêt s'ouvre dans le simulateur ; un brouillon reprend où il en était */
function ouvre(id) { if (!id) { T = neuf(); return etape(1); } const tp = B.trouve(id); if (!tp) return NetLab.renderList(); if (!tp.brouillon) { Z.hidden = true; return NetLab.openTp(tp); } T = tp; etape(tp.brouillon); }
function etape(n) { sur = ''; if (n > 1 && !T.net) n = 1; if (T.brouillon) { T.brouillon = n; if (T.net || T.txt || T.t) garde(); } if (n === 2) return modele(); montre(); (n === 1 ? texte : objectifs)(); const h = q('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
const tete = (n, t, p) => `<div class="tp-top"><button class="btn mini" data-a="liste">${svgI('left')}Tous les exercices</button><ol class="tp-et" aria-label="Étapes">${['Le texte du TP', 'Le réseau fini', 'Les objectifs'].map((x, i) => `<li${i + 1 === n ? ' aria-current="step"' : ''}><button data-a="et" data-n="${i + 1}"${i && !T.net ? ' disabled' : ''}><span>${i + 1}</span>${x}</button></li>`).join('')}</ol></div><div class="phd"><div><h2>${t}</h2><p>${typo(p)}</p></div></div>`;
const suppr = () => B.trouve(T.id) ? `<button class="btn" data-a="sup">${sur === 'sup' ? 'Confirmer : supprimer ce TP' : 'Supprimer ce TP'}</button>` : '';
/* Deux clics pour ce qui efface quelque chose */
const deux = (b, k, t, f) => { if (sur === k) { sur = ''; return f(); } sur = k; b.textContent = t; };
function commun() {
  qa('[data-a]').forEach(b => b.addEventListener('click', () => { const a = b.dataset.a; if (a === 'liste') liste(); else if (a === 'et') etape(+b.dataset.n); else if (a === 'sup') deux(b, 'sup', 'Confirmer : supprimer ce TP', () => { B.supprime(T.id); liste(); }); }));
}

/* ---------- 1. Le texte ---------- */
function texte() {
  const L = libres();
  Z.innerHTML = tete(1, T.brouillon ? 'Nouveau TP' : 'Modifier ce TP', 'Colle ton TP de réseau : l\'appli en fait un lab que tu peux refaire, vérifié objectif par objectif, avec d\'autres valeurs. Il reste sur ce PC : il n\'est envoyé nulle part.') +
`<div class="tp-2"><section class="card"><label>Nom du TP<input type="text" class="sein" id="tpT" maxlength="80" autocomplete="off" value="${esc(T.t)}" placeholder="Par exemple : deux agences reliées"></label>
<label>Texte du TP<textarea class="castx tp-txt" id="tpX" maxlength="${MAX}" spellcheck="false" placeholder="Colle ici le plan d'adressage, le câblage, les VLAN, les consignes, et si tu les as, les configurations des appareils.">${esc(T.txt)}</textarea></label>
<div class="actions"><button class="btn primary" id="tpLire">Lire ce TP</button><button class="btn" id="tpEx">Mettre un exemple</button><button class="btn" id="tpVide">Sans texte : partir d'un plan vide</button></div>${L.length ? `<label>Ou partir d'un de tes réseaux libres<select id="tpFree"><option value="">Choisir…</option>${L.map((f, i) => `<option value="${i}">${esc(f.name)} (${nb(f.net)} appareils)</option>`).join('')}</select></label>` : ''}<p class="empty" id="tpMsg" role="status"></p></section>
<section class="card" id="tpLu"></section></div><div class="actions">${suppr()}</div>`;
  commun(); lu();
  q('#tpT').oninput = e => { T.t = e.target.value.trim(); if (B.trouve(T.id)) garde(); };
  q('#tpX').oninput = e => { T.txt = e.target.value.slice(0, MAX); };
  q('#tpEx').onclick = e => { const f = () => { T.txt = q('#tpX').value = EXEMPLE; q('#tpX').focus(); }; q('#tpX').value.trim() && q('#tpX').value !== EXEMPLE ? deux(e.currentTarget, 'ex', 'Confirmer : remplacer ton texte', f) : f(); };
  const refait = (b, k, f) => T.net && T.touche ? deux(b, k, 'Confirmer : remplacer le réseau déjà fait', f) : f();
  q('#tpLire').onclick = e => { if (!q('#tpX').value.trim()) { q('#tpMsg').textContent = 'Le texte est vide. Colle ton TP, ou pars d\'un plan vide.'; return q('#tpX').focus(); } refait(e.currentTarget, 'lire', lire); };
  q('#tpVide').onclick = e => refait(e.currentTarget, 'vide', () => { pose({ devs: {}, links: [], pos: {} }); etape(2); });
  if (q('#tpFree')) q('#tpFree').onchange = e => { const f = L[+e.target.value]; if (e.target.value === '' || !f) return; if (!T.t) T.t = f.name; pose(JSON.parse(JSON.stringify(f.net))); etape(2); };
}
const libres = () => { try { return ((JSON.parse(localStorage.getItem(PROG.nom('netlab')) || '{}') || {}).free || []).filter(f => nb(f.net)); } catch (e) { return []; } };
function pose(net) { T.net = net; T.obj = null; T.touche = 0; T.prets = []; T.lu = null; T.brouillon = T.brouillon || 1; delete B.D.ex[T.id]; garde(); }
function lire() {
  let D, M; T.txt = q('#tpX').value.slice(0, MAX); try { D = LitTP.lit(T.txt); M = LitTP.monte(D); } catch (e) { q('#tpMsg').textContent = 'L\'appli n\'arrive pas à lire ce texte. Pars d\'un plan vide, et garde ton texte à côté.'; return; }
  if (!Object.keys(M.N.devs).length) { T.lu = { vu: [], doute: D.doute.slice(0, 30), ded: [], sou: [], te: [] }; garde(); q('#tpMsg').textContent = 'Aucun appareil trouvé. L\'appli cherche des noms comme R1, SW1, PC1 ou SRV1, et un tableau ou des lignes d\'adresses.'; return lu(); }
  const p = S.pack(M.N); delete p.v; pose(p); if (!T.t && D.titre) { T.t = D.titre.slice(0, 80); q('#tpT').value = T.t; }
  T.dem = D.consignes.slice(0, 40); T.lu = { vu: D.vu.slice(0, 200), doute: D.doute.slice(0, 30), ded: M.deduit, sou: M.soucis, te: D.tests }; garde(); q('#tpMsg').textContent = ''; texte(); q('#tpLu').scrollIntoView({ block: 'nearest' }); q('#tpSuite').focus({ preventScroll: true });
}
const ul = (L, c) => `<ul class="tp-l${c ? ' ' + c : ''}">${L.map(x => `<li>${ty(x)}</li>`).join('')}</ul>`;
function lu() {
  const E = q('#tpLu'), l = T.lu; if (!l) { E.innerHTML = `<h3>Ce que l'appli sait lire</h3><ul class="tp-l"><li>Un <b>tableau d'adressage</b> : appareil, interface, adresse, masque ou préfixe, passerelle.</li><li>Le <b>câblage</b> : « SW1 relié à R1 G0/0 », ou un tableau des ports.</li><li>Les <b>VLAN</b> : numéro, nom, réseau, ports.</li><li>Les <b>configurations</b> Cisco collées, appareil par appareil.</li><li>Une <b>plage DHCP</b>, des <b>noms</b> DNS, et « PC1 doit joindre PC2 ».</li></ul><p class="empty">Un schéma en image n'est pas lu : décris les câbles, ou trace-les à l'étape 2. Pour l'instant, seuls les TP de réseau sont pris en charge, pas les TP Linux ou Windows.</p>`; return; }
  const G = {}; for (const [k, x] of l.vu) (G[k] = G[k] || []).push(x); const doutes = [...l.sou, ...l.doute.map(x => `Ligne non comprise : « ${x} »`)];
  E.innerHTML = `<h3>Ce que l'appli a compris</h3>${T.net ? `<p>${nb(T.net)} appareils, ${T.net.links.length} câbles.</p>` : ''}${doutes.length ? `<h4>${svgI('alert')} À vérifier (${doutes.length})</h4>${ul(doutes)}` : T.net ? `<p>${svgI('check')} Toutes les lignes ont été comprises.</p>` : ''}${l.ded.length ? `<h4>Déduit, et pas écrit dans le TP</h4>${ul(l.ded)}` : ''}${Object.keys(G).length ? `<details><summary>Lignes lues (${l.vu.length})</summary>${Object.entries(G).map(([k, L]) => `<h4>${ty(k)}</h4><pre class="tp-p">${esc(L.join('\n'))}</pre>`).join('')}</details>` : ''}${T.net ? `<div class="actions"><button class="btn primary" id="tpSuite">Terminer le réseau</button></div>` : ''}`;
  if (q('#tpSuite')) q('#tpSuite').onclick = () => etape(2);
}

/* ---------- 2. Le réseau fini, dans le simulateur ---------- */
function modele() {
  const tp = T; let v0 = JSON.stringify(tp.net); Z.hidden = true;
  NetLab.openModele({
    net(p) { const t = JSON.stringify(p); if (t === v0) return; v0 = t; tp.net = p; tp.touche = 1; /* un lab déjà prêt redevient à terminer : ses objectifs doivent être revus */ if (!tp.brouillon) tp.brouillon = 2; garde(); },
    brief(E) {
      const l = tp.lu, D = l ? [...l.sou, ...l.doute.map(x => `« ${x} »`)] : [];
      E.innerHTML = `<div class="bar"><span class="eyebrow">Mon TP · étape 2 sur 3</span></div><h3 aria-level="2" style="margin:0">${ty(tp.t || 'TP sans titre')}</h3><p>${typo('Construis ici le réseau <b>tel qu\'il doit être à la fin du TP</b>. Il servira de corrigé : règle chaque appareil, puis teste avec l\'outil « Tester ».')}</p>${D.length ? `<h4 aria-level="3">À compléter ou à vérifier</h4>${ul(D)}` : ''}${l && l.ded.length ? `<details class="nl-sol"><summary>Ce que l'appli a déduit</summary>${ul(l.ded)}</details>` : ''}${tp.txt ? `<details class="nl-sol"><summary>Le texte du TP</summary><pre>${esc(tp.txt)}</pre></details>` : ''}<p class="empty">${typo('Les objectifs seront tirés de ce réseau : ce qui n\'y marche pas ne sera pas proposé.')}</p><div class="actions"><button class="btn primary" id="tpM3">Choisir les objectifs</button><button class="btn" id="tpM1">Revenir au texte</button></div><p class="empty" id="tpMm" role="status"></p>`;
      E.querySelector('#tpM1').onclick = () => { NetLab.quitte(); T = tp; etape(1); };
      E.querySelector('#tpM3').onclick = () => { if (!nb(tp.net)) { E.querySelector('#tpMm').textContent = 'Le plan est vide : pose au moins un appareil.'; return; } NetLab.quitte(); T = tp; T.net = MesTP.fige(S.unpack(T.net)); etape(3); };
    },
    retour() { T = tp; if (tp.brouillon) garde(); liste(); },
  }, tp.net);
}

/* ---------- 3. Les objectifs ---------- */
const cle = o => JSON.stringify(Object.keys(o).filter(k => k !== 'off').sort().map(k => o[k]));
function objectifs() {
  const M = S.unpack(T.net), avant = T.obj, vus = avant && Object.fromEntries(avant.map(o => [cle(o), o.off]));
  /* Un objectif déjà vu garde son choix ; un nouveau suit la proposition */
  T.obj = MesTP.propose(M, T.lu && { tests: T.lu.te }).map(o => { const k = cle(o); if (vus && k in vus) { if (vus[k]) o.off = 1; else delete o.off; } return o; });
  if (!avant) { const th = MesTP.themes(T); T.min = Math.min(180, Math.max(10, Math.round(MesTP.choisis(T).length * 1.5 / 5) * 5)); T.niv = th.some(k => /^(acl|nat|ospf|eigrp)$/.test(k)) ? 4 : th.some(k => /^(vlan|trunk|intervlan|routage|rip)$/.test(k)) ? 3 : 2; }
  const ap = Object.values(M.devs), G = GR.map(([t, K]) => [t, T.obj.map((o, i) => [o, i]).filter(([o]) => K.includes(o.k))]).filter(g => g[1].length);
  Z.innerHTML = tete(3, 'Ce que le lab vérifie', 'L\'appli a trouvé ce que ton réseau fini réussit. Garde ce que le TP demande : chaque objectif est vérifié d\'après l\'état du réseau, quelle que soit la façon de faire.') +
`<div class="tp-2"><section class="card" id="tpObj">${G.length ? G.map(([t, L]) => `<fieldset><legend>${ty(t)}</legend>${L.map(([o, i]) => `<label class="tp-o"><input type="checkbox" data-i="${i}"${o.off ? '' : ' checked'}><span>${ty(MesTP.dit(o, M))}<small></small></span></label>`).join('')}</fieldset>`).join('') : '<p>Aucun objectif trouvé : le réseau fini est encore vide ou rien n\'y est réglé.</p>'}</section>
<section class="card tp-r"><fieldset><legend>Ce que tu trouves en commençant</legend>${DEP.map(([k, t, d]) => `<label class="tp-o"><input type="radio" name="tpDep" value="${k}"${k === T.dep ? ' checked' : ''}><span><b>${t}</b> : ${ty(d)}</span></label>`).join('')}</fieldset>
<details${T.prets.length ? ' open' : ''}><summary>Appareils déjà réglés au départ</summary><p class="empty">Par exemple un serveur que le TP te donne tout prêt. Internet, la borne Wi-Fi et le pare-feu sont toujours donnés réglés : l'appli ne sait pas encore vérifier leurs réglages.</p>${ap.map(d => `<label class="tp-o"><input type="checkbox" data-p="${esc(d.id)}"${T.prets.includes(d.id) || MesTP.donne(d) ? ' checked' : ''}${MesTP.donne(d) ? ' disabled' : ''}><span>${esc(d.nom ? `${d.id} (${d.nom})` : d.id)}</span></label>`).join('')}</details>
<label>Nom du TP<input type="text" class="sein" id="tpT" maxlength="80" autocomplete="off" value="${esc(T.t)}"></label>
<label>Contexte, en une ou deux phrases<textarea class="castx" id="tpC" rows="2" maxlength="1500" placeholder="Une entreprise relie ses deux agences…">${esc(T.ctx)}</textarea></label>
<label>Consignes, une par ligne<textarea class="castx" id="tpD" rows="4" maxlength="6000">${esc((T.dem || []).join('\n'))}</textarea></label>
<label>Ce que tu veux retenir, affiché à la fin<textarea class="castx" id="tpN" rows="2" maxlength="1500">${esc(T.note)}</textarea></label>
<div class="tp-m"><label>Niveau<select id="tpNi">${[1, 2, 3, 4, 5].map(n => `<option${n === +T.niv ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>Minutes prévues<input type="number" class="sein" id="tpMi" min="5" max="300" step="5" value="${+T.min}"></label></div>
<div id="tpCt" role="status"></div><div class="actions"><button class="btn primary" id="tpOk">${T.brouillon ? 'Créer le lab' : 'Enregistrer le lab'}</button>${suppr()}</div></section></div>`;
  commun(); let h = 0; const juge = () => { clearTimeout(h); h = setTimeout(controle, 120); };
  qa('[data-i]').forEach(c => c.onchange = () => { const o = T.obj[+c.dataset.i]; if (c.checked) delete o.off; else o.off = 1; juge(); });
  qa('[name=tpDep]').forEach(c => c.onchange = () => { T.dep = c.value; juge(); }); qa('[data-p]').forEach(c => c.onchange = () => { T.prets = qa('[data-p]').filter(x => x.checked && !x.disabled).map(x => x.dataset.p); juge(); });
  q('#tpOk').onclick = cree; controle();
}
/* Avant d'accepter : le corrigé réussit tout, rien n'est donné d'avance, et d'autres valeurs marchent (rejouées sur le corrigé) */
function controle() {
  if (!T || !q('#tpObj')) return null; const NV = MesTP.nonVu(S.unpack(T.net)); const C = MesTP.controle(T), deja = new Set(C.deja), pose = o => T.dep !== 'vide' && (o.k === 'pose' || o.k === 'cab'); let n = 0;
  qa('[data-i]').forEach(c => { const o = T.obj[+c.dataset.i], x = pose(o) ? 'déjà fait au départ' : deja.has(o) ? 'déjà vrai au départ : il ne sera pas compté' : ''; c.disabled = pose(o); c.closest('label').classList.toggle('gris', !!x); c.closest('label').querySelector('small').textContent = x; if (!x && !o.off) n++; });
  q('#tpCt').innerHTML = `<ul class="tp-l">${n ? `<li>${n} objectif${n > 1 ? 's' : ''} à atteindre.</li>` : '<li><b>Aucun objectif à atteindre.</b> Coche-en au moins un, ou change le départ.</li>'}${n > 30 ? '<li>C\'est long : garde surtout les résultats, ou fais-en deux labs.</li>' : ''}<li>${C.var ? 'Tu pourras le refaire avec d\'autres valeurs : adresses privées' + (T.obj.some(o => o.k === 'vl') ? ' et numéros de VLAN.' : '.') : 'Pas d\'autres valeurs possibles : ce TP n\'a ni adresse privée à changer, ni VLAN, ou ses adresses ne se décalent pas. Tu pourras le refaire à l\'identique, sans aide.'}</li>${NV.length ? `<li>${ty(`Ton réseau utilise aussi : ${NV.join(', ')}. L'appli ne le vérifie pas à part : écris-le dans les consignes. Le corrigé le montrera.`)}</li>` : ''}</ul>`;
  q('#tpOk').disabled = !n; return Object.assign(C, { n, deja });
}
const lignes = s => s.split('\n').map(x => x.trim().replace(/^[-•*]\s+/, '')).filter(Boolean).slice(0, 40);
function cree() {
  const C = controle(); if (!C || !C.n) return; T.t = q('#tpT').value.trim() || 'TP sans titre'; T.ctx = q('#tpC').value.trim(); T.dem = lignes(q('#tpD').value); T.note = q('#tpN').value.trim(); T.niv = Math.min(5, Math.max(1, +q('#tpNi').value || 2)); T.min = Math.min(300, Math.max(5, Math.round(+q('#tpMi').value) || 30));
  T.obj = T.obj.filter(o => !C.deja.has(o) || o.off); T.obj.forEach(o => { if (T.dep !== 'vide' && (o.k === 'pose' || o.k === 'cab')) o.off = 1; }); T.fixe = C.var ? 0 : 1; const L = MesTP.lab(T); T.sav = L.savoirs.slice().reverse(); /* le sujet principal d'abord */ T.objs = L.objectifs; T.touche = 1;
  const s = B.D.ex[T.id]; if (s) B.D.ex[T.id] = Object.assign({ h: 0, vu: 0 }, s.done ? { done: true } : {}); delete T.brouillon; garde(); B.inscrit(T); pret();
}
function pret() {
  const L = MesTP.choisis(T).length, tp = T; Z.innerHTML = tete(0, 'Le lab est prêt', esc(tp.t)) + `<section class="card tp-ok"><ul class="tp-l"><li>${L} objectif${L > 1 ? 's' : ''}, ${tp.min} min. Le corrigé les réussit tous ; le départ, aucun.</li><li>Chaque objectif a trois aides : une question, la méthode, la réponse. Les ouvrir compte dans ta maîtrise.</li><li>${tp.fixe ? 'Il se refait avec les mêmes valeurs, sans aide.' : 'Une fois réussi, refais-le sans aide, avec d\'autres valeurs.'}</li><li>Il est rangé dans « Mes TP », et dans tes sauvegardes. Si tu partages un fichier de sauvegarde, le TP est dedans.</li></ul><div class="actions"><button class="btn primary" id="tpGo">Faire ce lab</button><button class="btn" data-a="liste">Retour aux exercices</button></div></section>`;
  commun(); q('#tpGo').onclick = () => { Z.hidden = true; NetLab.openTp(tp); }; montre(); q('#tpGo').focus({ preventScroll: true });
}
/* Dans le lab : le texte d'origine et la modification */
function dansLab(E, tp, v, aide) {
  const d = document.createElement('div'); d.className = 'tp-lab'; d.innerHTML = `${tp.txt ? `<details class="nl-sol"><summary>Le texte du TP</summary><p class="empty">Avec les valeurs d'origine.</p><pre>${esc(tp.txt)}</pre></details>` : ''}<details class="nl-sol" data-c><summary>Le corrigé complet</summary><p class="empty">La configuration de chaque appareil Cisco à la fin du TP. L'ouvrir compte comme une réponse.</p>${MesTP.corrige(tp, v).map(([t, , c]) => `<h4 aria-level="3">${ty(t)}</h4><pre>${esc(c)}</pre>`).join('')}</details><div class="actions"><button class="btn">Modifier ce TP</button></div>`; E.appendChild(d);
  d.querySelector('[data-c]').addEventListener('toggle', e => { if (e.target.open) aide(2); });
  d.querySelector('.actions .btn').onclick = () => { NetLab.quitte(); T = tp; etape(3); };
}
document.getElementById('nlPick').addEventListener('labs', () => { if (!Z.hidden) { Z.hidden = true; Z.innerHTML = ''; T = null; } });
return { ouvre, dansLab, EXEMPLE, get tp() { return T; }, etape, liste };
})();
