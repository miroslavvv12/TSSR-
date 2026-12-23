/* Séance du soir (v3, 22/12/2026) : elle suit « Mon parcours ». S.plan = {v:3, d: jour, les: étape du parcours (ou null si tout est fini), lt: son nom, theme, theme2,
   B: étape du soir et suivantes [{id, pr: pratiques à faire au départ, l0 / t0 / w0: leçon, test, livrable déjà faits au départ}], due, fin, c: compteurs, done}.
   Trois durées (S.pref.planDur) : 120, 60 ou 30 minutes. Sans étape restante, on garde l'ancien programme (thème le plus faible). */
const PLAN_C=()=>({rev:0,fiche:0,qcm:0,ouv:0,fc:0,cn:0,sr:0,mix:0,qcm2:0,dep:0,oral:0});
function planWeak(a){const R=QTHEMES.filter(t=>t!==a&&t!=='Anglais technique').map(t=>({t,st:tStats([t])})).filter(x=>x.st.v>=3&&x.st.p<80).sort((x,y)=>x.st.p-y.st.p);return R.length?R[0].t:null}
function planBlk(o){const r=parcBase(o),s=parcSt(o);return{id:o.id,l0:!!r.l||s.ok,t0:s.ok,w0:!!(r.lv&&r.lv.v),pr:r.sk?[]:(o.x.p||[]).filter(k=>!pracInfo(o,k).ok)}}
function planSet(P,o){P.les=o?o.id:null;P.lt=o?o.x.t:null;P.theme=o?o.x.th:planTheme();P.theme2=o?planWeak(P.theme):planTheme2(P.theme);
P.B=[];if(o){const A=parcAll(),i=A.indexOf(o);P.B=[o,...A.slice(i+1).filter(x=>parcSt(x).go).slice(0,2)].map(planBlk)}return P}
function plan(){const t=today(),o=S.plan;if(o&&o.d===t&&o.v===3)return o;const same=o&&o.d===t;
  if(o&&!same&&!o.logged){S.planLog=S.planLog||[];S.planLog.unshift({d:o.d,theme:o.lt||o.theme,prat:'',done:!!o.done});S.planLog=S.planLog.slice(0,60)}
  if(!same)S.planN=(S.planN||0)+1;
  S.plan=planSet({v:3,d:t,lab:null,fin:['cas','oral','dep'][(S.planN||0)%3],due:Math.min(20,QUIZ.filter(isDue).length),c:Object.assign(PLAN_C(),same?o.c:{})},parcNext());save();return S.plan}
/* Après une séance finie, ou si l'étape est terminée : continuer avec la suite, le même soir */
function planMore(){const P=S.plan;planSet(P,parcNext());P.done=false;P.due=0;P.more=(P.more||0)+1;P.c=PLAN_C();save()}
function labDone(key,id){try{const x=(JSON.parse(localStorage.getItem(key)||'{}').labs||{})[id];return !!(x&&x.done)}catch(e){return false}}
const planDur=()=>({30:30,60:60})[S.pref.planDur]||120;
/* Une étape du parcours dans la soirée : leçon, questions, pratique, test. max = minutes à ne pas dépasser ; first = première étape de la soirée */
function planBlock(b,D,used,max,first){const o=parcGet(b.id),r=parcRow(o.id),L=[],add=(part,x)=>L.push(Object.assign({part,oid:o.id},x)),sum=()=>used+L.reduce((a,x)=>a+x.min,0),at='@'+o.id;let rest=0;
  if(!o.proj&&!b.l0){add(2,{k:'les'+at,ic:'📖',t:`Leçon : ${o.x.t}`,sub:'La leçon, puis l\'exemple. Prends ton temps.',min:Math.round(o.x.m*.6),ok:!!r.l&&!!r.e});
    add(2,{k:'ver'+at,ic:'❓',t:'Quatre questions pour vérifier',sub:'Tu peux te tromper et réessayer.',min:5,ok:!!r.qk})}
  const pr=b.pr.map(k=>Object.assign({key:k},pracInfo(o,k))),tm=b.t0?0:10;
  if(o.proj&&!b.w0&&D>30)pr.push({key:'w',ic:'📝',t:'Livrable : un écrit professionnel',sub:'Tu rédiges, puis tu compares avec un exemple.',min:25,ok:!!(r.lv&&r.lv.v)});
  let put=0;for(const x of pr){const long=D===30&&x.min>30;if((first&&!put&&(long?b.t0||o.proj:sum()+x.min<=D||(b.l0&&!L.length)))||sum()+x.min+tm<=max){add(3,Object.assign({},x,long?{sub:'Plus long que 30 minutes : avance un peu, tu reprendras un autre soir.'}:null,{k:'p:'+x.key+at}));put++}else rest++}
  if(!b.t0&&(sum()+tm<=max+8||!L.length))add(4,{k:'tes'+at,ic:'✅',t:o.proj?'Test de fin d\'étape':'Test de l\'étape',sub:o.proj?'12 questions sur toute l\'étape, 9 bonnes réponses pour valider.':'8 questions, 6 bonnes réponses pour valider.',min:10,ok:!!r.ok});
  return{L,rest}}
function planParc(P){const c=P.c,D=planDur(),okd=id=>!!(parcS().r[id]||{}).ok,sum=()=>L.reduce((a,x)=>a+x.min,0),max=D===120?104:D===60?52:28,due=Math.min(P.due,D===120?20:10);let L=[],rest=0;
  if(due)L.push({part:1,k:'rev',ic:'🔁',t:`${due} question${due>1?'s':''} à revoir`,sub:'Celles que tu risques d\'oublier.',min:Math.max(4,Math.round(due*.5)),ok:c.rev>=due,cnt:`${Math.min(c.rev,due)}/${due}`});
  P.B.forEach((b,i)=>{const o=parcGet(b.id);if(i&&(rest||D<120||o.proj||max-sum()<(b.l0?15:Math.round(o.x.m*.6)+15)))return;const x=planBlock(b,D,sum(),max,!i);L=L.concat(x.L);if(!i)rest=x.rest});
  if(D===120){const ex=[];if(OUV.some(x=>x.t===P.theme)&&!P.B[0].pr.some(k=>k.startsWith('ouv')))ex.push({k:'ouv',ic:'✍️',t:'Une question ouverte, comme à l\'examen',sub:'Rédige vraiment, puis compare avec la réponse modèle.',min:8,ok:c.ouv>=1});
    if(okd('ios'))ex.push({k:'cn',ic:'⌨️',t:'8 commandes Cisco',sub:'Pour garder la main.',min:6,ok:c.cn>=8,cnt:`${Math.min(c.cn,8)}/8`});
    if(okd('sr'))ex.push({k:'sr',ic:'🧮',t:'5 calculs de sous-réseaux',sub:'Un peu chaque soir, jusqu\'à l\'automatisme.',min:6,ok:c.sr>=5,cnt:`${Math.min(c.sr,5)}/5`});
    if(P.theme2)ex.push({k:'qcm2',ic:'🎯',t:`10 QCM sur ton point faible : ${P.theme2}`,sub:'Lis chaque explication.',min:9,ok:c.qcm2>=10,cnt:`${Math.min(c.qcm2,10)}/10`});
    for(const x of ex)if(sum()+x.min<=114)L.push(Object.assign({part:5},x))}
  return Object.assign(L,{rest})}
function planSteps(){const P=plan();if(P.les&&P.B&&P.B.length)return planParc(P);
  if(!P.lab&&typeof CiscoLabs!=='undefined'){P.lab=planLab(S.planN-1);save()}
  const c=P.c,D=planDur(),long=D===120,court=D===30,hasO=OUV.some(x=>x.t===P.theme),lab=P.lab||{k:'wait',label:'en préparation…'},due=Math.min(P.due,long?20:10),nq=long?20:10,L=[],add=(part,o)=>L.push(Object.assign({part},o));
  if(due)add(1,{k:'rev',ic:'🔁',t:`${due} question${due>1?'s':''} à revoir`,sub:'Celles que tu risques d\'oublier.',min:Math.max(4,Math.round(due*.5)),ok:c.rev>=due,cnt:`${Math.min(c.rev,due)}/${due}`});
  add(2,{k:'qcm',ic:'📝',t:`${nq} QCM : ${P.theme}`,sub:'Lis chaque explication, surtout quand tu as juste par hasard.',min:long?18:9,ok:c.qcm>=nq,cnt:`${Math.min(c.qcm,nq)}/${nq}`});
  if(hasO&&!court)add(2,{k:'ouv',ic:'✍️',t:`Une question ouverte : ${P.theme}`,sub:'Rédige vraiment, puis compare avec la réponse modèle.',min:8,ok:c.ouv>=1});
  if(!court)add(3,{k:'lab',ic:'🛠️',t:lab.label,sub:'Jusqu\'au bout, toutes les tâches.',min:30,ok:lab.k==='cisco'||lab.k==='linux'?labDone('tssr-'+lab.k,lab.id):false});
  if(long)add(3,{k:'sr',ic:'🧮',t:'8 calculs de sous-réseaux',sub:'Réseau, broadcast, plage, nombre d\'hôtes.',min:9,ok:c.sr>=8,cnt:`${Math.min(c.sr,8)}/8`});
  if(long&&P.theme2)add(5,{k:'qcm2',ic:'🎯',t:`10 QCM : ${P.theme2}`,sub:'Un thème à consolider.',min:10,ok:c.qcm2>=10,cnt:`${Math.min(c.qcm2,10)}/10`});
  if(long)add(5,P.fin==='oral'?{k:'oral',ic:'🎤',t:'Entretien technique : 5 questions',sub:'À voix haute, comme devant le jury.',min:12,ok:c.oral>=5,cnt:`${Math.min(c.oral,5)}/5`}:P.fin==='cas'?{k:'cas',ic:'🎓',t:'Une mise en situation type TSSR',sub:'Jusqu\'à ta note sur 20.',min:20,ok:c.cas>=1}:{k:'dep',ic:'🧰',t:'Un ticket de dépannage',sub:'Diagnostic, cause, correction, puis clôture du ticket.',min:12,ok:c.dep>=1});
  return L}
