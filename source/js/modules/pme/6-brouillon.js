/* =====================================================================
   Une intervention réussie devient un brouillon pour le dossier professionnel (34-dossier-professionnel.js le range et l'affiche).
   Aucun DOM ici. Tout vient de ce que l'élève a fait et écrit : le journal, ses textes, sa note. Rien n'est inventé.
   Un brouillon porte toujours sim (sa clé, « ticket:cause ») : c'est ce qui le garde étiqueté « simulation », à l'écran comme dans le texte copié.
   ===================================================================== */
const Brouillon = (() => {
const K = Tickets, G = PME.GENS, JOUR = d => { const [a, m, j] = d.split('-'); return `${j}/${m}/${a}`; }, uniq = L => [...new Set(L)], vg = n => String(n).replace('.', ','), un = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`, court = (L, n) => L.length > n ? [...L.slice(0, n), `et ${un(L.length - n, 'autre')}`] : L, fin = s => String(s || '').trim().replace(/\s+/g, ' ');
/* Le titre d'un exemple, comme on l'écrit dans un dossier : ce qui a été fait, pas la plainte */
const TITRES = {
  intranet: ['Rétablir l\'accès à l\'intranet', { port: 'port de switch éteint', vlan: 'serveur dans le mauvais VLAN', conf: 'configuration nginx fausse', stop: 'service web arrêté', adresse: 'adresse fausse dans le DNS', alias: 'alias DNS supprimé' }],
  poste: ['Remettre un poste en réseau', { passerelle: 'mauvaise passerelle', dns: 'mauvais serveur DNS', cable: 'câble débranché', service: 'service DHCP arrêté', etendue: 'étendue DHCP désactivée' }],
  imprimante: ['Rétablir l\'imprimante réseau', { eteinte: 'imprimante éteinte', adresse: 'adresse changée', nom: 'nom faux dans le DNS', port: 'port de switch éteint' }],
  session: ['Débloquer l\'ouverture de session', { verrou: 'compte verrouillé', desactive: 'compte désactivé', expire: 'compte expiré', oubli: 'mot de passe oublié' }],
  dossier: ['Rendre l\'accès à un dossier partagé', { groupe: 'utilisateur sorti du groupe', refus: 'refus dans les droits NTFS', partage: 'partage supprimé', lecture: 'partage en lecture seule' }],
  agence: ['Reconnecter l\'agence au siège', { route: 'route manquante', serie: 'adresse fausse sur la liaison', passeweb: 'passerelle fausse sur le serveur web', feuweb: 'port 80 fermé par le pare-feu', feudns: 'DNS fermé par le pare-feu' }],
  internet: ['Rétablir l\'accès à Internet', { ligne: 'ligne du fournisseur coupée', dela: 'panne plus loin chez le fournisseur', defaut: 'route par défaut manquante', nat: 'NAT incomplet', redirecteur: 'redirecteur DNS faux' }],
  coupure: ['Remettre l\'informatique en marche après une coupure de courant', {}]
};
const nomme = (T, c) => { const [a, L] = TITRES[T.id]; return L[c.id] ? `${a} : ${L[c.id]}` : a; };
/* Le message sans « Bonjour » ni signature */
const plainte = (x, w) => fin(String(x).split('\n').filter(l => !l.startsWith(G[w].n) && !/^(Bonjour|Merci)\b.{0,12}$|^\(envoyé/.test(l)).join(' '));
const TYPE = { router: 'routeur', switch: 'switch', pc: 'poste', server: 'serveur' }, NOMS = { 'SRV-DC1': 'Windows Server', 'SRV-WEB': 'Debian', 'CLI-W11': 'Windows 11' };
const appareil = (p, o) => { const d = p.N.devs[o]; return d ? `${o} (${NOMS[o] || (/^IMP/.test(o) ? 'imprimante' : TYPE[d.kind] || 'appareil')})` : null; };
const reel = e => e.k === 't' && !/^fenêtre /.test(e.c) && e.o !== 'les postes';
/* Le journal, en phrases : ce qui a été testé, puis ce qui a été changé */
function gestes(p, J) {
  const T = uniq(J.filter(reel).map(e => `${e.c}, sur ${e.o}`)), Z = uniq(J.filter(e => e.k === 'm').flatMap(e => e.z)), m = uniq([...J.filter(e => e.k === 't').map(e => e.o), ...Z.map(z => z.split(' : ')[0])]).map(o => appareil(p, o)).filter(Boolean);
  return { T, Z, m, cmd: uniq(J.filter(reel).map(e => e.c.replace(/^sudo\s+/, '').split(/\s+/).slice(0, /^(sh|show|do)\b/.test(e.c) ? 3 : 1).join(' ')).filter(c => /^[a-z]/i.test(c) && !/^(navigateur|test)$/.test(c))) };
}
const L = (t, x) => x ? `- ${t} : ${x}` : '';
const avec = W => `Personnages de la simulation : ${W.map(w => `${G[w].n} (${G[w].r})`).join(', ')}. Aucune vraie personne.`;
const lieu = d => `${PME.NOM}, entreprise inventée de l'application Entraînement TSSR. Exercice fait seul, le ${JOUR(d)}.`;
const moyens = g => ['Simulateur de l\'application Entraînement TSSR : pas de vrai matériel.', g.m.length ? `Machines simulées : ${g.m.join(', ')}.` : '', g.cmd.length ? `Commandes utilisées : ${court(g.cmd, 8).join(', ')}.` : ''].filter(Boolean).join('\n');
const moins = (n, C, am, seul) => [`Note de l'exercice : ${vg(n)} sur 20, ${seul && !am ? 'sans aide' : am ? 'avec de l\'aide' : 'sans ouvrir l\'aide'}.`, (x => x.length ? `À améliorer : ${x.map(c => c.n.replace(/^./, a => a.toLowerCase())).join(', ')}.` : '')(C.filter(c => c.p < c.m))].filter(Boolean).join('\n');
const fiche = (sim, b, titre, T, g, W, d, infos) => ({ sim, b, titre, taches: T.filter(Boolean).join('\n'), moyens: moyens(g), avec: avec(W), contexte: lieu(d), infos, d });

/* no : la note de la démarche (sur 20). Rend null si l'intervention n'est pas réussie. */
function ticket(p, t, no, d) {
  if (!no || no.n < 10) return null; const T = K.get(t.id), c = K.cause(t), J = t.j || [], g = gestes(p, J), Q = Object.keys(t.q).map(i => T.questions[i][0]), H = Object.entries(t.hy || {}).filter(([, v]) => v === 'non').map(([h]) => (T.hyp.find(x => x.id === h) || {}).t).filter(Boolean), ok = ((t.es || {}).L || []).find(e => e.k === 'ok');
  return fiche(`${t.id}:${c.id}`, T.niv === 2 ? 1 : 0, nomme(T, c), [`${G[t.w].n} m'a écrit : « ${plainte(t.msg || T.msg(t.w), t.w)} »`, L('J\'ai demandé', court(Q, 4).join(' ')), L('J\'ai testé', court(g.T, 6).join(' ; ')), L('J\'ai écarté', H.join(' ; ')), L('Cause trouvée', fin(t.rep.c)), L('J\'ai transmis au fournisseur', ok && fin(ok.x)), L('Ce que j\'ai fait', fin(t.rep.a)), L('J\'ai vérifié', fin(t.rep.v)), L('J\'ai répondu à la personne', fin(t.rep.u))], g, [t.w, ...(((t.es || {}).L || []).some(e => e.a === 'alice') ? ['amorel'] : [])].filter(w => G[w]), d, moins(no.n, [...no.dem, ...no.res], t.am, t.seul));
}
function matinee(p, m, no, d) {
  if (no.n < 10) return null; const J = [...m.hors.j, ...m.T.flatMap(t => t.j || [])], g = gestes(p, J), s = Matin.S[m.s];
  return fiche(`${Matin.id}:${s.id}`, 0, 'Trois demandes en même temps, un matin', ['J\'ai reçu trois demandes presque en même temps, et j\'ai fixé leur ordre.', ...m.T.map(t => `- P${Matin.jugee(t)}, ${G[t.w].n}, « ${K.get(t.id).t} » : ${fin(t.rep.c)} ${fin(t.rep.a)}`), L('J\'ai testé', court(g.T, 6).join(' ; ')), L('Copies faites avant de changer', Object.keys(m.cop).join(', '))], g, uniq(m.T.map(t => t.w)), d, moins(no.n, no.L, Math.max(m.am, ...m.T.map(t => t.am)), m.seul));
}
function admin(p, a, no, d) {
  if (no.n < 10) return null; const g = gestes(p, a.hors.j), h = Matin.heure;
  if (a.g === 'incident') return fiche(`incident:${Admin.IN[a.s].id}`, 2, 'Rétablir le travail quand tout est arrêté', [`À ${h(a.h0)}, tout le monde a appelé en même temps. J'ai mesuré la gravité, prévenu, puis rétabli.`, ...a.com.map(c => `- ${h(c.h)}, message à tout le monde : ${fin(c.x)}`), L('J\'ai testé', court(g.T, 6).join(' ; ')), L('Cause et rétablissement', fin(a.rep.c)), L('Travail rétabli', `à ${h(a.re)}`), L('Pour que ça n\'arrive plus', fin(a.rep.a))], g, K.POSTES, d, moins(no.n, no.L, a.am, a.seul));
  const s = Admin.ch(a); return fiche(`changement:${s.id}`, 1, s.t, [`Alice Morel m'a demandé un changement, pour ${s.pourquoi}.`, L('Créneau choisi', Admin.CRENEAUX[a.cr][0]), L('Mon plan', a.or.map((i, n) => `${n + 1}. ${s.E[i]}`).join(' ; ')), L('Mon annonce', fin(a.rep.an)), L('Retour en arrière prévu', fin(a.rep.ra)), L('Copies faites', Object.keys(a.cop).join(', ')), L('J\'ai testé', court(g.T, 6).join(' ; ')), L('Résultat', a.re === 'fait' ? 'changement en place' : 'retour en arrière, changement reporté'), L('Compte rendu', fin(a.rep.c))], g, ['amorel'].filter(w => G[w]), d, moins(no.n, no.L, a.am, a.seul));
}
return { ticket, matinee, admin, TITRES };
})();
