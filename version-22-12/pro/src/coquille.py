from icones import sprite,ico
G=[('search','titre','search','Rechercher'),None,('home','titre','home','Accueil'),('plan','titre','route','Mon parcours'),None,('exo','prat','grad','Exercices TSSR'),('quest','cours','quest','Questions'),('res','prat','net','Réseau'),('sys','prat','server','Systèmes'),None,('memo','memo','book','Mémo'),('exam','cours','timer','Examen'),('bilan','titre','chart','Mon bilan')]
PG=[('home','','titre','home','Accueil',''),('parc','','titre','route','Parcours',''),('plan','','titre','cal','Séance du jour',''),('search','','titre','search','Rechercher',''),
('quiz','qcm','cours','quest','QCM',''),('quiz','cartes','cours','cards','Cartes',''),('quiz','rev','cours','redo','À revoir','revCnt'),('quiz','ouv','cours','pen','Ouvertes',''),('carnet','','cours','bug','Mes erreurs','errCnt'),
('quiz','exam','cours','timer','Examen blanc',''),('quiz','oral','cours','mic','Entretien technique',''),('titre','','cours','award','Mon titre',''),('dp','','cours','folder','Dossier pro',''),
('cas','','prat','case','Mises en situation',''),('soirs','','prat','moon','15 soirées corrigées','soCnt'),('atelier','','prat','tools','Atelier Packet Tracer',''),
('netlab','','prat','net','Monter un réseau',''),('reseau','','prat','way','Pannes et trajets',''),('cisco','','prat','router','Labs Cisco',''),('dep','','prat','sos','Dépannage',''),('sr','','prat','calc','Sous-réseaux',''),('ports','','prat','hash','Ports',''),('ordre','','prat','layers','Modèle OSI',''),
('winsrv','','prat','win','Windows Server',''),('linux','','prat','linux','Labs Linux',''),('vm','','prat','screen','Labs sur VM',''),('cmd','','prat','term','Commandes',''),
('quiz','fiche','memo','sheet','Fiches',''),('verif','','memo','scale','Cours ou réalité',''),('glo','','memo','abc','Glossaire',''),('clib','','memo','lib','Fiches Cisco',''),('dec','','memo','scan','Décodeur',''),('quiz','bilan','titre','chart','Mon bilan','')]
PCONLY={'carnet','dec'}
def pages():
    o=[]
    for t,m,s,i,l,c in PG:
        o.append('<button data-tab="%s"%s data-sec="%s" data-ic="%s"%s><span class="lb">%s</span><span class="cnt"%s></span></button>'%(t,' data-qm="%s"'%m if m else '',s,i,' class="pconly"' if t in PCONLY else '',l,' id="%s"'%c if c else ''))
    return ''.join(o)
def groupes():
    o=[]
    for g in G:
        if not g: o.append('    <div class="navsep"></div>');continue
        k,s,i,l=g
        fin={'search':'<kbd>Ctrl K</kbd>','plan':'<span class="cnt" id="planCnt"></span>','quest':'<span class="cnt fort" id="grpRev"></span>'}.get(k,'')
        o.append('    <button class="gb" data-grp="%s" data-sec="%s">%s<span class="lb">%s</span>%s</button>'%(k,s,ico(i),l,fin))
    return '\n'.join(o)
def volet(p,dedans=''):
    u=p.upper()
    return '<div class="pane%s" id="pane%s" data-p="%s"%s><div class="phead"><nav class="subtabs"%s aria-label="Pages de la rubrique"></nav><div class="ptools"></div></div><div class="pbody" tabindex="-1"><div class="wrap">%s'%(' act' if p=='a' else '',u,p,' hidden' if p=='b' else '',' id="subTabs"' if p=='a' else '',dedans)
def haut():
    return f'''{sprite()}
<div class="app">
<aside id="side" class="side" aria-label="Menu">
  <div class="sidetop"><span class="mark" aria-hidden="true">{ico('server')}</span><span class="brand">Entraînement TSSR</span><button id="sideClose" class="sideclose" aria-label="Fermer le menu">{ico('x')}</button></div>
  <nav id="sideNav" aria-label="Rubriques">
{groupes()}
    <div id="navPages" hidden>{pages()}</div>
  </nav>
  <div class="sidefoot"><button class="gb" id="lookBtn" aria-haspopup="true" aria-expanded="false">{ico('half')}<span class="lb">Apparence</span></button><button class="gb pconly" id="railBtn">{ico('side')}<span class="lb">Réduire le menu</span></button></div>
</aside>
<div class="lookpop" id="lookPop" role="dialog" aria-label="Apparence" hidden><b>Thème</b><div class="seg" id="themeSeg"><button data-v="auto">Auto</button><button data-v="light">Clair</button><button data-v="dark">Sombre</button></div><b>Style</b><div class="seg" id="lookSeg"><button data-v="warm">Couleurs</button><button data-v="nb">Noir et blanc</button></div></div>
<div id="scrim" class="scrim" hidden></div>
<div class="col">
<header class="top">
  <button id="menuBtn" class="tb" aria-label="Ouvrir ou fermer le menu" aria-controls="side" aria-expanded="false">{ico('menu')}</button>
  <h1 id="curTitle">Accueil</h1>
  <button id="parcBack" class="parcback" type="button" data-sec="titre" aria-label="Revenir à ma leçon" hidden>{ico('left')}<span class="pbl">Revenir à ma leçon</span><span class="pbc">Ma leçon</span></button>
  <button class="tb" id="palBtn" type="button" title="Rechercher (Ctrl + K)">{ico('search')}<span class="tl">Rechercher</span></button>
  <a id="backApp" class="tb" href="./" hidden>{ico('left')}Mes cours</a>
  <button class="tb pconly" id="duoBtn" type="button" aria-pressed="false">{ico('duo')}<span class="tl">Deux pages</span></button>
  <button class="tb pconly" id="fullBtn" type="button" title="Plein écran : le menu et l'en-tête disparaissent (Échap pour revenir)">{ico('full')}<span class="tl">Plein écran</span></button>
</header>
<main class="panes" id="panes">
{volet('a')}
'''
def bas():
    return f'''</div></div></div>
<div class="split" id="split" role="separator" aria-orientation="vertical" aria-label="Largeur des deux pages" aria-valuemin="22" aria-valuemax="78" aria-valuenow="50" tabindex="0"></div>
{volet('b')}</div></div></div>
<div class="dropz" id="dropz" aria-hidden="true"><div data-c="a">{ico('side')}À gauche</div><div data-c="b">{ico('duo')}À droite</div></div>
</main>
</div>
</div>'''
