# progression FICTIVE pour les essais de synchro (aucune donnée réelle dans le dépôt)
import json,os
def lire():
    D=os.path.dirname(os.path.abspath(__file__));P="NAT / PAT|Que veut dire PAT ?"
    J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
    e={"score":{"quiz":{"ok":1,"n":1}},"miss":{P:0},"pref":{"tab":"quiz","lastTab":"quiz","navp":{"exo":"atelier","quest":"quiz:qcm"},"look":"warm","theme":"auto","qMode":"qcm","parcSem":"3","planDur":"60"},
       "chrono":{},"reports":[],"osiBest":{},"depBest":{},"qlast":{P:1},"qdue":{},"qn":8,"srs":{P:[2,20812]},"exams":[],"ser":{},"serRev":{},"cn":{},"cnBest":{},"orals":[],"dp":[],"so":{"d":{}},"vm":{},"planN":1,
       "parc":{"r":{"pc":{},"win1":{}}},"cas":{"r":{},"m":"e","b":"all"},"plan":{"v":3,"d":20809,"lab":None,"fin":"oral","due":0,"c":{"rev":0},"les":"pc","lt":"Ce qu'il y a dans un PC et comment il démarre","theme":"Hardware","theme2":None,"B":[{"id":"pc","l0":False,"t0":False,"w0":False,"pr":["cartes:15"]}]},
       "day":{"d":20809,"n":1},"streak":1}
    return {'tssr-entrainement':dict(t=1000,dev='essai',txt=J(e)),'tssr-cisco':dict(t=1000,dev='essai',txt=open(D+'/vraicisco.json',encoding='utf-8').read()),'tssr-linux':dict(t=1000,dev='essai',txt='{"labs":{},"cur":null}')}
