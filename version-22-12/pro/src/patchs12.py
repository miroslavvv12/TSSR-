# ---------- second écran, et identifiant du lab ouvert ----------
m('labs',"openEx(id) { const e = X.E.find(x => x.id === id)","openEx(id) { q('#nlView').dataset.lab = id; const e = X.E.find(x => x.id === id)")
m('labs',"function openFree(i) { ","function openFree(i) { q('#nlView').dataset.lab = ''; ")
m('labs',"lab = LABS.find(l => l.id === id) || LABS[0]; ST.cur = lab.id; st = null;","lab = LABS.find(l => l.id === id) || LABS[0]; ST.cur = lab.id; q('#lxView').dataset.lab = lab.id; st = null;")
m('labs',"lab = LABS.find(l => l.id === id) || LABS[0]; ST.cur = lab.id;\n","lab = LABS.find(l => l.id === id) || LABS[0]; ST.cur = lab.id; q('#ciView').dataset.lab = lab.id;\n")
m('winsrv',"function open(id){load();M=WsMis.get(id);if(!M)return;","function open(id){load();M=WsMis.get(id);if(!M)return;q('#wsView').dataset.lab=id;")
_ec=f'<a class="tb pconly" id="ecranBtn" href="#" target="_blank" rel="noopener">{ico("ecran")}<span class="tl">Second écran</span></a>\n  '
r('<button class="tb pconly" id="fullBtn"',_ec+'<button class="tb pconly" id="fullBtn"')
r("$('#duoBtn').onclick=()=>{if(Volet.on)",R('js/ecran.js')+"$('#duoBtn').onclick=()=>{if(Volet.on)")
# en-tête de chaque volet, à deux pages
r("O.push(['grand','full','Cette page seule, en plein écran']);","O.push(['ecran','ecran','']);O.push(['grand','full','Cette page seule, en plein écran']);")
r("const oh=O.map(([o,i,t])=>`<button","const oh=O.map(([o,i,t])=>o==='ecran'?`<a class=\"tb\" data-o=\"ecran\" href=\"#\" target=\"_blank\" rel=\"noopener\">${svgI(i)}</a>`:`<button")
r("else if(o)({swap:","else if(o&&o.dataset.o!=='ecran')({swap:")
r("function navTabs(){Volet.maj()}","function navTabs(){Volet.maj()}\nlet Ecr=null;")
r("Volet.maj();parcBack()}\n","Volet.maj();parcBack();Ecr&&Ecr.maj()}\n")
r("errCount();tmTick();Volet.reprise()}catch(e){}});","errCount();tmTick();Ecr=Ecran;if(!Ecran.debut())Volet.reprise();Ecran.maj()}catch(e){}});")
# la seconde fenêtre n'enregistre pas sa page ni son menu : la première retrouve les siens
r("const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};","""const save=()=>{try{let o=S;if(document.body.classList.contains('second')){let p={};try{p=JSON.parse(localStorage.getItem(KEY)).pref||{}}catch(e){}
  o={...S,pref:{...S.pref}};for(const k of ['tab','qMode','duo','navp','lastTab','sideOff'])if(k in p)o.pref[k]=p[k];else delete o.pref[k]}
  localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};""")
