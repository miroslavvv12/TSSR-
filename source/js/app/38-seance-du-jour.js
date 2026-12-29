/* ---------- Séance du jour : calculée à partir des savoir-faire, et expliquée en une phrase ----------
   1 Échauffement : les questions à revoir.
   2 Reprendre : les savoir-faire qui passent avant la suite (priorites), dans cet ordre :
     bl  il a bloqué dans un exercice ; celui dont dépend la leçon du jour d'abord, puis celui qui a le moins de prérequis
     qu  il a bloqué, mais c'est un de ses prérequis qui n'est pas su (moins de 70 % aux questions) : on fait les questions du prérequis
     vf  son niveau est ancien, il est à vérifier
     cf  réussi sans aide il y a 7 jours ou plus : un autre cas suffit pour « Confirmé »
     mo  réussi avec de l'aide il y a 3 jours ou plus : à refaire sans aide
     nv  jamais pratiqué, et ses prérequis sont là (seulement quand le parcours est fini)
   3 La suite de « Mon parcours » : leçon, pratique, test.
   4 En 2 h, de quoi entretenir le reste.
   Quand la reprise ne laisse pas la place à la leçon, la leçon ou sa pratique est repoussée (att), et la séance suivante commence par elle (alt) : sinon, un élève qui bloque souvent n'avancerait plus.
   Un savoir-faire pratiqué aujourd'hui n'est pas proposé une deuxième fois : c'est à distance dans le temps qu'il se confirme. Une activité « jamais » n'est jamais proposée.
   S.plan = {v:4, d: jour, les: étape du parcours (null si tout est fini), lt: son nom, theme, B: étape du jour et suivantes [{id, pr: pratiques à faire au départ, l0 / t0 / w0: leçon, test, livrable déjà faits au départ}],
     cp: [{k: savoir-faire, r: raison, a: 'genre|id' ou null pour des questions, min, w: la raison en mots}], pl: phrase quand la séance commence par la leçon, sv2: savoir-faire le moins sûr aux questions, vu: déjà proposés aujourd'hui,
     due, fin, ti: titre affiché, att: leçon ou pratique repoussée, c: compteurs (planCount), done}
   S.planLog = [{d, theme, done}] (60 derniers) ; S.planN = nombre de séances créées. Trois durées (S.pref.planDur) : 120, 60 ou 30 minutes. */
const PLAN_C=()=>({rev:0,fiche:0,qcm:0,ouv:0,fc:0,cn:0,sr:0,mix:0,qcm2:0,dep:0,oral:0,sq:{}});
const PRMIN={atelier:30,fenetres:15,jeux:8,droits:8,nat:10,cmd:8},PRQ=10,PRMO=3;
const prMin=a=>PRMIN[a.g]||pracInfo(null,a.g+':'+a.id).min;
/* Jour de la dernière pratique réussie (0 si le jour n'est pas connu) */
const prJour=m=>Math.max(0,...m.P.filter(p=>plafond(p.g,p.id)>1).map(p=>p.d||0));
const planLu=o=>{const r=parcRow(o.id);return!!r.l||parcSt(o).ok};
/* Les savoir-faire à reprendre avant d'avancer. o = l'étape du parcours qui vient, vu = ceux déjà proposés aujourd'hui. Renvoie {L: la liste, lb: le blocage que la leçon du jour travaille elle-même} */
function priorites(o,vu){const S1=savoirs(),M={},t=today(),A=bloqActifs(),L=[],pris=new Set(vu||[]),K=o&&REF.activites.parc[o.id]||[],avant=new Set(K.flatMap(bAvant));let lb=null;S1.forEach(m=>M[m.s.id]=m);
  const court=T=>T.filter(a=>a.g!=='exb').sort((a,b)=>(prMin(a)>45)-(prMin(b)>45))[0],
    mets=(k,r,T,w)=>{const m=M[k];if(pris.has(k)||L.length>2||prJour(m)===t)return;const a=T&&court(T),c=a&&a.g+'|'+a.id;if(a?L.some(x=>x.a===c):r!=='bl'&&r!=='qu'||!m.st.n)return;pris.add(k);L.push({k,r,a:c||null,min:a?prMin(a):6,w})},
    suite=m=>savSuite(m).filter(a=>m.s.id==='diag'||!actPanne(a)).map((a,i)=>[savDe(a.g,a.id)[0]===m.s?0:1,i,a]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]).map(x=>x[2]);
  const tot=k=>K.includes(k)||avant.has(k);Object.keys(A).sort((a,b)=>tot(b)-tot(a)||bAvant(a).length-bAvant(b).length||A[b].n-A[a].n).forEach(k=>{if(L.length>2)return;const r=bloqRacine(k,A),b=(A[r.k]||A[k]).b,dep=avant.has(r.k)?', et la prochaine leçon en dépend':'';
    if(K.includes(r.k)&&!planLu(o)){lb=lb||{k:r.k,b};pris.add(r.k);return}
    if(r.k===k||r.w.b)mets(r.k,'bl',bloqAutre(r.k,b).L,`tu as bloqué dessus ${bloqQuand(b)}, dans « ${actNom(b.g,b.id)} »${dep}`);
    else mets(r.k,'qu',null,`tu n'as que ${r.w.q.p} % de réponses justes, et il faut le savoir avant de « ${bMin(SAVI[k].n)} », qui t'a bloqué ${bloqQuand(b)}`)});
  S1.filter(m=>m.age).sort((a,b)=>b.age-a.age).forEach(m=>mets(m.s.id,'vf',suite(m),`ta dernière réussite de ce niveau a ${m.age} jours`));
  const seul=m=>Math.min(...m.P.filter(p=>mPreuve(p)>2&&p.d!=null&&plafond(p.g,p.id)>3).map(p=>p.d));
  S1.filter(m=>m.niv===3&&!m.age&&savHaut(m.s)>3&&seul(m)+MJOURS<=t).sort((a,b)=>seul(a)-seul(b)).forEach(m=>mets(m.s.id,'cf',suite(m),'tu l\'as déjà réussi sans aide, et un autre cas suffit maintenant pour « Confirmé »'));
  S1.filter(m=>m.niv===2&&!m.age&&savHaut(m.s)>2&&t-prJour(m)>=PRMO).sort((a,b)=>prJour(a)-prJour(b)).forEach(m=>mets(m.s.id,'mo',suite(m),'tu l\'as réussi, mais pas encore sans aide'));
  if(!o)S1.filter(m=>m.niv<2&&savHaut(m.s)>1&&m.s.pre.every(k=>M[k].niv||savHaut(SAVI[k])<1)).sort((a,b)=>!!a.s.hc-!!b.s.hc||a.niv-b.niv).forEach(m=>mets(m.s.id,'nv',suite(m),'tu ne l\'as pas encore pratiqué, et tu as ses prérequis'));
  return{L,lb}}
function planBlk(o){const r=parcBase(o),s=parcSt(o);return{id:o.id,l0:!!r.l||s.ok,t0:s.ok,w0:!!(r.lv&&r.lv.v),pr:r.sk?[]:parcReste(o)}}
function planSet(P,o){const {L,lb}=priorites(o,P.vu),nu=!Object.keys(S.pr).length&&savoirs().every(m=>!m.niv);
  /* Une erreur qui revient passe avant le reste : quelques minutes */
  {const x=erDues()[0];P.er=x?x.k:null;P.erv=x&&x.s==='verif'?1:0}
  P.les=o?o.id:null;P.lt=o?o.x.t:null;P.cp=L;P.vu=[...(P.vu||[]),...L.map(x=>x.k)];
  const fa=savoirs().filter(m=>m.st.v>=MQMIN&&m.st.p<MQP&&!L.some(x=>x.k===m.s.id)).sort((a,b)=>a.st.p-b.st.p)[0];P.sv2=fa?fa.s.id:null;
  const q=[...L.map(x=>x.k),P.sv2].filter(Boolean).map(k=>SAVI[k].Q[0]).find(Boolean);P.theme=o?o.x.th:q?q.t:QTHEMES[S.planN%QTHEMES.length];
  P.pl=lb?`La leçon du jour porte sur « ${bMin(SAVI[lb.k].n)} », qui t'a bloqué ${bloqQuand(lb.b)}.`:!o?'Ton parcours est fini et aucun savoir-faire n\'est à reprendre : tu entretiens ce que tu sais.':nu?'Tu n\'as encore rien prouvé : tu commences par la première leçon du parcours.':parcPo(o)?'Tu as validé cette leçon au test de positionnement : il te reste à la prouver en pratique.':'Aucun savoir-faire à reprendre aujourd\'hui : tu avances dans ton parcours.';
  P.B=[];if(o){const A=parcAll(),i=A.indexOf(o);P.B=[o,...A.slice(i+1).filter(x=>parcSt(x).go).slice(0,2)].map(planBlk)}return P}
function plan(){const t=today(),o=S.plan;if(o&&o.d===t&&o.v===4)return o;const same=o&&o.d===t;
  if(o&&!same&&!o.logged){S.planLog=S.planLog||[];S.planLog.unshift({d:o.d,theme:o.ti||o.lt||o.theme,prat:'',done:!!o.done});S.planLog=S.planLog.slice(0,60)}
  if(!same)S.planN=(S.planN||0)+1;
  S.plan=planSet({v:4,d:t,alt:!!(o&&!same&&o.done&&o.att),fin:['cas','oral','dep'][(S.planN||0)%3],due:Math.min(20,QUIZ.filter(isDue).length),c:Object.assign(PLAN_C(),same?o.c:{})},parcNext());save();return S.plan}
/* Après une séance finie, ou si l'étape est terminée : continuer avec la suite, le même jour */
function planMore(){const P=S.plan;P.alt=!!P.att;P.done=false;P.due=0;P.more=(P.more||0)+1;P.c=PLAN_C();planSet(P,parcNext());save()}
function labDone(key,id){const x=(parcJson(key).labs||{})[id];return !!(x&&x.done)}
const planDur=()=>({30:30,60:60})[S.pref.planDur]||120;
/* Une étape du parcours dans la séance : leçon, questions, pratique, test. max = minutes à ne pas dépasser ; first = première étape, et rien n'est à reprendre avant */
function planBlock(b,D,used,max,first){const o=parcGet(b.id),r=parcRow(o.id),L=[],add=(part,x)=>L.push(Object.assign({part,oid:o.id},x)),sum=()=>used+L.reduce((a,x)=>a+x.min,0),at='@'+o.id;let rest=0;
  if(!o.proj&&!b.l0){add(2,{k:'les'+at,ic:'book',t:`Leçon : ${o.x.t}`,sub:'La leçon, puis l\'exemple. Prends ton temps.',min:Math.round(o.x.m*.6),ok:!!r.l&&!!r.e});
    add(2,{k:'ver'+at,ic:'quest',t:'Quatre questions pour vérifier',sub:'Tu peux te tromper et réessayer.',min:5,ok:!!r.qk})}
  const pr=b.pr.map(k=>Object.assign({key:k},pracInfo(o,k))),tm=b.t0?0:10;
  if(o.proj&&!b.w0&&D>30)pr.push({key:'w',ic:'pen',t:'Livrable : un écrit professionnel',sub:'Tu rédiges, puis tu compares avec un exemple.',min:25,ok:!!(r.lv&&r.lv.v)});
  let put=0;for(const x of pr){const long=D===30&&x.min>30;if((first&&!put&&(long?b.t0||o.proj:sum()+x.min<=D||(b.l0&&!L.length)))||sum()+x.min+tm<=max){add(3,Object.assign({},x,long?{sub:'Plus long que 30 minutes : avance un peu, tu reprendras un autre soir.'}:null,{k:'p:'+x.key+at}));put++}else rest++}
  if(!b.t0&&(sum()+tm<=max+8||!L.length))add(4,{k:'tes'+at,ic:'award',t:o.proj?'Test de fin d\'étape':'Test de la leçon',sub:o.proj?'12 questions sur toute l\'étape, 9 bonnes réponses pour valider.':'8 questions, 6 bonnes réponses pour valider.',min:10,ok:!!r.ok});
  return{L,rest}}
/* Un savoir-faire à reprendre. un = le premier : sa raison est déjà dans la phrase. Fait quand une pratique de ce savoir-faire est réussie ce jour-là, ou quand ses questions sont faites */
function planCp(x,i,P,T,un){const s=SAVI[x.k],nom=s.n,W=un?'':' '+x.w.replace(/^./,c=>c.toUpperCase())+'.';if(!x.a){const n=Math.min(PRQ,s.Q.length),c=(P.c.sq||{})[x.k]||0;return{part:6,k:'cp:'+i,ic:'quest',t:`${n} questions : ${'savoir-faire à reprendre'}`,sub:`${nom}.${W}`,min:x.min,ok:c>=n,cnt:`${Math.min(c,n)}/${n}`}}
  const [g,id]=x.a.split('|'),fait=(L,f)=>L.some(p=>p.d!=null&&p.d>=P.d&&f(p));
  return{part:x.r==='nv'?3:6,k:'cp:'+i,ic:'tools',t:actNom(g,id),sub:`${nom}.${W}${x.r==='cf'||x.r==='mo'?' N\'ouvre aucune aide.':''}`,min:x.min,
    ok:fait(T[x.k],p=>plafond(p.g,p.id)>1)||savDe(g,id).some(y=>fait(T[y.id],p=>p.g===g&&p.id===id))}}
function planSteps(){const P=plan(),c=P.c,D=planDur(),long=D===120,max=long?104:D===60?52:28,due=Math.min(P.due,long?20:10),okd=id=>!!(parcS().r[id]||{}).ok,sum=()=>L.reduce((a,x)=>a+x.min,0),T=preuves(),les=!!(P.les&&P.B.length);let L=[],rest=0,att='',pas=false;
  const cps=lim=>{for(const [i,x] of P.cp.entries()){const n=L.filter(y=>y.k.startsWith('cp:')).length;if(n>=(les?1:2)*(long?2:1)||lim&&sum()+x.min>lim||n&&sum()+x.min>max*.65)continue;const y=planCp(x,i,P,T,!n);if(D===30&&x.min>30)y.sub+=' Plus long que 30 minutes : avance un peu, tu reprendras un autre jour.';L.push(y)}},
    lecon=()=>{P.B.forEach((b,i)=>{const o=parcGet(b.id),seul=!i&&!L.some(x=>x.k.startsWith('cp:')),m=b.l0?10:o.proj?25:Math.round(o.x.m*.6)+5;
      if(i&&(rest||att||!long||o.proj||max-sum()<(b.l0?15:m+10)))return;if(!i&&!seul&&sum()+m>max+8){att=o.x.t;return}
      const vus=L.filter(x=>x.k.startsWith('cp:')).map(x=>P.cp[+x.k.slice(3)].a),x=planBlock(Object.assign({},b,{pr:b.pr.filter(k=>!vus.includes(k.replace(':','|')))}),D,sum(),max,seul);if(!i){rest=x.rest;pas=!seul&&rest>0&&!x.L.some(y=>y.part===3);if(!x.L.length){att=o.x.t;rest=0;return}}L=L.concat(x.L)})};
  if(due)L.push({part:1,k:'rev',ic:'redo',t:`${due} question${due>1?'s':''} à revoir`,sub:'Celles que tu risques d\'oublier.',min:Math.max(4,Math.round(due*.5)),ok:c.rev>=due,cnt:`${Math.min(c.rev,due)}/${due}`});
  if(P.er&&S.er[P.er]&&D>30-(due?0:1)){const e=S.er[P.er];L.push({part:1,k:'er',ic:'target',t:P.erv?'Vérifier qu\'une erreur est réglée':'Un exercice sur une erreur qui revient',sub:`${e.n}. ${P.erv?'Un cas différent, sans aide.':'Quelques minutes, avec d\'autres valeurs.'}`,min:6,ok:(e.j||0)>=P.d})}
  const alt=les&&P.alt;if(alt){lecon();cps(max+4)}else{cps();if(les)lecon()}
  const ex=[],hasO=OUV.some(x=>x.t===P.theme);
  if(!les){const nq=long?20:10;ex.push({k:'qcm',ic:'pen',t:`${nq} QCM : ${P.theme}`,sub:'Lis chaque explication, surtout quand tu as juste par hasard.',min:long?18:9,ok:c.qcm>=nq,cnt:`${Math.min(c.qcm,nq)}/${nq}`})}
  if(hasO&&D>(les?60:30)&&!(les&&P.B[0].pr.some(k=>k.startsWith('ouv'))))ex.push({k:'ouv',ic:'pen',t:les?'Une question ouverte, comme à l\'examen':`Une question ouverte : ${P.theme}`,sub:'Rédige vraiment, puis compare avec la réponse modèle.',min:8,ok:c.ouv>=1});
  if(long){if(okd('ios'))ex.push({k:'cn',ic:'term',t:'8 commandes Cisco',sub:'Pour garder la main.',min:6,ok:c.cn>=8,cnt:`${Math.min(c.cn,8)}/8`});
    if(okd('sr'))ex.push({k:'sr',ic:'calc',t:'5 calculs de sous-réseaux',sub:'Un peu à chaque séance, jusqu\'à l\'automatisme.',min:6,ok:c.sr>=5,cnt:`${Math.min(c.sr,5)}/5`});
    if(P.sv2){const n=Math.min(PRQ,SAVI[P.sv2].Q.length);ex.push({k:'qcm2',ic:'target',t:`${n} questions sur ton point faible`,sub:`${SAVI[P.sv2].n}. Lis chaque explication.`,min:9,ok:c.qcm2>=n,cnt:`${Math.min(c.qcm2,n)}/${n}`})}
    if(!les)ex.push(P.fin==='oral'?{k:'oral',ic:'mic',t:'Entretien technique : 5 questions',sub:'À voix haute, comme devant le jury.',min:12,ok:c.oral>=5,cnt:`${Math.min(c.oral,5)}/5`}:P.fin==='cas'?{k:'cas',ic:'case',t:'Une mise en situation type TSSR',sub:'Jusqu\'à ta note sur 20.',min:20,ok:c.cas>=1}:{k:'dep',ic:'sos',t:'Un ticket de dépannage',sub:'Diagnostic, cause, correction, puis clôture du ticket.',min:12,ok:c.dep>=1})}
  for(const x of ex)if(sum()+x.min<=(long?114:max)||!L.length)L.push(Object.assign({part:5},x));
  /* La phrase : elle parle de ce qui vient en premier, et c'est la seule explication à lire */
  const p=L.find(x=>x.k.startsWith('cp:')),x=p&&P.cp[+p.k.slice(3)],lec=les&&!att;
  return Object.assign(L,{rest,att,rep:!!att||pas,ti:lec?P.lt:x?SAVI[x.k].n:P.theme,pq:alt&&P.cp.length?`La séance précédente était une reprise : aujourd'hui, tu avances d'abord dans ton parcours.`:!x?P.pl:`${lec?'Avant la leçon, tu':'Tu'} ${x.r==='nv'?'apprends à':'reprends'} « ${bMin(SAVI[x.k].n)} » : ${x.w}.`})}
function planCheck(){const P=plan(),L=planSteps(),n=L.filter(x=>x.ok).length,e=$('#planCnt');if(e)e.textContent=n===L.length?'✓':`${n}/${L.length}`;
  if(P.ti!==L.ti||P.att!==L.rep){P.ti=L.ti;P.att=L.rep;save()}
  if(n===L.length&&!P.done){P.done=true;save();toast('Séance terminée.')}
  return{L,n}}
function planCount(m){if(!S.plan||S.plan.d!==today())return;const P=S.plan,c=P.c,cur=m==='quiz'?qCur:m==='ouv'?oqCur:m==='cartes'?fcCur:null,inc=k=>{c[k]=(c[k]||0)+1};
  const sv=(m==='quiz'||m==='cartes')&&cur?cur.k||REF.themes[cur.t]:null;
  if(m==='quiz'&&qMode==='rev')inc('rev');else if(m==='quiz'&&cur&&cur.t===P.theme)inc('qcm');
  if(sv){if(sv===P.sv2)inc('qcm2');const q=c.sq=c.sq||{};if((P.cp||[]).some(x=>!x.a&&x.k===sv))q[sv]=(q[sv]||0)+1}
  if(m==='cartes'&&cur){if(cur.t===P.theme){inc('fc');inc('qcm')}else if(isDue(cur))inc('rev')}
  if(m==='ouv'&&cur&&cur.t===P.theme)inc('ouv');if(m==='dep')inc('dep');if(m==='mix')inc('mix');if(m==='sr')inc('sr');if(m==='cmd')inc('cn');if(m==='oral')inc('oral');
  save();planCheck()}
function planGo(k){const P=plan(),nav=(t,qm)=>$(`#sideNav button[data-tab="${t}"]`+(qm?`[data-qm="${qm}"]`:'')).click();
  if(k==='rev')return nav('quiz','rev');if(k==='er')return erOuvre(P.er);
  if(k==='fiche'){fiTheme=S.pref.fiTheme=P.theme;save();nav('quiz','fiche');return fiRender()}
  if(k==='mix'){nav('clib');return Mod.quand('clib',()=>CLIB.view('mix'))}
  if(k==='qcm')return goQuiz(P.theme,'qcm');if(k==='ouv')return goQuiz(P.theme,'ouv');if(k==='fc')return goQuiz(P.theme,'cartes');if(k==='qcm2')return goQuiz('sv:'+P.sv2,'qcm');
  if(k.startsWith('cp:')){const x=P.cp[+k.slice(3)];return x.a?actOuvre(...x.a.split('|')):goQuiz('sv:'+x.k,'qcm')}
  if(k==='oral'){orScope=S.pref.orScope='cours';save();return nav('quiz','oral')}
  if(k==='dep'){nav('dep');const i=DEP.findIndex(x=>S.depBest[x.id]==null&&!actJamais({g:'dep',id:x.id}));return depStart(i<0?0:i)}
  const [kk,oid]=k.split('@');if(oid){const o=parcGet(oid);if(kk==='les')return parcOpen(oid,parcRow(oid).l?'e':'l');if(kk==='ver')return parcOpen(oid,'q');if(kk==='tes')return parcOpen(oid,'t');return kk==='p:w'?parcOpen(oid,'w'):pracGo(o,kk.slice(2))}
  if(k==='sr')return nav('sr');
  if(k==='cas'){nav('cas');const x=casNext();return x&&casOpen(x.id)}
  if(k==='cn'){nav('cmd');const m=$('#cmdMode [data-v="niv"]');return m&&m.click()}}
