/* Bulle d'aide des graphiques : au survol, au doigt ou au clavier, sur tout élément qui porte data-tip */
(()=>{let b=null,cur=null;const cache=()=>{if(b)b.hidden=true;cur=null};
const montre=e=>{const x=e.target.closest&&e.target.closest('[data-tip]');if(!x){cache();return}if(x===cur)return;cur=x;if(!b){b=document.createElement('div');b.className='bulle';b.setAttribute('role','tooltip');document.body.appendChild(b)}
  b.textContent=x.dataset.tip;b.hidden=false;const r=x.getBoundingClientRect(),w=b.offsetWidth,h=b.offsetHeight;b.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+r.width/2-w/2))+'px';b.style.top=(r.top-h-8<6?r.bottom+8:r.top-h-8)+'px'};
document.addEventListener('pointerover',montre);document.addEventListener('focusin',montre);document.addEventListener('focusout',cache);addEventListener('scroll',cache,true)})();
