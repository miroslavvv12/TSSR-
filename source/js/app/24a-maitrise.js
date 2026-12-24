/* ---------- Maîtrise : elle vient de preuves, jamais du temps passé ----------
   Le référentiel (source/donnees/competences.json) découpe les 10 compétences du titre en savoir-faire. Chaque question, lab, panne et examen y déclare ce qu'il prouve.
   Niveaux d'un savoir-faire :
   0 Non évalué
   1 Notions    : 5 questions faites (toutes s'il y en a moins, 3 au minimum), 70 % justes à la dernière réponse ; ou le test d'une leçon réussi.
   2 Guidé      : une pratique réussie avec un indice, ou réussie sans que l'aide soit notée.
   3 Autonome   : une pratique réussie sans aucune aide.
   4 Confirmé   : deux pratiques différentes réussies sans aide, à 7 jours d'écart au moins. Une variante d'un lab est un cas différent.
   Un genre d'activité a un plafond : un QCM ne prouve jamais plus que « Notions », un dépannage à choix jamais plus que « Guidé ».
   Une preuve : {g: genre, id, v: variante, d: jour, h: aide utilisée (0 aucune, 1 méthode, 2 commande ; null = inconnue)}. */
const MNIV=['Non évalué','Notions','Guidé','Autonome','Confirmé'];
/* Nom court des 10 compétences du titre, dans l'ordre de TCOMP */
const MCOURT=['Intelligence artificielle','Déploiement des postes','Assistance technique','Réseau IP','Serveurs Windows et Linux','Virtualisation','Accès et sécurité','Scripts','Continuité et reprise','Supervision et mises à jour'];
const REF={{competences}};
const SAV=REF.savoirs,SAVI={},MQMIN=3,MQN=5,MQP=70,MJOURS=7;
SAV.forEach(s=>{SAVI[s.id]=s;s.Q=[];s.A=[]});
[...QUIZ,...OUV].forEach(x=>SAVI[x.k||REF.themes[x.t]].Q.push(x));
for(const g in REF.activites)for(const id in REF.activites[g])REF.activites[g][id].forEach(k=>SAVI[k].A.push({g,id}));
/* « Hors cours » : aucune de ses questions ne vient des cours */
SAV.forEach(s=>{s.hc=s.Q.length>0&&s.Q.every(isHC)});
const savDe=(g,id)=>((REF.activites[g]||{})[id]||[]).map(k=>SAVI[k]);
const plafond=(g,id)=>REF.plafonds[g+':'+id]||REF.genres[g][0];
/* Ce qu'une réussite prouve vraiment aujourd'hui. 2 : jour et aide notés. 1 : réussite lue, aide non notée, donc « Guidé » au plus. Absent : pas encore lu (chantier 3, lot 2). */
const GLU={cisco:2,linux:2,ws:2,net:1,fenetres:1,vm:1,dep:1,cas:1,parc:1};
const portee=a=>GLU[a.g]?Math.min(plafond(a.g,a.id),GLU[a.g]>1?4:2):0;
const savPrat=s=>s.A.filter(a=>portee(a)>1);
const actJamais=a=>REF.jamais.includes(a.g+':'+a.id);
/* Nombre de cas différents où tout faire seul. Un lab avec variantes (v dans LABT) en compte deux. */
const savCas=s=>s.A.filter(a=>portee(a)>3&&!actJamais(a)).reduce((n,a)=>n+(((LABT[a.g]||[]).find(l=>l.id===a.id)||{}).v?2:1),0);
/* Le plus haut niveau que l'appli sait prouver aujourd'hui */
const savHaut=s=>{const n=savCas(s);return n>1?4:n?3:Math.max(s.Q.length>=MQMIN?1:0,...s.A.filter(a=>!actJamais(a)).map(portee).filter(x=>x<3))};
/* Une panne : nommer ses savoir-faire avant la réussite donnerait la cause */
const actPanne=a=>savDe(a.g,a.id).some(s=>s.id==='diag');
/* Phrase affichée dans la fiche d'un lab */
window.SAVOIRS_TXT=(g,id)=>{const L=savDe(g,id);if(L.length>1&&actPanne({g,id}))return'Savoir-faire travaillé : '+SAVI.diag.n.replace(/^./,x=>x.toLowerCase())+'. Les autres ne sont pas dits ici : ils donneraient la cause.';return L.length?`Savoir-faire travaillé${L.length>1?'s':''} : ${L.map(s=>s.n.charAt(0).toLowerCase()+s.n.slice(1)).join(' ; ')}.`:''};

/* Toutes les preuves enregistrées, par savoir-faire */
function preuves(){const R={};SAV.forEach(s=>R[s.id]=[]);
  const add=(g,id,p)=>((REF.activites[g]||{})[id]||[]).forEach(k=>R[k].push(Object.assign({g,id,v:0,d:null,h:null},p)));
  const suite=(g,id,L)=>L&&L.length?L.forEach(p=>add(g,id,{v:p.v||0,d:p.d,h:p.h===undefined?null:p.h})):add(g,id);
  for(const g of ['cisco','linux']){const L=parcJson(PROG.nom(g)).labs||{};for(const id in L)if(L[id]&&L[id].done)suite(g,id,L[id].pr)}
  const W=parcJson(PROG.nom('winsrv'));for(const id in W.done||{})suite('ws',id,(W.pr||{})[id]);
  const N=parcJson(PROG.nom('netlab')).ex||{};for(const id in N)if(N[id]&&N[id].done)add('net',id);
  const F=parcJson(PROG.nom('drt-win')).ok||{};for(const id in F)add('fenetres',id);
  for(const id in S.vm||{})if(S.vm[id].done)add('vm',id,{d:S.vm[id].done});
  for(const id in S.depBest||{})add('dep',id);
  for(const id in casS().r)(casS().r[id].n||[]).filter(x=>x[1]>=12).forEach(x=>add('cas',id,{d:x[0]}));
  const P=parcS().r;for(const id in P)if(P[id].ok)add('parc',id,{d:P[id].ok>1?P[id].ok:null});
  return R}
const mBon=x=>{const c=S.srs[qKey(x)];if(c)return c[0]>0;return(S.miss[qKey(x)]||0)>0?false:null};
function savQuest(s){const v=s.Q.map(mBon).filter(r=>r!=null);return{n:s.Q.length,v:v.length,p:v.length?Math.round(100*v.filter(Boolean).length/v.length):null}}
/* Niveau prouvé par une seule réussite */
const mPreuve=p=>Math.min(p.h===0?3:2,plafond(p.g,p.id));
const mCle=p=>p.g+':'+p.id+'#'+(p.v||0);
function mNiveau(P,st){
  const A=P.filter(p=>p.h===0&&plafond(p.g,p.id)>3),loin=A.some(a=>A.some(b=>mCle(a)!==mCle(b)&&a.d!=null&&b.d!=null&&Math.abs(a.d-b.d)>=MJOURS));
  return loin?4:Math.max(st.n>=MQMIN&&st.v>=Math.min(MQN,st.n)&&st.p>=MQP?1:0,...P.map(mPreuve))}
function savoirs(){const T=preuves();return SAV.map(s=>{const st=savQuest(s),P=T[s.id];return{s,st,P,niv:mNiveau(P,st)}})}
/* Les 10 compétences du titre : combien de leurs savoir-faire sont à chaque niveau */
function maitrise(L){L=L||savoirs();return TCOMP.map((c,i)=>{const M=L.filter(m=>m.s.c.includes(i)),rep=[0,0,0,0,0];M.forEach(m=>rep[m.niv]++);
  return{i,b:c.b,n:MCOURT[i],long:c.n,st:tStats(c.t),M,rep,aut:rep[3]+rep[4]}})}
const mJauge=n=>`<span class="mj" data-n="${n}"><span class="mjb" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="mjt">${MNIV[n]}</span></span>`;
/* Barre de répartition : un trait par savoir-faire, du plus au moins maîtrisé */
const mRep=m=>`<span class="mr"><span class="mrb" aria-hidden="true">${[4,3,2,1,0].map(n=>m.rep[n]?`<i data-n="${n}" style="flex:${m.rep[n]}"></i>`:'').join('')}</span><span class="mrt">${m.aut} sur ${m.M.length}</span></span>`;
const mRepTxt=m=>[4,3,2,1,0].filter(n=>m.rep[n]).map(n=>`${m.rep[n]} ${MNIV[n].toLowerCase()}`).join(', ');
