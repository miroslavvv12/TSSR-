window.__sim=()=>window.__T(`(()=>{const out={days:[],bad:[],lv:[],er:null},n30=[],n60=[];
const done=(o,k)=>{const [m,a]=k.split(':');const st=(key,f)=>{const d=parcJson(key);f(d);localStorage.setItem(key,JSON.stringify(d))};
 if(m==='net')st('tssr-netlab',d=>{d.ex=d.ex||{};d.ex[a]=Object.assign(d.ex[a]||{},{done:true})});else if(m==='cisco'||m==='linux')st('tssr-'+m,d=>{d.labs=d.labs||{};d.labs[a]=Object.assign(d.labs[a]||{},{done:true})});
 else if(m==='ws')st('tssr-winsrv',d=>{d.done=d.done||{};d.done[a]=1});else if(m==='vm'){S.vm=S.vm||{};S.vm[a]=Object.assign(S.vm[a]||{ok:{}},{done:1})}else if(m==='cas'){const r=casS().r;r[a]=Object.assign(r[a]||{},{n:[[1,15]]})}else if(m==='dep')S.depBest[a]=80;else if(m==='oral')S.orals=[...(S.orals||[]),{}];else if(m==='exam')S.exams=[...(S.exams||[]),{}];else{S.score[m]=S.score[m]||{ok:0,n:0};S.score[m].n+=(+a||1)}};
let day=0;
while(parcNext()&&day<120){day++;S.plan=null;const P=plan();
 for(const D of ['30','60','120']){S.pref.planDur=D;const L=planSteps(),t=L.reduce((a,x)=>a+x.min,0);(D==='30'?n30:D==='60'?n60:out.days).push(D==='120'?P.les+'x'+new Set(L.map(x=>x.oid).filter(Boolean)).size+':'+t:t);}
 go('plan');const L=planSteps();
 for(const x of L){if(x.ok||!x.oid)continue;const [kk,id]=x.k.split('@'),o=parcGet(id);
  if(kk.startsWith('p:')&&kk!=='p:w'){parcBase(o);done(o,kk.slice(2));continue}
  planGo(x.k);
  if(kk==='les'){$1('#pcNx').click();$1('#pcNx').click()}
  else if(kk==='ver'){for(let j=0;j<o.x.q.length;j++)$1('[data-pq="'+j+'"][data-o="0"]').click();if(!parcRow(id).qk)out.bad.push('ver '+id)}
  else if(kk==='tes'){$1('#ptGo').click();const n=$2('#parcBody .pq').length;if(n!==(o.proj?12:8))out.bad.push('n '+id+' '+n);const w=parcLvl();$2('#parcBody .pq').forEach(q=>q.querySelector('[data-o="0"]').click());$1('#ptEnd').click();if(!parcRow(id).ok)out.bad.push('test '+id);if(parcLvl()!==w)out.lv.push(day+': '+parcLvl())}
  else if(kk==='p:w'){const t=$1('#lvT');t.value='x '.repeat(100);t.oninput();$1('#lvGo').click();if($2('[data-lc]').length!==o.x.cr.length)out.bad.push('liv '+id)}}
 const st=planSteps().filter(x=>x.oid&&!x.ok);if(st.length)out.bad.push('reste '+st.map(x=>x.k).join())}
out.soirs=day;out.fin=parcNext();out.lvl=parcLvl();
S.plan=null;go('plan');out.apres=$1('#plBody').textContent.slice(0,300);go('home');out.home=$1('#homeCards').textContent.slice(0,260);S.parc.cur=null;go('parc');out.parc=$1('#parcBody').textContent.slice(0,300);
out.r30=[Math.min(...n30),Math.max(...n30)];out.r60=[Math.min(...n60),Math.max(...n60)];out.er=__er;return out})()`);
