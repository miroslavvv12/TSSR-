(()=>{const R={};for(const e of NetExos.E){for(let k=0;k<6;k++){const v=NetExos.vals(e,k>0),d=e.f(v),N=NetExos.start(e,v);
const ev=()=>d.goals.map(g=>{try{return !!g[1](N)}catch(x){return 'ERR '+x.message}});const a=ev();const errs=NetExos.apply(N,d.sol);
let bad='';for(const l of N.links){for(const [i,f] of [[0,1],[2,3]]){const o=N.devs[l[i]];if(o.kind!=='pc'&&!o.ifs[l[f]])bad+=l.join('/')+' '}}
const b=ev();const p=NetLab.unpack(NetLab.pack(N));const N2=p;const c=d.goals.map(g=>{try{return !!g[1](N2)}catch(x){return 'ERR '+x.message}});
const r={start:a.filter(x=>x===true).length,fail:b.map((x,i)=>x===true?null:i+':'+x).filter(Boolean),pack:c.map((x,i)=>x===true?null:i).filter(x=>x!=null),errs,bad,ov:Object.keys(N.pos).length,size:JSON.stringify(NetLab.pack(N)).length};
if(k===0||r.start||r.fail.length||r.pack.length||errs.length||bad)R[e.id+k]=r}}return R})()
