"""Pages de test : l'appli démarre avec différentes données enregistrées. Usage : boot.py <fichier source>"""
import sys, json
WS = __import__('os').path.dirname(__import__('os').path.abspath(__file__)).replace('\\','/') + '/../essai/'
s = open(sys.argv[1], encoding='utf-8', newline='').read()
a = "<script>try{const P="
assert s.count(a) == 1
old = {"score": {"quiz": {"ok": 1, "n": 1}}, "pref": {"tab": "fat", "lastTab": "ecf", "qMode": "ouv", "qTheme": "Partitionnement", "srLvl": "3"},
       "ecf": {"p": "ecf", "d": {"ecf": {"j": 2, "t": 1, "ok": {}}}}, "fat": {"cur": None, "log": []}, "so": {"d": {}}, "planN": 1,
       "plan": {"v": 2, "d": 20808, "theme": "NAT / PAT", "theme2": "Partitionnement", "lab": {"k": "cisco", "id": "base", "label": "Lab"}, "fin": "oral", "due": 1, "c": {"rev": 0}}}
for name, d in {'old': old, 'new': None, 'bilan': {"pref": {"qMode": "bilan", "tab": "quiz", "lastTab": "quiz"}}, 'oral': {"pref": {"qMode": "oral", "tab": "quiz", "lastTab": "quiz"}}}.items():
    seed = '' if d is None else "(window.Porte?Porte.ecrit:(k,v)=>localStorage.setItem(k,v))('tssr-entrainement'," + json.dumps(json.dumps(d)) + ");"
    hook = '<script>window.__er=[];addEventListener("error",e=>__er.push(e.message));if(!/garde/.test(location.search)){for(const k of Object.keys(localStorage))localStorage.removeItem(k);' + seed + '}window.__seed=localStorage.getItem("tssr-entrainement");if(!/vrai/.test(location.search))addEventListener("click",()=>window.Porte&&Porte.ouvre(),true);addEventListener("load",()=>{if(window.Mod)Mod.charge(["labs","clib","winsrv","soirs","atelier"]).then(()=>{window.__pret=1})});</script>\n'
    open(WS + 'boot_' + name + '.html', 'w', encoding='utf-8', newline='').write(s.replace(a, hook + a))
