/* ---------- Assistant : poser une question au clavier ----------
   Dans un lab Cisco : la tâche en cours et la dernière erreur, par CiscoUI.ctx(). Ailleurs : les notions des labs, la Bibliothèque Cisco,
   puis toute l'appli (REPOND, js/app/33a-repondre.js). Sans Internet ni IA. Il dit quand il ne sait pas. */
(function(){
const back=document.getElementById('backApp');if(!back)return;
const btn=document.createElement('button');btn.id='bipVBtn';btn.className='tb';btn.type='button';btn.innerHTML=svgI('assist')+'<span class="tl">Assistant</span>';btn.title='Poser une question';btn.setAttribute('aria-label','Assistant');btn.setAttribute('aria-expanded','false');
back.parentNode.insertBefore(btn,back);
const box=document.createElement('div');box.id='bipV';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Assistant');
box.innerHTML=`<div class="bv-in"><div class="bv-h">${svgI('assist')}<b>Assistant</b><button type="button" class="tb bv-x" aria-label="Fermer">${svgI('x')}</button></div>
<div class="bv-log" id="bvLog" aria-live="polite"></div>
<div class="bv-ex" id="bvEx"></div>
<form class="bv-f" id="bvF"><input id="bvQ" autocomplete="off" enterkeyhint="send" placeholder="Ta question (ex. c'est quoi preempt ?)" aria-label="Ta question"><button class="btn primary carre" type="submit" aria-label="Envoyer ma question" title="Envoyer">${svgI('send')}</button></form>
</div>`;
document.body.appendChild(box);
const $b=id=>document.getElementById(id),log=$b('bvLog'),inp=$b('bvQ');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* La voix a été retirée en 2.49.0 : ses réglages et la voix téléchargée (jusqu'à 93 Mo) ne servent plus */
try{localStorage.removeItem('tssr2-bip-voix');if(window.caches)caches.delete('tssr-voix-1').catch(()=>{})}catch(e){}
/* ----- Moteur de réponses (hors ligne) ----- */
const DHC=f=>/^dhcp/.test(f.id)?'\n\nHors cours : en cours, le DHCP se règle dans la fenêtre Services d\'un serveur placé dans le réseau des PC.':'';
const nz=t=>' '+String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/['’]/g,' ').replace(/[^a-z0-9.\/-]+/g,' ').trim()+' ';
function gloss(term){const T=nz(term).trim();if(T.length<2)return null;let best=null,bs=0;
 const test=(t,d)=>{const n=nz(t).trim();let s=0;if(n===T)s=100;else if(T.length>=3&&(n.startsWith(T+' ')||T.startsWith(n+' ')))s=60;else if(T.length>=3&&(' '+n+' ').includes(' '+T+' '))s=T.length>4&&n.split(' ').length<4?60:0;if(s>bs){bs=s;best={t,d}}};
 try{if(typeof CiscoLabs!=='undefined')for(const k in CiscoLabs.NOTIONS)for(const [t,d] of (CiscoLabs.NOTIONS[k].mots||[]))test(t,d)}catch(e){}
 return bs>=60?best:null}
function bestWhy(W,q){const w=nz(q).split(' ').filter(x=>x.length>3);let b=W[0],bs=-1;for(const it of W){const n=nz(it[0]+' '+it[1]);const s=w.filter(x=>n.includes(' '+x)).length;if(s>bs){bs=s;b=it}}return b}
function answer(q){const n=nz(q),C=window.CiscoUI&&CiscoUI.ctx?CiscoUI.ctx():{open:false},def=/ (c est quoi|c quoi|qu est ce|que veut dire|que signifie|veut dire quoi|definition|definis|explique) /.test(n);
 if(C.open&&!def){
  if(/ (bloque|aide|quoi faire|fais quoi|que dois|prochaine etape|par ou|comment je fais|consigne|je suis perdu) /.test(n)){
   if(C.locked)return{t:"Défi chronométré : pas d'indice pendant la première moitié du temps. Tape ? pour voir les commandes possibles, et observe avec les commandes show."};
   if(!C.task)return{t:"Pas de tâche en cours ici. Commence par enable puis configure terminal, et tape ? pour voir les commandes possibles."};
   return{t:`Tâche en cours : ${C.task}\n\n${C.rappel}`,more:C.sol&&{label:'Je bloque encore : voir la commande',t:'Commande attendue :\n'+C.sol}}}
  if(/ (solution|la reponse|commande attendue|donne moi la commande|quelle commande) /.test(n)&&C.task){if(C.locked)return{t:"Pas de solution pendant la première moitié du défi."};return{t:'Commande attendue :\n'+C.sol}}
  if(/ (marche pas|fonctionne pas|erreur|refuse|invalid|echoue|probleme|pourquoi ca|ca bloque|passe pas) /.test(n)){
   if(C.tip)return{t:'Ta dernière erreur :\n'+C.tip};
   return{t:"Je n'ai pas vu d'erreur dans tes dernières commandes. Méthode : show ip interface brief (interfaces up/up ?), show running-config (ce qui est vraiment configuré), puis ping étape par étape. Si une commande est refusée, retape-la : je t'explique pourquoi."}}}
 if(!C.open&&/^ (?:je )?(?:bloque|suis bloque|suis perdu|aide moi|aide|au secours) $/.test(n))return{t:"Dis-moi sur quoi tu bloques, avec le mot important : « c'est quoi un trunk », « comment configurer HSRP », « pourquoi un relais DHCP ». Dans un lab Cisco, « je bloque » te donne un indice sur la tâche en cours."};
 let m;
 if(m=/^ (?:mais |dis moi |bip )?(?:c est quoi|c quoi|qu est ce que c est|qu est ce que|qu est ce qu|qu est ce|que veut dire|que signifie|ca veut dire quoi|definition de|definis|explique moi|explique)(?: un| une| le| la| les| l| du| des| de)? (.+?) $/.exec(n)){
  const term=m[1].replace(/ (en reseau|sur cisco|en cisco|exactement|stp|svp|s il te plait)$/,'').trim(),gl=gloss(term);
  if(gl)return{t:`${gl.t} : ${gl.d}`,liens:cherche(term).liens}}
 const r=cherche(q),f=r.e&&r.e.cl;
 if(/^ (?:mais )?pourquoi /.test(n)){const f=(window.CLIB?CLIB.sur(q.replace(/^\s*(?:mais\s+)?pourquoi\s+/i,'')):[]).find(f=>CLIB.WHY[f.id]&&motsDans(q,f.t+' '+f.k+' '+CLIB.WHY[f.id].map(w=>w[0]).join(' ')));
  if(f){const w=bestWhy(CLIB.WHY[f.id],n);return{t:`${w[0]}\n→ ${w[1]}.\n\n${w[5]}`+DHC(f),links:[f]}}
  const g=!f&&gloss(n.replace(/^ (?:mais )?pourquoi /,''));if(g)return{t:`${g.t} : ${g.d}`,liens:r.liens}}
 if(!f)return r;
 const M0=CLIB.MODES[(f.m||[]).slice(-1)[0]],mode=M0?`${M0.n} (${M0.p})`:'',cmds=def?'':(f.s||[]).slice(0,4).map(x=>`• ${x[1]} : ${x[2]}`).join('\n');
 return{t:`${f.t}. ${f.b}`+(mode&&!def?`\nMode : ${mode}`:'')+(cmds?`\n${cmds}`:'')+DHC(f),liens:r.liens}}
const cherche=q=>window.REPOND?REPOND(q):{t:"La recherche n'est pas prête. Réessaie dans un instant.",liens:[]};
const motsDans=(q,t)=>{const N=nz(t);return nz(q).trim().split(' ').filter(w=>w.length>3&&!/^(mais|pourquoi|faut.*|dans|avec|pour|sert|fait|faire|doit|cette|mettre|utiliser|besoin)$/.test(w)).every(w=>N.includes(w.replace(/s$/,'')))};
function add(cls,html){const d=document.createElement('div');d.className=cls;d.innerHTML=html;log.appendChild(d);while(log.children.length>12)log.firstChild.remove();log.scrollTop=log.scrollHeight;return d}
function reply(a){const d=add('bv-bip',esc(a.t));const L=document.createElement('div');L.className='bv-links';
 for(const f of a.links||[]){const b=document.createElement('button');b.type='button';b.className='chip';b.innerHTML=svgI('lib')+'<span>Ouvrir la fiche : '+esc(f.t)+'</span>';b.onclick=()=>{close();const t=document.querySelector('#sideNav button[data-tab="clib"]');if(t)t.click();CLIB.open(f.id)};L.appendChild(b)}
 if(a.more){const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=a.more.label;b.onclick=()=>{b.remove();reply({t:a.more.t})};L.appendChild(b)}
 for(const x of a.liens||[]){const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=x.t;b.onclick=()=>{close();x.go()};L.appendChild(b)}
 if(L.children.length)d.appendChild(L);
 /* Le début de la réponse reste visible, même si elle est longue */
 requestAnimationFrame(()=>{const q=d.previousElementSibling&&d.previousElementSibling.className==='bv-me'?d.previousElementSibling:d;q.scrollIntoView({block:'start'})})}
function ask(q){q=String(q||'').trim();if(!q)return;add('bv-me',esc(q));inp.value='';const rep=()=>{let a;try{a=answer(q)}catch(e){a={t:"La recherche a échoué. Reformule ta question."}}reply(a)};Mod.quand(['clib','labs','winsrv','droits','nat'],rep,rep)}
$b('bvF').onsubmit=e=>{e.preventDefault();ask(inp.value)};
/* ----- Ouverture ----- */
function examples(){const C=window.CiscoUI&&CiscoUI.ctx?CiscoUI.ctx():{open:false};
 const L=C.open?['Je bloque','Pourquoi ça ne marche pas ?','C\'est quoi le VLAN natif ?','Pourquoi preempt ?']:['C\'est quoi un trunk ?','C\'est quoi une GPO ?','Comment configurer OSPF ?','Comment changer les droits d\'un fichier Linux ?'];
 $b('bvEx').innerHTML=L.map(x=>`<button class="chip" type="button">${esc(x)}</button>`).join('');$b('bvEx').querySelectorAll('button').forEach(b=>b.onclick=()=>ask(b.textContent))}
function open(){box.hidden=false;btn.setAttribute('aria-expanded','true');examples();
 if(!log.children.length)add('bv-bip',esc("Écris ta question. La réponse vient du contenu de l’appli : notions, commandes, « pourquoi ». Si je ne trouve pas, je te le dis. En lab, écris « je bloque » ou « pourquoi ça ne marche pas »."));
 if(matchMedia('(pointer:fine)').matches)inp.focus()}
function close(){box.hidden=true;btn.setAttribute('aria-expanded','false')}
btn.onclick=()=>box.hidden?open():close();
box.querySelector('.bv-x').onclick=close;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden)close()});
window.ASSISTANT={ask,open,close,answer};
})();
