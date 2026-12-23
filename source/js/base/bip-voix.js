/* ---------- Bip vocal : poser une question à voix haute (ou au clavier) ----------
   Bip répond à partir du contenu de l'appli (glossaire, notions des labs, Bibliothèque Cisco, « Pourquoi ? »,
   tâche en cours du lab via CiscoUI.ctx()), sans Internet ni IA. Voix : reconnaissance et synthèse vocales du navigateur. */
(function(){
const SR=window.SpeechRecognition||window.webkitSpeechRecognition,TTS='speechSynthesis' in window;
const back=document.getElementById('backApp');if(!back)return;
const btn=document.createElement('button');btn.id='bipVBtn';btn.className='tb';btn.type='button';btn.innerHTML=svgI('bot')+'<span class="tl">Demander à Bip</span>';btn.title='Poser une question à Bip, au clavier ou au micro';btn.setAttribute('aria-label','Demander à Bip');btn.setAttribute('aria-expanded','false');
back.parentNode.insertBefore(btn,back);
const box=document.createElement('div');box.id='bipV';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Question à Bip');
box.innerHTML=`<div class="bv-in"><div class="bv-h">${svgI('bot')}<b>Demande à Bip</b><button type="button" class="tb bv-x" aria-label="Fermer">${svgI('x')}</button></div>
<div class="bv-log" id="bvLog" aria-live="polite"></div>
<div class="bv-ex" id="bvEx"></div>
<form class="bv-f" id="bvF"><button type="button" class="btn carre bv-mic" id="bvMic" aria-label="Parler à Bip" title="Parler à Bip">${svgI('mic')}</button><input id="bvQ" autocomplete="off" enterkeyhint="send" placeholder="Ta question (ex. c'est quoi preempt ?)" aria-label="Ta question"><button class="btn primary carre" type="submit" aria-label="Envoyer ma question" title="Envoyer">${svgI('send')}</button></form>
<label class="bv-o"><input type="checkbox" id="bvSpk"> Bip répond à voix haute</label>
<details class="bv-set" id="bvSet"><summary>Régler la voix de Bip</summary>
<div class="bv-ps" id="bvPre"><button type="button" class="chip" data-r="1" data-p="1">Normale</button><button type="button" class="chip" data-r="0.85" data-p="0.9">Calme</button><button type="button" class="chip" data-r="1.15" data-p="1.7">Petit robot</button><button type="button" class="chip" data-r="0.95" data-p="0.6">Grave</button></div>
<label>Voix <select id="bvVoice"></select></label>
<label>Vitesse <input type="range" id="bvRate" min="0.6" max="1.6" step="0.05"><output id="bvRateO"></output></label>
<label>Hauteur <input type="range" id="bvPitch" min="0.2" max="2" step="0.05"><output id="bvPitchO"></output></label>
<div class="bv-f"><button type="button" class="btn" id="bvTest">${svgI('play')}Écouter</button><button type="button" class="btn" id="bvRaz">Par défaut</button></div>
<div class="bv-nat" id="bvNat"><b>Voix naturelle (sans Internet)</b>
<p class="bv-tip" id="bvNatInfo"></p>
<div class="bv-f" id="bvNatDl"><button type="button" class="btn primary" data-q="medium">Télécharger (≈ 93 Mo)</button><button type="button" class="btn" data-q="low">Version légère (≈ 58 Mo)</button></div>
<div id="bvNatProg" hidden><progress max="1" value="0"></progress> <span></span> <button type="button" class="btn" id="bvNatStop">Annuler</button></div>
<div id="bvNatOk" hidden><label><input type="checkbox" id="bvNatUse"> Bip parle avec la voix naturelle</label><div class="bv-f"><button type="button" class="btn" id="bvNatDel">Supprimer la voix</button></div></div></div>
<p class="bv-tip">Plus belle voix : sur iPhone, Réglages → Accessibilité → Contenu énoncé → Voix → Français, puis télécharge une voix « améliorée » ou « premium ». Sur PC : Paramètres → Heure et langue → Voix. Les voix marquées « en ligne » ont besoin d'Internet.</p></details></div>`;
document.body.appendChild(box);
const $b=id=>document.getElementById(id),log=$b('bvLog'),inp=$b('bvQ'),mic=$b('bvMic'),spk=$b('bvSpk');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KEY='tssr-bip-voix';let P={};try{P=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
spk.checked=P.spk!==false&&TTS;if(!TTS)spk.closest('label').hidden=true;
spk.onchange=()=>{P.spk=spk.checked;try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}if(!spk.checked)hush()};
/* ----- Moteur de réponses (hors ligne) ----- */
const nz=t=>' '+String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/['’]/g,' ').replace(/[^a-z0-9.\/-]+/g,' ').trim()+' ';
function gloss(term){const T=nz(term).trim();if(T.length<2)return null;let best=null,bs=0;
 const test=(t,d)=>{const n=nz(t).trim();let s=0;if(n===T)s=100;else if(T.length>=3&&(n.startsWith(T+' ')||T.startsWith(n+' ')))s=60;else if(T.length>=3&&(' '+n+' ').includes(' '+T+' '))s=40;if(s>bs){bs=s;best={t,d}}};
 try{if(typeof gloBuild==='function')for(const g of gloBuild())test(g.t,g.d)}catch(e){}
 try{if(typeof CiscoLabs!=='undefined')for(const k in CiscoLabs.NOTIONS)for(const [t,d] of (CiscoLabs.NOTIONS[k].mots||[]))test(t,d)}catch(e){}
 return bs>=40?best:null}
const fiche=q=>{try{return window.CLIB?CLIB.search(q)[0]||null:null}catch(e){return null}};
function bestWhy(W,q){const w=nz(q).split(' ').filter(x=>x.length>3);let b=W[0],bs=-1;for(const it of W){const n=nz(it[0]+' '+it[1]);const s=w.filter(x=>n.includes(' '+x)).length;if(s>bs){bs=s;b=it}}return b}
function answer(q){const n=nz(q),C=window.CiscoUI&&CiscoUI.ctx?CiscoUI.ctx():{open:false},def=/ (c est quoi|c quoi|qu est ce|que veut dire|que signifie|veut dire quoi|definition|definis|explique) /.test(n);
 if(C.open&&!def){
  if(/ (bloque|aide|quoi faire|fais quoi|que dois|prochaine etape|par ou|comment je fais|consigne|je suis perdu) /.test(n)){
   if(C.locked)return{t:"Défi chronométré : pas d'indice pendant la première moitié du temps. Tape ? pour voir les commandes possibles, et observe avec les commandes show. Tu peux le faire !"};
   if(!C.task)return{t:"Pas de tâche en cours ici. Commence par enable puis configure terminal, et tape ? pour voir les commandes possibles."};
   return{t:`Tâche en cours : ${C.task}\n\n${C.rappel}`,sp:`Tâche en cours : ${C.task}. ${String(C.rappel).replace(/^Méthode \(sans la réponse\) :\n/,'').split('\n').slice(0,3).join('. ')}`,more:C.sol&&{label:'Je bloque encore : voir la commande',t:'Commande attendue :\n'+C.sol}}}
  if(/ (solution|la reponse|commande attendue|donne moi la commande|quelle commande) /.test(n)&&C.task){if(C.locked)return{t:"Pas de solution pendant la première moitié du défi. Encore un effort !"};return{t:'Commande attendue :\n'+C.sol}}
  if(/ (marche pas|fonctionne pas|erreur|refuse|invalid|echoue|probleme|pourquoi ca|ca bloque|passe pas) /.test(n)){
   if(C.tip)return{t:'Ta dernière erreur :\n'+C.tip};
   return{t:"Je n'ai pas vu d'erreur dans tes dernières commandes. Méthode : show ip interface brief (interfaces up/up ?), show running-config (ce qui est vraiment configuré), puis ping étape par étape. Si une commande est refusée, retape-la : je t'explique pourquoi.",sp:"Je n'ai pas vu d'erreur. Vérifie les interfaces avec show ip interface brief, la configuration avec show running-config, puis teste avec ping étape par étape."}}}
 if(!C.open&&/^ (?:je )?(?:bloque|suis bloque|suis perdu|aide moi|aide|au secours) $/.test(n))return{t:"Dis-moi sur quoi tu bloques, avec le mot important : « c'est quoi un trunk », « comment configurer HSRP », « pourquoi un relais DHCP ». Dans un lab Cisco, « je bloque » te donne un indice sur la tâche en cours."};
 let m;
 if(m=/^ (?:mais |dis moi |bip )?(?:c est quoi|c quoi|qu est ce que c est|qu est ce que|qu est ce qu|qu est ce|que veut dire|que signifie|ca veut dire quoi|definition de|definis|explique moi|explique)(?: un| une| le| la| les| l| du| des| de)? (.+?) $/.exec(n)){
  const term=m[1].replace(/ (en reseau|sur cisco|en cisco|exactement|stp|svp|s il te plait)$/,'').trim(),gl=gloss(term),f=fiche(term);
  if(gl)return{t:`${gl.t} : ${gl.d}`,links:f?[f]:[]};if(f)return{t:`${f.t}. ${f.b}`,links:[f]}}
 if(m=/^ (?:mais )?pourquoi (.+) $/.exec(n)){const f=fiche(m[1]);if(f){const W=CLIB.WHY[f.id];
  if(W){const w=bestWhy(W,m[1]);return{t:`${w[0]}\n→ ${w[1]}.\n\n${w[5]}`,sp:`${w[1]}. ${w[5]}`,links:[f]}}
  return{t:`${f.t}. ${f.b}`+(f.pg&&f.pg.length?`\n\nÀ savoir : ${f.pg[0]}`:''),links:[f]}}}
 const f=fiche(q);
 if(f){const M0=CLIB.MODES[(f.m||[]).slice(-1)[0]],mode=M0?`${M0.n} (${M0.p})`:'',cmds=(f.s||[]).slice(0,4).map(x=>`• ${x[1]} : ${x[2]}`).join('\n');
  return{t:`${f.t}. ${f.b}`+(mode?`\nMode : ${mode}`:'')+(cmds?`\n${cmds}`:''),sp:`${f.t}. ${f.b}`,links:[f]}}
 const gl=gloss(q);if(gl)return{t:`${gl.t} : ${gl.d}`};
 try{if(typeof seIndex==='function'){const W=nz(q).split(' ').filter(w=>w.length>3);if(W.length){const hit=seIndex().find(e=>W.every(w=>e.n.includes(w)));if(hit)return{t:`${hit.ti} : ${hit.body}`}}}}catch(e){}
 return{t:"Je ne trouve pas la réponse dans l'appli. Reformule avec le mot important : « c'est quoi un trunk », « comment configurer OSPF », « pourquoi preempt ». En lab, tu peux aussi dire « je bloque »."}}
/* ----- Voix ----- */
/* Réglages : voix (parmi celles installées), vitesse, hauteur ; gardés dans tssr-bip-voix ({spk, v, r, p}) */
let voice=null;const vSel=$b('bvVoice'),rate=$b('bvRate'),pitch=$b('bvPitch');
const savP=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};
const num=(x,d)=>Number.isFinite(+x)&&x!==null&&x!==''?+x:d;
const vLabel=v=>v.name.replace(/^Microsoft |^Google /,'').replace(/ - .*$/,'')+(/premium/i.test(v.name+v.voiceURI)?' (premium)':/enhanced|améliorée/i.test(v.name+v.voiceURI)?' (améliorée)':'')+(v.localService===false?' — en ligne':'')+(/^fr/i.test(v.lang)?'':` [${v.lang}]`);
function pickVoice(){if(!TTS)return;const V=speechSynthesis.getVoices();const F=V.filter(v=>/^fr/i.test(v.lang)),L=F.length?F:V;
 voice=(P.v&&L.find(v=>v.voiceURI===P.v))||L.find(v=>/^fr(-|_)FR/i.test(v.lang)&&/premium|enhanced|améliorée/i.test(v.name+v.voiceURI))||L.find(v=>/^fr(-|_)FR/i.test(v.lang)&&v.localService!==false&&/google|amélie|thomas|audrey|denise|julie|hortense|paul/i.test(v.name))||L.find(v=>/^fr(-|_)FR/i.test(v.lang))||L[0]||null;
 vSel.innerHTML=L.length?L.map(v=>`<option value="${esc(v.voiceURI)}"${v===voice?' selected':''}>${esc(vLabel(v))}</option>`).join(''):'<option value="">Voix du système</option>'}
function showVals(){rate.value=num(P.r,1);pitch.value=num(P.p,1);$b('bvRateO').textContent='×'+(+rate.value).toFixed(2);$b('bvPitchO').textContent=(+pitch.value).toFixed(2)}
/* ----- Voix naturelle : Piper (synthèse neuronale, voix française « Siwis », licence CC-BY 4.0), calculée dans l'appareil ----------
   Téléchargée une fois à la demande (moteur ONNX Runtime Web + phonémiseur eSpeak + modèle), gardée dans le cache « tssr-voix-1 »
   (que sw.js ne supprime pas), puis lancée dans un Web Worker : marche ensuite sans Internet. */
const NAT=(()=>{const VC='tssr-voix-1',HF='https://huggingface.co/diffusionstudio/piper-voices/resolve/main/fr/fr_FR/siwis/',
 RT={ortJs:'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/ort.wasm.min.js',ortWasm:'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/ort-wasm-simd.wasm',
  ppJs:'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.js',ppWasm:'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm',ppData:'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data'},
 SZ={ortJs:142930,ortWasm:10595041,ppJs:120714,ppWasm:635212,ppData:18077249},MS={medium:63201294,low:28130791},
 mU=q=>`${HF}${q}/fr_FR-siwis-${q}.onnx`,files=q=>[...Object.keys(RT).map(k=>[RT[k],SZ[k]]),[mU(q)+'.json',3000],[mU(q),MS[q]]],
 TY={js:'text/javascript',wasm:'application/wasm'};
 let W=null,wq=null,ready=null,seq=0,pend={},abort=null;
 const ok=typeof caches!=='undefined'&&typeof Worker!=='undefined'&&typeof WebAssembly!=='undefined'&&!!(window.AudioContext||window.webkitAudioContext);
 async function have(q){if(!ok||!q)return false;try{const c=await caches.open(VC);for(const [u] of files(q))if(!await c.match(u))return false;return true}catch(e){return false}}
 async function download(q,prog){const c=await caches.open(VC),L=files(q),tot=L.reduce((a,[,s])=>a+s,0);let done=0;abort=new AbortController();
  try{for(const [u,s] of L){if(await c.match(u)){done+=s;prog(done/tot);continue}
   const r=await fetch(u,{signal:abort.signal,mode:'cors',cache:'no-store'});const ct=r.headers.get('content-type')||'';
   if(!r.ok||/text\/html/.test(ct))throw new Error('réponse '+r.status);
   const rd=r.body.getReader(),parts=[];let n=0;for(;;){const {done:f,value}=await rd.read();if(f)break;parts.push(value);n+=value.length;prog((done+Math.min(n,s))/tot)}
   if(n<s*0.9)throw new Error('fichier incomplet');const ext=(u.match(/\.(js|wasm)$/)||[])[1];
   await c.put(u,new Response(new Blob(parts,{type:TY[ext]||'application/octet-stream'})));done+=s;prog(done/tot)}}
  finally{abort=null}}
 const cancel=()=>{if(abort)abort.abort()};
 async function remove(){stop();try{await caches.delete(VC)}catch(e){}}
 function stop(){if(W){W.terminate();W=null}wq=null;ready=null;for(const k in pend){pend[k].rej(new Error('arrêt'))}pend={}}
 const WSRC=`let sess,cfg,F;
const toIds=J=>{const M=cfg.phoneme_id_map;if(!J.phonemes||!M)return J.phoneme_ids;
 const P=Array.isArray(J.phonemes)?J.phonemes.flatMap(x=>Array.from(String(x))):Array.from(String(J.phonemes)),g=k=>M[k]||[],o=[...g('^'),...g('_')];
 for(const p of P){if(!M[p])continue;o.push(...M[p],...g('_'))}o.push(...g('$'));return o};
const phon=text=>new Promise((res,rej)=>{createPiperPhonemize({print:d=>{try{res(toIds(JSON.parse(d)))}catch(e){rej(e)}},printErr:()=>{},
 locateFile:u=>u.endsWith('.wasm')?F.ppWasm:u.endsWith('.data')?F.ppData:u}).then(m=>m.callMain(['-l',cfg.espeak.voice,'--input',JSON.stringify([{text}]),'--espeak_data','/espeak-ng-data']),rej)});
onmessage=async e=>{const m=e.data;try{
 if(m.t==='init'){F=m.f;cfg=m.cfg;importScripts(F.ortJs,F.ppJs);ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths={'ort-wasm-simd.wasm':F.ortWasm,'ort-wasm.wasm':F.ortWasm};
  sess=await ort.InferenceSession.create(m.model,{executionProviders:['wasm']});postMessage({t:'ok',id:m.id});return}
 const ids=await phon(m.text),I=cfg.inference,B=a=>BigInt64Array.from(a.map(x=>BigInt(x)));
 const feeds={input:new ort.Tensor('int64',B(ids),[1,ids.length]),input_lengths:new ort.Tensor('int64',B([ids.length]),[1]),
  scales:new ort.Tensor('float32',Float32Array.from([I.noise_scale,I.length_scale*m.len,I.noise_w]),[3])};
 if(cfg.num_speakers>1)feeds.sid=new ort.Tensor('int64',B([0]),[1]);
 const out=(await sess.run(feeds)).output.data,pcm=new Float32Array(out);postMessage({t:'ok',id:m.id,pcm,sr:cfg.audio.sample_rate},[pcm.buffer])
}catch(err){postMessage({t:'err',id:m.id,msg:String(err&&err.message||err)})}};`;
 const call=(msg,tr)=>new Promise((res,rej)=>{const id=++seq;pend[id]={res,rej};W.postMessage({...msg,id},tr||[])});
 function start(q){if(ready&&wq===q)return ready;stop();wq=q;
  ready=(async()=>{const c=await caches.open(VC),bu=async(u,t)=>{const r=await c.match(u);if(!r)throw new Error('voix non téléchargée');const b=await r.blob();return URL.createObjectURL(t?new Blob([b],{type:t}):b)};
   const f={ortJs:await bu(RT.ortJs,TY.js),ortWasm:await bu(RT.ortWasm,TY.wasm),ppJs:await bu(RT.ppJs,TY.js),ppWasm:await bu(RT.ppWasm,TY.wasm),ppData:await bu(RT.ppData)};
   const cfg=JSON.parse(await (await c.match(mU(q)+'.json')).text()),model=await (await c.match(mU(q))).arrayBuffer();
   W=new Worker(URL.createObjectURL(new Blob([WSRC],{type:TY.js})));
   W.onmessage=e=>{const m=e.data,p=pend[m.id];if(!p)return;delete pend[m.id];m.t==='ok'?p.res(m):p.rej(new Error(m.msg))};
   W.onerror=e=>{for(const k in pend)pend[k].rej(new Error(e.message||'worker'));pend={}};
   await call({t:'init',f,cfg,model},[model])})();
  ready.catch(()=>{if(wq===q)stop()});return ready}
 /* Lecture : Web Audio (débloqué au toucher), phrases calculées une par une et enchaînées */
 let AC=null,gen=0,at=0,srcs=[];
 const unlock=()=>{if(!ok)return;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()};
 const split=t=>{const out=[];for(const s of t.match(/[^.!?;:\n]+[.!?;:\n]*/g)||[t]){let x=s.trim();while(x.length>220){const i=x.lastIndexOf(',',220)>60?x.lastIndexOf(',',220)+1:x.lastIndexOf(' ',220);out.push(x.slice(0,i));x=x.slice(i).trim()}if(x.replace(/[^a-z0-9]/gi,''))out.push(x)}return out};
 function hush(){gen++;for(const s of srcs){try{s.stop()}catch(e){}}srcs=[];at=0}
 async function say(text,q,rate){unlock();const g=++gen;await start(q);for(const part of split(text)){if(g!==gen)return;
   const r=await call({t:'say',text:part,len:1/Math.max(.5,rate||1)});if(g!==gen)return;
   const b=AC.createBuffer(1,r.pcm.length,r.sr);b.copyToChannel(r.pcm,0);const s=AC.createBufferSource();s.buffer=b;s.connect(AC.destination);
   const t0=Math.max(AC.currentTime+.05,at);s.start(t0);at=t0+b.duration;srcs.push(s);s.onended=()=>{srcs=srcs.filter(x=>x!==s)}}}
 return{ok,have,download,cancel,remove,start,say,hush,unlock,playing:()=>srcs.length,MB:{medium:93,low:58}}})();
const hush=()=>{if(TTS)speechSynthesis.cancel();NAT.hush()};
function speak(txt){if(P.nat){NAT.say(txt,P.nat,num(P.r,1)).catch(e=>{natFail(e);sysSpeak(txt)});return}sysSpeak(txt)}
function sysSpeak(txt){if(!TTS)return;const u=new SpeechSynthesisUtterance(txt);u.lang=voice?voice.lang:'fr-FR';if(voice)u.voice=voice;u.rate=num(P.r,1);u.pitch=num(P.p,1);speechSynthesis.speak(u)}
function say(t){if((!TTS&&!P.nat)||!spk.checked)return;hush();speak(String(t).replace(/→/g,'').replace(/•/g,'').replace(/\(.*?\)/g,'').replace(/\s+/g,' ').slice(0,450))}
const test=()=>{hush();speak("Salut, c'est Bip ! Voilà ma nouvelle voix. Le VLAN 10, c'est la compta.")};
let natWarned=false;function natFail(e){if(natWarned)return;natWarned=true;add('bv-bip',esc("La voix naturelle n'a pas pu démarrer sur cet appareil ("+(e&&e.message||e)+"). J'utilise la voix du système. Tu peux réessayer plus tard, ou essayer l'autre version dans « Régler la voix de Bip »."))}
/* Panneau « Voix naturelle » */
async function natUI(){const info=$b('bvNatInfo');if(!NAT.ok){$b('bvNat').hidden=true;return}
 const q=(await NAT.have('medium'))?'medium':(await NAT.have('low'))?'low':null;
 if(P.nat&&P.nat!==q){P.nat=q||undefined;if(!q)delete P.nat;savP()}
 $b('bvNatDl').hidden=!!q;$b('bvNatOk').hidden=!q;$b('bvNatUse').checked=!!P.nat;$b('bvNatUse').dataset.q=q||'';
 pitch.disabled=!!P.nat;
 info.textContent=q?`Voix « Siwis »${q==='low'?' (version légère)':''} installée sur cet appareil : elle marche sans Internet. La première phrase peut prendre quelques secondes. La hauteur ne s'applique pas à cette voix. Sur iPhone, si tu n'entends rien, enlève le mode silencieux.`
  :"Une vraie voix française, calculée dans ton appareil (moteur Piper, voix « Siwis »). À télécharger une fois avec Internet (de préférence en Wi-Fi), ensuite elle marche hors ligne. Bip met 1 à 3 secondes de plus à parler."}
$b('bvNatDl').querySelectorAll('button').forEach(b=>b.onclick=async()=>{const q=b.dataset.q,pg=$b('bvNatProg'),bar=pg.querySelector('progress'),lb=pg.querySelector('span');
 NAT.unlock();$b('bvNatDl').hidden=true;pg.hidden=false;
 try{await NAT.download(q,f=>{bar.value=f;lb.textContent=Math.round(f*100)+' % de '+NAT.MB[q]+' Mo'});
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
  P.nat=q;savP();pg.hidden=true;natWarned=false;await natUI();lb.textContent='';test()}
 catch(e){pg.hidden=true;$b('bvNatDl').hidden=false;$b('bvNatInfo').textContent=(e&&e.name==='AbortError')?'Téléchargement annulé.':"Le téléchargement n'a pas abouti ("+(e&&e.message||e)+"). Vérifie ta connexion à Internet puis réessaie : ce qui est déjà téléchargé est gardé."}});
$b('bvNatStop').onclick=()=>NAT.cancel();
$b('bvNatUse').onchange=e=>{if(e.target.checked)P.nat=e.target.dataset.q;else delete P.nat;savP();natWarned=false;natUI();test()};
$b('bvNatDel').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Confirmer la suppression';setTimeout(()=>{delete b.dataset.arm;b.textContent='Supprimer la voix'},6000);return}delete b.dataset.arm;b.textContent='Supprimer la voix';delete P.nat;savP();await NAT.remove();natUI()};
natUI();
if(TTS){pickVoice();speechSynthesis.onvoiceschanged=pickVoice;showVals();
 vSel.onchange=()=>{P.v=vSel.value;savP();pickVoice();test()};
 rate.oninput=()=>{P.r=+rate.value;showVals()};pitch.oninput=()=>{P.p=+pitch.value;showVals()};
 rate.onchange=pitch.onchange=()=>{savP();test()};
 $b('bvPre').querySelectorAll('button').forEach(b=>b.onclick=()=>{P.r=+b.dataset.r;P.p=+b.dataset.p;savP();showVals();test()});
 $b('bvTest').onclick=test;$b('bvRaz').onclick=()=>{delete P.v;delete P.r;delete P.p;savP();pickVoice();showVals();test()};
}else $b('bvSet').hidden=true;
function add(cls,html){const d=document.createElement('div');d.className=cls;d.innerHTML=html;log.appendChild(d);while(log.children.length>12)log.firstChild.remove();log.scrollTop=log.scrollHeight;return d}
function reply(a){const d=add('bv-bip',esc(a.t));const L=document.createElement('div');L.className='bv-links';
 for(const f of a.links||[]){const b=document.createElement('button');b.type='button';b.className='chip';b.innerHTML=svgI('lib')+'<span>Ouvrir la fiche : '+esc(f.t)+'</span>';b.onclick=()=>{close();const t=document.querySelector('#sideNav button[data-tab="clib"]');if(t)t.click();CLIB.open(f.id)};L.appendChild(b)}
 if(a.more){const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=a.more.label;b.onclick=()=>{b.remove();reply({t:a.more.t})};L.appendChild(b)}
 if(L.children.length)d.appendChild(L);say(a.sp||a.t)}
function ask(q){q=String(q||'').trim();if(!q)return;add('bv-me',esc(q));inp.value='';const rep=()=>{let a;try{a=answer(q)}catch(e){a={t:"Oups, je n'ai pas réussi à chercher. Reformule ta question."}}reply(a)};Mod.quand(['clib','labs'],rep,rep)}
$b('bvF').onsubmit=e=>{e.preventDefault();ask(inp.value)};
/* ----- Micro ----- */
let rec=null,heard='';
function stopRec(){if(rec){try{rec.stop()}catch(e){}}}
mic.onclick=()=>{if(!SR){add('bv-bip',esc("Le micro direct n'est pas disponible dans ce navigateur. Touche la zone de texte, puis le micro du clavier de ton téléphone pour dicter ta question."));inp.focus();return}
 if(rec){stopRec();return}hush();heard='';rec=new SR();rec.lang='fr-FR';rec.interimResults=true;rec.maxAlternatives=1;
 rec.onresult=e=>{let t='';for(const r of e.results)t+=r[0].transcript;heard=t;inp.value=t};
 rec.onerror=e=>{const m=e.error==='not-allowed'||e.error==='service-not-allowed'?"Le micro est refusé. Autorise-le dans les réglages du navigateur, ou utilise le micro du clavier.":e.error==='network'?"La reconnaissance vocale de ce navigateur a besoin d'Internet. Hors ligne, utilise le micro du clavier de ton téléphone.":e.error==='no-speech'?"Je n'ai rien entendu. Réessaie en parlant près du micro.":"";if(m)add('bv-bip',esc(m))};
 rec.onend=()=>{mic.classList.remove('on');mic.setAttribute('aria-label','Parler à Bip');rec=null;if(heard.trim())ask(heard)};
 try{rec.start();mic.classList.add('on');mic.setAttribute('aria-label','Arrêter l\'écoute')}catch(e){rec=null}};
/* ----- Ouverture ----- */
function examples(){const C=window.CiscoUI&&CiscoUI.ctx?CiscoUI.ctx():{open:false};
 const L=C.open?['Je bloque','Pourquoi ça ne marche pas ?','C\'est quoi le VLAN natif ?','Pourquoi preempt ?']:['C\'est quoi un trunk ?','Comment configurer OSPF ?','Pourquoi un relais DHCP ?','C\'est quoi preempt ?'];
 $b('bvEx').innerHTML=L.map(x=>`<button class="chip" type="button">${esc(x)}</button>`).join('');$b('bvEx').querySelectorAll('button').forEach(b=>b.onclick=()=>ask(b.textContent))}
function open(){box.hidden=false;btn.setAttribute('aria-expanded','true');examples();if(P.nat){NAT.unlock();NAT.start(P.nat).catch(()=>{})}
 if(!log.children.length)add('bv-bip',esc("Salut ! Pose-moi ta question au micro ou au clavier. Je réponds avec ce que contient l'appli : notions, commandes, « pourquoi ». En lab, dis « je bloque » ou « pourquoi ça ne marche pas »."));
 if(matchMedia('(pointer:fine)').matches)inp.focus()}
function close(){box.hidden=true;btn.setAttribute('aria-expanded','false');stopRec();hush()}
btn.onclick=()=>box.hidden?open():close();
box.querySelector('.bv-x').onclick=close;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden)close()});
window.BipVoix={ask,open,close,answer,nat:NAT};
})();
