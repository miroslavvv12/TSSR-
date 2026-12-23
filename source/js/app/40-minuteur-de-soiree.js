/* ---------- Minuteur de soirée (PC) : S.tm = {s: début (ms), dur: minutes, pz: début de pause ou null, off: ms en pause, br: nb de pauses proposées, end: fini}.
   Une pause de 5 min est proposée toutes les 45 min de travail ; pastille #ecfTimer en bas à droite sur toutes les pages. */
function tmEl(){const t=S.tm;if(!t)return 0;const now=Date.now();return now-t.s-(t.off||0)-(t.pz?now-t.pz:0)}
const tmF=ms=>{ms=Math.max(0,Math.floor(ms/1000));const h=Math.floor(ms/3600),m=Math.floor(ms%3600/60),s=ms%60,p=n=>String(n).padStart(2,'0');return(h?h+':'+p(m):m)+':'+p(s)};
function tmStart(min){S.tm={s:Date.now(),dur:min,pz:null,off:0,br:0};save();tmTick()}
function tmStop(){S.tm=null;save();tmTick()}
function tmPause(){const t=S.tm;if(!t)return;if(t.pz){t.off=(t.off||0)+Date.now()-t.pz;t.pz=null}else t.pz=Date.now();save();tmTick()}
function tmTick(){let e=$('#ecfTimer');const t=S.tm;if(!t){if(e)e.remove();return}
  if(!e){e=document.createElement('div');e.id='ecfTimer';e.setAttribute('role','timer');document.body.appendChild(e);
    e.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.t==='p')tmPause();if(b.dataset.t==='x')tmStop();if(b.dataset.t==='g')$(`#sideNav button[data-tab="${'plan'}"]`).click()}}
  const el=tmEl(),D=t.dur*60000,brk=Math.floor(el/(45*60000));
  if(!t.end&&el>=D){t.end=1;save();toast('Ta soirée de révision est finie ! Repose-toi, ça aide à retenir.')}
  else if(!t.pz&&brk>t.br&&el<D){t.br=brk;save();toast('45 minutes : fais une pause de 5 minutes (lève-toi, bois de l\'eau).')}
  const pzm=t.pz?Date.now()-t.pz:0;if(t.pz&&pzm>=5*60000&&!t.pzw){t.pzw=1;save();toast('5 minutes de pause : on reprend !')}if(!t.pz)t.pzw=0;
  const k=t.end?'e':t.pz?'p':'r';if(e.dataset.k!==k){e.dataset.k=k;e.innerHTML=`<button class="tmo" data-t="g" title="Ouvrir ma séance">${svgI(t.end?'check':t.pz?'cup':'timer')}<span class="tmt"></span></button>${t.end?'':`<button class="tb" data-t="p" title="${t.pz?'Reprendre':'Pause'}" aria-label="${t.pz?'Reprendre':'Mettre en pause'}">${svgI(t.pz?'play':'pause')}</button>`}<button class="tb" data-t="x" title="Arrêter le minuteur" aria-label="Arrêter le minuteur">${svgI('x')}</button>`}
  e.classList.toggle('brk',!!t.pz);e.querySelector('.tmt').textContent=t.end?'Soirée finie':t.pz?`Pause ${tmF(pzm)}`:`${tmF(el)} sur ${tmF(D)}`}
setInterval(()=>{try{tmTick()}catch(e){}},1000);
