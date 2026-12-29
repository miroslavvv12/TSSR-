/* « Mes TP » (7f-lire-un-tp.js, 7g-mes-tp.js) : des TP inventés lus en entier, puis chaque exercice de « Monter un réseau » transformé en TP.
   Le corrigé réussit tout, le départ rien ; la réponse de chaque objectif marche ; d'autres valeurs marchent ; une autre solution passe ; chaque erreur classique est vue, avec une phrase. */
let fails = 0; const vu = new Set(), say = (...a) => { fails++; const k = a.join(' '); if (vu.size < 30 && !vu.has(k)) { vu.add(k); console.log('ÉCHEC', k); } };
const S = CiscoSim, X = NetExos, M = MesTP, ip = S.ip2n, a4 = S.n2ip, est = (nom, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) say(nom, ':', JSON.stringify(a), 'au lieu de', JSON.stringify(b)); };
const tape = (N, id, t) => { const d = N.devs[id]; d.mode = 'conf'; const non = []; for (const l of t.split('\n')) { const r = S.exec(N, id, l.trim()); if (/^%/m.test(r.out || '') && !/^%\s*(LINK|NOTE|Warning)/im.test(r.out)) non.push(l + ' → ' + r.out); } d.mode = 'priv'; return non; };
const passe = (o, N) => M.tient(o, N), ping = (N, a, b) => S.ping(N, a, ip(b)).ok;

/* ---------- 1. Lire ---------- */
const TXT = {
  routes: [`TP 1 - Deux sites
Tableau d'adressage
Equipement\tInterface\tAdresse IP\tMasque\tPasserelle
R1\tG0/0\t192.168.10.1\t255.255.255.0\t-
\tS0/0/0\t10.0.0.1\t255.255.255.252\t-
R2\tG0/0\t192.168.20.1\t255.255.255.0\t-
\tS0/0/0\t10.0.0.2\t255.255.255.252\t-
PC1\tNIC\t192.168.10.10\t255.255.255.0\t192.168.10.1
PC2\tNIC\t192.168.20.10\t255.255.255.0\t192.168.20.1
Câblage :
PC1 relié à R1 G0/0
R1 S0/0/0 relié à R2 S0/0/0
PC2 relié à R2 G0/0
1. Configurer les interfaces.
2. PC1 doit joindre PC2.
R1(config)# ip route 192.168.20.0 255.255.255.0 10.0.0.2
R2(config)# ip route 192.168.10.0 255.255.255.0 10.0.0.1`, 4, 3, [['PC1', '192.168.20.10', true]]],
  vlan: [`VLAN et routeur
VLAN | Nom | Réseau
10 | Compta | 192.168.10.0/24
20 | Atelier | 192.168.20.0/24
PC1 relié à SW1 Fa0/1
PC2 relié à SW1 Fa0/2
PC3 relié à SW1 Fa0/3
SW1 G0/1 relié à R1 G0/0
PC1 192.168.10.11/24 passerelle 192.168.10.1
PC2 192.168.20.12/24 passerelle 192.168.20.1
PC3 192.168.10.13/24 passerelle 192.168.10.1
Configuration de R1
interface g0/0
no shutdown
interface g0/0.10
encapsulation dot1q 10
ip address 192.168.10.1 255.255.255.0
interface g0/0.20
encapsulation dot1q 20
ip address 192.168.20.1 255.255.255.0`, 5, 4, [['PC1', '192.168.20.12', true], ['PC1', '192.168.10.13', true]]],
};
for (const k in TXT) {
  const [t, nd, nl, P] = TXT[k], D = LitTP.lit(t), R = LitTP.monte(D), N = R.N; est(k + ' appareils', Object.keys(N.devs).length, nd); est(k + ' câbles', N.links.length, nl); est(k + ' lignes non comprises', D.doute, []); est(k + ' soucis', R.soucis, []);
  for (const [a, b, v] of P) est(`${k} : ${a} vers ${b}`, ping(N, a, b), v); if (D.consignes.some(x => /^c[aâ]blage/i.test(x))) say(k, 'un titre est pris pour une consigne');
}
for (const t of ['', '   \n\n', 'Bonjour', '<img src=x onerror=alert(1)>', '|||||\n;;;;', 'R1 R1 R1 R1', 'ip route', 'VLAN 9999 : 300.300.300.300/99', 'PC1 relié à PC1', 'é'.repeat(5000)]) try { LitTP.monte(LitTP.lit(t)); } catch (e) { say('texte', JSON.stringify(t.slice(0, 30)), 'plante :', e.message); }

/* ---------- 2. Chaque exercice, transformé en TP ---------- */
const CONF = new Set(['host', 'vl', 'acc', 'trk', 'ifip', 'route']), VUS = {}, tpDe = (e, dep) => { const N = X.start(e, X.vals(e)); X.apply(N, e.f(X.vals(e)).sol); const net = M.fige(N), L = M.propose(S.unpack(net)); return { id: 'tp-' + e.id, t: e.t, net, obj: L.filter(o => !o.off), dep, prets: [] }; };
/* Le corrigé complet, joué depuis le départ : postes et serveurs réglés, puis chaque configuration chargée */
function resous(tp, v) { const m = M.modele(tp, v), N = M.lab(tp).neuf(v || {}); for (const d of Object.values(m.devs)) if (d.kind === 'pc') Object.assign(N.devs[d.id], JSON.parse(JSON.stringify(d))); for (const [, id] of M.corrige(tp, v)) { const n = N.devs[id]; if (n) Object.assign(n, JSON.parse(JSON.stringify(Object.assign({}, m.devs[id])))); } S.surveille(N); return N; }
let nObj = 0, nVar = 0;
X.E.forEach((e, i) => {
  if (typeof PARTIE === 'number' && i % 2 !== PARTIE) return; const tp = tpDe(e, i % 3 === 2 ? 'adr' : 'pose'); let C; try { C = M.controle(tp); } catch (x) { return say(e.id, 'plante :', x.stack.slice(0, 200)); }
  if (C.manque.length) say(e.id, 'le corrigé rate', M.dit(C.manque[0], S.unpack(tp.net))); if (tp.dep === 'pose' && C.deja.length) say(e.id, 'déjà vrai au départ :', M.dit(C.deja[0], S.unpack(tp.net))); tp.obj = tp.obj.filter(o => !C.deja.includes(o));
  const lab = M.lab(tp); if (lab.objectifs.length !== lab.f({}).goals.length) say(e.id, 'un savoir-faire par objectif'); nObj += tp.obj.length;
  for (const v of [{}, C.var && M.tirage(tp)]) if (v) {
    const D = lab.f(v), N0 = lab.neuf(v); if (v.sans) nVar++; D.goals.forEach((g, k) => { const o = M.choisis(tp)[k]; VUS[o.k] = 1; if (g[1](N0)) say(e.id, 'variante', JSON.stringify(v), 'déjà vrai :', g[0]); if (!g[4].q || !g[2] || g[3] == null || /undefined|null|NaN/.test(g[0] + g[2] + g[3])) say(e.id, 'aide incomplète :', g[0], '|', g[3]); let d = ''; try { d = g[4].d(N0); } catch (x) { say(e.id, 'le retour plante :', g[0], x.message); } if (/undefined|null|NaN/.test(d)) say(e.id, 'retour :', d); if (CONF.has(o.k) && !d) say(e.id, 'pas de retour :', g[0]); });
    /* La réponse de chaque objectif de configuration, tapée telle quelle, l'atteint (les routes et les interfaces dépendent des voisins : on juge à la fin) */
    const N = lab.neuf(v); D.goals.forEach((g, k) => { const o = M.choisis(tp)[k]; if (CONF.has(o.k) && g[3]) tape(N, o.id, g[3]).forEach(x => say(e.id, 'réponse refusée :', g[0], x)); }); for (const id in N.devs) { const w = D.M.devs[id]; if (w.kind === 'pc') Object.assign(N.devs[id], JSON.parse(JSON.stringify(w))); } S.surveille(N);
    D.goals.forEach((g, k) => { const o = M.choisis(tp)[k]; if (['host', 'vl', 'acc', 'trk'].includes(o.k) && !g[1](N)) say(e.id, JSON.stringify(v), 'la réponse ne suffit pas :', g[0], '|', g[4].d(N)); });
    const R = resous(tp, v); D.goals.forEach(g => { if (!g[1](R)) say(e.id, 'le corrigé complet ne suffit pas :', g[0], '|', g[4].d(R)); });
  }
});

/* ---------- 3. Une autre solution, et les erreurs classiques ---------- */
if (typeof PARTIE !== 'number' || PARTIE === 0) {
  const de = (k, dep = 'pose') => { const N = LitTP.monte(LitTP.lit(TXT[k][0])).N, net = M.fige(N), obj = M.propose(S.unpack(net)).filter(o => !o.off); return { id: 'tp-' + k, t: k, net, obj, dep, prets: [] }; };
  const quoi = (tp, k, f = () => 1) => tp.obj.find(o => o.k === k && f(o)), faux = (nom, tp, o, casse, re) => { const N = M.modele(tp); casse(N); S.surveille(N); if (!o) return say(nom, ': objectif introuvable'); if (passe(o, N)) return say(nom, ': pas vue'); const d = M.TY[o.k].d(o, N); if (!re.test(d)) say(nom, ': retour', JSON.stringify(d)); }, bon = (nom, tp, change) => { const N = M.modele(tp); change(N); S.surveille(N); for (const d of Object.values(N.devs)) if (d.kind !== 'pc') d.startup = S.snap(d); const r = tp.obj.filter(o => !passe(o, N)); if (r.length) say(nom, ': refusée,', M.dit(r[0], N), '|', M.TY[r[0].k].d(r[0], N)); };
  const r = de('routes'), v = de('vlan');
  bon('route par défaut au lieu d\'une route précise', r, N => { tape(N, 'R1', 'no ip route 192.168.20.0 255.255.255.0 10.0.0.2\nip route 0.0.0.0 0.0.0.0 10.0.0.2'); });
  bon('RIP au lieu de routes statiques', r, N => { for (const [i, a] of [['R1', '192.168.10.0'], ['R2', '192.168.20.0']]) { N.devs[i].routes = []; tape(N, i, `router rip\nversion 2\nno auto-summary\nnetwork ${a}\nnetwork 10.0.0.0`); } });
  bon('un autre port du switch', v, N => { const l = N.links.find(l => l[0] === 'PC1' || l[2] === 'PC1'), k = l[0] === 'PC1' ? 3 : 1; l[k] = 'FastEthernet0/9'; tape(N, 'SW1', 'interface f0/9\nswitchport mode access\nswitchport access vlan 10'); });
  faux('retour oublié', r, quoi(r, 'ping'), N => { N.devs.R2.routes = []; }, /^$/); faux('retour oublié, la route', r, quoi(r, 'route', o => o.id === 'R2'), N => { N.devs.R2.routes = []; }, /n'y est pas/);
  faux('mauvais prochain saut', r, quoi(r, 'route', o => o.id === 'R1'), N => { N.devs.R1.routes = []; tape(N, 'R1', 'ip route 192.168.20.0 255.255.255.0 10.9.9.9'); }, /pas joignable/);
  faux('interface éteinte', r, quoi(r, 'ifip', o => o.id === 'R1'), N => { tape(N, 'R1', 'interface g0/0\nshutdown'); }, /administratively down/);
  faux('masque faux', r, quoi(r, 'pc', o => o.id === 'PC1'), N => { N.devs.PC1.mask = ip('255.255.0.0'); }, /ne correspond pas à \/24/); faux('passerelle fausse', r, quoi(r, 'pc', o => o.id === 'PC1'), N => { N.devs.PC1.gw = ip('192.168.10.254'); }, /Passerelle : 192\.168\.10\.254/);
  faux('mauvais VLAN', v, quoi(v, 'acc', o => o.v === 20), N => { tape(N, 'SW1', 'interface f0/2\nswitchport access vlan 10'); }, /dans le VLAN 10/); faux('VLAN absent', v, quoi(v, 'vl'), N => { tape(N, 'SW1', 'no vlan 20'); }, /VLAN 20 n'existe pas/);
  faux('trunk oublié', v, quoi(v, 'trk'), N => { tape(N, 'SW1', 'interface g0/1\nswitchport mode access'); }, /en mode access/); faux('trunk qui refuse un VLAN', v, quoi(v, 'trk'), N => { tape(N, 'SW1', 'interface g0/1\nswitchport trunk allowed vlan 10'); }, /refuse un VLAN : 20/);
  faux('pas sauvegardé', v, quoi(v, 'save'), N => { tape(N, 'R1', 'hostname AUTRE'); }, /Pas encore sauvegardé : R1/);
  /* Plan vide : tout est à poser. Un appareil donné réglé l'est. */
  const w = de('routes', 'vide'), N0 = M.lab(w).neuf({}); est('plan vide', Object.keys(N0.devs).length, 0); w.obj.forEach(o => { if (passe(o, N0)) say('plan vide, déjà vrai :', o.k); }); w.prets = ['R2']; est('appareil donné', M.lab(w).neuf({}).devs.R2.routes.length, 1);
  /* Les valeurs changent partout, dans les consignes aussi, et deux réseaux différents le restent */
  const V = { x: 3, d: 4, sans: 1 }; v.dem = ['PC1 (192.168.10.11) est dans le VLAN 10.', 'Le site public 8.8.8.8 ne change pas.']; const DV = M.lab(v).f(V); est('consigne variée', DV.dem, ['PC1 (192.168.106.11) est dans le VLAN 14.', 'Le site public 8.8.8.8 ne change pas.']); est('même tirage, même texte', M.lab(v).f({ x: 3, d: 4 }).goals.map(g => g[0]), DV.goals.map(g => g[0]));
  /* L'appli dit ce qu'elle ne vérifie pas */
  const NH = M.modele(tpDe(X.E.find(e => e.id === 'l-hsrp'), 'pose')); if (!M.nonVu(NH).includes('HSRP')) say('HSRP non annoncé'); est('rien à annoncer', M.nonVu(M.modele(r)), []);
}
console.log(`${nObj} objectifs, ${nVar} variantes, genres : ${Object.keys(VUS).join(' ')}`); console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT EST BON');
