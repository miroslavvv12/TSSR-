/* =====================================================================
   Constructeur de réseau : plan (poser, câbler, supprimer), réglages, trajet des paquets
   ===================================================================== */
const NetLab = (() => {
const S = CiscoSim, X = NetExos, root = document.getElementById('netlab'); if (!root) return {};
/* Les consignes et la CLI peuvent être dans une autre fenêtre (trois-colonnes.js) : on les cherche partout. */
/* La vue peut aussi être prêtée à la page « L'entreprise » (js/modules/pme/5-page.js), qui la déplace dans sa section. */
const V0 = document.getElementById('nlView'); let COL = null; const ici = () => [root, ...(root.contains(V0) ? [] : [V0.parentNode]), ...(COL ? COL.racines() : [])];
const q = s => { for (const r of ici()) { const e = r.querySelector(s); if (e) return e; } return null; }, qa = s => ici().flatMap(r => [...r.querySelectorAll(s)]);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'tssr2-netlab', W = 1600, H = 900;
let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
ST.ex = ST.ex || {}; ST.free = ST.free || [];
/* Deux fenêtres ouvertes : reprendre les réseaux enregistrés par l'autre ; celui ouvert ici reste tel quel */
let TXT = null; try { TXT = localStorage.getItem(KEY); } catch (e) { }
const relit = () => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { } if (t === TXT) return; let n = {}; try { n = JSON.parse(t || '{}') || {}; } catch (e) { }
  n.ex = n.ex || {}; if (cur && cur.e && !cur.e.tp && ST.ex[cur.e.id]) n.ex[cur.e.id] = ST.ex[cur.e.id]; ST.ex = n.ex; if (!(cur && cur.free)) ST.free = n.free || []; TXT = t; };
/* Un TP de l'élève garde son passage dans MesTp (js/app/24d-mes-tp.js), jamais ici : cette clé-ci peut être synchronisée. */
const EX = () => cur && cur.e && cur.e.tp ? MesTp.D.ex : ST.ex;
const ecrit = () => { if (cur && cur.e && cur.e.tp) { if (!MesTp.garde()) throw new Error('place'); return; } const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; };
let N = null, cur = null, DEF = null, sel = null, tool = 'sel', from = null, labels = true, tabOf = {}, outs = {}, hpos = {}, trace = null, vt = false, ouverts = [], brouillon = {}, tip = '', drag = null, stat = [], proto = 'icmp', passe = [], futur = [], sigD = '', etatD = '', gr = new Set(), clip = null, souris = null;
const KIND = { router: 'Routeur', switch: 'Switch', mls: 'Switch couche 3', fw: 'Pare-feu', ap: 'Borne Wi-Fi', net: 'Internet', pc: 'PC', lap: 'Portable', tel: 'Smartphone', srv: 'Serveur', imp: 'Imprimante', voip: 'Téléphone IP' };
const COURT = { mls: 'Switch L3', ap: 'Wi-Fi', voip: 'Tél. IP', tel: 'Mobile' };
const PRE = { router: 'R', switch: 'SW', mls: 'MLS', fw: 'FW', ap: 'AP', net: 'NET', pc: 'PC', lap: 'LAP', tel: 'TEL', srv: 'SRV', imp: 'IMP', voip: 'VOIP' };
const kd = d => d.kind === 'pc' ? d.role || 'pc' : d.kind === 'router' ? (d.fw ? 'fw' : d.role === 'net' ? 'net' : 'router') : d.kind === 'switch' && d.model === '3560' ? 'mls' : d.kind;
const INFRA = ['router', 'switch', 'mls', 'fw', 'ap', 'net'];
const CAB = { auto: 'automatique', droit: 'droit', croise: 'croisé', serie: 'série' };
const TESTS = [['icmp', 0, 'Ping'], ['tcp', 80, 'Web (HTTP 80)'], ['tcp', 443, 'Web (HTTPS 443)'], ['tcp', 445, 'Partage de fichiers (445)'], ['tcp', 9100, 'Impression (9100)'], ['tcp', 22, 'SSH (22)']];
let famV = 'tous'; try { famV = localStorage.getItem('tssr2-lab-fam') || 'tous'; } catch (e) { }
const sh = f => f === 'pc' ? 'prise PC' : S.shortIf(f), n2 = S.n2ip, i2 = s => S.ip2n(String(s || '').trim().replace(/,/g, '.')), locked = id => (N.lock || []).includes(id);

/* ---------- Enregistrement : seules les interfaces modifiées sont gardées, pour rester léger ---------- */
const { pack, unpack } = S;   // 4-cisco-moteur.js
function save() {
  if (!N) return; if (cur.pme) { cur.pme.P.N = N; histo(pack(N)); return cur.pme.note(); }
  relit(); const p = pack(N); histo(p);
  if (cur.mod) return cur.mod.net(p); if (cur.free) cur.free.net = p; else EX()[cur.e.id] = Object.assign(EX()[cur.e.id] || {}, { net: p });
  try { ecrit(); } catch (e) { msg('L\'espace de stockage du navigateur est plein : ce réseau n\'est pas enregistré. Supprime un réseau libre.', 1); }
}
const store = () => { try { ecrit(); } catch (e) { } };

/* ---------- Liste ---------- */
function cartesTp() {
  const g = 'Mes TP : tes propres TP, refaits avec d\'autres valeurs';
  return [...MesTp.D.L.map(tp => { const s = MesTp.D.ex[tp.id] || {}; return { at: `${tp.brouillon ? '' : `data-id="${esc(tp.id)}" `}data-tp="${esc(tp.id)}"`, ic: 'clip', t: tp.t || 'TP sans titre', g, l: tp.brouillon ? 0 : +tp.niv, st: tp.brouillon ? '' : s.done ? 'ok' : s.n ? 'run' : '', libre: !!tp.brouillon, m: tp.brouillon ? 'À terminer' : (s.done ? 'Réussi · ' : s.n ? `${+s.n} objectif${s.n > 1 ? 's' : ''} atteint${s.n > 1 ? 's' : ''} · ` : '') + +tp.min + ' min' }; }),
    { at: 'data-tp=""', ic: 'plus', t: 'Nouveau TP', m: 'Colle ou décris ton TP', g, libre: 1 }];
}
function renderList() {
  relit();
  const done = X.E.filter(e => (ST.ex[e.id] || {}).done).length;
  LabUI.prog('nlCount', done, X.E.length);
  LabUI.liste(q('#nlList'), 'netlab', X.E.map((e, i) => { const s = ST.ex[e.id] || {}; return { at: `data-id="${e.id}"`, n: X.E.filter(x => x.fam === e.fam).indexOf(e) + 1, t: e.t, l: e.niv, g: e.fam === 'has' ? 'Routes au hasard : un réseau différent à chaque fois, chaque route corrigée' : e.fam === 'lab' ? 'Labs par thème : le réseau est câblé, tu configures une technique' : e.fam === 'mont' ? 'Comme chez un client : tu montes tout' : e.fam === 'exist' ? 'Réseau existant : pannes et évolutions' : 'Apprendre : ' + ['', 'les bases', 'les bases', 'VLAN, DHCP et routes statiques', 'relier les VLAN, sortir sur Internet', 'comme en entreprise'][e.niv],
    st: s.done ? 'ok' : s.n ? 'run' : '', m: (s.done ? 'Réussi' : s.n ? `${+s.n} objectif${s.n > 1 ? 's' : ''} atteint${s.n > 1 ? 's' : ''}` : '') + (s.done || s.n ? ' · ' : '') + e.min + ' min' }; }).concat(cartesTp()), { outils: `<div class="seg nl-fam" role="group" aria-label="Type d'exercice">${[['tous', 'Tout'], ['app', 'Apprendre'], ['has', 'Routes au hasard'], ['lab', 'Par thème'], ['mont', 'À monter'], ['exist', 'Réseau existant'], ['tp', 'Mes TP']].map(([k, t]) => `<button data-fam="${k}" aria-pressed="${k === famV}">${t}</button>`).join('')}</div>` });
  qa('#nlList .lgrp').forEach(g => { const b = g.querySelector('.sc'), e = b && X.E.find(x => x.id === b.dataset.id); g.dataset.fam = b && b.dataset.tp !== undefined ? 'tp' : e && e.fam || 'app'; });
  q('#nlList').dataset.fam = famV;
  qa('#nlList .nl-fam button').forEach(b => b.onclick = () => { famV = b.dataset.fam; try { localStorage.setItem('tssr2-lab-fam', famV); } catch (e) { } q('#nlList').dataset.fam = famV; qa('#nlList .nl-fam button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  q('#nlFree').innerHTML = LabUI.carte({ at: 'data-new="1"', ic: 'plus', t: 'Nouveau réseau', m: 'Construis ce que tu veux' }) + ST.free.map((f, i) => { const n = Object.keys(f.net.devs).length; return LabUI.carte({ at: `data-free="${i}"`, ic: 'net', t: f.name, m: `${n} appareil${n > 1 ? 's' : ''}` }); }).join('');
  qa('#nlList .sc[data-id]').forEach(b => b.onclick = () => openEx(b.dataset.id)); qa('#nlPick [data-tp]').forEach(b => b.onclick = () => MesTPage.ouvre(b.dataset.tp));
  qa('#nlFree .sc').forEach(b => b.onclick = () => { if (b.dataset.new) { let k = 1; while (ST.free.some(f => f.name === 'Réseau ' + k)) k++; ST.free.push({ name: 'Réseau ' + k, net: { devs: {}, links: [], pos: {} } }); store(); openFree(ST.free.length - 1); } else openFree(+b.dataset.free); });
}
function openView() { pop(); q('#nlPick').hidden = true; q('#nlView').hidden = false; Volet.labo(); q('#nlView').classList.toggle('exist', !!(cur.e && cur.e.fam === 'exist')); V0.classList.toggle('pme', !!cur.pme); sel = null; ouverts = []; vt = false; brouillon = {}; COL.ferme(); tool = 'sel'; gr.clear(); from = null; oublie(); tip = ''; tabOf = {}; outs = {}; hpos = {}; passe = []; futur = []; etatD = JSON.stringify(pack(N)); sigD = sig(etatD); coupes = null; veille(); renderBrief(); stat = []; if (DEF) { check(); store(); } vue = null; draw(); win(); tools(); cadrer(true); msg(Object.keys(N.devs).length ? 'Clique sur un appareil pour le configurer.' : 'Commence par poser les appareils : clique dessus dans la barre, ou fais-les glisser sur le plan.'); vHaut(); }
/* s.h : aide ouverte dans ce passage (0 aucune, 1 indice, 2 réponse, null inconnue). s.vu : ce passage a déjà donné sa preuve. */
const autres = () => cur.e && N.v && (cur.e.tp ? !!(N.v.x || N.v.d) : JSON.stringify(N.v) !== JSON.stringify(X.vals(cur.e)));
const depuis = (e, v) => e.neuf ? e.neuf(v) : X.start(e, v);
function aide(k) { const s = EX()[cur.e.id] = EX()[cur.e.id] || {}; AIDE('net', cur.e.id, autres() ? 1 : 0); if (s.vu || (s.h || 0) >= k) return; s.h = k; store(); }
function openEx(id) { { const s = ST.ex[id] = ST.ex[id] || {}; if (s.h === undefined) { s.h = s.net ? null : 0; s.vu = s.done ? 1 : 0; } } q('#nlView').dataset.lab = id; const e = X.E.find(x => x.id === id), s = ST.ex[id] || {}; N = s.net ? unpack(s.net) : X.start(e, X.vals(e)); cur = { e }; DEF = e.f(N.v || X.vals(e)); openView(); }
/* Un TP de l'élève : un exercice comme les autres, fabriqué par MesTP.lab (7g-mes-tp.js) */
function openTp(tp) { const e = MesTP.lab(tp), M = MesTp.D.ex, s = M[tp.id] = M[tp.id] || { h: 0, vu: 0 }; V0.dataset.lab = tp.id; cur = { e }; N = s.net ? unpack(s.net) : depuis(e, X.vals(e)); DEF = e.f(N.v || X.vals(e)); openView(); }
/* Le réseau fini d'un TP, à terminer avant d'en faire un lab. H : { net(p) enregistre, brief(B) écrit les consignes, retour() } */
function openModele(H, net) { V0.dataset.lab = 'modele'; cur = { mod: H }; DEF = null; N = unpack(net); openView(); }
function openFree(i) { q('#nlView').dataset.lab = ''; cur = { free: ST.free[i] }; DEF = null; N = unpack(ST.free[i].net); openView(); }
/* Le réseau de l'entreprise simulée. H : { P : l'entreprise, note() après chaque changement, brief(el), machine(el, appareil), retour() } */
function openPme(H, id) { V0.dataset.lab = 'pme'; cur = { pme: H }; DEF = null; N = H.P.N; openView(); if (id) act(id); }
const fixe = () => !!cur.pme && (msg('Les machines de l\'entreprise restent en place : tu peux les régler, les éteindre et changer leurs câbles.', 1), true);
function reset(v) { Object.assign(EX()[cur.e.id] = EX()[cur.e.id] || {}, { h: 0, vu: 0 }); keep('Réseau remis à zéro.'); N = depuis(cur.e, v); DEF = cur.e.f(v); outs = {}; brouillon = {}; hpos = {}; renderBrief(); change(); cadrer(true); }

/* ---------- Consignes ---------- */
const aFaire = e => (e.pre || []).map(p => X.E.find(x => x.id === p)).filter(Boolean);
/* Variante sans aide : les valeurs changent, les aides sont cachées. Les afficher compte. */
const sansAide = () => !!(cur.e && N.v && N.v.sans && !(EX()[cur.e.id] || {}).h);
const notion = (n, ouvre) => `<details class="ci-notion" id="nlNot"${ouvre ? ' open' : ''}><summary>${svgI('book')}<span>La notion de ce lab</span></summary><div>${n.p.map(x => `<p>${typo(esc(x))}</p>`).join('')}<h4 aria-level="3">Les mots à connaître</h4><dl>${n.mots.map(([t, d]) => `<dt>${typo(esc(t))}</dt><dd>${typo(esc(d))}</dd>`).join('')}</dl><p class="empty">${n.rappel ? 'Rappel de l\'appli sur les thèmes de ton TP. Il ne remplace pas ton cours.</p></div></details>' : `${n.cours ? esc(n.cours) : 'Hors cours'}. Sources lues le ${n.lu || '25/12/2026'} : ${n.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${typo(esc(t))}</a>`).join(' · ')}</p></div></details>`}`;
/* Un objectif : l'ouvrir donne un indice (une question, ou la méthode), puis la réponse. Un lab complet a les trois : question, méthode, réponse. */
function objectif(g, i, nu) {
  const x = g[4] || {}, tete = `<span class="mk">○</span> <span>${esc(g[0])}</span>`, rep = `<details class="nl-sol" data-n="2"><summary>Voir la réponse</summary><pre>${esc(g[3])}</pre></details>`;
  return `<li data-i="${i}">${nu ? `<div class="nl-nu">${tete}</div>` : `<details data-n="1"><summary>${tete}</summary>${x.q ? `<p>${typo(esc(x.q))}</p><details class="nl-sol" data-n="1"><summary>Voir la méthode</summary><p>${typo(esc(g[2]))}</p>${rep}</details>` : `<p>${typo(esc(g[2]))}</p>${rep}`}</details>`}<p class="nl-ret" hidden></p></li>`;
}
function renderBrief() {
  const B = q('#nlBrief'); if (cur.pme || cur.mod) return (cur.pme || cur.mod).brief(B);
  if (cur.free) {
    B.innerHTML = `<span class="eyebrow">Réseau libre</span><label class="empty" for="nlName">Nom du réseau</label><input type="text" id="nlName" maxlength="40" autocomplete="off" value="${esc(cur.free.name)}"><p>Construis le réseau que tu veux. Il est enregistré au fur et à mesure.</p><p class="empty">Astuces : la poignée ronde d'un appareil sert à tirer un câble, le clic droit ouvre ses actions, la molette zoome. L'appareil « Internet » donne trois accès (203.0.113.1, .5 et .9, en /30), un DNS public (8.8.8.8) et un site (198.51.100.10).</p><div class="actions"><button class="btn" id="nlDelNet">Supprimer ce réseau</button></div>`;
    q('#nlName').oninput = ev => { cur.free.name = ev.target.value.trim() || 'Sans nom'; store(); };
    let sure = false; q('#nlDelNet').onclick = ev => { if (!sure) { sure = true; ev.target.textContent = 'Confirmer la suppression'; return; } ST.free = ST.free.filter(f => f !== cur.free); store(); back(); }; return;
  }
  const e = cur.e, [h, ...rows] = DEF.plan, nu = sansAide(), P = aFaire(e), varie = !!(e.fam && e.rnd);
  B.innerHTML = `<div class="bar"><span class="eyebrow">${{ has: 'Routes au hasard · ', lab: 'Lab par thème · ', mont: 'À monter · ', exist: 'Réseau existant · ', tp: 'Mon TP · ' }[e.fam] || ''}Niveau ${e.niv} · ${e.min} min</span><span class="empty" id="nlProg"></span></div><h3 aria-level="2" style="margin:0">${typo(esc(e.t))}</h3><p>${typo(esc(DEF.ctx))}</p>${DEF.dem ? `<h4 aria-level="3">${e.fam === 'lab' || e.fam === 'has' ? 'Objectif' : e.fam === 'exist' ? 'Ce qu\'on te signale' : e.fam === 'tp' ? 'Ce que demande le TP' : 'Ce que veut le client'}</h4><ul class="nl-dem">${DEF.dem.map(x => `<li>${typo(esc(x))}</li>`).join('')}</ul>` : ''}
<p class="empty">${typo(esc(window.SAVOIRS_TXT('net', e.id)))}${P.length ? ` À faire avant : ${P.map(x => `<button class="link" data-pre="${x.id}">${typo(esc(x.t))}</button>`).join(' ')}` : ''}</p><h4 aria-level="3">${DEF.tp || 'Plan d\'adressage'}</h4><div class="nl-tw"><table><tr>${h.map(x => `<th>${esc(x)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${typo(esc(x))}</td>`).join('')}</tr>`).join('')}</table></div>
${DEF.notion ? notion(DEF.notion, !nu && !(EX()[e.id] || {}).net) : ''}<h4 aria-level="3">Objectifs</h4><ol class="nl-goals">${DEF.goals.map((g, i) => objectif(g, i, nu)).join('')}</ol>
${DEF.corrige ? `<div class="nl-cor"><button class="btn" id="nlCor" aria-expanded="false" aria-controls="nlCorB">Corriger mes routes</button><div id="nlCorB" hidden></div></div>` : ''}${nu ? `<p class="empty">Sans aide : ${e.tp && !autres() ? 'les mêmes valeurs' : 'd\'autres valeurs'}, et aucun indice. <button class="link" id="nlAide">Afficher les aides</button> (elles comptent).</p>` : `<p class="empty">Clique sur un objectif pour avoir un indice${DEF.goals.some(g => g[4]) ? ', puis la méthode, puis la réponse' : ''}. Un indice ouvert compte : l'exercice prouve alors le niveau « Guidé ».</p>`}
<div class="nl-done" id="nlDone" hidden><b>Réseau en service ✓</b><ul>${DEF.learn.map(x => `<li>${typo(esc(x))}</li>`).join('')}</ul>${DEF.piege ? `<p><b>Le piège classique.</b> ${typo(esc(DEF.piege))}</p><p><b>En vrai.</b> ${typo(esc(DEF.vrai))}</p>` : ''}<p class="empty" id="nlPr"></p><div class="actions">${varie ? `<button class="btn" id="nlVar">${DEF.hasard ? 'Un autre réseau, sans aide' : 'Faire la variante sans aide'}</button>` : ''}<button class="btn" id="nlNext">Exercice suivant</button></div></div>
<div class="actions">${DEF.hasard ? '<button class="btn" id="nlAutre">Autre réseau</button>' : ''}${e.fam ? varie && !(N.v || {}).sans ? '<button class="btn" id="nlNew">Variante sans aide</button>' : varie ? '<button class="btn" id="nlGuide">Version guidée</button>' : '' : '<button class="btn" id="nlNew">Refaire avec d\'autres adresses</button>'}${DEF.sol.cli ? '<button class="btn" id="nlCmp">Comparer une vraie configuration</button>' : ''}<button class="btn" id="nlReset">Recommencer</button></div>`;
  B.querySelectorAll('.nl-goals details').forEach(d => d.addEventListener('toggle', () => { if (!d.open) return; const r = d.dataset.n === '2'; aide(r ? 2 : 1); if (r) BLOQUE.aide('net', cur.e.id, +d.closest('li').dataset.i, stat, ouLi); }));
  if (q('#nlCmp')) q('#nlCmp').onclick = ev => CompareUI.ouvre({ doc: ev.currentTarget.ownerDocument, cle: 'net:' + e.id, lab: () => X && CompareIOS.reseau(e, N.v || X.vals(e)), panne: EST_PANNE('net', e.id), aide, bloque: i => BLOQUE.aide('net', e.id, i, stat, ouLi) });
  if (nu) q('#nlAide').onclick = () => { aide(1); renderBrief(); stat = []; check(); }; B.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => openEx(b.dataset.pre));
  if (q('#nlVar')) q('#nlVar').onclick = () => reset(X.vals(e, true)); if (q('#nlGuide')) q('#nlGuide').onclick = () => reset(X.vals(e));
  if (q('#nlAutre')) q('#nlAutre').onclick = () => { const v = X.vals(e, true); if (!(N.v || {}).sans) delete v.sans; reset(v); };
  if (q('#nlCor')) q('#nlCor').onclick = () => { const o = q('#nlCorB').hidden; if (o && !(EX()[e.id] || {}).vu) { const s = sansAide(); aide(1); if (s) { renderBrief(); stat = []; check(); } } corrige(o); if (o) q('#nlCorB').scrollIntoView({ block: 'nearest' }); };
  q('#nlReset').onclick = () => reset(N.v || X.vals(e)); if (q('#nlNew')) q('#nlNew').onclick = () => reset(X.vals(e, true));
  const nx = !e.tp && X.E[X.E.indexOf(e) + 1]; if (e.tp) MesTPage.dansLab(B, e.tp, N.v, aide); if (nx) q('#nlNext').onclick = () => openEx(nx.id); else q('#nlNext').hidden = true;
}
const ouLi = i => q(`.nl-goals li[data-i="${i}"]`), rate = () => { if (DEF) BLOQUE.teste('net', cur.e.id, stat, ouLi); };
/* Retour précis : ce que fait le réseau en ce moment, pourquoi, et comment le voir soi-même. Seulement pour l'objectif en cours, quand un essai n'a pas l'effet voulu. */
function retour() { const k = stat.indexOf(false); DEF.goals.forEach((g, i) => { const p = q(`.nl-goals li[data-i="${i}"] > .nl-ret`), x = g[4] && g[4].d; let t = ''; if (p && x && i === k) try { t = x(N) || ''; } catch (e) { } if (p) { p.hidden = !t; p.innerHTML = t ? typo(esc(t)) : ''; } }); }
/* « Corriger mes routes » : chaque ligne tapée, juste ou fausse, et pourquoi. La commande qui corrige est repliée : l'ouvrir compte comme une réponse. */
let corVu = '';
function corrige(ouvert) {
  const B = q('#nlCorB'), b = q('#nlCor'); if (!B) return; if (ouvert === undefined) ouvert = !B.hidden; B.hidden = !ouvert; b.setAttribute('aria-expanded', ouvert); b.textContent = ouvert ? 'Fermer la correction' : 'Corriger mes routes'; if (!ouvert) return;
  const h = DEF.corrige(N).map((r, i) => `<h4 aria-level="3">${esc(r.nm)} : ${r.ok ? 'tout est juste' : r.L.some(x => x.c) ? 'à revoir' : 'rien d\'écrit'}</h4><ul>${r.L.map(x => `<li class="${x.ok ? 'ok' : 'ko'}"><b>${x.ok ? '✓ Juste' : x.manque ? '✗ Manque' : '✗ Faux'}</b>${x.c ? ` <code>${esc(x.c)}</code>` : ''}<p>${typo(esc(x.t.replace(/^./, c => c.toUpperCase())))}</p>${x.fix.length ? `<details class="nl-sol" data-g="${i}"><summary>Voir la commande</summary><pre>${esc(x.fix.join('\n'))}</pre></details>` : ''}</li>`).join('')}</ul>${r.aussi ? `<p class="empty">${typo(esc(r.aussi[0]))}${r.aussi.slice(1).map(c => ` <code>${esc(c)}</code>`).join('')}</p>` : ''}`).join('');
  if (h === corVu && B.innerHTML) return; corVu = h; B.innerHTML = h;
  B.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => { if (!d.open || (EX()[cur.e.id] || {}).vu) return; aide(2); BLOQUE.aide('net', cur.e.id, +d.dataset.g, stat, ouLi); }));
}
function check() {
  if (!DEF) return; let n = 0; const old = stat.join(); stat = DEF.goals.map(g => { try { return !!g[1](N); } catch (e) { return false; } });
  stat.forEach((r, i) => { if (r) n++; const li = q(`.nl-goals li[data-i="${i}"]`); li.classList.toggle('ok', r); li.classList.toggle('now', !r && stat.indexOf(false) === i); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
  retour(); corrige(); BLOQUE.leve('net', cur.e.id, stat);
  const all = n === stat.length, s = EX()[cur.e.id] = Object.assign(EX()[cur.e.id] || {}, { n }); q('#nlProg').textContent = `${n}/${stat.length} objectifs`; q('#nlDone').hidden = !all;
  if (all && old !== stat.join() && old) msg('Tous les objectifs sont validés. Le réseau est en service.');
  if (all) { s.done = true; if (!s.vu) { s.vu = 1; s.t = PREUVE('net', cur.e.id, s.h, autres() ? { v: 1 } : {}); BLOQUE.fin('net', cur.e.id, ouLi(stat.length - 1)); } q('#nlPr').textContent = s.t || ''; }
  if (old !== stat.join()) { const B = q('#nlBrief'), t = all ? q('#nlDone') : q('.nl-goals li.now'); if (t && B.scrollHeight > B.clientHeight + 4) B.scrollTop += t.getBoundingClientRect().top - B.getBoundingClientRect().top - B.clientHeight / 3; }
}
/* Un switch peut couper un port, refuser une offre ou un message ARP : ses messages vont dans son terminal, et une coupure se dit aussi sous le plan */
let coupes = null;
const cableCoupe = l => [[l[0], l[1]], [l[2], l[3]]].some(([d, n]) => N.devs[d].sec && S._.SEC.err(N.devs[d], n)), ROUGE = l => cableCoupe(l) ? 'Voyant rouge : prise coupée par le switch.' : '';
const enErreur = () => Object.values(N.devs).flatMap(d => Object.keys((d.sec && d.sec.err) || {}).map(n => d.id + '|' + n));
function journal(ici) { for (const x of Object.values(N.devs)) if (x.logq && x.logq.length) { if (x.id !== ici) outs[x.id] = (outs[x.id] || welcome(x)) + x.logq.join('\n') + '\n'; x.logq = []; } }
const CAUSE = { bpduguard: 'un switch est branché dessus', 'psecure-violation': 'une machine non prévue y est branchée' };
function veille(ici) { S.surveille(N); journal(ici); const L = enErreur(), neuf = coupes ? L.filter(x => !coupes.includes(x)) : []; coupes = L; if (!neuf.length) return ''; const [id, n] = neuf[0].split('|'), e = N.devs[id].sec.err[n]; return `${id} a coupé son port ${sh(n)} : ${CAUSE[e.r] || e.r}.`; }
function change() { oublie(); const cp = veille(); draw(); win(); check(); save(); if (hors()) cadrer(true); if (cp) { avis = cp; msg(cp, 1); } }

/* ---------- Messages et annulation ---------- */
let avis = '';   // une coupure de port ne doit pas être effacée par le message qui suit dans la même action
function msg(t, bad, un) { if (avis && t !== avis) { t = t.replace(/\s*$/, ' ') + avis; bad = 1; } if (avis) setTimeout(() => { avis = ''; }); const m = q('#nlMsg'); m.className = 'nl-msg' + (bad ? ' ko' : ''); m.textContent = t; if (un && !Retour.bloque) { const b = document.createElement('button'); b.className = 'link'; b.textContent = 'Annuler'; b.onclick = annule; m.append(' ', b); } }
function keep(t) { msg(t, 0, 1); }
/* Historique : un pas par vraie modification (les pings et l'affichage n'en créent pas) */
const sig = t => Retour.signe(t, Retour.reseau);
let fige = false;
function histo(p) { const t = JSON.stringify(p), g = sig(t); if (fige) { fige = false; sigD = g; } else if (g !== sigD) { if (etatD) passe.push(etatD); if (passe.length > 60) passe.shift(); futur = []; sigD = g; } etatD = t; boutH(); }
function boutH() { const a = q('#nlUndo'), b = q('#nlRedo'); if (a) { a.disabled = !passe.length; b.disabled = !futur.length; } }
function remet(de, vers, t) { if (Retour.bloque || !de.length) return; vers.push(etatD); etatD = de.pop(); sigD = sig(etatD); N = unpack(JSON.parse(etatD)); if (cur.pme) cur.pme.P.N = N; DEF = cur.e ? cur.e.f(N.v || X.vals(cur.e)) : null; if (sel && !N.devs[sel]) sel = null; for (const i of [...gr]) if (!N.devs[i]) gr.delete(i); from = null; pop(); fige = true; change(); boutH(); msg(t); }
function annule() { remet(passe, futur, 'C\'est annulé.'); }
function refait() { remet(futur, passe, 'C\'est rétabli.'); }

/* ---------- Plan ---------- */
const ICON = {
  router: '<ellipse class="ic" cx="0" cy="0" rx="30" ry="20"/><path class="ln" d="M-18 0h11m-4-4l4 4l-4 4M18 0h-11m4-4l-4 4l4 4M0-15v9m-3-3l3 3l3-3M0 15v-9m-3 3l3-3l3 3"/>',
  switch: '<rect class="ic" x="-32" y="-16" width="64" height="32" rx="4"/><path class="ln" d="M-20-5h34m-5-4l5 4l-5 4M20 6h-34m5-4l-5 4l5 4"/>',
  pc: '<rect class="ic" x="-24" y="-20" width="48" height="31" rx="3"/><path class="ln" d="M0 11v8M-12 20h24"/>',
  mls: '<rect class="ic" x="-32" y="-19" width="64" height="38" rx="4"/><circle class="ln" cx="0" cy="0" r="12"/><path class="ln" d="M-27 0h12m-4-4l4 4l-4 4M27 0h-12m4-4l-4 4l4 4M0-8v16M-8 0h16"/>',
  fw: '<rect class="ic" x="-28" y="-20" width="56" height="40" rx="3"/><path class="ln" d="M-28-7h56M-28 7h56M-9-20v13M13-20v13M-18-7v14M2-7v14M20-7v14M-9 7v13M13 7v13"/>',
  ap: '<rect class="ic" x="-26" y="2" width="52" height="17" rx="5"/><path class="ln" d="M-16 11h.01M-8 11h.01M-9-4a13 13 0 0 1 18 0M-17-12a24 24 0 0 1 34 0"/>',
  net: '<path class="ic" d="M-20 18a13 13 0 0 1-3-25.500a18 18 0 0 1 34-6a14 14 0 0 1 13 31.500z"/>',
  lap: '<rect class="ic" x="-20" y="-19" width="40" height="27" rx="3"/><path class="ic" d="M-27 12h54l-4 7h-46z"/>',
  tel: '<rect class="ic" x="-12" y="-23" width="24" height="44" rx="5"/><path class="ln" d="M-3 15h6"/>',
  imp: '<path class="ic" d="M-14-6v-16h28v16"/><rect class="ic" x="-25" y="-7" width="50" height="20" rx="3"/><path class="ic" d="M-14 6h28v15h-28z"/><path class="ln" d="M-8 13h16M17-1h.01"/>',
  voip: '<rect class="ic" x="-24" y="-13" width="48" height="33" rx="4"/><path class="ic" d="M-25-13v-6a5 5 0 0 1 5-5h40a5 5 0 0 1 5 5v6h-12v-4h-26v4z"/><path class="ln" d="M4 0h.01M11 0h.01M18 0h.01M4 7h.01M11 7h.01M18 7h.01M4 14h.01M11 14h.01M18 14h.01M-16 0h11v12h-11z"/>',
  srv: '<rect class="ic" x="-16" y="-24" width="32" height="46" rx="3"/><path class="ln" d="M-9-14h18M-9-5h18M-9 13h5"/>'
};
function endUp(l, e) { if (l[4]) return false; const [a, ia, b, ib] = l, id = e ? b : a, f = e ? ib : ia, d = N.devs[id]; if (d.off) return false; if (d.kind !== 'pc') return S.ifStatus(N, id, f)[1] === 'up'; const o = e ? [a, ia] : [b, ib], od = N.devs[o[0]]; return !od.off && (od.kind === 'pc' || !od.ifs[o[1]].shut); }
function ends(l) { const p = N.pos[l[0]], r = N.pos[l[2]], dx = r.x - p.x, dy = r.y - p.y, L = Math.hypot(dx, dy) || 1, twin = N.links.filter(k => (k[0] === l[0] && k[2] === l[2]) || (k[0] === l[2] && k[2] === l[0])), t = twin.indexOf(l), o = (t - (twin.length - 1) / 2) * 16 * (l[0] === twin[0][0] ? 1 : -1), nx = -dy / L * o, ny = dx / L * o; return { x1: p.x + nx, y1: p.y + ny, x2: r.x + nx, y2: r.y + ny, ux: dx / L, uy: dy / L, L }; }
/* ---------- Vue : cadrage automatique, zoom à la molette, déplacement du fond ---------- */
let vue = null, autoV = true;
/* l'appareil montré à droite : c'est lui que le schéma met en évidence */
const vis = () => COL.ouvert && !vt ? sel : null;
function boite(m = 85) {
  const P = Object.values(N.pos), Z = N.zones || []; if (!P.length && !Z.length) return [0, 0, 1000, 480];
  const x0 = Math.min(...P.map(p => p.x - m), ...Z.map(z => z.x - 14)), y0 = Math.min(...P.map(p => p.y - 52), ...Z.map(z => z.y - 14)), x1 = Math.max(...P.map(p => p.x + m), ...Z.map(z => z.x + z.w + 14)), y1 = Math.max(...P.map(p => p.y + (p.n ? 106 : 88)), ...Z.map(z => z.y + z.h + 14)); return [x0, y0, x1, y1];
}
function cadrer(tout) {
  const svg = q('#nlSvg'), cv = q('#nlCv'); if (!N || drag) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const [x0, y0, x1, y1] = boite(); let vb, k;
  if (tout) autoV = true; if (!vue || autoV) { k = Math.min(w / (x1 - x0), h / (y1 - y0), .95); const [a0, , a1] = boite(Math.max(85, 82 * Math.min(1.7, .84 / k))); k = Math.min(k, w / (a1 - a0)); vue = { k, x: (x0 + x1 - w / k) / 2, y: (y0 + y1 - h / k) / 2 }; }
  k = vue.k; vb = [vue.x, vue.y, w / k, h / k];
  const t = vb.map(v => Math.round(v * 10) / 10).join(' '); if (svg.getAttribute('viewBox') !== t) svg.setAttribute('viewBox', t);
  svg.classList.toggle('loin', !!vue && k < .62); svg.style.setProperty('--tz', Math.max(1, Math.min(1.7, .84 / k)).toFixed(2)); const e = q('#nlZv'); if (e) e.textContent = Math.round(k * 100) + ' %'; poser();
}
const hors = () => { if (!vue) return true; const cv = q('#nlCv'), [x0, y0, x1, y1] = boite(); return x0 < vue.x - 2 || y0 < vue.y - 2 || x1 > vue.x + cv.clientWidth / vue.k + 2 || y1 > vue.y + cv.clientHeight / vue.k + 2; };
function zoom(f, ev) {
  if (!vue) return; const r = q('#nlCv').getBoundingClientRect(), cx = ev ? ev.clientX - r.left : r.width / 2, cy = ev ? ev.clientY - r.top : r.height / 2, k = Math.max(.3, Math.min(2.2, vue.k * f));
  vue = { k, x: vue.x + cx / vue.k - cx / k, y: vue.y + cy / vue.k - cy / k }; autoV = false; pop(); cadrer();
}
/* Noms de ports : chacun cherche la place libre la plus proche de sa prise, le long de son câble. Aucun ne couvre un appareil, un nom, un voyant ou un autre port ;
   celui qui n'a pas de place reste caché (il revient en zoomant). */
let LB = [], SG = [];
function poser() {
  const svg = q('#nlSvg'), tz = parseFloat(svg.style.getPropertyValue('--tz')) || 1, O = [], vus = [];
  qa('#nlSvg .dv').forEach(g => { const p = N.pos[g.dataset.id]; if (!p) return; const T = [...g.children].filter(e => e.tagName === 'text'), b = kd(N.devs[g.dataset.id]) === 'router' ? 40 : 42;
    T.forEach((e, i) => e.setAttribute('y', Math.round((b + 15 * (tz - 1) + 18 * tz * i) * 10) / 10)); O.push([p.x - 37, p.y - 28, p.x + 37, p.y + 25]);
    T.forEach(e => { const c = e.getBBox(); if (c.width) O.push([p.x + c.x, p.y + c.y + c.height * .16, p.x + c.x + c.width, p.y + c.y + c.height * .9]); }); });
  qa('#nlSvg .zn text').forEach(e => { const c = e.getBBox(); if (c.width) O.push([c.x, c.y, c.x + c.width, c.y + c.height]); });
  qa('#nlSvg circle:is(.up,.dn,.bk)').forEach(c => { const x = +c.getAttribute('cx'), y = +c.getAttribute('cy'); O.push([x - 6, y - 6, x + 6, y + 6]); });
  const E = qa('#nlSvg text.pt'), h = 13 * tz, inter = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const dist = (x, y, s) => { const dx = s[2] - s[0], dy = s[3] - s[1], u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - s[0] - u * dx, y - s[1] - u * dy); };
  const coupe = (b, s) => { let a = 0, z = 1; for (const [p, d, lo, hi] of [[s[0], s[2] - s[0], b[0], b[2]], [s[1], s[3] - s[1], b[1], b[3]]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; } const u = (lo - p) / d, v = (hi - p) / d; a = Math.max(a, Math.min(u, v)); z = Math.min(z, Math.max(u, v)); } return a <= z; };
  LB.map((l, n) => ({ ...l, e: E[n] })).filter(l => l.e && getComputedStyle(l.e).display !== 'none').sort((a, b) => b.act - a.act || a.L - b.L).forEach(l => {
    const w = l.e.textContent.length * 9.6 * tz, nx = -l.uy, ny = l.ux, ec = Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2 + 5; let best = null, bs = 1e9;
    for (let d = Math.min(l.r, l.L * .3) * .6; d <= l.L * .7; d += 6) for (const g of [0, 10, 20, 32]) for (const c of g ? [-1, 1] : [-1, 1, 0]) {
      const x = l.x + l.ux * d + nx * (ec + g) * c, y = l.y + l.uy * d + ny * (ec + g) * c, b = [x - w / 2 - 2, y - h / 2 - 2, x + w / 2 + 2, y + h / 2 + 2];
      let s = Math.abs(d - l.r) * .5 + g * 1.5 + (c ? (ny * c > 0 ? 3 : 0) : 14); if (d > l.L * .47) s += 40; if (s >= bs) continue;
      if (O.some(o => inter(b, o) > 0) || vus.some(o => inter(b, o) > 0)) continue;
      const mien = dist(x, y, SG[l.i]); SG.forEach((g, n) => { if (n === l.i) return; if (coupe(b, g)) s += 25; if (dist(x, y, g) < mien) s += 60; });
      if (s < bs) { bs = s; best = [x, y, b]; }
    }
    l.e.classList.toggle('sans', !best); if (best) { vus.push(best[2]); l.e.setAttribute('x', best[0].toFixed(1)); l.e.setAttribute('y', (best[1] + 5.5 * tz).toFixed(1)); }
  });
}
function draw() {
  const svg = q('#nlSvg'), foc = document.activeElement && document.activeElement.closest && document.activeElement.closest('#nlSvg .dv'), fid = foc && foc.dataset.id; let h = '', t = ''; const sel = vis();
  (N.zones || []).forEach((z, i) => { h += `<g class="zn" data-zone="${i}"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="14"/><text x="${z.x + 14}" y="${z.y + 27}">${esc(z.t)}</text></g>`; });
  if (sel && N.devs[sel] && N.devs[sel].kind === 'ap') h += `<circle class="ray" cx="${N.pos[sel].x}" cy="${N.pos[sel].y}" r="${S.RAYON}"/>`;
  for (const d of Object.values(N.devs)) { const a = S.assoc(N, d); if (!a || !a.ap) continue; const p = N.pos[d.id], r = N.pos[a.ap]; h += `<line class="wl" x1="${p.x}" y1="${p.y}" x2="${r.x}" y2="${r.y}"/>`; }
  const BK = S.bloques(N); LB = []; SG = [];
  N.links.forEach((l, i) => {
    const e = ends(l), cls = (l[1].startsWith('Serial') ? 's' : need(l[0], l[2]) === 'croise' ? 'x' : '') + (l[4] ? ' cut' : ''), act = l[0] === sel || l[2] === sel; SG.push([e.x1, e.y1, e.x2, e.y2]);
    h += `<g data-link="${i}"><line class="lk ${cls}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/><line class="lkh" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/>${l[4] ? `<path class="ctx" d="M${(e.x1 + e.x2) / 2 - 9} ${(e.y1 + e.y2) / 2 - 9}l18 18m0-18l-18 18"/>` : ''}</g>`;
    [0, 1].forEach(k => { const d = N.devs[l[k * 2]], f = l[k * 2 + 1], s = k ? -1 : 1, x0 = k ? e.x2 : e.x1, y0 = k ? e.y2 : e.y1, dn = e.uy * s > .45, r = Math.min(dn ? 60 + (d.nom ? 18 : 0) : 40 + 8 * Math.abs(e.ux), e.L * (dn ? .4 : .32)), x = x0 + e.ux * s * r, y = y0 + e.uy * s * r;
      h += `<circle class="${endUp(l, k) ? (BK[l[k * 2] + ':' + f] ? 'bk' : 'up') : 'dn'}" cx="${x}" cy="${y}" r="6" stroke-width="2"/>`;
      if (labels && f !== 'nic') { let a = ''; if (d.fw) a = ' ' + S.ZONE[f]; else if (d.kind !== 'pc' && d.ifs[f].ip != null) a = ' .' + (d.ifs[f].ip & 255); t += `<text class="pt${act ? ' s' : ''}" data-e="${i},${k}">${esc(sh(f) + a)}</text>`; LB.push({ i, act, x: x0, y: y0, ux: e.ux * s, uy: e.uy * s, r, L: e.L }); } });
  });
  for (const [id, d] of Object.entries(N.devs)) {
    const p = N.pos[id], k = kd(d), w = S.assoc(N, d); let sub = '';
    if (labels) sub = d.off ? 'éteint' : w && w.why ? 'pas de Wi-Fi' : d.kind === 'pc' ? (d.ip != null ? n2(d.ip) + '/' + S.plen(d.mask) : FenetreV6.sousNom(N, d) || 'pas d\'adresse') : k === 'switch' && d.ifs.Vlan1.ip != null ? n2(d.ifs.Vlan1.ip) : k === 'ap' ? (d.ssids.length ? d.ssids.map(s => s.nom).join(', ').slice(0, 26) : 'aucun réseau') : ''; else if (d.off) sub = 'éteint';
    const y0 = k === 'router' ? 40 : 42;
    h += `<g class="dv${id === (from ? from.id : sel) ? ' sel' : ''}${gr.has(id) ? ' grp' : ''}${d.off ? ' off' : ''}" data-id="${id}" tabindex="0" role="button" aria-label="${esc(`${KIND[k]} ${id}${d.nom ? ' (' + d.nom + ')' : ''}${sub ? ', ' + sub : ''}${gr.has(id) ? ', sélectionné' : ''}`)}" transform="translate(${p.x} ${p.y})"><rect class="hal" x="-46" y="-34" width="92" height="${d.nom ? 120 : 102}" rx="10"/>${ICON[k]}<text y="${y0}">${esc(id)}</text>${locked(id) ? '<use href="#i-lock" class="lkx" x="26" y="-36" width="22" height="22"/>' : ''}${d.nom ? `<text class="nm" y="${y0 + 18}">${esc(d.nom)}</text>` : ''}${sub ? `<text class="ad" y="${y0 + (d.nom ? 36 : 18)}">${esc(sub)}</text>` : ''}${k === 'tel' ? '' : '<g class="hd" transform="translate(40 -26)"><circle r="17" class="hdz"/><circle r="9"/><path d="M-4 0h8M0-4v8"/></g>'}</g>`;
  }
  if (!Object.keys(N.devs).length) h += '<text class="emp" x="500" y="240">Le plan est vide. Pose ton premier appareil.</text>';
  svg.innerHTML = h + t; if (vt) INSP.replace(); poser(); svg.classList.toggle('del', tool === 'del'); svg.classList.toggle('tz', tool === 'zone'); if (fid) { const g = svg.querySelector(`.dv[data-id="${fid}"]`); if (g) g.focus({ preventScroll: true }); }
}
const I2 = { undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>', zone: '<rect x="3.500" y="5" width="17" height="14" rx="2.500" stroke-dasharray="3.500 2.800"/>', eti: '<path d="M4 7h16M4 12h10M4 17h13"/>' };
const ic2 = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I2[k]}</svg>`;
function tools() {
  const G = [['Réseau', ['router', 'switch', 'mls', 'fw', 'ap', 'net']], ['Postes', ['pc', 'lap', 'tel', 'srv', 'imp', 'voip']]];
  q('#nlAdd').innerHTML = G.map(([g, l]) => `<span class="nl-pg" role="group" aria-label="${g}">${l.map(k => `<button class="add" data-k="${k}" title="Poser : ${KIND[k]}"><svg viewBox="-36 -28 72 54" aria-hidden="true">${ICON[k]}</svg><span>${COURT[k] || KIND[k]}</span></button>`).join('')}</span>`).join('');
  const T = (k, i, t) => `<button class="chip" data-t="${k}" aria-pressed="${k === tool}" title="${t.replace(/<[^>]+>/g, '')}">${i}<span>${t.replace(/<[^>]+>/g, '')}</span></button>`;
  q('#nlTool').innerHTML = T('sel', svgI('cursor'), 'Sélection') + T('auto', '<svg class="cbl droit" viewBox="0 0 26 8" aria-hidden="true"><path d="M1 4h24"/></svg>', 'Câble')
    + `<select id="nlCt" class="nl-sel" aria-label="Type de câble">${Object.entries(CAB).map(([k, t]) => `<option value="${k}">${k === 'auto' ? 'Auto' : t[0].toUpperCase() + t.slice(1)}</option>`).join('')}</select>`
    + T('ping', svgI('send'), 'Tester') + `<select id="nlPro" class="nl-sel" aria-label="Que veux-tu envoyer ?">${TESTS.map((x, i) => `<option value="${i}">${x[2]}</option>`).join('')}</select>` + T('zone', ic2('zone'), '<span>Zone</span>') + T('del', svgI('trash'), '<span>Supprimer</span>');
  q('#nlHist').innerHTML = `<button class="tb" id="nlUndo" title="Annuler (Ctrl+Z)" aria-label="Annuler">${ic2('undo')}</button><button class="tb" id="nlRedo" title="Rétablir (Ctrl+Y)" aria-label="Rétablir">${ic2('redo')}</button><button class="chip" id="nlLab" aria-pressed="${labels}" title="Ports et adresses sur le plan">${ic2('eti')}<span>Étiquettes</span></button>`;
  q('#nlZoom').innerHTML = `<button class="tb" data-z="0.8" aria-label="Réduire">−</button><span id="nlZv"></span><button class="tb" data-z="1.25" aria-label="Agrandir">+</button><button class="btn mini" id="nlFit" title="Montrer tout le réseau">Ajuster</button>`;
  q('#nlUndo').onclick = annule; q('#nlRedo').onclick = refait; q('#nlLab').onclick = () => { labels = !labels; q('#nlLab').setAttribute('aria-pressed', labels); draw(); };
  qa('#nlZoom [data-z]').forEach(b => b.onclick = () => zoom(+b.dataset.z)); q('#nlFit').onclick = () => cadrer(true); boutH();
  qa('#nlTool .chip').forEach(b => b.onclick = () => setTool(b.dataset.t === 'auto' ? q('#nlCt').value : b.dataset.t));
  q('#nlCt').onchange = e => setTool(e.target.value); q('#nlPro').onchange = e => { proto = +e.target.value; setTool('ping'); }; q('#nlPro').value = proto = 0;
  qa('#nlAdd .add').forEach(b => {
    let st = null, g = null;
    b.onpointerdown = ev => { st = [ev.clientX, ev.clientY]; b.setPointerCapture(ev.pointerId); };
    b.onpointermove = ev => { if (!st || Math.hypot(ev.clientX - st[0], ev.clientY - st[1]) < 8) return; if (!g) { g = document.createElement('div'); g.className = 'nl-ghost'; g.textContent = KIND[b.dataset.k]; document.body.appendChild(g); } g.style.left = ev.clientX + 'px'; g.style.top = ev.clientY + 'px'; };
    b.onpointerup = ev => { if (!g) { st = null; return; } g.remove(); g = null; st = null; b.dataset.skip = 1; setTimeout(() => delete b.dataset.skip, 50); const r = q('#nlCv').getBoundingClientRect(); if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) addDev(b.dataset.k, pt(ev)); };
    b.onpointercancel = () => { if (g) g.remove(); g = null; st = null; };
    b.onclick = () => { if (!b.dataset.skip) addDev(b.dataset.k); };
  });
}
const HELP = { sel: 'Clique sur un appareil pour le configurer, fais-le glisser pour le déplacer. Sa poignée ronde tire un câble, le clic droit montre ses actions. Ctrl+clic en choisit plusieurs.', auto: 'Câble automatique : clique sur le premier appareil. Le type de câble et les ports sont choisis pour toi.', zone: 'Trace un rectangle sur le plan : bureau, étage, agence…', droit: 'Câble droit : clique sur le premier appareil.', croise: 'Câble croisé : clique sur le premier appareil.', serie: 'Câble série (entre routeurs) : clique d\'abord sur le côté DCE, celui qui donne l\'horloge.', ping: 'Clique sur l\'appareil qui envoie le ping.', del: 'Clique sur un appareil ou un câble pour le supprimer.' };
function setTool(t) { tool = t; from = null; if (t !== 'sel') gr.clear(); pop(); const c = CAB[t] ? 'auto' : t; qa('#nlTool .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === c)); if (CAB[t]) q('#nlCt').value = t; msg(HELP[t]); draw(); }
function pt(ev) { const s = q('#nlSvg'), p = s.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const r = p.matrixTransform(s.getScreenCTM().inverse()); return { x: Math.max(50, Math.min(W - 50, Math.round(r.x))), y: Math.max(38, Math.min(H - 62, Math.round(r.y))) }; }
function freeSpot(k) {
  const Y = INFRA.includes(k) ? (['switch', 'mls', 'ap'].includes(k) ? [225, 70, 320] : [70, 225, 320]) : [395, 300, 150], P = Object.values(N.pos); let best = null, bd = -1;
  for (const [ys, xs] of [[Y, [200, 500, 800, 350, 650, 90, 910]], [[540, 680, ...Y], [200, 500, 800, 350, 650, 1100, 1300]]]) for (const y of ys) for (const x of xs) { const d = Math.min(999, ...P.map(p => Math.hypot(p.x - x, (p.y - y) * 1.2))); if (d > 125) return { x, y }; if (d > bd) { bd = d; best = { x, y }; } } return best;
}
const neuf = k => { let i = 1; while (N.devs[PRE[k] + i]) i++; return PRE[k] + i; };
const DIT = { router: ' Ses interfaces sont éteintes au départ, comme sur un vrai routeur.', mls: ' Pour qu\'il route entre les VLAN : ip routing, puis une interface vlan par réseau.', fw: ' Trois zones : WAN (Internet), LAN et DMZ. Tout ce qui n\'est pas autorisé est bloqué.', ap: ' Branche-la sur un switch, puis crée un réseau Wi-Fi.', net: ' Relie-y ton routeur ou ton pare-feu.', lap: ' Relie-le au Wi-Fi (onglet « Wi-Fi ») ou avec un câble.', tel: ' Il se connecte seulement en Wi-Fi.', voip: ' Branche-le sur un switch ; un PC peut se brancher derrière lui.' };
function addDev(k, p) { if (fixe()) return; if (Object.keys(N.devs).length >= 40) return msg('40 appareils au maximum sur un plan.', 1); const id = neuf(k); N.devs[id] = X.mk(id, k); N.pos[id] = p || freeSpot(k); delete outs[id]; if (tool !== 'sel') setTool('sel'); change(); msg(`${id} est posé. Clique dessus pour l'ouvrir.` + (DIT[k] || '')); }
/* ---------- Copier, coller, dupliquer : un ou plusieurs appareils, avec les câbles qui les relient entre eux ---------- */
function prend(ids) { if (fixe()) return null; ids = ids.filter(i => N.devs[i] && !locked(i)); if (!ids.length) return null; const devs = {}, pos = {}; for (const i of ids) { devs[i] = N.devs[i]; pos[i] = Object.assign({}, N.pos[i]); } const links = N.links.filter(l => devs[l[0]] && devs[l[2]]); return { ids, pos, k: Object.fromEntries(ids.map(i => [i, kd(N.devs[i])])), devs: pack({ devs }).devs, links: JSON.parse(JSON.stringify(links)) }; }
function pose(c, dx, dy) {
  if (Object.keys(N.devs).length + c.ids.length > 40) return msg('40 appareils au maximum sur un plan.', 1); const nv = {};
  for (const i of c.ids) { const n = neuf(c.k[i]), x = JSON.parse(JSON.stringify(c.devs[i])), p = c.pos[i]; nv[i] = n; x.id = n; x.leases = []; x.startup = null; delete x.ment; delete x.sec; delete x.vpnm; if (x.wg) Object.assign(x.wg, { k: FenetreVPN.neuf().k }); if (x.kind === 'pc') { x.mac = S.macOf(n + ':nic'); x.ip = null; x.dhcpSrv = null; } N.devs[n] = unpack({ devs: { [n]: x }, links: [] }).devs[n]; N.pos[n] = { x: Math.round(borneX(p.x + dx)), y: Math.round(borneY(p.y + dy)) }; delete outs[n]; }
  for (const l of c.links) { const m = l.slice(); m[0] = nv[l[0]]; m[2] = nv[l[2]]; N.links.push(m); }
  gr.clear(); const L = Object.values(nv); if (L.length > 1) L.forEach(i => gr.add(i)); change(); return L;
}
function copie(id) { const c = prend([id]), L = c && pose(c, 130, 30); if (L) msg(`${L[0]} est une copie de ${id}.` + (N.devs[L[0]].kind === 'pc' ? ' Donne-lui sa propre adresse.' : ' Pense à changer son nom et ses adresses.')); }
const nb = n => `${n} appareil${n > 1 ? 's' : ''}`, RAPPEL = ' Donne-leur leurs propres noms et adresses.';
function copieG(ids) { const c = prend(ids); if (!c) return msg('Rien à copier : cet appareil appartient au fournisseur d\'accès.', 1); clip = c; msg(`${nb(c.ids.length)} copié${c.ids.length > 1 ? 's' : ''}. Ctrl+V pour coller.`); }
function colleG(p) { if (!clip) return msg('Rien à coller : choisis des appareils, puis Ctrl+C.', 1); let dx = 60, dy = 50; if (p) { const P = Object.values(clip.pos); dx = p.x - (Math.min(...P.map(q => q.x)) + Math.max(...P.map(q => q.x))) / 2; dy = p.y - (Math.min(...P.map(q => q.y)) + Math.max(...P.map(q => q.y))) / 2; } const L = pose(clip, dx, dy); if (L) { msg(`${nb(L.length)} collé${L.length > 1 ? 's' : ''}.` + RAPPEL); foc(L[0]); } }
function duplique(ids) { const c = prend(ids), L = c && pose(c, 60, 50); if (L) { msg(`${nb(L.length)} de plus.` + RAPPEL); foc(L[0]); } }
function toutSel() { setTool('sel'); gr = new Set(Object.keys(N.devs)); draw(); msg(gr.size ? `${nb(gr.size)} dans la sélection.` : 'Le plan est vide.'); }
function bascule(id) { gr.has(id) ? gr.delete(id) : gr.add(id); draw(); foc(id); msg(gr.size ? `${nb(gr.size)} dans la sélection. Glisse, copie ou supprime : tout suit.` : HELP.sel); }
/* Le clavier suit la sélection : l'appareil prend le focus, à la place du terminal */
const foc = id => { const g = svg.querySelector(`.dv[data-id="${id}"]`); if (g) g.focus({ preventScroll: true }); };
function courant(id) { const d = N.devs[id]; d.off = !d.off; if (!d.off) delete d.off; change(); msg(d.off ? `${id} est éteint : plus rien ne passe par lui.` : `${id} est rallumé.`); }
function coupe(i) { const l = N.links[i]; if (l[4]) l.length = 4; else l[4] = 1; change(); msg(l[4] ? cur.pme ? `Câble ${l[0]}–${l[2]} débranché.` : `Câble ${l[0]}–${l[2]} coupé : tu simules une panne.` : `Câble ${l[0]}–${l[2]} ${cur.pme ? 'rebranché' : 'rétabli'}.`); }
function delDev(id) { pop(); if (fixe()) return; if (locked(id)) return msg(`${id} appartient au fournisseur d'accès : tu ne peux pas le supprimer.`, 1); ote(id); change(); keep(`${id} et ses câbles sont supprimés.`); }
function delG() { pop(); if (fixe()) return; const L = [...gr].filter(i => !locked(i)); if (!L.length) return msg('Ces appareils appartiennent au fournisseur d\'accès : tu ne peux pas les supprimer.', 1); L.forEach(ote); gr.clear(); change(); keep(`${nb(L.length)} supprimé${L.length > 1 ? 's' : ''}, avec leurs câbles.`); }
function ote(id) { N.links = N.links.filter(l => l[0] !== id && l[2] !== id); for (const d of Object.values(N.devs)) { if (d.leases) d.leases = d.leases.filter(l => l.mac !== N.devs[id].mac); if (d.remote === id) d.remote = null; } delete N.devs[id]; delete N.pos[id]; delete outs[id]; gr.delete(id); if (sel === id) sel = null; }
function delLink(i) { const l = N.links[i]; if (!l) return; if (locked(l[0]) && locked(l[2])) return msg('Ce câble appartient au fournisseur d\'accès.', 1); keep(`Câble ${l[0]}–${l[2]} supprimé.`); N.links.splice(i, 1); change(); }

/* ---------- Câblage ---------- */
const need = (a, b) => { const A = N.devs[a], B = N.devs[b]; if ((A.role === 'voip') !== (B.role === 'voip') && A.kind === 'pc' && B.kind === 'pc') return 'droit'; return (A.kind === 'switch') !== (B.kind === 'switch') ? 'droit' : 'croise'; };
const used = (id, f) => !!S.linkPeer(N, id, f, true);
function ports(id) { const d = N.devs[id], k = kd(d); if (d.kind === 'pc') return tool === 'serie' || k === 'tel' ? [] : k === 'voip' ? ['nic', 'pc'] : ['nic']; return Object.keys(d.ifs).filter(n => !/^Vlan|^Loop|\./.test(n) && (n.startsWith('Serial') === (tool === 'serie')) && !(locked(id) && d.ifs[n].ip == null)); }
/* Port choisi tout seul : postes sur les ports Fa, liaisons entre équipements sur les ports Gi, zones du pare-feu selon ce qu'on y branche */
function autoPort(id, autre) {
  const d = N.devs[id], k = kd(d), o = kd(N.devs[autre]), L = (d.kind === 'pc' ? (k === 'tel' ? [] : k === 'voip' ? (INFRA.includes(o) ? ['nic', 'pc'] : ['pc', 'nic']) : ['nic']) : Object.keys(d.ifs).filter(n => !/^Vlan|^Loop|^Serial|\./.test(n) && !(locked(id) && d.ifs[n].ip == null))).filter(f => !used(id, f));
  if (d.kind === 'switch') { const g = L.filter(f => /^Gig/.test(f)), a = L.filter(f => !/^Gig/.test(f)); return (INFRA.includes(o) && o !== 'ap' ? [...g, ...a.reverse()] : [...a, ...g])[0]; }
  if (d.fw && o !== 'net' && o !== 'router') return L.filter(f => S.ZONE[f] !== 'WAN')[0]; return L[0];
}
function relie(a, b) {
  from = null; if (a === b) { draw(); return msg('Choisis deux appareils différents.'); } const fa = autoPort(a, b), fb = autoPort(b, a), ko = !fa ? a : !fb ? b : null;
  if (ko) { draw(); return msg(kd(N.devs[ko]) === 'tel' ? `${ko} n'a pas de prise réseau : il se connecte en Wi-Fi.` : `${ko} n'a plus de port libre.`, 1); }
  N.links.push([a, fa, b, fb]); change(); const l = N.links[N.links.length - 1], ok = endUp(l, 0) && endUp(l, 1), nm = (i, f) => i + (f === 'nic' ? '' : ' (' + sh(f) + ')');
  msg(`Câble ${CAB[need(a, b)]} branché : ${nm(a, fa)} ↔ ${nm(b, fb)}. ` + (ok ? 'Les voyants sont verts.' : ROUGE(l) || 'Voyant rouge : une interface est encore éteinte (no shutdown).'));
}
function cable(id) {
  if (from && from.id === id) { from = null; draw(); return msg('Choisis deux appareils différents. ' + HELP[tool]); }
  if (tool === 'auto') { if (from) return relie(from.id, id); if (!ports(id).some(f => !used(id, f))) return msg(kd(N.devs[id]) === 'tel' ? `${id} n'a pas de prise réseau : il se connecte en Wi-Fi.` : `${id} n'a plus de port libre.`, 1); from = { id }; draw(); return msg(`${id} : clique maintenant sur le deuxième appareil.`); }
  if (from && tool !== 'serie' && need(from.id, id) !== tool) { const a = KIND[kd(N.devs[from.id])], b = KIND[kd(N.devs[id])], w = CAB[need(from.id, id)]; from = null; draw(); return msg(`Entre ${a} et ${b}, il faut un câble ${w}. Règle : droit entre un switch et un autre type d'appareil, croisé dans les autres cas. (Les appareils récents s'adaptent souvent tout seuls, c'est l'auto-MDIX.)`, 1); }
  const P = ports(id), free = P.filter(f => !used(id, f));
  if (!P.length) return msg(kd(N.devs[id]) === 'tel' ? `${id} n'a pas de prise réseau : il se connecte en Wi-Fi.` : tool === 'serie' ? `${id} n'a pas de port série : ce câble relie deux routeurs.` : `${id} n'a pas de port pour ce câble.`, 1);
  if (!free.length) return msg(`${id} n'a plus de port libre.`, 1);
  if (P.length === 1) return plug(id, P[0]);
  pop(id, `<b>Port de ${esc(id)}</b><div class="pp">${P.map(f => `<button class="btn" data-f="${f}"${used(id, f) ? ' disabled title="Déjà utilisé"' : ''}>${esc(sh(f))}</button>`).join('')}</div>`);
  qa('#nlPop [data-f]').forEach(b => b.onclick = () => plug(id, b.dataset.f)); const b = q('#nlPop [data-f]:not([disabled])'); if (b) b.focus({ preventScroll: true });
}
function plug(id, f) { pop(); if (!from) { from = { id, f }; draw(); return msg(`${id}${f === 'nic' ? '' : ' (' + sh(f) + ')'} : clique maintenant sur le deuxième appareil.`); } const a = from; from = null; N.links.push([a.id, a.f, id, f]); change(); const l = N.links[N.links.length - 1], ok = endUp(l, 0) && endUp(l, 1); msg(`Câble branché : ${a.id} ↔ ${id}. ` + (ok ? 'Les voyants sont verts.' : ROUGE(l) ? ROUGE(l) : tool === 'serie' ? 'Pour allumer la liaison : no shutdown des deux côtés, et clock rate 64000 côté DCE (' + a.id + ').' : 'Voyant rouge : une interface de routeur est encore éteinte (no shutdown).')); }
function popXY(x, y, html) { const p = q('#nlPop'), r = q('#nlCv').getBoundingClientRect(); p.innerHTML = html; p.hidden = false; const mx = Math.max(r.width, q('#nlCv').scrollWidth); p.style.left = Math.max(4, Math.min(mx - p.offsetWidth - 4, x)) + 'px'; p.style.top = Math.max(4, Math.min(r.height - p.offsetHeight - 4, y)) + 'px'; }
function pop(id, html) { const p = q('#nlPop'); if (!id) { p.hidden = true; p.classList.remove('menu'); return; } p.classList.remove('menu'); const s = q('#nlSvg'), m = s.getScreenCTM(), r = q('#nlCv').getBoundingClientRect(), x = N.pos[id].x * m.a + m.e - r.left + q('#nlCv').scrollLeft, y = N.pos[id].y * m.d + m.f - r.top; popXY(x + (x > r.width / 2 ? -320 : 44), y - 60, html); }
const saisie = (t, v, f) => { const p = q('#nlPop'); p.classList.remove('menu'); p.innerHTML = `<form class="nl-nm"><label>${t}<input type="text" maxlength="24" autocomplete="off" value="${esc(v)}"></label><button class="btn" type="submit">Valider</button></form>`; p.hidden = false; const cv = q('#nlCv'); p.style.top = Math.max(4, Math.min(cv.clientHeight - p.offsetHeight - 6, parseFloat(p.style.top) || 4)) + 'px'; p.style.left = Math.max(4, Math.min(Math.max(cv.clientWidth, cv.scrollWidth) - p.offsetWidth - 6, parseFloat(p.style.left) || 4)) + 'px'; const i = p.querySelector('input'); i.focus({ preventScroll: true }); i.select(); p.querySelector('form').onsubmit = e => { e.preventDefault(); pop(); f(i.value.trim()); }; };
/* Menu d'un appareil, d'un câble ou d'une zone. L : [texte, fonction] */
function menu(ev, t, L) { const r = q('#nlCv').getBoundingClientRect(), p = q('#nlPop'); p.classList.add('menu'); popXY(ev.clientX - r.left + q('#nlCv').scrollLeft + 4, ev.clientY - r.top + 4, `<b>${esc(t)}</b>${L.map((x, i) => `<button class="nl-mi" data-i="${i}">${esc(x[0])}</button>`).join('')}`); qa('#nlPop [data-i]').forEach(b => b.onclick = () => { const g = L[+b.dataset.i]; if (!g[2]) pop(); else p.classList.remove('menu'); g[1](); }); const f = p.querySelector('.nl-mi'); if (f) f.focus({ preventScroll: true }); }
/* Clic droit sur une sélection, puis sur le fond du plan */
function menuGr(ev) { const L = [...gr]; menu(ev, nb(L.length), [['Copier', () => copieG(L)], ['Dupliquer', () => duplique(L)], ['Supprimer', delG], ['Ne plus sélectionner', () => { gr.clear(); draw(); }]]); }
function menuFond(ev) {
  const p = pt(ev), L = ['pc', 'switch', 'router'].map(k => [`Poser un ${KIND[k] === 'PC' ? 'PC' : KIND[k].toLowerCase()} ici`, () => addDev(k, p)]);
  if (clip) L.unshift([`Coller ${nb(clip.ids.length)} ici`, () => colleG(p)]); if (Object.keys(N.devs).length) L.push(['Tout sélectionner', toutSel], ['Voir tout le réseau', () => cadrer(true)]);
  if (passe.length) L.push(['Annuler', annule]); if (futur.length) L.push(['Rétablir', refait]); menu(ev, 'Plan', L);
}
function menuDev(ev, id) {
  if (gr.size > 1 && gr.has(id)) return menuGr(ev);
  const d = N.devs[id], k = kd(d), v = locked(id), L = [['Ouvrir', () => { if (tool !== 'sel') setTool('sel'); act(id); }]];
  if (k !== 'tel') L.push(['Tirer un câble', () => { setTool('auto'); cable(id); }]); if (addrs(id).length && k !== 'net') L.push(['Tester depuis ici', () => { setTool('ping'); pingClick(id); }]);
  L.push(['Donner un nom', () => saisie(`Nom affiché pour ${esc(id)}`, d.nom || '', t => { if (t) d.nom = t; else delete d.nom; change(); }), 1]);
  if (!v) L.push([d.off ? 'Allumer' : 'Éteindre', () => courant(id)], ...(cur.pme ? [] : [['Dupliquer', () => copie(id)], ['Copier', () => copieG([id])], ['Supprimer', () => delDev(id)]])); menu(ev, id + ' · ' + KIND[k], L);
}
function menuLien(ev, i) { const l = N.links[i], nm = k => l[k * 2] + (l[k * 2 + 1] === 'nic' ? '' : ' ' + sh(l[k * 2 + 1])); menu(ev, nm(0) + ' ↔ ' + nm(1), [[cur.pme ? l[4] ? 'Rebrancher le câble' : 'Débrancher le câble' : l[4] ? 'Rétablir le câble' : 'Couper le câble (panne)', () => coupe(i)], ['Supprimer le câble', () => delLink(i)]]); }
function menuZone(ev, i) { const z = N.zones[i]; menu(ev, 'Zone ' + z.t, [['Renommer', () => saisie('Nom de la zone', z.t, t => { z.t = t || 'Zone'; change(); }), 1], ['Supprimer la zone', () => { N.zones.splice(i, 1); change(); keep('Zone supprimée.'); }]]); }

/* ---------- Ping et trajet ---------- */
const addrs = id => { const d = N.devs[id]; return d.kind === 'pc' ? [...(d.ip != null ? [['', d.ip]] : []), ...FenetreVPN.cibles(d)] : kd(d) === 'net' ? [['Site www.exemple.com', S.ip2n('198.51.100.10')], ['DNS public', S.ip2n('8.8.8.8')], ...['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2'].map(f => [sh(f), d.ifs[f].ip])] : Object.entries(d.ifs).filter(([, i]) => i.ip != null).map(([n, i]) => [sh(n), i.ip]); };
const adT = x => typeof x === 'string' ? S.V6.ecris(x) : n2(x);
function pingClick(id) {
  if (!from) { if (kd(N.devs[id]) === 'net') return msg('Lance le test depuis un appareil de ton réseau : Internet ne fait que répondre.', 1); if (!addrs(id).length && !FenetreV6.cibles(N, id).length) return msg(`${id} n'a pas encore d'adresse IP : il ne peut rien envoyer.`, 1); from = { id }; draw(); return msg(`${id} envoie. Clique sur le destinataire.`); }
  if (from.id === id) return msg('Clique sur un autre appareil que l\'expéditeur.', 1);
  const A = [...addrs(id), ...FenetreV6.cibles(N, id)]; if (!A.length) { from = null; draw(); return msg(`${id} n'a pas encore d'adresse IP : on ne peut pas l'atteindre.`, 1); }
  if (A.length === 1) return go(from.id, A[0][1], id);
  const a = from.id; pop(id, `<b>Quelle adresse de ${esc(id)} ?</b>${A.map(([n, x]) => `<button class="btn" data-a="${x}">${esc(n)}${n ? ' · ' : ''}${adT(x)}</button>`).join('')}`); qa('#nlPop [data-a]').forEach(b => b.onclick = () => go(a, b.dataset.a.length === 32 ? b.dataset.a : +b.dataset.a, id));
}
const wifiWhy = InspecteurIOS.wifi;
/* Le trajet du paquet, pas à pas (5c et 5d) */
const INSP = InspecteurUI.monte({ svg: () => q('#nlSvg'), pos: id => N && N.pos[id] }), oublie = () => { trace = null; INSP.ferme(); };
/* En IPv6, le test est joué et expliqué, mais son trajet n'est pas montré pas à pas */
/* Dans l'entreprise simulée : le journal du ticket garde les tests et repère les changements */
const vuPme = (o, c) => { if (cur && cur.pme) cur.pme.fait(o, c); };
function go6(a, dst, bId) {
  pop(); from = null; oublie(); vt = false; const te = TESTS[proto], t = S.V6.ecris(dst);
  if (N.devs[a].kind === 'pc') S.exec(N, a, te[1] ? `tnc ${t} -port ${te[1]}` : 'ping ' + t); const r = S.V6.ping(N, a, dst, te[1] ? { dport: te[1] } : {}); if (N.devs[a].kind !== 'pc') N.devs[a].seen['ping ' + t] = r.ok;
  change(); vuPme(a, 'test vers ' + bId); if (!r.ok) rate(); dit(r.ok, r.ok ? `Réussi : ${a} et ${bId} communiquent en IPv6 (${t}).` : 'Échec : ' + S.V6.pourquoi(N, r, a));
}
/* Pendant un examen, un test dit seulement s'il y a une réponse */
const dit = (ok, x) => msg(!ok && cur.pme && cur.pme.seul ? 'Pas de réponse. Pendant l\'épreuve, l\'appli ne dit pas pourquoi : cherche avec les commandes des machines.' : x, !ok);
function go(a, dst, bId) {
  if (typeof dst === 'string') return go6(a, dst, bId);
  pop(); from = null; const te = TESTS[proto], o = te[1] ? { proto: te[0], dport: te[1] } : {}, avant = InspecteurIOS.arp(N); if (N.devs[a].kind === 'pc') S.exec(N, a, te[1] ? `tnc ${n2(dst)} -port ${te[1]}` : 'ping ' + n2(dst)); const r = S.ping(N, a, dst, Object.assign({ record: true, notes: true }, o));
  const z = r && r.stop, zd = z && z.sec && N.devs[z.at]; if (zd && zd.arp && z.target != null) delete zd.arp[S.n2ip(z.target)];   // question ARP jetée : l'ancienne réponse ne vaut plus
  if (cur.pme && cur.pme.seul) { oublie(); vt = false; draw(); save(); vuPme(a, `test vers ${bId}`); return dit(r.ok, `${bId} répond à ${a}.`); }
  const t = InspecteurIOS.suit(N, a, dst, { ...o, avant, r }); INSP.ferme();
  trace = { a, b: bId, dst, ok: r.ok, t, why: t.pourquoi, nom: te[1] ? 'Test ' + te[2] : '' }; vt = true; COL.ouvre();
  const res = () => { if (trace && trace.t === t) msg(r.ok ? (te[1] ? `Réussi : ${bId} répond à ${a} (${te[2]}).` : `Réussi : ${a} et ${bId} communiquent (${n2(dst)}).`) + (DEF && stat.every(Boolean) ? ' Tous les objectifs sont validés.' : '') : 'Échec : ' + trace.why, !r.ok); };
  journal(); draw(); check(); save(); vuPme(a, `test vers ${bId}${te[1] ? ' (' + te[2] + ')' : ''}`); if (!r.ok) rate(); msg('Le paquet circule…'); INSP.charge(t, { vite: true, fin: res, tete: `<div class="bar"><b>${esc(trace.nom || 'Trajet du ping')} : ${esc(a)} → ${esc(bId)} (${n2(dst)})</b></div>` }); win();
}

/* ---------- Fenêtre de l'appareil ---------- */
const welcome = d => d.kind === 'pc' ? 'Microsoft Windows\n\nTape « help » pour voir les commandes de ce poste.\n\n' : `${d.kind === 'router' ? 'Routeur Cisco 2911' : S.isL3(d) ? 'Switch de couche 3 Cisco 3560' : 'Switch Cisco 2960'}. Tape « enable » pour commencer, « ? » pour l'aide.\n\n`;
function win() {
  const Z = q('#nlWin'); ouverts = ouverts.filter(id => N.devs[id]); if (sel && !N.devs[sel]) sel = null; if (!trace) vt = false;
  if (sel && !ouverts.includes(sel)) ouverts.push(sel); if (!sel && ouverts.length) sel = ouverts[ouverts.length - 1];
  onglets(); if (!COL.ouvert) return;
  if (vt) { INSP.dessine(Z); return INSP.replace(); }
  if (!sel) { Z.innerHTML = '<p class="nl-vide">Clique sur un appareil du schéma pour l\'ouvrir ici.</p>'; return; }
  const d = N.devs[sel], k = kd(d);
  if (k === 'net') { Z.innerHTML = Q_NET(); return tete2(Z); }
  if (d.hote && cur.pme) return cur.pme.machine(Z, d, () => courant(sel));
  if (locked(sel)) { Z.innerHTML = `<b>${typo(esc(sel))}</b><p style="margin:0">Cet appareil est sur Internet, géré par le fournisseur d'accès. Il est déjà réglé : ${addrs(sel).map(([n, x]) => (n ? esc(n) + ' ' : '') + n2(x)).join(', ')}.</p>`; return; }
  const T = { pc: [['ip', 'Configuration IP'], ...FenetreVPN.onglet(N, d), ...(cur.pme ? [['web', 'Navigateur']] : []), ['cli', 'Invite de commandes']], srv: [['ip', 'Configuration IP'], ['srv', 'Services'], ...ServeurAdmin.onglets(d), ...FenetreVPN.onglet(N, d), ...(cur.pme ? [['web', 'Navigateur']] : []), ['cli', 'Invite de commandes']], lap: [['wifi', 'Wi-Fi'], ['ip', 'Configuration IP'], ...FenetreVPN.onglet(N, d), ...(cur.pme ? [['web', 'Navigateur']] : []), ['cli', 'Invite de commandes']], tel: [['wifi', 'Wi-Fi'], ['ip', 'Configuration IP']], imp: [['ip', 'Configuration IP']], voip: [['ip', 'Configuration IP']], ap: [['ap', 'Réseaux Wi-Fi'], ['if', 'Interfaces']], fw: [['fwi', 'Interfaces et NAT'], ['fwr', 'Règles'], ['fwn', 'Redirections']] }[k] || [['cli', 'Terminal'], ['if', 'Interfaces']], t = T.some(x => x[0] === tabOf[sel]) ? tabOf[sel] : T[0][0];
  Z.innerHTML = `<div class="bar"><span class="nl-grp">${T.length > 1 ? T.map(([a, b]) => `<button class="chip" data-tb="${a}" aria-pressed="${a === t}">${b}</button>`).join('') : ''}</span></div>${d.off ? '<div class="nl-tip">Cet appareil est éteint. <button class="link" id="nlOn">Allumer</button></div>' : ''}<div id="nlBody"></div>`;
  if (d.off) q('#nlOn').onclick = () => courant(sel);
  qa('#nlWin [data-tb]').forEach(b => b.onclick = () => { tabOf[sel] = b.dataset.tb; win(); q('#nlWin').scrollTop = 0; }); ({ ip: wIp, web: (B, d) => cur.pme.navigateur(B, d.id), cli: wCli, srv: wSrv, jour: (B, d) => ServeurAdmin.jour(SA, B, d), sup: (B, d) => ServeurAdmin.sup(SA, B, d, N), fich: (B, d) => ServeurAdmin.fich(SA, B, d), vpn: (B, d) => FenetreVPN.vue(SA, B, d, N), if: wIf, wifi: wWifi, ap: wAp, fwi: wFwi, fwr: wFwr, fwn: wFwn })[t](q('#nlBody'), d); tete2(Z);
}
/* Un onglet par appareil ouvert, plus celui du dernier trajet de paquet */
let ongH = '';
function onglets() {
  const T = q('#nlTabs'), un = (k, t, titre) => { const on = vt ? k === '*' : k === sel; return `<span class="ong${on ? ' on' : ''}" role="presentation"><button role="tab" data-o="${esc(k)}" aria-selected="${on}" aria-controls="nlWin" tabindex="${on ? 0 : -1}" title="${esc(titre)}">${esc(t)}</button><button class="ox" data-x="${esc(k)}" tabindex="-1" aria-label="Fermer ${esc(t)}" title="Fermer ${esc(t)}">${svgI('x')}</button></span>`; };
  const h = ouverts.map(id => un(id, id, KIND[kd(N.devs[id])] + (N.devs[id].nom ? ' · ' + N.devs[id].nom : ''))).join('') + (trace ? un('*', 'Trajet', 'Le dernier paquet envoyé, pas à pas') : ''); if (h === ongH && T.firstChild) return; ongH = h; T.innerHTML = h;
  const a = T.querySelector('.on'); if (a && T.scrollWidth > T.clientWidth) T.scrollLeft = a.offsetLeft - T.offsetLeft - 20;
}
function fermeOnglet(k) {
  if (k === '*') { oublie(); vt = false; } else { const i = ouverts.indexOf(k); ouverts.splice(i, 1); if (sel === k) { sel = ouverts[i] || ouverts[i - 1] || null; tip = ''; if (!sel && trace) vt = true; } }
  if (!ouverts.length && !trace) COL.ferme(); draw(); win();
}
{ const T = q('#nlTabs');
  T.addEventListener('click', e => { const x = e.target.closest('[data-x]'), o = e.target.closest('[data-o]'); if (x) fermeOnglet(x.dataset.x); else if (o) { if (o.dataset.o === '*') { vt = true; draw(); win(); } else montre(o.dataset.o); } });
  T.addEventListener('auxclick', e => { const o = e.button === 1 && e.target.closest('.ong'); if (o) { e.preventDefault(); fermeOnglet(o.querySelector('[data-x]').dataset.x); } });
  T.addEventListener('keydown', e => { const L = [...T.querySelectorAll('[role=tab]')], i = L.indexOf(e.target); if (i < 0) return; const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: L.length - 1 }[e.key];
    if (j != null) { e.preventDefault(); L[(j + L.length) % L.length].focus(); } else if (e.key === 'Delete') { e.preventDefault(); fermeOnglet(e.target.dataset.o); const n = T.querySelector('.on [role=tab]'); if (n) n.focus(); } }); }
/* Bouton à droite : les actions de l'appareil (nom, éteindre, dupliquer…) */
function tete2(Z) { const b = Z.querySelector('.bar'); if (!b) return; const s = document.createElement('span'); s.className = 'nl-act'; s.innerHTML = '<button class="btn mini" id="nlMore">Actions</button>'; b.appendChild(s); q('#nlMore').onclick = e => { e.stopPropagation(); if (COL.ext.cli) window.focus(); const p = N.pos[sel], m = q('#nlSvg').getScreenCTM(); menuDev({ clientX: p.x * m.a + m.e + 46, clientY: p.y * m.d + m.f - 40 }, sel); }; }
const Q_NET = () => `<div class="bar"><b>${esc(sel)} · Internet simulé</b></div><p style="margin:0">Trois accès, un par client du fournisseur. Donne à ton routeur ou ton pare-feu l'adresse indiquée, et la passerelle en route par défaut.</p><div class="nl-tw"><table class="nl-tb"><tr><th>Port</th><th>Ton adresse publique</th><th>Passerelle</th><th>Branché à</th></tr>${[['0/0', 1], ['0/1', 5], ['0/2', 9]].map(([f, x]) => { const p = S.linkPeer(N, sel, 'GigabitEthernet' + f, true); return `<tr><td>Gi${f}</td><td>203.0.113.${x + 1}/30</td><td>203.0.113.${x}</td><td>${p ? esc(p[0]) : '—'}</td></tr>`; }).join('')}</table></div><p style="margin:0">Pour tester : le site www.exemple.com (198.51.100.10) et le DNS public 8.8.8.8. Internet ne connaît pas les adresses privées : sans NAT, aucune réponse ne revient.</p>`;
const fld = (id, l, v, ph) => `<label>${l}<input type="text" id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="decimal" value="${esc(v)}" placeholder="${ph || ''}"></label>`;
const s2 = x => x == null ? '' : n2(x);
function wIp(B, d) {
  const srv = d.role === 'srv', dh = !srv && d.dhcp;
  B.innerHTML = `<form class="nl-frm">${srv ? '' : `<div class="nl-rad"><label><input type="radio" name="nlDh" value="1"${dh ? ' checked' : ''}> Automatique (DHCP)</label><label><input type="radio" name="nlDh" value="0"${dh ? '' : ' checked'}> Adresse fixe</label></div>`}<div class="nl-form">${fld('nlIp', 'Adresse IP', s2(d.ip))}${fld('nlMk', 'Masque de sous-réseau', s2(d.mask))}${fld('nlGw', 'Passerelle par défaut', s2(d.gw))}${fld('nlDns', 'Serveur DNS', s2(d.dns))}</div><div class="actions"><button class="btn" type="submit" id="nlOk"></button></div><div class="nl-msg" id="nlErr" role="alert"></div></form>`;
  FenetreV6.poste(SA, B, d, N);
  const F = ['#nlIp', '#nlMk', '#nlGw', '#nlDns'].map(q), auto = () => { const r = q('input[name=nlDh]:checked'); return !!r && r.value === '1'; };
  const upd = () => { F.forEach(i => i.disabled = auto()); q('#nlOk').textContent = auto() ? 'Demander une adresse' : 'Appliquer'; }; upd(); qa('input[name=nlDh]').forEach(r => r.onchange = upd);
  if (q('#nlClr2')) q('#nlClr2').onclick = () => { d.ip = d.mask = d.gw = d.dns = null; change(); };
  F[0].onblur = () => { const a = i2(F[0].value); if (a != null && !F[1].value.trim() && !auto()) F[1].value = a >>> 24 < 128 ? '255.0.0.0' : a >>> 24 < 192 ? '255.255.0.0' : '255.255.255.0'; };
  B.querySelector('form').onsubmit = ev => {
    ev.preventDefault(); const er = t => { q('#nlErr').textContent = t; q('#nlErr').className = 'nl-msg ko'; };
    if (auto()) { d.dhcp = true; S.exec(N, d.id, 'ipconfig /renew'); const ok = !!d.dhcpSrv; change(); return msg(ok ? `${d.id} a reçu ${n2(d.ip)} du serveur DHCP ${d.dhcpSrv}.` : `Aucun serveur DHCP n'a répondu : ${d.id} s'est donné une adresse ${n2(d.ip)} (APIPA), inutilisable sur le réseau.`, !ok); }
    const [a, m, g, n] = F.map(i => i.value.trim() ? i2(i.value) : null), bad = F.findIndex((i, k) => i.value.trim() && [a, m, g, n][k] == null);
    if (bad >= 0) { F[bad].focus(); return er('Cette adresse n\'est pas valide : il faut quatre nombres de 0 à 255, séparés par des points.'); }
    if (a == null || m == null) return er('Il faut au moins une adresse IP et un masque.');
    const pl = S.plen(m); if (pl < 1) return er('Ce masque n\'est pas valide : en binaire, tous les 1 doivent être à gauche.');
    if (pl < 31 && a === S.netOf(a, m)) return er('C\'est l\'adresse du réseau : elle ne se donne pas à un poste.'); if (pl < 31 && a === (S.netOf(a, m) | ~m) >>> 0) return er('C\'est l\'adresse de broadcast : elle ne se donne pas à un poste.');
    if (d.dhcpSrv) S.exec(N, d.id, 'ipconfig /release');
    if (!srv) d.dhcp = false; d.dhcpSrv = null; d.ip = a; d.mask = m; d.gw = g; d.dns = n; d.arp = {}; change();
    const dup = Object.values(N.devs).find(x => x.id !== d.id && (x.kind === 'pc' ? x.ip === a : Object.values(x.ifs).some(i => i.ip === a)));
    dup ? msg(`Attention : ${dup.id} a déjà l'adresse ${n2(a)}.`, 1) : g != null && S.netOf(g, m) !== S.netOf(a, m) ? msg(`Attention : la passerelle ${n2(g)} n'est pas dans le réseau de ${d.id}. Il ne pourra pas la joindre.`, 1) : msg(`${d.id} est réglé sur ${n2(a)}/${pl}.`);
  };
}
const SA = { S, esc, change, msg: (t, ko, un) => msg(t, ko, un), q, qa };
/* Les adresses données par le DHCP d'un serveur : combien il en reste, et à qui elles sont */
function baux(d) {
  const p = d.dhcpOn && S.plageDhcp(N, d); if (!p) return ''; const jours = t => { const j = Math.floor((Date.now() - t) / 864e5); return j < 1 ? 'aujourd\'hui' : j < 2 ? 'hier' : `il y a ${j} jours`; };
  return `<div><h4>Adresses données</h4><p class="in-n">Plage de ${p.total} adresse${p.total > 1 ? 's' : ''}, de ${n2(p.de)} à ${n2(p.a)}. ${p.libres > 0 ? `Encore ${p.libres} libre${p.libres > 1 ? 's' : ''}.` : '<b>Aucune adresse libre.</b>'}</p>${p.baux.length ? `<div class="nl-tw"><table class="nl-tb"><tr><th>Adresse</th><th>Appareil</th><th>Donnée</th><th></th></tr>${p.baux.map(l => `<tr><td>${n2(l.ip)}</td><td>${esc(l.pc)}</td><td>${jours(l.t)}</td><td><button class="link" data-bail="${+l.ip}">Libérer</button></td></tr>`).join('')}</table></div>` : ''}</div>`;
}
function wSrv(B, d) {
  const c = d.dhcpC || {}, recs = d.recs || (d.recs = []);
  B.innerHTML = `<div class="nl-srv"><label class="nl-ck"><input type="checkbox" id="nlWeb"${d.web ? ' checked' : ''}> <b>Web</b> (HTTP 80 et HTTPS 443)</label><label class="nl-ck"><input type="checkbox" id="nlSmb"${d.smb ? ' checked' : ''}> <b>Partage de fichiers</b> (SMB, port 445)</label>${ServeurAdmin.cases(d)}${FenetreVPN.service(d)}
<div><label class="nl-ck"><input type="checkbox" id="nlDnsOn"${d.dnsOn ? ' checked' : ''}> <b>DNS</b> (port 53)</label>${recs.length ? `<ul class="nl-recs">${recs.map((r, i) => `<li><code>${esc(r[0])} → ${esc(r[1])}</code> <button class="link" data-rm="${i}">Retirer</button></li>`).join('')}</ul>` : ''}
<form id="nlRec" class="nl-form"><label>Nom (enregistrement A)<input type="text" id="nlRn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="intranet.exemple.local"></label>${fld('nlRa', 'Adresse IPv4', '')}<div class="actions"><button class="btn" type="submit">Ajouter</button></div></form></div>
<form id="nlDhF"><label class="nl-ck"><input type="checkbox" id="nlDhOn"${d.dhcpOn ? ' checked' : ''}> <b>DHCP</b> (ports 67 et 68)</label><div class="nl-form">${fld('nlDn', 'Réseau distribué', c.net || '')}${fld('nlDm', 'Masque', c.mask || '')}${fld('nlDg', 'Passerelle donnée', c.gw || '')}${fld('nlDd', 'DNS donné', c.dns || '')}${fld('nlDf', 'Première adresse', c.first || '')}${fld('nlDl', 'Dernière adresse (facultatif)', c.last || '')}</div><div class="actions"><button class="btn" type="submit">Enregistrer le DHCP</button></div></form>${baux(d)}${FenetreV6.service(SA, d)}</div>`;
  FenetreV6.brancheService(SA, d); FenetreVPN.brancheService(SA, d, () => { tabOf[d.id] = 'vpn'; win(); });
  ServeurAdmin.brancheCases(SA, d); q('#nlWeb').onchange = e => { d.web = e.target.checked; change(); msg(`Service web ${d.web ? 'activé' : 'arrêté'} sur ${d.id}.`); };
  q('#nlSmb').onchange = e => { d.smb = e.target.checked; change(); msg(`Partage de fichiers ${d.smb ? 'activé' : 'arrêté'} sur ${d.id}.`); };
  q('#nlDnsOn').onchange = e => { d.dnsOn = e.target.checked; change(); msg(`Service DNS ${d.dnsOn ? 'activé' : 'arrêté'} sur ${d.id}.`); };
  q('#nlDhOn').onchange = e => { if (!e.target.checked) { d.dhcpOn = false; change(); msg(`Service DHCP arrêté sur ${d.id}.`); } else if (d.dhcpC) { d.dhcpOn = true; change(); msg(`Service DHCP activé sur ${d.id}.`); } else msg('Remplis la plage à distribuer, puis « Enregistrer le DHCP ».'); };
  qa('[data-rm]').forEach(b => b.onclick = () => { recs.splice(+b.dataset.rm, 1); change(); });
  q('#nlRec').onsubmit = e => { e.preventDefault(); const n = q('#nlRn').value.trim().toLowerCase(), a = i2(q('#nlRa').value); if (!/^(?=.*[a-z])[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(n)) return msg('Ce nom n\'est pas valide : lettres, chiffres, points et tirets.', 1); if (a == null) return msg('L\'adresse IPv4 n\'est pas valide.', 1); d.recs = recs.filter(r => r[0] !== n).concat([[n, n2(a)]]); change(); msg(`Enregistrement ajouté : ${n} → ${n2(a)}.` + (d.dnsOn ? '' : ' Pense à activer le service DNS.')); };
  q('#nlDhF').onsubmit = e => { e.preventDefault(); const v = { net: '#nlDn', mask: '#nlDm', gw: '#nlDg', dns: '#nlDd', first: '#nlDf', last: '#nlDl' }, o = {}; for (const k in v) { const s = q(v[k]).value.trim(), x = i2(s); if (s ? x == null : k !== 'dns' && k !== 'gw' && k !== 'last') return msg('DHCP : vérifie le réseau, le masque et la première adresse.', 1); o[k] = s ? n2(x) : ''; }
    const m = i2(o.mask); if (S.plen(m) < 1 || i2(o.net) !== S.netOf(i2(o.net), m)) return msg('DHCP : l\'adresse du réseau ne correspond pas au masque.', 1); if (S.netOf(i2(o.first), m) !== i2(o.net)) return msg('DHCP : la première adresse n\'est pas dans ce réseau.', 1);
    if (!o.last) delete o.last; else if (S.netOf(i2(o.last), m) !== i2(o.net) || i2(o.last) < i2(o.first)) return msg('DHCP : la dernière adresse doit être dans ce réseau, après la première.', 1);
    X.setSrv(d, { dhcp: o }); change(); msg(`${d.id} distribue des adresses à partir de ${o.first}${o.last ? ', jusqu\'à ' + o.last : ''}.`); };
  qa('[data-bail]').forEach(b => b.onclick = () => { const l = d.leases.find(x => x.ip === +b.dataset.bail), p = l && N.devs[l.pc], sert = !!p && p.ip === l.ip; if (!l) return; d.leases = d.leases.filter(x => x !== l); change(); msg(`${n2(l.ip)} est de nouveau libre. ` + (sert ? `Attention : ${l.pc} s'en sert encore.` : `${l.pc} devra redemander une adresse s'il revient.`), sert); });
}
function wIf(B, d) {
  const R = Object.keys(d.ifs).filter(n => used(d.id, n) || d.ifs[n].ip != null || d.ifs[n].encap != null || (d.kind === 'router' && !n.includes('.'))).map(n => { const i = d.ifs[n], p = S.linkPeer(N, d.id, n), s = S.ifStatus(N, d.id, n), sw = d.kind === 'switch' && !/^Vlan|^Loop/.test(n) && !i.routed; return `<tr><td>${typo(esc(sh(n)))}</td><td>${s[1] === 'up' ? 'active' : i.shut ? 'éteinte (shutdown)' : S._.SEC.err(d, n) ? 'coupée par le switch (' + S._.SEC.err(d, n) + ')' : 'sans liaison'}</td><td>${sw ? (i.mode === 'trunk' ? 'trunk' : 'access, VLAN ' + i.vlan) : i.ip != null ? n2(i.ip) + '/' + S.plen(i.mask) + (i.encap != null ? ', VLAN ' + i.encap : '') + (S.ZONE[n] && d.fw ? ' · ' + S.ZONE[n] : '') + (FenetreV6.interface_(d, n) ? '<br>' : '') : FenetreV6.interface_(d, n) ? '' : '—'}${d.kind === 'router' ? FenetreV6.interface_(d, n) : ''}</td><td>${p ? esc(p[0] + (p[1] === 'nic' ? '' : ' ' + sh(p[1]))) : '—'}</td></tr>`; });
  B.innerHTML = R.length ? `<div class="nl-tw"><table class="nl-tb"><tr><th>Interface</th><th>État</th><th>${d.kind === 'switch' ? 'Mode' : 'Adresse'}</th><th>Branchée à</th></tr>${R.join('')}</table></div>` : '<p class="empty">Aucun câble branché sur ce switch.</p>';
}
/* ---------- Wi-Fi ---------- */
function wWifi(B, d) {
  const w = S.assoc(N, d), p = N.pos[d.id], V = []; for (const a of Object.values(N.devs)) if (a.kind === 'ap' && !a.off && Math.hypot(p.x - N.pos[a.id].x, p.y - N.pos[a.id].y) <= S.RAYON) for (const s of a.ssids) if (!V.some(v => v.nom === s.nom)) V.push({ nom: s.nom, cle: !!s.cle, ap: a.id });
  B.innerHTML = `<p style="margin:0">${w == null ? (d.off ? 'Le poste est éteint.' : 'Le câble est branché : il passe avant le Wi-Fi.') : w.ap ? `Connecté à <b>${esc(d.wifi.ssid)}</b> par la borne ${esc(w.ap)}${d.ip != null ? ', adresse ' + n2(d.ip) : ''}.` : esc(wifiWhy(d, w))}</p>${V.length ? `<ul class="nl-wf">${V.map((v, i) => `<li><span>${esc(v.nom)}<small>${v.cle ? 'Protégé (WPA2)' : 'Ouvert'}</small></span><button class="btn" data-w="${i}">${w && w.ap && d.wifi.ssid === v.nom ? 'Reconnecter' : 'Se connecter'}</button></li>`).join('')}</ul>` : '<p class="empty" style="margin:0">Aucun réseau à portée. Il faut une borne allumée, avec un réseau Wi-Fi créé, et le poste dans sa portée : clique sur la borne pour voir le cercle, puis rapproche le poste.</p>'}<form id="nlWk" class="nl-form" hidden><label><span></span><input type="text" id="nlWc" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="actions"><button class="btn" type="submit">Connexion</button></div></form>`;
  const lie = (v, c) => { if (d.ip != null && d.dhcp) S.execRaw(N, d.id, 'ipconfig /release'); d.wifi = { ssid: v.nom, cle: c }; const x = S.assoc(N, d); if (x && x.ap && d.dhcp) S.execRaw(N, d.id, 'ipconfig /renew'); change(); if (x && x.why) return msg(wifiWhy(d, x), 1); msg(`${d.id} est connecté à « ${v.nom} ».` + (d.dhcp ? (d.dhcpSrv ? ` Il a reçu ${n2(d.ip)} de ${d.dhcpSrv}.` : ' Mais aucun serveur DHCP n\'a répondu.') : ''), d.dhcp && !d.dhcpSrv); };
  qa('#nlBody [data-w]').forEach(b => b.onclick = () => { const v = V[+b.dataset.w]; if (!v.cle) return lie(v, ''); const f = q('#nlWk'); f.hidden = false; f.querySelector('span').textContent = `Clé de « ${v.nom} »`; q('#nlWc').value = d.wifi && d.wifi.ssid === v.nom ? d.wifi.cle : ''; q('#nlWc').focus({ preventScroll: true }); f.onsubmit = e => { e.preventDefault(); lie(v, q('#nlWc').value); }; });
}
function wAp(B, d) {
  const cl = Object.values(N.devs).filter(x => { const a = S.assoc(N, x); return a && a.ap === d.id; });
  B.innerHTML = `${d.ssids.length ? `<div class="nl-tw"><table class="nl-tb"><tr><th>Réseau (SSID)</th><th>Sécurité</th><th>VLAN</th><th>Connectés</th><th></th></tr>${d.ssids.map((s, i) => `<tr><td>${esc(s.nom)}</td><td>${s.cle ? 'WPA2, clé ' + esc(s.cle) : 'Ouvert'}</td><td>${s.vlan || 'aucun'}</td><td>${cl.filter(x => S.assoc(N, x).i === i).map(x => esc(x.id)).join(', ') || '—'}</td><td><button class="link" data-mo="${i}">Modifier</button> <button class="link" data-rm="${i}">Retirer</button></td></tr>`).join('')}</table></div>` : '<p style="margin:0">Cette borne ne diffuse encore aucun réseau.</p>'}
<form id="nlSs" class="nl-form"><label>Nom du réseau (SSID)<input type="text" id="nlSn" maxlength="32" autocomplete="off" spellcheck="false"></label><label>Clé WPA2 (vide : réseau ouvert)<input type="text" id="nlSk" maxlength="63" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label>VLAN (vide : sans étiquette)<input type="text" id="nlSv" inputmode="numeric" maxlength="4" autocomplete="off"></label><div class="actions"><button class="btn" type="submit">Enregistrer le réseau</button></div></form><p class="empty" style="margin:0">Avec un VLAN, le port du switch vers la borne doit être un trunk.</p>`;
  let ed = -1; qa('#nlBody [data-rm]').forEach(b => b.onclick = () => { d.ssids.splice(+b.dataset.rm, 1); change(); }); qa('#nlBody [data-mo]').forEach(b => b.onclick = () => { ed = +b.dataset.mo; const s = d.ssids[ed]; q('#nlSn').value = s.nom; q('#nlSk').value = s.cle; q('#nlSv').value = s.vlan || ''; q('#nlSn').focus({ preventScroll: true }); });
  q('#nlSs').onsubmit = e => { e.preventDefault(); const nom = q('#nlSn').value.trim(), cle = q('#nlSk').value, v = q('#nlSv').value.trim(); if (!nom) return msg('Donne un nom au réseau Wi-Fi.', 1); if (cle && cle.length < 8) return msg('Une clé WPA2 a au moins 8 caractères.', 1); if (v && !(/^\d+$/.test(v) && +v >= 1 && +v <= 4094)) return msg('Le VLAN va de 1 à 4094.', 1); const o = { nom, cle, vlan: v ? +v : null }, j = ed >= 0 ? ed : d.ssids.findIndex(s => s.nom === nom); if (j < 0 && d.ssids.length >= 4) return msg('Quatre réseaux au maximum par borne.', 1); if (j >= 0) d.ssids[j] = o; else d.ssids.push(o); change(); msg(`La borne ${d.id} diffuse « ${nom} »${v ? ' dans le VLAN ' + v : ''}.`); };
}
/* ---------- Pare-feu ---------- */
function wFwi(B, d) {
  const I = z => d.ifs[S.ZIF[z]], g = (d.routes[0] || {}).nh, L = d.dhcp.pools.LAN || {}, ch = (id, l, v) => fld(id, l, v || '');
  B.innerHTML = `<form class="nl-fw"><div class="nl-tw"><table class="nl-tb"><tr><th>Zone</th><th>Port</th><th>Adresse IP</th><th>Masque</th></tr>${['WAN', 'LAN', 'DMZ'].map(z => `<tr><td><b>${z}</b></td><td>${sh(S.ZIF[z])}</td><td><input type="text" aria-label="Adresse IP ${z}" id="fa${z}" inputmode="decimal" autocomplete="off" value="${s2(I(z).ip)}"></td><td><input type="text" aria-label="Masque ${z}" id="fm${z}" inputmode="decimal" autocomplete="off" value="${s2(I(z).mask)}"></td></tr>`).join('')}</table></div>
<div class="nl-form">${ch('faG', 'Passerelle Internet (WAN)', s2(g))}${ch('fd1', 'DHCP du LAN : première adresse', L.first)}${ch('fd2', 'DHCP du LAN : dernière adresse', L.last)}${ch('fd3', 'DHCP du LAN : serveur DNS', s2(L.dns))}</div><label class="nl-ck"><input type="checkbox" id="faN"${d.fw.nat ? ' checked' : ''}> NAT sortant : le LAN et la DMZ sortent avec l'adresse WAN</label><div class="actions"><button class="btn" type="submit">Appliquer</button></div></form>`;
  B.querySelector('form').onsubmit = e => {
    e.preventDefault(); const o = {}, val = id => q('#' + id).value.trim(); for (const z of ['WAN', 'LAN', 'DMZ']) { const a = val('fa' + z), m = val('fm' + z); if (!a) { I(z).ip = I(z).mask = null; continue; } const x = i2(a), k = m ? i2(m) : i2('255.255.255.0'), p = k == null ? -1 : S.plen(k); if (x == null || p < 1) return msg(`Zone ${z} : l'adresse ou le masque n'est pas valide.`, 1); if (p < 31 && (x === S.netOf(x, k) || x === (S.netOf(x, k) | ~k) >>> 0)) return msg(`Zone ${z} : c'est l'adresse du réseau ou de broadcast.`, 1); o[z.toLowerCase()] = [n2(x), p]; }
    const gw = val('faG'); if (gw && i2(gw) == null) return msg('La passerelle Internet n\'est pas valide.', 1); if (o.wan) o.wan[2] = gw ? n2(i2(gw)) : null; o.nat = q('#faN').checked; const [a, b, c] = ['fd1', 'fd2', 'fd3'].map(val);
    if (a || b) { if (i2(a) == null || i2(b) == null || (c && i2(c) == null) || i2(b) < i2(a)) return msg('DHCP : donne une première et une dernière adresse valides.', 1); if (!o.lan) return msg('DHCP : règle d\'abord l\'adresse du LAN.', 1); const k = S.pmask(o.lan[1]), nt = S.netOf(i2(o.lan[0]), k); if (S.netOf(i2(a), k) !== nt || S.netOf(i2(b), k) !== nt) return msg('DHCP : ces adresses ne sont pas dans le réseau du LAN.', 1); o.dhcp = { LAN: [n2(i2(a)), n2(i2(b)), c ? n2(i2(c)) : ''] }; } else o.dhcp = { LAN: null };
    X.setFw(d, o); change(); msg(`Les interfaces de ${d.id} sont réglées.`);
  };
}
const adrT = s => s === 'any' ? 'tout' : ZN[s] || s, ZN = { WAN: 'réseau WAN', LAN: 'réseau LAN', DMZ: 'réseau DMZ' }, lisA = t => { t = t.trim(); if (!t || /^(any|tout|\*)$/i.test(t)) return 'any'; const z = /^(?:r[ée]seau\s+)?(wan|lan|dmz)$/i.exec(t); if (z) return z[1].toUpperCase(); const m = /^([\d.]+)(?:\/(\d+))?$/.exec(t); if (!m || i2(m[1]) == null || (m[2] && +m[2] > 32)) return null; return m[1] + (m[2] ? '/' + m[2] : ''); };
let zoneF = 'LAN';
function wFwr(B, d) {
  const R = d.fw.rules, L = R.map((r, i) => [r, i]).filter(x => x[0].on === zoneF);
  B.innerHTML = `<div class="bar"><span class="nl-grp" role="group" aria-label="Zone d'entrée">${['LAN', 'DMZ', 'WAN'].map(z => `<button class="chip" data-zf="${z}" aria-pressed="${z === zoneF}">Entrée ${z}</button>`).join('')}</span></div>
<div class="nl-tw"><table class="nl-tb nl-rg"><tr><th>Ordre</th><th>Action</th><th>Protocole</th><th>Source</th><th>Destination</th><th>Port</th><th></th></tr>${L.map(([r, i], k) => `<tr><td>${k + 1}</td><td><b class="${r.act === 'pass' ? 'ok' : 'ko'}">${r.act === 'pass' ? 'Autoriser' : 'Bloquer'}</b></td><td>${r.proto === 'any' ? 'tous' : r.proto.toUpperCase()}</td><td>${esc(adrT(r.src))}</td><td>${esc(adrT(r.dst))}</td><td>${r.port || 'tous'}</td><td><button class="link" data-up="${k}"${k ? '' : ' disabled'}>Monter</button> <button class="link" data-rr="${i}">Retirer</button></td></tr>`).join('')}<tr class="dern"><td>—</td><td><b class="ko">Bloquer</b></td><td colspan="4">tout le reste</td><td></td></tr></table></div>
<form class="nl-form" id="nlRf"><label>Action<select id="rA"><option value="pass">Autoriser</option><option value="block">Bloquer</option></select></label><label>Protocole<select id="rP"><option value="tcp">TCP</option><option value="udp">UDP</option><option value="icmp">ICMP (ping)</option><option value="any">Tous</option></select></label><label>Source<input type="text" id="rS" list="nlAdr" autocomplete="off" value="tout"></label><label>Destination<input type="text" id="rD" list="nlAdr" autocomplete="off" value="tout"></label><label>Port (vide : tous)<input type="text" id="rO" inputmode="numeric" maxlength="5" autocomplete="off"></label><datalist id="nlAdr"><option value="tout"><option value="réseau LAN"><option value="réseau DMZ"><option value="réseau WAN"></datalist><label>Placer<select id="rX"><option value="fin">à la fin</option><option value="deb">en premier</option></select></label><div class="actions"><button class="btn" type="submit">Ajouter la règle</button></div></form><p class="empty" style="margin:0">La première règle qui correspond décide. Les réponses à une connexion autorisée passent toutes seules.</p>`;
  qa('#nlBody [data-zf]').forEach(b => b.onclick = () => { zoneF = b.dataset.zf; win(); }); qa('#nlBody [data-rr]').forEach(b => b.onclick = () => { R.splice(+b.dataset.rr, 1); change(); });
  qa('#nlBody [data-up]').forEach(b => b.onclick = () => { const k = +b.dataset.up, i = L[k][1], j = L[k - 1][1]; [R[i], R[j]] = [R[j], R[i]]; change(); });
  q('#nlRf').onsubmit = e => { e.preventDefault(); const s = lisA(q('#rS').value), t = lisA(q('#rD').value), o = q('#rO').value.trim(), p = q('#rP').value; if (s == null || t == null) return msg('Source ou destination : écris « tout », « réseau LAN », une adresse (192.168.1.10) ou un réseau (192.168.1.0/24).', 1); if (o && (!/^\d+$/.test(o) || +o < 1 || +o > 65535)) return msg('Le port va de 1 à 65535.', 1); if (o && p !== 'tcp' && p !== 'udp') return msg('Un port ne va qu\'avec TCP ou UDP.', 1); const x = { on: zoneF, act: q('#rA').value, proto: p, src: s, dst: t, port: o }; if (q('#rX').value === 'deb') R.unshift(x); else R.push(x); change(); msg(`Règle ajoutée à l'entrée ${zoneF}.`); };
}
function wFwn(B, d) {
  const F = d.fw.fwd, w = d.ifs[S.ZIF.WAN].ip;
  B.innerHTML = `<p style="margin:0">Une redirection envoie vers un serveur interne ce qui arrive sur l'adresse publique${w != null ? ' ' + n2(w) : ''}. La règle WAN qui va avec est ajoutée en même temps.</p>${F.length ? `<div class="nl-tw"><table class="nl-tb"><tr><th>Port public</th><th>Serveur interne</th><th>Port interne</th><th></th></tr>${F.map((f, i) => `<tr><td>TCP ${f.port}</td><td>${esc(f.ip)}</td><td>${f.lport}</td><td><button class="link" data-rf="${i}">Retirer</button></td></tr>`).join('')}</table></div>` : ''}<form class="nl-form" id="nlFf"><label>Port public<input type="text" id="fP" inputmode="numeric" maxlength="5" autocomplete="off"></label>${fld('fI', 'Adresse du serveur', '')}<label>Port interne<input type="text" id="fL" inputmode="numeric" maxlength="5" autocomplete="off"></label><div class="actions"><button class="btn" type="submit">Ajouter la redirection</button></div></form>`;
  qa('#nlBody [data-rf]').forEach(b => b.onclick = () => { const f = F.splice(+b.dataset.rf, 1)[0], j = d.fw.rules.findIndex(r => r.on === 'WAN' && r.act === 'pass' && r.dst === f.ip && r.port === f.lport); if (j >= 0) d.fw.rules.splice(j, 1); S.fwSync(d); change(); });
  q('#nlFf').onsubmit = e => { e.preventDefault(); const p = q('#fP').value.trim(), a = i2(q('#fI').value), l = q('#fL').value.trim() || p, ok = x => /^\d+$/.test(x) && +x >= 1 && +x <= 65535; if (!ok(p) || !ok(l) || a == null) return msg('Il faut un port public et l\'adresse du serveur.', 1); d.fw.fwd = F.filter(f => f.port !== p).concat({ proto: 'tcp', port: p, ip: n2(a), lport: l }); if (!d.fw.rules.some(r => r.on === 'WAN' && r.act === 'pass' && r.proto === 'tcp' && r.dst === n2(a) && r.port === l)) d.fw.rules.push({ on: 'WAN', act: 'pass', proto: 'tcp', src: 'any', dst: n2(a), port: l }); S.fwSync(d); change(); msg(`Le port ${p} de l'adresse publique mène à ${n2(a)}.`); };
}
function eff(d) { return (d.kind === 'pc' && d.remote && !d.pend && N.devs[d.remote]) || d; }
function wCli(B, d) {
  const id = d.id; if (!outs[id]) outs[id] = welcome(d);
  B.innerHTML = `<div class="termw"><pre class="term" tabindex="0" aria-label="Terminal de ${esc(id)}"></pre><div class="term-in"><label class="ps" for="nlIn"></label><input type="text" id="nlIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div></div><div class="nl-tip" id="nlTip" hidden></div>`;
  const out = B.querySelector('.term'), ps = B.querySelector('.ps'), inp = q('#nlIn'), isPc = () => eff(d).kind === 'pc';
  const paint = () => { LabUI.term(out, outs[id]); ps.textContent = S.prompt(d, N); inp.type = eff(d).pend && eff(d).pend.secret ? 'password' : 'text'; LabUI.bas(out); const t = q('#nlTip'); t.hidden = !tip; t.textContent = tip; };
  const write = s => { outs[id] = (outs[id] + s).split('\n').slice(-500).join('\n'); };
  const run = raw => {
    const e = eff(d), sec = (d.pend && d.pend.secret) || (e.pend && e.pend.secret); write(S.prompt(d, N) + (sec ? '' : raw) + '\n'); if (raw.trim() && !sec) d.hist = (d.hist || []).concat(raw).slice(-50); hpos[id] = (d.hist || []).length;
    let b = null; try { b = CiscoLabs.before(N, id); } catch (x) { } const r = S.exec(N, id, raw); if (r.out) write(r.out.replace(/\n?$/, '\n'));
    const cp = veille(id); if (cp) msg(cp, 1);
    tip = ''; if (!(cur.pme && cur.pme.seul)) try { tip = CiscoLabs.coach(N, b, raw, r.out, { tasks: DEF ? DEF.goals : [], devs: Object.keys(N.devs) }) || ''; const f = Cibles.famille('cisco', tip, r.out); if (f && !sec) ERREURS.vu('cisco:' + f.k, f.n, cur.pme ? 'pme:' : 'net:' + (cur.e ? cur.e.id : ''), raw, !!cur.pme || !!(cur.e && (cur.e.sans || EST_PANNE('net', cur.e.id)))); if (tip && cur.e && !cur.pme && !cur.mod) window.TSSRErr({ k: 'net', lab: cur.e.id, lt: cur.e.t, cmd: raw.trim(), tip }); } catch (x) { }
    inp.value = brouillon[id] = r.keep != null ? r.keep : ''; paint(); draw(); check(); save(); vuPme(id, sec ? '' : raw); if (S.echec(raw, r.out)) rate();
  };
  const help = () => { if (isPc()) return run('help'); const v = inp.value.replace(/\?$/, ''); write(S.prompt(d, N) + v + '?\n'); const r = S.exec(N, id, v + '?'); if (r.out) write(r.out + '\n'); inp.value = v; paint(); };
  const comp = () => { if (!isPc() && !eff(d).pend) inp.value = S.complete(eff(d), inp.value); inp.focus(); };
  const stop = () => { write(S.prompt(d, N) + (inp.type === 'password' ? '' : inp.value) + '^C\n'); inp.value = brouillon[id] = ''; hpos[id] = (d.hist || []).length; const r = S.ctrlC(N, id); if (r.out) write(r.out.replace(/\n?$/, '\n')); paint(); check(); save(); };
  Terminal.monte(inp, { out: () => out, hist: () => d.hist, sys: () => isPc() ? 'cmd' : 'cisco', secret: () => !!eff(d).pend, run, stop, efface: () => { outs[id] = ''; paint(); inp.focus({ preventScroll: true }); }, pose: t => { inp.value = t; brouillon[id] = inp.type === 'password' ? '' : t; }, retour: { annule, refait, get peut() { return passe.length > 0; }, get peutR() { return futur.length > 0; } } });
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); run(inp.value); } else if (e.key === 'Tab' && !e.shiftKey && inp.value) { e.preventDefault(); comp(); } else if (e.key === '?' && !isPc() && !eff(d).pend) { e.preventDefault(); help(); } else if (/^z$/i.test(e.key) && e.ctrlKey && !isPc()) { e.preventDefault(); inp.value = ''; run('^Z'); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const h = d.hist || []; let p = hpos[id] == null ? h.length : hpos[id]; p = Math.max(0, Math.min(h.length, p + (e.key === 'ArrowUp' ? -1 : 1))); hpos[id] = p; inp.value = h[p] || ''; } };
  inp.oninput = () => { brouillon[id] = inp.type === 'password' ? '' : inp.value; }; inp.value = brouillon[id] || '';
  out.onclick = () => { if (!String(out.ownerDocument.getSelection())) inp.focus({ preventScroll: true }); };
  paint(); if (matchMedia('(pointer:fine)').matches) inp.focus({ preventScroll: true });
}

/* ---------- Souris, doigt et clavier sur le plan ---------- */
function act(id) { if (tool === 'del') return delDev(id); if (tool === 'ping') return pingClick(id); if (CAB[tool]) return cable(id); montre(id); COL.devant(); if (!locked(id)) msg(`${id} est ouvert.`); }
function montre(id) { if (sel !== id) tip = ''; sel = id; vt = false; INSP.arrete(); COL.ouvre(); draw(); win(); const d = N.devs[id]; if (d && (d.kind === 'pc' || d.hote)) vuPme(id, 'fenêtre de ' + id); }
const svg = q('#nlSvg'), brut = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }, sous = ev => { const e = document.elementFromPoint(ev.clientX, ev.clientY), g = e && e.closest && e.closest('#nlSvg .dv'); return g && g.dataset.id; };
const borneX = x => Math.max(50, Math.min(W - 50, x)), borneY = y => Math.max(38, Math.min(H - 82, y));
svg.addEventListener('pointerdown', e => {
  if (e.button === 2) return; const g = e.target.closest('.dv'), l = e.target.closest('[data-link]'), z = e.target.closest('.zn text'); pop();
  if (g && e.target.closest('.hd') && !CAB[tool] && tool !== 'del') { drag = { fil: g.dataset.id, mv: true }; const p = N.pos[drag.fil], f = document.createElementNS('http://www.w3.org/2000/svg', 'line'); f.setAttribute('class', 'fil'); for (const k of ['x1', 'x2']) f.setAttribute(k, p.x); for (const k of ['y1', 'y2']) f.setAttribute(k, p.y); svg.appendChild(f); drag.l = f; }
  else if (g && tool === 'sel' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); return bascule(g.dataset.id); }
  else if (g) { const p = brut(e), o = N.pos[g.dataset.id]; if (gr.size && !gr.has(g.dataset.id)) { gr.clear(); draw(); } drag = { id: g.dataset.id, dx: o.x - p.x, dy: o.y - p.y, x: e.clientX, y: e.clientY, mv: false, g: gr.size > 1 ? [...gr].map(i => [i, N.pos[i].x - o.x, N.pos[i].y - o.y]) : null }; }
  else if (!l && !z && tool === 'sel' && e.shiftKey) { const p = brut(e); drag = { cadre: { x: p.x, y: p.y, w: 0, h: 0 }, ox: p.x, oy: p.y, mv: true }; const f = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); f.setAttribute('class', 'fil'); svg.appendChild(f); drag.l = f; }
  else if (tool === 'zone') { const p = brut(e); drag = { nz: { x: p.x, y: p.y, w: 0, h: 0 }, ox: p.x, oy: p.y, mv: true }; const f = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); f.setAttribute('class', 'fil'); f.setAttribute('rx', 14); svg.appendChild(f); drag.l = f; }
  else if (l && tool === 'del') return delLink(+l.dataset.link);
  else if (l && tool === 'sel') return menuLien(e, +l.dataset.link);
  else if (z && tool === 'sel') { const p = brut(e), i = +z.closest('.zn').dataset.zone; drag = { z: i, dx: N.zones[i].x - p.x, dy: N.zones[i].y - p.y, x: e.clientX, y: e.clientY, mv: false }; }
  else if (vue) drag = { fond: true, vx: vue.x, vy: vue.y, x: e.clientX, y: e.clientY, mv: false };
  if (drag) { svg.setPointerCapture(e.pointerId); e.preventDefault(); }
});
svg.addEventListener('pointermove', e => {
  if (!drag) return; if (!drag.mv && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; if (!drag.mv) { drag.mv = true; INSP.arrete(); }
  if (drag.fond) { vue = { k: vue.k, x: drag.vx - (e.clientX - drag.x) / vue.k, y: drag.vy - (e.clientY - drag.y) / vue.k }; autoV = false; const d = drag; drag = null; cadrer(); drag = d; svg.classList.add('pan'); return; }
  const p = brut(e);
  if (drag.fil) { drag.l.setAttribute('x2', p.x); drag.l.setAttribute('y2', p.y); const c = sous(e); svg.querySelectorAll('.dv.cib').forEach(g => g.classList.remove('cib')); if (c && c !== drag.fil) svg.querySelector(`.dv[data-id="${c}"]`).classList.add('cib'); return; }
  if (drag.nz || drag.cadre) { const z = drag.nz || drag.cadre; z.x = Math.min(p.x, drag.ox); z.y = Math.min(p.y, drag.oy); z.w = Math.abs(p.x - drag.ox); z.h = Math.abs(p.y - drag.oy); for (const [k, v] of [['x', z.x], ['y', z.y], ['width', z.w], ['height', z.h]]) drag.l.setAttribute(k, v); return; }
  if (drag.z != null) { const z = N.zones[drag.z]; z.x = Math.round(p.x + drag.dx); z.y = Math.round(p.y + drag.dy); return draw(); }
  if (drag.g) { let x = p.x + drag.dx, y = p.y + drag.dy; const X_ = drag.g.map(q => q[1]), Y_ = drag.g.map(q => q[2]); x = Math.max(50 - Math.min(...X_), Math.min(W - 50 - Math.max(...X_), x)); y = Math.max(38 - Math.min(...Y_), Math.min(H - 82 - Math.max(...Y_), y)); for (const [i, a, b] of drag.g) N.pos[i] = { x: Math.round(x + a), y: Math.round(y + b) }; return draw(); }
  N.pos[drag.id] = { x: Math.round(borneX(p.x + drag.dx)), y: Math.round(borneY(p.y + drag.dy)) }; draw();
});
const drop = e => {
  if (!drag) return; const d = drag; drag = null; svg.classList.remove('pan'); if (d.l) d.l.remove(); const up = e.type === 'pointerup';
  if (d.fil) { const c = up && sous(e); if (c && c !== d.fil) return relie(d.fil, c); draw(); if (up && !c) return msg('Lâche le câble sur un appareil pour le brancher.'); return; }
  if (d.nz) { if (up && d.nz.w > 60 && d.nz.h > 50) { const z = {}; for (const k in d.nz) z[k] = Math.round(d.nz[k]); z.t = 'Zone ' + ((N.zones || []).length + 1); (N.zones = N.zones || []).push(z); setTool('sel'); change(); const r = q('#nlCv').getBoundingClientRect(); popXY(e.clientX - r.left - 130, e.clientY - r.top - 60, ''); saisie('Nom de la zone', z.t, t => { z.t = t || z.t; const y = N.zones[N.zones.length - 1]; if (y) y.t = z.t; change(); }); } return; }
  if (d.z != null) { if (d.mv) save(); else if (up) menuZone(e, d.z); return; }
  if (d.cadre) { const c = d.cadre; gr = new Set(up ? Object.keys(N.devs).filter(i => { const o = N.pos[i]; return o.x >= c.x && o.x <= c.x + c.w && o.y >= c.y && o.y <= c.y + c.h; }) : []); draw(); if (gr.size) foc([...gr][0]); msg(gr.size ? `${nb(gr.size)} dans la sélection. Glisse, copie ou supprime : tout suit.` : 'Aucun appareil dans ce cadre.'); return; }
  if (d.fond) { if (!d.mv && gr.size) { gr.clear(); draw(); } return; }
  if (d.mv) save(); else if (up) act(d.id);
};
svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
svg.addEventListener('contextmenu', e => { const g = e.target.closest('.dv'), l = e.target.closest('[data-link]'), z = e.target.closest('.zn text'); e.preventDefault(); if (!g && !l && !z) return menuFond(e); if (g) menuDev(e, g.dataset.id); else if (l) menuLien(e, +l.dataset.link); else menuZone(e, +z.closest('.zn').dataset.zone); });
q('#nlCv').addEventListener('wheel', e => { if (!vue || e.target.closest('.nl-pop')) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e); }, { passive: false });
if (window.ResizeObserver) { let t = 0; new ResizeObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(() => { if (N && !q('#nlView').hidden) cadrer(true); }); }).observe(q('#nlCv')); }
svg.addEventListener('keydown', e => { const g = e.target.closest('.dv'); if (!g) return; const id = g.dataset.id, k = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] }[e.key]; const G = gr.size > 1 && gr.has(id); if (e.key === ' ' && e.ctrlKey) { e.preventDefault(); bascule(id); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(id); } else if (e.key === 'Escape' && gr.size) { e.preventDefault(); gr.clear(); draw(); } else if (e.key === 'Delete') { e.preventDefault(); G ? delG() : delDev(id); } else if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) { e.preventDefault(); const r = g.getBoundingClientRect(); menuDev({ clientX: r.right, clientY: r.top }, id); } else if (k) { e.preventDefault(); for (const i of G ? gr : [id]) { const p = N.pos[i]; N.pos[i] = { x: borneX(p.x + k[0]), y: borneY(p.y + k[1]) }; } draw(); save(); } });
document.addEventListener('keydown', e => { if (!N || !(e.ctrlKey || e.metaKey) || e.altKey || !V0.offsetParent || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return; const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); annule(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); refait(); }
  else if (e.shiftKey || document.querySelector('dialog[open]')) return;
  else if (k === 'a') { if (e.target.closest && e.target.closest('.termw')) return; e.preventDefault(); toutSel(); }
  else if (k === 'c' && !String(getSelection())) { const f = document.activeElement.closest('#nlSvg .dv'), L = gr.size ? [...gr] : f ? [f.dataset.id] : []; if (L.length) { e.preventDefault(); copieG(L); } }
  else if (k === 'v' && clip && !e.target.closest('.termw')) { e.preventDefault(); colleG(souris); } });
/* Ctrl+V colle là où se trouve la souris, sinon à côté des originaux */
svg.addEventListener('pointermove', e => { souris = e.target === svg || !e.target.closest('.dv') ? brut(e) : null; }); svg.addEventListener('pointerleave', () => { souris = null; });
q('#nlPop').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); setTool(tool); } });

function back() { const H = cur && (cur.pme || cur.mod); oublie(); pop(); N = null; cur = null; if (H) return H.retour(); q('#nlView').hidden = true; q('#nlPick').hidden = false; renderList(); vHaut(); }
q('#nlBack').onclick = back; q('#nlPick').addEventListener('labs', () => { INSP.arrete(); if (cur && cur.pme) back(); renderList(); });
COL = Colonnes.monte(q('#nlView'), { quand: n => { if (N && n === 'cli') { draw(); win(); } } });
renderList();
const go2 = document.getElementById('ciToNet'); if (go2) go2.onclick = () => document.querySelector('#sideNav button[data-tab="netlab"]').click();
return { annule, refait, toutSel, copieG, colleG, get gr() { return gr; }, cadrer, relie, autoPort, get vue() { return vue; }, get N() { return N; }, openEx, openFree, openPme, openTp, openModele, renderList, quitte() { oublie(); pop(); N = null; cur = null; q('#nlView').hidden = true; }, maj() { if (N) { draw(); win(); save(); } }, act, setTool, pack, unpack, back, get trace() { return trace; }, INSP, get cols() { return COL; }, get ouverts() { return ouverts; }, get sel() { return sel; }, get stat() { return stat; } };
})();
