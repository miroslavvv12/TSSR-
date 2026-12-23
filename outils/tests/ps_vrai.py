"""Compare le PowerShell simulé au vrai : chaque script de ps_vrai.txt est joué des deux côtés, l'écran doit être le même, messages d'erreur compris.

    python outils/tests/ps_vrai.py            tous les scripts
    python outils/tests/ps_vrai.py 12 40      seulement ceux-là
    python outils/tests/ps_vrai.py --vite     sans rejouer le vrai pour les scripts déjà relevés
    python outils/tests/ps_vrai.py --vrai 12  ce que répond le vrai PowerShell

Le vrai est Windows PowerShell 5.1 en français, comme sur Windows Server. Les scripts tournent dans des dossiers temporaires et ne touchent à rien d'autre.
Ailleurs que sous Windows en français, la comparaison est impossible : le test le dit et s'arrête.
"""
import concurrent.futures, difflib, json, os, re, shutil, subprocess, sys, tempfile
ICI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(os.path.dirname(ICI)), 'source')
os.environ.setdefault('TSSR_PORT', '9358')
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8')
lire = lambda f: open(f, encoding='utf-8').read()
CAS = [x.strip('\n') for x in lire(os.path.join(ICI, 'ps_vrai.txt')).split('\n====\n') if x.strip()]
SANS = 0x08000000  # pas de fenêtre


def joue(i, base):
    """Un script dans son dossier : ce que le vrai PowerShell affiche."""
    d = os.path.join(base, str(i))
    os.mkdir(d)
    f = os.path.join(d, 'essai.ps1')
    with open(f, 'w', encoding='utf-8-sig', newline='') as h:
        h.write(CAS[i].replace('\n', '\r\n') + '\r\n')
    # une console très large : les longs messages ne sont pas coupés. « # 120 » en première ligne garde la largeur normale.
    large = 120 if CAS[i].startswith('# 120') else 700
    cmd = "$h=$Host.UI.RawUI; $h.BufferSize=New-Object Management.Automation.Host.Size(%d,3000); Remove-Variable h; & '%s'" % (large, f)
    r = subprocess.run('chcp 65001>nul & powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "%s"' % cmd, shell=True, cwd=d,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, timeout=60, creationflags=SANS)
    return propre(r.stdout.decode('utf-8', 'replace').replace(d + '\\', 'C:\\T\\').replace(d, 'C:\\T'))


def propre(t):
    """Les blancs de fin de ligne et l'espace à côté des guillemets ne comptent pas."""
    t = re.sub('[ \u00a0\u202f]*([«»])[ \u00a0\u202f]*', r'\1', t.replace('\r', '')).replace('\u00a0', ' ').replace('\u202f', ' ').replace('’', "'")
    # la longueur d'un chemin change la coupure faite par PowerShell : on ne la compare pas
    t = re.sub(r'\(C:\\.*?:(\w+)\) \[', r'(CHEMIN:\1) [', t)
    # la ligne qui lance le script n'est pas la même des deux côtés
    t = re.sub(r'Au caractère Ligne:1 : \d+\n\+ .*\n\+ *~+', 'Au caractère Ligne:1', t)
    return '\n'.join(x.rstrip() for x in t.split('\n')).strip('\n')


def vrais(L):
    # --vite : reprend les réponses déjà relevées pour les scripts qui n'ont pas changé (utile pendant qu'on corrige le simulateur)
    f = os.path.join(tempfile.gettempdir(), 'tssr-ps-vrai.json')
    deja = json.loads(lire(f)) if '--vite' in sys.argv and os.path.exists(f) else {}
    manque = [i for i in L if CAS[i] not in deja]
    deja.update(zip([CAS[i] for i in manque], joues(manque)))
    with open(f, 'w', encoding='utf-8') as h:
        json.dump(deja, h)
    return [propre(deja[CAS[i]]) for i in L]


def joues(L):
    with tempfile.TemporaryDirectory(prefix='tssr-ps-', ignore_cleanup_errors=True) as base, concurrent.futures.ThreadPoolExecutor(6) as ex:
        base = os.path.realpath(base)
        return list(ex.map(lambda i: joue(i, base), L))


if __name__ == '__main__':
    if os.name != 'nt' or not shutil.which('powershell.exe'):
        print('pas de Windows PowerShell sur cette machine : comparaison impossible, rien n\'est vérifié')
        sys.exit(0)
    langue = subprocess.run(['powershell.exe', '-NoProfile', '-Command', '(Get-UICulture).Name'], capture_output=True, encoding='utf-8', errors='replace').stdout.strip()
    if langue != 'fr-FR':
        print('Windows PowerShell est en %s ici : le simulateur imite la version française, la comparaison n\'a pas de sens, rien n\'est vérifié' % (langue or '?'))
        sys.exit(0)
    N = [int(x) for x in sys.argv[1:] if x.isdigit()] or list(range(len(CAS)))
    if '--vrai' in sys.argv:
        for i, t in zip(N, vrais(N)):
            print(f'######## {i}\n{t}')
        sys.exit(0)
    import cdp
    code = '\n'.join(lire(os.path.join(SRC, f)) for f in json.loads(lire(os.path.join(SRC, 'moteurs.json'))) if 'winsrv/2' in f or 'winsrv/3' in f or 'winsrv/1' in f) + """
const S=%s,N=%s;(async()=>{const R=[];for(const i of N){const T=[];try{const A=WsAD.vide();WsFs.dossier(A,'C:\\\\T');WsFs.ecris(A,'C:\\\\T\\\\essai.ps1',S[i]+'\\n','utf8bom');const sh=new WsSh.Shell(()=>A,{out:(t,c)=>{if(c!=='ti')T.push(t)},clear(){},gui(){},bug:e=>T.push('PANNE '+(e&&e.stack||JSON.stringify(e))),larg:/^# 120/.test(S[i])?120:700,vite:1});sh.cwd='C:\\\\T';await sh.run("& 'C:\\\\T\\\\essai.ps1'")}catch(x){T.push('PANNE '+String(x&&x.stack||JSON.stringify(x)))}R.push(T.join('\\n'))}postMessage(JSON.stringify(R))})()""" % (json.dumps(CAS), json.dumps(N))
    cdp.HERE = os.path.join(tempfile.gettempdir(), 'tssr-essai', 'ps_vrai')
    os.makedirs(cdp.HERE, exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(1) as ex:
        attente = ex.submit(vrais, N)
        p = cdp.Page(new=True)
        try:
            p.go('about:blank')
            r = p.js("new Promise(oui=>{const w=new Worker(URL.createObjectURL(new Blob([%s],{type:'text/javascript'})));w.onmessage=e=>oui(e.data);w.onerror=e=>oui(JSON.stringify(['PANNE '+e.message+' ligne '+e.lineno]))})" % json.dumps(code))
        finally:
            cdp.ferme()
        VRAI = attente.result()
    SIM = [propre(x) for x in json.loads(r)]
    if len(SIM) != len(N):
        print(SIM[0])
        sys.exit(1)
    mal = [i for i, (v, s) in enumerate(zip(VRAI, SIM)) if v != s]
    for i in mal[:None if '--tout' in sys.argv else 12]:
        print(f'ÉCHEC {N[i]}\n{CAS[N[i]]}\n' + '\n'.join(difflib.unified_diff(VRAI[i].split('\n'), SIM[i].split('\n'), 'vrai', 'simulé', '', '', 1, '')) + '\n')
    print('%d scripts sur %d donnent le même écran que le vrai PowerShell' % (len(N) - len(mal), len(N)))
    print('TOUT EST BON' if not mal else '%d ÉCHEC(S) : %s' % (len(mal), ' '.join(str(N[i]) for i in mal)))
    sys.exit(1 if mal else 0)
