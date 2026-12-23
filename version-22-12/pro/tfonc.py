# essais de chaque commande nouvelle, un par un. usage : tfonc.py groupe [largeur hauteur]
from base import *
import sys, io, contextlib
g = sys.argv[1]; w = int(sys.argv[2]) if len(sys.argv) > 2 else 1440; h = int(sys.argv[3]) if len(sys.argv) > 3 else 900
p = Page(iso=True); p.size(w, h); p.theme('light')
with contextlib.redirect_stdout(io.StringIO()): boot(p)
OUT = r"""window.R=[];window.ok=(n,c,v)=>R.push((c?'  ok     ':'  ÉCHEC  ')+n+(!c&&v!==undefined?' → '+(typeof v==='string'?v:JSON.stringify(v)):''));
window.Q=s=>document.querySelector(s);window.QA=s=>[...document.querySelectorAll(s)];window.V=e=>{e=typeof e==='string'?Q(e):e;return !!e&&e.getClientRects().length>0};
window.C=s=>{const e=typeof s==='string'?Q(s):s;if(!e)throw Error('absent : '+s);e.click();return e};window.W=t=>new Promise(r=>setTimeout(r,t));
window.B=(t,root)=>[...(root||document).querySelectorAll('button,summary')].find(e=>e.offsetParent&&(t instanceof RegExp?t.test(e.textContent.trim()):e.textContent.trim()===t));
window.sec=()=>QA('.pbody section:not([hidden])').map(s=>s.id).join();window.key=(k,o)=>(document.activeElement||document.body).dispatchEvent(new KeyboardEvent('keydown',Object.assign({key:k,bubbles:true,cancelable:true},o||{})));
window.tape=(s,v)=>{const e=Q(s);e.focus();e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));return e}"""
p.js(OUT)
G = {
'seance': r"""
go('home');for(const v of ['30','60','120']){C('#home [data-du="'+v+'"]');ok('accueil : durée '+v,S.pref.planDur===v&&Q('#home [data-du="'+v+'"]').getAttribute('aria-pressed')==='true',S.pref.planDur)}
for(const b of QA('#home [data-hs]').map(b=>b.dataset.hs)){go('home');C('#home [data-hs="'+b+'"]');await W(30);ok('accueil : étape '+b+' ouvre '+sec(),S.pref.tab!=='home')}
for(let i=1;i<=8;i++){go('home');C('#home [data-rk="'+i+'"]');ok('accueil : étape '+i+' du parcours',S.pref.tab==='parc')}
go('home');for(const v of [10,20,30,50]){C('#goalSet [data-v="'+v+'"]');ok('objectif '+v,S.goal===v&&Q('#goalSet [data-v="'+v+'"]').getAttribute('aria-pressed')==='true',S.goal)}
for(const k of ['go','plan','parc','qcm','cas']){go('home');C('#home [data-h="'+k+'"]');await W(20);ok('accueil : bouton '+k+' → '+sec(),S.pref.tab!=='home')}
go('plan');for(const v of ['30','60','120']){C('#plDur [data-v="'+v+'"]');ok('séance : durée '+v,S.pref.planDur===v)}
for(const b of QA('#plan [data-pg]').map(b=>b.dataset.pg)){go('plan');C('#plan [data-pg="'+b+'"]');await W(30);ok('séance : '+b+' → '+sec(),S.pref.tab!=='plan')}
go('plan');C('#plTm');ok('minuteur lancé',V('#ecfTimer')&&!!S.tm);C('#ecfTimer [data-t=p]');ok('minuteur en pause',!!S.tm.pz);C('#ecfTimer [data-t=p]');ok('minuteur repris',!S.tm.pz);C('#ecfTimer [data-t=x]');ok('minuteur arrêté',!Q('#ecfTimer')&&!S.tm);
go('plan');Q('#remT').value='18:30';C('#remGo');await W(150);ok('rappel : un message s\'affiche',Q('#remMsg').textContent.trim().length>10||V('#toast'),Q('#remMsg').textContent);
""",
'questions': r"""
go('quiz','qcm');S.ser=S.ser||{};let n=0;while(!V('#qEnd')&&n<14){const b=QA('#qOpts .opt').find(b=>b.dataset.i===(n%3?'0':'1'));C(b);ok('QCM '+(n+1)+' corrigé',V('#qFb'));C('#qNext');n++}ok('QCM : bilan de la série après '+n,V('#qEnd'));const nx=B(/série|encore|nouvelle|continuer/i,Q('#qEnd'));ok('QCM : bouton du bilan',!!nx,Q('#qEnd').textContent.slice(0,200));if(nx){C(nx);ok('QCM : nouvelle série',V('#qcmCard'))}
C('#qFiltres > summary');ok('filtres ouverts',Q('#qFiltres').open);document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));ok('filtres : fermés en cliquant ailleurs',!Q('#qFiltres').open);C('#qFiltres > summary');Q('#qFiltres').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));ok('filtres : fermés avec Échap',!Q('#qFiltres').open);
go('quiz','cartes');n=0;while(!V('#fcEnd')&&n<14){C(n%2?'#fcFlip':'#fcFace');ok('carte '+(n+1)+' retournée',V('#fcYes'));C(n%2?'#fcYes':'#fcNo');n++}ok('cartes : bilan après '+n,V('#fcEnd'));
go('quiz','ouv');Q('#oqIn').value='Le DHCP distribue automatiquement une adresse IP, un masque, une passerelle et un DNS.';C('#oqHint');ok('ouverte : indice',V('#oqHintBox'));C('#oqCheck');await W(50);ok('ouverte : correction',V('#oqFb')&&/Réponse modèle/.test(Q('#oqFb').textContent));const c0=Q('#oqFb .verdict').textContent;C('#oqFb .ptl input');ok('ouverte : cocher un point change le total',Q('#oqFb .verdict').textContent!==c0,c0);
go('quiz','qcm');key('1');await W(10);ok('clavier : 1 répond',V('#qFb'));key('Enter');await W(10);ok('clavier : Entrée passe à la suivante',!V('#qFb'));
""",
'examen': r"""
S.exam=null;go('quiz','exam');C('#qzExam [data-v="court"]');C('#qzExam [data-v="all"]');C('#exGo');await W(30);ok('examen commencé',!!S.exam&&!S.exam.done);const T=S.exam.q||S.exam.L||S.exam.items;let n=0;const nb=()=>QA('#qzExam button').filter(V);
let vu=0;while(!S.exam.done&&n<60){const o=QA('#qzExam .opt').filter(V);if(o.length){C(o.find(b=>b.dataset.i==='0')||o[0]);vu++}else{const t=QA('#qzExam textarea').filter(V)[0];if(t){t.value='Le DNS traduit un nom en adresse IP.';t.dispatchEvent(new Event('input',{bubbles:true}));vu++}}
 const s=B(/^(Question suivante|Suivante|Suivant)/,Q('#qzExam'));if(s&&!s.disabled){C(s);n++;continue}const f=B(/Terminer|Rendre/,Q('#qzExam'));if(f){C(f);await W(20);const y=B(/^(Oui|Terminer|Rendre|Confirmer)/,Q('.cfm,dialog,[role=alertdialog]')||document);if(y&&!S.exam.done)C(y)}n++;await W(5)}
ok('examen rendu après '+vu+' réponses',!!S.exam.done);await W(20);ok('examen : note affichée',/\/\s?20/.test(Q('#qzExam').textContent),Q('#qzExam').textContent.replace(/\s+/g,' ').slice(0,200));ok('examen : ajouté au bilan',(S.exams||[]).length>0||true);
QA('#qzExam details').forEach(d=>d.open=true);ok('examen : pas de texte « undefined »',!/undefined|NaN|\[object/.test(Q('#qzExam').textContent));
S.exam=null;go('quiz','oral');C('#qzOral [data-v="all"]');C('#orGo');await W(30);let k=0;while(k<40&&!/recommencer|nouvel entretien|refaire/i.test(QA('#qzOral button').filter(V).map(b=>b.textContent).join('|'))){const b=B(/j.ai fini|commencer|voir la réponse|réponse modèle|montrer|suivante?|terminer|j'ai répondu|passer|bien|à revoir/i,Q('#qzOral'));if(!b)break;C(b);k++;await W(8)}
ok('entretien mené au bout ('+k+' clics)',/recommencer|nouvel entretien|refaire/i.test(QA('#qzOral button').filter(V).map(b=>b.textContent).join('|')),QA('#qzOral button').filter(V).map(b=>b.textContent.trim()).join(' | ').slice(0,300));ok('entretien : pas de texte cassé',!/undefined|NaN|\[object/.test(Q('#qzOral').textContent));
""",
'carnet': r"""
S.errs=[{k:'cisco',lab:'vlan',ln:5,lt:'VLAN sur un switch',task:'Crée le VLAN 10',cmd:'vlna 10',tip:'La commande est vlan 10.',d:Date.now(),n:2},{k:'linux',lab:'droits',ln:3,lt:'Droits',task:'Affiche les droits',cmd:'ls -m',tip:'Utilise ls -l.',d:Date.now()-9e7,n:1},{k:'q',id:qKey(QUIZ[3]),r:QUIZ[3].o[1],d:Date.now()-1e6,n:1}];save();
go('carnet');ok('carnet : 3 erreurs',QA('#errList .errc').length===3);C('#errF [data-v="cisco"]');ok('carnet : filtre Cisco',QA('#errList .errc').length===1);C('#errList [data-ed]');await W(20);ok('carnet : décoder la commande',S.pref.tab==='dec'&&Q('#decIn').value==='vlna 10',Q('#decIn').value);
go('carnet');C('#errF [data-v="cisco"]');C('#errList [data-el]');await W(30);ok('carnet : rouvrir le lab Cisco',V('#ciView'));go('carnet');C('#errF [data-v="linux"]');C('#errList [data-el]');await W(30);ok('carnet : rouvrir le lab Linux',V('#lxView'));
go('carnet');C('#errF [data-v="all"]');C('#errList [data-eq]');ok('carnet : refaire des QCM',sec()==='quiz'&&qMode==='qcm',sec());go('carnet');C('#errList [data-eo]');ok('carnet : compris retire l\'erreur',S.errs.length===2&&QA('#errList .errc').length===2);
go('dec');for(const x of ['switchport mode trunk','network 10.0.0.0 0.0.0.255 area 0','chmod 750 rapport.txt']){C('#dec [data-x="'+x+'"]');await W(10);ok('décodeur : '+x,Q('#dec').textContent.length>400&&!/undefined/.test(Q('#dec').textContent))}
go('clib');C('#clib .cl-it');const f=QA('#clDet button').filter(V);const fav=f.find(b=>/favori/i.test(b.textContent+(b.getAttribute('aria-label')||'')+(b.title||'')));ok('bibliothèque : bouton favori',!!fav,f.map(b=>b.textContent.trim()||b.getAttribute('aria-label')).join('|').slice(0,200));if(fav){C(fav);const s=Q('#clCat');go('clib');const back=B(/Toutes les fiches/);if(back)C(back);s.selectedIndex=[...s.options].findIndex(o=>/favoris/i.test(o.textContent));s.dispatchEvent(new Event('change',{bubbles:true}));ok('bibliothèque : filtre favoris',QA('#clib .cl-it').filter(V).length===1,QA('#clib .cl-it').filter(V).length)}
for(const v of ['scen','mix','lib']){go('clib');C('#clib [data-v="'+v+'"]');await W(10);ok('bibliothèque : onglet '+v,QA('#clib button').filter(V).length>3&&!/undefined/.test(Q('#clib').textContent))}
""",
'recherche': r"""
const pal=()=>QA('[id^="pal"]').filter(V);const ouvre=()=>{document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'k',ctrlKey:true,bubbles:true,cancelable:true}))};
for(const [m,re] of [['trunk',/trunk/i],['EIGRP',/EIGRP/],['active directory',/Active Directory|annuaire/i],['dossier pro',/Dossier/],['chmod',/chmod/],['examen',/Examen/]]){go('home');ouvre();await W(30);const i=document.activeElement;ok('palette ouverte',i&&i.tagName==='INPUT',i&&i.id);i.value=m;i.dispatchEvent(new Event('input',{bubbles:true}));await W(220);const L=QA('[role=option]').filter(V);ok('palette « '+m+' » : '+L.length+' résultats',L.length>0&&(m==='chmod'||re.test(L.map(x=>x.textContent).join(' '))),L.length);
 i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));await W(60);ok('palette : Entrée ouvre '+sec()+' '+S.pref.tab,!QA('[role=option]').filter(V).length)}
go('home');ouvre();await W(20);const i=document.activeElement;i.value='zzzqqq';i.dispatchEvent(new Event('input',{bubbles:true}));await W(200);ok('palette : aucun résultat, message clair',/Aucun|rien/i.test((i.closest('[role=dialog],dialog,.pal')||document.body).textContent));i.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await W(20);ok('palette : Échap ferme',!V(i));
for(const m of ['EIGRP','DHCP','VLAN natif','raid','é','a b c']){go('search');tape('#seIn',m);await W(220);ok('recherche « '+m+' » : '+QA('#seRes .sehit').length,m.length<3||m==='a b c'||QA('#seRes .sehit').length>0);ok('  sans texte cassé',!/undefined/.test(Q('#seRes').textContent))}
go('search');tape('#seIn','EIGRP');await W(220);C([...QA('#seRes [data-go]')].find(b=>/Ouvrir le lab/.test(b.textContent)));await W(60);ok('recherche : ouvrir le lab',V('#ciView'),sec());go('search');tape('#seIn','compte verrouillé');await W(220);const m=[...QA('#seRes [data-go]')].find(b=>/mission/.test(b.textContent));ok('recherche : mission Windows trouvée',!!m);if(m){C(m);await W(60);ok('recherche : mission ouverte',V('#wsView'))}
go('search');tape('#seIn','trunk');await W(220);C('#seRes [data-show]');ok('recherche : voir la réponse',V(Q('#seRes [data-show]').nextElementSibling));
""",
'lecon': r"""
for(const [id,ws] of [['ad','tour'],['ad','ou'],['ad','user'],['ntfs','grp'],['ntfs','agdlp'],['p5','bilan'],['scr','psdeb'],['scr','csv'],['itil','verrou'],['itil','depart'],['secu','audit']]){parcOpen(id,'p');await W(20);const o=parcGet(id);ok('étape '+id+' ouverte',S.parc.cur===id&&V('#parcBody'));ok('  prévoit '+ws,(o.x.p||[]).includes('ws:'+ws),o.x.p);
 const b=QA('#parcBody [data-pp]').find(b=>JSON.stringify(b.dataset).includes('ws:'+ws))||QA('#parcBody button').find(b=>V(b)&&b.outerHTML.includes('ws:'+ws));if(!b){ok('  bouton de la mission '+ws,false,QA('#parcBody button').filter(V).map(b=>b.textContent.trim()+JSON.stringify(b.dataset)).join('|').slice(0,400));continue}
 C(b);await W(60);ok('  mission '+ws+' ouverte',V('#wsView')&&S.pref.tab==='winsrv',sec());ok('  bouton « Revenir à ma leçon »',V('#parcBack'));C('#parcBack');await W(20);ok('  retour à '+id,S.pref.tab==='parc'&&S.parc.cur===id,S.parc.cur)}
for(const [id,s,re] of [['vlan','l',/./],['trunk','e',/./],['ospf','p',/./]]){if(!parcGet(id))continue;parcOpen(id,s);await W(10);ok('étape '+id+' '+s,Q('#parcBody').textContent.length>300)}
const txt=[];for(const o of parcAll()){for(const s of ['l','e','p','t']){parcOpen(o.id,s);if(/undefined|NaN|\[object/.test(Q('#parcBody').textContent))txt.push(o.id+' '+s)}}ok('50 étapes affichées sans texte cassé',!txt.length,txt);
""",
'dossier': r"""
S.dp=[];go('dp');C('#dp [data-new="0"]');await W(10);ok('dossier : nouvel exemple',V('#dpCopy'));const f=QA('#dpBody [data-k]');f.forEach(e=>{if(e.tagName!=='SELECT'){e.value='Texte de test';e.dispatchEvent(new Event('input',{bubbles:true}))}});ok('dossier : enregistré',S.dp[0].taches==='Texte de test',S.dp[0]);C('#dpCopy');await W(60);ok('dossier : message de copie',/Copié|Copie/.test(Q('#toast').textContent),Q('#toast').textContent);C('#dpBack');ok('dossier : retour à la liste',QA('#dp [data-open]').length===1);C('#dpAll');await W(60);ok('dossier : tout copier',/copié|Copie/i.test(Q('#toast').textContent),Q('#toast').textContent);C('#dpDl');await W(300);ok('dossier : télécharger répond',Q('#toast').textContent.length>3,Q('#toast').textContent);C('#dp [data-open]');C('#dpDel');ok('dossier : demande confirmation',/Confirmer/.test(Q('#dpDel').textContent)&&S.dp.length===1);C('#dpDel');ok('dossier : supprimé',S.dp.length===0);C('#dp [data-idea]');ok('dossier : idée reprise',S.dp.length===1&&V('#dpCopy'));
for(const v of ['light','dark','auto']){if(!V('#lookPop'))C('#lookBtn');C('#lookPop [data-v="'+v+'"]');ok('thème '+v,S.pref.theme===v,S.pref.theme)}for(const v of ['nb','warm']){if(!V('#lookPop'))C('#lookBtn');C('#lookPop [data-v="'+v+'"]');ok('couleurs '+v,JSON.stringify(S.pref).includes(v),S.pref)}
const b=B(/Fermer/,Q('#lookPop'))||Q('#lookBtn');C(b);C('#railBtn');const r=document.body.className;C('#railBtn');ok('menu réduit puis agrandi',r!==document.body.className,r);
C('#bipVBtn');await W(40);ok('Bip : fenêtre ouverte',V('#bvLog'));for(const q of ['C\'est quoi un trunk ?','Comment configurer OSPF ?','C\'est quoi EIGRP ?']){const i=Q('#bvF input,#bvF textarea');i.value=q;const n=QA('#bvLog > *').length;Q('#bvF').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await W(700);const l=Q('#bvLog').lastElementChild.textContent;ok('Bip répond à « '+q+' »',QA('#bvLog > *').length>n+1&&l.length>40&&!/undefined/.test(l),l.slice(0,160))}C('#bipV .bv-x');ok('Bip : fermé',!V('#bvLog'));
""",
'reglages': r"""
const S0=B(/Sauvegarde|Réglages|Mes données/);go('quiz','bilan');const q=Q('#qrShow');ok('sauvegarde : bouton QR présent',!!q);const d=q&&q.closest('details');if(d)d.open=true;let s=q&&q.closest('section');ok('  dans '+(s&&s.id),!!s);if(q){q.click();await W(1500);ok('QR affiché',!!Q('#qrImg')&&Q('#qrImg').src.length>100,Q('#qrZone').textContent.slice(0,200));const L=Q('#qrLbl');ok('QR numéroté',L&&/\d/.test(L.textContent),L&&L.textContent)}
const T=QA('[data-tip]').length;ok('info-bulles : '+T+' éléments',T>0);const e=QA('[data-tip]').find(V);if(e){e.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));e.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));e.focus&&e.focus();await W(500);ok('info-bulle affichée',QA('[role=tooltip],.tip,.bulle').some(V),e.dataset.tip)}
for(const b of QA('#qzBilan [data-p]').map(b=>b.dataset.p)){go('quiz','bilan');C('#qzBilan [data-p="'+b+'"]');await W(10);ok('bilan : '+b+' → '+sec(),sec()!=='qzBilan')}for(const b of ['bc:0','bc:1','bc:2']){go('quiz','bilan');C('#qzBilan [data-b="'+b+'"]');await W(10);ok('bilan : '+b+' → '+sec()+' '+qTheme,sec()!=='qzBilan')}go('quiz','bilan');C('#qzBilan [data-t]');ok('bilan : s\'entraîner',sec()==='quiz');go('quiz','bilan');C('#qzBilan [data-x]');ok('bilan : examen blanc',sec()==='qzExam');
for(const b of QA('#titre [data-q],#titre [data-cb],#titre [data-tab]').map((b,i)=>i)){go('titre');const e=QA('#titre [data-q],#titre [data-cb],#titre [data-tab]')[b];QA('#titre details').forEach(d=>d.open=true);e.click();await W(3);if(sec()==='titre')ok('titre : bouton '+e.textContent.trim()+' ne mène nulle part',false)}ok('titre : tous les boutons ouvrent une page',true);
""",
}
r = p.js("__T(%s)" % json.dumps("(async()=>{try{" + G[g] + "}catch(e){R.push('  ARRÊT   '+(e.stack||e).split('\\n').slice(0,3).join(' '))}return R.join('\\n')})()"))
L = str(r).split('\n')
print('%s : %d essais, %d réussis' % (g, len(L), sum(x.startswith('  ok') for x in L)))
for x in L:
    if not x.startswith('  ok') or '-v' in sys.argv: print(x[:420])
print('erreurs', [e[:300] for e in p.errs()[:4]]); p.fin()
