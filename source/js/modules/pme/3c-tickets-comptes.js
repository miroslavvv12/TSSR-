/* =====================================================================
   Deux tickets de support côté Windows : une session qui ne s'ouvre plus, un dossier partagé où l'on ne peut plus travailler.
   Paul Girard est le seul à les poser : son poste, CLI-W11, est le seul Windows simulé en entier.
   Format d'un ticket : en tête de 3-tickets.js.
   ===================================================================== */
(() => {
const { compte, bloque, acces, prenom, DIT } = Tickets, W = WsNet, D = WsAD, R = WsDr, G = PME.GENS, DOS = PME.DOS, JOUR = 864e5, LEARN = 'https://learn.microsoft.com/';
const PG = 'pgirard', cli = p => W.net(p.A).cli, ouverte = p => { const j = cli(p).jet, o = compte(p, PG); return !!(j && o && j.i === o.i); };
/* Les mots de passe que Paul choisit quand Windows lui en demande un nouveau */
const NEUFS = ['Rabot-Chantier-27', 'Atelier.Valbrune.9', 'Copeaux+Sciure-5', 'Tenon&Mortaise-31'];
/* Paul ouvre sa session avec le mot de passe qu'il connaît. S'il doit le changer, il en choisit un : la documentation suit (p.mdp). */
function entre(p, t, mdp) {
  const o = compte(p, PG); let r = W.session(p.A, PG, mdp); if (r.k === 'must') { const av = o.pw; for (const n of NEUFS) { r = W.session(p.A, PG, mdp, n); if (r.ok) { p.mdp = n; if (t && t.x) { t.x.soi = 1; t.x.av = av; } return Object.assign({ neuf: 1 }, r); } } } if (r.ok) p.mdp = o.pw; return r;
}

/* ---------- « Je n'arrive plus à entrer » ---------- */
const perdu = (p, t) => Tickets.cause(t).id === 'oubli' && compte(p, PG) && compte(p, PG).pw === t.x.pw, sait = (p, t) => perdu(p, t) ? p.mdp : (compte(p, PG) || {}).pw || '';
/* Ce que Windows répond, sans laisser de trace : la question ne doit pas compter comme un essai de plus */
function ecran(p, t) { const o = compte(p, PG), av = o && JSON.stringify(o), r = entre(p, t, sait(p, t)); if (!r.ok && o) { for (const k in o) delete o[k]; Object.assign(o, JSON.parse(av)); } return r; }
const reinit = (p, t) => { const o = compte(p, PG); return !!o && (t.x.soi ? t.x.av : o.pw) !== t.x.pw; };
const avantQ = (t, n) => { const J = t.j || [], r = J.map(e => e.k).lastIndexOf('r'), m = J.findIndex((e, i) => i > r && e.k === 'm'); return J.slice(0, m < 0 ? J.length : m).some(e => e.k === 'q' && e.n === n); };
const TEC = /ad(user|account|object)|net user|paul girard|pgirard|fenêtre journaux|get-winevent/;
Tickets.ajoute({
  id: 'session', t: 'Je n\'arrive plus à entrer', min: 15, sav: 'diag',
  msg: () => 'Bonjour,\nJe n\'arrive plus à entrer ce matin. J\'ai la clôture du mois à finir. Pouvez-vous faire quelque chose ?\nPaul Girard, comptable\n(envoyé depuis le téléphone d\'une collègue)',
  dits: ['Bonjour,\nMon ordinateur ne veut pas de moi ce matin. Je n\'ai rien fait de spécial. Vous pouvez m\'aider ?\n(envoyé depuis le téléphone de Sonia)', 'Bonjour,\nMe voilà coincé dès le premier écran, et la clôture du mois m\'attend.\n(envoyé depuis le téléphone de Sonia)'],
  but: 'Tu sauras lire le message de Windows pour savoir ce qui bloque un compte, et réparer sans créer un risque.', pre: 'ouvrir un compte dans l\'annuaire (fenêtre Active Directory) ou le lire avec Get-ADUser.',
  notion: {
    p: ['« Je n\'arrive plus à entrer » peut vouloir dire cinq choses : mot de passe oublié, compte verrouillé, compte désactivé, compte expiré, ou poste qui ne joint plus le serveur. Windows affiche un message différent pour chacune : fais-le lire mot à mot.',
      'Avant de réinitialiser un mot de passe, vérifie à qui tu parles. Quelqu\'un qui se fait passer pour Paul dirait exactement la même chose.'],
    schema: 'CLI-W11\n  | nom + mot de passe\n  v\nSRV-DC1 regarde :\n  verrouillé ?\n  bon mot de passe ?\n  activé ?\n  pas expiré ?\n  -> session ouverte',
    mots: [['Compte verrouillé', 'bloqué après trop de mots de passe faux. Ici : 5. Le mot de passe n\'a pas changé.'], ['Compte désactivé', 'arrêté par un administrateur, souvent après un départ.'], ['Compte expiré', 'sa date de fin est passée. On en met une pour les contrats courts.'], ['Réinitialiser', 'donner un nouveau mot de passe sans connaître l\'ancien.'], ['Mot de passe provisoire', 'il ne sert qu\'une fois : à l\'ouverture, Windows oblige la personne à choisir le sien.']] },
  sources: [['Règles de verrouillage des comptes (Microsoft)', LEARN + 'windows/security/identity-protection/account-lockout-policy'], ['Unlock-ADAccount (Microsoft)', LEARN + 'powershell/module/activedirectory/unlock-adaccount'], ['Set-ADAccountPassword (Microsoft)', LEARN + 'powershell/module/activedirectory/set-adaccountpassword']], lu: '28/12/2026',
  tirage: 'Quatre causes possibles, un seul message vague. Le bon geste dépend du message que Windows affiche.',
  qui: () => [PG], cles: [0, 1],
  questions: [
    ['Que dit l\'écran, mot pour mot ?', (p, w, t) => { const r = ecran(p, t); return r.ok ? 'Ah, là, ma session s\'ouvre !' : `Je tape mon mot de passe, et l'écran dit : « ${r.m} »`; }],
    ['Je vous rappelle au numéro de l\'annuaire interne, pour vérifier que c\'est vous.', () => 'Oui, c\'est bien moi, à mon bureau. Bonne idée de vérifier.'],
    ['Depuis quand ?', () => 'Depuis ce matin. Vendredi soir, je suis entré sans souci.'],
    ['Avez-vous essayé plusieurs fois ?', () => 'Quelques fois, oui. J\'ai fait attention aux majuscules.'],
    ['Avez-vous changé de mot de passe récemment ?', () => 'Oui, la semaine dernière. Windows me l\'a demandé.'],
    ['Votre contrat ou votre service a-t-il changé ?', () => 'Je suis passé en CDI le mois dernier. Avant, j\'étais en CDD.']
  ],
  gestes: [['Redémarrer son poste', p => { W.cli.redemarre(p.A); return 'C\'est redémarré. Je suis devant l\'écran de connexion.'; }]],
  hyp: [
    { id: 'verrou', t: 'Son compte est verrouillé', te: TEC }, { id: 'inactif', t: 'Son compte est désactivé', te: TEC }, { id: 'expire', t: 'Son compte a expiré', te: TEC }, { id: 'mdp', t: 'Il n\'a plus le bon mot de passe', te: /ad(user|account)|net user|paul girard|pgirard|journaux|winevent/ },
    { id: 'reseau', t: 'Son poste ne joint plus le serveur', te: /ping|ipconfig|nslookup|test-|test vers|nltest/ }],
  essai: (p, t) => { const r = entre(p, t, sait(p, t)); return { ok: !!r.ok, z: r.k, x: !r.ok ? `J'ai réessayé, l'écran dit : « ${r.m} »` : r.neuf ? 'Ça y est, je suis entré. Windows m\'a fait choisir un nouveau mot de passe, c\'est fait. Merci !' : 'Ça y est, je suis entré. Merci !' }; },
  va: (p, t) => !bloque(p, PG) && !perdu(p, t),
  prudence: (p, t) => { if (!reinit(p, t)) return ''; const c = Tickets.cause(t).id; return !avantQ(t, 1) ? 'Tu as réinitialisé un mot de passe sans vérifier que c\'était bien Paul : quelqu\'un d\'autre aurait pu te le demander.' : !t.x.soi ? 'Paul garde le mot de passe que tu as choisi : vous êtes deux à le connaître. Coche « L\'utilisateur doit changer le mot de passe à la prochaine ouverture de session ».' : c !== 'oubli' ? 'Le mot de passe de Paul était bon : le réinitialiser ne servait à rien.' : ''; },
  veille: [['17 h 15', 'SRV-DC1 : comptes des anciens salariés passés en revue.'], ['17 h 50', 'SRV-DC1 : dates de fin des contrats courts mises à jour avec les RH.'], ['18 h 20', 'Rappel envoyé à tous : cinq mots de passe faux de suite bloquent le compte.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu as le message exact, et tu sais à qui tu parles.', a: () => ['« Entrer » où ? Que voit Paul à ce moment-là ?', 'Fais lire le message mot à mot : il donne presque la cause. Puis rappelle Paul à son numéro habituel, avant de toucher à son compte.', 'Pose les questions 1 et 2. « Verrouillé », « désactivé », « expiré » et « incorrect » sont quatre pannes différentes.'] },
    { t: 'Trouve ce qui bloque, répare, puis fais réessayer', ok: 'Paul a ouvert sa session.',
      a: (w, c) => ['Le compte est-il bloqué, arrêté, périmé, ou est-ce le mot de passe ?', 'Sur SRV-DC1, ouvre la fiche de Paul Girard (service Compta), onglet Compte. Ne change que ce qui est en cause.', `Sur SRV-DC1, en PowerShell :\nGet-ADUser pgirard -Properties LockedOut, Enabled, AccountExpirationDate : les trois états du compte d'un coup.\n\nIci, ${c.aide}`] },
    { t: 'Réponds à Paul', ok: 'Réponse envoyée.', a: () => ['Paul a perdu du temps et il est inquiet. Que lui dis-tu ?', 'Trois choses : il peut entrer, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence. N\'écris jamais un mot de passe dans un message.', 'Exemple : Bonjour, vous pouvez de nouveau ouvrir votre session. Votre compte était bloqué, vos fichiers n\'ont pas bougé. Si cela recommence, appelez-moi avant de réessayer.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['Si le même compte bloque encore la semaine prochaine, que voudra savoir ton collègue ?', 'La cause exacte, ce que tu as changé sur le compte, comment tu as vérifié. Jamais le mot de passe.', `Exemple : ${c.cause} ${c.fait} Vérifié : Paul a ouvert sa session sur CLI-W11.`] }
  ],
  reponse: [DIT[0], ['Sans mot technique', DIT[1][1]], DIT[2]], verif: ['Comment tu as vérifié', t => /session|entr|connect|ouvr|reessa/.test(t)], verifie: 'Paul a ouvert sa session sur CLI-W11.',
  C: [
    { id: 'verrou', f: 0, h: 'verrou', z: /^SRV-DC1 : comptes/, k: ['diag', 'sessions'], pose: p => { const o = compte(p, PG); for (let i = 0; i < 6 && !o.lock; i++) W.session(p.A, PG, 'bienvenue2026!'); return { pw: o.pw }; }, sol: p => D.op.unlock(p.A, compte(p, PG)),
      aide: 'le message dit « verrouillé » : cinq mots de passe faux de suite. Le mot de passe est bon, il ne faut pas le changer. Unlock-ADAccount pgirard, ou la case « Déverrouiller le compte » dans l\'onglet Compte.', cause: 'Le compte pgirard était verrouillé après cinq mots de passe faux.', fait: 'Compte déverrouillé, mot de passe inchangé.',
      pts: [['Le compte en cause', t => /compte|pgirard|paul/.test(t)], ['Ce qui n\'allait pas', t => /verrou|bloque|lock|cinq|5 /.test(t)]], act: t => /deverrou|debloqu|unlock/.test(t) },
    { id: 'desactive', f: 1, h: 'inactif', z: /^SRV-DC1 : comptes/, k: ['diag', 'sessions'], pose: p => { const o = compte(p, PG); o.en = 0; return { pw: o.pw }; }, sol: p => D.op.enable(p.A, compte(p, PG)),
      aide: 'le message dit « désactivé » : quelqu\'un a arrêté ce compte. La note de la veille parle d\'une revue des anciens salariés, et Paul travaille toujours ici. Enable-ADAccount pgirard, ou clic droit sur le compte, Activer le compte.', cause: 'Le compte pgirard avait été désactivé par erreur pendant la revue des anciens salariés.', fait: 'Compte réactivé.',
      pts: [['Le compte en cause', t => /compte|pgirard|paul/.test(t)], ['Ce qui n\'allait pas', t => /desactiv|disable|inacti/.test(t)]], act: t => /activ|enable/.test(t) },
    { id: 'expire', f: 2, h: 'expire', z: /^SRV-DC1 : comptes/, k: ['diag', 'sessions'], pose: p => { const o = compte(p, PG), d = new Date(D.now() - JOUR); d.setHours(0, 0, 0, 0); o.exp = +d; return { pw: o.pw }; }, sol: p => { compte(p, PG).exp = 0; },
      aide: 'le message dit « expiré » : la date de fin du compte est passée. Paul est maintenant en CDI, elle n\'a plus lieu d\'être. Clear-ADAccountExpiration pgirard, ou onglet Compte, « Date d\'expiration du compte » : Jamais.', cause: 'Le compte pgirard avait expiré : la date de fin de son CDD n\'avait pas été retirée à son passage en CDI.', fait: 'Date d\'expiration retirée.',
      pts: [['Le compte en cause', t => /compte|pgirard|paul/.test(t)], ['Ce qui n\'allait pas', t => /expir|date|perim|cdd|contrat/.test(t)]], act: t => /expir|date|retir|jamais|prolong|clear|supprim|enlev|chang/.test(t) },
    { id: 'oubli', f: 3, h: 'mdp', z: /^SRV-DC1 : comptes/, k: ['diag', 'sessions'], pose: p => { const o = compte(p, PG); o.pw = 'Varlope!Perdue-83'; o.bad = 0; return { pw: o.pw }; }, sol: p => { const o = compte(p, PG); D.op.pw(p.A, o, 'Provisoire-2026!'); D.op.must(p.A, o, 1); },
      aide: 'le message dit « incorrect », et le compte est en règle : ni verrouillé, ni désactivé, ni expiré. Paul a oublié le mot de passe choisi la semaine dernière. Rappelle-le d\'abord, puis Set-ADAccountPassword pgirard -Reset, et Set-ADUser pgirard -ChangePasswordAtLogon $true pour qu\'il choisisse le sien.', cause: 'Paul avait oublié son nouveau mot de passe. Son compte pgirard était en règle.', fait: 'Identité vérifiée par téléphone, mot de passe provisoire donné de vive voix, changement obligatoire à l\'ouverture.',
      pts: [['Le compte en cause', t => /compte|pgirard|paul/.test(t)], ['Ce qui n\'allait pas', t => /oubli|mot de passe|incorrect|perdu/.test(t)]], act: t => /reinit|provisoire|nouveau|chang|reset/.test(t) }
  ],
  bilan: {
    retenir: ['Le message de Windows donne la famille de panne. « Il dit quoi, exactement ? » est la question la plus utile.', 'Verrouillé n\'est pas oublié : déverrouille, ne change pas le mot de passe.', 'Vérifie l\'identité avant de réinitialiser. Le mot de passe provisoire se dit de vive voix et ne sert qu\'une fois.'],
    piege: 'Tout réinitialiser pour aller vite. Le compte reste désactivé ou expiré, et tu as en plus un mot de passe à redonner.',
    vrai: 'Un compte se rouvre souvent tout seul au bout d\'un délai, par exemple 30 minutes ; ce simulateur attend que tu le déverrouilles. S\'il se bloque sans cesse, on cherche un appareil qui garde l\'ancien mot de passe, comme un téléphone. Pour un compte désactivé, tu demanderais aux RH ou à Alice avant de le réactiver.' }
});

/* ---------- « Je ne peux plus travailler sur mes fichiers » ---------- */
const U = '\\\\srv-dc1\\Compta', FICHIER = 'Factures 2026.csv', dos = p => WsFs.trouve(p.A, DOS + 'Compta'), part = p => R.part(p.A, 'Compta'), sam = (p, s) => D.bySam(p.A, s);
/* Paul ouvre son dossier depuis sa session. Rend { ok, z, x } */
function travaille(p, t) {
  if (!ouverte(p)) { const r = entre(p, t, (compte(p, PG) || {}).pw || ''); if (!r.ok) return { ok: 0, z: r.k, x: `je n'arrive même plus à ouvrir ma session : « ${r.m} »` }; }
  const S = R.session(p.A), Z = R.lieu(S, U), f = `${U}\\${FICHIER}`, peut = g => R.F.peut(S, f, R.GESTES[g]);
  if (Z.w === 67) return { ok: 0, z: 'nom', x: 'j\'ouvre \\\\srv-dc1\\Compta, et Windows dit : « Nom de réseau introuvable »' }; if (Z.w && Z.w !== 5) return { ok: 0, z: 'chemin', x: 'j\'ouvre \\\\srv-dc1\\Compta, et Windows dit : « Le chemin réseau n\'a pas été trouvé »' };
  if (Z.w === 5 || !peut('lire')) return { ok: 0, z: 'refus', x: 'j\'ouvre \\\\srv-dc1\\Compta, et Windows dit : « Accès refusé »' }; if (!peut('ecrire')) return { ok: 0, z: 'ecrire', x: 'mes fichiers s\'ouvrent, mais quand j\'enregistre, Windows dit : « Accès refusé »' }; return { ok: 1, z: '', x: '' };
}
const sonia = p => part(p) && acces(p, 'spetit', 'Compta', 'ecrire');
/* Paul était déjà au travail : sa session garde les groupes de ce matin */
const matin = p => { R.sort(p.A); entre(p, null, compte(p, PG).pw); return { pw: compte(p, PG).pw }; };
Tickets.ajoute({
  id: 'dossier', t: 'Je ne peux plus travailler sur mes fichiers', min: 25, sav: 'diag',
  msg: () => 'Bonjour,\nJe ne peux plus travailler sur mes fichiers. Vendredi, tout allait bien. C\'est la clôture du mois, il me les faut aujourd\'hui.\nPaul Girard, comptable',
  dits: ['Bonjour,\nJe n\'arrive plus à avancer sur les dossiers de la compta. Vous avez changé quelque chose ?', 'Bonjour,\nVendredi, je travaillais normalement. Ce matin, c\'est non. Il me faut mes fichiers pour la clôture.'],
  but: 'Tu sauras dire pourquoi un accès est refusé : la personne, son groupe, le dossier ou le partage.', pre: 'lire les membres d\'un groupe et les droits d\'un dossier.',
  notion: {
    p: ['Pour ouvrir un fichier par le réseau, il faut passer deux portes : les autorisations du partage, puis les droits NTFS du dossier. La plus stricte des deux gagne.',
      'Dans cette entreprise, un droit ne se donne jamais à une personne. Paul est dans GG_Compta, GG_Compta est dans DL_Compta_M, et c\'est DL_Compta_M qui a le droit. Suis cette chaîne maillon par maillon.', 'Windows lit les groupes d\'une personne quand elle ouvre sa session. Après un changement de groupe, il faut fermer la session et la rouvrir.'],
    schema: 'Paul\n  | membre de\n  v\nGG_Compta\n  | membre de\n  v\nDL_Compta_M\n  | a le droit sur\n  v\nle partage Compta\n  + le dossier (NTFS)',
    mots: [['Partage', 'un dossier du serveur ouvert au réseau, sous un nom : \\\\srv-dc1\\Compta.'], ['Droits NTFS', 'la liste, posée sur le dossier, de qui peut faire quoi.'], ['Refuser', 'une ligne qui interdit. Elle passe avant les autorisations posées au même endroit.'], ['AGDLP', 'l\'ordre à respecter : la personne, son groupe global, le groupe de domaine local, puis le droit.'], ['Jeton', 'la liste des groupes que Windows garde pour toute la durée d\'une session.']] },
  sources: [['Accès refusé à un partage (Microsoft)', LEARN + 'troubleshoot/windows-client/networking/access-denied-access-smb-file-share'], ['Groupes relus à l\'ouverture de session (Microsoft)', LEARN + 'troubleshoot/windows-client/group-policy/group-membership-changes-not-updating-over-some-vpn-connections'], ['icacls (Microsoft)', LEARN + 'windows-server/administration/windows-commands/icacls']], lu: '28/12/2026',
  tirage: 'Quatre causes possibles, sur trois maillons : le groupe, le dossier, le partage.',
  qui: () => [PG], cles: [0, 2],
  questions: [
    ['Que faites-vous, et quel message voyez-vous ?', (p, w, t) => { const r = travaille(p, t); return r.ok ? 'J\'ouvre le dossier Compta… et là, tout marche !' : `Alors, ${r.x}.`; }],
    ['Depuis quand ?', () => 'Depuis ce matin. Vendredi soir, j\'ai enregistré sans problème.'],
    ['Vos collègues de la compta ont-ils le même problème ?', p => sonia(p) ? 'Non. Sonia travaille dedans en ce moment, sans souci.' : 'Oui, Sonia dit la même chose que moi.'],
    ['Et le dossier Commun, il s\'ouvre ?', p => { if (!ouverte(p)) return 'Je n\'ai pas de session ouverte, je ne peux pas le dire.'; const S = R.session(p.A); return R.F.peut(S, '\\\\srv-dc1\\Commun\\Planning des chantiers.txt', R.GESTES.ecrire) ? 'Oui, Commun s\'ouvre, et j\'y enregistre normalement.' : 'Non, Commun ne marche pas non plus.'; }],
    ['Votre travail a-t-il changé récemment ?', () => 'J\'ai aidé les RH pendant deux semaines. Depuis lundi, je suis de retour à la compta.'],
    ['Avez-vous redémarré votre poste ?', () => 'Oui, ce matin, en arrivant.']
  ],
  gestes: [['Fermer sa session, puis la rouvrir', (p, t) => { R.sort(p.A); const r = entre(p, t, (compte(p, PG) || {}).pw || ''); return r.ok ? 'C\'est fait, ma session est rouverte.' : `Je ne peux plus la rouvrir : « ${r.m} »`; }]],
  hyp: [
    { id: 'groupe', t: 'Paul n\'est plus dans le bon groupe', te: /adgroup|adprincipal|whoami \/groups|net (user|group)|propriétés de (paul|gg_compta|dl_compta)|memberof/ }, { id: 'ntfs', t: 'Les droits du dossier ont changé', te: /icacls|get-acl|fenêtre (paramètres|autorisations|propriétés de compta)/ },
    { id: 'partage', t: 'Le partage a disparu ou s\'est fermé', te: /smbshare|net (share|view)|fenêtre (fichiers|partages|autorisations|explorateur)|(dir|ls|get-childitem) \\\\|partage/ }, { id: 'compte', t: 'Son compte est bloqué', te: /aduser|search-adaccount|net user|paul girard/ }, { id: 'reseau', t: 'Son poste ne joint plus le serveur', te: /ping|test-|nslookup|ipconfig|test vers/ }],
  essai: (p, t) => { const r = travaille(p, t); return { ok: !!r.ok, z: r.z, x: r.ok ? 'Ça y est, j\'ouvre mes fichiers et j\'enregistre. Merci !' : `J'ai réessayé : ${r.x}.` }; }, va: (p, t) => !!travaille(p, t).ok,
  veille: [['17 h 30', 'SRV-DC1 : membres des groupes relus, service par service.'], ['18 h', 'SRV-DC1 : autorisations des dossiers partagés vérifiées.'], ['18 h 40', 'SRV-DC1 : liste des partages nettoyée.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais ce qui est refusé, et à qui.', a: () => ['Paul est-il seul touché ? Tout est-il refusé, ou seulement l\'enregistrement ?', 'Demande le message exact, puis si ses collègues travaillent dans le même dossier. Un seul touché : regarde la personne et ses groupes. Tout le service : regarde le partage et le dossier.', 'Pose les questions 1, 3 et 4. « Accès refusé » : la porte est là, mais fermée. « Introuvable » : il n\'y a plus de porte.'] },
    { t: 'Trouve le maillon cassé, répare, puis fais réessayer', ok: 'Paul travaille de nouveau dans son dossier.',
      a: (w, c) => ['Paul, son groupe, le dossier, le partage : quel maillon ne correspond plus à la documentation ?', 'Vérifie dans l\'ordre, sur SRV-DC1. 1 : le partage existe-t-il, avec quelles autorisations ? 2 : que disent les droits du dossier ? 3 : Paul est-il bien dans GG_Compta ?', `Sur SRV-DC1, en PowerShell :\nGet-SmbShareAccess Compta : les autorisations du partage.\nicacls C:\\Partages\\Compta : les droits du dossier.\nGet-ADGroupMember GG_Compta : les personnes du groupe.\n\nIci, ${c.aide}`] },
    { t: 'Réponds à Paul', ok: 'Réponse envoyée.', a: () => ['Paul a peur d\'avoir perdu ses fichiers. Que lui dis-tu d\'abord ?', 'Trois choses : ses fichiers sont là et il peut travailler, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence.', 'Exemple : Bonjour, vous pouvez de nouveau travailler sur vos fichiers, rien n\'a été perdu. Votre accès au dossier avait été retiré par erreur. Si cela recommence, prévenez-moi.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['Dans six mois, quelqu\'un demandera « qui a changé ce droit, et pourquoi ? ». Que doit-il trouver ?', 'La cause exacte (quel groupe, quel dossier, quel partage), ce que tu as changé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : Paul ouvre et enregistre un fichier, Nadia (RH) n'entre pas.`] }
  ],
  reponse: DIT, verif: ['Comment tu as vérifié', t => /ouvr|enregistr|acced|acces|travaill|reessa|ecri/.test(t)], verifie: 'Paul ouvre et enregistre un fichier. Les autres services n\'entrent toujours pas.',
  C: [
    { id: 'groupe', f: 0, h: 'groupe', z: /^SRV-DC1 : comptes/, k: ['diag', 'groupes'], pose: p => { const g = sam(p, 'GG_Compta'); g.m = g.m.filter(i => i !== compte(p, PG).i); return matin(p); }, sol: p => { D.op.join(p.A, sam(p, 'GG_Compta'), compte(p, PG)); R.sort(p.A); entre(p, null, compte(p, PG).pw); },
      aide: 'Sonia travaille, Paul non : le partage et le dossier sont bons. Paul n\'est plus dans GG_Compta. Add-ADGroupMember GG_Compta -Members pgirard. Puis demande-lui de fermer sa session et de la rouvrir : ses groupes ne sont relus qu\'à ce moment-là.', cause: 'Paul avait été retiré du groupe GG_Compta : il n\'avait plus aucun droit sur le dossier Compta.', fait: 'Paul remis dans GG_Compta, session fermée puis rouverte.',
      pts: [['Le groupe en cause', t => /gg_?-?\s?compta|groupe/.test(t)], ['Ce qui n\'allait pas', t => /retir|plus (dans|membre)|manqu|absent|enlev|sorti|pas (dans|membre)/.test(t)]], act: t => /ajout|remis|add|membre|groupe/.test(t) },
    { id: 'refus', f: 1, h: 'ntfs', z: /^SRV-DC1 : dossiers/, k: ['diag', 'ntfs'], pose: p => { R.droits.donne(p.A, dos(p), compte(p, PG).i, R.MODIF, { t: 'D' }); return matin(p); }, sol: p => { R.droits.retire(p.A, dos(p), compte(p, PG).i, { t: 'D' }); },
      aide: 'Sonia travaille, Paul non, et il est bien dans GG_Compta. Le dossier porte une ligne « Refuser » à son nom, et un refus passe avant une autorisation. Retire-la : icacls C:\\Partages\\Compta /remove:d TSSR\\pgirard, ou Propriétés du dossier, onglet Sécurité.', cause: 'Une ligne « Refuser » au nom de Paul avait été posée sur C:\\Partages\\Compta. Elle passait avant le droit de son groupe.', fait: 'Ligne « Refuser » retirée du dossier.',
      pts: [['Le dossier en cause', t => /dossier|compta|ntfs|securite/.test(t)], ['Ce qui n\'allait pas', t => /refus|deny|interdi|bloqu/.test(t)]], act: t => /retir|enlev|supprim|remove|corrig/.test(t) },
    { id: 'partage', f: 2, h: 'partage', z: /^SRV-DC1 : partages/, k: ['diag', 'partage'], pose: p => { R.partage.retire(p.A, part(p)); return matin(p); }, sol: p => { R.partage.cree(p.A, { n: 'Compta', c: DOS + 'Compta', a: [{ q: sam(p, 'DL_Compta_M').i, t: 'A', r: 'C' }, { q: 544, t: 'A', r: 'F' }] }); },
      aide: 'tout le service est touché, et Windows dit « introuvable » : le partage Compta n\'existe plus. Le dossier et les fichiers sont toujours là. Recrée-le comme dans la documentation : New-SmbShare -Name Compta -Path C:\\Partages\\Compta -ChangeAccess TSSR\\DL_Compta_M -FullAccess Administrateurs.', cause: 'Le partage Compta avait été supprimé de SRV-DC1. Le dossier et les fichiers étaient intacts.', fait: 'Partage recréé sur C:\\Partages\\Compta : Modification pour DL_Compta_M, Contrôle total pour Administrateurs.',
      pts: [['Le partage en cause', t => /partage|smb|srv-?dc1/.test(t)], ['Ce qui n\'allait pas', t => /supprim|disparu|absent|n'exist|retir|efface|plus/.test(t)]], act: t => /recre|cree|remis|partag|new-/.test(t) },
    { id: 'lecture', f: 2, h: 'partage', z: /^SRV-DC1 : partages/, k: ['diag', 'partage'], pose: p => { R.partage.accorde(p.A, part(p), sam(p, 'DL_Compta_M').i, 'R'); return matin(p); }, sol: p => { R.partage.accorde(p.A, part(p), sam(p, 'DL_Compta_M').i, 'C'); },
      aide: 'tout le service peut lire, mais plus enregistrer. Le dossier donne bien Modification, le partage non : DL_Compta_M n\'y a que Lecture, et la porte la plus stricte gagne. Grant-SmbShareAccess Compta -AccountName TSSR\\DL_Compta_M -AccessRight Change -Force.', cause: 'Sur le partage Compta, DL_Compta_M n\'avait plus que Lecture au lieu de Modification : le service pouvait lire, pas enregistrer.', fait: 'Autorisation du partage remise à Modification pour DL_Compta_M.',
      pts: [['Le partage en cause', t => /partage|smb|dl_/.test(t)], ['Ce qui n\'allait pas', t => /lecture|lire|enregistr|ecri|read/.test(t)]], act: t => /modif|change|remis|corrig|ecri/.test(t) }
  ],
  bilan: {
    retenir: ['« Est-ce que ta collègue y arrive ? » coupe le problème en deux : la personne et ses groupes, ou le dossier et son partage.', 'Par le réseau, il faut passer le partage et le NTFS. Le plus strict des deux gagne.', 'Un groupe changé n\'agit qu\'à la prochaine ouverture de session.'],
    piege: 'Donner le droit directement à Paul, ou à « Tout le monde », pour que ça marche tout de suite. Le dossier contient des salaires, et dans un an personne ne saura pourquoi cette ligne est là.',
    vrai: 'Tu ferais confirmer par le responsable du dossier que Paul doit y entrer, et tu garderais cette réponse avec le ticket. Selon les réglages, le journal de sécurité du serveur dirait aussi qui a changé le droit.' }
});
})();
