/* Simulateur réseau — étape 15 : comparer ma configuration à la solution. Code original.
   Pour chaque équipement Cisco : la running-config de l'élève et celle de la solution sont découpées en blocs
   (ligne de 1er niveau + ses lignes en retrait) ; les lignes en retrait sont comparées sans tenir compte de l'ordre.
   Postes : adresse, masque, passerelle (ou DHCP). Résultat : lignes « = » (pareil), « - » (manque), « + » (en trop). */
(function(G){
const S=G.SIMU;if(!S||!S.IOS||!S.IOS._)return;
const {ip}=S;const {buildCfg}=S.IOS._;
const SKIP=/^(!|end|version |no service timestamps|service timestamps|Building configuration|Current configuration|spanning-tree extend system-id)/;
const isIOS=d=>d.type==='router'||d.type==='switch'||d.type==='mls';
function cfgLines(d){if(isIOS(d))return buildCfg(d,d.cfg.run).split('\n').filter(l=>l.trim()&&!SKIP.test(l.trim()));
 const c=d.cfg;if(c.dhcp)return['Adresse IP : DHCP (automatique)'];return[`Adresse IP : ${c.ip||'—'}`,`Masque : ${c.mask||'—'}`,`Passerelle : ${c.gw||'—'}`].concat(c.dns?[`DNS : ${c.dns}`]:[])}
function blocks(L){const B=[];let cur=null;for(const l of L){if(/^\s/.test(l)&&cur)cur.ch.push(l.trim());else{cur={h:l.trim(),ch:[]};B.push(cur)}}return B}
function diffDev(a,b){/* a = élève, b = solution */
 const A=blocks(a),Bs=blocks(b),rows=[];const used=new Set();
 for(const x of Bs){const i=A.findIndex((y,k)=>!used.has(k)&&y.h===x.h);
  if(i<0){rows.push({t:'-',l:x.h});x.ch.forEach(l=>rows.push({t:'-',l,in:1}));continue}
  used.add(i);const y=A[i],ys=new Set(y.ch),xs=new Set(x.ch);const ch=[];
  x.ch.forEach(l=>ch.push({t:ys.has(l)?'=':'-',l,in:1}));y.ch.forEach(l=>{if(!xs.has(l))ch.push({t:'+',l,in:1})});
  rows.push({t:ch.some(r=>r.t!=='=')?'~':'=',l:x.h},...ch)}
 A.forEach((y,k)=>{if(used.has(k))return;rows.push({t:'+',l:y.h});y.ch.forEach(l=>rows.push({t:'+',l,in:1}))});
 return{rows,miss:rows.filter(r=>r.t==='-').length,extra:rows.filter(r=>r.t==='+').length}}
/* snap = {id:{name,type,lines}} : photo de la configuration d'un réseau */
function snap(net){const o={};for(const d of Object.values(net.devs)){if(d.type==='hub')continue;o[d.id]={name:d.name,type:d.type,lines:cfgLines(d)}}return o}
function compare(net,sol){const me=snap(net),R=[];
 for(const id in sol){const s=sol[id],m=me[id];if(!m){R.push({id,name:s.name,type:s.type,gone:1,rows:s.lines.map(l=>({t:'-',l})),miss:s.lines.length,extra:0});continue}
  R.push(Object.assign({id,name:m.name,type:m.type},diffDev(m.lines,s.lines)))}
 return R.sort((a,b)=>(isIOS(b)?1:0)-(isIOS(a)?1:0)||a.name.localeCompare(b.name))}
/* solution d'un sujet d'ECF blanc : le sujet de départ + la solution complète */
function ecfSol(L){const N=S.Net.from(L.topo());N.run(2000);S.ECF.solve(L,N);return snap(N)}
S.CMP={snap,compare,ecfSol,cfgLines,diffDev};
})(typeof window!=='undefined'?window:globalThis);
