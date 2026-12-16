/* A Golfing Experience — site public : vraies pages, méga-menus et pied de page.
   Routes (hash) : #top · #sejours[/<rubrique|envie|destination>] · #destinations · #destination-<id> · #pays-<code>
   · #offres · #agence[/service|/avis] · #devis · #page-<slug> · #hotel-<id> (fiche, par-dessus la page) · #espace (site-app.js).
   Tout est généré depuis AGE (store.js) : A.dests(), A.rubs(), A.pages(), A.menu() et les offres publiées,
   et se redessine en direct (A.on) quand Claude modifie l'état par le serveur MCP. */
(()=>{
const A=window.AGE,S=window.SITE;if(!A||!S||!A.dests)return;
const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)];
const esc=A.util.esc,{n0,pl,pic,AR,CHV,TXT,MDX}=S;
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const main=$('main'),nav=$('#nav'),phd=$('#phd'),pgc=$('#pgc');
const TITLE0=document.title,MD=$('meta[name=description]'),DESC0=MD?MD.content:'';
const SFX=' | A Golfing Experience';
const OF=()=>S.OF();
const one=t=>String(t??'').replace(/\s*\|\s*/g,' ');
const tx=k=>MDX(one(TXT(k)));
const dOf=id=>A.dest(id);
const offersOf=k=>OF().filter(o=>o.dest===k);
const minP=L=>L.length?Math.min(...L.map(o=>S.fromP(o)||+o.price||0)):0;
const CL='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">';
const ICO={pl:CL+'<path d="M2.5 11.5l15-6-4.5 12-3-4.5z"/><path d="M10 13l-1.5 4"/></svg>',
  ar:CL+'<circle cx="10" cy="10" r="7.5"/><path d="M2.5 10h15M10 2.5c2.2 2.2 2.2 12.8 0 15M10 2.5c-2.2 2.2-2.2 12.8 0 15"/></svg>',
  fl:CL+'<path d="M6 18V2.5l9 3.5-9 3.5"/></svg>',
  ca:CL+'<rect x="2.5" y="3.5" width="15" height="14" rx="3"/><path d="M2.5 8h15M6.5 2v3M13.5 2v3"/></svg>',
  ht:CL+'<path d="M3 17V6l7-3.5L17 6v11"/><path d="M7.5 17v-4.5h5V17M7 8.5h1.5M11.5 8.5H13"/></svg>',
  su:CL+'<circle cx="10" cy="10" r="3.5"/><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4"/></svg>'};

/* ---------- textes libres : paragraphes, *italique*, **gras**, [lien](#page-…) ---------- */
const safeHref=h=>{h=String(h||'').trim();return /^(#|https?:\/\/|mailto:|tel:|blog\/)/i.test(h)?h:'#'};
const ext=h=>/^https?:/i.test(h);
const inline=t=>esc(t).replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/\*([^*\n]+)\*/g,'<em>$1</em>').replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g,(m,a,h)=>{const u=safeHref(h.replace(/&amp;/g,'&'));return `<a class="tl" href="${esc(u)}"${ext(u)?' target="_blank" rel="noopener"':''}>${a}</a>`});
const paras=t=>String(t??'').trim().split(/\n\s*\n/).filter(Boolean).map(p=>`<p>${inline(p).replace(/\n/g,'<br>')}</p>`).join('');
const linkA=(l,cls='',inner)=>{const u=safeHref(l.lien||l.href||'#');return `<a${cls?` class="${cls}"`:''} href="${esc(u)}"${ext(u)?' target="_blank" rel="noopener"':''}${u==='#espace'?' data-acc':''}>${inner??esc(l.label||l.titre||'')}</a>`};

/* ---------- cartes partagées ---------- */
const dcard=(d,cls='')=>{const L=offersOf(d.id),m=minP(L);
  return `<a class="dcd ${cls}" href="#destination-${esc(d.id)}"><span class="ph" data-n="${esc(d.n)}">${pic(d.img,'')}</span><span class="dcx"><small>${esc(A.grpOf(d)||'')}</small><b>${esc(d.n)}</b><em>${L.length?pl(L.length,'séjour')+' · dès '+n0(m)+' €':'Sur mesure'}</em></span></a>`};
const bc=L=>`<nav class="bcr" aria-label="Fil d'Ariane"><ol>${L.map((x,i)=>i<L.length-1?`<li><a href="${esc(x[1])}">${esc(x[0])}</a></li>`:`<li aria-current="page">${esc(x[0])}</li>`).join('')}</ol></nav>`;
const hero=({img,crumbs,eyebrow,title,intro,actions='',cls=''})=>`<div class="phw ${cls}"><div class="phm">${img?pic(img,'',false):''}</div><div class="in phc">${crumbs?bc(crumbs):''}${eyebrow?`<p class="eyebrow">${eyebrow}</p>`:''}<h1 id="phd-t" tabindex="-1">${title}</h1>${intro?`<p class="phi">${intro}</p>`:''}${actions?`<div class="pha">${actions}</div>`:''}</div></div>`;
const HOME=['Accueil','#top'];

/* ---------- routes ---------- */
const VIEWS={home:['hero','moment','rub','dpv','agc','cta'],sejours:['phd','cat','cta'],destinations:['phd','dest','cta'],offres:['phd','pgc','cta'],agence:['phd','say','service','agc','cta'],devis:['phd','mesure'],destination:['pgc'],pays:['phd','pgc','cta'],page:['pgc'],nf:['pgc']};
const AGT={service:'#service',avis:'#agc .avis',metier:'#say',equipe:'#agc'};
const LEG={cat:'sejours',dest:'destinations',mesure:'devis',service:'agence/service',say:'agence',agc:'agence'};
function parse(h){h=String(h||'').replace(/^#/,'');try{h=decodeURIComponent(h)}catch(e){}
  if(!h||h==='top'||h==='accueil')return{v:'home'};
  if(h==='espace'||h==='studio'||h==='admin')return{v:'espace'};
  if(h.startsWith('hotel-'))return{v:'hotel',id:h.slice(6)};
  if(LEG[h])return{...parse(LEG[h]),legacy:LEG[h]};
  let m;
  if((m=h.match(/^sejours(?:\/(.*))?$/)))return{v:'sejours',sub:m[1]||''};
  if(h==='destinations')return{v:'destinations'};
  if(h==='offres')return{v:'offres'};
  if((m=h.match(/^agence(?:\/(.*))?$/)))return{v:'agence',sub:m[1]||'',then:AGT[m[1]]};
  if(h==='devis')return{v:'devis'};
  if(h.startsWith('destination-'))return{v:'destination',id:h.slice(12)};
  if(h.startsWith('pays-'))return{v:'pays',id:h.slice(5)};
  if(h.startsWith('page-'))return{v:'page',id:h.slice(5)};
  if(document.getElementById(h))return{v:'anchor',then:'#'+h};
  return{v:'nf',id:h}}
const keyOf=r=>r.v+':'+(r.v==='agence'?'':r.id||r.sub||'');
let cur=null,tok=0,resetF=false,keepF=false,pend=null;
const curView=()=>cur&&cur.v;
const inView=el=>{if(!el)return false;if(el.closest('#ft,#nav'))return true;const s=el.closest('main>section');return !!s&&!s.classList.contains('vx')};

/* ---------- rendu des vues ---------- */
const VIMG={sejours:'monterei',destinations:'maurice',offres:'navarino',agence:'druids',devis:'marbella'};
function rubOf(sub){const R=A.rubs().find(r=>r.id===sub);if(R)return{t:R.titre,x:R.texte,img:R.img,f:{env:sub}};
  const E=S.ENV().find(e=>e[0]===sub&&sub);if(E)return{t:E[1],x:'',img:'',f:{env:sub}};
  const D=dOf(sub);if(D)return{t:'Séjours '+S.dIn(sub),x:D.t||'',img:D.img,f:{dest:'d:'+sub}};return null}
function viewSejours(r,live){const R=r.sub?rubOf(r.sub):null;
  if(!live){if(R&&!keepF)S.applyF(R.f);else if(!r.sub&&resetF)S.applyF({})}
  const chips=[['Tous',`#sejours`,!r.sub],...A.rubs().map(x=>[x.court||x.titre,'#sejours/'+x.id,r.sub===x.id]),['Offres spéciales','#offres',false]];
  phd.innerHTML=hero({img:R&&R.img||VIMG.sejours,crumbs:R?[HOME,['Séjours','#sejours'],[R.t]]:[HOME,['Séjours']],eyebrow:R?tx('sejours.surtitre'):tx('sejours.surtitre'),title:R?esc(R.t):tx('sejours.titre'),intro:R&&R.x?esc(R.x):tx('sejours.intro'),
    actions:`<div class="phc2" role="list">${chips.map(c=>`<a role="listitem" class="pch" href="${esc(c[1])}"${c[2]?' aria-current="page"':''}>${esc(c[0])}</a>`).join('')}</div>`});
  return{title:(R?R.t:'Tous nos séjours de golf')+SFX,desc:R&&R.x?R.x:one(TXT('sejours.intro'))}}
function viewDestinations(){const C=A.countries();
  phd.innerHTML=hero({img:VIMG.destinations,crumbs:[HOME,['Destinations']],eyebrow:tx('destinations.surtitre'),title:tx('destinations.titre'),intro:tx('destinations.intro'),
    actions:`<div class="phc2" role="list">${C.map(c=>`<a role="listitem" class="pch" href="#pays-${esc(c.code)}">${esc(c.n)}</a>`).join('')}</div>`});
  drawAll();return{title:'Nos destinations de golf'+SFX,desc:one(TXT('destinations.intro'))}}
function drawAll(){const box=$('#dall');if(!box)return;const C=A.countries();
  box.innerHTML=`<div class="dalh"><h3>Toutes nos <em>destinations</em></h3><p>${pl(A.dests().length,'destination')} · ${pl(OF().length,'séjour')} en ligne</p></div>`+`<div class="dcg2 dal5">${C.flatMap(c=>c.dests).map(d=>dcard(d,'dk')).join('')}</div>`}
function viewOffres(){const L=OF().filter(o=>o.special&&!S.ended(o)),top=L.slice(0,3),rest=L.slice(3);
  phd.innerHTML=hero({img:VIMG.offres,crumbs:[HOME,['Offres spéciales']],eyebrow:tx('offres.surtitre'),title:tx('offres.titre'),intro:tx('offres.intro'),actions:`<a class="btn w" href="#sejours">Voir les ${pl(OF().length,'séjour')} <i>${AR}</i></a>`});
  pgc.innerHTML=`<div class="in pgo">${L.length?`<div class="spx">${top.map(S.spCard).join('')}</div>${rest.length?`<div class="pgsh"><h2>Toutes les offres <em>spéciales</em></h2><p>${pl(L.length,'offre')} en cours, choisies et négociées par nos conseillers.</p></div><div class="cgr">${rest.map(S.ccard).join('')}</div>`:''}`
    :`<div class="pg0"><h2>Nos prochaines offres <em>arrivent bientôt.</em></h2><p>En attendant, tous nos séjours restent réservables.</p><a class="btn" href="#sejours">Tous nos séjours <i>${AR}</i></a></div>`}
    <div class="pgsh"><h2>Par <em>envie</em></h2></div><div class="rbl">${A.rubs().map(r=>{const n=OF().filter(o=>S.hasEnv(o,r.id)).length;return `<a class="rbk" href="#sejours/${esc(r.id)}"><span class="ph" data-n="${esc(r.titre)}">${pic(r.img,'')}</span><span><b>${esc(r.court||r.titre)}</b><small>${n?pl(n,'séjour'):'Sur mesure'}</small></span>${AR}</a>`}).join('')}</div></div>`;
  return{title:'Offres spéciales golf'+SFX,desc:one(TXT('offres.intro'))}}
function viewAgence(){phd.innerHTML=hero({img:VIMG.agence,crumbs:[HOME,['L\'agence']],eyebrow:tx('agence.surtitre'),title:tx('metier.titre'),intro:tx('service.intro'),
    actions:`<div class="phc2" role="list"><a role="listitem" class="pch" href="#agence/metier" data-then="#say">Notre métier</a><a role="listitem" class="pch" href="#agence/service" data-then="#service">Le service</a><a role="listitem" class="pch" href="#agence/equipe" data-then="#agc">L'équipe</a><a role="listitem" class="pch" href="#agence/avis" data-then="#agc .avis">Témoignages</a></div>`});
  return{title:'L\'agence, trente ans de voyages de golf'+SFX,desc:one(TXT('agence.texte'))}}
function viewDevis(){phd.innerHTML=hero({img:VIMG.devis,crumbs:[HOME,['Devis express']],eyebrow:tx('mesure.surtitre'),title:tx('mesure.titre'),intro:tx('mesure.intro')});
  return{title:'Devis express, votre séjour golf sur mesure'+SFX,desc:one(TXT('mesure.intro'))}}
function viewNF(msg){pgc.innerHTML=hero({cls:'nav0',crumbs:[HOME,['Page introuvable']],eyebrow:'Erreur 404',title:msg||'Cette page <em>n\'existe pas.</em>',intro:'Elle a peut-être été déplacée ou retirée du site. Nos séjours et nos destinations restent à portée de clic.',
    actions:`<a class="btn w" href="#sejours">Tous nos séjours <i>${AR}</i></a><a class="btn o" href="#top">Accueil</a>`});return{title:'Page introuvable'+SFX,desc:DESC0,nf:true}}
function viewDestination(r){const D=dOf(r.id);if(!D||D.hidden)return viewNF('Cette destination <em>n\'est plus en ligne.</em>');
  const k=D.id,L=offersOf(k).sort((a,b)=>(b.special?1:0)-(a.special?1:0)||a.price-b.price),m=minP(L),g=A.grpOf(D),code=A.slug(g);
  const C=[...new Set((Array.isArray(D.c)?D.c:[]).filter(Boolean))];
  const PR=L.flatMap(o=>[[o.from,o.to||o.until],...(Array.isArray(o.periods)?o.periods.map(p=>[p.from,p.to]):[])]),fr=PR.map(x=>x[0]).filter(Boolean).sort()[0],to=PR.map(x=>x[1]).filter(Boolean).sort().slice(-1)[0];
  const mo=s=>{const d=A.util.parse(s);return d.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})};
  const facts=[[ICO.pl,'Aéroport',D.airport?esc(D.airport):'Accès en voiture'],[ICO.ar,'Vols',D.vol?'Inclus dans nos séjours':L.some(o=>o.flights||/vols inclus/i.test(o.board||''))?'Inclus dans certains séjours':'Non inclus, sur demande'],
    [ICO.ca,'Séjours proposés',fr&&to?`De ${esc(mo(fr))} à ${esc(mo(to))}`:'Toute l\'année, sur demande'],[ICO.fl,'Parcours',C.length?pl(C.length,'parcours','parcours')+' de notre sélection':'Selon votre hôtel'],
    [ICO.ht,'Hôtels',L.length?pl(L.length,'hôtel')+' · dès '+n0(m)+' €':'Composés sur mesure'],...(D.off?[[ICO.su,'Le jour sans golf',esc(D.off)]]:[])];
  const mm=S.miniMap(k);
  const near=A.dests().filter(x=>x.id!==k&&A.grpOf(x)===g);const more=(near.length?near:A.dests().filter(x=>x.id!==k&&offersOf(x.id).length)).slice(0,4);
  pgc.innerHTML=`<article class="dpg">${hero({img:D.img,crumbs:[HOME,['Destinations','#destinations'],...(g?[[g,'#pays-'+code]]:[]),[D.n]],eyebrow:esc([g,D.reg&&D.reg!==g?D.reg:''].filter(Boolean).join(' · ')),title:esc(D.n),intro:D.t?esc(D.t):'',
      actions:`${L.length?`<a class="btn w" href="#dg-o">Voir ${L.length>1?'les '+L.length+' séjours':'le séjour'} <i>${AR}</i></a>`:''}<a class="btn o" href="#devis" data-d="${esc(k)}">Demander un devis</a>`})}
    <section class="in dgi" aria-label="Infos pratiques"><h2 class="sr">Infos pratiques</h2><dl class="dgf">${facts.map(f=>`<div><span class="dgic">${f[0]}</span><dt>${f[1]}</dt><dd>${f[2]}</dd></div>`).join('')}</dl></section>
    ${C.length||mm?`<section class="in dgc"><div class="dgp">${C.length?`<p class="eyebrow">Les parcours</p><h2>Où l'on joue <em>${esc(S.dIn(k))}</em></h2><ol class="dgl">${C.map((c,i)=>`<li><span>${String(i+1).padStart(2,'0')}</span>${esc(c)}</li>`).join('')}</ol><p class="dgn">Départs réservés par nos soins, aux heures que vous préférez.</p>`:''}</div>${mm?`<figure class="dgm">${mm}<figcaption><b>${esc(D.n)}</b>${D.airport?`<span>Aéroport de ${esc(D.airport)}</span>`:''}</figcaption></figure>`:''}</section>`:''}
    <section class="in dgo" id="dg-o"><div class="pgsh"><h2>Nos hôtels <em>${esc(S.dIn(k))}</em></h2><p>${L.length?`${pl(L.length,'séjour')} composé${L.length>1?'s':''} par nos conseillers. Prix par personne, à partir de.`:'Aucun séjour en ligne pour le moment : nous composons votre voyage sur mesure.'}</p></div>
      ${L.length?`<div class="cgr">${L.map(S.ccard).join('')}</div>`:''}</section>
    <section class="dgcta"><div class="in"><div><p class="eyebrow">Sur mesure</p><h2>Votre séjour <em>${esc(S.dIn(k))}</em>, à vos dates.</h2><p>Hôtel, parcours, heures de départ, transferts : un conseiller compose le voyage avec vous.</p></div><div class="dgb"><a class="btn w" href="#devis" data-d="${esc(k)}">Composer mon séjour <i>${AR}</i></a><a class="btn o" href="tel:+33478394820">04 78 39 48 20</a></div></div></section>
    ${more.length?`<section class="in dgx"><div class="pgsh"><h2>${near.length?'Dans le même pays':'À découvrir aussi'}</h2>${g&&near.length?`<a class="lk" href="#pays-${esc(code)}">${esc(g)} ${AR}</a>`:`<a class="lk" href="#destinations">Toutes les destinations ${AR}</a>`}</div><div class="dcg2">${more.map(x=>dcard(x)).join('')}</div></section>`:''}</article>`;
  return{title:`Golf ${S.dIn(k)} : séjours et hôtels`+SFX,desc:D.t||`Séjours de golf ${S.dIn(k)} : hôtels, parcours et devis sur mesure.`}}
function viewPays(r){const c=A.countries().find(x=>x.code===r.id);if(!c){phd.innerHTML='';return viewNF('Ce pays <em>n\'est pas au programme.</em>')}
  const ks=c.dests.map(d=>d.id),L=OF().filter(o=>ks.includes(o.dest));
  phd.innerHTML=hero({img:(c.dests.find(d=>d.img)||{}).img,crumbs:[HOME,['Destinations','#destinations'],[c.n]],eyebrow:'Destinations',title:`Golf <em>${esc(c.n)}</em>`,intro:`${pl(c.dests.length,'destination')} · ${L.length?pl(L.length,'séjour')+' en ligne':'séjours sur mesure'}`,
    actions:`<div class="phc2" role="list">${c.dests.map(d=>`<a role="listitem" class="pch" href="#destination-${esc(d.id)}">${esc(d.n)}</a>`).join('')}</div>`});
  pgc.innerHTML=`<div class="in pgo"><div class="dcg2">${c.dests.map(d=>dcard(d)).join('')}</div>${L.length?`<div class="pgsh"><h2>Les séjours <em>${esc(c.n)}</em></h2><p>Prix par personne, à partir de.</p></div><div class="cgr">${L.map(S.ccard).join('')}</div>`:''}</div>`;
  return{title:`Golf ${c.n} : destinations et séjours`+SFX,desc:`Nos destinations de golf ${c.n} : ${c.dests.map(d=>d.n).join(', ')}.`}}
/* page libre : sections texte, offres, hotels, destinations, galerie, faq, cta */
const idsOf=v=>Array.isArray(v)?v.map(String):typeof v==='string'&&v?v.split(/\s*,\s*/):[];
function pickOffers(s){const f=s.filtre||{},ids=[...idsOf(f.ids),...idsOf(s.items).filter(x=>typeof x==='string')];let L=OF();
  if(ids.length)return ids.map(id=>L.find(o=>o.id===id)).filter(Boolean);
  const ds=idsOf(f.dest);if(ds.length)L=L.filter(o=>ds.includes(o.dest));
  if(f.rub)L=L.filter(o=>idsOf(f.rub).some(r=>S.hasEnv(o,r)));
  if(f.cat)L=L.filter(o=>idsOf(f.cat).some(c=>o.cat===c||S.hasEnv(o,c)));
  return L.slice(0,+f.max||+s.max||24)}
function sec(s,i){const t=String(s.type||'texte'),h=s.titre?`<h2>${inline(s.titre)}</h2>`:'',btn=s.lien&&s.bouton?`<a class="btn" href="${esc(safeHref(s.lien))}">${esc(s.bouton)} <i>${AR}</i></a>`:'';
  if(t==='offres'||t==='hotels'){const L=pickOffers(s);if(!L.length)return'';
    return `<section class="in pgs pgf"><div class="pgsh">${h||'<h2>Nos séjours</h2>'}${s.texte?`<div class="pgtx">${paras(s.texte)}</div>`:''}</div>${t==='hotels'?`<ul class="htl">${L.map(o=>`<li><a href="#hotel-${esc(o.id)}" class="htr"><span class="ph" data-n="${esc(o.name)}">${pic(o.img,'')}</span><span><small>${esc(S.locOf(o))}</small><b>${esc(o.name)}</b><em>${esc(S.specOf(o).join(' · '))}</em></span><span class="htp"><small>Dès</small><b>${n0(S.fromP(o))} €</b></span></a></li>`).join('')}</ul>`:`<div class="cgr">${L.map(S.ccard).join('')}</div>`}${btn?`<div class="pgbt">${btn}</div>`:''}</section>`}
  if(t==='destinations'){const f=s.filtre||{},ids=[...idsOf(f.ids),...idsOf(f.dest),...idsOf(s.items)];let L=A.dests();L=ids.length?ids.map(dOf).filter(d=>d&&!d.hidden):f.pays?L.filter(d=>A.slug(A.grpOf(d))===A.slug(f.pays)):L.filter(d=>offersOf(d.id).length);
    if(!L.length)return'';return `<section class="in pgs"><div class="pgsh">${h||'<h2>Destinations</h2>'}${s.texte?`<div class="pgtx">${paras(s.texte)}</div>`:''}</div><div class="dcg2">${L.map(d=>dcard(d)).join('')}</div>${btn?`<div class="pgbt">${btn}</div>`:''}</section>`}
  if(t==='galerie'){const L=(Array.isArray(s.items)?s.items:[]).map(x=>typeof x==='string'?{img:x}:x||{}).filter(x=>x.img||x.image);if(!L.length)return'';
    return `<section class="in pgs"><div class="pgsh">${h}${s.texte?`<div class="pgtx">${paras(s.texte)}</div>`:''}</div><div class="pgg${L.length===1?' one':''}">${L.map(x=>`<figure><span class="ph" data-n="">${pic(x.img||x.image,x.legende||x.titre||'')}</span>${x.legende||x.titre||x.texte?`<figcaption>${esc(x.legende||x.titre||x.texte)}</figcaption>`:''}</figure>`).join('')}</div></section>`}
  if(t==='faq'){const L=(Array.isArray(s.items)?s.items:[]).map(x=>({q:x.q||x.question||x.titre||'',r:x.r||x.reponse||x.texte||''})).filter(x=>x.q);if(!L.length)return'';
    return `<section class="in pgs pgq"><div class="pgsh">${h||'<h2>Questions <em>fréquentes</em></h2>'}${s.texte?`<div class="pgtx">${paras(s.texte)}</div>`:''}</div><div class="faq">${L.map((x,k)=>`<details${k===0?' open':''}><summary><span>${inline(x.q)}</span>${CHV}</summary><div class="pgtx">${paras(x.r)}</div></details>`).join('')}</div></section>`}
  if(t==='cta')return `<section class="dgcta"><div class="in"><div>${s.titre?`<h2>${inline(s.titre)}</h2>`:''}${s.texte?paras(s.texte):''}</div><div class="dgb">${s.lien?`<a class="btn w" href="${esc(safeHref(s.lien))}">${esc(s.bouton||'Découvrir')} <i>${AR}</i></a>`:''}<a class="btn o" href="tel:+33478394820">04 78 39 48 20</a></div></div></section>`;
  const im=s.image||s.img;if(!h&&!s.texte&&!im)return'';
  return `<section class="in pgs pgt${im?' im':''}${i%2?' rv':''}"><div class="pgtx">${h}${paras(s.texte)}${btn?`<div class="pgbt">${btn}</div>`:''}</div>${im?`<figure><span class="ph" data-n="">${pic(im,'')}</span></figure>`:''}</section>`}
function viewPage(r){const P=A.page(r.id);if(!P)return viewNF('Cette page <em>n\'est plus en ligne.</em>');
  pgc.innerHTML=`<article class="pgl">${hero({img:P.img,cls:P.img?'':'nav0',crumbs:[HOME,[P.titre||P.slug]],eyebrow:P.surtitre?esc(P.surtitre):'',title:inline(P.titre||P.slug),intro:P.sous_titre?inline(P.sous_titre):''})}${(Array.isArray(P.sections)?P.sections:[]).map(sec).join('')}</article>`;
  const seo=P.seo||{};return{title:(seo.titre||P.titre||P.slug)+(seo.titre?'':SFX),desc:seo.description||P.sous_titre||DESC0}}
function viewHome(){drawPreview();return{title:TITLE0,desc:DESC0}}
/* aperçu des destinations sur l'accueil */
function drawPreview(){const box=$('#dpv');if(!box)return;const W=A.dests().filter(d=>offersOf(d.id).length),seen=new Set(),F=W.filter(d=>{const g=A.grpOf(d);if(seen.has(g))return false;seen.add(g);return true}),D=[...F,...W.filter(d=>!F.includes(d))].slice(0,8);
  box.innerHTML=`<div class="in"><div class="sh"><div><p class="eyebrow">${tx('destinations.surtitre')}</p><h2 id="dpv-t">${tx('destinations.titre')}</h2></div><p class="si">${pl(A.dests().length,'destination')}, de l'Atlantique à l'océan Indien. Chacune a sa page : parcours, hôtels, saison et carte.</p></div>
    <div class="dcg2 dpv4">${D.map(d=>dcard(d)).join('')}</div><div class="dpvb"><a class="btn" href="#destinations">Toutes les destinations <i>${AR}</i></a><a class="lk" href="#devis">Une autre idée ? Devis express ${AR}</a></div></div>`}

const RENDER={home:viewHome,sejours:viewSejours,destinations:viewDestinations,offres:viewOffres,agence:viewAgence,devis:viewDevis,destination:viewDestination,pays:viewPays,page:viewPage,nf:()=>viewNF()};
function paint(r,live){let v=r.v;const meta=RENDER[v](r,live)||{};if(meta.nf)v='nf';
  const show=VIEWS[v];if(!show.includes('pgc'))pgc.innerHTML='';if(!show.includes('phd'))phd.innerHTML='';
  $$('main>section').forEach(s=>s.classList.toggle('vx',!show.includes(s.id)));
  document.body.dataset.view=v;
  document.title=meta.title||TITLE0;if(MD)MD.content=meta.desc||DESC0;
  return v}
function scrollTop(){if(window.lenis)window.lenis.scrollTo(0,{immediate:true,force:true});window.scrollTo(0,0);dispatchEvent(new Event('scroll'))}
function after(r,v){window.ScrollTrigger&&ScrollTrigger.refresh();if(v==='destinations')requestAnimationFrame(()=>S.layMarkers());
  if(r.then){const el=$(r.then);if(el){const y=el.getBoundingClientRect().top+scrollY-96;window.lenis?window.lenis.scrollTo(y,{immediate:RM}):scrollTo({top:y,behavior:RM?'auto':'smooth'})}}}
function apply(r,opt={}){const t=++tok;const v=paint(r);cur={...r,shown:v};if(!opt.stay)scrollTop();pend=null;
  keepF=false;resetF=false;
  requestAnimationFrame(()=>{if(t!==tok)return;after(r,v);if(!opt.quiet&&!r.then){const h=$('#phd-t',v==='destination'||v==='page'||v==='nf'?pgc:phd)||$('h1,h2',main);h&&h.focus({preventScroll:true})}})}
function go(r){const first=!cur;if(first||RM||!main.animate){apply(r,{quiet:first});return}
  const t=tok+1,a=main.animate([{opacity:1},{opacity:0}],{duration:170,easing:'ease-in',fill:'forwards'});
  a.onfinish=()=>{if(tok+1!==t&&tok>=t)return;apply(r);a.cancel();main.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.16,1,.3,1)'})}}
function onHash(){const r=parse(location.hash);
  if(r.v==='hotel'){if(!cur)apply({v:'home'},{quiet:true});return}
  if(r.v==='espace'){cur=null;return}
  if(r.legacy){history.replaceState(history.state,'','#'+r.legacy)}
  if(r.v==='anchor'){const el=$(r.then);if(cur&&inView(el)){after(r,cur.v);return}go({v:'home',then:r.then});return}
  if(pend&&pend.then)r.then=pend.then;
  if(cur&&keyOf(cur)===keyOf(r)){if(r.then){cur={...cur,...r,v:cur.v};after(r,cur.v);return}if(!resetF&&!keepF)return}
  go(r)}
/* navigation par le code (recherche, rubriques, catalogue) */
function navTo(h,o={}){h=String(h||'').replace(/^#/,'');if(o.keep)keepF=true;if(o.reset)resetF=true;pend=o.then?{then:o.then}:null;
  if(('#'+h)===location.hash||(!h&&(location.hash===''||location.hash==='#top'))){const r=parse(h);if(o.then)r.then=o.then;
    if(cur&&keyOf(cur)===keyOf(r)&&!o.then&&!o.reset){if(r.v==='sejours'&&o.keep){const c=$('#ctb');c&&after({then:'#cat'},'sejours')}else scrollTo({top:0,behavior:RM?'auto':'smooth'});keepF=false;return}
    apply(r,{stay:!!o.then});return}
  location.hash=h||'top'}
S.nav=navTo;S.isRoute=h=>!['anchor'].includes(parse(h).v);S.inView=inView;S.cur=()=>!cur||cur.v==='home'?'':'#'+(cur.v==='sejours'?'sejours'+(cur.sub?'/'+cur.sub:''):cur.v==='agence'?'agence':cur.v==='destination'?'destination-'+cur.id:cur.v==='pays'?'pays-'+cur.id:cur.v==='page'?'page-'+cur.id:cur.v);

/* liens : un lien vers la page en cours la réaffiche ; « Tous nos séjours » remet les filtres à zéro */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey)return;const h=a.getAttribute('href');
  if(h==='#espace'&&!(A.me&&A.me())){e.preventDefault();closeMg();$('#acc').click();return}
  if(a.dataset.then&&cur&&cur.v==='agence'){e.preventDefault();after({then:a.dataset.then},'agence');return}
  if(h==='#sejours')resetF=true;
  const r=parse(h);if(r.v==='anchor'||r.v==='hotel'||r.v==='espace')return;
  if(h===location.hash||(r.v==='home'&&(!location.hash||location.hash==='#top'))){e.preventDefault();navTo(h,{reset:h==='#sejours'})}},true);

/* =========================================================
   méga-menus (bureau) et menu plein écran à accordéons (mobile)
   ========================================================= */
const nl=$('#nav .nl'),mnuNav=$('#mnu nav');
let MG=null,mgOpen=-1,hT=0,lT=0,mgAt=0;
const isDesk=()=>innerWidth>980;
const colsOf=it=>(Array.isArray(it.colonnes)?it.colonnes:[]).filter(c=>c&&Array.isArray(c.liens)&&c.liens.length);
const hasPanel=it=>colsOf(it).length||(it.mise_en_avant&&it.mise_en_avant.titre);
function mgLink(l,thumb){const u=safeHref(l.lien);return `<li><a class="mgl${thumb&&l.img?' im':''}" href="${esc(u)}"${ext(u)?' target="_blank" rel="noopener"':''}${u==='#espace'?' data-acc':''}>${thumb&&l.img?`<span class="mgim ph" data-n="">${pic(l.img,'')}</span>`:''}<span><b>${esc(l.label||'')}</b>${l.texte?`<small>${esc(l.texte)}</small>`:''}</span></a></li>`}
function drawMenu(){const M=A.menu('principal')||[];
  /* barre : le bouton Menu (mobile) reste, puis un déclencheur par entrée */
  const mn=$('#mn');$$('#nav .nl>:not(#mn)').forEach(x=>x.remove());
  M.forEach((it,i)=>{const w=document.createElement('div');w.className='mgi';
    w.innerHTML=hasPanel(it)?`<button type="button" class="mgt" id="mgt-${i}" data-i="${i}" aria-expanded="false" aria-controls="mgp-${i}">${esc(it.label||'')}${CHV}</button>`:linkA(it,'mgt mga');nl.appendChild(w)});
  if(!MG){MG=document.createElement('div');MG.className='mgx';MG.id='mg';MG.setAttribute('data-lenis-prevent','');nav.appendChild(MG);const sc=document.createElement('div');sc.id='mgs';sc.setAttribute('aria-hidden','true');document.body.appendChild(sc);sc.addEventListener('click',()=>closeMg());sc.addEventListener('pointerenter',()=>{if(mgOpen>=0&&matchMedia('(hover:hover)').matches)schedClose()})}
  MG.innerHTML=M.map((it,i)=>{if(!hasPanel(it))return'';const C=colsOf(it),many=C.length>3,f=it.mise_en_avant&&it.mise_en_avant.titre?it.mise_en_avant:null,th=C.some(c=>c.liens.some(l=>l.img));
    return `<div class="mgp${many?' many':''}${f?'':' nof'}" id="mgp-${i}" role="region" aria-labelledby="mgt-${i}" hidden><div class="mgw"><div class="mgc" style="--n:${Math.min(C.length,4)}">${C.map(c=>`<div class="mgcol"><p class="mgh">${c.lien?linkA({lien:c.lien,label:c.titre}):esc(c.titre||'')}</p><ul>${c.liens.map(l=>mgLink(l,th)).join('')}</ul></div>`).join('')}</div>
      ${f?`<a class="mgf" href="${esc(safeHref(f.lien||it.lien||'#'))}"><span class="ph" data-n="${esc(f.titre)}">${pic(f.img,'',true)}</span><span class="mgfx"><small>${esc(f.surtitre||'À la une')}</small><b>${esc(f.titre)}</b>${f.texte?`<span>${esc(f.texte)}</span>`:''}<i>${esc(f.bouton||'Découvrir')} ${AR}</i></span></a>`:''}</div>
      ${it.lien?`<div class="mgb">${linkA({lien:it.lien},'',`${esc(it.tout||('Tout voir : '+(it.label||'')))} ${AR}`)}</div>`:''}</div>`}).join('');
  if(mgOpen>=0){const k=mgOpen;mgOpen=-1;openMg(k,{instant:1})}
  drawMobile(M)}
const trig=i=>$('#mgt-'+i),panel=i=>$('#mgp-'+i);
function openMg(i,o={}){clearTimeout(lT);clearTimeout(hT);if(!isDesk())return;const p=panel(i);if(!p)return;if(mgOpen===i)return;
  const prev=mgOpen>=0?panel(mgOpen):null;if(prev){prev.hidden=true;prev.classList.remove('on');trig(mgOpen)&&trig(mgOpen).setAttribute('aria-expanded','false')}
  mgOpen=i;mgAt=Date.now();p.hidden=false;trig(i).setAttribute('aria-expanded','true');nav.classList.add('mg');document.body.classList.add('mg-on');
  if(prev||o.instant)p.classList.add('on');else requestAnimationFrame(()=>requestAnimationFrame(()=>p.classList.add('on')))}
function closeMg(focus){clearTimeout(hT);clearTimeout(lT);if(mgOpen<0)return;const i=mgOpen,p=panel(i),t=trig(i);mgOpen=-1;
  t&&t.setAttribute('aria-expanded','false');nav.classList.remove('mg');document.body.classList.remove('mg-on');if(p){p.classList.remove('on');p.hidden=true}if(focus&&t)t.focus()}
const schedClose=()=>{clearTimeout(hT);clearTimeout(lT);lT=setTimeout(()=>closeMg(),240)};
/* un clic juste après l'ouverture au survol ne referme pas le panneau */
nl.addEventListener('click',e=>{const t=e.target.closest('.mgt[data-i]');if(!t)return;const i=+t.dataset.i;if(mgOpen===i){if(Date.now()-mgAt>450)closeMg()}else openMg(i)});
nl.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const t=e.target.closest('.mgt');clearTimeout(lT);clearTimeout(hT);if(!t)return;
  if(!t.dataset.i){if(mgOpen>=0)schedClose();return}const i=+t.dataset.i;hT=setTimeout(()=>openMg(i),mgOpen>=0?0:110)});
nl.addEventListener('pointerout',e=>{if(e.pointerType!=='mouse')return;if(!e.relatedTarget||!e.relatedTarget.closest||!e.relatedTarget.closest('#mg,.mgt[data-i]'))schedClose();else clearTimeout(hT)});
nav.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&e.target.closest('#mg'))clearTimeout(lT)});
nav.addEventListener('pointerout',e=>{if(e.pointerType!=='mouse')return;if(e.target.closest('#mg')&&!(e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest('#mg,.mgt[data-i]')))schedClose()});
const tops=()=>$$('#nav .nl .mgt');
const pLinks=i=>$$('a',panel(i)||document.createElement('i'));
nl.addEventListener('keydown',e=>{const t=e.target.closest('.mgt');if(!t)return;const T=tops(),k=T.indexOf(t);
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const n=T[(k+(e.key==='ArrowRight'?1:-1)+T.length)%T.length];const wasOpen=mgOpen>=0;n.focus();if(wasOpen&&n.dataset.i)openMg(+n.dataset.i);else if(wasOpen)closeMg();return}
  if(!t.dataset.i)return;const i=+t.dataset.i;
  if(e.key==='ArrowDown'||((e.key==='Enter'||e.key===' ')&&mgOpen!==i)){e.preventDefault();openMg(i,{instant:1});const L=pLinks(i);L[0]&&L[0].focus();return}
  if(e.key==='Escape'&&mgOpen>=0){e.preventDefault();closeMg(true)}});
nav.addEventListener('keydown',e=>{const p=e.target.closest('.mgp');if(!p)return;const i=mgOpen,L=pLinks(i),k=L.indexOf(e.target);
  if(e.key==='Escape'){e.preventDefault();closeMg(true);return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const n=L[(k+(e.key==='ArrowDown'?1:-1)+L.length)%L.length];n&&n.focus();return}
  if(e.key==='Home'){e.preventDefault();L[0]&&L[0].focus()}else if(e.key==='End'){e.preventDefault();L[L.length-1]&&L[L.length-1].focus()}
  else if(e.key==='Tab'&&!e.shiftKey&&k===L.length-1){const T=tops(),t=trig(i),n=T[T.indexOf(t)+1];closeMg();if(n){e.preventDefault();n.focus()}}
  else if(e.key==='Tab'&&e.shiftKey&&k===0){e.preventDefault();trig(i).focus()}});
document.addEventListener('focusin',e=>{if(mgOpen>=0&&!e.target.closest('#mg,.mgt'))closeMg()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mgOpen>=0)closeMg(true)});
document.addEventListener('pointerdown',e=>{if(mgOpen>=0&&!e.target.closest('#mg,#nav .nl'))closeMg()});
addEventListener('resize',()=>{if(!isDesk())closeMg()});
addEventListener('hashchange',()=>closeMg());
nav.addEventListener('click',e=>{if(e.target.closest('#mg a'))closeMg()});
/* mobile : accordéons */
function drawMobile(M){if(!mnuNav)return;const hasDev=M.some(it=>safeHref(it.lien)==='#devis');
  mnuNav.innerHTML=M.map((it,i)=>{const C=colsOf(it),no=String(i+1).padStart(2,'0');if(!C.length)return linkA(it,'mmx',`${esc(it.label||'')} <small>${no}</small>`);
    return `<div class="mma"><button type="button" class="mmt" aria-expanded="false" aria-controls="mmp-${i}"><span>${esc(it.label||'')}</span><small>${no}</small>${CHV}</button><div class="mmp" id="mmp-${i}" hidden><div class="mmi">
      ${it.lien?linkA({lien:it.lien},'mmall',`${esc(it.tout||'Tout voir')} ${AR}`):''}${C.map(c=>`<div class="mmc"><p class="mmh">${c.lien?linkA({lien:c.lien,label:c.titre}):esc(c.titre||'')}</p><ul>${c.liens.map(l=>`<li>${linkA(l,'mml',`<span>${esc(l.label||'')}</span>${l.texte?`<small>${esc(l.texte)}</small>`:''}`)}</li>`).join('')}</ul></div>`).join('')}</div></div></div>`}).join('')+(hasDev?'':linkA({lien:'#devis'},'mmx',`Devis express <small>${String(M.length+1).padStart(2,'0')}</small>`))}
mnuNav&&mnuNav.addEventListener('click',e=>{const b=e.target.closest('.mmt');if(!b)return;const p=$('#'+b.getAttribute('aria-controls')),on=b.getAttribute('aria-expanded')!=='true';
  $$('.mmt[aria-expanded=true]',mnuNav).forEach(x=>{if(x!==b){x.setAttribute('aria-expanded','false');const q=$('#'+x.getAttribute('aria-controls'));q&&(q.hidden=true)}});
  b.setAttribute('aria-expanded',on);p.hidden=!on;if(on&&!RM&&p.animate)p.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)'})});

/* ---------- pied de page ---------- */
function drawFooter(){const ftc=$('#ft .ftc');if(!ftc)return;const M=A.menu('pied')||[];$$('.ftm',ftc).forEach(x=>x.remove());let acc=false;
  const html=M.map(c=>{const L=Array.isArray(c.liens)?c.liens:Array.isArray(c.colonnes)?c.colonnes.flatMap(x=>x.liens||[]):[];
    return `<div class="ftm"><h4>${esc(c.titre||c.label||'')}</h4><ul>${L.map(l=>{const u=safeHref(l.lien);if(u==='#espace'&&!acc){acc=true;return `<li><button type="button" id="ft-acc">${esc(l.label||'Mon espace client')}</button></li>`}return `<li>${linkA(l)}</li>`}).join('')}</ul></div>`}).join('');
  ftc.insertAdjacentHTML('afterbegin',html);ftc.style.setProperty('--fc',Math.min(5,M.length+1))}

/* ---------- direct : tout se redessine quand l'état change ---------- */
let sig='';
const sigOf=()=>{const s=A.st()||{};return JSON.stringify([s.destinations,s.rubriques,s.pages,s.menus,s.content,OF().map(o=>[o.id,o.name,o.price,o.img,o.dest,o.special,o.tag,o.rub,o.to,o.until,o.from])])};
function refresh(force){const k=sigOf();if(!force&&k===sig)return;sig=k;drawMenu();drawFooter();drawPreview();if(cur&&cur.v==='destinations')drawAll();
  if(cur&&!['home','espace'].includes(cur.v)&&!document.body.classList.contains('v-esp')){const y=scrollY,a=document.activeElement,fid=a&&a.id;paint(cur,true);if(cur.v==='destinations')S.layMarkers();if(fid&&$('#'+fid)&&document.activeElement!==$('#'+fid))$('#'+fid).focus({preventScroll:true});if(Math.abs(scrollY-y)>2)scrollTo(0,y)}}
A.on(()=>refresh());
refresh(true);
addEventListener('hashchange',onHash);
/* première page */
{const r=parse(location.hash);if(r.legacy)history.replaceState(history.state,'','#'+r.legacy);
 if(r.v==='hotel'||r.v==='espace')apply({v:'home'},{quiet:true,stay:true});else if(r.v==='anchor')apply({v:'home',then:r.then},{quiet:true});else apply(r,{quiet:true})}
})();
