# ---------- les missions Windows Server dans le parcours (clé « ws:mission ») ----------
r("p: ['vm:ad', 'vm:ou', 'vm:client']","p: ['ws:tour', 'ws:ou', 'ws:user', 'vm:ad', 'vm:ou', 'vm:client']")
r("p: ['vm:share', 'dep:partage', 'cas:droits']","p: ['ws:grp', 'ws:agdlp', 'vm:share', 'dep:partage', 'cas:droits']")
r("p: ['vm:dhcp', 'cas:ad']","p: ['ws:bilan', 'vm:dhcp', 'cas:ad']")
r("p: ['cas:script']","p: ['ws:psdeb', 'ws:csv', 'cas:script']")
r("p: ['ouv:1', 'dep:shutdown']","p: ['ws:verrou', 'ws:depart', 'ouv:1', 'dep:shutdown']")
# la leçon de sécurité : l'annuaire mal tenu
i,j=bloc("{id: 'secu', t: 'Les bases de la cybersécurité'","p: ['cartes:20', 'ouv:1']");s=s[:j-len("['cartes:20', 'ouv:1']")]+"['ws:audit', 'cartes:20', 'ouv:1']"+s[j:]
r("  if(m==='vm'){const e=typeof VMLABS","  if(m==='ws'){const e=LABT.ws.find(x=>x.id===a);return{ic:'win',t:'Windows Server simulé : '+e.t,sub:'Dans l\\'appli, à la souris ou en PowerShell. Rien ne peut casser.',min:e.min,ok:!!(parcJson('tssr-winsrv').done||{})[a],go:()=>{nav('winsrv');Mod.quand('winsrv',()=>WinSrv.open(a))}}}\n  if(m==='vm'){const e=typeof VMLABS")
# une étape déjà maîtrisée le reste quand on lui ajoute une pratique (r.f)
r("full:!!r.ok&&pr,go:!r.ok||(!pr&&!r.sk),","full:!!r.ok&&(pr||!!r.f),go:!r.ok||(!pr&&!r.sk&&!r.f),")
r("if(!s.r.sk)(o.x.p||[]).forEach(k=>{const i=pracInfo(o,k);if(!i.ok)m+=i.min});return m}","if(!s.r.sk&&!s.r.f)(o.x.p||[]).forEach(k=>{const i=pracInfo(o,k);if(!i.ok)m+=i.min});return m}")
r("// À chaque ouverture : la page d'accueil (« Reprendre » ramène à la dernière rubrique).","""/* Missions Windows Server ajoutées au parcours : les étapes déjà maîtrisées avant ne repassent pas « à faire ». */
if((parcS().v||0)<2){parcAll().forEach(o=>{const r=S.parc.r[o.id];if(r&&r.ok&&(o.x.p||[]).every(k=>k.startsWith('ws:')||pracInfo(o,k).ok))r.f=1});S.parc.v=2}
// À chaque ouverture : la page d'accueil (« Reprendre » ramène à la dernière rubrique).""")
