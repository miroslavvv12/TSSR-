/* =====================================================================
   « Monter un réseau » : ce qu'un serveur reçoit quand il aide à administrer le réseau.
   Trois onglets de sa fenêtre : le journal reçu (Syslog), la supervision (SNMP), les fichiers (TFTP).
   Le moteur est dans 4c-administrer.js ; ici, seulement l'affichage. c = { S, esc, change, msg, q, qa } vient de 8-reseau-simulateur.js.
   ===================================================================== */
const ServeurAdmin = (() => {
const NOM = ['urgence', 'alerte', 'critique', 'erreur', 'avertissement', 'notification', 'information', 'débogage'], NIVX = { noauth: 'sans mot de passe', auth: 'mot de passe', priv: 'mot de passe et chiffrement' };
const z = x => String(x).padStart(2, '0'), heure = (d, t) => { const x = new Date(t + (d.clkOff || 0)); return `${z(x.getHours())}:${z(x.getMinutes())}:${z(x.getSeconds())}`; };
const onglets = d => [d.sysOn && ['jour', 'Journal reçu'], d.snmpOn && ['sup', 'Supervision'], d.tftpOn && ['fich', 'Fichiers']].filter(Boolean);
const CASES = [['ntpOn', 'Heure', 'NTP, UDP 123', 'Service d\'heure'], ['sysOn', 'Journal centralisé', 'Syslog, UDP 514', 'Journal centralisé'], ['snmpOn', 'Supervision', 'SNMP, UDP 161 et 162', 'Service de supervision'], ['tftpOn', 'Fichiers', 'TFTP, UDP 69', 'Service de fichiers TFTP']];
const cases = d => CASES.map(([k, t, p]) => `<label class="nl-ck"><input type="checkbox" data-adm="${k}"${d[k] ? ' checked' : ''}> <span><b>${t}</b> (${p})</span></label>`).join('');
const brancheCases = (c, d) => c.qa('[data-adm]').forEach(b => b.onchange = () => { const k = b.dataset.adm; d[k] = b.checked; c.change(); c.msg(`${CASES.find(x => x[0] === k)[3]} ${b.checked ? 'activé' : 'arrêté'} sur ${d.id}.`); });
const table = (T, L) => `<div class="nl-tw"><table class="nl-tb"><tr>${T.map(t => `<th>${t}</th>`).join('')}</tr>${L.map(l => `<tr>${l.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
const vider = (n, id) => n ? `<div class="actions"><button class="btn mini" id="${id}">Vider la liste</button></div>` : '';

function jour(c, B, d) {
  const J = (d.jour || []).slice().reverse(), e = c.esc;
  B.innerHTML = `<div class="nl-srv"><p class="in-n">Les messages envoyés par les routeurs et les switchs, le plus récent en premier. L'heure de gauche est celle du serveur.</p>${J.length ? table(['Reçu à', 'De', 'Gravité', 'Message'], J.map(m => [heure(d, m.t), e(m.de), `${m.n} ${NOM[m.n]}`, `<code>${e(m.m)}</code>`])) : '<p class="nl-vide">Aucun message reçu.</p>'}${vider(J.length, 'nlJv')}</div>`;
  if (J.length) c.q('#nlJv').onclick = () => { d.jour = []; c.change(); c.msg('Journal vidé.'); };
}

function interroge(c, N, d, x) { const r = c.S.supervise(N, d.id, x); x.t = Date.now(); x.r = r.ok ? { ok: 1, nom: r.nom, lieu: r.lieu, chiffre: r.chiffre ? 1 : 0, ecrit: r.ecrit ? 1 : 0, ifs: r.ifs } : { dit: r.dit }; return r; }
const etat = (c, r) => { const e = c.esc; if (!r) return ''; if (!r.ok) return `<b class="nl-ko">${e(r.dit)}</b>`; const h = r.ifs.filter(i => i[1]).length; return `<b>${e(r.nom)}</b>${r.lieu ? ', ' + e(r.lieu) : ''}<br>${h} interface${h > 1 ? 's' : ''} sur ${r.ifs.length} en marche : ${r.ifs.map(i => i[1] ? e(i[0]) : `<s>${e(i[0])}</s>`).join(', ')}<br>${r.chiffre ? 'Échange chiffré.' : 'Échange en clair, lisible sur le réseau.'}${r.ecrit ? ' <b>Cette communauté peut aussi modifier l\'appareil.</b>' : ''}`; };
/* Ce qui est tapé dans le formulaire n'est pas perdu quand la fenêtre se redessine */
let brouillon = {};
function sup(c, B, d, N) {
  const L = d.sup || [], A = (d.alertes || []).slice().reverse(), e = c.esc, b = brouillon.id === d.id ? brouillon : (brouillon = { id: d.id, v: '3', l: 'priv' }), ch = (id, k, t) => `<label data-pour="${k}">${t}<input type="text" id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${e(b[k] || '')}"></label>`;
  B.innerHTML = `<div class="nl-srv"><h4>Appareils suivis</h4>${L.length ? table(['Adresse', 'Version', 'Dernière réponse', ''], L.map((x, i) => [`<code class="nl-ip">${e(x.ip)}</code>`, x.v === '3' ? `v3<br>${e(x.u)}, ${NIVX[x.l]}` : `v2c<br>${e(x.c)}`, `${etat(c, x.r)}<br><span class="in-n">${x.t ? 'à ' + heure(d, x.t) : 'pas encore interrogé'}</span>`, `<button class="link" data-sr="${i}">Retirer</button>`])) + '<div class="actions"><button class="btn mini" id="nlSt">Interroger à nouveau</button></div>' : '<p class="nl-vide">Aucun appareil suivi. Ajoute le premier ci-dessous.</p>'}
<form id="nlSf"><h4>Suivre un appareil</h4><div class="nl-form">${ch('nlSi', 'ip', 'Adresse de l\'appareil')}<label>Version de SNMP<select id="nlSv"><option value="3"${b.v === '3' ? ' selected' : ''}>v3</option><option value="2c"${b.v === '2c' ? ' selected' : ''}>v2c</option></select></label>${ch('nlSc', 'c', 'Communauté')}${ch('nlSu', 'u', 'Utilisateur')}<label data-pour="l">Protection<select id="nlSl">${Object.entries(NIVX).map(([k, t]) => `<option value="${k}"${b.l === k ? ' selected' : ''}>${k} : ${t}</option>`).join('')}</select></label>${ch('nlSa', 'ap', 'Mot de passe (auth)')}${ch('nlSp', 'pp', 'Clé de chiffrement (priv)')}</div><div class="actions"><button class="btn mini" type="submit">Interroger et suivre</button></div></form>
<h4>Alertes reçues</h4>${A.length ? table(['Reçue à', 'De', 'Alerte', 'Interface', 'Version'], A.map(a => [heure(d, a.t), e(a.de), e(a.k), e(a.i ? c.S.shortIf(a.i) : '—'), e(a.v)])) : '<p class="nl-vide">Aucune alerte reçue.</p>'}${vider(A.length, 'nlAv')}</div>`;
  const montre = () => { const v3 = b.v === '3', oui = { c: !v3, u: v3, l: v3, ap: v3 && b.l !== 'noauth', pp: v3 && b.l === 'priv' }; for (const k in oui) c.q(`#nlSf [data-pour="${k}"]`).hidden = !oui[k]; };
  for (const [i, k] of [['nlSi', 'ip'], ['nlSc', 'c'], ['nlSu', 'u'], ['nlSa', 'ap'], ['nlSp', 'pp']]) c.q('#' + i).oninput = ev => { b[k] = ev.target.value.trim(); };
  c.q('#nlSv').onchange = ev => { b.v = ev.target.value; montre(); }; c.q('#nlSl').onchange = ev => { b.l = ev.target.value; montre(); }; montre();
  c.q('#nlSf').onsubmit = ev => { ev.preventDefault(); if (c.S.ip2n(b.ip || '') == null) return c.msg('L\'adresse de l\'appareil n\'est pas valide.', 1); if (b.v === '3' ? !b.u : !b.c) return c.msg(b.v === '3' ? 'Donne le nom de l\'utilisateur SNMP.' : 'Donne la communauté.', 1);
    const x = { ip: c.S.n2ip(c.S.ip2n(b.ip)), v: b.v }; if (b.v === '3') { Object.assign(x, { u: b.u, l: b.l }); if (b.l !== 'noauth') x.ap = b.ap || ''; if (b.l === 'priv') x.pp = b.pp || ''; } else x.c = b.c; const r = interroge(c, N, d, x); d.sup = L.filter(y => y.ip !== x.ip).concat(x); c.change(); c.msg(r.ok ? `${r.nom} répond à ${d.id}.` : `${x.ip} : ${r.dit}.`, !r.ok); };
  c.qa('[data-sr]').forEach(k => k.onclick = () => { L.splice(+k.dataset.sr, 1); c.change(); }); if (L.length) c.q('#nlSt').onclick = () => { L.forEach(x => interroge(c, N, d, x)); c.change(); const ko = L.filter(x => !x.r.ok).length; c.msg(ko ? `${ko} appareil${ko > 1 ? 's' : ''} sans réponse correcte.` : 'Tous les appareils suivis répondent.', ko); };
  if (A.length) c.q('#nlAv').onclick = () => { d.alertes = []; c.change(); c.msg('Alertes vidées.'); };
}

let vu = null;   // le fichier ouvert : « serveur|nom »
function fich(c, B, d) {
  const F = Object.entries(d.fich || {}).sort((a, b) => a[0] < b[0] ? -1 : 1), e = c.esc, o = F.find(([n]) => vu === d.id + '|' + n);
  B.innerHTML = `<div class="nl-srv"><p class="in-n">Les fichiers envoyés par TFTP. Le protocole n'a ni mot de passe ni chiffrement : n'importe quel appareil qui joint ce serveur peut les lire.</p>${F.length ? table(['Fichier', 'Taille', 'Envoyé par', 'À', ''], F.map(([n, f], i) => [`<code class="nl-ip">${e(n)}</code>`, f.x.length + ' octets', e(f.de || '—'), f.t ? heure(d, f.t) : '—', `<button class="link" data-fv="${i}">${o && o[0] === n ? 'Fermer' : 'Lire'}</button> <button class="link" data-fx="${i}">Supprimer</button>`])) : '<p class="nl-vide">Aucun fichier.</p>'}${o ? `<h4>${e(o[0])}</h4><pre class="nl-fich" tabindex="0">${e(o[1].x)}</pre>` : ''}</div>`;
  c.qa('[data-fv]').forEach(b => b.onclick = () => { const k = d.id + '|' + F[+b.dataset.fv][0]; vu = vu === k ? null : k; fich(c, B, d); });
  c.qa('[data-fx]').forEach(b => b.onclick = () => { const n = F[+b.dataset.fx][0]; delete d.fich[n]; c.change(); c.msg(`${n} est supprimé.`, 0, 1); });
}
return { onglets, cases, brancheCases, jour, sup, fich, interroge };
})();
