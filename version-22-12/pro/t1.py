from base import *
p=Page();p.size(1440,900);p.theme('light');boot(p,seed=True)
print('errs',p.errs());print(p.js("JSON.stringify({pg:document.body.dataset.pg,cls:document.body.className,h1:$1('#curTitle').textContent})"))
p.shot('n_home.png')
p.js("go('cisco')");p.shot('n_cisco.png')
print('errs',p.errs()[:6])
