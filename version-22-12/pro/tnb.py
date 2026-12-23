from base import *
p=Page(iso=True);p.size(1440,900);p.theme('light')
boot(p);p.js("(()=>{const S=JSON.parse(localStorage['tssr-train']||'{}');return Object.keys(S).slice(0,3)})()")
p.js("__T(\"S.pref=S.pref||{};S.pref.look='nb';typeof applyTheme==='function'&&applyTheme();document.documentElement.dataset.look='nb';1\")")
p.js("go('netlab');document.querySelector('#nlList [data-id=\"l-eth\"]').click()");time.sleep(.5)
p.js("NetLab.act('SW1')");time.sleep(.5);p.shot('pnb.png');print(p.js("[document.documentElement.outerHTML.slice(0,160),document.body.className]"),p.errs());p.fin()
