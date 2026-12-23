# largeur moyenne d'un texte français : polices web et polices de secours
from cdp import Page
import json
p=Page(iso=True);p.go('about:blank')
print(p.js(r"""(async()=>{const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap';document.head.appendChild(l);
await new Promise((a,b)=>{l.onload=a;l.onerror=b});await Promise.all(['400','500','600','700'].map(w=>document.fonts.load(w+' 100px "IBM Plex Sans"','éàa')));await document.fonts.load('400 100px "JetBrains Mono"');
const T="Le routeur relie plusieurs réseaux et choisit le chemin de chaque paquet d'après sa table de routage. Étape 12 sur 50, niveau débutant : 192.168.1.0/24, 30 questions à revoir.";
const c=document.createElement('canvas').getContext('2d'),m=(f,w)=>{c.font=w+' 100px '+f;const x=c.measureText(T);return[Math.round(x.width),Math.round(x.fontBoundingBoxAscent),Math.round(x.fontBoundingBoxDescent)]};
const R={};for(const w of [400,600,700])for(const f of ['"IBM Plex Sans"','"Segoe UI"','Arial','"JetBrains Mono"','Consolas','"Courier New"'])R[w+' '+f]=m(f,w);return JSON.stringify(R)})()"""));p.fin()
