"""Copie automatique dans un dossier. Le dossier est un vrai dossier du navigateur (OPFS), servi à la place de la fenêtre de choix, qu'on ne peut pas ouvrir ici.

    python outils/tests/dossier.py DOSSIER    (dossier construit, avec sa page essai.html)
"""
import json, os, sys, time
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
import cdp
from serveur import allume, eteint
d = os.path.abspath(sys.argv[1])
cdp.HERE = d
port = cdp.PORT + 1000
rates = 0


def bien(nom, ok, detail=''):
    global rates
    rates += ok is not True
    print(('ok    ' if ok is True else 'ÉCHEC ') + nom + ('' if ok is True else ' : ' + str(detail or ok)[:300]))


CHOIX = """window.__perm=window.__perm||'granted';FileSystemHandle.prototype.queryPermission=async()=>__perm;FileSystemHandle.prototype.requestPermission=async()=>__perm='granted';
window.showDirectoryPicker=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle(window.__dos||'copies',{create:true});"""
FICHIERS = """(async()=>{const D=await (await navigator.storage.getDirectory()).getDirectoryHandle('%s',{create:true}),o={};for await(const [n,h] of D.entries()){const t=await (await h.getFile()).text();try{o[n]=JSON.parse((await PROG.decode(t)).cles['tssr2-entrainement']).goal}catch(e){o[n]='illisible'}}return JSON.stringify(o)})()"""
p = cdp.Page(iso=True)
p.k.settimeout(25)
s = allume(d, port)
lu = lambda n='copies': json.loads(p.js(FICHIERS % n))
txt = lambda: p.js("document.querySelector('#bkDos').innerText")
clic = lambda a: (p.js("document.querySelector('#bkDos [data-do=%s]').click();1" % a), time.sleep(.7))



def quand(f, s=10):
    """Attend que f() soit vrai, s secondes au plus : l'écriture sur le disque prend plus de temps quand le PC est chargé."""
    fin = time.time() + s
    while time.time() < fin:
        try:
            if f():
                return
        except (KeyError, TypeError):
            pass
        time.sleep(.15)


def ouvre(perm='granted'):
    p.go('http://localhost:%d/essai.html?garde' % port)
    p.js("window.__perm='%s';" % perm + CHOIX + '1')
    time.sleep(2.8)
    p.js("go('quiz','bilan');document.querySelector('#syncOpen').click();1")


try:
    p.size(1366, 768)
    p.c('Page.addScriptToEvaluateOnNewDocument', source=CHOIX)
    ouvre()
    bien('sans dossier, l\'appli propose d\'en choisir un', 'Choisis un dossier' in txt(), txt())
    clic('choisir')
    bien('une progression vide n\'est pas copiée', lu() == {}, lu())
    p.js("Porte.ouvre();__T('S.goal=30;save()');__T('Dossier.copie()')")
    time.sleep(.5)
    f = lu()
    bien('deux fichiers écrits : le dernier et celui du jour', len(f) == 2 and set(f.values()) == {30}, f)
    bien('la page le dit', 'Copie automatique dans « copies »' in txt(), txt())
    ouvre()
    p.js("Porte.ouvre();__T('S.goal=50;save()');Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));1")
    time.sleep(.7)
    bien('après redémarrage, le dossier est retenu et la copie suit quand on quitte la page', lu()['progression-tssr-derniere.txt'] == 50, lu())
    p.js("delete document.hidden;1")
    # Le navigateur est nettoyé : l'appli repart vide, puis on rechoisit le même dossier
    p.js("localStorage.clear();new Promise(r=>{const q=indexedDB.deleteDatabase('tssr2-dossier');q.onsuccess=q.onerror=q.onblocked=()=>r(1)})")
    ouvre()
    p.js("Porte.ouvre();__T('S.goal=10;save()');1")
    clic('choisir')
    bien('dossier déjà utilisé : l\'appli demande laquelle garder', 'contient déjà une copie' in txt(), txt())
    bien('rien n\'est écrasé en attendant', lu()['progression-tssr-derniere.txt'] == 50, lu())
    clic('reprendre')
    time.sleep(1.5)
    bien('« Reprendre » ramène la progression', p.js("JSON.parse(localStorage.getItem('tssr2-entrainement')).goal") == 50, p.js("localStorage.getItem('tssr2-entrainement')"))
    ouvre()
    p.js("Porte.ouvre();__T('S.goal=20;save()');1")
    p.js("(async()=>{const D=await (await navigator.storage.getDirectory()).getDirectoryHandle('autre',{create:true}),w=await (await D.getFileHandle('progression-tssr-derniere.txt',{create:true})).createWritable();await w.write('abîmé');await w.close();window.__dos='autre'})()")
    clic('choisir')
    quand(lambda: 'illisible' in txt())
    bien('copie illisible : signalée, pas écrasée', 'illisible' in txt() and lu('autre') == {'progression-tssr-derniere.txt': 'illisible'}, lu('autre'))
    clic('garder')
    quand(lambda: lu('autre')['progression-tssr-derniere.txt'] == 20)
    f = lu('autre')
    bien('elle est mise de côté, puis la copie se fait', f.get('progression-tssr-avant-remplacement.txt') == 'illisible' and f['progression-tssr-derniere.txt'] == 20, f)
    p.c('Page.addScriptToEvaluateOnNewDocument', source="window.__perm='prompt'")
    p.js("__T('S.pref.tab=\"home\";save()');1")
    p.go('http://localhost:%d/essai.html?garde' % port)
    p.js("window.__perm='prompt';1")
    time.sleep(3)
    bien('accord à redonner : une barre le demande', p.js("!!document.querySelector('#dosE[data-m=accord]')") is True, txt())
    p.shot(os.path.join(d, 'dossier.png'))
    p.js("document.querySelector('#dosE [data-do=accord]').click();1")
    time.sleep(.6)
    bien('une fois donné, la barre part et la copie reprend', p.js("!document.querySelector('#dosE')&&__perm==='granted'") is True)
    p.js("go('quiz','bilan');document.querySelector('#syncOpen').click();document.querySelector('#bkDos').scrollIntoView({block:'center'});1")
    p.shot(os.path.join(d, 'dossier2.png'))
    clic('oter')
    quand(lambda: 'Choisis un dossier' in txt())
    bien('« Arrêter » oublie le dossier sans toucher aux fichiers', 'Choisis un dossier' in txt() and len(lu('autre')) >= 2, txt())
    bien('aucune erreur', not p.js('__er.join()'), p.js('__er.join()'))
finally:
    eteint(s)
    p.fin()
    cdp.ferme()
print('TOUT EST BON' if not rates else '%d ÉCHEC(S)' % rates)
sys.exit(1 if rates else 0)
