/* ---------- Maîtrise : elle vient de preuves, jamais du temps passé ----------
   Le référentiel (source/donnees/competences.json) découpe les 10 compétences du titre en savoir-faire. Chaque question, lab, panne et examen y déclare ce qu'il prouve.
   Niveaux d'un savoir-faire :
   0 Non évalué
   1 Notions    : 5 questions faites (toutes s'il y en a moins, 3 au minimum), 70 % justes à la dernière réponse ; ou le test d'une leçon réussi.
   2 Guidé      : une pratique réussie avec un indice, ou réussie sans que l'aide soit notée.
   3 Autonome   : une pratique réussie sans aucune aide.
   4 Confirmé   : deux pratiques différentes réussies sans aide, à 7 jours d'écart au moins. Une variante d'un lab est un cas différent.
   Un genre d'activité a un plafond : un QCM ne prouve jamais plus que « Notions », un dépannage à choix jamais plus que « Guidé ».
   Une preuve : {g: genre, id, v: variante, d: jour, h: aide utilisée (0 aucune, 1 méthode, 2 commande ; null = inconnue), m: niveau maximal de cette réussite, k: seuls savoir-faire prouvés}.
   Où elles sont : les labs Cisco, Linux et Windows Server gardent les leurs avec le lab (pr) ; toutes les autres activités les écrivent dans le journal S.pr['genre:id'].
   Un niveau garde sa valeur, mais demande une vérification quand sa dernière preuve est ancienne : 30 jours, ou 90 pour « Confirmé ». */
const MNIV=['Non évalué','Notions','Guidé','Autonome','Confirmé'];
/* Nom court des 10 compétences du titre, dans l'ordre de TCOMP */
const MCOURT=['Intelligence artificielle','Déploiement des postes','Assistance technique','Réseau IP','Serveurs Windows et Linux','Virtualisation','Accès et sécurité','Scripts','Continuité et reprise','Supervision et mises à jour'];
const REF={{competences}};
const SAV=REF.savoirs,SAVI={},MQMIN=3,MQN=5,MQP=70,MJOURS=7,MVIEUX=[0,0,30,30,90];
SAV.forEach(s=>{SAVI[s.id]=s;s.Q=[];s.A=[]});
[...QUIZ,...OUV].forEach(x=>SAVI[x.k||REF.themes[x.t]].Q.push(x));
for(const g in REF.activites)for(const id in REF.activites[g])REF.activites[g][id].forEach(k=>SAVI[k].A.push({g,id}));
/* « Hors cours » : aucune de ses questions ne vient des cours */
SAV.forEach(s=>{s.hc=s.Q.length>0&&s.Q.every(isHC)});
const savDe=(g,id)=>((REF.activites[g]||{})[id]||[]).map(k=>SAVI[k]);
const plafond=(g,id)=>REF.plafonds[g+':'+id]||REF.genres[g][0];
const portee=a=>plafond(a.g,a.id);
/* Exercices tirés au hasard : c'est une série juste d'affilée qui fait une preuve, et deux séries sont deux cas différents */
const serieN=(g,id)=>REF.series[g+':'+id]||REF.series[g]||0;
const savPrat=s=>s.A.filter(a=>portee(a)>1);
const actJamais=a=>REF.jamais.includes(a.g+':'+a.id);
/* Nombre de cas différents où tout faire seul. Un lab avec variantes (v dans LABT) en compte deux. */
const savCas=s=>s.A.filter(a=>portee(a)>3&&!actJamais(a)).reduce((n,a)=>n+(serieN(a.g,a.id)||((LABT[a.g]||[]).find(l=>l.id===a.id)||{}).v?2:1),0);
/* Le plus haut niveau que l'appli sait prouver aujourd'hui */
const savHaut=s=>{const n=savCas(s);return n>1?4:n?3:Math.max(s.Q.length>=MQMIN?1:0,...s.A.filter(a=>!actJamais(a)).map(portee).filter(x=>x<3))};
/* Une panne : nommer ses savoir-faire avant la réussite donnerait la cause */
const actPanne=a=>savDe(a.g,a.id).some(s=>s.id==='diag');
/* Phrase affichée dans la fiche d'un lab */
window.EST_PANNE=(g,id)=>actPanne({g,id});
window.SAVOIRS_TXT=(g,id)=>{const L=savDe(g,id);if(L.length>1&&actPanne({g,id}))return'Savoir-faire travaillé : '+SAVI.diag.n.replace(/^./,x=>x.toLowerCase())+'. Les autres ne sont pas dits ici : ils donneraient la cause.';return L.length?`Savoir-faire travaillé${L.length>1?'s':''} : ${L.map(s=>s.n.charAt(0).toLowerCase()+s.n.slice(1)).join(' ; ')}.`:''};

/* ---------- Le journal ---------- */
S.pr=S.pr||{};S.su=S.su||{};S.ai=S.ai||{};for(const k in S.ai)if(S.ai[k]<PROG.jour())delete S.ai[k];if(!S.pr0){S.pr0=PROG.jour();save()}
/* Pour chaque version et chaque aide, la première et la dernière réussite suffisent : la liste reste courte et aucun niveau ne se perd */
const garde=L=>{const P={},c=p=>(p.v||0)+'|'+p.h+'|'+(p.m||'');L.forEach(p=>(P[c(p)]=P[c(p)]||[]).push(p));return L.filter(p=>{const x=P[c(p)];return p===x[0]||p===x[x.length-1]})};
/* Recopier une réponse lue dans la journée n'est pas savoir faire : AIDE note le jour où une aide a été ouverte, et une réussite « sans aide » du même exercice ce jour-là s'arrête à « Guidé » */
const cleA=(g,id,v)=>g+':'+id+'#'+(v||0);
window.AIDE=(g,id,v)=>{const c=cleA(g,id,v);if(S.ai[c]!==PROG.jour()){S.ai[c]=PROG.jour();save()}};
const ajoute=(g,id,L,p)=>(bloqFin(g,id),garde([...(L||[]),p.h===0&&S.ai[cleA(g,id,p.v)]===p.d?Object.assign({},p,{m:2}):p]));
/* Un module appelle PREUVE(genre, id, aide, {v, m, k}) une fois par passage réussi. Renvoie la phrase à afficher. */
window.PREUVE=(g,id,h,x)=>{const c=g+':'+id;S.pr[c]=ajoute(g,id,S.pr[c],Object.assign({d:PROG.jour(),h:h===undefined?null:h},x));save();return PREUVE.txt(g,id,S.pr[c][S.pr[c].length-1])};
PREUVE.garde=garde;PREUVE.ajoute=ajoute;
PREUVE.txt=(g,id,p)=>{const h=p.h,n=mPreuve(Object.assign({g,id},p));return`${p.m&&S.ai[cleA(g,id,p.v)]===p.d?'Réussi, mais tu as ouvert une aide de cet exercice aujourd\'hui':h===0?'Réussi sans aide':h==null?'Réussi, aide non notée':'Réussi avec de l\'aide'} : niveau ${MNIV[n]}.`};
/* Série : ok = l'exercice est juste du premier coup, sans aide. Une erreur remet le compte à zéro. */
window.SERIE=(g,id,ok,x)=>{const c=g+':'+id+(x&&x.m?'/'+x.m:''),n=serieN(g,id);S.su[c]=ok?(S.su[c]||0)+1:0;if(S.su[c]>=n){S.su[c]=0;const t=PREUVE(g,id,0,x);toast(`${n} exercices justes d'affilée. ${t}`)}else save()};

/* Toutes les preuves enregistrées, par savoir-faire */
function preuves(){const R={};SAV.forEach(s=>R[s.id]=[]);
  /* Un exercice retiré de l'appli (retires : [nom, savoir-faire]) prouve toujours ce qu'il a prouvé */
  const add=(g,id,p)=>((REF.activites[g]||{})[id]||(REF.retires[g+':'+id]||[])[1]||[]).filter(k=>!p||!p.k||p.k.includes(k)).forEach(k=>R[k].push(Object.assign({g,id,v:0,d:null,h:null},p)));
  const suite=(g,id,L)=>L&&L.length?L.forEach(p=>add(g,id,{v:p.v||0,d:p.d,h:p.h===undefined?null:p.h,m:p.m})):add(g,id);
  for(const g of ['cisco','linux']){const L=parcJson(PROG.nom(g)).labs||{};for(const id in L)if(L[id]&&L[id].done)suite(g,id,L[id].pr)}
  const W=parcJson(PROG.nom('winsrv'));for(const id in W.done||{})suite('ws',id,(W.pr||{})[id]);
  for(const c in S.pr){const i=c.indexOf(':');S.pr[c].forEach(p=>add(c.slice(0,i),c.slice(i+1),p))}
  /* Réussites d'avant le journal : jour ou aide inconnus */
  const vieil=(g,id,p)=>{if(!S.pr[g+':'+id])add(g,id,p)};
  const N=parcJson(PROG.nom('netlab')).ex||{};for(const id in N)if(N[id]&&N[id].done)vieil('net',id);
  const F=parcJson(PROG.nom('drt-win')).ok||{};for(const id in F)vieil('fenetres',id);
  for(const id in S.vm||{})if(S.vm[id].done)vieil('vm',id,{d:S.vm[id].done});
  for(const id in S.depBest||{})if(S.depBest[id]>=60)vieil('dep',id);
  for(const x of CN_SC)if((S.cnBest||{})[x.id]===x.st.length)vieil('cmd',x.id);
  for(const id in casS().r)(casS().r[id].n||[]).filter(x=>x[1]>=12).forEach(x=>add('cas',id,{d:x[0],h:0}));
  for(const n in S.so.d){const x=S.so.d[n];if(x.done&&x.ok>=70)add('soirs',n,{d:x.done})}
  const P=parcS().r;for(const id in P)if(P[id].ok)add('parc',id,{d:P[id].ok>1?P[id].ok:null});
  return R}
const mBon=x=>{const c=S.srs[qKey(x)];if(c)return c[0]>0;return(S.miss[qKey(x)]||0)>0?false:null};
function savQuest(s){const v=s.Q.map(mBon).filter(r=>r!=null);return{n:s.Q.length,v:v.length,p:v.length?Math.round(100*v.filter(Boolean).length/v.length):null}}
/* Niveau prouvé par une seule réussite */
const mPreuve=p=>Math.min(p.h===0?3:2,plafond(p.g,p.id),p.m||4);
/* Un même cas : le même exercice, deux tickets du même examen blanc, ou deux demandes du même examen pratique */
const mCle=p=>(p.g==='sujet'?p.g:p.g+':'+(p.g==='exb'?p.id.split(':')[0]:p.id))+'#'+(serieN(p.g,p.id)?p.d:p.v||0);
function mNiveau(P,st){
  const A=P.filter(p=>mPreuve(p)>2&&plafond(p.g,p.id)>3),loin=A.some(a=>A.some(b=>mCle(a)!==mCle(b)&&a.d!=null&&b.d!=null&&Math.abs(a.d-b.d)>=MJOURS));
  return loin?4:Math.max(st.n>=MQMIN&&st.v>=Math.min(MQN,st.n)&&st.p>=MQP?1:0,...P.map(mPreuve))}
/* Jours depuis la dernière preuve de ce niveau (une réussite sans date vaut le jour où le journal a commencé) ; 0 s'il n'y a rien à vérifier */
function mAge(P,niv){if(niv<2)return 0;const j=today()-Math.max(...P.filter(p=>mPreuve(p)>=Math.min(niv,3)).map(p=>p.d==null?S.pr0:p.d));return j>MVIEUX[niv]?j:0}
function savoirs(){const T=preuves();return SAV.map(s=>{const st=savQuest(s),P=T[s.id],niv=mNiveau(P,st);return{s,st,P,niv,age:mAge(P,niv)}})}
/* Les 10 compétences du titre : combien de leurs savoir-faire sont à chaque niveau */
function maitrise(L){L=L||savoirs();return TCOMP.map((c,i)=>{const M=L.filter(m=>m.s.c.includes(i)),rep=[0,0,0,0,0];M.forEach(m=>rep[m.niv]++);
  return{i,b:c.b,n:MCOURT[i],long:c.n,st:tStats(c.t),M,rep,aut:rep[3]+rep[4],vf:M.filter(m=>m.age).length}})}
/* « À vérifier » : dit avec un mot et une icône, en ambre */
const mVerif=m=>m.age?`<span class="mv">${svgI('redo')}à vérifier</span>`:'';
const mJauge=n=>`<span class="mj" data-n="${n}"><span class="mjb" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="mjt">${MNIV[n]}</span></span>`;
/* Barre de répartition : un trait par savoir-faire, du plus au moins maîtrisé */
const mRep=m=>`<span class="mr"><span class="mrb" aria-hidden="true">${[4,3,2,1,0].map(n=>m.rep[n]?`<i data-n="${n}" style="flex:${m.rep[n]}"></i>`:'').join('')}</span><span class="mrt">${m.aut} sur ${m.M.length}</span></span>`;
const mRepTxt=m=>[4,3,2,1,0].filter(n=>m.rep[n]).map(n=>`${m.rep[n]} ${MNIV[n].toLowerCase()}`).join(', ')+(m.vf?`, dont ${m.vf} à vérifier`:'');
