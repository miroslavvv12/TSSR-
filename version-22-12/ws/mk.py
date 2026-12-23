import json
W='../essai/ws_t1.html'
R=lambda f:open(f,encoding='utf-8-sig').read()
js=''.join(R(f) for f in('ad.js','ps1.js','ps2.js'))
t='''window.mkSh=(A,ans=[])=>{const o=[];const sh=new WsSh.Shell(()=>A,{out:(t,c)=>o.push((c?'['+c+'] ':'')+t),ask:async q=>{const v=ans.length?ans.shift():'';o.push(q.p+(q.secret?'***':v));return v},clear(){},bug:e=>o.push('BUG '+e.stack.slice(0,300))});sh.o=o;return sh};
window.go1=async(cmds,ans=[],A)=>{A=window.AA=A||window.AA||WsAD.vide();const sh=mkSh(A,ans);for(const c of cmds){sh.o.push('PS> '+c);const r=await sh.run(c);if(!r)sh.o.push('>> INCOMPLET')}return sh.o.join('\\n')};
window.cmpR=async()=>{const sh=mkSh(WsAD.vide()),D=[],n=s=>s.replace(/\\r/g,'').split('\\n').map(l=>l.trimEnd()).filter(Boolean).join('\\n');for(const x of REAL){sh.o.length=0;const r=await sh.run(x.c);const g=n(sh.o.join('\\n'));if(!r||g!==n(x.r))D.push({c:x.c,vrai:n(x.r),sim:r?g:'INCOMPLET'})}return {n:REAL.length,D}};'''
open(W,'w',encoding='utf-8').write('<!doctype html><meta charset=utf-8><body><script>'+js+'const REAL='+R('real.json').replace('</','<\\/')+';'+t+'</script>')
