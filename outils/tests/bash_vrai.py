"""Compare le bash simulé au vrai : chaque script de bash_vrai.txt est joué des deux côtés, la sortie et le code retour doivent être les mêmes.

    python outils/tests/bash_vrai.py

Le vrai bash est celui du système, ou celui de Git sous Windows. Les scripts tournent dans des dossiers temporaires et ne touchent à rien d'autre.
Les messages d'erreur ne sont pas comparés : ils dépendent de la langue du système.
"""
import json, os, shutil, subprocess, sys, tempfile
ICI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(os.path.dirname(ICI)), 'source')
os.environ.setdefault('TSSR_PORT', '9348')
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8')
import cdp

lire = lambda f: open(f, encoding='utf-8').read()
WIN = os.name == 'nt'
git = shutil.which('git')
CANDIDATS = [os.path.join(os.path.dirname(os.path.dirname(git)), 'bin', 'bash.exe')] if WIN and git else []
# « bash » tout court peut être celui de WSL sous Windows : on ne prend que celui de Git
if WIN:
    CANDIDATS += [os.path.join(os.environ.get('ProgramFiles', 'C:/Program Files'), 'Git', 'bin', 'bash.exe')]
    BASH = next((x for x in CANDIDATS if os.path.exists(x)), None)
else:
    BASH = shutil.which('bash')
if not BASH:
    print('pas de vrai bash sur cette machine : comparaison impossible, rien n\'est vérifié')
    sys.exit(0)
CAS = [x.strip('\n') for x in lire(os.path.join(ICI, 'bash_vrai.txt')).split('\n====\n') if x.strip()]
if WIN:
    CAS = [x for x in CAS if not x.startswith('# pas sous Windows')]
VRAI = []
with tempfile.TemporaryDirectory(prefix='tssr-bash-') as base:
    for i, s in enumerate(CAS):
        d = os.path.join(base, str(i))
        os.mkdir(d)
        with open(os.path.join(d, 's.sh'), 'w', encoding='utf-8', newline='') as f:
            f.write(s + '\n')
        r = subprocess.run([BASH, 's.sh', 'un', 'deux trois'], cwd=d, capture_output=True, stdin=subprocess.DEVNULL, timeout=30, env={**os.environ, 'LC_ALL': 'C.UTF-8', 'LANG': 'C.UTF-8'})
        VRAI.append([r.stdout.decode('utf-8', 'replace'), r.returncode])
code = '\n'.join(lire(os.path.join(SRC, f)) for f in json.loads(lire(os.path.join(SRC, 'moteurs.json'))) if 'linux' in f) + """
const X=LinuxSim,S=%s,R=%s,mal=[];
S.forEach((s,i)=>{let o='',c=-1,e='';try{const st=X.newSys(),w=X.walk(st,'/home/dimitri');X.mkfileIn(st,w.ino,'s.sh',0o644,1000,1000,s+'\\n');X.exec(st,'bash s.sh un "deux trois" > .o 2> .e < /dev/null; echo $? > .c');const f=n=>st.fs[st.fs[w.ino].k[n]].d;o=f('.o');c=+f('.c');e=f('.e')}catch(x){e=String(x&&x.stack||JSON.stringify(x))}if(o!==R[i][0]||c!==R[i][1])mal.push(`ÉCHEC\\n${s}\\n-- vrai (${R[i][1]})\\n${R[i][0]}-- simulé (${c})\\n${o}-- erreurs du simulé\\n${e}`)});
postMessage(JSON.stringify(mal))""" % (json.dumps(CAS), json.dumps(VRAI))
cdp.HERE = os.path.join(tempfile.gettempdir(), 'tssr-essai', 'bash_vrai')
os.makedirs(cdp.HERE, exist_ok=True)
p = cdp.Page(new=True)
try:
    p.go('about:blank')
    r = p.js("new Promise(oui=>{const w=new Worker(URL.createObjectURL(new Blob([%s],{type:'text/javascript'})));w.onmessage=e=>oui(e.data);w.onerror=e=>oui(JSON.stringify(['PANNE '+e.message+' ligne '+e.lineno]))})" % json.dumps(code))
finally:
    cdp.ferme()
mal = json.loads(r)
print('\n\n'.join(mal)[:6000])
print('%d scripts sur %d donnent le même résultat que le vrai bash' % (len(CAS) - len(mal), len(CAS)))
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % len(mal))
sys.exit(1 if mal else 0)
