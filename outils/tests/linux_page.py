"""La page des labs Linux : nano à l'écran, mots de passe, rechargement au milieu d'une commande, reprise d'un lab de la version 2.2.0.

    python outils/tests/linux_page.py DOSSIER
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = sys.argv[1].replace('\\', '/')
cdp.HERE = d
mal = 0
CTRL = 2


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:500])


T = lambda x: p.js('__T(%s)' % json.dumps(x))
txt = lambda s: p.js("(document.querySelector('%s')||{}).textContent||''" % s)
val = lambda s: p.js("document.querySelector('%s').value" % s)
vu = lambda s: p.js("(e=>!!e&&e.getClientRects().length>0)(document.querySelector('%s'))" % s)
fin = lambda n=300: txt('#lxOut')[-n:]
actif = lambda: p.js("(e=>e.id||e.className||e.tagName)(document.activeElement)")
ctrl = lambda k: (p.key(k, 'Key' + k.upper(), CTRL), time.sleep(.05))


def tape(*L):
    for c in L:
        p.type(c)
        p.key('Enter', txt='\r')
    time.sleep(.05)


def ouvre(lab, garde=''):
    p.go('file:///' + d + '/essai.html' + garde)
    p.js("Porte.ouvre();Mod.charge(['labs']).then(()=>1)")
    p.js("go('linux');document.querySelector('#lxLabs .sc[data-v=%s]').click();1" % lab)
    time.sleep(.1)


p = cdp.Page(new=True)
try:
    p.size(1366, 768)
    ouvre('libre')
    ok('le terminal annonce Debian 12 et le mot de passe', 'Debian GNU/Linux 12' in fin() and 'tssr' in fin(), fin())

    # ---------- nano
    tape('nano liste.txt')
    ok('nano prend la place du terminal, le curseur est dedans', vu('.nano') and not vu('#lxOut') and not vu('#lxIn') and actif() == 'nano-t', actif())
    p.type('pain\nlait\nœufs')
    ok('nano : « Modifié »', txt('.nano-h i') == 'Modifié')
    ctrl('o')
    ok('Ctrl+O demande le nom', val('.nano-s input') == 'liste.txt' and 'Nom du fichier' in txt('.nano-s span'), txt('.nano-s span'))
    p.key('Enter', txt='\r')
    ok('nano : 3 lignes écrites', '3 lignes écrites' in txt('.nano-s span') and txt('.nano-h i') == '', txt('.nano-s span'))
    p.js("(t=>t.setSelectionRange(0,0))(document.querySelector('.nano-t'));1")
    ctrl('k')
    ok('Ctrl+K coupe la ligne', val('.nano-t') == 'lait\nœufs', val('.nano-t'))
    p.js("(t=>t.setSelectionRange(5,5))(document.querySelector('.nano-t'));1")
    ctrl('u')
    ok('Ctrl+U la colle', val('.nano-t') == 'lait\npain\nœufs', val('.nano-t'))
    p.key('F6')
    p.type('œu')
    p.key('Enter', txt='\r')
    ok('F6 cherche', p.js("(t=>t.value.slice(t.selectionStart,t.selectionEnd))(document.querySelector('.nano-t'))") == 'œu')
    ctrl('x')
    ok('Ctrl+X avec un texte modifié pose la question', 'espace modifié' in txt('.nano-s span'))
    p.key('n', 'KeyN', txt='n')
    ok('N : le terminal revient, le curseur aussi', not vu('.nano') and vu('#lxIn') and actif() == 'lxIn', actif())
    tape('cat liste.txt')
    ok('le fichier n’a que ce qui a été enregistré', fin().rstrip().endswith('pain\nlait\nœufs'), fin())
    # ---------- vim
    E = lambda: (p.key('Enter', txt='\r'), time.sleep(.05))
    S = lambda: txt('.vim-s')
    L = lambda: p.js("[...document.querySelectorAll('.vim-t [data-y]')].map(x=>x.textContent).join('/')")
    tape('vi serveurs.txt')
    ok('vim prend la place du terminal, le curseur est dedans', vu('.vim') and not vu('#lxOut') and not vu('#lxIn') and actif() == 'vim-k', actif())
    p.type('i')
    ok('vim : mode insertion affiché', '-- INSERTION --' in S(), S())
    p.type('srv-web é')
    E()
    p.type('srv-dns')
    p.key('Escape')
    ok('vim : le texte est à l’écran, Échap revient au mode normal', L() == 'srv-web é/srv-dns' and 'INSERTION' not in S(), L() + S())
    p.type(':q')
    E()
    ok('vim : E37 expliquée, le texte reste ouvert', 'E37' in S() and ':q!' in txt('.vim-a') and vu('.vim'), S())
    p.type('ggdd')
    ok('vim : dd coupe la ligne', L() == 'srv-dns', L())
    p.type('p')
    ok('vim : p la colle dessous', L() == 'srv-dns/srv-web é', L())
    p.js("(k=>{const d=new DataTransfer();d.setData('text/plain','dd\\nx');k.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))})(document.querySelector('.vim-k'));1")
    ok('vim : un texte collé n’est pas pris pour des commandes', 'dd' in L() and L().count('/') == 2, L())
    p.type('u')
    ok('vim : u annule le collage', L() == 'srv-dns/srv-web é', L())
    r = json.loads(p.js("(e=>{const r=document.createRange(),n=e.firstChild;r.selectNodeContents(e);const b=r.getBoundingClientRect();return JSON.stringify([b.x+b.width/7*4.4,b.y+b.height/2])})(document.querySelector('.vim-t [data-y=\"0\"]'))"))
    p.click(*r)
    ok('vim : un clic place le curseur', '1,5' in S(), S())
    p.type(':set nu')
    E()
    ok('vim : numéros de ligne', '1 srv-dns' in L(), L())
    p.type(':wq')
    E()
    ok('vim : :wq rend le terminal et le curseur', not vu('.vim') and vu('#lxIn') and actif() == 'lxIn', actif())
    tape('cat serveurs.txt')
    ok('vim : le fichier est enregistré', fin().rstrip().endswith('srv-dns\nsrv-web é'), fin())
    tape('nano liste.txt')
    p.js("(t=>t.setSelectionRange(0,0))(document.querySelector('.nano-t'));1")
    ctrl('k')
    ctrl('x')
    p.key('o', 'KeyO', txt='o')
    p.key('Enter', txt='\r')
    time.sleep(.1)
    tape('wc -l liste.txt')
    ok('Ctrl+X, O, Entrée : enregistré puis fermé', not vu('.nano') and fin().rstrip().endswith('2 liste.txt'), fin())
    ok('l’arborescence montre le fichier', 'liste.txt' in txt('#lxArbre'))
    tape('nano /etc/hosts')
    p.type('x')
    ctrl('s')
    ok('nano sans droit : le refus est affiché, le texte reste', 'Permission non accordée' in txt('.nano-s span') and vu('.nano'), txt('.nano-s span'))
    ctrl('x')
    p.key('n', 'KeyN', txt='n')

    # ---------- mot de passe, Ctrl+C, Ctrl+D
    tape('sudo ls /root')
    ok('sudo : la saisie est masquée', p.js("document.querySelector('#lxIn').type") == 'password' and '[sudo] Mot de passe de dimitri' in txt('#lxPs'), txt('#lxPs'))
    tape('secret-faux')
    ok('le mot de passe tapé n’est jamais affiché', 'secret-faux' not in txt('#lxOut') and 'essayez de nouveau' in fin())
    ok('l’Assistant explique le mot de passe', 'tssr' in txt('#lxCoach'), txt('#lxCoach'))
    ctrl('c')
    ok('Ctrl+C rend la main', txt('#lxPs').startswith('dimitri@tssr-pc') and p.js("document.querySelector('#lxIn').type") == 'text', txt('#lxPs'))
    tape('sudo -i', 'tssr')
    ok('sudo -i : invite root', txt('#lxPs') == 'root@tssr-pc:~# ', txt('#lxPs'))
    ctrl('d')
    ok('Ctrl+D quitte le shell root', txt('#lxPs').startswith('dimitri@') and 'déconnexion' in fin(), txt('#lxPs'))
    tape('cat > saisie.txt', 'une', 'deux')
    ctrl('d')
    tape('cat saisie.txt')
    ok('Ctrl+D finit une saisie', fin().rstrip().endswith('une\ndeux'), fin())
    tape('for i in 1 2 3; do', 'echo tour $i', 'done')
    ok('une boucle sur plusieurs lignes', 'tour 1\ntour 2\ntour 3' in fin(), fin())
    tape('useradd bob')
    ok('l’Assistant : useradd sans sudo', '/usr/sbin' in txt('#lxCoach'), txt('#lxCoach'))
    tape('sudo echo x > /etc/essai')
    ok('l’Assistant : sudo et la redirection', 'tee' in txt('#lxCoach'), txt('#lxCoach'))
    tape('sl')
    ok('l’Assistant : faute de frappe', 'ls' in txt('#lxCoach'), txt('#lxCoach'))

    # ---------- recharger au milieu d'une commande
    tape('sudo -k', 'mkdir avant', 'sudo passwd alice', 'tssr')
    ok('passwd attend un nouveau mot de passe', 'Nouveau mot de passe' in txt('#lxPs'), txt('#lxPs'))
    ouvre('libre', '?garde')
    ok('page rechargée pendant une commande : retour en dimitri, pas en root', txt('#lxPs') == 'dimitri@tssr-pc:~$ ', txt('#lxPs'))
    tape('ls')
    ok('les fichiers sont toujours là', all(x in fin() for x in ('avant', 'liste.txt', 'saisie.txt')), fin())
    taille = p.js("localStorage.getItem('tssr2-linux').length")
    ok('enregistrement court (%d caractères)' % taille, taille < 12000)

    # ---------- un lab commencé avec la 2.2.0
    p.js("""(()=>{const f={1:{t:'d',m:493,u:0,g:0,p:1,k:{home:2,etc:9}},2:{t:'d',m:493,u:0,g:0,p:1,k:{dimitri:3}},3:{t:'d',m:488,u:1000,g:1000,p:2,k:{tssr:4}},4:{t:'d',m:493,u:1000,g:1000,p:3,k:{cours:5,archives:6}},5:{t:'d',m:493,u:1000,g:1000,p:4,k:{'linux.txt':7}},6:{t:'d',m:493,u:1000,g:1000,p:4,k:{}},7:{t:'f',m:420,u:1000,g:1000,d:'Tout est fichier\\n'},9:{t:'d',m:493,u:0,g:0,p:1,k:{}}};
      localStorage.setItem('tssr2-linux',JSON.stringify({cur:'fich',labs:{fich:{n:2,st:JSON.stringify({fs:f,next:10,cwd:'/home/dimitri/tssr',user:'dimitri',stack:[],seen:{'ls-a':true},hist:['mkdir -p ~/tssr/cours'],users:[],groups:[],procs:[]})},arbo:{n:7,done:true}}}));return 1})()""")
    ouvre('fich', '?garde')
    tape('cat cours/linux.txt')
    ok('lab de la 2.2.0 repris : dossier, fichiers, objectifs', 'Tout est fichier' in fin() and txt('#lxProg') == '4 objectifs sur 7', [fin(), txt('#lxProg')])
    ok('les labs déjà réussis le restent', p.js("JSON.parse(localStorage.getItem('tssr2-linux')).labs.arbo.done") is True)
    ok('aucune erreur', p.js('__er.length') == 0, p.js('__er.join(" / ")'))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
