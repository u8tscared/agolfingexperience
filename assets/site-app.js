/* réservation en ligne, comptes, onboarding et espace client */
{
const A=window.AGE,{esc,eur,fmtD,fmtDL,fmtDS,iso,parse,addDays,today,ago}=A.util;
const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)];
const G=window.gsap,RM=matchMedia('(prefers-reduced-motion:reduce)').matches,ON=!!G&&!RM;
const AR='<svg class="arrow" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 7h12M8 2l5 5-5 5"/></svg>';
const X='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3l10 10M13 3L3 13"/></svg>';
const CK='<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2.5 7.5l3 3 6-7"/></svg>';
const ini=c=>c?(c.first[0]+(c.group?'':c.last[0]||'')).toUpperCase():'';
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3600)};
A.injectDocCSS();
const scrim=document.createElement('div');scrim.className='scrim';document.body.appendChild(scrim);
const unscrim=()=>{if(!document.querySelector('#au.on,#dv.on'))scrim.classList.remove('on')};
const lock=on=>{document.documentElement.style.overflow=on?'hidden':'';window.lenis&&(on?lenis.stop():lenis.start())};
const add=html=>{const d=document.createElement('div');d.innerHTML=html.trim();const el=d.firstChild;document.body.appendChild(el);return el};

/* ================= visionneuse documents & emails ================= */
const dv=add(`<div class="ov" id="dv" role="dialog" aria-modal="true" aria-label="Document"><div class="dvh"><b id="dv-t"></b><button class="x" id="dv-x" aria-label="Fermer">${X}</button></div><div id="dv-c"></div></div>`);
function showDoc(title,html){$('#dv-t').textContent=title;$('#dv-c').innerHTML=html;dv.classList.add('on');scrim.classList.add('on');dv.scrollTop=0;lock(1);
  if(ON)G.fromTo('#dv-c',{y:60,opacity:0},{y:0,opacity:1,duration:.7,ease:'expo.out'})}
function closeDoc(){dv.classList.remove('on');unscrim();if(!$('.ov.on'))lock(0)}
$('#dv-x').onclick=closeDoc;
const openDoc=(t,kind)=>showDoc({devis:'Devis',facture:'Facture',carnet:'Carnet de voyage'}[kind]+' · '+t.id,A.doc(t,kind));
function openMail(e){const c=A.client(e.clientId),M=A.MAILS[e.kind];
  showDoc('Email reçu',`<div class="mail"><div class="mail-h"><b>${esc(M[0])}</b><span>De : A Golfing Experience &lt;bonjour@agolfingexperience.com&gt;</span><span>À : ${esc(c.email)} · ${ago(e.at)}</span></div><div class="mail-b">${A.emailHTML(e)}</div></div>`);
  const b=$('#dv-c .em-btn');b&&b.addEventListener('click',ev=>{ev.preventDefault();if(e.kind==='bienvenue'&&!c.confirmed){A.confirm(c.id);toast('Adresse confirmée. Bienvenue !')}closeDoc();if(location.hash!=='#espace')location.hash='espace'})}
window.DOCS={openDoc,openMail};

/* ================= connexion / création de compte ================= */
const au=add(`<div class="ov" id="au" role="dialog" aria-modal="true" aria-label="Mon compte"><div class="au">
 <div class="au-l"><img class="bg" src="img/couple.webp" alt=""><img class="lg" src="img/logo-w.png" alt="A Golfing Experience"><div><h3>Votre espace <em>golfeur</em></h3><ul><li>Vos devis signés en ligne</li><li>Vos paiements et factures</li><li>Votre programme, départ par départ</li><li>Votre conseiller, à portée de message</li></ul></div></div>
 <div class="au-r"><button class="x" id="au-x" aria-label="Fermer">${X}</button><div class="tabs" id="au-tb"><button aria-pressed="true" data-m="up">Créer un compte</button><button aria-pressed="false" data-m="in">Se connecter</button></div><div id="au-f"></div></div></div></div>`);
let auMode='up',auCb=null;
function auRender(){
  $$('#au-tb button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===auMode));
  $('#au-f').innerHTML=auMode==='up'?`<h2>Bienvenue <em>au club</em></h2><p class="muted">Un compte pour réserver, signer et suivre vos voyages.</p>
   <form id="au-up"><div class="row2"><label class="fld"><span>Prénom</span><input name="first" required autocomplete="given-name"></label><label class="fld"><span>Nom</span><input name="last" required autocomplete="family-name"></label></div>
   <label class="fld"><span>Email</span><input name="email" type="email" required autocomplete="email"></label>
   <div class="row2"><label class="fld"><span>Téléphone</span><input name="phone" autocomplete="tel"></label><label class="fld"><span>Mot de passe</span><input name="pw" type="password" required minlength="4" autocomplete="new-password"></label></div>
   <label class="chk"><input type="checkbox" required> <span>J'accepte les conditions générales et la politique de confidentialité.</span></label>
   <p class="err" id="au-e"></p><button class="btn" type="submit">Créer mon compte <i>${AR}</i></button></form>
   <button class="demo-b" id="au-demo" type="button">Remplir avec un profil de démonstration</button>`
  :`<h2>Bon retour <em>parmi nous</em></h2><p class="muted">Retrouvez vos voyages et vos documents.</p>
   <form id="au-in"><label class="fld"><span>Email</span><input name="email" type="email" required autocomplete="email"></label><label class="fld"><span>Mot de passe</span><input name="pw" type="password" required autocomplete="current-password"></label>
   <p class="err" id="au-e"></p><button class="btn" type="submit">Me connecter <i>${AR}</i></button></form>
   <button class="demo-b" id="au-demo" type="button">Utiliser le compte de démonstration</button>`;
  const f=$('#au-f form');
  f.addEventListener('submit',e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));
    const r=auMode==='up'?A.signup(d):A.login(d.email,d.pw);if(r.err){$('#au-e').textContent=r.err;if(ON)G.fromTo(f,{x:-8},{x:0,duration:.5,ease:'elastic.out(1,.3)'});return}
    closeAuth();ACC.paint();const cb=auCb;auCb=null;
    if(auMode==='up')WEL.play(r.ok,cb?{auto:1}:{},()=>cb?cb():(location.hash='espace'));
    else{toast(`Bonjour ${r.ok.first} !`);cb?cb():location.hash='espace'}});
  $('#au-demo').onclick=()=>{if(auMode==='in'){f.email.value='claire.martin@exemple.fr';f.pw.value='golf2027'}else{const n=Math.floor(Math.random()*900+100);f.first.value='Sophie';f.last.value='Laurent';f.email.value=`sophie.laurent${n}@exemple.fr`;f.phone.value='06 42 18 73 20';f.pw.value='golf2027';f.querySelector('[type=checkbox]').checked=true}};
  if(ON)G.from('#au-f>*',{opacity:0,y:16,duration:.6,stagger:.04,ease:'expo.out'});
}
$('#au-tb').onclick=e=>{const b=e.target.closest('button');if(b){auMode=b.dataset.m;auRender()}};
function openAuth(mode='up',cb=null){auMode=mode;auCb=cb;auRender();au.classList.add('on');scrim.classList.add('on');lock(1);if(ON)G.fromTo('.au',{y:50,opacity:0,scale:.97},{y:0,opacity:1,scale:1,duration:.8,ease:'expo.out'})}
function closeAuth(){au.classList.remove('on');unscrim();if(!$('.ov.on'))lock(0)}
$('#au-x').onclick=()=>{auCb=null;closeAuth()};
scrim.onclick=()=>{if(au.classList.contains('on'))closeAuth();else if(dv.classList.contains('on'))closeDoc()};
addEventListener('keydown',e=>{if(e.key==='Escape'){if(dv.classList.contains('on'))closeDoc();else if(au.classList.contains('on'))closeAuth()}});
window.ACC={open:openAuth,paint(){const me=A.me();$('#acc-av').textContent=ini(me);$('#acc-t').textContent=me?'Mon espace':'Se connecter'}};
ACC.paint();
$('#acc').onclick=()=>A.me()?location.hash='espace':openAuth('in');

/* ================= onboarding animé ================= */
const wel=add(`<div class="ov" id="wel" aria-live="polite"><i class="ring"></i><i class="ring"></i><i class="ring"></i><div class="wc" id="wel-c"></div></div>`);
const WEL={play(c,o,done){
  wel.innerHTML=`<i class="ring"></i><i class="ring"></i><i class="ring"></i><div class="wc"><p class="wk">Votre compte est créé</p><h2><span class="ln"><span>Bienvenue,</span></span><span class="ln"><span><em>${esc(c.first)}.</em></span></span></h2><p class="wp">Un email de confirmation vient de partir à ${esc(c.email)}.</p>
  ${o.auto?'':`<div class="wq"><p>Quel golfeur êtes-vous ?</p><div class="chips" id="wel-q">${['Je débute','Index 36 à 20','Index 20 à 10','Index sous 10'].map(x=>`<button class="chip" aria-pressed="false">${x}</button>`).join('')}</div></div>
  <div class="wcards"><div><b>Vos voyages</b><span>Programme, départs et transferts</span></div><div><b>Vos documents</b><span>Devis, factures et carnet</span></div><div><b>Votre conseiller</b><span>Un message, et il vous répond</span></div></div>
  <button class="btn w" id="wel-go">Découvrir mon espace <i>${AR}</i></button>`}</div>`;
  wel.classList.add('on');lock(1);
  const end=()=>{const f=()=>{wel.classList.remove('on');lock(0);done&&done()};ON?G.to(wel,{yPercent:-100,duration:.9,ease:'expo.inOut',onComplete(){G.set(wel,{yPercent:0});f()}}):f()};
  if(ON){const tl=G.timeline({defaults:{ease:'expo.out'}});G.set(wel,{yPercent:0});
    tl.fromTo(wel,{clipPath:'circle(0% at 50% 50%)'},{clipPath:'circle(75% at 50% 50%)',duration:1.1,ease:'expo.inOut'})
      .from('#wel .ring',{scale:.2,opacity:0,duration:1.6,stagger:.1},'-=.7')
      .from('#wel .wk',{opacity:0,y:14,duration:.8},'-=1.3')
      .from('#wel h2 .ln>span',{yPercent:115,duration:1.2,stagger:.12},'-=1.1')
      .from('#wel .wp',{opacity:0,y:14,duration:.8},'-=.8')
      .from(['#wel .wq','#wel .wcards>div','#wel-go'],{opacity:0,y:30,duration:.9,stagger:.08},'-=.5')}
  if(o.auto)setTimeout(end,ON?2900:900);
  else{$('#wel-q').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;$$('#wel-q .chip').forEach(x=>x.setAttribute('aria-pressed',x===b));c.level=b.textContent;A.save()};$('#wel-go').onclick=end}
}};

/* ================= réservation en ligne ================= */
const STEPS=['Votre voyage','Options','Vos coordonnées','Votre devis','Signature','Paiement','Confirmé'];
const bk=add(`<div class="ov" id="bk" role="dialog" aria-modal="true" aria-label="Réserver">
 <div class="bk-l"><img id="bk-img" src="img/penina.webp" alt=""><div class="bk-lc"><small>Votre voyage</small><h3 id="bk-h"></h3><p id="bk-d"></p><div class="bk-tot"><div><small>Estimation TTC</small><br><b id="bk-p">0 €</b></div><span id="bk-pp"></span></div></div></div>
 <div class="bk-r"><div class="bk-h"><div class="bk-st" id="bk-st">${STEPS.slice(0,6).map(()=>'<i></i>').join('')}</div><span class="bk-sl" id="bk-sl"></span><button class="x" id="bk-x" aria-label="Fermer">${X}</button></div>
 <div class="bk-b" id="bk-b"></div>
 <div class="bk-f"><button class="bk-back" id="bk-bk" type="button">Retour</button><div class="bk-m"><small>Estimation TTC</small><b id="bk-pm">0 €</b></div><button class="btn" id="bk-nx" type="button"><span>Continuer</span> <i>${AR}</i></button></div></div></div>`);
let B=null;
const startDef=()=>{let d=addDays(today(),45);while(d.getDay()!==6)d=addDays(d,1);return iso(d)};
function price(){const q=A.quote(B.cfg);const set=(el,v)=>{const o={v:+(el.dataset.v||0)};el.dataset.v=v;ON?G.to(o,{v,duration:.6,ease:'power2.out',onUpdate(){el.textContent=eur(Math.round(o.v/5)*5)}}):el.textContent=eur(v)};
  set($('#bk-p'),q.total);set($('#bk-pm'),q.total);$('#bk-pp').textContent=`soit ${eur(q.pp)} par voyageur`;return q}
function head(){const D=A.DEST[B.cfg.dest];$('#bk-h').textContent=B.cfg.hotel;$('#bk-d').textContent=`${D.n} · ${B.cfg.nights} nuits · ${B.cfg.tours} parcours · départ le ${fmtD(B.start)}`;const im=$('#bk-img');if(!im.src.endsWith(B.cfg.img+'.webp'))im.src=`img/${B.cfg.img}.webp`}
function stepper(k,v,lbl){return `<div class="stp"><button type="button" data-s="${k}" data-d="-1" aria-label="Moins">−</button><output>${lbl}</output><button type="button" data-s="${k}" data-d="1" aria-label="Plus">+</button></div>`}
const R={
 0(){const c=B.cfg;return `<div><h2>Votre <em>voyage</em></h2><p class="lead">Tout est modifiable, et le prix suit en direct.</p><div class="grid2">
  <div class="tile"><h5>Départ</h5><input type="date" id="bk-date" value="${B.start}" min="${iso(addDays(today(),10))}"></div>
  <div class="tile"><h5>Durée</h5>${stepper('nights',c.nights,c.nights+' nuits')}</div>
  <div class="tile"><h5>Golfeurs</h5>${stepper('g',c.pax.g,c.pax.g+' golfeur'+(c.pax.g>1?'s':''))}</div>
  <div class="tile"><h5>Accompagnants</h5>${stepper('n',c.pax.n,c.pax.n?c.pax.n+' non-golfeur'+(c.pax.n>1?'s':''):'Aucun')}</div>
  <div class="tile"><h5>Parcours</h5>${stepper('tours',c.tours,c.tours+' parcours')}</div>
  <div class="tile"><h5>Chambre</h5><div class="chips" data-k="room"><button class="chip" data-v="double" aria-pressed="${c.room!=='single'}">Double ou twin</button><button class="chip" data-v="single" aria-pressed="${c.room==='single'}">Individuelle</button></div></div>
 </div></div>`},
 1(){const o=B.cfg.opts,D=A.DEST[B.cfg.dest];return `<div><h2>Vos <em>options</em></h2><p class="lead">On s'occupe de tout, ou seulement de ce que vous voulez.</p>${A.OPTS.map(x=>{const inc=x[0]==='flights'&&D.vol;return `<button class="opt" data-o="${x[0]}" aria-pressed="${!!(o[x[0]]||inc)}" ${inc?'disabled':''}><span class="ck">${CK}</span><div><b>${x[1]}</b><span>${x[2]}</span></div><em>${inc?'Inclus':x[4]==='pct'?'4,5 %':x[4]==='cart'?x[3]+' € / parcours':x[3]+' € / pers.'}</em></button>`}).join('')}</div>`},
 2(){const me=A.me();return me?`<div><h2>C'est bien <em>vous ?</em></h2><p class="lead">Votre devis sera enregistré dans votre espace.</p><div class="who"><span class="av">${ini(me)}</span><div><b style="color:var(--navy)">${esc(me.first)} ${esc(me.last)}</b><br><span class="muted">${esc(me.email)}</span></div></div><p style="margin-top:16px"><button class="lnk" id="bk-sw" type="button">Ce n'est pas moi</button></p></div>`
  :`<div><h2>Créons votre <em>espace</em></h2><p class="lead">Pour recevoir votre devis, le signer en ligne et suivre votre voyage.</p><div class="who"><div><b style="color:var(--navy)">Un compte en 20 secondes</b><br><span class="muted">Vos documents, paiements et messages, au même endroit.</span></div></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px"><button class="btn" id="bk-up" type="button">Créer mon compte <i>${AR}</i></button><button class="btn g" id="bk-in" type="button">J'ai déjà un compte <i>${AR}</i></button></div></div>`},
 3(){const t=A.trip(B.tripId);return `<div><h2>Votre <em>devis</em></h2><p class="lead">Il est aussi dans votre espace, et votre conseiller l'a reçu.</p><div class="docwrap">${A.doc(t,'devis')}</div><p style="margin-top:18px"><button class="lnk" id="bk-cb" type="button">Je préfère en parler d'abord avec un conseiller</button></p></div>`},
 4(){const me=A.me();return `<div><h2>Signez <em>en ligne</em></h2><p class="lead">Avec le doigt, la souris, ou simplement votre nom.</p><div class="pad"><canvas id="bk-pad"></canvas><span></span><small>Signez ici</small><button type="button" id="bk-clr">Effacer</button></div>
  <label class="fld"><span>Nom du signataire</span><input id="bk-sn" value="${esc(me.first+' '+me.last)}"></label>
  <label class="chk"><input type="checkbox" id="bk-cg"> <span>J'ai lu et j'accepte le devis ${esc(B.tripId.replace('AGE','DV'))} et les conditions particulières de vente.</span></label></div>`},
 5(){const t=A.trip(B.tripId),kind=B.kind,amt=kind==='acompte'?Math.round(t.total*.3):t.total-A.paid(t);B.amt=amt;
  return `<div><h2>${kind==='acompte'?'Réglez l\'<em>acompte</em>':'Réglez le <em>solde</em>'}</h2><p class="lead">${kind==='acompte'?'30 % pour bloquer l\'hôtel et vos départs. Le solde est à régler 30 jours avant le départ.':'Votre carnet de voyage sera disponible juste après.'}</p>
  <div class="tabs" id="bk-pm2"><button aria-pressed="true" type="button">Carte bancaire</button><button aria-pressed="false" type="button">Virement</button></div>
  <div id="bk-pmc"><div class="card"><img src="img/logo-w.png" alt=""><code>4242 4242 4242 4242</code><div><span>${esc(A.me().first+' '+A.me().last)}</span><span>12/29</span></div></div><p class="demo">Mode démonstration : carte de test, aucun débit réel</p></div>
  <div class="paybox"><div><small class="muted">${kind==='acompte'?'Acompte de 30 %':'Solde'} · ${esc(t.id)}</small><br><b>${eur(amt)}</b></div><span class="muted">Paiement sécurisé 3-D Secure</span></div></div>`},
 6(){const t=A.trip(B.tripId),me=A.me();return `<div class="done"><div><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="52" fill="none" stroke="#dfe9fb" stroke-width="3"/><circle id="dn-c" cx="55" cy="55" r="52" fill="none" stroke="#042662" stroke-width="3" stroke-linecap="round" transform="rotate(-90 55 55)"/><path id="dn-p" d="M35 57l13 13 27-29" fill="none" stroke="#042662" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <h2>${B.kind==='solde'?'Tout est <em>réglé</em>':B.kind==='rappel'?'C\'est <em>noté</em>':'C\'est <em>réservé</em>'}, ${esc(me.first)}.</h2>
  <p>${B.kind==='rappel'?'Votre conseiller vous rappelle très vite. Votre devis vous attend dans votre espace.':B.kind==='solde'?'Votre carnet de voyage est disponible dans votre espace. Il ne reste qu\'à préparer vos clubs.':'Vos départs et votre hôtel sont bloqués. Un email de confirmation vient de partir.'}</p>
  <div class="tick"><div><small>Référence</small><b>${esc(t.id)}</b></div><div><small>Départ</small><b>${fmtD(t.start)}</b></div><div><small>${B.kind==='rappel'?'Total estimé':'Réglé'}</small><b>${eur(B.kind==='rappel'?t.total:B.amt)}</b></div></div>
  <div class="acts"><button class="btn" id="dn-go" type="button">Voir mon voyage <i>${AR}</i></button><button class="btn g" id="dn-mail" type="button">Voir l'email reçu <i>${AR}</i></button></div></div></div>`}};
const NX=['Choisir mes options','Continuer','Voir mon devis','Signer le devis','Valider ma signature','Payer','Fermer'];
function go(n,dir=1){B.step=n;$$('#bk-st i').forEach((e,k)=>e.classList.toggle('on',k<=n));$('#bk-sl').textContent=`${Math.min(n+1,6)} / 6 · ${STEPS[n]}`;
  const b=$('#bk-b');b.innerHTML=R[n]();b.scrollTop=0;head();price();
  const nx=$('#bk-nx');nx.querySelector('span').textContent=n===5?`Payer ${eur(B.amt)}`:NX[n];nx.disabled=n===2&&!A.me();nx.style.display=n===6?'none':'';
  $('#bk-bk').style.visibility=n>0&&n<4&&!B.locked?'visible':'hidden';
  bind(n);if(ON)G.fromTo('#bk-b>div>*',{opacity:0,x:40*dir},{opacity:1,x:0,duration:.7,stagger:.05,ease:'expo.out'});
  if(n===6&&ON){const c=$('#dn-c'),L=2*Math.PI*52,p=$('#dn-p'),pl=p.getTotalLength();G.fromTo(c,{strokeDasharray:L,strokeDashoffset:L},{strokeDashoffset:0,duration:1,ease:'expo.inOut'});G.fromTo(p,{strokeDasharray:pl,strokeDashoffset:pl},{strokeDashoffset:0,duration:.6,delay:.7,ease:'power3.out'});G.from('.done svg',{scale:.6,duration:1.2,ease:'elastic.out(1,.5)'})}
}
function bind(n){
  const c=B.cfg;
  if(n===0){$('#bk-date').onchange=e=>{if(e.target.value)B.start=e.target.value;head()};
    $('#bk-b').onclick=e=>{const s=e.target.closest('[data-s]'),ch=e.target.closest('.chip');
      if(s){const d=+s.dataset.d,k=s.dataset.s;if(k==='nights'){c.nights=Math.max(2,Math.min(14,c.nights+d));c.tours=Math.min(c.tours,c.nights)}if(k==='tours')c.tours=Math.max(1,Math.min(c.nights,c.tours+d));if(k==='g')c.pax.g=Math.max(1,Math.min(40,c.pax.g+d));if(k==='n')c.pax.n=Math.max(0,Math.min(20,c.pax.n+d));const y=$('#bk-b').scrollTop;go(0,0);$('#bk-b').scrollTop=y}
      if(ch){c.room=ch.dataset.v;$$('[data-k=room] .chip').forEach(x=>x.setAttribute('aria-pressed',x===ch));price()}}}
  else $('#bk-b').onclick=null;
  if(n===1)$$('.opt').forEach(b=>b.onclick=()=>{const k=b.dataset.o;c.opts[k]=c.opts[k]?0:1;b.setAttribute('aria-pressed',!!c.opts[k]);if(ON)G.fromTo(b.querySelector('.ck'),{scale:.6},{scale:1,duration:.5,ease:'back.out(3)'});price()});
  if(n===2){const r=()=>go(2,0);$('#bk-up')&&($('#bk-up').onclick=()=>openAuth('up',r));$('#bk-in')&&($('#bk-in').onclick=()=>openAuth('in',r));$('#bk-sw')&&($('#bk-sw').onclick=()=>{A.logout();ACC.paint();go(2,0)})}
  if(n===3)$('#bk-cb').onclick=()=>{A.setStatus(B.tripId,'demande');A.callback(B.tripId,'Dès que possible');B.kind='rappel';B.locked=1;go(6)};
  if(n===4){const cv=$('#bk-pad'),ctx=cv.getContext('2d');const fit=()=>{const r=cv.getBoundingClientRect(),d=devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;ctx.scale(d,d);ctx.lineWidth=2.4;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#042662'};fit();B.ink=0;
    let dn=0,lx,ly;const P=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    cv.onpointerdown=e=>{dn=1;[lx,ly]=P(e);cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(!dn)return;const [x,y]=P(e);ctx.beginPath();ctx.moveTo(lx,ly);ctx.quadraticCurveTo(lx,ly,(x+lx)/2,(y+ly)/2);ctx.lineTo(x,y);ctx.stroke();lx=x;ly=y;B.ink++};cv.onpointerup=()=>dn=0;
    $('#bk-clr').onclick=()=>{ctx.clearRect(0,0,cv.width,cv.height);B.ink=0}}
  if(n===5)$('#bk-pm2').onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#bk-pm2 button').forEach(x=>x.setAttribute('aria-pressed',x===b));B.method=b.textContent;$('#bk-pmc').innerHTML=b.textContent==='Virement'?`<div class="tile" style="margin-top:24px"><h5>Virement bancaire</h5><p class="muted">Les coordonnées bancaires de l'agence s'affichent ici, avec la référence ${esc(B.tripId)} à indiquer. Votre conseiller valide la réception.</p></div><p class="demo">Mode démonstration</p>`:`<div class="card"><img src="img/logo-w.png" alt=""><code>4242 4242 4242 4242</code><div><span>${esc(A.me().first+' '+A.me().last)}</span><span>12/29</span></div></div><p class="demo">Mode démonstration : carte de test, aucun débit réel</p>`};
  if(n===6){$('#dn-go').onclick=()=>{close();location.hash='espace';ESP.render()};$('#dn-mail').onclick=()=>{const e=A.st().emails.find(x=>x.tripId===B.tripId);e&&openMail(e)}}
}
$('#bk-nx').onclick=()=>{const n=B.step,c=B.cfg;
  if(n===0||n===1)return go(n+1);
  if(n===2){if(!A.me())return;if(!B.tripId){const t=A.book(JSON.parse(JSON.stringify(c)),B.start,'devis');B.tripId=t.id}return go(3)}
  if(n===3)return go(4);
  if(n===4){if(!$('#bk-cg').checked){toast('Cochez la case pour accepter le devis.');return}const nm=$('#bk-sn').value.trim();if(!nm&&!B.ink){toast('Signez ou indiquez votre nom.');return}A.sign(B.tripId,nm||'Signature manuscrite');B.kind='acompte';B.locked=1;return go(5)}
  if(n===5){const b=$('#bk-nx');b.innerHTML='<span>Paiement en cours</span> <i style="background:none"><span class="spin"></span></i>';b.disabled=true;
    setTimeout(()=>{A.pay(B.tripId,B.kind,B.method||'Carte bancaire');b.innerHTML=`<span></span> <i>${AR}</i>`;b.disabled=false;go(6)},1500);return}
  close()};
$('#bk-bk').onclick=()=>B.step>0&&go(B.step-1,-1);
function open(cfg){B={cfg:{...cfg,pax:{...cfg.pax},opts:{...cfg.opts},room:'double'},start:startDef(),step:0,tripId:null,kind:'acompte'};show();go(0)}
function resume(t,step,kind){B={cfg:t,start:t.start,step,tripId:t.id,kind,locked:1};show();go(step)}
function show(){bk.classList.add('on');lock(1);if(ON){G.fromTo('.bk-l',{xPercent:-100},{xPercent:0,duration:1,ease:'expo.inOut'});G.fromTo('.bk-r',{opacity:0,x:60},{opacity:1,x:0,duration:1,delay:.2,ease:'expo.out'});G.fromTo('#bk-img',{scale:1.3},{scale:1,duration:1.6,ease:'expo.out'})}}
function close(){const f=()=>{bk.classList.remove('on');unscrim();lock(0);if(location.hash==='#espace')ESP.render()};ON?G.to('#bk',{opacity:0,duration:.35,onComplete(){G.set('#bk',{opacity:1});f()}}):f()}
$('#bk-x').onclick=close;
window.BK={open,resume};

/* ================= espace client ================= */
const esp=document.createElement('section');esp.id='esp';esp.setAttribute('aria-label','Mon espace');$('main').after(esp);
let E={tab:'prog',trip:null};
const ST_ORDER=['demande','devis','signe','acompte','solde','voyage','termine'];
const PROG=[['signe','Signé'],['acompte','Acompte'],['solde','Soldé'],['voyage','Départ'],['termine','Retour']];
function next(t){const due=A.dueDate(t),rest=t.total-A.paid(t);
  return{demande:['Votre demande','Votre conseiller prépare votre proposition',t.callback?`Rappel prévu : ${t.callback.slot.toLowerCase()}`:'',null],
   devis:['À faire','Signez votre devis en ligne',`Valable 7 jours · ${eur(t.total)}`,['Voir et signer','sign']],
   signe:['À faire','Réglez l\'acompte pour tout bloquer',`${eur(Math.round(t.total*.3))}, soit 30 %`,['Payer l\'acompte','acompte']],
   acompte:['Prochaine étape',`Solde de ${eur(rest)} avant le ${fmtD(due)}`,'Payable en un clic, par carte ou virement',['Régler le solde','solde']],
   solde:['Tout est prêt','Votre carnet de voyage est disponible','Horaires, adresses et contacts sur place',['Ouvrir le carnet','carnet']],
   voyage:['Bon voyage !','Votre conseiller est joignable 7j/7','04 78 39 48 20',null],
   termine:['Merci !','Comment s\'est passé votre voyage ?','Deux minutes pour nous le dire',['Donner mon avis','avis']]}[t.status]}
function paneHTML(t){const me=A.me();
  if(E.tab==='prog')return `<h3>Votre <em>programme</em></h3><p class="muted">${t.nights} nuits, ${t.days.filter(d=>d.g).length} parcours. Les horaires de départ sont réservés.</p><ul class="tl">${t.days.map((d,k)=>{const dd=parse(d.d);return `<li class="${d.g?'g':''}"><span class="dot">${dd.getDate()}<br>${['janv','févr','mars','avr','mai','juin','juil','août','sept','oct','nov','déc'][dd.getMonth()]}</span><div><b>${esc(d.t)}</b><span>${fmtDS(d.d)}${k===0?' · '+esc(t.hotel):''}</span></div>${d.tee?`<i>Départ ${d.tee}</i>`:''}</li>`}).join('')}</ul>`;
  if(E.tab==='docs'){const em=A.st().emails.filter(e=>e.clientId===me.id).slice(0,6);const soldé=A.paid(t)>=t.total;
    return `<h3>Vos <em>documents</em></h3><div class="dl">
    <button class="dr" data-doc="devis"><span class="ic">DEVIS</span><div><b>Devis ${esc(t.id.replace('AGE','DV'))}</b><span>${t.signed?'Signé le '+fmtD(t.signed.at.slice(0,10)):'En attente de signature'} · ${eur(t.total)}</span></div>${AR}</button>
    <button class="dr ${t.payments.length?'':'lock'}" data-doc="facture"><span class="ic">FACT.</span><div><b>Facture ${esc(t.id.replace('AGE','FA'))}</b><span>${t.payments.length?(soldé?'Acquittée':'Acompte réglé, solde à venir'):'Disponible après l\'acompte'}</span></div>${AR}</button>
    <button class="dr ${soldé?'':'lock'}" data-doc="carnet"><span class="ic">CARNET</span><div><b>Carnet de voyage</b><span>${soldé?'Horaires, adresses, contacts sur place':'Disponible après le solde'}</span></div>${AR}</button></div>
    <h3 style="margin-top:26px;font-size:22px">Emails reçus</h3><div class="dl">${em.map(e=>`<button class="dr" data-mail="${e.id}"><span class="ic">EMAIL</span><div><b>${esc(A.MAILS[e.kind][0])}</b><span>${ago(e.at)}</span></div>${AR}</button>`).join('')}</div>`}
  if(E.tab==='pay'){const p=A.paid(t),rest=t.total-p;return `<h3>Vos <em>paiements</em></h3><div class="bar2"><i style="width:${Math.round(p/t.total*100)}%"></i></div><p class="muted">${eur(p)} réglés sur ${eur(t.total)}</p>
    ${t.payments.map(x=>`<div class="pm"><div><b>${x.kind==='acompte'?'Acompte':'Solde'}</b><br><span>${fmtD(x.at.slice(0,10))} · ${esc(x.method)}</span></div><b>${eur(x.amount)}</b></div>`).join('')}
    ${rest>0?`<div class="pm"><div><b>${t.payments.length?'Solde':'Acompte'} à venir</b><br><span>${t.payments.length?'Avant le '+fmtD(A.dueDate(t)):'À la signature'}</span></div><b>${eur(t.payments.length?rest:Math.round(t.total*.3))}</b></div>${t.status==='devis'||t.status==='demande'?'':`<button class="btn" data-act="${t.payments.length?'solde':'acompte'}" style="margin-top:12px">Payer maintenant <i>${AR}</i></button>`}`:`<p class="doc-st" style="margin-top:14px">✓ Voyage entièrement réglé</p>`}`}
  const adv=A.TEAM.find(x=>x.id===t.advisor);
  return `<h3>Vos <em>messages</em></h3><p class="muted">${adv.n} vous répond en général dans l'heure, du lundi au samedi.</p><div class="chat" id="chat">${t.messages.length?t.messages.map(m=>`<div class="msg ${m.from==='client'?'me':''}">${esc(m.text)}<small>${m.from==='client'?'Vous':esc((A.TEAM.find(x=>x.id===m.who)||adv).n)} · ${ago(m.at)}</small></div>`).join(''):`<p class="muted empty">Posez votre question à ${adv.n}, il est là pour ça.</p>`}</div>
  <form class="cin" id="cin"><input id="cin-i" placeholder="Écrire à ${adv.n}…" autocomplete="off" aria-label="Votre message"><button aria-label="Envoyer">${AR}</button></form>`}
function render(){
  const me=A.me();if(!me){esp.innerHTML=`<div class="es-top"><div class="es-w"><p class="eyebrow">Mon espace</p><h1>Connectez-<em>vous</em></h1></div></div>`;openAuth('in');return}
  const trips=A.tripsOf(me.id);if(!E.trip||!trips.find(t=>t.id===E.trip))E.trip=(trips.find(t=>t.status!=='termine')||trips[0]||{}).id;
  const t=A.trip(E.trip);const keep=$('#cin-i')?$('#cin-i').value:'';
  const top=`<div class="es-top"><div class="es-w"><button class="out" id="es-out">Se déconnecter</button><p class="eyebrow">Mon espace</p><h1>Bonjour <em>${esc(me.first)}</em></h1>${trips.length>1?`<div class="tr">${trips.map(x=>`<button class="chip" data-t="${x.id}" aria-pressed="${x.id===E.trip}">${esc(A.DEST[x.dest].n)} · ${fmtD(x.start)}</button>`).join('')}</div>`:''}</div></div>`;
  if(!t){esp.innerHTML=top+`<div class="es-g"><div class="pane empty"><h3>Votre premier <em>voyage</em> vous attend</h3><p class="muted">Composez-le en quelques clics, votre devis arrive aussitôt.</p><button class="btn" id="es-new" style="margin-top:20px">Composer un voyage <i>${AR}</i></button></div><aside class="side">${sideHTML(me,null)}</aside></div>`;wire(null);return}
  const D=A.DEST[t.dest],days=Math.round((parse(t.start)-today())/864e5),nx=next(t),si=ST_ORDER.indexOf(t.status);
  const unread=t.messages.filter(m=>m.from==='agence').length;
  esp.innerHTML=top+`<div class="es-g"><div>
   <article class="es-hero"><img src="img/${t.img}.webp" alt=""><span class="es-pill ${si<3?'w':''}">${esc(A.SL[t.status])}</span>${days>0?`<div class="es-cd"><b>J-${days}</b><span>avant le départ</span></div>`:''}
   <div class="es-hc"><p class="eyebrow">${esc(t.id)}</p><h2>${esc(t.hotel)}</h2><p>${esc(D.n)} · du ${fmtD(t.start)} au ${fmtD(iso(addDays(parse(t.start),t.nights)))} · ${t.pax.g} golfeur${t.pax.g>1?'s':''}${t.pax.n?` et ${t.pax.n} accompagnant${t.pax.n>1?'s':''}`:''}</p>
   <div class="prog">${PROG.map(p=>`<div class="${si>=ST_ORDER.indexOf(p[0])?'on':''}">${p[1]}</div>`).join('')}</div></div></article>
   <div class="es-nx"><div><small>${nx[0]}</small><b>${nx[1]}</b><br><span class="muted">${nx[2]}</span></div>${nx[3]?`<button class="btn" data-act="${nx[3][1]}">${nx[3][0]} <i>${AR}</i></button>`:''}</div>
   <nav class="seg" aria-label="Rubriques">${[['prog','Programme'],['docs','Documents'],['pay','Paiements'],['msg','Messages']].map(x=>`<button data-tab="${x[0]}" aria-pressed="${E.tab===x[0]}">${x[1]}${x[0]==='msg'&&unread?`<sup>${unread}</sup>`:''}</button>`).join('')}</nav>
   <div class="pane" id="pane">${paneHTML(t)}</div></div><aside class="side">${sideHTML(me,t)}</aside></div>`;
  wire(t);if($('#cin-i'))$('#cin-i').value=keep;const ch=$('#chat');ch&&(ch.scrollTop=ch.scrollHeight);
}
function sideHTML(me,t){const adv=A.TEAM.find(x=>x.id===(t?t.advisor:'stephane'));
  return `${me.confirmed?'':`<div class="note"><b>Confirmez votre adresse</b><p>Un email vous attend pour activer votre compte.</p><button class="btn w" id="es-cf">Voir l'email <i>${AR}</i></button></div>`}
  <div class="adv"><div class="hd"><span class="av" style="background:${adv.c}">${adv.n[0]}</span><div><b>${adv.n}</b><span>${adv.r}</span></div></div>
  <div class="tel2"><small>Votre ligne directe</small>04 78 39 48 20</div>
  ${t&&t.callback?`<p class="doc-st" style="margin-top:12px">✓ Rappel demandé : ${esc(t.callback.slot.toLowerCase())}</p>`:`<button class="btn g" id="es-cb">Être rappelé <i>${AR}</i></button><div class="cb" id="es-cbs"><div class="chips">${['Ce matin','Cet après-midi','Demain matin','Demain après-midi'].map(x=>`<button class="chip" data-slot="${x}" aria-pressed="false">${x}</button>`).join('')}</div></div>`}
  <button class="btn" data-tab="msg" style="margin-top:10px">Écrire à ${adv.n} <i>${AR}</i></button></div>
  ${t?`<div class="facts"><p><span>Hôtel</span><b>${esc(t.hotel)}</b></p><p><span>Voyageurs</span><b>${t.pax.g+(t.pax.n||0)}</b></p><p><span>Options</span><b>${A.OPTS.filter(o=>t.opts[o[0]]).map(o=>o[1]).join(', ')||'Aucune'}</b></p><p><span>Total</span><b>${eur(t.total)}</b></p></div>`:''}
  <button class="btn g" id="es-new2" style="justify-content:space-between">Préparer un autre voyage <i>${AR}</i></button>`}
function act(t,a){if(a==='sign')BK.resume(t,3,'acompte');else if(a==='acompte'||a==='solde')BK.resume(t,5,a);else if(a==='carnet')openDoc(t,'carnet');else if(a==='avis')toast('Merci ! Le formulaire d\'avis s\'ouvre ici.')}
function wire(t){
  $('#es-out').onclick=()=>{A.logout();ACC.paint();location.hash='top'};
  esp.onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.t){E.trip=b.dataset.t;E.tab='prog';render();anim();return}
    if(b.dataset.tab){E.tab=b.dataset.tab;render();if(ON)G.from('#pane>*',{opacity:0,y:18,duration:.5,stagger:.03,ease:'expo.out'});if(b.closest('.side'))$('#pane').scrollIntoView({behavior:'smooth',block:'start'});return}
    if(b.dataset.act)return act(t,b.dataset.act);
    if(b.dataset.doc)return openDoc(t,b.dataset.doc);
    if(b.dataset.mail)return openMail(A.st().emails.find(x=>x.id===b.dataset.mail));
    if(b.dataset.slot){A.callback(t.id,b.dataset.slot);toast(`C'est noté : ${b.dataset.slot.toLowerCase()}.`);return}
    if(b.id==='es-cb'){$('#es-cbs').classList.add('on');b.remove();return}
    if(b.id==='es-cf'){const me=A.me();const m=A.st().emails.find(x=>x.clientId===me.id&&x.kind==='bienvenue');m&&openMail(m);return}
    if(b.id==='es-new'||b.id==='es-new2'){location.hash='mesure'}};
  const f=$('#cin');f&&(f.onsubmit=e=>{e.preventDefault();const v=$('#cin-i').value.trim();if(!v)return;$('#cin-i').value='';A.message(t.id,'client',v)});
}
function anim(){if(!ON)return;G.from('.es-top h1,.es-top .eyebrow,.es-top .tr',{opacity:0,y:30,duration:1,stagger:.08,ease:'expo.out'});G.from('.es-hero',{opacity:0,y:60,scale:.97,duration:1.1,ease:'expo.out'});G.from('.es-hero>img',{scale:1.25,duration:1.8,ease:'expo.out'});G.from('.es-nx,.seg,.pane,.side>*',{opacity:0,y:40,duration:1,stagger:.07,delay:.15,ease:'expo.out'})}
window.ESP={render};
A.on(()=>{ACC.paint();if(document.body.classList.contains('v-esp')&&!bk.classList.contains('on'))render()});

/* ================= routes ================= */
function route(){const h=location.hash.slice(1);
  if(h==='studio'||h==='admin'){location.replace('admin.html');return}
  const v=h==='espace';document.body.classList.toggle('v-esp',v);
  if(v){window.scrollTo(0,0);window.lenis&&lenis.scrollTo(0,{immediate:true});render();anim()}
  window.ScrollTrigger&&ScrollTrigger.refresh()}
addEventListener('hashchange',route);
if(location.hash==='#espace'||location.hash==='#studio'||location.hash==='#admin')setTimeout(route,location.hash==='#espace'?50:0);
}
