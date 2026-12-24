/* ---------- Titre professionnel TSSR, RNCP 42463 (arrêté du 16 juin 2026, parcours commencés à partir du 1er septembre 2026) ----------
   Blocs et compétences : fiche RNCP42463 (France compétences) ; t = thèmes de l'appli qui préparent la compétence ;
   go = exercices pratiques ; gap = ce qui manque encore (à compléter avec les cours de Dimitri). */
const TITRE={blocs:[
 {code:'RNCP42463BC01',n:'Assurer le support aux utilisateurs',court:'Support',c:[
  {n:'Exploiter l\'intelligence artificielle et encadrer son usage',t:['Intelligence artificielle'],go:[],gap:'Aucun de tes cours ne traite encore de l\'IA.'+' En attendant ton cours : questions « hors cours » vérifiées sur des sources officielles (ANSSI, Microsoft…).'},
  {n:'Assurer le déploiement des équipements numériques et accompagner à l\'utilisation des outils collaboratifs',t:['Hardware','Câblage réseau','Prise en main Windows 11','Systèmes Windows','Partitionnement','Déploiement et outils collaboratifs','Messagerie et web'],go:[['cmd','Commandes']],gap:'Déploiement de postes en série et outils collaboratifs : pas encore dans tes cours.'+' En attendant ton cours : questions « hors cours » vérifiées sur des sources officielles (ANSSI, Microsoft…).'},
  {n:'Apporter une assistance technique',t:['ITIL et support','Centre d\'assistance','Gestion de parc','Veille technologique'],go:[['dep','Dépannage'],['cmd','Commandes']]},
 ]},
 {code:'RNCP42463BC02',n:'Exploiter les éléments de l\'infrastructure',court:'Infrastructure',c:[
  {n:'Exploiter un réseau IP',t:['Initiation aux réseaux','Modèle OSI','VLAN','Numération','Routeurs','Routage dynamique (RIP, OSPF)','Routage dynamique (EIGRP)','Redondance de passerelle (HSRP, GLBP)','NAT / PAT','DHCP','DNS','Wi-Fi, VoIP et IPv6'],go:[['cisco','Labs Cisco'],['sr','Sous-réseaux'],['ports','Ports'],['ordre','OSI']]},
  {n:'Installer et assurer l\'exploitation de serveurs Windows et Linux',t:['Serveurs','Windows Server et PowerShell','Base de registre','Active Directory et GPO','Droits NTFS et partage','Linux'],go:[['linux','Labs Linux'],['cmd','Commandes']]},
  {n:'Exploiter des serveurs dans une infrastructure virtualisée',t:['Machines virtuelles','Virtualisation, stockage et cloud'],go:[]},
  {n:'Gérer les accès et la sécurité dans un environnement hybride',t:['Sécurité','Environnement hybride (Entra ID)','Active Directory et GPO','Droits NTFS et partage'],go:[['cisco','Labs Cisco (ACL, SSH)']],gap:'Environnement hybride : pas encore dans tes cours.'+' En attendant ton cours : questions « hors cours » vérifiées sur des sources officielles (ANSSI, Microsoft…).'},
 ]},
 {code:'RNCP42463BC03',n:'Maintenir en conditions opérationnelles l\'infrastructure',court:'Maintien',c:[
  {n:'Optimiser des scripts à l\'aide de l\'intelligence artificielle',t:['Scripts (Bash, PowerShell)','Intelligence artificielle'],go:[['cmd','Commandes']],gap:'La partie « avec l\'IA » n\'est pas encore dans tes cours.'+' En attendant ton cours : questions « hors cours » vérifiées sur des sources officielles (ANSSI, Microsoft…).'},
  {n:'Assurer la continuité et la reprise de l\'infrastructure',t:['Sauvegarde, RAID et PRA'],go:[]},
  {n:'Mettre à jour et superviser les éléments de l\'infrastructure',t:['Supervision et journaux','Mises à jour'],go:[['dep','Dépannage']],gap:'Gestion des mises à jour : pas encore dans tes cours.'+' En attendant ton cours : questions « hors cours » vérifiées sur des sources officielles (ANSSI, Microsoft…).'},
 ]},
]};
const TCOMP=TITRE.blocs.flatMap((b,i)=>b.c.map(c=>Object.assign({b:i},c)));
/* « sv:id » : les questions d'un seul savoir-faire (voir 24a) */
const selThemes=v=>typeof v!=='string'?null:v.startsWith('sv:')?[...new Set(SAVI[v.slice(3)].Q.map(x=>x.t))]:v.startsWith('bc:')?TITRE.blocs[+v.slice(3)].c.flatMap(c=>c.t):v.startsWith('cp:')?TCOMP[+v.slice(3)].t:null;
const selName=v=>v.startsWith('bc:')?`Bloc ${+v.slice(3)+1} · ${TITRE.blocs[+v.slice(3)].court}`:v.startsWith('cp:')?TCOMP[+v.slice(3)].n:v.startsWith('sv:')?SAVI[v.slice(3)].n:v;
const validSel=v=>/^(bc:[0-2]|cp:\d+)$/.test(v||'')&&(v[0]==='b'||!!TCOMP[+v.slice(3)])&&selThemes(v).length>0;
const tOk=x=>{if(qTheme==='all')return true;if(qTheme==='cours')return !isHC(x);if(qTheme.startsWith('sv:'))return SAVI[qTheme.slice(3)].Q.includes(x);const L=selThemes(qTheme);return L?L.includes(x.t):x.t===qTheme};
const tLabel=()=>qTheme==='all'?'tout le TSSR':qTheme==='cours'?'tes cours':qTheme.startsWith('bc:')?'ce bloc':qTheme.startsWith('cp:')?'cette compétence':qTheme.startsWith('sv:')?'ce savoir-faire':'ce thème';
let qTheme=(QTHEMES.includes(S.pref.qTheme)||S.pref.qTheme==='cours'||validSel(S.pref.qTheme))?S.pref.qTheme:'all', qCur=null, qLast=null, qDone=false;
const chipH=([k,n])=>`<button class="chip" data-v="${esc(k)}">${esc(n)}</button>`;
$('#qTheme').innerHTML=[['all','Tout le TSSR'],['cours','Mes cours seulement']].map(chipH).join('')+'<span class="nivlab">Blocs du titre</span>'+TITRE.blocs.map((b,i)=>chipH(['bc:'+i,`Bloc ${i+1} · ${b.court}`])).join('')+'<span class="nivlab">Thèmes de tes cours</span>'+CT.map(t=>chipH([t,t])).join('')+'<span class="nivlab">Hors cours</span>'+HCT.map(t=>chipH([t,t])).join('');
chips('qTheme',qTheme,v=>{qTheme=S.pref.qTheme=v;save();qRefresh()});

// Réussite sur une liste de thèmes : questions répondues (dernière réponse) et % de réussite
function tStats(ts){const last=x=>{const c=S.srs[qKey(x)];if(c)return c[0]>0;return (S.miss[qKey(x)]||0)>0?false:null};
  const L=[...QUIZ,...OUV].filter(x=>ts.includes(x.t)),v=L.map(last).filter(r=>r!=null);return{n:L.length,v:v.length,p:v.length?Math.round(100*v.filter(Boolean).length/v.length):null}}
const meter=st=>!st.n?'':`<div class="tim"><span class="track" aria-hidden="true"><i style="width:${st.p||0}%"></i></span><small>${st.v?`<b>${st.p} %</b> de réussite · ${st.v} question${st.v>1?'s':''} faite${st.v>1?'s':''} sur ${st.n}`:`0 question faite sur ${st.n}`}</small></div>`;
function goQuiz(sel,mode){if(mode==='exam'){exPref.scope=sel;if(qMode==='exam')exRender();$('#sideNav button[data-tab="quiz"][data-qm="exam"]').click();return}
  qTheme=S.pref.qTheme=sel;qNiv=S.pref.qNiv='all';chips('qTheme',qTheme,v=>{qTheme=S.pref.qTheme=v;save();qRefresh()});chips('qNiv',qNiv,v=>{qNiv=S.pref.qNiv=v;save();qRefresh()});save();
  if(qMode===mode)qRefresh();$(`#sideNav button[data-tab="quiz"][data-qm="${mode}"]`).click()}
function tiRender(){
  const ep=[['Bloc 1 · Support','2 h 15','30 min','30 min','3 h 15'],['Bloc 2 · Infrastructure','2 h 15','30 min','45 min','3 h 30'],['Bloc 3 · Maintien','1 h 45','30 min','45 min','3 h 00']];
  const lig=(ic,t,p,b)=>`<div class="plstep"><span class="mk">${svgI(ic)}</span><span class="tx"><b>${t}</b><span>${p}</span></span>${b||''}</div>`;
  $('#tiBody').innerHTML=LabUI.tete('Technicien supérieur systèmes et réseaux','Titre professionnel de niveau 5 (bac + 2), RNCP 42463. C\'est la nouvelle version du titre (arrêté du 16 juin 2026), pour les formations commencées à partir du 1<sup>er</sup> septembre 2026. Il compte 3 blocs de compétences. Chaque bloc peut être validé à part ; il faut les 3 pour avoir le titre.')
  +`<div class="tib">${TITRE.blocs.map((b,i)=>`<div class="card"><div class="bar"><span class="eyebrow">Bloc ${i+1}</span><span class="src">${b.code}</span></div><h3>${typo(esc(b.n))}</h3>${meter(tStats(b.c.flatMap(c=>c.t)))}
    <div class="actions"><button class="btn mini primary" data-q="bc:${i}" data-m="qcm">QCM</button><button class="btn mini" data-q="bc:${i}" data-m="exam">Examen blanc</button><button class="btn mini" data-cb="${i+1}">Mises en situation</button></div></div>`).join('')}</div>
  <div class="card"><h3>Ce qui t'attend devant le jury</h3><div class="tij">
   ${lig('screen','Mise en situation professionnelle','Des tâches à réaliser sur des machines virtuelles. Tu notes ce que tu fais (traçabilité), puis tu le présentes à l\'oral au jury.','<button class="btn mini" data-tab="vm">Labs sur VM</button>')}
   ${lig('pen','Questionnaire professionnel','Des questions écrites. Dans chaque bloc, au moins une question porte sur une documentation technique en anglais.','<button class="btn mini" data-q="Anglais technique" data-m="qcm">Anglais technique</button>')}
   ${lig('mic','Entretien technique','Le jury te questionne sur ce que tu as fait.','<button class="btn mini" data-tab="quiz" data-qm2="oral">M\'entraîner</button>')}
   ${lig('folder','Entretien final (15 min)','Le jury échange avec toi sur ton parcours et ton dossier professionnel : des exemples réels de ton travail que tu as rédigés.','<button class="btn mini" data-tab="dp">Mon dossier</button>')}</div>
   <div class="tabw"><table class="tabl"><thead><tr><th>Durées annoncées</th><th>Mise en situation</th><th>Entretien technique</th><th>Questionnaire</th><th>Total</th></tr></thead><tbody>${ep.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
   <p class="src">7 h en tout pour le titre complet. Les horaires de ta session sont sur ta convocation : demande confirmation à ton centre de formation.</p></div>
  <h3 class="labh">Les compétences, bloc par bloc</h3>
  ${TITRE.blocs.map((b,i)=>`<details class="card pas"${i?'':' open'}><summary><span class="exn">${i+1}</span><span>${esc(b.n)}<small>${b.c.length} compétences</small></span></summary><div class="pasc tic">
    ${b.c.map(c=>{const k=TCOMP.indexOf(TCOMP.find(x=>x.n===c.n));return `<div class="ti-c"><h4>${typo(esc(c.n))}</h4>
      ${meter(tStats(c.t))}${c.t.length?`<p class="src">Dans l'appli : ${c.t.map(esc).join(', ')}</p>`:''}${c.gap?`<p class="src">${typo(esc(c.gap))}</p>`:''}
      <div class="actions">${c.t.length?`<button class="btn mini" data-q="cp:${k}" data-m="qcm">QCM</button>`:''}${c.go.map(([t,l])=>`<button class="btn mini" data-tab="${t}">${esc(l)}</button>`).join('')}</div></div>`}).join('')}</div></details>`).join('')}
  <p class="src">Sources : fiche <a href="https://www.francecompetences.fr/recherche/rncp/42463" target="_blank" rel="noopener">RNCP 42463 (France compétences)</a> · <a href="https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000054273839" target="_blank" rel="noopener">arrêté du 16 juin 2026 (Légifrance)</a>. La réussite affichée vient de ta dernière réponse à chaque question.</p>`;
  $$('#tiBody [data-cb]').forEach(b=>b.onclick=()=>{const C=casS();C.b=b.dataset.cb;C.cur=null;save();$('#navPages button[data-tab="cas"]').click()});
  $$('#tiBody [data-q]').forEach(b=>b.onclick=()=>goQuiz(b.dataset.q,b.dataset.m));
  $$('#tiBody [data-tab]').forEach(b=>b.onclick=()=>$(`#sideNav button[data-tab="${b.dataset.tab}"]`+(b.dataset.qm2?`[data-qm="${b.dataset.qm2}"]`:'')).click());
}
/* Bilan : pour chaque thème, questions vues, réussite à la dernière réponse, questions à revoir ; puis les plus ratées */
