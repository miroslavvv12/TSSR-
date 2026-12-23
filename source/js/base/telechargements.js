/* Téléchargements : dans Claude, passer par la capacité downloads (un lien de téléchargement classique n'y fait rien) ;
   ailleurs (navigateur, GitHub Pages), lien classique. Renvoie 'saved', 'declined', 'busy' ou 'fail'. */
window.tssrDownload=async(filename,data,type)=>{
  if(window.claude&&typeof claude.use==='function'){
    let d=null;try{d=await claude.use('downloads')}catch(e){}
    if(d){try{await d.save({filename,data});return 'saved'}catch(e){const c=e&&e.code;
      return c==='declined'?'declined':c==='rate_limited'?'busy':'fail'}}}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:type||'text/plain'}));a.download=filename;document.body.appendChild(a);a.click();a.remove();return 'saved'}catch(e){return 'fail'}};
window.tssrDlMsg=(st,ok)=>st==='saved'?ok:st==='declined'?'Téléchargement annulé.':st==='busy'?'Une demande de téléchargement est déjà ouverte : réponds-y, puis réessaie.':'Téléchargement impossible ici. Ouvre l\'appli dans un navigateur sur ton PC, ou utilise « Copier mon code ».';
document.addEventListener('DOMContentLoaded',()=>{try{window.claude&&typeof claude.use==='function'&&claude.use('downloads').catch(()=>{})}catch(e){}});
