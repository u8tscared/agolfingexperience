/* A Golfing Experience — réservation en ligne, comptes, onboarding, espace client (app sur mobile) */
{
const A=window.AGE,{esc,eur,fmtD,fmtDL,fmtDS,iso,parse,addDays,today,ago}=A.util;
const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)];
const G=window.gsap,RM=matchMedia('(prefers-reduced-motion:reduce)').matches,ON=!!G&&!RM;
const MQ=matchMedia('(max-width:760px)'),mob=()=>MQ.matches;
const NB=n=>eur(n).replace(/\s€$/,' €');
const S2=(n,s,p)=>`${n} ${n>1?(p||s+'s'):s}`;
const MOS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const MOL=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];

/* ---------- icônes (trait fin, 24 px) ---------- */
const P={
 arrow:'M4 12h16M14 6l6 6-6 6',back:'M20 12H4M10 6l-6 6 6 6',x:'M6 6l12 12M18 6L6 18',check:'M5 12.5l4.5 4.5L19 7.5',
 cal:'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 3v4M16 3v4',
 moon:'M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z',
 users:'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.8-3.4 3.4-5.5 6.5-5.5s5.7 2.1 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.7 3 2.5 3.5 5.2',
 user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4.3-6 8-6s7 2 8 6',
 heart:'M12 20s-7-4.3-8.9-8.7C1.7 7.8 3.7 4.5 7 4.5c2 0 3.6 1 5 2.8 1.4-1.8 3-2.8 5-2.8 3.3 0 5.3 3.3 3.9 6.8C19 15.7 12 20 12 20z',
 flag:'M6 21V3.5M6 4l11 4-11 4M3.5 21h6',bed:'M3 18V6M3 13h18v5M21 13v-1a3 3 0 0 0-3-3h-7v4M7 11.5a1.5 1.5 0 1 0 0-.01',
 star:'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z',
 doc:'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4',
 receipt:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
 book:'M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10.5M9 8h6',
 mail:'M3.5 6h17v12h-17zM4 7l8 6 8-6',chat:'M4 5h16v11H9.5L5 20v-4H4z',
 card:'M3 6h18v12H3zM3 10h18M7 15h3',dl:'M12 4v11M7 10l5 5 5-5M5 20h14',
 eye:'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',
 phone:'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
 case:'M4 8h16v11H4zM9 8V5h6v3M4 13h16',car:'M4 16v-4l2.2-5h11.6l2.2 5v4zM4 16v3h3v-3M17 16v3h3v-3M7.5 12.5h.01M16.5 12.5h.01',
 plane:'M21 15.5l-8-5V5a1.5 1.5 0 0 0-3 0v5.5l-8 5V17l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-4.5l8 2.5z',
 shield:'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z',clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
 dine:'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1-3 4-3 7h3',
 share:'M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1',sq:'M5 5h14v14H5zM12 9v6M9 12h6',
 out:'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
 lock:'M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',edit:'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
 app:'M8 2.5h8a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zM12 7v6.5M9.5 11L12 13.5 14.5 11M11 18.5h2',
 send:'M4 12l16-8-6 16-2.5-6.5z'};
const I=(n,s=18,w=1.5)=>`<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]||''}"/></svg>`;
const AR='<svg class="arrow" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 7h12M8 2l5 5-5 5"/></svg>';
const X=I('x',18,1.6),CK=I('check',15,2);
const ini=c=>c?(c.first[0]+(c.group?'':c.last[0]||'')).toUpperCase():'';
const advOf=t=>A.TEAM.find(x=>x.id===(t&&t.advisor))||A.TEAM.find(x=>x.id==='stephane')||A.TEAM[0];
const mono=(letter,cls='')=>`<span class="mono ${cls}" aria-hidden="true"><i>${esc(letter)}</i></span>`;
const toast=t=>{const e=$('#toast');if(!e)return;e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3600)};
const docURL=(t,k,dl)=>`doc.html?ref=${encodeURIComponent(t.id)}&type=${k}${dl?'&dl=1':''}`;
const hm=s=>{const d=new Date(s);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};

/* ---------- app : manifeste, icônes, écran d'accueil ---------- */
(()=>{const h=document.head,put=(tag,at)=>{const sel=at.rel?`link[rel="${at.rel}"]`:`meta[name="${at.name}"]`;if(h.querySelector(sel))return;const e=document.createElement(tag);for(const k in at)e.setAttribute(k,at[k]);h.appendChild(e)};
 put('link',{rel:'manifest',href:'app.webmanifest'});put('meta',{name:'theme-color',content:'#042662'});put('link',{rel:'apple-touch-icon',href:'img/app-180.png'});
 put('meta',{name:'apple-mobile-web-app-capable',content:'yes'});put('meta',{name:'mobile-web-app-capable',content:'yes'});put('meta',{name:'apple-mobile-web-app-title',content:'A Golfing'});put('meta',{name:'apple-mobile-web-app-status-bar-style',content:'black-translucent'});
 const vp=h.querySelector('meta[name=viewport]');if(vp&&!/viewport-fit/.test(vp.content))vp.content+=',viewport-fit=cover'})();
let BIP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();BIP=e});
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
if(standalone())document.documentElement.classList.add('standalone');
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
async function install(){
  if(standalone()){toast('L\'application est déjà sur votre écran d\'accueil.');return}
  if(BIP){const e=BIP;BIP=null;e.prompt();try{const r=await e.userChoice;if(r.outcome==='accepted')toast('A Golfing Experience est sur votre écran d\'accueil.')}catch(_){}return}
  const ios=isIOS();
  sheet('Sur votre écran <em>d\'accueil</em>',`<div class="inst"><div class="inst-ic"><img src="img/app-192.png" alt=""><span>A Golfing</span></div>
   <ol class="inst-l">${ios?`<li><i>1</i><span>Touchez <b>Partager</b> ${I('share',17)} dans la barre de Safari</span></li><li><i>2</i><span>Choisissez <b>Sur l'écran d'accueil</b> ${I('sq',17)}</span></li><li><i>3</i><span>Touchez <b>Ajouter</b> : votre espace s'ouvre comme une application</span></li>`
   :`<li><i>1</i><span>Ouvrez le menu du navigateur</span></li><li><i>2</i><span>Choisissez <b>Installer l'application</b> ou <b>Ajouter à l'écran d'accueil</b></span></li><li><i>3</i><span>Votre espace s'ouvre ensuite en plein écran, comme une application</span></li>`}</ol>
   <p class="muted inst-n">Sur iPhone, ouvrez cette page dans Safari.</p></div>`);
}

/* ---------- surcouches ---------- */
A.injectDocCSS();
const scrim=document.createElement('div');scrim.className='scrim';document.body.appendChild(scrim);
const add=html=>{const d=document.createElement('div');d.innerHTML=html.trim();const el=d.firstChild;document.body.appendChild(el);return el};
const lock=on=>{document.documentElement.classList.toggle('ov-lock',!!on);window.lenis&&(on?lenis.stop():lenis.start())};
const anyOv=()=>!!$('.ov.on');
const settle=()=>{if(!$('#au.on,#dv.on,#sh.on'))scrim.classList.remove('on');if(!anyOv())lock(0)};

/* feuille : monte du bas sur mobile, fenêtre au centre sur ordinateur */
const sh=add(`<div class="ov" id="sh" role="dialog" aria-modal="true" aria-labelledby="sh-t"><div class="sht"><span class="sht-grab" aria-hidden="true"></span><div class="sht-h"><h4 id="sh-t"></h4><button class="x" id="sh-x" aria-label="Fermer">${X}</button></div><div id="sh-c"></div></div></div>`);
function sheet(title,html,bind){$('#sh-t').innerHTML=title;$('#sh-c').innerHTML=html;sh.classList.add('on');scrim.classList.add('on');lock(1);
  if(ON)G.fromTo('#sh .sht',mob()?{yPercent:100,opacity:1}:{y:40,opacity:0,scale:.97},{yPercent:0,y:0,opacity:1,scale:1,duration:.7,ease:'expo.out'});bind&&bind($('#sh-c'))}
function closeSheet(){if(!sh.classList.contains('on'))return;const f=()=>{sh.classList.remove('on');G&&G.set('#sh .sht',{clearProps:'all'});settle()};ON?G.to('#sh .sht',mob()?{yPercent:100,duration:.4,ease:'power3.in',onComplete:f}:{opacity:0,y:20,duration:.25,onComplete:f}):f()}
$('#sh-x').onclick=closeSheet;
{let y0=null;const s=$('#sh .sht');s.addEventListener('touchstart',e=>{if(e.target.closest('.sht-grab,.sht-h'))y0=e.touches[0].clientY},{passive:true});
 s.addEventListener('touchend',e=>{if(y0!==null&&e.changedTouches[0].clientY-y0>70)closeSheet();y0=null},{passive:true})}

/* ================= visionneuse documents & emails ================= */
const dv=add(`<div class="ov" id="dv" role="dialog" aria-modal="true" aria-label="Document"><div class="dvh"><div class="dvh-t"><small id="dv-k"></small><b id="dv-t"></b></div><div class="dvh-a"><a class="dvh-dl" id="dv-dl" target="_blank" rel="noopener">${I('dl',17)}<span>Télécharger</span></a><button class="x" id="dv-x" aria-label="Fermer">${X}</button></div></div><div id="dv-c"></div></div>`);
function showDoc(k,title,html,dl){$('#dv-k').textContent=k;$('#dv-t').textContent=title;$('#dv-c').innerHTML=html;const a=$('#dv-dl');a.hidden=!dl;if(dl)a.href=dl;
  dv.classList.add('on');scrim.classList.add('on');dv.scrollTop=0;lock(1);if(ON)G.fromTo('#dv-c',{y:70,opacity:0},{y:0,opacity:1,duration:.8,ease:'expo.out'})}
function closeDoc(){dv.classList.remove('on');settle()}
$('#dv-x').onclick=closeDoc;
const DN={devis:'Devis',facture:'Facture',carnet:'Carnet de voyage'};
const openDoc=(t,kind)=>showDoc(DN[kind],kind==='carnet'?t.id:t.id.replace('AGE',kind==='devis'?'DV':'FA'),`<div class="dv-doc">${A.doc(t,kind)}</div>`,docURL(t,kind,1));
function openMail(e){if(!e)return;const c=A.client(e.clientId)||{},M=A.MAILS[e.kind]||['Message'];
  showDoc('Email reçu',M[0],`<div class="mail"><div class="mail-h">${mono('A','sm')}<div><b>A Golfing Experience</b><span>À ${esc(c.email||'')} · ${ago(e.at)}</span></div></div><div class="mail-b">${A.emailHTML(e)}</div></div>`);
  const b=$('#dv-c .em-btn');b&&b.addEventListener('click',ev=>{ev.preventDefault();if(e.kind==='bienvenue'&&!c.confirmed){A.confirm(c.id);toast('Adresse confirmée. Bienvenue au club.')}closeDoc();if(location.hash!=='#espace')location.hash='espace'})}
window.DOCS={openDoc,openMail};

/* ================= connexion / création de compte ================= */
const ARC=(()=>{const Q=[],cx=150,cy=112,r=88;for(let k=0;k<=48;k++){const a=(-150-240*k/48)*Math.PI/180;Q.push((cx+r*Math.cos(a)).toFixed(1)+' '+(cy+r*Math.sin(a)).toFixed(1))}return 'M'+Q.join(' L')})();
const au=add(`<div class="ov" id="au" role="dialog" aria-modal="true" aria-label="Mon compte"><div class="au">
 <div class="au-l"><div class="au-ph"><img src="img/couple.webp" alt=""></div>
  <div class="au-lg"><svg viewBox="0 0 300 220" aria-hidden="true"><path class="au-arc" d="${ARC}"/><circle class="au-ball" cx="150" cy="200" r="3.2"/></svg><img src="img/logo-w.png" alt="A Golfing Experience"></div>
  <div class="au-tx"><p class="au-k">Espace client</p><h3><span class="ln"><span>Votre voyage,</span></span><span class="ln"><span><em>de bout en bout.</em></span></span></h3>
  <ul>${[['doc','Devis signés en ligne'],['receipt','Paiements et factures'],['flag','Programme, départ par départ'],['chat','Votre conseiller, à un message']].map(x=>`<li>${I(x[0],17)}<span>${x[1]}</span></li>`).join('')}</ul></div></div>
 <div class="au-r"><div class="au-rh"><div class="au-tabs" id="au-tb" role="tablist"><i class="au-ind" aria-hidden="true"></i><button role="tab" data-m="up">Créer un compte</button><button role="tab" data-m="in">Se connecter</button></div><button class="x" id="au-x" aria-label="Fermer">${X}</button></div><div id="au-f"></div></div></div></div>`);
let auMode='up',auCb=null;
const fl=(name,label,type='text',extra='')=>`<label class="fl"><input name="${name}" type="${type}" placeholder=" " ${extra}><span>${label}</span>${type==='password'?`<button type="button" class="fl-eye" aria-label="Afficher le mot de passe">${I('eye',18)}</button>`:''}</label>`;
function auRender(anim=true){
  au.dataset.m=auMode;$$('#au-tb button').forEach(b=>b.setAttribute('aria-selected',b.dataset.m===auMode));
  $('#au-f').innerHTML=auMode==='up'?`<h2>Rejoignez <em>le club</em></h2><p class="au-lead">Un compte pour recevoir vos devis, les signer et suivre chaque détail de votre voyage.</p>
   <form id="au-up" novalidate><div class="row2">${fl('first','Prénom','text','required autocomplete="given-name"')}${fl('last','Nom','text','required autocomplete="family-name"')}</div>
   ${fl('email','Email','email','required autocomplete="email"')}${fl('phone','Téléphone (facultatif)','tel','autocomplete="tel"')}${fl('pw','Mot de passe, 6 caractères minimum','password','required minlength="6" autocomplete="new-password"')}
   <label class="chk"><input type="checkbox" name="cg" required> <span>J'accepte les conditions générales et la politique de confidentialité.</span></label>
   <p class="err" id="au-e" role="alert"></p><button class="btn au-go" type="submit"><span>Créer mon compte</span> <i>${AR}</i></button></form>
   <button class="au-demo" id="au-demo" type="button">Remplir avec un profil de démonstration</button>`
  :`<h2>Heureux de <em>vous revoir</em></h2><p class="au-lead">Retrouvez vos voyages, vos documents et votre conseiller.</p>
   <form id="au-in" novalidate>${fl('email','Email','email','required autocomplete="email"')}${fl('pw','Mot de passe','password','required autocomplete="current-password"')}
   <p class="au-fg">Mot de passe oublié ? Votre conseiller le réinitialise au <a href="tel:+33478394820">04 78 39 48 20</a>.</p>
   <p class="err" id="au-e" role="alert"></p><button class="btn au-go" type="submit"><span>Me connecter</span> <i>${AR}</i></button></form>
   <button class="au-demo" id="au-demo" type="button">Utiliser le compte de démonstration</button>`;
  const f=$('#au-f form');
  $$('.fl-eye',f).forEach(b=>b.onclick=()=>{const i=b.parentNode.querySelector('input');const on=i.type==='password';i.type=on?'text':'password';b.setAttribute('aria-label',on?'Masquer le mot de passe':'Afficher le mot de passe');b.classList.toggle('on',on)});
  f.addEventListener('submit',e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));const er=$('#au-e');
    const bad=m=>{er.textContent=m;if(ON)G.fromTo(f,{x:-8},{x:0,duration:.6,ease:'elastic.out(1,.3)'})};
    if(auMode==='up'){if(!(d.first||'').trim()||!(d.last||'').trim())return bad('Indiquez votre prénom et votre nom.');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((d.email||'').trim()))return bad('Cette adresse email ne semble pas valide.');if((d.pw||'').length<6)return bad('Choisissez un mot de passe d\'au moins 6 caractères.');if(!d.cg)return bad('Merci d\'accepter les conditions générales.')}
    else if(!d.email||!d.pw)return bad('Indiquez votre email et votre mot de passe.');
    const r=auMode==='up'?A.signup({first:d.first.trim(),last:d.last.trim(),email:d.email.trim(),phone:(d.phone||'').trim(),pw:d.pw}):A.login(d.email,d.pw);if(r.err)return bad(r.err);
    const cb=auCb;auCb=null;closeAuth();ACC.paint();
    if(auMode==='up')WEL.play(r.ok,cb?{auto:1}:{},()=>cb?cb():(location.hash='espace'));
    else{toast(`Bonjour ${r.ok.first}, heureux de vous revoir.`);cb?cb():location.hash='espace'}});
  $('#au-demo').onclick=()=>{if(auMode==='in'){f.email.value=DEMO_E;f.pw.value=DEMO_P;demoLogin()}else{const n=Math.floor(Math.random()*900+100);f.first.value='Sophie';f.last.value='Laurent';f.email.value=`sophie.laurent${n}@exemple.fr`;f.phone.value='06 42 18 73 20';f.pw.value='golf2027';f.cg.checked=true}};
  if(ON&&anim)G.fromTo('#au-f>*,#au-f form>*',{opacity:0,y:14},{opacity:1,y:0,duration:.7,stagger:.035,ease:'expo.out',delay:.05});
}
$('#au-tb').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.m!==auMode){auMode=b.dataset.m;auRender()}};
const DEMO_E='claire.martin@exemple.fr',DEMO_P='golf2027';
/* Compte de démonstration : marche en un clic, même si le navigateur est resté en version réelle ou garde d'anciennes données */
function demoLogin(){
  let r=A.login(DEMO_E,DEMO_P);
  if(r.err&&!(A.live&&A.live.wanted)){
    if(A.mode()!=='demo'){try{sessionStorage.setItem('age.demoLogin','1');history.replaceState(null,'','#espace')}catch(e){}A.setMode('demo');return}
    A.reset();r=A.login(DEMO_E,DEMO_P);
  }
  if(r.err){const er=$('#au-e');if(er)er.textContent=r.err;return}
  const cb=auCb;auCb=null;closeAuth();ACC.paint();toast(`Bonjour ${r.ok.first}, heureux de vous revoir.`);cb?cb():location.hash='espace';
}
function openAuth(mode='up',cb=null){auMode=mode;auCb=cb;auRender(false);au.classList.add('on');scrim.classList.add('on');lock(1);
  if(!ON)return;const L=$('.au-arc').getTotalLength(),tl=G.timeline({defaults:{ease:'expo.out'}});
  tl.fromTo('.au',mob()?{yPercent:100}:{y:60,opacity:0,scale:.97},{yPercent:0,y:0,opacity:1,scale:1,duration:.9})
    .fromTo('.au-ph',{clipPath:'inset(100% 0% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:1.3,ease:'expo.inOut'},0)
    .fromTo('.au-ph img',{scale:1.3},{scale:1,duration:2},0)
    .fromTo('.au-arc',{strokeDasharray:L,strokeDashoffset:L},{strokeDashoffset:0,duration:.9,ease:'power2.inOut'},.35)
    .fromTo('.au-ball',{opacity:1,attr:{cx:150,cy:200}},{attr:{cx:290,cy:30},opacity:0,duration:.9,ease:'power2.out'},1.15)
    .fromTo('.au-lg img',{clipPath:'inset(0 100% 0 0)',opacity:0},{clipPath:'inset(0 0% 0 0)',opacity:1,duration:1},1.1)
    .fromTo('.au-k',{opacity:0,x:-16},{opacity:1,x:0,duration:.8},.8)
    .fromTo('.au-tx h3 .ln>span',{yPercent:115},{yPercent:0,duration:1.1,stagger:.1},.85)
    .fromTo('.au-tx li',{opacity:0,y:12},{opacity:1,y:0,duration:.7,stagger:.06},1.1)
    .fromTo('.au-rh,#au-f>*,#au-f form>*',{opacity:0,y:16},{opacity:1,y:0,duration:.8,stagger:.035},.25)}
function closeAuth(){au.classList.remove('on');settle()}
$('#au-x').onclick=()=>{auCb=null;closeAuth()};
scrim.onclick=()=>{if(sh.classList.contains('on'))closeSheet();else if(au.classList.contains('on')){auCb=null;closeAuth()}else if(dv.classList.contains('on'))closeDoc()};
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(sh.classList.contains('on'))closeSheet();else if(dv.classList.contains('on'))closeDoc();else if(au.classList.contains('on')){auCb=null;closeAuth()}});
window.ACC={open:openAuth,paint(){const me=A.me(),av=$('#acc-av'),t=$('#acc-t');av&&(av.textContent=ini(me));t&&(t.textContent=me?'Mon espace':'Se connecter')}};
ACC.paint();
$('#acc')&&($('#acc').onclick=()=>A.me()?location.hash='espace':openAuth('in'));

/* ================= onboarding animé ================= */
const LEVELS=[['debut','Je débute','Premiers parcours','—'],['36','Index 36 à 20','Le plaisir avant tout','36'],['20','Index 20 à 10','Joueur régulier','20'],['10','Index sous 10','Bon joueur','10']];
const WISH=[['soleil','Soleil d\'hiver','penina'],['links','Links de légende','kclub'],['monde','Bout du monde','anahita'],['douceur','Douceur de vivre','navarino'],['weekend','Week-ends en France','deauville']];
const CH=[['espace','Message dans l\'espace','chat'],['tel','Téléphone','phone'],['email','Email','mail']];
const WHEN=[['matin','Le matin'],['aprem','L\'après-midi'],['soir','En soirée']];
const wel=add(`<div class="ov" id="wel" aria-live="polite" role="dialog" aria-modal="true" aria-label="Bienvenue"></div>`);
const WEL={play(c0,o={},done){
  const id=c0.id,me=()=>A.client(id)||c0,adv=advOf(null);let k=o.start||0;
  const pf={level:me().level||'',wishes:[...(me().wishes||[])],contact:me().contact||'espace',when:me().when||'matin',news:me().news!==false};
  const steps=o.auto?['hello']:['hello','level','wish','contact','ready'];
  wel.innerHTML=`<div class="w-top"><img src="img/logo-w.png" alt="A Golfing Experience"><div class="w-prog" ${o.auto?'hidden':''}>${steps.slice(1).map(()=>'<i></i>').join('')}</div><button class="w-skip" type="button" ${o.auto?'hidden':''}>Passer</button></div><div class="w-st" id="w-st"></div>
   <div class="w-ft" ${o.auto?'hidden':''}><button class="w-bk" type="button" id="w-bk" aria-label="Retour">${I('back',18)}<span>Retour</span></button><button class="btn w" type="button" id="w-nx"><span>Commencer</span> <i>${AR}</i></button></div>`;
  wel.classList.add('on');lock(1);
  if(ON&&k>0)G.fromTo(wel,{clipPath:'inset(100% 0% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:.9,ease:'expo.inOut'});
  const V={
   hello:()=>`<div class="w-hello"><div class="w-tx"><div class="w-sw"><svg viewBox="0 0 300 220" aria-hidden="true"><path class="w-arc" d="${ARC}"/><circle class="w-ball" cx="150" cy="200" r="3"/></svg></div>
     <p class="w-k">Votre compte est créé</p><h2><span class="ln"><span>Bienvenue,</span></span><span class="ln"><span><em>${esc(me().first)}.</em></span></span></h2>
     <p class="w-p">${o.auto?'Votre devis vous attend. Nous le préparons sous vos yeux.':`Trois questions, trente secondes, et votre espace vous ressemble. Un email de confirmation vient de partir à ${esc(me().email)}.`}</p></div>
     <div class="w-im"><img src="img/couple.webp" alt=""><span>${o.auto?'Devis en préparation':'Membre depuis aujourd\'hui'}</span></div></div>`,
   level:()=>`<div class="w-q"><p class="w-k">01 · Votre jeu</p><h2><span class="ln"><span>Quel golfeur</span></span><span class="ln"><span><em>êtes-vous ?</em></span></span></h2>
     <div class="w-lv">${LEVELS.map(x=>`<button type="button" data-lv="${x[0]}" aria-pressed="${pf.level===x[1]}"><b>${x[3]}</b><span>${x[1]}</span><small>${x[2]}</small></button>`).join('')}</div>
     <p class="w-n">Nous choisissons vos parcours et vos heures de départ en conséquence.</p></div>`,
   wish:()=>`<div class="w-q"><p class="w-k">02 · Vos envies</p><h2><span class="ln"><span>Où rêvez-vous</span></span><span class="ln"><span><em>de jouer ?</em></span></span></h2>
     <div class="w-ws">${WISH.map(x=>`<button type="button" data-ws="${x[0]}" aria-pressed="${pf.wishes.includes(x[0])}"><img src="img/${x[2]}.webp" alt=""><span>${x[1]}</span><i>${CK}</i></button>`).join('')}</div>
     <p class="w-n">Plusieurs choix possibles. Vos offres en avant-première suivront ces envies.</p></div>`,
   contact:()=>`<div class="w-q"><p class="w-k">03 · Votre conseiller</p><h2><span class="ln"><span>Comment préférez-vous</span></span><span class="ln"><span><em>échanger ?</em></span></span></h2>
     <div class="w-ch">${CH.map(x=>`<button type="button" data-ch="${x[0]}" aria-pressed="${pf.contact===x[0]}">${I(x[2],22)}<span>${x[1]}</span></button>`).join('')}</div>
     <div class="w-wh"><span>Plutôt</span>${WHEN.map(x=>`<button type="button" data-wh="${x[0]}" aria-pressed="${pf.when===x[0]}">${x[1]}</button>`).join('')}</div>
     <label class="w-nw"><input type="checkbox" id="w-news" ${pf.news?'checked':''}><span>Recevoir nos offres en avant-première, une à deux fois par mois.</span></label></div>`,
   ready:()=>`<div class="w-q w-rd"><p class="w-k">Tout est prêt</p><h2><span class="ln"><span>Votre espace</span></span><span class="ln"><span><em>vous attend.</em></span></span></h2>
     <div class="w-cards"><div>${I('case',22)}<b>Vos voyages</b><span>Programme, départs et transferts</span></div><div>${I('doc',22)}<b>Vos documents</b><span>Devis, factures et carnet</span></div><div>${mono(adv.n[0],'sm lt')}<b>Votre conseiller</b><span>Un message, et l'on vous répond</span></div></div>
     ${standalone()?'':`<div class="w-app"><div class="w-app-ic"><img src="img/app-192.png" alt=""></div><div><b>Ajoutez A Golfing à votre écran d'accueil</b><span>Votre espace s'ouvre alors comme une application, en plein écran.</span></div><button type="button" class="btn w" id="w-inst"><span>Ajouter</span> <i>${I('plus',14,2)}</i></button></div>`}</div>`};
  const save=()=>{const c=me();Object.assign(c,{level:pf.level,wishes:pf.wishes,contact:pf.contact,when:pf.when,news:pf.news});if(!o.auto)c.onb=new Date().toISOString();A.save()};
  const end=()=>{if(!wel.classList.contains('on'))return;if(!o.auto)save();const f=()=>{wel.classList.remove('on');wel.innerHTML='';settle();done&&done()};ON?G.to(wel,{clipPath:'inset(0% 0% 100% 0%)',duration:.9,ease:'expo.inOut',onComplete(){G.set(wel,{clearProps:'clipPath'});f()}}):f()};
  const show=(dir=1)=>{const s=steps[k],st=$('#w-st');st.innerHTML=V[s]();wel.dataset.s=s;
    $$('.w-prog i',wel).forEach((x,i)=>x.classList.toggle('on',i<k));$('#w-bk').style.visibility=k>1?'visible':'hidden';
    $('#w-nx span').textContent=s==='hello'?'Commencer':s==='ready'?'Entrer dans mon espace':'Continuer';
    bindStep();
    if(!ON)return;const tl=G.timeline({defaults:{ease:'expo.out'}});
    if(s==='hello'){const L=$('.w-arc').getTotalLength();
      tl.fromTo(wel,{clipPath:'circle(0% at 50% 60%)'},{clipPath:'circle(150% at 50% 60%)',duration:1.2,ease:'expo.inOut'})
        .fromTo('.w-arc',{strokeDasharray:L,strokeDashoffset:L},{strokeDashoffset:0,duration:.9,ease:'power2.inOut'},.35)
        .fromTo('.w-ball',{attr:{cx:150,cy:200},opacity:1},{attr:{cx:296,cy:22},opacity:0,duration:.9,ease:'power2.out'},1.2)
        .fromTo('.w-im',{clipPath:'inset(100% 0% 0% 0% round 200px 200px 3px 3px)'},{clipPath:'inset(0% 0% 0% 0% round 200px 200px 3px 3px)',duration:1.5,ease:'expo.inOut'},.5)
        .fromTo('.w-im img',{scale:1.35},{scale:1,duration:2.2},.5)
        .fromTo('.w-im span',{opacity:0,y:10},{opacity:1,y:0,duration:.8},1.6)
        .fromTo('.w-top',{opacity:0,y:-14},{opacity:1,y:0,duration:.9},.7)
        .fromTo('.w-k',{opacity:0,x:-14},{opacity:1,x:0,duration:.8},.9)
        .fromTo('#w-st h2 .ln>span',{yPercent:115},{yPercent:0,duration:1.2,stagger:.12},1)
        .fromTo('.w-p,.w-ft',{opacity:0,y:16},{opacity:1,y:0,duration:.9,stagger:.1},1.35)}
    else{tl.fromTo('.w-k',{opacity:0,x:-14*dir},{opacity:1,x:0,duration:.7})
        .fromTo('#w-st h2 .ln>span',{yPercent:115},{yPercent:0,duration:1,stagger:.08},0)
        .fromTo('.w-lv>*,.w-ws>*,.w-ch>*,.w-wh>*,.w-cards>*,.w-app,.w-n,.w-nw',{opacity:0,y:26},{opacity:1,y:0,duration:.8,stagger:.05},.15);
      if($('.w-ws img'))tl.fromTo('.w-ws img',{scale:1.3},{scale:1,duration:1.4,stagger:.05},.15)}};
  const go=(n,dir=1)=>{if(n>=steps.length)return end();const st=$('#w-st');
    if(ON&&st.firstChild){G.to(st.firstChild,{opacity:0,x:-40*dir,duration:.32,ease:'power2.in',onComplete(){k=n;show(dir)}})}else{k=n;show(dir)}};
  function bindStep(){const st=$('#w-st');
    st.onclick=e=>{const b=e.target.closest('button');if(!b)return;
      if(b.dataset.lv){pf.level=LEVELS.find(x=>x[0]===b.dataset.lv)[1];$$('[data-lv]',st).forEach(x=>x.setAttribute('aria-pressed',x===b))}
      if(b.dataset.ws){const w=b.dataset.ws,i=pf.wishes.indexOf(w);i<0?pf.wishes.push(w):pf.wishes.splice(i,1);b.setAttribute('aria-pressed',i<0);if(ON)G.fromTo(b.querySelector('i'),{scale:.4},{scale:1,duration:.6,ease:'back.out(3)'})}
      if(b.dataset.ch){pf.contact=b.dataset.ch;$$('[data-ch]',st).forEach(x=>x.setAttribute('aria-pressed',x===b))}
      if(b.dataset.wh){pf.when=b.dataset.wh;$$('[data-wh]',st).forEach(x=>x.setAttribute('aria-pressed',x===b))}
      if(b.id==='w-inst')install()};
    const nw=$('#w-news');nw&&(nw.onchange=()=>pf.news=nw.checked)}
  $('#w-nx').onclick=()=>go(k+1,1);$('#w-bk').onclick=()=>k>0&&go(k-1,-1);$('.w-skip',wel).onclick=end;
  show();
  if(o.auto)setTimeout(end,ON?3400:1000);
}};
window.WEL=WEL;

/* ================= réservation en ligne ================= */
const STEPS=['Votre voyage','Options','Coordonnées','Votre devis','Signature','Paiement','Confirmé'];
const bk=add(`<div class="ov" id="bk" role="dialog" aria-modal="true" aria-label="Réserver">
 <div class="bk-l"><img id="bk-img" src="img/penina.webp" alt=""><div class="bk-lt"><img src="img/logo-w.png" alt=""></div>
  <div class="bk-lc"><small id="bk-dn"></small><h3 id="bk-h"></h3><dl class="bk-rc" id="bk-rc"></dl><div class="bk-tot"><div><small>Total TTC estimé</small><b id="bk-p">0 €</b></div><span id="bk-pp"></span></div></div></div>
 <div class="bk-r"><div class="bk-h"><div class="bk-st" id="bk-st">${STEPS.slice(0,6).map(()=>'<i></i>').join('')}</div><span class="bk-sl" id="bk-sl"></span><button class="x" id="bk-x" aria-label="Fermer">${X}</button></div>
 <div class="bk-b" id="bk-b"></div>
 <div class="bk-f"><button class="bk-back" id="bk-bk" type="button" aria-label="Étape précédente">${I('back',18)}<span>Retour</span></button><div class="bk-m"><small>Total TTC</small><b id="bk-pm">0 €</b></div><button class="btn" id="bk-nx" type="button"><span>Continuer</span> <i>${AR}</i></button></div></div></div>`);
let B=null;
const minStart=()=>iso(addDays(today(),10));
const startDef=()=>{let d=addDays(today(),45);while(d.getDay()!==6)d=addDays(d,1);return iso(d)};
const endOf=()=>iso(addDays(parse(B.start),B.cfg.nights));
const curTotal=()=>B.tripId&&B.locked?(A.trip(B.tripId)||{}).total||0:A.quote(B.cfg).total;
function price(){const tot=curTotal(),pax=B.cfg.pax.g+(B.cfg.pax.n||0);
  const set=(el,v)=>{const o={v:+(el.dataset.v||0)};el.dataset.v=v;ON&&o.v?G.to(o,{v,duration:.6,ease:'power2.out',overwrite:true,onUpdate(){el.textContent=NB(Math.round(o.v/5)*5)},onComplete(){el.textContent=NB(v)}}):el.textContent=NB(v)};
  set($('#bk-p'),tot);set($('#bk-pm'),tot);$('#bk-pp').textContent=`soit ${NB(Math.round(tot/Math.max(1,pax)))} par voyageur`}
function head(){const c=B.cfg,D=A.DEST[c.dest],o=c.opts||{};$('#bk-h').textContent=c.hotel;$('#bk-dn').textContent=D.country&&D.country!==D.n?`${D.n} · ${D.country}`:D.n;
  const im=$('#bk-img');if(!im.src.endsWith(c.img+'.webp'))im.src=`${AGE.img(c.img)}`;
  const opts=A.OPTS.filter(x=>o[x[0]]||(x[0]==='flights'&&D.vol)).map(x=>({transfer:'Transferts',cart:'Voiturettes',flights:'Vols',insurance:'Assurance'})[x[0]]);
  $('#bk-rc').innerHTML=[['Dates',`${fmtDS(B.start)} → ${fmtDS(endOf())}`],['Séjour',`${S2(c.nights,'nuit')} · ${c.tours} parcours`],['Voyageurs',`${S2(c.pax.g,'golfeur')}${c.pax.n?` · ${S2(c.pax.n,'accompagnant')}`:''}${c.pax.k?` · ${S2(c.pax.k,'enfant')} (tarif sur demande)`:''}`],['Chambre',c.room==='single'?'Individuelle':'Double ou twin'],['Options',opts.join(', ')||'Aucune']].map(r=>`<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}
const stepper=(k,v,lbl,min,max)=>`<div class="ct-st"><button type="button" data-s="${k}" data-d="-1" aria-label="Moins" ${v<=min?'disabled':''}>${I('minus',16,1.8)}</button><output id="bo-${k}" class="tn">${lbl}</output><button type="button" data-s="${k}" data-d="1" aria-label="Plus" ${v>=max?'disabled':''}>${I('plus',16,1.8)}</button></div>`;
const LIM={nights:[2,14],g:[1,24],n:[0,12],tours:[1,14]};
const row=(ic,t,s,ctl,id)=>`<div class="ct-r"${id?` id="${id}"`:''}><span class="ct-ic">${I(ic,20)}</span><div class="ct-t"><b>${t}</b><small>${s}</small></div>${ctl}</div>`;
const seg=(k,cur,opts)=>`<div class="ct-sg" data-k="${k}">${opts.map(o=>`<button type="button" data-v="${o[0]}" aria-pressed="${cur===o[0]}">${o[1]}</button>`).join('')}</div>`;
const R={
 0(){const c=B.cfg,D=A.DEST[c.dest];return `<div><p class="bk-k">Étape 1 · Votre voyage</p><h2>Vos dates, <em>vos règles</em></h2><p class="lead">Chaque réglage se modifie ici, et le prix suit en direct.</p>
  <div class="ct-dates"><label class="ct-d" id="ct-dep"><small>${I('cal',15)} Départ</small><b id="d-dep"></b><span id="d-depy"></span><input type="date" id="bk-date" value="${B.start}" min="${minStart()}" aria-label="Date de départ"></label>
   <div class="ct-n"><small>${I('moon',15)} Nuits</small>${stepper('nights',c.nights,c.nights,...LIM.nights)}</div>
   <div class="ct-d ro"><small>${I('cal',15)} Retour</small><b id="d-ret"></b><span id="d-rety"></span></div></div>
  <p class="ct-hint" id="ct-hint"></p>
  <div class="ct-list">
   ${row('users','Golfeurs','Green fees et départs réservés',stepper('g',c.pax.g,c.pax.g,...LIM.g))}
   ${row('heart','Accompagnants','Même séjour, sans green fees',stepper('n',c.pax.n||0,c.pax.n||0,...LIM.n))}
   ${row('flag','Parcours','Un parcours par jour au plus',stepper('tours',c.tours,c.tours,LIM.tours[0],c.nights),'ct-tours')}
   ${row('bed','Chambre','<span id="ct-room-s"></span>',seg('room',c.room,[['double','Double'],['single','Individuelle']]))}
   ${row('star','Hôtel','<span id="ct-std-s"></span>',seg('std',c.std==='4'?'4':'5',[['5','5 étoiles'],['4','4 étoiles']]))}
  </div>${D.vol?'<p class="ct-note">Vols aller-retour inclus pour cette destination.</p>':''}</div>`},
 1(){const o=B.cfg.opts,D=A.DEST[B.cfg.dest],ic={transfer:'car',cart:'flag',flights:'plane',insurance:'shield'};return `<div><p class="bk-k">Étape 2 · Options</p><h2>Le voyage <em>sans détour</em></h2><p class="lead">On s'occupe de tout, ou seulement de ce que vous voulez.</p><div class="opts">${A.OPTS.map(x=>{const inc=x[0]==='flights'&&D.vol;return `<button type="button" class="opt" data-o="${x[0]}" aria-pressed="${!!(o[x[0]]||inc)}" ${inc?'disabled':''}><span class="ct-ic">${I(ic[x[0]],20)}</span><div><b>${x[1]}</b><span>${x[2]}</span></div><em class="tn">${inc?'Inclus':x[4]==='pct'?'4,5 %':x[4]==='cart'?NB(x[3])+' / parcours':NB(x[3])+' / pers.'}</em><span class="tg" aria-hidden="true"><i></i></span></button>`}).join('')}</div></div>`},
 2(){const me=A.me();return me?`<div><p class="bk-k">Étape 3 · Coordonnées</p><h2>C'est bien <em>vous ?</em></h2><p class="lead">Votre devis sera enregistré dans votre espace, et votre conseiller le reçoit aussitôt.</p><div class="who">${mono(me.first[0])}<div><b>${esc(me.first)} ${esc(me.last)}</b><span>${esc(me.email)}${me.phone?' · '+esc(me.phone):''}</span></div><button class="lnk" id="bk-sw" type="button">Ce n'est pas moi</button></div></div>`
  :`<div><p class="bk-k">Étape 3 · Coordonnées</p><h2>Créons votre <em>espace</em></h2><p class="lead">Pour recevoir votre devis, le signer en ligne et suivre chaque détail de votre voyage.</p><div class="who"><span class="ct-ic">${I('lock',20)}</span><div><b>Un compte en vingt secondes</b><span>Vos documents, paiements et messages, au même endroit.</span></div></div><div class="bk-acts"><button class="btn" id="bk-up" type="button">Créer mon compte <i>${AR}</i></button><button class="btn g" id="bk-in" type="button">J'ai déjà un compte <i>${AR}</i></button></div></div>`},
 3(){const t=A.trip(B.tripId);return `<div><p class="bk-k">Étape 4 · Votre devis</p><h2>Votre <em>devis</em></h2><p class="lead">Il est aussi dans votre espace, et ${esc(advOf(t).n)} l'a reçu.</p><div class="docwrap">${A.doc(t,'devis')}</div><div class="bk-acts sm"><a class="lnk" href="${docURL(t,'devis')}" target="_blank" rel="noopener">${I('dl',16)} Télécharger le devis</a><button class="lnk" id="bk-cb" type="button">${I('phone',16)} Je préfère en parler avec un conseiller</button></div></div>`},
 4(){const me=A.me(),t=A.trip(B.tripId);return `<div><p class="bk-k">Étape 5 · Signature</p><h2>Signez <em>en ligne</em></h2><p class="lead">Avec le doigt, la souris, ou simplement votre nom.</p><div class="pad"><canvas id="bk-pad"></canvas><span></span><small>Signez ici</small><button type="button" id="bk-clr">Effacer</button></div>
  <label class="fl"><input id="bk-sn" placeholder=" " value="${esc(me.first+' '+me.last)}"><span>Nom du signataire</span></label>
  <label class="chk"><input type="checkbox" id="bk-cg"> <span>J'ai lu et j'accepte le devis ${esc(B.tripId.replace('AGE','DV'))} de <b class="tn">${NB(t.total)}</b> et les conditions particulières de vente.</span></label></div>`},
 5(){const t=A.trip(B.tripId),kind=B.kind,amt=kind==='acompte'?Math.round(t.total*.3):t.total-A.paid(t);B.amt=amt;
  return `<div><p class="bk-k">Étape 6 · Paiement</p><h2>${kind==='acompte'?'Réglez l\'<em>acompte</em>':'Réglez le <em>solde</em>'}</h2><p class="lead">${kind==='acompte'?`30 % pour bloquer l'hôtel et vos départs. Le solde de ${NB(t.total-amt)} sera à régler avant le ${fmtD(A.dueDate(t))}.`:'Votre carnet de voyage sera disponible juste après.'}</p>
  <div class="ct-sg pm-sg" id="bk-pm2"><button aria-pressed="true" type="button">Carte bancaire</button><button aria-pressed="false" type="button">Virement</button></div>
  <div id="bk-pmc">${cardHTML()}</div>
  <div class="paybox"><div><small>${kind==='acompte'?'Acompte de 30 %':'Solde'} · ${esc(t.id)}</small><b class="tn">${NB(amt)}</b></div><span>${I('lock',15)} Paiement sécurisé 3-D Secure</span></div></div>`},
 6(){const t=A.trip(B.tripId),me=A.me();return `<div class="done"><div><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="52" fill="none" stroke="#dfe9fb" stroke-width="2"/><circle id="dn-c" cx="55" cy="55" r="52" fill="none" stroke="#042662" stroke-width="2" stroke-linecap="round" transform="rotate(-90 55 55)"/><path id="dn-p" d="M36 57l12 12 26-28" fill="none" stroke="#042662" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <h2>${B.kind==='solde'?'Tout est <em>réglé</em>':B.kind==='rappel'?'C\'est <em>noté</em>':'C\'est <em>réservé</em>'}, ${esc(me.first)}.</h2>
  <p>${B.kind==='rappel'?`${esc(advOf(t).n)} vous rappelle très vite. Votre devis vous attend dans votre espace.`:B.kind==='solde'?'Votre carnet de voyage est disponible dans votre espace. Il ne reste qu\'à préparer vos clubs.':'Vos départs et votre hôtel sont bloqués. Un email de confirmation vient de partir.'}</p>
  <div class="tick"><div><small>Référence</small><b>${esc(t.id)}</b></div><div><small>Départ</small><b>${fmtD(t.start)}</b></div><div><small>${B.kind==='rappel'?'Total estimé':'Réglé'}</small><b class="tn">${NB(B.kind==='rappel'?t.total:B.amt)}</b></div></div>
  <div class="acts"><button class="btn" id="dn-go" type="button">Voir mon voyage <i>${AR}</i></button><button class="btn g" id="dn-mail" type="button">Voir l'email reçu <i>${AR}</i></button></div></div></div>`}};
const cardHTML=()=>`<div class="card"><img src="img/logo-w.png" alt=""><code>4242 4242 4242 4242</code><div><span>${esc(A.me().first+' '+A.me().last)}</span><span>12/29</span></div></div><p class="demo">Mode démonstration : carte de test, aucun débit réel</p>`;
const NX=['Choisir mes options','Continuer','Voir mon devis','Signer le devis','Valider ma signature','Payer','Fermer'];
function go(n,dir=1){B.step=n;$$('#bk-st i').forEach((e,k)=>e.classList.toggle('on',k<=n));$('#bk-sl').textContent=`${Math.min(n+1,6)} / 6 · ${STEPS[n]}`;
  const b=$('#bk-b');b.innerHTML=R[n]();b.scrollTop=0;bk.dataset.step=n;head();price();
  const nx=$('#bk-nx');nx.querySelector('span').textContent=n===5?`Payer ${NB(B.amt)}`:NX[n];nx.disabled=n===2&&!A.me();nx.style.display=n===6?'none':'';
  $('#bk-bk').classList.toggle('off',!(n>0&&n<4&&!B.locked));
  bind(n);if(ON)G.fromTo('#bk-b>div>*',{opacity:0,x:36*dir},{opacity:1,x:0,duration:.7,stagger:.04,ease:'expo.out'});
  if(n===6&&ON){const c=$('#dn-c'),L=2*Math.PI*52,p=$('#dn-p'),pl=p.getTotalLength();G.fromTo(c,{strokeDasharray:L,strokeDashoffset:L},{strokeDashoffset:0,duration:1.1,ease:'expo.inOut'});G.fromTo(p,{strokeDasharray:pl,strokeDashoffset:pl},{strokeDashoffset:0,duration:.6,delay:.8,ease:'power3.out'})}
}
function upd0(){const c=B.cfg,D=A.DEST[c.dest],pax=c.pax.g+(c.pax.n||0),dep=parse(B.start),ret=parse(endOf());
  const set=(k,v,max)=>{const o=$('#bo-'+k);if(!o)return;o.textContent=v;const [mn,mx]=LIM[k];$$(`[data-s=${k}]`).forEach(b=>b.disabled=b.dataset.d<0?v<=mn:v>=(max??mx))};
  set('nights',c.nights);set('g',c.pax.g);set('n',c.pax.n||0);set('tours',c.tours,c.nights);
  $('#d-dep').textContent=fmtDS(dep);$('#d-depy').textContent=dep.getFullYear();$('#d-ret').textContent=fmtDS(ret);$('#d-rety').textContent=ret.getFullYear();
  const extra=c.tours-Math.min(5,c.nights);
  $('#ct-hint').innerHTML=`<b>${S2(c.nights,'nuit')}</b>, ${S2(c.nights+1,'jour')} sur place · ${S2(pax,'voyageur')} · ${c.tours} parcours${extra>0&&D.gf?`, dont ${extra} en supplément`:''}`;
  $('#ct-room-s').textContent=c.room==='single'?'Supplément chambre individuelle':pax>1?'Chambre double ou twin':'Chambre double';
  $('#ct-std-s').textContent=c.std==='4'?`Sélection 4 étoiles, ${D.n}`:B.hotel0;
  $$('.ct-sg[data-k] button',$('#bk-b')).forEach(b=>{const k=b.parentNode.dataset.k;b.setAttribute('aria-pressed',String((k==='std'?(c.std==='4'?'4':'5'):c[k])===b.dataset.v))});
  head();price()}
function bind(n){
  const c=B.cfg,body=$('#bk-b');body.onclick=null;
  if(n===0){const inp=$('#bk-date');
    inp.onchange=()=>{let v=inp.value;if(!v)return;if(v<minStart()){v=minStart();inp.value=v;toast('Départ possible à partir du '+fmtD(v)+'.')}B.start=v;upd0();if(ON)G.fromTo('#d-dep,#d-ret',{opacity:0,y:6},{opacity:1,y:0,duration:.5,stagger:.05})};
    $('#ct-dep').onclick=e=>{if(e.target!==inp){e.preventDefault();try{inp.showPicker()}catch(_){inp.focus()}}};
    body.onclick=e=>{const s=e.target.closest('[data-s]'),sg=e.target.closest('.ct-sg[data-k] button');
      if(s&&!s.disabled){const d=+s.dataset.d,k=s.dataset.s,[mn,mx]=LIM[k];
        if(k==='nights'){c.nights=Math.max(mn,Math.min(mx,c.nights+d));c.tours=Math.min(c.tours,c.nights)}
        if(k==='tours')c.tours=Math.max(1,Math.min(c.nights,c.tours+d));
        if(k==='g')c.pax.g=Math.max(mn,Math.min(mx,c.pax.g+d));
        if(k==='n')c.pax.n=Math.max(mn,Math.min(mx,(c.pax.n||0)+d));
        upd0();const o=$('#bo-'+k);if(ON&&o)G.fromTo(o,{y:d*-8,opacity:0},{y:0,opacity:1,duration:.35,ease:'power2.out'})}
      if(sg){const k=sg.parentNode.dataset.k,v=sg.dataset.v;if(k==='room')c.room=v;if(k==='std'){c.std=v;c.hotel=v==='4'?`Sélection 4 étoiles, ${A.DEST[c.dest].n}`:B.hotel0}upd0()}};
    upd0()}
  if(n===1)$$('.opt').forEach(b=>b.onclick=()=>{const k=b.dataset.o;c.opts[k]=c.opts[k]?0:1;b.setAttribute('aria-pressed',!!c.opts[k]);if(ON)G.fromTo(b.querySelector('.tg i'),{scale:.7},{scale:1,duration:.5,ease:'back.out(3)'});head();price()});
  if(n===2){const r=()=>go(2,0);$('#bk-up')&&($('#bk-up').onclick=()=>openAuth('up',r));$('#bk-in')&&($('#bk-in').onclick=()=>openAuth('in',r));$('#bk-sw')&&($('#bk-sw').onclick=()=>{A.logout();ACC.paint();B.tripId=null;B.snap=null;go(2,0)})}
  if(n===3)$('#bk-cb').onclick=()=>{A.setStatus(B.tripId,'demande');A.callback(B.tripId,'Dès que possible');B.kind='rappel';B.locked=1;go(6)};
  if(n===4){const cv=$('#bk-pad'),ctx=cv.getContext('2d');const fit=()=>{const r=cv.getBoundingClientRect(),d=devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;ctx.scale(d,d);ctx.lineWidth=2.2;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#042662'};fit();B.ink=0;
    let dn=0,lx,ly;const Pt=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    cv.onpointerdown=e=>{dn=1;[lx,ly]=Pt(e);cv.setPointerCapture(e.pointerId);$('.pad').classList.add('ink')};cv.onpointermove=e=>{if(!dn)return;const [x,y]=Pt(e);ctx.beginPath();ctx.moveTo(lx,ly);ctx.quadraticCurveTo(lx,ly,(x+lx)/2,(y+ly)/2);ctx.lineTo(x,y);ctx.stroke();lx=x;ly=y;B.ink++};cv.onpointerup=()=>dn=0;
    $('#bk-clr').onclick=()=>{ctx.clearRect(0,0,cv.width,cv.height);B.ink=0;$('.pad').classList.remove('ink')}}
  if(n===5)$('#bk-pm2').onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#bk-pm2 button').forEach(x=>x.setAttribute('aria-pressed',x===b));B.method=b.textContent;$('#bk-pmc').innerHTML=b.textContent==='Virement'?`<div class="vir">${I('receipt',22)}<div><b>Virement bancaire</b><p>Votre conseiller vous transmet les coordonnées bancaires de l'agence. Indiquez la référence <b>${esc(B.tripId)}</b> : la réception est confirmée dans votre espace.</p></div></div><p class="demo">Mode démonstration</p>`:cardHTML();if(ON)G.from('#bk-pmc>*',{opacity:0,y:12,duration:.5,stagger:.05})};
  if(n===6){$('#dn-go').onclick=()=>{close();E.tab='voyage';E.trip=B.tripId;location.hash==='#espace'?ESP.render():location.hash='espace'};$('#dn-mail').onclick=()=>{const e=A.st().emails.find(x=>x.tripId===B.tripId);e&&openMail(e)}}
}
const snap=()=>JSON.stringify([B.cfg,B.start]);
function sigImg(){const cv=$('#bk-pad');if(!cv||!B.ink)return null;try{const o=document.createElement('canvas'),r=cv.width/cv.height;o.width=360;o.height=Math.round(360/r);const x=o.getContext('2d');x.drawImage(cv,0,0,o.width,o.height);return o.toDataURL('image/png')}catch(_){return null}}
$('#bk-nx').onclick=()=>{const n=B.step,c=B.cfg;
  if(n===0||n===1)return go(n+1);
  if(n===2){if(!A.me())return;
    if(!B.tripId){const t=A.book(JSON.parse(JSON.stringify(c)),B.start,'devis');B.tripId=t.id;B.snap=snap()}
    else if(B.snap!==snap()){const t=A.trip(B.tripId),cfg=JSON.parse(JSON.stringify(c));Object.assign(t,cfg,{start:B.start,days:A.buildDays(cfg,B.start),total:A.quote(cfg).total});A.logAct(`Devis ${t.id} ajusté en ligne : ${eur(t.total)}`,'devis',t.id);A.save();B.snap=snap()}
    return go(3)}
  if(n===3)return go(4);
  if(n===4){if(!$('#bk-cg').checked){toast('Cochez la case pour accepter le devis.');if(ON)G.fromTo('#bk-b .chk',{x:-8},{x:0,duration:.6,ease:'elastic.out(1,.3)'});return}const nm=$('#bk-sn').value.trim();if(!nm&&!B.ink){toast('Signez ou indiquez votre nom.');return}
    const img=sigImg();A.sign(B.tripId,nm||'Signature manuscrite');if(img){const t=A.trip(B.tripId);t.signed.img=img;A.save()}B.kind='acompte';B.locked=1;return go(5)}
  if(n===5){const b=$('#bk-nx');b.innerHTML='<span>Paiement en cours</span> <i style="background:none"><span class="spin"></span></i>';b.disabled=true;
    setTimeout(()=>{A.pay(B.tripId,B.kind,B.method||'Carte bancaire');b.innerHTML=`<span></span> <i>${AR}</i>`;b.disabled=false;go(6)},1500);return}
  close()};
$('#bk-bk').onclick=()=>B.step>0&&!B.locked&&go(B.step-1,-1);
function open(cfg){const c={...cfg,pax:{g:2,n:0,...(cfg.pax||{})},opts:{...(cfg.opts||{})},room:cfg.room||'double',std:cfg.std==='4'?'4':'5'};
  B={cfg:c,hotel0:cfg.hotel,start:/^\d{4}-\d{2}-\d{2}$/.test(cfg.start||'')&&cfg.start>=minStart()?cfg.start:startDef(),step:0,tripId:null,kind:'acompte'};delete c.start;
  c.nights=Math.max(2,Math.min(14,+c.nights||7));c.tours=Math.max(1,Math.min(c.nights,+c.tours||5));c.pax.g=Math.max(1,+c.pax.g||1);c.pax.n=Math.max(0,+c.pax.n||0);if(c.std==='4')c.hotel=`Sélection 4 étoiles, ${A.DEST[c.dest].n}`;
  show();go(0)}
function resume(t,step,kind){B={cfg:t,hotel0:t.hotel,start:t.start,step,tripId:t.id,kind,locked:1};show();go(step)}
function show(){bk.classList.add('on');lock(1);if(ON){G.fromTo('.bk-l',{clipPath:'inset(0% 100% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:1.1,ease:'expo.inOut'});G.fromTo('.bk-r',{opacity:0,x:60},{opacity:1,x:0,duration:1,delay:.2,ease:'expo.out'});G.fromTo('#bk-img',{scale:1.3},{scale:1,duration:1.8,ease:'expo.out'});G.fromTo('.bk-lc>*',{opacity:0,y:20},{opacity:1,y:0,duration:1,stagger:.06,delay:.5,ease:'expo.out'})}}
function close(){const f=()=>{bk.classList.remove('on');settle();if(location.hash==='#espace')ESP.render()};ON?G.to('#bk',{opacity:0,duration:.35,onComplete(){G.set('#bk',{opacity:1});f()}}):f()}
$('#bk-x').onclick=close;
window.BK={open,resume};

/* ================= espace client ================= */
const esp=document.createElement('section');esp.id='esp';esp.setAttribute('aria-label','Mon espace');($('main')||document.body.firstElementChild).after(esp);
const E={tab:'voyage',trip:null,mute:0};
const TABS=[['voyage','Voyage','case'],['prog','Programme','flag'],['docs','Documents','doc'],['msg','Messages','chat'],['compte','Compte','user']];
const ST_ORDER=['demande','devis','signe','acompte','solde','voyage','termine'];
const PROG=[['devis','Devis'],['signe','Signé'],['acompte','Acompte'],['solde','Soldé'],['voyage','Départ']];
const ADD=[['Ajouter un parcours','Un départ de plus, sur le parcours de votre choix','flag'],['Ajouter des transferts','Berline avec chauffeur, aéroport, hôtel et parcours','car','transfer'],['Réserver des voiturettes','Une voiturette pour deux golfeurs','case','cart'],['Réserver une table','Une belle adresse choisie par votre conseiller','dine'],['Prolonger le séjour','Une nuit de plus, avant ou après','moon'],['Prendre une leçon','Une heure avec le professionnel du club','star']];
const readKey=t=>'age.read.'+t.id;
const unreadOf=t=>{let r='';try{r=localStorage.getItem(readKey(t))||''}catch(_){}return t.messages.filter(m=>m.from==='agence'&&m.at>r).length};
const markRead=t=>{try{localStorage.setItem(readKey(t),new Date().toISOString())}catch(_){}};
function next(t){const due=A.dueDate(t),rest=t.total-A.paid(t),a=advOf(t).n;
  return{demande:['Votre demande',`${a} prépare votre proposition`,t.callback?`Rappel prévu : ${t.callback.slot.toLowerCase()}`:'Réponse sous 24 heures',null],
   devis:['À faire','Signez votre devis en ligne',`Valable 7 jours · ${NB(t.total)}`,['Voir et signer','sign']],
   signe:['À faire','Réglez l\'acompte pour tout bloquer',`${NB(Math.round(t.total*.3))}, soit 30 %`,['Payer l\'acompte','acompte']],
   acompte:['Prochaine étape',`Solde de ${NB(rest)} avant le ${fmtD(due)}`,'Par carte ou virement, en un instant',['Régler le solde','solde']],
   solde:['Tout est prêt','Votre carnet de voyage est disponible','Horaires, adresses et contacts sur place',['Ouvrir le carnet','carnet']],
   voyage:['Bon voyage','Votre conseiller est joignable 7j/7','04 78 39 48 20',null],
   termine:['Merci','Comment s\'est passé votre voyage ?','Deux minutes pour nous le dire',['Donner mon avis','avis']]}[t.status]||['','','',null]}
const H=(k,t,sub)=>`<header class="phd"><p class="eyebrow">${k}</p><h3>${t}</h3>${sub?`<p class="muted">${sub}</p>`:''}</header>`;
function schedule(t){const p=A.paid(t),tot=t.total,dep=t.payments.find(x=>x.kind==='acompte'),depAmt=dep?dep.amount:Math.round(tot*.3),sol=Math.max(0,tot-depAmt),solPaid=Math.max(0,p-(dep?dep.amount:0)),solDone=sol>0&&solPaid>=sol,last=t.payments.filter(x=>x.kind!=='acompte').slice(-1)[0];
  const pct=tot?Math.min(100,Math.round(p/tot*100)):0,canPay=!['demande','devis'].includes(t.status)&&p<tot;
  const st=(ok,soon)=>ok?`<span class="pill ok">${I('check',12,2.4)} Réglé</span>`:soon?'<span class="pill w">À régler</span>':'<span class="pill">À venir</span>';
  return `<div class="sch"><div class="sch-bar"><i style="width:${pct}%"></i></div><div class="sch-lg"><span><b class="tn">${NB(p)}</b> réglés</span><span><b class="tn">${NB(Math.max(0,tot-p))}</b> restants</span></div>
   <ol class="sch-l"><li class="${dep?'ok':''}"><span class="sch-d">${dep?I('check',12,2.4):''}</span><div><b>Acompte · 30 %</b><small>${dep?`Réglé le ${fmtD(dep.at.slice(0,10))} · ${esc(dep.method||'')}`:'À la signature du devis'}</small></div><b class="tn">${NB(depAmt)}</b>${st(!!dep,t.status==='signe')}</li>
   <li class="${solDone?'ok':''}"><span class="sch-d">${solDone?I('check',12,2.4):''}</span><div><b>Solde · ${tot?Math.round(sol/tot*100):70} %</b><small>${solDone&&last?`Réglé le ${fmtD(last.at.slice(0,10))} · ${esc(last.method||'')}`:`Avant le ${fmtD(A.dueDate(t))}, 30 jours avant le départ`}</small></div><b class="tn">${NB(sol)}</b>${st(solDone,!!dep)}</li></ol>
   ${canPay?`<button class="btn" data-act="${dep?'solde':'acompte'}">Régler ${dep?'le solde':'l\'acompte'} · ${NB(dep?tot-p:depAmt)} <i>${AR}</i></button>`:''}</div>`}
function paneHTML(t,me){
  const tab=E.tab;
  if(tab==='compte')return compteHTML(me);
  if(!t){if(tab==='voyage')return emptyHTML();return `<div class="es-empty sm">${I(TABS.find(x=>x[0]===tab)[2],28,1.2)}<h3>Rien <em>pour l'instant</em></h3><p class="muted">${tab==='msg'?'Votre conseiller est joignable au 04 78 39 48 20, et ici dès votre premier devis.':'Tout apparaîtra ici dès votre premier devis.'}</p><button class="btn" data-go="mesure">Composer un voyage <i>${AR}</i></button></div>`}
  const a=advOf(t),done=t.status==='termine';
  if(tab==='voyage'){const trav=t.travellers||[],pax=t.pax.g+(t.pax.n||0);
    return `<section class="blk">${H('Paiements','Votre <em>échéancier</em>')}${schedule(t)}</section>
    <section class="blk">${H('Voyageurs',S2(pax,'voyageur'),'Indiquez les noms tels qu\'ils figurent sur les pièces d\'identité.')}<ul class="trv">${Array.from({length:pax},(_,i)=>{const golf=i<t.pax.g,lbl=golf?'Golfeur':'Accompagnant';return i===0?`<li>${mono(me.first[0],'sm')}<div><b>${esc(me.first)} ${esc(me.last)}</b><small>Vous · ${lbl.toLowerCase()}</small></div></li>`:`<li>${mono(trav[i]?trav[i][0].toUpperCase():String(i+1),'sm '+(trav[i]?'':'ghost'))}<label><input data-trv="${i}" value="${esc(trav[i]||'')}" placeholder="Prénom et nom" ${done?'disabled':''} aria-label="${lbl} ${golf?i+1:i+1-t.pax.g}"><small>${lbl} ${golf?i+1:i+1-t.pax.g}</small></label></li>`}).join('')}</ul></section>
    ${done?'':`<section class="blk">${H('Sur mesure','Ajouter <em>à votre voyage</em>',`Une envie de plus ? ${esc(a.n)} s'en occupe et vous confirme le prix.`)}<div class="adds">${ADD.filter(x=>!(x[3]&&t.opts[x[3]])).map(x=>{const asked=t.messages.some(m=>m.from==='client'&&m.text.startsWith('Demande d\'option : '+x[0]));return `<button class="add ${asked?'on':''}" data-add="${esc(x[0])}" ${asked?'disabled':''}><span class="ct-ic">${I(x[2],20)}</span><b>${x[0]}</b><small>${asked?`Demande envoyée à ${esc(a.n)}`:x[1]}</small><em>${asked?I('check',16,2):I('plus',16,1.8)}</em></button>`}).join('')}</div></section>`}`}
  if(tab==='prog'){const sold=A.paid(t)>=t.total,golf=t.days.filter(d=>d.g).length;
    return `<section class="blk">${H('Programme',`${S2(t.nights,'nuit')}, <em>${golf} parcours</em>`,`Du ${fmtDL(t.start)} au ${fmtDL(iso(addDays(parse(t.start),t.nights)))}. Les heures de départ sont réservées.`)}
     <div class="prg-a">${sold?`<button class="chipx" data-doc="carnet">${I('book',16)} Ouvrir le carnet</button><a class="chipx" href="${docURL(t,'carnet',1)}" target="_blank" rel="noopener">${I('dl',16)} Télécharger</a>`:`<span class="chipx off">${I('lock',15)} Carnet disponible après le solde</span>`}</div>
     <ol class="tl">${t.days.map((d,k)=>{const x=parse(d.d),last=k===t.days.length-1;return `<li class="${d.g?'g':''}"><div class="tl-d"><b class="tn">${x.getDate()}</b><small>${fmtDS(d.d).split(' ')[0]} ${MOS[x.getMonth()]}</small></div><span class="tl-n">${d.g?I('flag',14,1.6):k===0?I('plane',13,1.4):last?I('case',13,1.4):''}</span><div class="tl-c"><small>Jour ${k+1}${k===0?' · Arrivée':last?' · Retour':d.g?' · Golf':' · Libre'}</small><b>${esc(d.t)}</b>${k===0?`<span>${esc(t.hotel)}</span>`:''}</div>${d.tee?`<i class="tee tn">${I('clock',13,1.6)} ${esc(d.tee)}</i>`:''}</li>`}).join('')}</ol></section>`}
  if(tab==='docs'){const em=A.st().emails.filter(e=>e.clientId===me.id&&(!e.tripId||e.tripId===t.id)).slice(0,8),paid=A.paid(t),sold=paid>=t.total;
    const row=(k,ic,title,meta,ok)=>`<li class="dr ${ok?'':'lock'}"><span class="dr-ic">${I(ic,22,1.3)}</span><div><b>${title}</b><small>${meta}</small></div>${ok?`<div class="dr-a"><button class="dr-b" data-doc="${k}">${I('eye',16)}<span>Voir</span></button><a class="dr-b" href="${docURL(t,k,1)}" target="_blank" rel="noopener">${I('dl',16)}<span>Télécharger</span></a></div>`:`<span class="dr-l">${I('lock',15)}</span>`}</li>`;
    return `<section class="blk">${H('Documents','Vos <em>documents</em>','Consultez-les ici, ou téléchargez-les en PDF.')}<ul class="dl">
     ${row('devis','doc',`Devis ${esc(t.id.replace('AGE','DV'))}`,`${t.signed?'Signé le '+fmtD(t.signed.at.slice(0,10)):'En attente de signature'} · <span class="tn">${NB(t.total)}</span>`,1)}
     ${row('facture','receipt',`Facture ${esc(t.id.replace('AGE','FA'))}`,t.payments.length?(sold?'Acquittée':`<span class="tn">${NB(paid)}</span> réglés · solde à venir`):'Disponible après l\'acompte',t.payments.length)}
     ${row('carnet','book','Carnet de voyage',sold?'Horaires, adresses, contacts sur place':'Disponible après le solde',sold)}</ul></section>
     ${t.payments.length?`<section class="blk">${H('Règlements','Reçus de <em>paiement</em>')}<ul class="rc">${t.payments.map(x=>`<li><span class="dr-ic sm">${I('card',18,1.4)}</span><div><b>${x.kind==='acompte'?'Acompte':'Solde'}</b><small>${fmtD(x.at.slice(0,10))} · ${esc(x.method)}</small></div><b class="tn">${NB(x.amount)}</b></li>`).join('')}</ul></section>`:''}
     <section class="blk">${H('Emails','Emails <em>reçus</em>')}<ul class="dl">${em.map(e=>`<li class="dr mail"><span class="dr-ic">${I('mail',20,1.3)}</span><div><b>${esc((A.MAILS[e.kind]||['Message'])[0])}</b><small>${ago(e.at)}</small></div><div class="dr-a"><button class="dr-b" data-mail="${e.id}">${I('eye',16)}<span>Lire</span></button></div></li>`).join('')||'<li class="muted">Aucun email pour ce voyage.</li>'}</ul></section>`}
  /* messages */
  let lastDay='';const dayLbl=s=>{const d=iso(new Date(s)),td=iso(today()),y=iso(addDays(today(),-1));return d===td?'Aujourd\'hui':d===y?'Hier':fmtDL(d)};
  return `<section class="blk chatb"><div class="ch-h">${mono(a.n[0],'on')}<div><b>${esc(a.n)}</b><small><i class="dot"></i>En ligne · répond en général dans l'heure</small></div><a class="ch-tel" href="tel:+33478394820" aria-label="Appeler">${I('phone',18)}</a></div>
   <div class="chat" id="chat">${t.messages.length?t.messages.map(m=>{const d=dayLbl(m.at),sep=d!==lastDay?`<p class="ch-day"><span>${d}</span></p>`:'';lastDay=d;return sep+`<div class="msg ${m.from==='client'?'me':''}">${esc(m.text)}<small>${m.from==='client'?'Vous':esc((A.TEAM.find(x=>x.id===m.who)||a).n)} · ${hm(m.at)}</small></div>`}).join(''):`<div class="ch-empty">${mono(a.n[0])}<p>Posez votre question à ${esc(a.n)} : horaires, parcours, transferts, chambre, tout ce qui compte.</p></div>`}</div>
   <div class="qrs">${['Changer une heure de départ','Une question sur le paiement','Une demande pour l\'hôtel'].map(q=>`<button type="button" data-q="${q}">${q}</button>`).join('')}</div>
   <form class="cin" id="cin"><input id="cin-i" placeholder="Écrire à ${esc(a.n)}…" autocomplete="off" aria-label="Votre message"><button aria-label="Envoyer">${I('send',18,1.6)}</button></form></section>`}
function emptyHTML(){return `<div class="es-empty"><div class="ee-im"><img src="img/penina.webp" alt=""><img src="img/anahita.webp" alt=""><img src="img/kclub.webp" alt=""></div><p class="eyebrow">Votre premier voyage</p><h3>Le prochain départ <em>commence ici</em></h3><p class="muted">Composez-le en quelques réglages : votre devis arrive aussitôt, et votre conseiller l'affine avec vous.</p><div class="ee-a"><button class="btn" data-go="mesure">Composer mon voyage <i>${AR}</i></button><button class="btn g" data-go="offres">Voir les offres <i>${AR}</i></button></div></div>`}
function compteHTML(me){const since=new Date(me.since||Date.now());
  return `<section class="blk prof">${mono(me.first[0],'lg')}<div><p class="eyebrow">Membre depuis ${MOL[since.getMonth()]} ${since.getFullYear()}</p><h3>${esc(me.first)} <em>${esc(me.last)}</em></h3><p class="muted">${esc(me.email)}${me.phone?' · '+esc(me.phone):''}${me.city?' · '+esc(me.city):''}</p></div></section>
  <section class="blk">${H('Préférences','Votre <em>jeu</em>','Votre conseiller s\'en sert pour choisir vos parcours et vos heures de départ.')}<div class="pf" data-pf="level">${LEVELS.map(x=>`<button data-v="${x[1]}" aria-pressed="${me.level===x[1]}">${x[1]}</button>`).join('')}</div></section>
  <section class="blk">${H('Envies','Où rêvez-vous <em>de jouer ?</em>')}<div class="pf" data-pf="wishes">${WISH.map(x=>`<button data-v="${x[0]}" aria-pressed="${(me.wishes||[]).includes(x[0])}">${x[1]}</button>`).join('')}</div></section>
  <section class="blk">${H('Contact','Pour <em>vous joindre</em>')}<div class="pf" data-pf="contact">${CH.map(x=>`<button data-v="${x[0]}" aria-pressed="${(me.contact||'espace')===x[0]}">${I(x[2],16)} ${x[1]}</button>`).join('')}</div><div class="pf" data-pf="when">${WHEN.map(x=>`<button data-v="${x[0]}" aria-pressed="${(me.when||'matin')===x[0]}">${x[1]}</button>`).join('')}</div></section>
  <section class="blk acts">${standalone()?'':`<button class="ar" id="es-inst"><span class="ct-ic">${I('app',20)}</span><div><b>Ajouter à l'écran d'accueil</b><small>Votre espace, comme une application</small></div>${I('arrow',18)}</button>`}
   <button class="ar" id="es-onb"><span class="ct-ic">${I('star',20)}</span><div><b>Personnaliser mon espace</b><small>Revoir l'accueil et vos préférences</small></div>${I('arrow',18)}</button>
   <a class="ar" href="tel:+33478394820"><span class="ct-ic">${I('phone',20)}</span><div><b>Appeler l'agence</b><small class="tn">04 78 39 48 20</small></div>${I('arrow',18)}</a>
   <button class="ar out" id="es-out2"><span class="ct-ic">${I('out',20)}</span><div><b>Se déconnecter</b><small>Vos voyages restent dans votre espace</small></div>${I('arrow',18)}</button></section>`}
function sideHTML(me,t){const a=advOf(t);
  return `${me.confirmed?'':`<div class="note">${I('mail',22,1.3)}<b>Confirmez votre adresse</b><p>Un email vous attend pour activer votre compte.</p><button class="btn w" id="es-cf">Voir l'email <i>${AR}</i></button></div>`}
  ${me.onb?'':`<div class="note lt">${I('star',22,1.3)}<b>Votre espace, <em>à votre goût</em></b><p>Trois questions sur votre jeu et vos envies. Trente secondes.</p><button class="btn" id="es-onb2">Personnaliser <i>${AR}</i></button></div>`}
  <div class="adv"><div class="hd">${mono(a.n[0],'on lg2')}<div><small>Votre conseiller</small><b>${esc(a.n)}</b><span><i class="dot"></i>En ligne</span></div></div>
  <a class="tel2" href="tel:+33478394820"><span>${I('phone',18)}</span><div><small>Ligne directe</small><b class="tn">04 78 39 48 20</b></div></a>
  ${t&&t.callback?`<p class="cbk">${I('check',15,2)} Rappel demandé : ${esc(t.callback.slot.toLowerCase())}</p>`:t?`<button class="btn g" id="es-cb">Être rappelé <i>${AR}</i></button><div class="cb" id="es-cbs"><div class="cb-l">${['Ce matin','Cet après-midi','Demain matin','Demain après-midi'].map(x=>`<button data-slot="${x}">${x}</button>`).join('')}</div></div>`:''}
  ${t?`<button class="btn" data-tab="msg">Écrire à ${esc(a.n)} <i>${AR}</i></button>`:''}</div>
  ${t?`<div class="facts"><p class="eyebrow">En bref</p><dl><div><dt>Hôtel</dt><dd>${esc(t.hotel)}</dd></div><div><dt>Chambre</dt><dd>${t.room==='single'?'Individuelle':'Double ou twin'}</dd></div><div><dt>Voyageurs</dt><dd>${t.pax.g+(t.pax.n||0)}</dd></div><div><dt>Options</dt><dd>${A.OPTS.filter(o=>t.opts[o[0]]).map(o=>o[1]).join(', ')||'Aucune'}</dd></div><div class="tt"><dt>Total TTC</dt><dd class="tn">${NB(t.total)}</dd></div></dl></div>`:''}
  <button class="newt" data-go="mesure"><span>${I('plus',18,1.6)}</span><div><b>Préparer un autre voyage</b><small>Un devis en quelques réglages</small></div></button>`}
function render(){
  const me=A.me();if(!me){esp.dataset.tab='';esp.innerHTML=`<div class="es-top"><div class="es-w"><p class="eyebrow">Mon espace</p><h1>Connectez-<em>vous</em></h1></div></div>`;if(!au.classList.contains('on'))openAuth('in');return}
  const trips=A.tripsOf(me.id);if(!E.trip||!trips.find(t=>t.id===E.trip))E.trip=(trips.find(t=>t.status!=='termine')||trips[0]||{}).id;
  const t=E.trip?A.trip(E.trip):null,foc=document.activeElement&&document.activeElement.id,keep=$('#cin-i')?$('#cin-i').value:'';
  if(t&&E.tab==='msg')markRead(t);
  const un=t?unreadOf(t):0;esp.dataset.tab=E.tab;
  const nowL=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  const sw=trips.length>1?`<div class="tr" aria-label="Vos voyages">${trips.map(x=>`<button data-t="${x.id}" aria-pressed="${x.id===E.trip}"><img src="${esc(AGE.img(x.img))}" alt=""><span><b>${esc(A.DEST[x.dest].n)}</b><small>${fmtD(x.start)}</small></span></button>`).join('')}</div>`:'';
  const top=`<div class="apph"><img src="img/logo-w.png" alt="A Golfing Experience"><button class="apph-av" data-tab="compte" aria-label="Mon compte">${esc(ini(me))}</button></div>
   <div class="es-top"><div class="es-w"><div class="es-tl"><div><p class="eyebrow">Mon espace · <span class="cap">${nowL}</span></p><h1>Bonjour <em>${esc(me.first)}</em></h1></div><button class="out" id="es-out">${I('out',16)} Se déconnecter</button></div>${sw}</div></div>`;
  const tabsNav=`<nav class="seg" aria-label="Rubriques">${TABS.map(x=>`<button data-tab="${x[0]}" aria-pressed="${E.tab===x[0]}">${x[1]}${x[0]==='msg'&&un?`<sup>${un}</sup>`:''}</button>`).join('')}</nav>`;
  const bar=`<nav class="tabbar" aria-label="Navigation">${TABS.map(x=>`<button data-tab="${x[0]}" aria-pressed="${E.tab===x[0]}">${I(x[2],22,1.4)}<span>${x[1]}</span>${x[0]==='msg'&&un?`<sup>${un}</sup>`:''}</button>`).join('')}</nav>`;
  let hero='';
  if(t){const D=A.DEST[t.dest],days=Math.round((parse(t.start)-today())/864e5),nx=next(t),si=ST_ORDER.indexOf(t.status),end=iso(addDays(parse(t.start),t.nights));
    hero=`<article class="es-hero"><img src="${esc(AGE.img(t.img))}" alt=""><div class="es-ht"><span class="es-pill ${si<3?'w':''}">${esc(A.SL[t.status])}</span>${days>0?`<div class="es-cd"><b class="tn">${days}</b><span>jour${days>1?'s':''} avant<br>le départ</span></div>`:''}</div>
     <div class="es-hc"><p class="eyebrow">${esc(t.id)} · ${esc(D.n)}</p><h2>${esc(t.hotel)}</h2><p>${fmtD(t.start)} → ${fmtD(end)} · ${S2(t.nights,'nuit')} · ${S2(t.pax.g,'golfeur')}${t.pax.n?` et ${S2(t.pax.n,'accompagnant')}`:''}${t.pax.k?`, ${S2(t.pax.k,'enfant')}`:''}</p>
     <ol class="prog">${PROG.map(p=>{const i=ST_ORDER.indexOf(p[0]);return `<li class="${si>i?'on':si===i?'on cur':''}"><i></i><span>${p[1]}</span></li>`}).join('')}</ol></div></article>
     <div class="es-nx"><span class="ct-ic">${I(nx[3]?nx[3][1]==='carnet'?'book':nx[3][1]==='sign'?'edit':nx[3][1]==='avis'?'star':'card':'clock',20)}</span><div><small>${nx[0]}</small><b>${nx[1]}</b><span class="muted">${nx[2]}</span></div>${nx[3]?`<button class="btn" data-act="${nx[3][1]}">${nx[3][0]} <i>${AR}</i></button>`:''}</div>`}
  esp.innerHTML=top+`<div class="es-g"><div class="es-main">${hero}${tabsNav}<div class="pane" id="pane">${paneHTML(t,me)}</div></div><aside class="side">${sideHTML(me,t)}</aside></div>`+bar;
  wire(t);if($('#cin-i')){$('#cin-i').value=keep;if(foc==='cin-i')$('#cin-i').focus()}const ch=$('#chat');ch&&(ch.scrollTop=ch.scrollHeight);
}
function act(t,a){if(a==='sign')BK.resume(t,3,'acompte');else if(a==='acompte'||a==='solde')BK.resume(t,5,a);else if(a==='carnet')openDoc(t,'carnet');else if(a==='avis')sheet('Votre <em>avis</em>',`<form class="shf" id="av-f"><p class="muted">Comment s'est passé votre voyage à ${esc(t.hotel)} ?</p><div class="stars" id="av-s">${[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" aria-label="${n} sur 5">${I('star',26,1.3)}</button>`).join('')}</div><label class="fl"><textarea id="av-t" placeholder=" " rows="4"></textarea><span>Ce que vous avez aimé, ce que l'on peut mieux faire</span></label><button class="btn" type="submit">Envoyer mon avis <i>${AR}</i></button></form>`,c=>{let n=0;$('#av-s',c).onclick=e=>{const b=e.target.closest('button');if(!b)return;n=+b.dataset.n;$$('#av-s button',c).forEach(x=>x.classList.toggle('on',+x.dataset.n<=n))};$('#av-f',c).onsubmit=e=>{e.preventDefault();A.message(t.id,'client',`Mon avis : ${n?n+'/5. ':''}${$('#av-t',c).value.trim()}`.trim());closeSheet();toast('Merci, votre avis a bien été transmis.')}})}
function askAdd(t,title){const a=advOf(t),x=ADD.find(z=>z[0]===title),w=title.split(' ');
  sheet(`${esc(w.slice(0,-1).join(' '))} <em>${esc(w.slice(-1)[0])}</em>`,`<form class="shf" id="ad-f"><div class="shf-h"><span class="ct-ic">${I(x[2],22)}</span><p>${x[1]}. ${esc(a.n)} vous confirme la disponibilité et le prix par message.</p></div><label class="fl"><textarea id="ad-t" placeholder=" " rows="3"></textarea><span>Une précision ? (facultatif)</span></label><button class="btn" type="submit">Envoyer la demande à ${esc(a.n)} <i>${AR}</i></button></form>`,
   c=>{$('#ad-f',c).onsubmit=e=>{e.preventDefault();const note=$('#ad-t',c).value.trim();A.message(t.id,'client',`Demande d'option : ${title}.${note?' '+note:''}`);closeSheet();toast(`Demande envoyée à ${a.n}.`)}})}
function wire(t){
  const out=()=>{A.logout();ACC.paint();E.tab='voyage';E.trip=null;location.hash='top'};
  $('#es-out').onclick=out;
  esp.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.dataset.t){E.trip=b.dataset.t;render();anim();return}
    if(b.dataset.tab){const same=E.tab===b.dataset.tab;E.tab=b.dataset.tab;render();
      if(mob()){window.scrollTo(0,0);window.lenis&&lenis.scrollTo(0,{immediate:true})}else if(b.closest('.side'))$('#pane').scrollIntoView({behavior:'smooth',block:'start'});
      if(ON&&!same)G.fromTo('#pane>*',{opacity:0,y:18},{opacity:1,y:0,duration:.6,stagger:.05,ease:'expo.out'});return}
    if(b.dataset.go){location.hash=b.dataset.go;return}
    if(b.dataset.act)return act(t,b.dataset.act);
    if(b.dataset.doc)return openDoc(t,b.dataset.doc);
    if(b.dataset.mail)return openMail(A.st().emails.find(x=>x.id===b.dataset.mail));
    if(b.dataset.add)return askAdd(t,b.dataset.add);
    if(b.dataset.q){const i=$('#cin-i');i.value=b.dataset.q+' : ';i.focus();return}
    if(b.dataset.slot){A.callback(t.id,b.dataset.slot);toast(`C'est noté : ${b.dataset.slot.toLowerCase()}.`);return}
    if(b.closest('.pf')){const g=b.closest('.pf'),k=g.dataset.pf,me=A.me(),v=b.dataset.v;
      if(k==='wishes'){const w=[...(me.wishes||[])],i=w.indexOf(v);i<0?w.push(v):w.splice(i,1);me.wishes=w;b.setAttribute('aria-pressed',i<0)}else{me[k]=v;$$('button',g).forEach(x=>x.setAttribute('aria-pressed',x===b))}
      E.mute=1;A.save();E.mute=0;toast('Préférence enregistrée.');return}
    if(b.id==='es-cb'){$('#es-cbs').classList.add('on');b.remove();if(ON)G.from('#es-cbs button',{opacity:0,y:8,duration:.4,stagger:.04});return}
    if(b.id==='es-cf'){const me=A.me();openMail(A.st().emails.find(x=>x.clientId===me.id&&x.kind==='bienvenue'));return}
    if(b.id==='es-inst')return install();
    if(b.id==='es-onb'||b.id==='es-onb2'){WEL.play(A.me(),{start:1},()=>render());return}
    if(b.id==='es-out2')return out()};
  $$('[data-trv]',esp).forEach(i=>i.onchange=()=>{const tr=A.trip(t.id),arr=[...(tr.travellers||[])],v=i.value.trim();arr[+i.dataset.trv]=v;tr.travellers=arr;E.mute=1;A.save();E.mute=0;const m=i.closest('li').querySelector('.mono');if(m){m.classList.toggle('ghost',!v);m.querySelector('i').textContent=v?v[0].toUpperCase():String(+i.dataset.trv+1)}toast('Voyageur enregistré.')});
  const f=$('#cin');f&&(f.onsubmit=e=>{e.preventDefault();const v=$('#cin-i').value.trim();if(!v)return;$('#cin-i').value='';A.message(t.id,'client',v);const ms=$$('#chat .msg');ms.length&&ON&&G.from(ms[ms.length-1],{opacity:0,y:14,scale:.96,duration:.5,ease:'expo.out'})});
}
function anim(){if(!ON)return;G.from('.es-top .eyebrow,.es-top h1,.es-top .tr,.apph',{opacity:0,y:30,duration:1,stagger:.08,ease:'expo.out'});
  if($('.es-hero')){G.from('.es-hero',{clipPath:'inset(12% 6% 0% 6% round 4px)',opacity:0,duration:1.3,ease:'expo.out'});G.from('.es-hero>img',{scale:1.25,duration:2,ease:'expo.out'});G.from('.es-hc>*',{opacity:0,y:24,duration:1,stagger:.06,delay:.25,ease:'expo.out'});G.from('.prog li i',{scaleX:0,transformOrigin:'0 50%',duration:.9,stagger:.08,delay:.5,ease:'expo.out'})}
  G.from('.es-nx,.seg,.pane>*,.side>*',{opacity:0,y:40,duration:1,stagger:.06,delay:.15,ease:'expo.out'});if(mob())G.from('.tabbar',{yPercent:100,duration:.9,ease:'expo.out'})}
window.ESP={render};
A.on(()=>{ACC.paint();if(E.mute)return;if(document.body.classList.contains('v-esp')&&!bk.classList.contains('on')&&!wel.classList.contains('on'))render()});

/* ================= routes ================= */
function route(){const h=location.hash.slice(1);
  if(h==='studio'||h==='admin'){location.replace('admin.html');return}
  const v=h==='espace';document.body.classList.toggle('v-esp',v);
  if(v){window.scrollTo(0,0);window.lenis&&lenis.scrollTo(0,{immediate:true});render();anim()}
  window.ScrollTrigger&&ScrollTrigger.refresh()}
addEventListener('hashchange',route);
/* Lien direct vers l'espace client de démo : ?demo#espace (ou ?demo=claire) */
try{const q=new URLSearchParams(location.search);if(q.has('demo')){if(A.mode()!=='demo'){sessionStorage.setItem('age.demoLogin','1');history.replaceState(null,'','?demo#espace');A.setMode('demo')}else if((location.hash==='#espace'||q.get('demo')==='claire')&&!A.me()){sessionStorage.setItem('age.demoLogin','1')}}}catch(e){}
try{if(sessionStorage.getItem('age.demoLogin')){sessionStorage.removeItem('age.demoLogin');const r=A.login(DEMO_E,DEMO_P);if(r.ok){ACC.paint();if(location.hash==='#espace')route();else location.hash='espace';setTimeout(()=>toast(`Bonjour ${r.ok.first}, heureux de vous revoir.`),400)}}}catch(e){}
if(location.hash==='#espace'||location.hash==='#studio'||location.hash==='#admin')setTimeout(route,location.hash==='#espace'?50:0);
}
