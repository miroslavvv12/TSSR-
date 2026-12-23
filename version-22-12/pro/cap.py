# cap.py theme largeur hauteur nom ... : captures d'états en cours d'exercice (voir ETATS)
from base import *
import sh_ex
ETATS={
 'qcmko':"go('quiz','qcm');$1('#qcmCard .opt:nth-child(3)').click()",
 'qcmok':"go('quiz','qcm');$1('#qcmCard .opt').click();if($1('#qcmCard .opt.ko')){[...$2('#qcmCard button')].find(b=>/suivante/i.test(b.textContent)&&!b.hidden).click();$1('#qcmCard .opt').click()}",
 'fcback':"go('quiz','cartes');$1('.fcface').click()",
 'ouv':"go('quiz','ouv');$1('#oqIn').value='Un VLAN separe le reseau en plusieurs domaines de diffusion';$1('#oqOk')&&$1('#oqOk').click()",
 'exrun':"go('quiz','exam');$1('#exGo').click();$1('#exOpts .opt').click();$1('#exNext').click();$1('#exFlag').click();$1('#exOpts .opt:nth-child(2)').click();$1('#exNext').click()",
 'exres':"go('quiz','exam');$1('#exGo').click();for(let i=0;i<12;i++){const o=$1('#exOpts .opt:nth-child('+(1+i%4)+')');if(o)o.click();$1('#exNext').click()}$1('#exEnd').click();$1('#exEnd').click()",
 'orrun':"go('quiz','oral');$1('#orGo').click()",
 'orcor':"go('quiz','oral');$1('#orGo').click();$1('#orNotes').value='le contexte';$1('#orDone').click()",
 'orfin':"go('quiz','oral');$1('#orGo').click();for(let i=0;i<9&&$1('#orDone');i++){$1('#orDone').click();const c=$1('#orBody .ptl input');if(c&&i%2)c.checked=true;$1('#orNext').click()}",
 'clfiche':"go('clib');$1('#clList [data-f=ospf],#clList .cl-it:nth-child(1)').click()",
 'clospf':"go('clib');CLIB.open((CLIB.F.find(f=>/OSPF/.test(f.t)&&f.ex)||CLIB.F[20]).id)",
 'clscen':"go('clib');$1('#clView [data-v=scen]').click()",
 'clmix':"go('clib');$1('#clView [data-v=mix]').click()",
 'cldesk':"go('clib');$1('#clView [data-v=mix]').click();const b=[...$2('#clMix button')].find(b=>/commencer|lancer|d.marrer/i.test(b.textContent));b&&b.click()",
 'deccmd':"go('dec');$1('#decIn').value='switchport trunk allowed vlan 10,20';$1('#decIn').dispatchEvent(new Event('input',{bubbles:true}))",
 'declin':"go('dec');$1('#decIn').value='chmod 750 rapport.txt';$1('#decIn').dispatchEvent(new Event('input',{bubbles:true}))",
 'dpform':"go('dp');$1('#dpBody [data-idea]').click()",
 'dplist':"go('dp');$1('#dpBody [data-idea]').click();$1('#dpBack').click();$1('#dpBody [data-new=\"1\"]').click();$1('#dpBack').click()",
 'carnet':"__T(\"S.errs=[{k:'q',id:qKey(QUIZ[5]),r:QUIZ[5].o[1],d:Date.now()-864e5,n:2},{k:'q',id:qKey(QUIZ[60]),r:null,d:Date.now()-2*864e5,n:1},{k:'cisco',lab:'vlan',ln:'3',lt:'VLAN et ports access',cmd:'switchport acces vlan 10',tip:'Verifie l orthographe : access prend deux s.',task:'Mets Fa0/1 dans le VLAN 10',d:Date.now()-864e5,n:1}];save();errCount&&errCount()\");go('quiz','qcm');go('carnet')",
 'reglages':"go('quiz','bilan');$1('#syncOpen').click();$1('#syncBox').scrollIntoView({block:'start'})",
 'raz':"go('quiz','bilan');$1('#resetAll').click();$1('#repOpen').click();$1('#resetAllBox').scrollIntoView({block:'center'})",
 'bilanbas':"go('quiz','bilan');$1('#syncOpen').scrollIntoView({block:'end'})",
 'timer':"__T('tmStart(120)');go('plan')",
 'timerp':"__T('tmStart(120)');go('quiz','qcm');$1('#ecfTimer [data-t=p]').click()",
 'cmddr':"go('cmd');$1('#cmdMode button:nth-child(2)').click();$1('#drGo')&&$1('#drGo').click()",
 'cmdcn':"go('cmd');const b=$1('#cmdMode button:last-child');b.click()",
 'cmdcn4':"go('cmd');$1('#cmdMode button:last-child').click();$1('#cnLv [data-v=\"4\"]').click();$1('#cnBody .sc').click()",
 'cmdko':"go('cmd');$1('#cmdIn').value='ip rute';$1('#cmdOk')?$1('#cmdOk').click():0",
 'atop':"go('atelier');$1('.ecf-step[open]')||$1('.ecf-step').setAttribute('open','');for(let i=0;i<3;i++)$1('.ecf-step[open] [data-a=hint]')&&$1('.ecf-step[open] [data-a=hint]').click();$1('.ecf-step[open] [data-a=sol]')&&$1('.ecf-step[open] [data-a=sol]').click();$1('.ecf-step[open]').scrollIntoView({block:'start'})",
 'atbl':"go('atelier');$1('#ecfSess button:nth-child(3)').click();$1('#drIn').value='enable\\nconfigure terminal\\nvlan 10\\nname X';$1('[data-d=check]').click();$1('[data-d=sol]').click()",
 'atsh':"go('atelier');$1('#ecfSess button:nth-child(4)').click();$1('.dr-opt').click()",
 'atmo':"go('atelier');$1('#ecfSess button:nth-child(5)').click();$1('.dr-opt').click()",
 'ater':"go('atelier');$1('#ecfSess button:nth-child(6)').click();$1('.dr-pick').click()",
 'atgu':"go('atelier');$2('.ecf-step').forEach(d=>d.open=false);const g=$1('.ecf-guide');g.closest('details').open=true;g.closest('details').scrollIntoView({block:'start'})",
 'rztraj':"go('reseau');$1('#rzMode button:nth-child(2)').click()",
 'rzok':"go('reseau');$1('#rzT .chip')&&$1('#rzT .chip').click();$1('#rzLog').scrollIntoView({block:'center'})",
 'srcalc':"go('sr');$1('#srMode button:nth-child(2)').click()",
 'srdec':"go('sr');$1('#srMode button:nth-child(3)').click()",
 'srdefi':"go('sr');const b=[...$2('#sr button')].find(b=>/Lancer le d/.test(b.textContent));b&&b.click()",
 'orseq':"go('ordre');$1('#oMode button:nth-child(2)').click()",
 'ports':"go('ports')",
 'rev':"go('quiz','rev')",
 'filtres':"go('quiz','qcm');$1('.filtres').open=true",
 'serfin':"go('quiz','qcm');for(let i=0;i<10;i++){const o=$1('#qcmCard .opt:nth-child('+(1+i%4)+')');o&&o.click();const n=[...$2('#qcmCard button')].find(b=>/suivante|bilan|fin/i.test(b.textContent)&&!b.hidden);n&&n.click()}",
 'vm1':"go('vm');document.querySelector('#vmL .sc[data-vm=srv]').click()",
 'so1':"go('soirs');$1('#soirs .sc').click()",
 'bip':"go('home');[...$2('button')].find(b=>/Demander à Bip/.test(b.textContent)).click()",
}
if __name__=='__main__':
    th,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
    for n in sys.argv[4:]:
        p=Page(iso=True);p.size(w,h,mob=w<700);p.theme({'d':'dark','l':'light','n':'nb'}.get(th,'light'))
        p.go('file:///'+W+'boot_test.html');p.js(SEED);p.js(sh_ex.EX)
        try: r=p.js('(()=>{'+ETATS[n]+'})()')
        except Exception as e: r='ERR '+str(e)[:300]
        time.sleep(.45)
        f='c_%s_%s%s.png'%(th,n,'' if w==1440 else w);p.shot(f)
        i=p.js("(()=>{const w=document.querySelector('#paneA .pbody'),d=document.documentElement;return innerWidth<1000?[d.scrollHeight,d.clientHeight,d.scrollWidth,d.clientWidth]:[w.scrollHeight,w.clientHeight,w.scrollWidth,w.clientWidth]})()")
        print(f,i,'DEBORDE' if i[2]>i[3] else '',r if r else '',p.errs()[:3]);p.fin()
