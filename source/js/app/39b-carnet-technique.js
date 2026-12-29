/* ---------- Mon carnet technique : commandes, procédures et notes de l'élève, reliées aux savoir-faire ----------
   S.nt = [{id, k: 'c' commande | 'p' procédure | 'n' note, t: titre ou commande, x: contenu, q: où la taper et le piège | comment vérifier, sv: [savoir-faire], d: créée, m: modifiée (jours)}].
   S.ntb = la fiche en cours d'écriture : gardée à chaque frappe, rendue à la prochaine ouverture. Tout est dans la sauvegarde, rien ne sort du PC. */
S.nt=S.nt||[];
const NTG={c:{n:'Commande',ic:'term',t:'La commande',x:'À quoi elle sert',q:'Où la taper, et le piège à éviter',pt:'show vlan brief'},
 p:{n:'Procédure',ic:'list',t:'Le titre',x:'Les étapes, une par ligne',q:'Comment vérifier que ça marche',pt:'Remettre un port dans le bon VLAN'},
 n:{n:'Note',ic:'pen',t:'Le titre',x:'Le texte',q:'',pt:'Différence entre /24 et /25'}};
/* Un mot connu propose un savoir-faire. Il est proposé, jamais choisi à ta place. */
const NTM=[[/trunk/,'trunk'],[/vlan/,'vlan'],[/spanning-tree|bpdu/,'stp'],[/channel-group|port-channel|etherchannel/,'etherchannel'],[/router ospf|\bospf/,'ospf'],[/router eigrp|\beigrp/,'eigrp'],[/router rip|\brip\b/,'rip'],[/standby \d|glbp|hsrp/,'passerelle'],[/ip nat|\bnat\b/,'nat'],
 [/access-list|access-group|\bacl\b/,'acl'],[/ipv6/,'ipv6'],[/crypto|tunnel|wireguard|\bwg\b|\bvpn/,'vpn'],[/port-security|dhcp snooping|arp inspection/,'secuswitch'],[/ip ssh|transport input|crypto key/,'sshcisco'],[/ip route|show ip route|route statique/,'routage'],[/logging|snmp|ntp server|tftp/,'admreseau'],
 [/get-ad|new-ad|set-ad|unlock-ad|dsa\.msc/,'annuaire'],[/gpupdate|gpresult|-gpo|\bgpo\b/,'gpo'],[/icacls|ntfs/,'ntfs'],[/smbshare|net use|partage/,'partage'],[/dhcp/,'dhcp'],[/nslookup|\bdig\b|dnsserver|\bdns\b/,'dns'],
 [/chmod|chown|setfacl|umask/,'lxdroits'],[/useradd|usermod|adduser|sudo|passwd/,'lxcomptes'],[/ssh-keygen|ssh-copy-id|sshd|\bssh /,'lxssh'],[/systemctl|\bapt\b|dpkg/,'lxservices'],[/nginx|apache/,'lxweb'],[/smbpasswd|testparm|samba/,'lxpartage'],[/mysql|mariadb/,'lxbase'],[/crontab|schtasks|scheduledtask/,'taches'],[/journalctl|get-winevent|eventvwr/,'journaux'],[/fdisk|mkfs|lvextend|fstab|mount /,'lxdisques'],[/ip a\b|ip addr|netplan|ifconfig/,'lxreseau'],[/\bls\b|\bcp\b|\bmv\b|\bgrep\b|\bfind\b/,'lxfichiers'],[/diskpart/,'disque'],[/tasklist|services\.msc|sc query|get-service/,'windows'],[/ipconfig|ip address|masque|passerelle/,'ip'],[/hostname|enable secret|copy run|running-config/,'ios']];
const ntDevine=t=>{const n=nk(t),f=NTM.find(([r])=>r.test(n));return f&&SAVI[f[1]]?f[1]:''};
/* Le savoir-faire d'une activité. Pour une panne : « trouver une cause », car nommer l'autre la donnerait. */
const ntSav=([g,id])=>{const L=savDe(g,id);return!L.length?[]:actPanne({g,id})?['diag']:[L[0].id]};
const ntTrouve=id=>S.nt.find(e=>e.id===id),ntMeme=t=>nk(t).replace(/\s+/g,' ').trim();
const ntTxt=t=>esc(t).replace(/`([^`\n]+)`/g,'<code>$1</code>');
const ntEtapes=x=>String(x||'').split('\n').map(l=>l.replace(/^\s*(?:\d+[.)]|[-•*])\s+/,'').trim()).filter(Boolean);
/* Le contenu d'une fiche, à l'écran et sur le papier */
function ntCorps(e){return(e.x?e.k==='p'?`<ol class="nt-et">${ntEtapes(e.x).map(l=>`<li>${ntTxt(l)}</li>`).join('')}</ol>`:`<p class="nt-x">${ntTxt(e.x)}</p>`:'')+(e.q?`<p class="nt-q"><b>${esc(NTG[e.k].q)}</b>${ntTxt(e.q)}</p>`:'')+(e.x||e.q?'':'<p class="empty">Cette fiche n\'a pas encore de contenu.</p>')}
const ntTitre=e=>e.k==='c'?`<code>${esc(e.t)}</code>`:esc(e.t);

/* ---------- La liste ---------- */
let ntF={q:'',k:''},ntOuv=null,ntSup=null;
/* Les fiches qui répondent à la recherche, rangées sous leur premier savoir-faire, dans l'ordre du référentiel */
function ntGroupes(){const W=nk(ntF.q).split(/\s+/).filter(Boolean),L=S.nt.filter(e=>NTG[e.k]&&(!ntF.k||e.k===ntF.k)&&(!W.length||(h=>W.every(w=>h.includes(w)))(ntFoin(e)))),G=[];
  for(const s of[...SAV,null]){const M=L.filter(e=>{const p=e.sv.find(k=>SAVI[k]);return s?p===s.id:!p}).sort((a,b)=>nk(a.t).localeCompare(nk(b.t)));if(M.length)G.push([s,M])}
  return{n:L.length,G}}
const ntFoin=e=>nk([e.t,e.x,e.q,...e.sv.map(k=>SAVI[k]?SAVI[k].n:'')].join(' '));
function ntRender(){if(!$('#ntL'))return;const vide=!S.nt.length,R=ntGroupes(),B=$('#ntL');$('#ntFil').hidden=vide;$('#ntImp').disabled=!R.n;$('#ntImp').textContent=R.n&&R.n<S.nt.length?`Exporter ces ${R.n} fiches en PDF`.replace('ces 1 fiches','cette fiche'):'Exporter en PDF';
  if($('#ntQ').value!==ntF.q)$('#ntQ').value=ntF.q;chips('ntK',ntF.k,v=>{ntF.k=v;ntRender()});
  const b=S.ntb;$('#ntBr').innerHTML=b?`<div class="card nt-br"><p><b>Une fiche n'est pas terminée</b> : ${b.t?esc(String(b.t).slice(0,90)):'sans titre'}</p><div class="actions"><button class="btn primary" data-br="1">Reprendre</button><button class="btn" data-br="0">Jeter</button></div></div>`:'';
  $$('#ntBr [data-br]').forEach(x=>x.onclick=()=>{if(+x.dataset.br)return ntForme(S.ntb);S.ntb=null;save();ntRender()});
  if(vide){B.innerHTML=`<div class="card nt-0"><h3>Ton carnet est vide</h3><p>Écris-y ce que tu veux retrouver au travail : une commande que tu oublies, les étapes d'une réparation, une règle à retenir. Reformuler avec tes mots fait déjà réviser.</p><p>Dans un lab, le bouton ${svgI('pen')} au-dessus du terminal ouvre une fiche avec tes dernières commandes. Le Décodeur et le bilan d'un ticket peuvent aussi y ranger une fiche.</p></div>`;return}
  B.innerHTML=(R.n?R.G.map(([s,M])=>`<section class="card nt-g"><header><h3>${s?typo(esc(s.n)):'Sans savoir-faire'}</h3>${s?`<button class="link" data-sv="${s.id}">Mon niveau</button>`:''}</header>${M.map(e=>`<details class="nt-f" data-id="${esc(e.id)}"${e.id===ntOuv?' open':''}><summary>${svgI(NTG[e.k].ic)}<span class="n">${ntTitre(e)}</span><small>${NTG[e.k].n}</small></summary><div class="nt-d"></div></details>`).join('')}</section>`).join('')
    :`<p class="empty">Aucune fiche ne contient « ${esc(ntF.q)} »${ntF.k?` parmi les ${NTG[ntF.k].n.toLowerCase()}s`:''}.</p>`);
  const remplit=d=>{const e=ntTrouve(d.dataset.id),D=d.querySelector('.nt-d');if(!e||D.firstChild)return;const cis=e.k==='c'&&/^(show|sh|no|ip|ipv6|interface|int|router|vlan|switchport|spanning-tree|access-list|enable|conf|copy|chmod|chown|ls|cp|mv|systemctl|apt|sudo|grep|find|useradd|usermod|journalctl|tar|mount|crontab|ssh)\b/i.test(e.t);
    D.innerHTML=`${ntCorps(e)}${e.sv.length>1?`<p class="nt-sv">Aussi relié à : ${e.sv.slice(1).filter(k=>SAVI[k]).map(k=>`<button class="link" data-sv="${k}">${typo(esc(SAVI[k].n))}</button>`).join(', ')}</p>`:''}<div class="actions"><button class="btn mini" data-ed>Modifier</button><button class="btn mini" data-cp>Copier</button>${cis?'<button class="btn mini" data-dec>Décoder</button>':''}<button class="btn mini" data-su>Supprimer</button><small>${e.m!==e.d?'Modifiée':'Écrite'} le ${cpJour(+e.m||+e.d)}</small></div>`;
    const q=s=>D.querySelector(s);q('[data-ed]').onclick=()=>ntForme(e);if(q('[data-dec]'))q('[data-dec]').onclick=()=>decOpen(e.t);
    q('[data-cp]').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(e.k==='c'?e.t:ntBrut(e));ok=true}catch(x){}toast(ok?'Copié.':'Copie impossible ici : sélectionne le texte.')};
    q('[data-su]').onclick=x=>{const b=x.currentTarget;if(ntSup!==e.id){ntSup=e.id;b.textContent='Confirmer : supprimer';setTimeout(()=>{if(ntSup===e.id)ntSup=null;if(b.isConnected)b.textContent='Supprimer'},5000);return}ntSup=null;S.nt=S.nt.filter(y=>y.id!==e.id);ntChange();toast('Fiche supprimée.')};
    D.querySelectorAll('[data-sv]').forEach(b=>b.onclick=()=>compVoir(b.dataset.sv))};
  B.querySelectorAll('.nt-f').forEach(d=>{if(d.open)remplit(d);d.ontoggle=()=>{if(d.open)remplit(d)}});B.querySelectorAll('header [data-sv]').forEach(b=>b.onclick=()=>compVoir(b.dataset.sv))}
const ntBrut=e=>[e.t,e.k==='p'?ntEtapes(e.x).map((l,i)=>`${i+1}. ${l}`).join('\n'):e.x,e.q?`${NTG[e.k].q} : ${e.q}`:''].filter(Boolean).join('\n\n');
function ntChange(){SIDX=null;save();if(Volet.vu('notes'))ntRender();if(Volet.vu('comp'))compRender()}
function ntOuvre(id){ntF={q:'',k:''};ntOuv=id;if(S.pref.tab==='notes'&&Volet.vu('notes'))ntRender();else navBtn('notes').click();setTimeout(()=>{const d=[...document.querySelectorAll('#ntL .nt-f')].find(x=>x.dataset.id===id);if(d){d.scrollIntoView({block:'center'});d.querySelector('summary').focus({preventScroll:true})}ntOuv=null},0)}

/* ---------- La fiche en cours d'écriture : une fenêtre, ouverte de partout ----------
   o : une fiche à modifier (id), un brouillon, ou ce qui est déjà connu {k, t, x, q, sv, der: [dernières commandes]} */
let ntD=null;
function ntForme(o){o=o||{};let der=o.der||[];const e={id:o.id||'',k:NTG[o.k]?o.k:'c',t:o.t||'',x:o.x||'',q:o.q||'',sv:(o.sv||[]).filter(k=>SAVI[k])},dep=JSON.stringify(e);
  if(!ntD){ntD=document.createElement('dialog');ntD.className='nt-dl';ntD.setAttribute('aria-labelledby','ntH');document.body.appendChild(ntD);ntD.addEventListener('close',()=>{if(Volet.vu('notes'))ntRender()})}
  const lit=()=>{ntD.querySelectorAll('[data-c]').forEach(i=>{e[i.dataset.c]=i.value})},pose=()=>{S.ntb=JSON.stringify(e)!==dep&&(e.t+e.x+e.q).trim()?{...e,sv:e.sv.slice()}:null;save()},garde=()=>{lit();pose()};
  const champ=(c,l,n,ph)=>`<label class="nt-l">${l}${n?`<textarea class="castx" rows="${n}" data-c="${c}" maxlength="8000">${esc(e[c])}</textarea>`:`<input type="text" class="sein${e.k==='c'?' mono':''}" data-c="${c}" maxlength="300" value="${esc(e[c])}" placeholder="${esc('Ex. : '+ph)}" autocomplete="off" spellcheck="false">`}</label>`;
  function peint(foc){const G=NTG[e.k],y=ntD.scrollTop;
    ntD.innerHTML=`<form method="dialog" class="nt-fo"><h2 id="ntH">${e.id?'Modifier la fiche':'Nouvelle fiche'}</h2><div class="seg" role="group" aria-label="Genre de fiche">${Object.entries(NTG).map(([k,g])=>`<button type="button" data-k="${k}" aria-pressed="${k===e.k}">${g.n}</button>`).join('')}</div>
     ${der.length&&e.k==='c'?`<div class="nt-der"><span class="lout">Tes dernières commandes</span>${der.map((c,i)=>`<button type="button" class="chip mono" data-der="${i}">${esc(c)}</button>`).join('')}</div>`:''}
     ${champ('t',G.t,0,G.pt)}${champ('x',G.x,e.k==='c'?3:7)}${G.q?champ('q',G.q,2):''}<p class="empty">Une commande entre \`accents graves\` s'affiche comme du code.</p>
     <div class="nt-sf"><label class="nt-l">Savoir-faire reliés<select data-s><option value="">Ajouter…</option>${TCOMP.map((c,i)=>`<optgroup label="${esc(c.n)}">${SAV.filter(s=>s.c[0]===i&&!e.sv.includes(s.id)).map(s=>`<option value="${s.id}">${esc(s.n)}</option>`).join('')}</optgroup>`).join('')}</select></label><div data-sl></div></div>
     <p class="nt-er" role="alert"></p><div class="actions"><button type="submit" class="btn primary" data-ok>Enregistrer</button><button type="button" class="btn" data-non>Fermer</button><small>${e.id?'':'Si tu fermes, ce que tu as écrit est gardé pour plus tard.'}</small></div></form>`;
    const q=s=>ntD.querySelector(s),qa=s=>ntD.querySelectorAll(s);
    const sav=()=>{const g=ntDevine(e.t)||ntDevine(e.x);q('[data-sl]').innerHTML=e.sv.map(k=>`<button type="button" class="chip" data-r="${k}" aria-label="Retirer : ${esc(SAVI[k].n)}">${typo(esc(SAVI[k].n))}${svgI('x')}</button>`).join('')+(g&&!e.sv.includes(g)?`<button type="button" class="chip nt-pr" data-a="${g}">${svgI('plus')}${typo(esc(SAVI[g].n))}</button>`:'');
      qa('[data-r]').forEach(b=>b.onclick=()=>{lit();e.sv=e.sv.filter(k=>k!==b.dataset.r);garde();peint('[data-s]')});const a=q('[data-a]');if(a)a.onclick=()=>{lit();e.sv.push(g);garde();peint('[data-s]')}};sav();
    qa('[data-c]').forEach(i=>i.oninput=()=>{garde();q('.nt-er').textContent='';if(i.dataset.c!=='q')sav()});
    qa('[data-k]').forEach(b=>b.onclick=()=>{lit();e.k=b.dataset.k;garde();peint(`[data-k="${e.k}"]`)});qa('[data-der]').forEach(b=>b.onclick=()=>{lit();e.t=der[+b.dataset.der];pose();peint('[data-c="x"]')});
    q('[data-s]').onchange=x=>{lit();if(x.target.value)e.sv.push(x.target.value);garde();peint('[data-s]')};q('[data-non]').onclick=()=>ntD.close();
    q('form').onsubmit=x=>{x.preventDefault();lit();e.t=e.t.trim();const dit=(t,c)=>{q('.nt-er').textContent=t;q(`[data-c="${c}"]`).focus()};
      if(!e.t)return dit(e.k==='c'?'Écris la commande : c\'est elle qui sert de titre.':'Donne un titre : c\'est lui que tu chercheras.','t');
      if(!(e.x+e.q).trim())return dit(e.k==='p'?'Écris au moins une étape.':'Écris au moins une phrase avec tes mots.','x');
      const m=S.nt.find(y=>y.id!==e.id&&y.k===e.k&&ntMeme(y.t)===ntMeme(e.t));if(m)return dit(e.k==='c'?'Cette commande est déjà dans ton carnet. Complète plutôt sa fiche.':'Une fiche porte déjà ce titre. Change-le, ou complète l\'autre.','t');
      const v={k:e.k,t:e.t,x:e.x.trim(),q:NTG[e.k].q?e.q.trim():'',sv:e.sv.slice(),m:PROG.jour()},a=e.id&&ntTrouve(e.id);if(a)Object.assign(a,v);else S.nt.push({id:e.id=`n${Date.now()}${Math.floor(Math.random()*1e3)}`,...v,d:PROG.jour()});
      S.ntb=null;ntOuv=e.id;ntChange();ntD.close();toast(a?'Fiche modifiée.':'Fiche ajoutée à ton carnet.')};
    ntD.scrollTop=y;if(foc)q(foc).focus()}
  peint();if(!ntD.open)ntD.showModal();ntD.querySelector(`[data-c="${e.t?'x':'t'}"]`).focus()}
/* Une fiche venue d'ailleurs. act : [genre, identifiant] de l'exercice. Un brouillon en attente n'est jamais écrasé. */
window.CARNET={neuf(o){o={...o};if(o.act&&!o.sv)o.sv=ntSav(o.act);const d=o.k==='c'&&o.t&&S.nt.find(e=>e.k==='c'&&ntMeme(e.t)===ntMeme(o.t));if(d){toast('Cette commande est déjà dans ton carnet.');return ntForme(d)}
  if(S.ntb){toast('Ta fiche non terminée d\'abord : enregistre-la, ou jette-la dans « Mon carnet ».');return ntForme(S.ntb)}ntForme(o)}};
/* Dans un lab : le bouton « Noter », avec les dernières commandes tapées */
const NTV={ciView:'cisco',lxView:'linux',nlView:'net',wsView:'ws'};
$$('.labview .labtools').forEach(o=>{const V=o.closest('.labview'),b=document.createElement('button');b.type='button';b.className='tb nt-b';b.title='Noter dans mon carnet';b.setAttribute('aria-label','Noter dans mon carnet');b.innerHTML=svgI('pen');o.prepend(b);
  b.onclick=()=>{const I=[...V.querySelectorAll('.term-in :is(input,textarea)')].find(i=>i.tapees&&i.offsetParent),H=I?I.tapees():[],der=[...new Set(H.slice().reverse().map(x=>String(x).trim()).filter(x=>x.length>3&&!x.includes('\n')))].slice(0,5),id=V.dataset.lab||'';CARNET.neuf({k:der.length?'c':'n',der,act:V.closest('section').hidden||!id?null:[NTV[V.id],id]})}});

/* ---------- Le PDF : la page d'impression du navigateur, avec une mise en page à part. Sert aussi à « Mon niveau réel » ---------- */
function imprime(nom,sous,html){const H=document.documentElement,titre=document.title,th=H.dataset.theme,P=document.createElement('div');P.id='ntPdf';P.innerHTML=`<header><h1>${esc(nom)}</h1><p>${esc(sous)}</p></header>${html}`;
  document.body.appendChild(P);document.body.classList.add('impr');H.dataset.theme='light';document.title=nom+' '+new Date().toLocaleDateString('fr-CA');
  addEventListener('afterprint',()=>{P.remove();document.body.classList.remove('impr');if(th)H.dataset.theme=th;else delete H.dataset.theme;document.title=titre},{once:true});
  window.print()}
function ntImprime(){const R=ntGroupes(),q=ntF.q.trim();if(!R.n)return;
  imprime('Carnet technique',`${plur(R.n,'fiche')}, le ${cpJour(PROG.jour())}${q?`. Recherche : « ${q} »`:''}${ntF.k?`. ${NTG[ntF.k].n}s seulement`:''}`,R.G.map(([s,M])=>`<section><h2>${s?typo(esc(s.n)):'Sans savoir-faire'}</h2>${M.map(e=>`<article><h3>${ntTitre(e)}</h3>${ntCorps(e)}</article>`).join('')}</section>`).join(''))}
$('#ntPlus').onclick=()=>S.ntb?ntForme(S.ntb):ntForme({k:ntF.k||'c'});$('#ntImp').onclick=()=>{toast('Dans la fenêtre d\'impression, choisis « Enregistrer au format PDF ».');setTimeout(ntImprime,50)};
{let t=0;$('#ntQ').oninput=()=>{ntF.q=$('#ntQ').value;clearTimeout(t);t=setTimeout(ntRender,120)}}
