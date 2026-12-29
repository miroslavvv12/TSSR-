/* =========================================================
   1. SOUS-RÉSEAUX
   ========================================================= */
const ipStr=n=>[n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].join('.');
const maskN=p=>p===0?0:(0xFFFFFFFF<<(32-p))>>>0;
// La virgule est acceptée comme point : le pavé numérique d'un clavier français peut taper une virgule.
function parseIP(s){const m=String(s).trim().replace(/,/g,'.').match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);if(!m)return null;const o=m.slice(1).map(Number);if(o.some(x=>x>255))return null;return((o[0]*16777216)+(o[1]<<16)+(o[2]<<8)+o[3])>>>0}
const parseInt2=s=>{const t=String(s).replace(/[\s.,]/g,'');return /^\d+$/.test(t)?Number(t):null};
const fmt=n=>n.toLocaleString('fr-FR');
function parsePrefix(s){s=String(s).trim().replace(/,/g,'.');if(s.includes('.')){const m=parseIP(s);if(m===null)return null;for(let p=0;p<=32;p++)if(maskN(p)===m)return p;return -1}const n=parseInt2(s.replace('/',''));return n}

let srMode=S.pref.srMode||'chrono', srLvl=S.pref.srLvl||'1', srEx=null, srDone=false;

function randomIP(lvl){
  if(lvl==='1')return parseIP(`192.168.${rnd(0,255)}.${rnd(1,254)}`);
  if(lvl==='2')return parseIP(`172.${rnd(16,31)}.${rnd(0,255)}.${rnd(1,254)}`);
  return parseIP(pick([`10.${rnd(0,255)}.${rnd(0,255)}.${rnd(1,254)}`,`${rnd(1,223)}.${rnd(0,255)}.${rnd(0,255)}.${rnd(1,254)}`]));
}
function exCalc(lvl){
  const p=lvl==='1'?rnd(24,30):lvl==='2'?rnd(16,30):rnd(8,30);
  const ip=randomIP(lvl), m=maskN(p), net=(ip&m)>>>0, bc=(net|(~m>>>0))>>>0;
  const hosts=2**(32-p)-2;
  const ipField=(id,label,v)=>({id,label,answer:ipStr(v),check:s=>parseIP(s)===v});
  const oct=Math.floor(p/8), steps=[`/${p} = ${p} bits à 1 dans le masque, soit <code>${ipStr(m)}</code>.`];
  if(p%8===0){steps.push(`Le masque tombe pile sur un octet : on recopie les ${oct} premiers octets, le reste passe à 0 pour le réseau et à 255 pour le broadcast.`)}
  else{
    const sh=24-8*oct, mv=(m>>>sh)&255, v=(ip>>>sh)&255, pas=256-mv, base=Math.floor(v/pas)*pas;
    steps.push(`Octet intéressant : le ${oct+1}<sup>e</sup>, où le masque vaut ${mv}. Pas (nombre magique) = 256 − ${mv} = <strong>${pas}</strong>.`);
    steps.push(`Dans l'IP, cet octet vaut ${v}. Le multiple de ${pas} juste en dessous est ${base} : réseau = ${base}, broadcast = ${base} + ${pas} − 1 = ${base+pas-1}.`);
    if(oct>0)steps.push(`Les octets avant restent identiques à l'IP.`);
    if(oct<3)steps.push(`Les octets après : 0 pour le réseau, 255 pour le broadcast.`);
  }
  steps.push(`Réseau <code>${ipStr(net)}</code> · broadcast <code>${ipStr(bc)}</code>.`);
  steps.push(`1<sup>re</sup> adresse = réseau + 1 → <code>${ipStr(net+1)}</code> ; dernière = broadcast − 1 → <code>${ipStr(bc-1)}</code>.`);
  steps.push(`Hôtes utilisables = 2<sup>${32-p}</sup> − 2 = <strong>${fmt(hosts)}</strong> (on retire le réseau et le broadcast).`);
  return{eyebrow:'Calcul d\'adresses',ip:ipStr(ip),p,maskS:ipStr(m),q:`Pour l'adresse <span class="ip">${ipStr(ip)}/${p}</span>, trouve :`,steps,fields:[
    {id:'mask',label:'Masque en décimal',answer:ipStr(m),check:s=>parseIP(s)===m||parsePrefix(s)===p&&s.includes('.')},
    ipField('net','Adresse réseau',net),ipField('bc','Adresse de broadcast',bc),
    ipField('first','1re adresse utilisable',net+1),ipField('last','Dernière adresse utilisable',bc-1),
    {id:'hosts',label:'Nombre d\'hôtes utilisables',answer:fmt(hosts),check:s=>parseInt2(s)===hosts}]};
}
function exDec(lvl){
  const bases=lvl==='1'?[[`192.168.${rnd(0,255)}.0`,24]]:lvl==='2'?[[`172.${rnd(16,31)}.0.0`,16],[`192.168.${rnd(0,255)}.0`,24]]:[[`10.0.0.0`,8],[`172.${rnd(16,31)}.0.0`,16]];
  const [b,bp]=pick(bases);
  if(Math.random()<.5){
    const maxBits=Math.min(30-bp,lvl==='3'?14:lvl==='2'?8:6), bits=rnd(1,maxBits);
    const n=bits===1?2:rnd(2**(bits-1)+1,2**bits), np=bp+bits, h=2**(32-np)-2;
    return{eyebrow:'Découpage par nombre de sous-réseaux',q:`Tu dois découper <span class="ip">${b}/${bp}</span> en <strong>${n} sous-réseaux</strong> de même taille, aussi grands que possible.`,
      steps:[`Il faut 2<sup>n</sup> ≥ ${n}. Avec n = ${bits} : 2<sup>${bits}</sup> = ${2**bits} ≥ ${n}${bits>1?` (alors que 2<sup>${bits-1}</sup> = ${2**(bits-1)} ne suffit pas)`:''}.`,
        `On emprunte ${bits} bit(s) à la partie hôte : /${bp} + ${bits} = <strong>/${np}</strong>, masque <code>${ipStr(maskN(np))}</code>.`,
        `Hôtes par sous-réseau = 2<sup>${32-np}</sup> − 2 = <strong>${fmt(h)}</strong>.`],
      fields:[{id:'p',label:'Nouveau masque (/xx ou décimal)',answer:`/${np} (${ipStr(maskN(np))})`,check:s=>parsePrefix(s)===np},
        {id:'h',label:'Hôtes utilisables par sous-réseau',answer:fmt(h),check:s=>parseInt2(s)===h}]};
  }else{
    const hb=rnd(2,Math.min(32-bp-1,lvl==='1'?7:lvl==='2'?12:20)), need=rnd(2**(hb-1)-1,2**hb-2), np=32-hb, count=2**(np-bp);
    return{eyebrow:'Découpage par nombre d\'hôtes',q:`À partir de <span class="ip">${b}/${bp}</span>, chaque sous-réseau doit accueillir <strong>${fmt(need)} hôtes</strong>. Choisis le plus petit sous-réseau possible.`,
      steps:[`Il faut 2<sup>h</sup> − 2 ≥ ${fmt(need)}. Avec h = ${hb} : 2<sup>${hb}</sup> − 2 = ${fmt(2**hb-2)} ≥ ${fmt(need)}${hb>2?`, alors que 2<sup>${hb-1}</sup> − 2 = ${fmt(2**(hb-1)-2)} ne suffit pas`:''}.`,
        `On garde ${hb} bits d'hôte : 32 − ${hb} = <strong>/${np}</strong>, masque <code>${ipStr(maskN(np))}</code>.`,
        `Nombre de sous-réseaux obtenus = 2<sup>${np} − ${bp}</sup> = <strong>${fmt(count)}</strong>.`],
      fields:[{id:'p',label:'Masque (/xx ou décimal)',answer:`/${np} (${ipStr(maskN(np))})`,check:s=>parsePrefix(s)===np},
        {id:'c',label:`Nombre de sous-réseaux dans le /${bp}`,answer:fmt(count),check:s=>parseInt2(s)===count}]};
  }
}
// Masque générique (wildcard) et commande network d'EIGRP / OSPF : calcul, ou « dépannage » d'une ligne network
function exWild(lvl){
  const p=lvl==='1'?pick([24,25,26,27,28,30]):lvl==='2'?rnd(20,30):rnd(9,30);
  const ip=randomIP(lvl), m=maskN(p), w=(~m)>>>0, net=(ip&m)>>>0, mo=ipStr(m).split('.').map(Number);
  const oct=Math.floor(p/8), base=[`/${p} = ${p} bits à 1, soit le masque <code>${ipStr(m)}</code>.`];
  if(p%8===0)base.push(`Le masque tombe pile sur un octet : adresse du réseau = les ${oct} premiers octets de l'IP, puis des 0 → <code>${ipStr(net)}</code>.`);
  else{const sh=24-8*oct,mv=(m>>>sh)&255,v=(ip>>>sh)&255,pas=256-mv,b=Math.floor(v/pas)*pas;
    base.push(`Octet intéressant : le ${oct+1}<sup>e</sup> (masque ${mv}). Taille du bloc = 256 − ${mv} = <strong>${pas}</strong>. Dans l'IP cet octet vaut ${v}, qui est dans le bloc ${b}–${b+pas-1} → adresse du réseau <code>${ipStr(net)}</code>.`)}
  base.push(`Masque générique = 255 − chaque octet du masque : ${mo.map(o=>`255 − ${o} = <strong>${255-o}</strong>`).join(' ; ')} → <code>${ipStr(w)}</code>. Dans un masque générique, 0 = « ce bit doit être identique », 1 = « ce bit est libre ».`);
  const cmd=`network ${ipStr(net)} ${ipStr(w)}`, normC=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
  if(Math.random()<.6){
    base.push(`La commande, en mode <code>R1(config-router)#</code> (après router eigrp &lt;AS&gt;) : <code>${cmd}</code>. Elle active EIGRP sur toute interface dont l'adresse tombe dans ce réseau, et annonce ce réseau aux voisins. Pour OSPF, on ajoute la zone : <code>${cmd} area 0</code>.`);
    return{eyebrow:'Masque générique et network',q:`L'interface G0/1 de R1 a l'adresse <span class="ip">${ipStr(ip)}/${p}</span>. Trouve de quoi écrire la ligne network d'EIGRP :`,steps:base,fields:[
      {id:'net',label:'Adresse du réseau',answer:ipStr(net),check:s=>parseIP(s)===net},
      {id:'w',label:'Masque générique',answer:ipStr(w),check:s=>parseIP(s)===w},
      {id:'cmd',txt:1,label:'Commande complète (mode routeur EIGRP)',answer:cmd,check:s=>normC(s)===cmd}]};
  }
  // Dépannage : la ligne network donnée couvre-t-elle l'interface ?
  const err=pick(['ok','mask','next','prev','host']), sz=2**(32-p);
  let ln, why;
  if(err==='ok'){ln=cmd;why='La ligne est juste : même adresse de réseau et masque générique exact.'}
  else if(err==='mask'){ln=`network ${ipStr(net)} ${ipStr(m)}`;why=`La ligne contient le masque de sous-réseau (${ipStr(m)}) au lieu du masque générique. IOS 15 le convertit tout seul pour EIGRP, mais pas pour OSPF ni pour les ACL : prends l'habitude d'écrire ${ipStr(w)}.`}
  else if(err==='next'){const n2=(net+sz)>>>0;ln=`network ${ipStr(n2)} ${ipStr(w)}`;why=`${ipStr(n2)} est le réseau SUIVANT (bloc d'après) : l'interface ${ipStr(ip)} n'y est pas, donc elle n'est pas activée.`}
  else if(err==='prev'&&net>=sz){const n2=(net-sz)>>>0;ln=`network ${ipStr(n2)} ${ipStr(w)}`;why=`${ipStr(n2)} est le réseau PRÉCÉDENT : l'interface ${ipStr(ip)} n'y est pas, donc elle n'est pas activée.`}
  else{ln=`network ${ipStr(ip)} 0.0.0.0`;why=`Avec 0.0.0.0, la ligne ne vise que l'adresse exacte ${ipStr(ip)} : elle active bien l'interface, mais ce n'est pas la forme attendue en TP (adresse du réseau + masque générique du /${p}).`}
  const actif=err==='ok'||err==='mask'||err==='host'||(err==='prev'&&net<sz);
  if(err==='prev'&&net<sz){ln=cmd;why='La ligne est juste : même adresse de réseau et masque générique exact.'}
  const good=ln===cmd;
  base.push(`On compare avec la ligne du routeur : <code>${esc(ln)}</code>. ${why}`);
  base.push(good?`Verdict : rien à corriger.`:`Verdict : à corriger. En mode <code>R1(config-router)#</code> : <code>no ${esc(ln)}</code> puis <code>${cmd}</code>.`);
  return{eyebrow:'Dépannage d\'une ligne network',q:`G0/1 de R1 a l'adresse <span class="ip">${ipStr(ip)}/${p}</span>. Dans <code>router eigrp 10</code>, on trouve : <code>${esc(ln)}</code>.`,steps:base,fields:[
    {id:'act',txt:1,label:'Cette ligne active-t-elle EIGRP sur G0/1 ? (oui / non)',answer:actif?'oui':'non',check:s=>/^o/i.test(s.trim())===actif&&/^(o|n)/i.test(s.trim())},
    {id:'cmd',txt:1,label:'La ligne juste (attendue en TP)',answer:cmd,check:s=>normC(s)===cmd}]};
}
function srNew(){
  srEx=srC?srTire():srMode==='dec'?exDec(srLvl):srMode==='wild'?exWild(srLvl):exCalc(srLvl);srDone=false;
  $('#srEyebrow').textContent=srEx.eyebrow;$('#srQ').innerHTML=srEx.q;$('#srFb').hidden=true;
  $('#srFields').innerHTML=srEx.fields.map(f=>`<label>${esc(f.label)}<input type="text" id="sr_${f.id}" inputmode="${f.txt?'text':'decimal'}" autocomplete="off" autocapitalize="off" spellcheck="false"><span class="hint" id="srh_${f.id}" hidden></span></label>`).join('');
  $$('#srFields input').forEach((inp,i,all)=>inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();i<all.length-1&&!all[i+1].value?all[i+1].focus():srCheck()}});if(srC)srBande();
}
function srReveal(){const fb=$('#srFb');fb.className='fb';fb.innerHTML=`<strong>Correction pas à pas</strong><ol class="steps">${srEx.steps.map(s=>`<li>${s}</li>`).join('')}</ol>`;fb.hidden=false}
function srCheck(){
  let all=true;
  srEx.fields.forEach(f=>{const inp=$('#sr_'+f.id),h=$('#srh_'+f.id),ok=inp.value.trim()!==''&&f.check(inp.value);all=all&&ok;
    inp.className=ok?'ok':'ko';h.hidden=ok;h.className='hint ko';h.textContent='→ '+f.answer});
  if(!srDone){const k=all?'':srFaute();tally('sr',all);srDone=true;if(!srC)SERIE('jeux','sr',all,srLvl==='1'?{m:2}:undefined);if(k&&!(srC&&srC.k===k))ERREURS.vu('sr:'+k,SRE[k].n,'sr:'+srQs(),'');srPas(all)}
  srReveal();$('#srFb').classList.add(all?'ok':'ko');
  $('#srFb').insertAdjacentHTML('afterbegin',`<span class="verdict ${all?'ok':'ko'}">${all?'Tout est juste.':'Il y a des erreurs, regarde la correction.'}</span>`);
}
$('#srCheck').onclick=srCheck;
/* Ce qui distingue un calcul d'un autre : les nombres de la question */
const srQs=()=>$('#srQ').textContent.replace(/[^\d./]+/g,' ').trim().slice(0,60);
$('#srShow').onclick=()=>{if(!srDone){tally('sr',false);srDone=true;if(!srC)SERIE('jeux','sr',false,srLvl==='1'?{m:2}:undefined);srPas(false,1)}srEx.fields.forEach(f=>{const h=$('#srh_'+f.id);h.hidden=false;h.className='hint';h.textContent='→ '+f.answer});srReveal()};
$('#srNext').onclick=srNew;

