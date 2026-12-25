/* =====================================================================
   « Monter un réseau » : l'IPv6 dans les fenêtres des appareils.
   poste() : la partie IPv6 de l'onglet « Configuration IP » d'un PC ou d'un serveur. service() : le DHCPv6 d'un serveur.
   Le moteur est dans 4d-ipv6.js ; ici, seulement l'affichage. c = { S, esc, change, msg, q, qa } vient de 8-reseau-simulateur.js.
   ===================================================================== */
const FenetreV6 = (() => {
const V = CiscoSim.V6;
/* Le plan se sert-il d'IPv6 ? Sinon, la partie IPv6 reste repliée. */
const sert = N => Object.values(N.devs).some(d => d.v6 || d.d6 || (d.plus && d.plus.v6) || (d.ifs && Object.values(d.ifs).some(i => i.v6)));
const ch = (c, id, l, v, ph) => `<label>${l}<input type="text" id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${c.esc(v || '')}" placeholder="${ph || ''}"></label>`;
const D_OU = { manuel: 'écrite à la main', slaac: 'fabriquée à partir de l\'annonce du routeur (SLAAC)', dhcp: 'donnée par le serveur DHCPv6' };
const pliage = {};   // ouvert ou fermé, si l'élève a choisi
function vide(e) { return !e.ra.length ? 'Aucun routeur ne s\'annonce en IPv6 sur ce réseau : ce poste n\'a que son adresse lien-local.' : e.m && !e.srv ? 'Le routeur dit de demander une adresse à un serveur DHCPv6, mais aucun ne répond.' : 'Un routeur s\'annonce, mais sans réseau utilisable pour fabriquer une adresse (il faut un /64).'; }

function poste(c, B, d, N) {
  const M = V.monte(N).v6, e = M.pc[d.id], dbl = M.dup.filter(o => o.dev === d.id && !o.ll), v = d.v6, t = c.esc, x = document.createElement('details'); x.className = 'ci-notion nl-v6'; x.open = pliage[d.id] != null ? pliage[d.id] : sert(N);
  const li = (a, b) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`, code = h => `<code class="nl-ip">${t(V.ecris(h))}</code>`;
  x.innerHTML = `<summary><span>IPv6</span></summary><div class="nl-frm">${e ? `<div class="nl-tw"><table class="nl-tb">${li('Lien-local', code(e.ll))}${e.adr.map(o => li('Adresse', `${code(o.a)}<br><span class="in-n">${D_OU[o.q]}</span>`)).join('')}${dbl.map(o => li('Refusée', `${code(o.a)}<br><span class="in-n nl-ko">déjà utilisée par un autre appareil : ce poste ne s'en sert pas</span>`)).join('')}${li('Passerelle', e.gw.length ? e.gw.map(g => { const r = e.ra.find(y => y.ll === g); return code(g) + (r ? `<br><span class="in-n">annoncée par ${t(r.dev)}</span>` : ''); }).join('<br>') : 'aucune')}${e.dns.length ? li('DNS', e.dns.map(code).join('<br>')) : ''}</table></div>${e.adr.length ? '' : `<p class="in-n">${vide(e)}</p>`}` : '<p class="in-n">Ce poste est éteint.</p>'}
<form id="nl6F"><div class="nl-rad"><label><input type="radio" name="nl6" value="1"${v ? '' : ' checked'}> Automatique</label><label><input type="radio" name="nl6" value="0"${v ? ' checked' : ''}> Adresse fixe</label></div><div class="nl-form" id="nl6C">${ch(c, 'nl6A', 'Adresse IPv6', v && V.ecris(v.a), '2001:db8:1::10')}${ch(c, 'nl6L', 'Longueur du préfixe', v ? String(v.l) : '64')}${ch(c, 'nl6G', 'Passerelle (facultative)', v && v.gw && V.ecris(v.gw), 'fe80::1')}${ch(c, 'nl6D', 'Serveur DNS (facultatif)', v && v.dns && V.ecris(v.dns))}</div><div class="actions"><button class="btn" type="submit">Appliquer l'IPv6</button></div><div class="nl-msg" id="nl6E" role="alert"></div></form></div>`;
  B.appendChild(x); x.ontoggle = () => { pliage[d.id] = x.open; };
  const auto = () => c.q('input[name=nl6]:checked').value === '1', upd = () => { c.q('#nl6C').hidden = auto(); }; upd(); c.qa('input[name=nl6]').forEach(r => r.onchange = upd);
  c.q('#nl6F').onsubmit = ev => { ev.preventDefault(); const er = (m, s) => { const z = c.q('#nl6E'); z.textContent = m; z.className = 'nl-msg ko'; if (s) c.q(s).focus(); };
    if (auto()) { delete d.v6; delete d.nd6; c.change(); const p = V.monte(N).v6.pc[d.id]; return p && c.msg(p.adr.length ? `${d.id} utilise ${V.ecris(p.adr[0].a)}.` : vide(p), !p.adr.length); }
    const lu = s => { const z = c.q(s).value.trim(); return z ? V.lis(z.split('/')[0]) : undefined; }, a = lu('#nl6A'), l = +(c.q('#nl6A').value.split('/')[1] || c.q('#nl6L').value), g = lu('#nl6G'), n = lu('#nl6D');
    if (!a) return er('Cette adresse n\'est pas valide : huit groupes de 1 à 4 chiffres hexadécimaux séparés par « : », avec « :: » une seule fois pour les zéros.', '#nl6A'); if (V.estMC(a) || V.estLL(a) || V.nature(a) === 'non précisée' || V.nature(a) === 'boucle locale') return er(`C'est une adresse ${V.nature(a)} : elle ne se donne pas à un poste.`, '#nl6A');
    if (!(Number.isInteger(l) && l >= 1 && l <= 128)) return er('La longueur du préfixe va de 1 à 128. Sur un réseau local, c\'est 64.', '#nl6L'); if (g === null) return er('La passerelle n\'est pas une adresse IPv6 valide.', '#nl6G'); if (n === null) return er('Le serveur DNS n\'est pas une adresse IPv6 valide.', '#nl6D');
    d.v6 = { a, l }; if (g) d.v6.gw = g; if (n) d.v6.dns = n; delete d.nd6; c.change(); const dup = V.monte(N).v6.dup.some(o => o.dev === d.id && o.a === a);
    c.msg(dup ? `Attention : un autre appareil a déjà l'adresse ${V.ecris(a)}. ${d.id} ne s'en sert pas.` : g && !V.estLL(g) && !V.dans(g, V.reseau(a, l), l) ? `Attention : la passerelle ${V.ecris(g)} n'est pas dans le réseau de ${d.id}.` : `${d.id} utilise ${V.ecris(a)}/${l}.`, dup || (g && !V.estLL(g) && !V.dans(g, V.reseau(a, l), l))); };
}

/* ---------- DHCPv6 d'un serveur ---------- */
const service = (c, d) => { const s = d.d6 || {}; return `<form id="nlD6"><label class="nl-ck"><input type="checkbox" id="nlD6On"${s.on ? ' checked' : ''}> <span><b>DHCPv6</b> (UDP 546 et 547)</span></label><div class="nl-form">${ch(c, 'nlD6P', 'Préfixe distribué', s.p && V.ecris(s.p) + '/64', '2001:db8:1::/64')}${ch(c, 'nlD6D', 'DNS donné', s.dns && V.ecris(s.dns))}</div><p class="in-n">Pas de passerelle ici : en IPv6, c'est toujours le routeur qui l'annonce.</p><div class="actions"><button class="btn" type="submit">Enregistrer le DHCPv6</button></div></form>`; };
function brancheService(c, d) {
  const avis = () => { const a = d.v6 && d.v6.a; return a && V.dans(a, d.d6.p, 64) ? '' : ` Attention : ${d.id} doit avoir une adresse IPv6 fixe dans ce réseau pour répondre.`; };
  c.q('#nlD6On').onchange = ev => { if (!d.d6 || !d.d6.p) { ev.target.checked = false; return c.msg('Remplis le préfixe à distribuer, puis « Enregistrer le DHCPv6 ».', 1); } d.d6.on = ev.target.checked ? 1 : 0; c.change(); const a = d.d6.on ? avis() : ''; c.msg(`Service DHCPv6 ${d.d6.on ? 'activé' : 'arrêté'} sur ${d.id}.${a}`, !!a); };
  c.q('#nlD6').onsubmit = ev => { ev.preventDefault(); const s = c.q('#nlD6P').value.trim(), p = V.lisP(s.includes('/') ? s : s + '/64'), z = c.q('#nlD6D').value.trim(), n = z ? V.lis(z) : null; if (!p || p.l !== 64 || V.estLL(p.a) || V.estMC(p.a)) return c.msg('DHCPv6 : le préfixe doit être un réseau /64, par exemple 2001:db8:1::/64.', 1); if (z && !n) return c.msg('DHCPv6 : le DNS n\'est pas une adresse IPv6 valide.', 1);
    d.d6 = { on: 1, p: V.reseau(p.a, 64) }; if (n) d.d6.dns = n; c.change(); const a = avis(); c.msg(`${d.id} distribue des adresses dans ${V.ecris(d.d6.p)}/64.${a}`, !!a); };
}
/* Adresses qu'on peut viser avec l'outil Ping : [nom, adresse]. Une adresse écrite à la main cache celles que le poste a fabriquées : c'est elle qu'on cherche. */
const cibles = (N, id) => sert(N) ? V.monte(N).v6.own.filter((o, k, L) => o.dev === id && !o.ll && (!o.q || o.q === 'manuel' || !L.some(x => x.dev === id && x.q === 'manuel'))).map(o => [o.ifn === 'nic' ? '' : CiscoSim.shortIf(o.ifn), o.a]) : [];
/* Sous le nom d'un poste sans adresse IPv4 */
const sousNom = (N, d) => { if (!sert(N)) return ''; const o = V.monte(N).v6.own.filter(x => x.dev === d.id && !x.ll); if (!o.length) return ''; const s = V.ecris(o[0].a); return s.length <= 20 ? s : V.ecris(V.reseau(o[0].a, 64)).replace(/::$/, ':') + '…' + s.slice(-5); };
const interface_ = (d, n) => { const i = d.ifs[n]; return V.estR(d) && V.actif(i) ? [V.llDe(d, n), ...(i.v6.a || []).map(x => x.a)].map(a => `<code class="nl-ip">${V.ecris(a)}</code>`).join('<br>') : ''; };
return { poste, service, brancheService, cibles, sousNom, interface_, sert };
})();
