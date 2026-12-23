from base import *
p=Page(iso=True);p.size(1440,900);boot(p)
def key(k,c,v): 
    for t in('keyDown','keyUp'): p.c('Input.dispatchKeyEvent',type=t,key=k,code=c,windowsVirtualKeyCode=v,text=k if t=='keyDown' and len(k)==1 else '')
p.js("go('quiz','qcm')")
for d in (.05,.5):
    p.js("go('quiz','qcm');__T('qNew()')");time.sleep(d);print('act',p.js("document.activeElement.tagName+'#'+document.activeElement.id"),'act pane',p.js("[...document.querySelectorAll('.pane')].map(e=>e.className).join()"));key('1','Digit1',49);time.sleep(.2);print(d,'retour visible',p.js("document.querySelector('#qFb').getClientRects().length>0"))
p.js("go('quiz','oral')");time.sleep(.3)
B="[...document.querySelectorAll('#qzOral button')].filter(b=>b.getClientRects().length)"
for i in range(16):
    t=p.js(B+".map(b=>b.textContent.trim())");print(i,t)
    if not t: break
    if any('ecommencer' in x or 'ouvel' in x for x in t) and i>2: break
    p.js(B+".slice(-1)[0].click()");time.sleep(.12)
print(p.errs());p.fin()
