# synchro : tous les cas, avec un faux cloud et de vrais clics. usage : tsync2.py <groupe 1..5> [page]
from base import *
import sys,re,base64,gzip
from vrai import lire
V={k:x['txt'] for k,x in lire().items()};SK='tssr-entrainement';NEW=json.loads(V[SK])
PG=(sys.argv[2] if len(sys.argv)>2 else 'boot_test.html')+'?garde=1&vrai'
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
def copie(o,**k):
    c=json.loads(json.dumps(o));c.update(k);return c
def old(d=20809):
    o=copie(NEW,qn=7,score={},srs={"NAT / PAT|Que veut dire PAT ?":[1,20809]});o['qlast'].pop("NAT / PAT|Que veut dire PAT ?",None);o['plan']['d']=d;o['pref']['planDur']='120';return o
HASH=r"""const H=s=>{if(s==null)return '0';let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return (b>>>0).toString(36)+(a>>>0).toString(36)+':'+s.length};"""
PRE=r"""(()=>{if(location.protocol!=='file:')return;const D=%s,SY=%s,OPT=%s;
"""+HASH+r"""
if(!sessionStorage.getItem('deja')){sessionStorage.setItem('deja','1');sessionStorage.setItem('charges','0');localStorage.clear();for(const k in D)localStorage.setItem(k,D[k]);
 if(SY){const M={dev:'moi',h:{},st:{},last:1000};for(const k of SY){M.h[k]=H(D[k]);M.st[k]=1000}localStorage.setItem('tssr-sync',JSON.stringify(M))}}
sessionStorage.setItem('charges',''+(+sessionStorage.getItem('charges')+1));
const d0=Date.now;window.__saut=0;Date.now=()=>d0()+__saut;
const C='FAUX-CLOUD',subs=[];const lit=()=>JSON.parse(localStorage.getItem(C)||'{}');window.__n=0;window.__lu=0;window.__muet=false;
const met=Storage.prototype.setItem;const ec=o=>met.call(localStorage,C,JSON.stringify(o));
const snap=()=>({metadata:{fromCache:false},docs:Object.entries(lit()).map(([id,d])=>({id,data:()=>d}))});const dit=()=>{if(!__muet)subs.forEach(f=>f(snap()))};window.__dit=dit;
window.__cloud=(k,v,t)=>{const o=lit();o[k]={z:0,v,t:t||d0(),dev:'autre'};ec(o);dit()};
addEventListener('storage',e=>{if(e.key===C)setTimeout(dit,60)});
window.claude={use:async n=>n==='db'?{doc:p=>({get:async()=>{await new Promise(r=>setTimeout(r,60));__lu++;const x=lit()[p.split('/').pop()];return{exists:!!x,data:()=>x,metadata:{fromCache:false}}},
 set:async d=>{await new Promise(r=>setTimeout(r,40));const o=lit();o[p.split('/').pop()]=d;ec(o);__n++;setTimeout(dit,60)}}),collection:()=>({onSnapshot:f=>{subs.push(f);setTimeout(()=>{if(!__muet)f(snap())},OPT.delai||30)}})}:n==='user'?{id:async()=>'u1'}:null};
/* la page qui s'en va continue de vivre un instant : ses minuteries enregistrent encore */
if(OPT.course){const s0=Storage.prototype.setItem;const it=setInterval(()=>{if(sessionStorage.getItem('tssr-sync-rl')&&+sessionStorage.getItem('charges')===1){}},5);
 const g=sessionStorage.setItem;Storage.prototype.setItem=function(k,v){met.call(this,k,v);if(k==='tssr-sync-rl')Promise.resolve().then(()=>{for(let i=0;i<3;i++)window.__T&&__T('save()')})}}
})();
"""
R=[]
VIERGE=open('viergecisco.json',encoding='utf-8').read()
class Fen:
    def __init__(s,loc,cloud,sync=None,opt={},attend=2.4,pg=None):
        D={k:(v if isinstance(v,str) else J(v)) for k,v in loc.items()};C={k:{'z':0,'v':(v if isinstance(v,str) else J(v)),'t':2000,'dev':'autre'} for k,v in cloud.items()};D['FAUX-CLOUD']=json.dumps(C)
        s.p=Page(iso=True);s.p.size(1440,900);s.p.c('Page.addScriptToEvaluateOnNewDocument',source=PRE%(json.dumps(D),json.dumps(sync),json.dumps(opt)))
        s.p.go('file:///'+W+(pg or PG));time.sleep(attend)
    def js(s,x): return s.p.js(x)
    def clic(s,sel):
        x=s.js("(()=>{const e=document.querySelector(%s);if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"%json.dumps(sel))
        if not x: print('   !! introuvable',sel);return
        for t in('mousePressed','mouseReleased'): s.p.c('Input.dispatchMouseEvent',type=t,x=x[0],y=x[1],button='left',clickCount=1)
        time.sleep(.15)
    def clic2(s,m):
        i=s.js("[...document.querySelectorAll('#syncBan button')].findIndex(b=>b.textContent.includes(%s))"%json.dumps(m));s.clic('#syncBan button[data-i="%d"]'%i)
    def avance(s,n=3):
        s.clic('.mark');[s.js("__T(\"tally('quiz',true)\")") for _ in range(n)]
    def etat(s):
        return s.js("""(()=>{const L=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return 0}},c=(JSON.parse(localStorage['FAUX-CLOUD'])['tssr-entrainement']||{});const cv=c.v==null?null:c.z?'gz':JSON.parse(c.v);
 const l=L('tssr-entrainement')||{};return{S:(__T('S.score.quiz')||{}).n||0,ls:((l.score||{}).quiz||{}).n||0,cl:cv&&cv!=='gz'?((cv.score||{}).quiz||{}).n||0:cv,dev:c.dev,n:__n,lu:__lu,ch:+sessionStorage.charges,q:/Laquelle garder/.test((document.querySelector('#syncBan')||{}).textContent||''),b:((document.querySelector('#syncBan')||{}).textContent||'').slice(0,60),st:document.querySelector('#autoSyncSt').textContent.slice(0,50),sv:(L('tssr-sauvegardes')||[]).map(x=>x.note||'')}})()""")
    def fin(s):
        e=s.p.errs();s.p.fin();return e
def vu(nom,f,**att):
    e=f.etat();er=f.fin();bad=[k for k,v in att.items() if (not v(e[k]) if callable(v) else e[k]!=v)]
    print(('OK    ' if not bad and not er else 'ÉCHEC ')+nom+('' if not bad else '  '+str({k:e[k] for k in bad}))+('  erreurs '+str(er[:2]) if er else ''));
    if bad: print('        ',e)
def g1():
    f=Fen({SK:old(20808)},{SK:NEW},[SK]);vu("l'autre a avancé, ici rien depuis hier : repris sans question",f,S=1,ls=1,q=False,n=0,ch=2)
    f=Fen({SK:old()},{SK:NEW},[SK]);vu("l'autre a avancé, ici rien, même jour : repris sans question",f,S=1,ls=1,q=False,n=0,ch=2)
    f=Fen({},V,None);e=f.js("[localStorage['tssr-cisco'],localStorage['tssr-linux']]");ok=e==[V['tssr-cisco'],V['tssr-linux']];vu("appareil neuf : tout est repris sans question"+('' if ok else ' (LABS DIFFÉRENTS)'),f,S=1,q=False,n=0,ch=2)
    f=Fen({SK:old()},{SK:NEW},None);vu("sans repère de synchro (ancienne version), l'autre contient tout : repris",f,S=1,ls=1,q=False,n=0,ch=2)
def g2():
    a=copie(NEW,score={'quiz':{'ok':4,'n':5}});b=copie(NEW,score={'quiz':{'ok':1,'n':1},'sr':{'ok':3,'n':3}})
    f=Fen({SK:a},{SK:b},None);vu("les deux ont avancé : la question est posée",f,S=5,q=True,n=0,ch=1)
    f=Fen({SK:a},{SK:b},None);f.clic2('autre');time.sleep(2);vu("  choix « autre appareil »",f,S=1,ls=1,q=False,ch=2,sv=lambda x:'avant synchro' in x)
    f=Fen({SK:a},{SK:b},None);f.js("__saut=36e5");f.clic2('cet');time.sleep(1.6);vu("  choix « cet appareil », une heure après",f,S=5,ls=5,q=False,ch=1,cl=lambda x:x in('gz',5),dev=lambda x:x!='autre',sv=lambda x:any('autre appareil' in y for y in x))
    f=Fen({SK:a},{SK:NEW},None);time.sleep(.6);vu("ici en avance, l'autre n'a rien de plus : envoyé sans question",f,S=5,q=False,ch=1,dev=lambda x:x!='autre')
def g3():
    f=Fen({SK:NEW},{SK:NEW},[SK]);f.avance();time.sleep(4.6);vu("je travaille ici : envoyé",f,S=4,ls=4,q=False,dev=lambda x:x!='autre',ch=1,lu=0)
    n2=copie(NEW,qn=30,pref={**NEW['pref'],'tab':'parc','look':'nb'},plan=None);f=Fen({SK:NEW},{SK:n2},[SK]);vu("l'autre a seulement ouvert l'appli : ni question ni rechargement",f,S=1,q=False,n=0,ch=1)
    f=Fen({SK:old()},{SK:NEW},[SK],{'delai':2200},1);f.clic('[data-grp="plan"]');time.sleep(2.6);vu("clic dans le menu avant la fin de la connexion : repris sans question",f,S=1,ls=1,q=False,n=0,ch=2)
    f=Fen({SK:old()},{SK:NEW},[SK],{'course':1});vu("la page qui s'en va enregistre encore : la nouvelle progression tient",f,S=1,ls=1,q=False,n=0)
def g4():
    # réveil du PC : l'autre a avancé pendant la nuit, la page ne le sait pas encore
    f=Fen({SK:NEW},{SK:NEW},[SK]);f.js("__muet=true;__cloud('%s',%s);__saut=8*36e5"%(SK,json.dumps(J(copie(NEW,score={'quiz':{'ok':9,'n':9}})))));f.clic('[data-grp="plan"]');time.sleep(4.8)
    vu("réveil, un clic de menu : rien n'est écrasé, on propose de recharger",f,n=0,cl=9,q=False,b=lambda x:x.startswith('Tu as progressé'),lu=lambda x:x>=1)
    f=Fen({SK:NEW},{SK:NEW},[SK]);f.js("__muet=true;__cloud('%s',%s);__saut=8*36e5"%(SK,json.dumps(J(copie(NEW,score={'quiz':{'ok':9,'n':9}})))));f.avance(2);time.sleep(4.8)
    vu("réveil, de vraies réponses : rien n'est écrasé, la question est posée",f,n=0,cl=9,q=True,S=3)
    f=Fen({SK:NEW},{SK:NEW},[SK]);f.clic('.mark');f.js("__cloud('%s',%s)"%(SK,json.dumps(J(copie(NEW,score={'quiz':{'ok':9,'n':9}})))));time.sleep(.6);a=f.etat()['b'][:15];f.clic('#syncBan button');time.sleep(2);vu("page ouverte, l'autre avance : « Recharger » reprend sa progression ("+a+")",f,S=9,ls=9,q=False,n=0,ch=2)
    f=Fen({SK:NEW},{SK:NEW},[SK]);f.clic('.mark');f.js("__cloud('%s',%s)"%(SK,json.dumps(J(copie(NEW,score={'quiz':{'ok':9,'n':9}})))));time.sleep(.5);f.avance(2);f.clic('#syncBan button');time.sleep(1);vu("  … et si j'ai continué ici entre-temps : la question est posée",f,S=3,q=True,n=0,cl=9)
def g5():
    CI=open('vraicisco.json',encoding='utf-8').read();net=json.loads(CI)['labs']['vlan']['net']
    neuf=J({"labs":{"vlan":{"n":0,"net":VIERGE}},"cur":"vlan"})
    f=Fen({SK:NEW},{SK:NEW,'tssr-cisco':CI},[SK]);x=f.js("localStorage['tssr-cisco']")==CI;vu("labs Cisco faits ailleurs, jamais ouverts ici : repris sans question"+('' if x else ' (DIFFÉRENT)'),f,q=False,n=0,ch=2)
    f=Fen({SK:NEW,'tssr-cisco':neuf},{SK:NEW,'tssr-cisco':CI},[SK]);x=f.js("(JSON.parse(localStorage['tssr-cisco']).labs.vlan||{}).n");vu("lab ouvert ici sans rien taper, fait ailleurs : repris (tâches faites : %s)"%x,f,q=False,ch=2)
    f=Fen({SK:NEW,'tssr-cisco':CI},{SK:NEW,'tssr-cisco':neuf},[SK]);time.sleep(.5);x=f.js("(JSON.parse(localStorage['tssr-cisco']).labs.vlan||{}).n");vu("lab fait ici, seulement ouvert ailleurs : gardé (tâches faites : %s)"%x,f,q=False,ch=1)
def g6():
    f=Fen({SK:NEW,**{k:v for k,v in V.items() if k!=SK}},V,list(V));time.sleep(3);vu("tout est à jour : rien ne part, rien ne recharge",f,S=1,q=False,n=0,ch=1,lu=0)
    f=Fen({SK:NEW},{SK:NEW},[SK]);f.clic('.mark');f.js("(async()=>{localStorage.removeItem('tssr-entrainement');Porte.recharge()})()");time.sleep(2.6);e=f.js("JSON.parse(localStorage['FAUX-CLOUD'])['tssr-entrainement'].v");vu("remise à zéro ici : envoyée aussi",f,S=0,dev='moi',q=False);print('        en ligne :',e)
    f=Fen({},V,None);x=[k for k in V if f.js("localStorage['%s']"%k)!=V[k]];vu("appareil neuf : copie complète "+(str(x) if x else ''),f,S=1,q=False,n=0,ch=2)
def g7():
    a=copie(NEW,score={'quiz':{'ok':0,'n':1}},miss={"NAT / PAT|Que veut dire PAT ?":1},srs={"NAT / PAT|Que veut dire PAT ?":[0,20809]},day={'d':20808,'n':1},act={'20808':1});b=copie(NEW,score={'quiz':{'ok':1,'n':2}})
    f=Fen({SK:a},{SK:b},None);vu("sans repère, erreur ici corrigée ailleurs : repris sans question",f,S=2,q=False,ch=2,n=0)
    a=copie(NEW,score={'quiz':{'ok':40,'n':52}},srs={"DNS|x":[1,20809]},day={'d':20808,'n':12});a['parc']['r']['pc']={'ok':20807,'l':20807};a['parc']['r']['win1']={'ok':20808,'l':20808}
    for th,l,h,n in (('light',1440,900,'a'),('dark',1024,768,'b'),('light',390,800,'c')):
        f=Fen({SK:a},{SK:b,'tssr-cisco':json.dumps({"labs":{"vlan":{"n":10,"done":1,"net":json.loads(open('vraicisco.json',encoding='utf-8').read())['labs']['vlan']['net']}}})},None);f.p.size(l,h);f.p.theme(th);time.sleep(.3);f.p.shot('q_%s.png'%n)
        if n=='a': print('   ',f.js("[...document.querySelectorAll('#syncBan li,#syncBan button')].map(x=>x.className+' '+x.textContent)"))
        vu("la question dit ce que contient chaque version (%d)"%l,f,q=True,S=52,ch=1,n=0)
def g8():
    # le vrai cas du 22 décembre : panneau de Claude (une réponse de novembre, labs effacés) contre le PC du matin
    import vrai;P0=json.loads(vrai.lire()[SK]['txt']);P0['pref'].pop('duo',None)
    f=Fen({SK:P0},V,None);print('   ',f.js("[...document.querySelectorAll('#syncBan li,#syncBan button')].map(x=>x.className+' '+x.textContent)"));vu("cas réel : la question montre les labs commencés",f,q=True,n=0)
    f=Fen({SK:P0},V,None);f.clic2('cet');time.sleep(2.2);x=f.js("Object.fromEntries(Object.entries(JSON.parse(localStorage['FAUX-CLOUD'])).map(([k,c])=>[k,c.v==null?'vide':c.dev]))");vu("  « cet appareil » : les labs de l'autre ne sont pas effacés "+str(x),f,q=False)
    f=Fen({SK:P0},V,None);f.clic2('autre');time.sleep(2.2);x=[k for k in V if k!=SK and f.js("localStorage['%s']"%k)!=V[k]];vu("  « autre appareil » : tout le reste vient avec (différents : %s)"%x,f,q=False,S=1,ch=2)
{'1':g1,'2':g2,'3':g3,'4':g4,'5':g5,'6':g6,'7':g7,'8':g8}[sys.argv[1]]()
