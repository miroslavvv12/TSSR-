/* =====================================================================
   Les demandes du bloc 1, « Exploiter des équipements et assurer le support » : postes neufs, dépannage d'un poste, message au personnel, départ d'une personne, inventaire.
   Même format que 2-demandes.js, où sont aussi l'arrivée d'une personne, les adresses et la panne. Aucun DOM ici.
   ===================================================================== */
(() => {
const S = Societe, G = Demandes, C = CiscoSim, W = WsNet, D = WsAD, nm = S.noms, { part, nu, dev, chemin, sauve, compte, groupe, court, port, lie } = G, SV = WsEx.services, n2 = C.n2ip, i2 = C.ip2n;
const poste = P => W.poste(P.A), RDP = 'RemoteDesktop-UserMode-In-TCP';

/* Le poste de la première personne : quelque chose n'y marche plus */
S.AVANT[1] = (p, v) => {
  const A = poste(p), arret = k => SV.regle(A, k, { r: 0, m: 'Disabled' }); WsPf.M(A).rdp = 1; for (const x of ['TCP', 'UDP']) WsPf.change(A, WsPf.trouve(A, `RemoteDesktop-UserMode-In-${x}`), { on: 1 });
  if (v.dp === 'spouleur') arret('Spooler'); if (v.dp === 'service') arret('TermService'); if (v.dp === 'regle') WsPf.change(A, WsPf.trouve(A, RDP), { on: 0 });
};

/* ---------- Deux postes neufs ---------- */
const deux = o => [nm(o.v).n1, nm(o.v).n2], bail = d => !!d && !!d.dhcp && d.ip != null && !/^169\.254/.test(n2(d.ip));
const fixe = o => { const d = o.P.N.devs[nm(o.v).n2], b = o.v.b; if (!d || d.ip == null) return ['aucune adresse', 'aucun masque', 'aucune passerelle', 'aucun DNS'];
  return [!d.dhcp && d.ip === i2(`${b}.${o.v.ec}`) ? '' : d.dhcp ? 'il reçoit son adresse du DHCP, elle peut changer' : `adresse ${n2(d.ip)} au lieu de ${b}.${o.v.ec}`, d.mask === i2('255.255.255.0') ? '' : `masque ${n2(d.mask)}`, d.gw === i2(b + '.254') ? '' : d.gw == null ? 'pas de passerelle' : `passerelle ${n2(d.gw)}`, d.dns === i2(b + '.10') ? '' : d.dns == null ? 'pas de DNS' : `DNS ${n2(d.dns)}`]; };
const POSTES = { id: 'postes', t: 'Mettre en service deux postes neufs', l: 'Plan du réseau',
  dem: v => [`${nm(v).n1} et ${nm(v).n2} sortent du carton. Ils sont branchés sur ${nm(v).s2}, ports Fa0/${v.pa} et Fa0/${v.pb}, mais ces prises n'ont jamais été réglées. Mets les deux postes dans le réseau des bureaux.`,
    `${nm(v).n1} attend une nouvelle personne : il reçoit son adresse de SRV-DC1, comme les autres postes.`, `${nm(v).n2} sera l'écran de l'accueil. Il garde toujours la même adresse : ${v.b}.${v.ec}. Son DNS est SRV-DC1.`, 'Tes réglages doivent rester après une coupure de courant.'],
  q: [
    { n: 'Les deux prises sont dans le VLAN des bureaux', p: 4, s: 'vlan', f: o => part(deux(o).map(x => { const i = dev(o, 's2').ifs[port(o.P, nm(o.v).s2, x)]; return i && i.mode === 'access' && i.vlan === o.v.vb && !i.shut; })), d: o => deux(o).map(x => { const p = port(o.P, nm(o.v).s2, x), i = dev(o, 's2').ifs[p]; return !i ? `${x} n'est plus branché sur ${nm(o.v).s2}.` : i.shut ? `Le port ${court(p)} est éteint.` : i.vlan !== o.v.vb ? `Le port ${court(p)} de ${x} est dans le VLAN ${i.vlan}, et les bureaux sont dans le ${o.v.vb}.` : i.mode !== 'access' ? `Le port ${court(p)} n'est pas fixé en mode access.` : ''; }).filter(Boolean).join(' ') },
    { n: v => `${nm(v).n1} reçoit son adresse de SRV-DC1`, p: 4, s: 'dhcp', f: o => bail(o.P.N.devs[nm(o.v).n1]) ? 1 : 0, d: o => { const d = o.P.N.devs[nm(o.v).n1]; return !d.dhcp ? d.ip == null ? `${d.id} n'a aucune adresse.` : `${d.id} a une adresse écrite à la main : ${n2(d.ip)}.` : `${d.id} demande une adresse, mais SRV-DC1 ne lui répond pas. Regarde la prise, puis ipconfig /renew.`; } },
    { n: v => `${nm(v).n2} a l'adresse demandée, avec tous ses réglages`, p: 4, s: 'ip', f: o => part(fixe(o).map(x => !x)), d: o => `${nm(o.v).n2} : ${fixe(o).filter(Boolean).join(', ')}.` },
    { n: 'Les deux postes joignent le DNS et l\'intranet', p: 4, s: 'diag', f: o => part(deux(o).map(x => chemin(o, x))), d: o => `Ça ne passe pas depuis ${lie(deux(o).filter(x => !chemin(o, x)))}. Teste dans l'ordre : la passerelle, SRV-DC1, un nom, puis la page.` },
    { n: 'Le switch garde ces réglages après une coupure', p: 2, s: 'ios', si: o => deux(o).some(x => (dev(o, 's2').ifs[port(o.P, nm(o.v).s2, x)] || {}).vlan === o.v.vb), f: o => sauve(dev(o, 's2')) ? 1 : 0, d: o => sauve(dev(o, 's2')) ? '' : `La configuration de ${nm(o.v).s2} n'est pas enregistrée.` }],
  rep: v => [[nm(v).s2, [`interface range f0/${v.pa}, f0/${v.pb}`, 'switchport mode access', `switchport access vlan ${v.vb}`, 'exit']], [nm(v).n1, ['IP : automatique (DHCP)', 'ipconfig /renew']], [nm(v).n2, [`IP : ${v.b}.${v.ec}`, 'Masque : 255.255.255.0', `Passerelle : ${v.b}.254`, `DNS : ${v.b}.10`]]],
  piege: 'Une prise de switch neuve est dans le VLAN 1. Le poste s\'allume, le voyant est vert, et pourtant personne ne lui répond.' };

/* ---------- Un poste qui ne marche plus ---------- */
const DEP = {
  spouleur: { c: 'Sur CLI-W11, le service Spouleur d\'impression (Spooler) était arrêté, et désactivé au démarrage.', m: /spool|spoul|service|impression/, k: 'windows', marche: o => !!SV.lu(poste(o.P), 'Spooler').r, dure: o => SV.lu(poste(o.P), 'Spooler').m === 'Automatic', non: 'Le poste ne peut toujours pas imprimer.', reste: 'Le service ne démarre pas tout seul avec le poste : la panne reviendra demain matin.', rep: ['Set-Service Spooler -StartupType Automatic', 'Start-Service Spooler'] },
  service: { c: 'Sur CLI-W11, le service Bureau à distance (TermService) était arrêté, et désactivé au démarrage.', m: /termservice|service|bureau a distance/, k: 'windows', marche: o => distance(o), dure: o => SV.lu(poste(o.P), 'TermService').m !== 'Disabled', non: 'PC-ADMIN ne peut toujours pas prendre la main sur CLI-W11.', reste: 'Le service est encore désactivé au démarrage : la panne reviendra demain matin.', rep: ['Set-Service TermService -StartupType Automatic', 'Start-Service TermService'] },
  regle: { c: 'Le pare-feu de CLI-W11 n\'acceptait plus le Bureau à distance : la règle du port 3389 était désactivée.', m: /pare-?feu|regle|3389|filtr/, k: 'parefeu', marche: o => distance(o), dure: o => ['Domain', 'Private', 'Public'].every(k => pfOn(o, k)), non: 'PC-ADMIN ne peut toujours pas prendre la main sur CLI-W11.', reste: 'Le pare-feu du poste est coupé, au moins en partie. On ouvre une porte, on n\'enlève pas le mur.', rep: ['Enable-NetFirewallRule -Name RemoteDesktop-UserMode-In-TCP'] }
};
const distance = o => { const ip = o.P.N.devs['CLI-W11'].ip; return ip != null && Pont.va('PC-ADMIN', n2(ip), { proto: 'tcp', dport: 3389 }).ok; }, pfOn = (o, k) => (p => !p || p.on !== 0 && p.on !== false)(WsPf.profil(poste(o.P), k));
const DEPANNE = { id: 'depanne', t: 'Dépanner le poste d\'une personne', l: 'CLI-W11', texte: { l: 'Ce que tu écris dans le ticket', ph: 'La cause, ce que tu as changé, comment tu as vérifié.' },
  dem: v => { const g = v.gens[0]; return [v.dp === 'spouleur' ? `${g.p} ${g.n} (service ${g.s}) écrit : « Quand j'imprime, rien ne sort et rien ne s'affiche. Mes collègues impriment sans problème sur la même imprimante. » Son poste est CLI-W11.` : `Depuis PC-ADMIN, tu dépannes les postes avec le Bureau à distance (TCP, port 3389). Depuis hier, tu ne peux plus prendre la main sur CLI-W11, le poste de ${g.p} ${g.n}. Sur les autres postes, ça marche.`, 'Trouve la cause, et répare pour que ça dure.', 'Écris le ticket : la cause, ce que tu as changé, comment tu as vérifié.']; },
  q: [
    { n: v => v.dp === 'spouleur' ? 'Le poste peut de nouveau imprimer' : 'PC-ADMIN peut de nouveau prendre la main', p: 5, s: 'diag', f: o => DEP[o.v.dp].marche(o) ? 1 : 0, d: o => DEP[o.v.dp].non },
    { n: 'La réparation est propre, et tient après un redémarrage', p: 3, s: v => DEP[v.dp].k, si: o => DEP[o.v.dp].marche(o), f: o => DEP[o.v.dp].dure(o) ? 1 : 0, d: o => DEP[o.v.dp].marche(o) ? DEP[o.v.dp].reste : 'La panne n\'est pas réparée.' },
    { n: 'Le ticket dit la cause', p: 2, s: 'tickets', f: o => DEP[o.v.dp].m.test(nu(o.t)) && nu(o.t).length > 30 ? 1 : 0, d: o => nu(o.t).length > 30 ? 'On ne trouve pas la cause dans ton texte. La correction cherche des mots : si tu l\'as dit autrement, compte ces points toi-même.' : 'Pas de ticket, ou trop court.' }],
  rep: v => [['CLI-W11', DEP[v.dp].rep]], cause: v => DEP[v.dp].c, piege: 'Relancer un service suffit pour aujourd\'hui. S\'il est désactivé au démarrage, la même personne rappelle demain : regarde toujours son type de démarrage.' };

/* ---------- Un message au personnel ---------- */
const TECH = /\b(srv-?\w+|nginx|vlan|dns|dhcp|port|switch|debian|linux|reboot|maj|patch|http\w*|adresse ip)\b/, long = o => nu(o.t).length > 80, HEURE = h => new RegExp(`\\b0?${h}\\s?(h|:|heure)`);
const ANNONCE = { id: 'annonce', t: 'Prévenir le personnel d\'une coupure', l: 'Un message à écrire', texte: { l: 'Ton message au personnel', ph: 'Bonjour, …' },
  dem: v => [`${v.an.j[0].toUpperCase() + v.an.j.slice(1)} matin, de ${v.an.h} h à ${v.an.f} h, SRV-WEB sera arrêté pour être mis à jour. L'intranet ne s'ouvrira pas. Internet, les messages et les dossiers partagés continuent de marcher.`, 'Écris le message que tout le personnel recevra. La plupart des gens ne connaissent rien à l\'informatique.'],
  q: [
    { n: 'Le jour, l\'heure de début et l\'heure de fin', p: 3, s: 'accueil', si: long, f: o => { const t = nu(o.t), a = o.v.an; return part([t.includes(a.j), HEURE(a.h).test(t), HEURE(a.f).test(t)]); }, d: o => long(o) ? `Il manque quelque chose parmi : ${o.v.an.j}, ${o.v.an.h} h, ${o.v.an.f} h.` : 'Pas de message, ou trop court.' },
    { n: 'Ce qui s\'arrête, et ce qui continue de marcher', p: 3, s: 'accueil', si: long, f: o => { const t = nu(o.t); return part([/intranet/.test(t), /(internet|messag|courriel|mail|dossier|fichier|partage|le reste|autres?)[^.]{0,80}(march|fonctionn|disponib|normal|accessib|reste|continu|pas (touch|concern))|(march|fonctionn|disponib|continu|accessib)[^.]{0,80}(internet|messag|courriel|mail|dossier|fichier|partage|le reste)/.test(t)]); }, d: o => long(o) ? 'Dis que l\'intranet ne s\'ouvrira pas, et aussi ce qui continue de marcher : sinon tout le monde s\'arrête de travailler.' : 'Pas de message, ou trop court.' },
    { n: 'Ce que chacun doit faire, et qui appeler', p: 2, s: 'accueil', si: long, f: o => { const t = nu(o.t); return part([/avant|pensez|enregistr|imprim|copi|prevo|telecharg|notez|evit|pendant|rien a faire|aucune action/.test(t), /contact|appel|question|probleme|informatique|repond|poste \d|ecri(vez|re)/.test(t)]); }, d: o => long(o) ? 'Dis quoi faire avant la coupure (noter ce dont on aura besoin), et qui appeler en cas de problème.' : 'Pas de message, ou trop court.' },
    { n: 'Des mots que tout le monde comprend', p: 2, s: 'collab', si: long, f: o => TECH.test(nu(o.t)) ? 0 : 1, d: o => long(o) ? `Un mot de métier est resté : « ${(TECH.exec(nu(o.t)) || [''])[0]} ». Le personnel connaît l'intranet, pas le serveur.` : 'Pas de message, ou trop court.' }],
  rep: v => [['Un message possible', [`Bonjour,`, `${v.an.j[0].toUpperCase() + v.an.j.slice(1)} matin, de ${v.an.h} h à ${v.an.f} h, l'intranet ne s'ouvrira pas : nous le mettons à jour.`, 'Internet, vos messages et vos dossiers partagés continuent de fonctionner.', 'Pensez à noter avant ce dont vous aurez besoin.', 'Une question ? Contactez le service informatique.']]],
  piege: 'Un message utile répond à trois questions : quand, qu\'est-ce que ça change pour moi, et qui j\'appelle. Le nom du serveur n\'intéresse personne.' };

/* ---------- Un départ ---------- */
const qui = v => v.gens[v.part], DEPS = `OU=Departs,${D.ROOT}`;
const DEPART = { id: 'depart', t: 'Traiter le départ d\'une personne', l: 'SRV-DC1',
  dem: v => { const g = qui(v); return [`${g.p} ${g.n}, du service ${g.s}, quitte l'entreprise ce soir. Son compte, ${g.sam}, ne doit plus pouvoir ouvrir de session.`, 'Son responsable a encore besoin de ses fichiers : ne supprime pas le compte.', 'Retire-lui les accès de son service.', 'Range son compte dans une unité d\'organisation « Departs », à la racine du domaine. Elle n\'existe pas encore.']; },
  q: [
    { n: 'Le compte existe toujours, et il est désactivé', p: 4, s: 'annuaire', f: o => { const u = compte(o, qui(o.v).sam); return u && !u.en ? 1 : 0; }, d: o => compte(o, qui(o.v).sam) ? 'Le compte est encore actif : la personne peut ouvrir sa session.' : 'Le compte a été supprimé. Même recréé avec le même nom, il ne retrouvera pas ses droits.' },
    { n: 'Il n\'a plus les accès du service', p: 3, s: 'groupes', f: o => { const u = compte(o, qui(o.v).sam), g = groupe(o, 'GG_' + qui(o.v).s); return u && g && !(g.m || []).includes(u.i) ? 1 : 0; }, d: o => compte(o, qui(o.v).sam) ? groupe(o, 'GG_' + qui(o.v).s) ? `Il est toujours membre de GG_${qui(o.v).s}.` : `Le groupe GG_${qui(o.v).s} n'existe plus : ses collègues ont perdu leurs accès.` : 'Plus de compte.' },
    { n: 'Il est rangé dans l\'OU Departs', p: 2, s: 'annuaire', f: o => { const u = compte(o, qui(o.v).sam); return u && nu(D.dn(o.P.A, o.P.A.o[u.p])) === nu(DEPS).replace('départs', 'departs') ? 1 : 0; }, d: o => { const u = compte(o, qui(o.v).sam); return u ? `Il est dans ${D.dn(o.P.A, o.P.A.o[u.p])}.` : 'Plus de compte.'; } }],
  rep: v => { const g = qui(v); return [['SRV-DC1', [`Disable-ADAccount -Identity ${g.sam}`, `Remove-ADGroupMember -Identity GG_${g.s} -Members ${g.sam} -Confirm:$false`, `New-ADOrganizationalUnit -Name Departs -Path "${D.ROOT}"`, `Get-ADUser ${g.sam} | Move-ADObject -TargetPath "${DEPS}"`]]]; },
  piege: 'Désactiver, puis attendre avant de supprimer. Un compte supprimé emporte son identifiant (SID) : tous les droits posés pour lui sont perdus.' };

/* ---------- L'inventaire ---------- */
const FIC = 'C:\\Partages\\Parc\\inventaire.csv', liste = v => ['CLI-W11', 'PC-ADMIN', nm(v).a, nm(v).n1, nm(v).n2], hexa = s => nu(s).replace(/[-:.\s]/g, '');
const prise = (P, v, x) => { for (const s of [nm(v).s1, nm(v).s2]) { const p = port(P, s, x); if (p) return [s, court(p)]; } return ['', '']; };
const lignes = o => { if (o.inv) return o.inv; const f = WsFs.trouve(o.P.A, FIC), t = f && !f.d ? String(f.c || '').split(/\r?\n/).filter(x => x.trim()) : null; return o.inv = t && liste(o.v).map(x => t.find(l => new RegExp(`(^|[^\\w-])${nu(x)}([^\\w-]|$)`).test(nu(l))) || ''); };
const juste = { ip: (o, x, l) => { const d = o.P.N.devs[x]; return d.ip != null && !/^169\.254/.test(n2(d.ip)) && new RegExp(`(^|[^\\d.])${n2(d.ip).replace(/\./g, '\\.')}([^\\d.]|$)`).test(l); }, mac: (o, x, l) => l.split(/[;,\t"]/).some(c => hexa(c) === hexa(o.P.N.devs[x].mac)), prise: (o, x, l) => { const [s, p] = prise(o.P, o.v, x), n = p.split('/')[1]; return !!n && nu(l).includes(nu(s)) && new RegExp(`(^|[^\\w])(fa|f|fastethernet)\\s?0/${n}(\\D|$)`).test(nu(l)); } };
const col = k => o => { const L = lignes(o); return L ? part(liste(o.v).map((x, i) => L[i] && juste[k](o, x, L[i]))) : 0; }, manque = (k, dit) => o => { const L = lignes(o); return !L ? `Le fichier ${FIC} n'existe pas.` : `${dit} : à revoir pour ${lie(liste(o.v).filter((x, i) => !(L[i] && juste[k](o, x, L[i]))))}.`; };
const INVENTAIRE = { id: 'inventaire', t: 'Mettre l\'inventaire à jour', l: 'SRV-DC1, avec le plan du réseau',
  dem: v => [`L'inventaire du parc a été perdu. Refais-le pour les cinq postes : ${lie(liste(v))}.`, `Fichier : ${FIC}, sur SRV-DC1. Une ligne par poste, avec quatre colonnes séparées par un point-virgule : Nom;Adresse IP;Adresse MAC;Prise.`, `La prise s'écrit avec le switch, par exemple « ${nm(v).s1} Fa0/12 ».`, 'Les adresses sont celles de la fin de ton intervention : garde ce travail pour la fin.'],
  q: [
    { n: 'Le fichier existe, avec une ligne par poste', p: 3, s: 'parc', f: o => { const L = lignes(o); return L ? part(L) : 0; }, d: o => { const L = lignes(o); return L ? `Il manque ${lie(liste(o.v).filter((_, i) => !L[i]))}.` : `Le fichier ${FIC} n'existe pas.`; } },
    { n: 'Les adresses IP sont celles des postes', p: 3, s: 'ip', f: col('ip'), d: manque('ip', 'Adresse IP') },
    { n: 'Les adresses MAC sont justes', p: 3, s: 'parc', f: col('mac'), d: manque('mac', 'Adresse MAC, lue avec ipconfig /all') },
    { n: 'Chaque prise est la bonne', p: 3, s: 'parc', f: col('prise'), d: manque('prise', 'Prise du switch') }],
  rep: (v, P) => { const L = liste(v).map(x => { const d = P ? P.N.devs[x] : {}, [s, p] = P ? prise(P, v, x) : ['', '']; return `${x};${d.ip == null ? '(son adresse)' : n2(d.ip)};${W.mac(d.mac || C.macOf(x))};${s} ${p}`; }); return [['SRV-DC1', ['New-Item C:\\Partages\\Parc -ItemType Directory -Force', `'Nom;Adresse IP;Adresse MAC;Prise' | Set-Content ${FIC}`, ...L.map(l => `'${l}' | Add-Content ${FIC}`)]]]; },
  piege: 'Une adresse reçue du DHCP peut changer, une adresse MAC non. C\'est la MAC qui permet de retrouver un poste dans l\'inventaire, puis sa prise avec « show mac address-table ».' };

Object.assign(G.TOUT, { postes: POSTES, depanne: DEPANNE, annonce: ANNONCE, depart: DEPART, inventaire: INVENTAIRE }); G.DEP = DEP;
})();
