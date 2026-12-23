# Corrections trouvées en essayant toute l'appli
# Recherche : les labs EIGRP n'ont pas d'introduction (tirés au hasard) ; la recherche plantait dès qu'elle les trouvait
r("const labs=(L,sys,tab,pf)=>(L||[]).forEach(l=>I.push({ty:'Lab '+sys,ti:`Lab ${l.n} · ${l.titre}`,tx:l.titre+' '+l.intro+' '+l.tasks",
  "const labs=(L,sys,tab,pf)=>(L||[]).forEach(l=>{const it=l.intro||((CiscoLabs.NOTIONS||{})[l.id]||{}).quoi||'';I.push({ty:'Lab '+sys,ti:`Lab ${l.n} · ${l.titre}`,tx:l.titre+' '+it+' '+l.tasks")
r(".join(' '),body:l.intro,go:()=>{$(`#sideNav button[data-tab=\"${tab}\"]`).click();const b=$(`#${pf}Labs .sc[data-v=\"${l.id}\"]`);b&&b.click()},gl:'Ouvrir le lab'}));",
  ".join(' '),body:it,go:()=>{$(`#sideNav button[data-tab=\"${tab}\"]`).click();const b=$(`#${pf}Labs .sc[data-v=\"${l.id}\"]`);b&&b.click()},gl:'Ouvrir le lab'})});")
# Windows Server simulé : le menu du clic droit se ferme quand on change de page au clavier ou qu'on quitte la mission
m('winsrv',"M=R=null;q('#wsView').hidden=true","M=R=null;closeMenu();q('#wsView').hidden=true")
m('winsrv',"if(M)save();M=R=null;pick()","if(M)save();M=R=null;closeMenu();pick()")
m('winsrv',"q('button',m).focus();\n  m.onkeydown=","q('button',m).focus();m.addEventListener('focusout',e=>{if(e.relatedTarget&&!m.contains(e.relatedTarget))closeMenu()});\n  m.onkeydown=")
# Description lue par la recherche de Claude
rx(r'<meta name="claude:search" content="[^"]*">','<meta name="claude:search" content="Application d’entraînement au titre professionnel TSSR (technicien supérieur systèmes et réseaux) : parcours de 50 étapes de débutant à professionnel, séance du soir, QCM, questions ouvertes, cartes mémoire, examen blanc et entretien technique. Simulateur de réseau, labs Cisco et Linux, Windows Server et Active Directory simulés, dépannage, mises en situation notées, sous-réseaux, ports, modèle OSI, fiches, glossaire et décodeur de commandes. Menu latéral violet foncé, deux pages côte à côte, plein écran, recherche Ctrl K, coach Bip.">',1)
