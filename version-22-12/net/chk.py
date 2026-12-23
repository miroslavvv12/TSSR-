import sys
sys.path.insert(0,'.')
import eng
s=open('../ui/new.html',encoding='utf-8').read()
def r(a,b):
    global s
    c=s.count(a)
    if c!=1: print('COUNT',c,a[:110]); return
    s=s.replace(a,b)
eng.patch(r)
print('done')
