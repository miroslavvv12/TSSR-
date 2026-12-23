# copie les fichiers du jour (ceux que new6.html demande) à côté des pages de test, sans rien effacer
import os, shutil, json
D = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/')
W = D + '/../essai/js'
os.makedirs(W, exist_ok=True)
F = json.load(open(D + '/actuels.json', encoding='utf-8'))
for f in F:
    shutil.copyfile(D + '/' + f, W + '/' + os.path.basename(f))
print('ok copie', len(F))
