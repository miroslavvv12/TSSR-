# lance plusieurs scripts en même temps (6 au plus) et affiche leurs résultats dans l'ordre. usage : par.py secondes "script args" "script args" …
import sys, subprocess, time, os
from concurrent.futures import ThreadPoolExecutor
os.environ['PYTHONIOENCODING'] = 'utf-8'
sys.stdout.reconfigure(encoding='utf-8')
lim = float(sys.argv[1])
def f(c):
    t = time.time()
    try:
        r = subprocess.run([sys.executable] + c.split(' '), capture_output=True, timeout=lim)
        o = (r.stdout + r.stderr).decode('utf-8', 'replace')
    except subprocess.TimeoutExpired as e:
        o = 'TEMPS DÉPASSÉ ' + (e.stdout or b'').decode('utf-8', 'replace')
    return '== %s (%.0f s)\n%s' % (c, time.time() - t, o)
with ThreadPoolExecutor(6) as x:
    for o in x.map(f, sys.argv[2:]):
        print(o[:3500])
