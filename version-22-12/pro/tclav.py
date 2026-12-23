# raccourcis clavier avec de vraies touches
from base import *
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+'boot_test.html')
v=lambda x:p.js("__T(%s)"%json.dumps(x))
def t(n,c): print('  ok    ' if c else '  ÉCHEC ',n)
p.js("go('quiz','qcm')");p.key('1',txt='1');t('QCM : 1 répond',v("!$('#qFb').hidden"));p.key('Enter');t('QCM : Entrée → suivante',v("$('#qFb').hidden"))
p.key('3',txt='3');t('QCM : 3 répond',v("!$('#qFb').hidden"));p.key('Enter');
p.js("go('quiz','cartes')");p.key(' ',code='Space',txt=' ');t('carte : Espace retourne',v("!!$('#fcYes')"));q=v("fcCur.q");p.key('2',txt='2');t('carte : 2 je savais',v("fcCur.q")!=q)
p.key('k',mod=2);time.sleep(.1);t('Ctrl+K ouvre la palette',p.js("document.activeElement.tagName")=='INPUT');p.type('vlan');time.sleep(.25);p.key('ArrowDown');p.key('Enter');time.sleep(.1);t('palette : flèche puis Entrée → '+str(v("S.pref.tab")),v("S.pref.tab")!='quiz' or v("qMode")!='cartes')
p.key('Escape');v("Volet.plein(true)");time.sleep(.1);t('plein écran actif',v("Volet.full"));p.key('Escape');time.sleep(.1);t('Échap quitte le plein écran',not v("Volet.full"))
p.js("go('cisco');document.querySelector('#ciLabs .sc').click()");time.sleep(.1);p.type('ena');p.key('Tab',code='Tab');time.sleep(.05);t('terminal : Tab complète',p.js("document.querySelector('#ciIn').value").strip()=='enable');p.key('Enter');p.key('ArrowUp');t('terminal : flèche haut',p.js("document.querySelector('#ciIn').value").strip()=='enable')
p.key('k',mod=2);time.sleep(.1);p.key('Escape');time.sleep(.1);t('après la palette, le terminal reprend la main',p.js("document.activeElement.id")=='ciIn')
print('erreurs',p.errs()[:3]);p.fin()
