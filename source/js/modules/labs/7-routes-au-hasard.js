/* =====================================================================
   Routes au hasard : une ligne de 2 à 4 routeurs, tirée d'un nombre (v.c). Tout est câblé et adressé, il ne reste que les « ip route ».
   tire(k, c) dessine le réseau du niveau k ; juge(N, X, r) relit chaque ligne tapée sur un routeur : juste ou fausse, et pourquoi.
   Juste ou faux, rien entre les deux (demande de Dimitri, 14/12/2026) : une route inutile ou un masque trop large sont faux.
   Toutes les bonnes solutions passent : une route par réseau, un résumé de plusieurs réseaux, une route par défaut.
   ===================================================================== */
(() => {
const S = CiscoSim, { P } = NetExos._, ip = S.ip2n, a4 = S.n2ip, M = S.pmask, len = S.plen, net = (a, p) => S.netOf(a, M(p)), fin = (n, p) => n + 2 ** (32 - p) - 1, NP = (n, p) => a4(n) + '/' + p, court = S.shortIf;
const lie = X => X.length < 2 ? X.join('') : X.slice(0, -1).join(', ') + ' et ' + X[X.length - 1], DEF = 'ip route 0.0.0.0 0.0.0.0 ';
const suite = c => { let a = (c * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/* n : routeurs. l : liens (g Ethernet, s série). bouts : PC aux deux bouts seulement. m : masques variés. calc : l'adresse du réseau est à calculer. une : une seule route aux deux bouts. */
const NIV = [
  { id: 'r-2', n: 2, l: 'g', min: 10, t: 'Deux routeurs' },
  { id: 'r-3', n: 3, l: 'ss', bouts: 1, min: 15, t: 'Trois routeurs à la suite' },
  { id: 'r-masq', n: 3, l: 'sg', m: 1, calc: 1, min: 20, t: 'Trois routeurs, masques variés' },
  { id: 'r-def', n: 3, l: 'gs', m: 1, une: 1, min: 20, t: 'Une seule route aux deux bouts' },
  { id: 'r-4', n: 4, l: 'sgs', m: 1, calc: 1, min: 30, t: 'Quatre routeurs, masques variés' }];

function tire(k, c) {
  const C = NIV[k], h = suite(c * 10 + k), choix = L => L[Math.floor(h() * L.length)], b = 10 + Math.floor(h() * 200), pre = choix(['192.168', '172.16']), pris = new Set(), tiers = () => { let z; do z = 1 + Math.floor(h() * 250); while (pris.has(z)); pris.add(z); return z; };
  const R = [], lans = [], liens = []; for (let i = 0; i < C.n; i++) R.push({ i, nm: 'R' + (i + 1), ifs: [], nb: [] });
  for (const r of R) {
    if (C.bouts && r.i && r.i < C.n - 1) continue;
    const p = C.m ? choix([25, 26, 27, 28]) : 24, pas = 2 ** (32 - p), n = ip(`${pre}.${tiers()}.${p === 24 ? 0 : Math.floor(h() * (256 / pas)) * pas}`), haut = h() < .5, gw = haut ? fin(n, p) - 1 : n + 1, pc = haut ? n + 2 : n + (p <= 26 ? 10 : 5);
    lans.push({ r, n, p, gw, pc, nm: 'PC' + (r.i + 1) }); r.ifs.push(['g0/0', gw, p]);
  }
  for (let i = 0; i < C.n - 1; i++) {
    const s = C.l[i] === 's', n = ip(`10.${b}.${i + 1}${i + 2}.0`), x = h() < .5 ? 1 : 2, a = R[i], z = R[i + 1], ia = s ? 's0/0/0' : 'g0/1', iz = s ? 's0/0/1' : 'g0/2';
    a.ifs.push([ia, n + x, 30, s && 'clock rate 64000']); z.ifs.push([iz, n + 3 - x, 30]); liens.push({ n, p: 30, a, z, ia, iz, ipa: n + x, ipz: n + 3 - x, s });
    a.nb.push({ r: z, nh: n + 3 - x, ifn: S.parseIf(ia).base, s }); z.nb.push({ r: a, nh: n + x, ifn: S.parseIf(iz).base, s });
  }
  for (const r of R) { r.but = lans.filter(l => l.r !== r).map(l => ({ l, v: r.nb.find(v => (v.r.i > r.i) === (l.r.i > r.i)) })); r.bout = r.nb.length === 1; r.une = C.une && r.bout; }
  return { C, R, lans, liens };
}
const route = (e, v) => `ip route ${a4(e.n)} ${a4(M(e.p))} ${a4(v.nh)}`, precises = r => r.but.map(b => route(b.l, b.v)), modele = r => r.une ? [DEF + a4(r.nb[0].nh)] : precises(r);

/* La table du routeur envoie-t-elle tout le réseau l vers le voisin v ? On essaie les adresses où une route commence ou finit. */
const bonne = (s, v) => s.nh != null ? s.nh === v.nh : v.s && s.ifn === v.ifn;
function choisies(T, a) { const L = T.filter(x => net(a, x.len) === x.net), m = Math.max(...L.map(x => x.len)), K = L.filter(x => x.len === m), ad = Math.min(...K.map(x => x.ad || 0)); return K.filter(x => (x.ad || 0) === ad); }
const points = (T, l) => [l.n, ...T.flatMap(x => [x.net, fin(x.net, x.len) + 1])].filter(a => a >= l.n && a <= fin(l.n, l.p));
const atteint = (T, l, v) => points(T, l).every(a => { const K = choisies(T, a); return K.length && K.every(x => x.code === 'S' && bonne(x, v)); });

/* Chaque ligne tapée, puis chaque réseau oublié : { ok, c : la commande, t : pourquoi, fix : les commandes qui corrigent } */
function juge(N, X, r) {
  const d = N.devs[r.nm]; if (!d) return [{ ok: false, t: `${r.nm} n'est plus sur le plan. « Recommencer » le remet.`, fix: [] }];
  const T = S.build(N).rt[r.nm] || [], nomme = l => X.C.calc ? `le réseau de ${l.nm}` : `le réseau de ${l.nm} (${NP(l.n, l.p)})`, L = [], traite = new Set(), mien = T.filter(x => x.code === 'C');
  const chez = a => { for (const x of X.R) if (N.devs[x.nm] && Object.values(N.devs[x.nm].ifs).some(i => i.ip === a)) return x.nm; const l = X.lans.find(l => N.devs[l.nm] && N.devs[l.nm].ip === a); return l ? l.nm : ''; };
  for (const s of d.routes) {
    const p = len(s.mask), c = `ip route ${a4(s.net)} ${a4(s.mask)}${s.ifn ? ' ' + court(s.ifn) : ''}${s.nh != null ? ' ' + a4(s.nh) : ''}${s.ad ? ' ' + s.ad : ''}`, v = r.nb.find(v => s.nh != null ? v.nh === s.nh : v.ifn === s.ifn), dit = (ok, t, ...fix) => L.push({ ok, c, t, fix: ok ? [] : ['no ' + c, ...fix] });
    const dans = r.but.filter(b => b.l.n >= s.net && fin(b.l.n, b.l.p) <= fin(s.net, p)), sur = r.but.find(b => b.l.p < p && net(s.net, b.l.p) === b.l.n), exact = dans.find(b => b.l.p === p), vise = exact || sur || (dans.length === 1 && p && dans[0]), lien = X.liens.find(l => l.n === s.net && p === 30), corr = r.une || (!p && r.bout) ? [DEF + a4(r.nb[0].nh)] : vise ? [route(vise.l, vise.v)] : [];
    const branche = mien.find(x => net(s.net, x.len) === x.net && p >= x.len);
    if (vise) traite.add(vise);
    if (branche) { dit(false, `inutile. ${NP(branche.net, branche.len)} est branché sur ${r.nm} (${court(branche.ifn)}) : il le connaît déjà, c'est la ligne C de sa table.`); continue; }
    if (!v) {
      if (s.nh == null) { dit(false, `${court(s.ifn)} ne mène à aucun routeur voisin.`, ...corr); continue; }
      const w = chez(s.nh), pres = mien.find(x => net(s.nh, x.len) === x.net);
      dit(false, pres ? w ? `le prochain saut ${a4(s.nh)} est l'adresse de ${w}. Un PC ne transmet pas les paquets des autres : il faut un routeur.` : `personne ne porte l'adresse ${a4(s.nh)}. Relis l'adresse du voisin dans le plan.`
        : `le prochain saut ${a4(s.nh)}${w ? `, une adresse de ${w},` : ''} n'est dans aucun réseau branché sur ${r.nm}. Le routeur accepte la ligne, mais elle n'entre pas dans « show ip route ». Il faut l'adresse du voisin direct, sur le lien qui vous relie.`, ...corr); continue;
    }
    if (s.nh == null && !v.s) { dit(false, `il manque l'adresse de ${v.r.nm}. Sur un câble Ethernet, ${r.nm} chercherait chaque PC directement sur ce câble. En vrai, cela marche seulement si le voisin répond à leur place (proxy ARP) ; Cisco conseille d'écrire l'adresse.`, ...corr); continue; }
    if (!T.some(x => x.code === 'S' && x.net === s.net && x.len === p && x.ifn === v.ifn)) { dit(false, T.some(x => x.net === s.net && x.len === p) ? 'elle n\'entre pas dans la table : une autre ligne vers le même réseau a une distance plus petite. Ici, il n\'y a qu\'un chemin : elle ne sert à rien.' : `elle n'entre pas dans la table : le lien vers ${v.r.nm} ne marche plus. Vérifie ses deux interfaces avec « show ip interface brief ».`); continue; }
    if (exact) { exact.v === v ? dit(true, `${nomme(exact.l)} est du côté de ${v.r.nm}.`) : dit(false, `mauvais côté. ${nomme(exact.l).replace('le', 'Le')} est du côté de ${exact.v.r.nm}, pas de ${v.r.nm}. Si ${v.r.nm} est bien réglé, il renvoie le paquet à ${r.nm}, qui le lui redonne : il tourne jusqu'à la fin de son TTL.`, ...corr); continue; }
    if (lien) { const cote = lien.a.i >= r.i && lien.z.i > r.i ? 1 : -1; (v.r.i - r.i) * cote > 0 ? dit(true, `facultative : c'est le lien entre ${lien.a.nm} et ${lien.z.nm}, aucun PC n'y est branché. Elle sert à joindre les routeurs eux-mêmes.`) : dit(false, `mauvais côté. Le lien entre ${lien.a.nm} et ${lien.z.nm} n'est pas du côté de ${v.r.nm}.`); continue; }
    if (sur) { atteint(T, sur.l, sur.v) ? dit(true, `elle couvre une partie du réseau de ${sur.l.nm}, et tes autres lignes couvrent le reste. Une seule ligne en /${sur.l.p} suffirait.`) : dit(false, `masque trop petit. ${sur.l.nm} est dans un /${sur.l.p} (${a4(M(sur.l.p))}). Cette ligne, en /${p}, ne va que de ${a4(s.net)} à ${a4(fin(s.net, p))} : une partie des postes reste injoignable.`, ...corr); continue; }
    if (!p) { r.bout ? dit(true, `${r.nm} n'a qu'un voisin : tout ce qu'il ne connaît pas passe forcément par ${v.r.nm}.`) : dit(true, `tout ce que ${r.nm} ne connaît pas part vers ${v.r.nm}. ${r.nm} a deux voisins : l'autre côté doit garder ses routes précises.`); continue; }
    if (dans.length > 1) { dans.some(b => b.v === v) ? dit(true, `elle résume ${dans.length} réseaux en une ligne.`) : dit(false, `mauvais côté. Elle contient les réseaux de ${lie(dans.map(b => b.l.nm))}, qui ne sont pas du côté de ${v.r.nm}.`); continue; }
    if (dans.length) { const b = dans[0]; dit(false, `masque trop large. Elle va de ${a4(s.net)} à ${a4(fin(s.net, p))}, alors que ${b.l.nm} est dans un /${b.l.p} (${a4(M(b.l.p))}).${b.v === v ? '' : ` De plus, ${b.l.nm} est du côté de ${b.v.r.nm}.`}`, ...corr); continue; }
    const pres = r.but.find(b => net(b.l.n, 24) === net(s.net, 24)) || {}; if (pres.l) traite.add(pres);
    dit(false, pres.l ? `elle va de ${a4(s.net)} à ${a4(fin(s.net, p))} : ${pres.l.nm} (${a4(pres.l.pc)}) n'est pas dedans. Recalcule la première adresse de son réseau.` : `aucun PC du plan n'est entre ${a4(s.net)} et ${a4(fin(s.net, p))}. Relis l'adresse.`, ...(r.une ? corr : pres.l ? [route(pres.l, pres.v)] : []));
  }
  for (const b of r.but) if (!atteint(T, b.l, b.v)) {
    if (traite.has(b) && L.some(x => !x.ok)) continue;
    const K = points(T, b.l).flatMap(a => choisies(T, a)), dyn = K.find(x => !/^[SCL]$/.test(x.code)), x = K.find(x => !bonne(x, b.v)), fix = r.une ? [DEF + a4(b.v.nh)] : [route(b.l, b.v)];
    L.push({ ok: false, manque: 1, t: dyn ? `${r.nm} apprend ${nomme(b.l)} par un protocole de routage. Ici, la route est à écrire à la main.` : x ? `Il manque une route précise vers ${nomme(b.l)} : ses paquets partent vers le mauvais voisin, à cause de la ligne ${NP(x.net, x.len)}.` : `Il manque une route vers ${nomme(b.l)}. ${r.nm} jette ces paquets, et l'expéditeur lit « Impossible de joindre le réseau de destination. »`, fix });
  }
  if (r.une && d.routes.length > 1 && L.every(x => x.ok)) L.push({ ok: false, t: 'Toutes ces lignes sont justes, mais l\'objectif en demande une seule.', fix: [...d.routes.map((s, i) => 'no ' + L[i].c), DEF + a4(r.nb[0].nh)] });
  return L;
}
const reussi = (N, X, r) => juge(N, X, r).every(x => x.ok);
/* Une autre bonne réponse, montrée une fois le routeur réussi */
const aussi = (N, X, r) => { const def = N.devs[r.nm].routes.some(s => !s.mask); return r.une ? def ? null : ['Aussi juste, une route par défaut :', DEF + a4(r.nb[0].nh)] : !r.bout ? null : def ? ['Aussi juste, une route par réseau :', ...precises(r)] : [`Aussi juste : ${r.nm} n'a qu'un voisin, une seule route par défaut suffit.`, DEF + a4(r.nb[0].nh)]; };
const corrige = X => N => X.R.map(r => { const L = juge(N, X, r), ok = L.every(x => x.ok); return { nm: r.nm, ok, L, aussi: ok ? aussi(N, X, r) : null }; });
/* Le retour sous l'objectif compte les lignes, sans dire lesquelles : « Corriger mes routes » le dit. */
const retour = (N, X, r) => { const d = N.devs[r.nm]; if (!d || !d.routes.length) return ''; const L = juge(N, X, r), nb = f => L.filter(f).length, b = nb(x => x.ok), f = nb(x => !x.ok && x.c), m = nb(x => x.manque), s = (n, t) => `${n} ${t}${n > 1 ? 's' : ''}`; if (!f && !m) return b === L.length ? '' : L[L.length - 1].t;
  return `Sur ${r.nm} : ${lie([b && s(b, 'route juste'), f && s(f, 'route fausse'), m && s(m, 'route manquante')].filter(Boolean))}.${f ? ' Compare tes lignes au plan, puis à « show ip route ».' : ''}`; };

const MOTS = [['Route statique', 'ip route, puis le réseau à atteindre, son masque, et le prochain saut. Elle porte la lettre S dans « show ip route ».'], ['Prochain saut', 'l\'adresse du routeur voisin, sur le lien qui vous relie. Jamais une des adresses du routeur lui-même, ni celle d\'un routeur plus loin.'], ['Adresse du réseau', 'la première adresse du réseau, pas celle d\'un PC. Le routeur refuse sinon : « %Inconsistent address and mask ».'], ['Route par défaut', 'ip route 0.0.0.0 0.0.0.0 et le prochain saut : « tout ce que je ne connais pas, envoie-le là ». Lettre S* dans la table.']];
const PAS = ['Pas', 'l\'écart entre deux réseaux : 256 moins le dernier nombre du masque. /25 = 255.255.255.128, pas de 128. /26 = .192, pas de 64. /27 = .224, pas de 32. /28 = .240, pas de 16.'];
const CTX = ['L\'agence vient d\'être reliée au siège. Les câbles et les adresses sont en place, mais chaque routeur ne connaît que ses propres réseaux.', 'Deux bureaux sont reliés en passant par un troisième routeur. Les câbles et les adresses sont en place, il manque les routes.', 'Trois sites viennent d\'être reliés. Chacun a un réseau de taille différente. Les câbles et les adresses sont en place, il manque les routes.', 'Trois sites sont reliés à la suite. Le responsable veut des configurations courtes : une seule route sur les deux routeurs du bout.', 'Quatre sites sont reliés à la suite, avec des réseaux de tailles différentes. Les câbles et les adresses sont en place, il manque les routes.'];

function exo(k, v) {
  const X = tire(k, v.c), { C, R, lans, liens } = X, A = lans[0], Z = lans[lans.length - 1], zip = a4(Z.pc), x0 = C.n === 2 ? [280, 720] : C.n === 3 ? [160, 500, 840] : [110, 370, 630, 890];
  const meth = r => { const seul = r.bout ? `${r.nm} n'a qu'un voisin, ${r.nb[0].r.nm}. ` : '';
    if (r.une) return `${seul}Tout ce qu'il ne connaît pas passe forcément par lui : c'est le rôle d'une route par défaut. Elle s'écrit avec 0.0.0.0 comme réseau et comme masque.`;
    return `${r.nm} connaît déjà ce qui est branché sur lui. Il lui manque ${lie(r.but.map(b => `le réseau de ${b.l.nm}, du côté de ${b.v.r.nm}`))}. ${C.calc ? `Calcule d'abord l'adresse du réseau : ${lie(r.but.map(b => `${b.l.nm} est en ${a4(b.l.pc)}/${b.l.p}, avec un pas de ${2 ** (32 - b.l.p)}`))}. Le réseau commence au multiple du pas juste en dessous.` : 'Pour chacun : l\'adresse du réseau, son masque, puis l\'adresse du voisin sur le lien.'}`; };
  const G = R.map(r => [r.une ? `${r.nm} joint tous les autres réseaux de PC avec une seule route.` : `${r.nm} envoie ${r.but.length > 1 ? `les ${r.but.length} réseaux de PC qu'il ne connaît pas` : 'le réseau de PC qu\'il ne connaît pas'} vers le bon voisin, avec le masque du plan et sans route inutile.`, N => reussi(N, X, r), meth(r), `(${r.nm})\nconfigure terminal\n${modele(r).join('\n')}`,
    { q: r.une ? `${r.nm} a-t-il le choix entre plusieurs voisins ?` : `Quels réseaux de PC ne sont pas branchés sur ${r.nm} ? Pour chacun, quel voisin est sur le chemin ?`, d: N => retour(N, X, r) }]);
  const tous = N => lans.every(a => lans.every(b => a === b || S.ping(N, a.nm, b.pc).ok)), vu = N => { const s = (N.devs[A.nm] || {}).seen || {}; return [s['ping ' + zip], s['tracert ' + zip]]; };
  G.push([`Tous les PC se joignent. Montre-le depuis ${A.nm}, avec un ping ou un tracert vers ${Z.nm} (${zip}).`, N => vu(N).includes(true) && tous(N), `Le ping fait un aller et un retour : chaque routeur du chemin doit connaître les deux réseaux. « tracert » montre les routeurs traversés, dans l'ordre.`, `(${A.nm})\ntracert ${zip}`,
    { q: `Combien de routeurs entre ${A.nm} et ${Z.nm} ? Le PC d'en face sait-il répondre ?`, d: N => vu(N).includes(false) && !vu(N).includes(true) ? tous(N) ? 'Ton dernier essai a échoué, mais le chemin marche maintenant : recommence.' : 'L\'essai échoue : un routeur du chemin n\'a pas la bonne route, à l\'aller ou au retour.' : '' }]);
  const pc = {}, cli = {}, sol = {}, devs = {}; for (const l of lans) { pc[l.nm] = { ip: a4(l.pc), mask: a4(M(l.p)), gw: a4(l.gw) }; devs[l.nm] = P(x0[l.r.i], 400); }
  for (const r of R) { devs[r.nm] = P(x0[r.i], 150); cli[r.nm] = ['hostname ' + r.nm, ...r.ifs.flatMap(([i, a, p, h]) => [`interface ${i}`, `ip address ${a4(a)} ${a4(M(p))}`, ...(h ? [h] : []), 'no shutdown', 'exit'])]; sol[r.nm] = modele(r); }
  return { ctx: CTX[k], dem: ['Chaque PC joint tous les autres.', 'Aucune route fausse ni inutile.', ...(C.une ? ['R1 et R3 n\'ont qu\'une route chacun.'] : [])], hasard: 1, corrige: corrige(X),
    notion: { cours: 'Cours « Les routeurs »', lu: '28/12/2026', p: ['Au départ, un routeur ne connaît que les réseaux branchés sur lui : les lignes C de « show ip route ». Pour les autres, tu lui donnes le chemin : « pour aller vers ce réseau, passe par ce voisin ».', 'La méthode, routeur par routeur. 1. Fais la liste des réseaux de PC. 2. Barre ceux qui sont branchés sur ce routeur. 3. Pour chaque réseau restant, trouve de quel côté il est, et prends l\'adresse du voisin de ce côté.'].concat(C.une ? ['Un routeur qui n\'a qu\'un voisin n\'a pas besoin de cette liste : une route par défaut suffit.'] : []), mots: C.calc ? [...MOTS, PAS] : MOTS, src: [['Cisco : ip route', 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_pi/command/iri-cr-book/iri-cr-a1.html']] },
    plan: [['Élément', 'Adresse', 'Branché sur'], ...lans.flatMap(l => [...(C.calc ? [] : [[`Réseau de ${l.nm}`, NP(l.n, l.p), `${l.r.nm} g0/0`]]), [l.nm, `${a4(l.pc)}/${l.p}`, C.calc ? `${l.r.nm} g0/0, réseau à calculer` : `passerelle ${a4(l.gw)}`]]), ...liens.flatMap(l => [[`Lien ${l.a.nm} – ${l.z.nm}`, `${l.a.nm} : ${a4(l.ipa)}/30`, `${l.a.nm} ${l.ia}`], ['', `${l.z.nm} : ${a4(l.ipz)}/30`, `${l.z.nm} ${l.iz}`]])],
    start: { devs, links: [...lans.map(l => [l.nm, '', l.r.nm, 'g0/0']), ...liens.map(l => [l.a.nm, l.ia, l.z.nm, l.iz])], pc, cli }, goals: G, sol: { cli: sol },
    learn: ['Un routeur ne connaît que ses réseaux branchés. Il faut une route pour chacun des autres.', 'ip route : l\'adresse du réseau, son masque, puis l\'adresse du voisin direct.', 'Chaque routeur du chemin a besoin de ses routes, à l\'aller et au retour.', C.une ? 'Un seul voisin : une route par défaut suffit. Deux voisins : il faut des routes précises, au moins d\'un côté.' : '« show ip route » montre ce que le routeur a retenu : une ligne absente a un prochain saut injoignable.'],
    piege: 'Donner comme prochain saut l\'adresse d\'un routeur plus loin. Le routeur accepte la commande sans rien dire, mais la route n\'apparaît pas dans « show ip route ».', vrai: 'Il resterait à enregistrer chaque routeur (copy running-config startup-config). Et avec plus de routeurs, on n\'écrit plus tout à la main : un protocole comme OSPF apprend les routes et trouve un autre chemin quand un lien tombe.' };
}
NetExos.ajoute(NIV.map((C, k) => ({ id: C.id, fam: 'has', niv: k + 1, min: C.min, pre: k ? [NIV[k - 1].id] : ['rout'], t: C.t, def: { c: 1 }, rnd: () => ({ c: 2 + Math.floor(Math.random() * 999999), sans: 1 }), f: v => exo(k, v) })));
NetExos.ROUTES = { NIV, tire, juge, modele, precises };
})();
