/* AGE Studio — espace équipe */
{
const A=window.AGE,{esc,eur,fmtD,fmtDS,iso,parse,addDays,today,ago}=A.util;
const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)];
const G=window.gsap,RM=matchMedia('(prefers-reduced-motion:reduce)').matches,ON=!!G&&!RM;
A.injectDocCSS();
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3200)};
const cname=c=>c?`${c.first} ${c.last}`:'';
const I={home:'<path d="M3 10l7-6 7 6v7H3z"/>',trips:'<path d="M3 5h14v11H3zM7 5V3h6v2"/>',clients:'<circle cx="10" cy="7" r="3"/><path d="M4 17c1-3.5 3.5-5 6-5s5 1.5 6 5"/>',offers:'<path d="M3 10l7-7h7v7l-7 7z"/><circle cx="13.5" cy="6.5" r="1"/>',pay:'<rect x="2" y="5" width="16" height="11" rx="2"/><path d="M2 9h16"/>',mail:'<rect x="2" y="4" width="16" height="12" rx="2"/><path d="M3 5l7 6 7-6"/>',claude:'<path d="M10 2v4M10 14v4M2 10h4M14 10h4M4.5 4.5l2.8 2.8M12.7 12.7l2.8 2.8M4.5 15.5l2.8-2.8M12.7 7.3l2.8-2.8"/>'};
const V=[['home','Aujourd\'hui'],['trips','Réservations'],['clients','Clients'],['offers','Offres'],['pay','Paiements'],['mail','Emails'],['claude','Claude']];
let view='home',me=null,open=null,dtab='res',mailSel=null,lastAct=null;
const SM={demande:'r',devis:'w',signe:'w',acompte:'',solde:'ok',voyage:'ok',termine:''};
const tag=s=>`<span class="tag ${SM[s]||''}">${esc(A.SL[s])}</span>`;

/* connexion équipe */
$('#team').innerHTML=A.TEAM.map(t=>`<button data-id="${t.id}"><span class="av" style="background:${t.c}">${t.n[0]}</span><b>${t.n}</b><span>${t.r}</span></button>`).join('');
let saved=null;try{saved=sessionStorage.getItem('age.team')}catch(e){}
const enter=id=>{me=A.TEAM.find(t=>t.id===id);try{sessionStorage.setItem('age.team',id)}catch(e){}
  $('#me').innerHTML=`<span class="av" style="background:${me.c}">${me.n[0]}</span><div><b>${me.n}</b><span>${me.r}</span></div>`;
  const g=$('#gate');ON?G.to(g,{yPercent:-100,duration:.8,ease:'expo.inOut',onComplete:()=>g.remove()}):g.remove();render(true)};
$('#team').onclick=e=>{const b=e.target.closest('button');b&&enter(b.dataset.id)};
if(saved)enter(saved);else if(ON)G.from('#gate h1,#gate p,#team button',{opacity:0,y:30,duration:1,stagger:.06,ease:'expo.out'});

/* mode démo / réel */
$$('#mode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===A.mode()));
$('#mode').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.m!==A.mode())A.setMode(b.dataset.m)};

function navHTML(){const s=A.st(),todo=todos().length,unread=s.trips.filter(t=>t.messages.length&&t.messages[t.messages.length-1].from==='client').length;
  $('#nav').innerHTML=V.map(v=>`<button data-v="${v[0]}" aria-current="${view===v[0]}"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">${I[v[0]]}</svg>${v[1]}${v[0]==='home'&&todo?`<sup>${todo}</sup>`:''}${v[0]==='trips'&&unread?`<sup>${unread}</sup>`:''}</button>`).join('')}
$('#nav').onclick=e=>{const b=e.target.closest('button');if(b){view=b.dataset.v;render(true)}};

function todos(){const s=A.st(),T=[];const soon=iso(addDays(today(),45));
  s.trips.forEach(t=>{const c=A.client(t.clientId);
    if(t.callback)T.push(['📞',`Rappeler ${cname(c)}`,`${t.callback.slot} · ${c.phone||''}`,t.id,'Fait','cb']);
    if(t.status==='demande')T.push(['✉',`Préparer le devis de ${cname(c)}`,`${A.DEST[t.dest].n}, ${t.pax.g} golfeurs`,t.id,'Envoyer','devis']);
    if(t.messages.length&&t.messages[t.messages.length-1].from==='client')T.push(['💬',`Répondre à ${cname(c)}`,t.messages[t.messages.length-1].text.slice(0,60)+'…',t.id,'Ouvrir','msg']);
    if(t.status==='signe')T.push(['€',`Acompte attendu : ${cname(c)}`,`${eur(Math.round(t.total*.3))}, devis signé ${ago(t.signed.at)}`,t.id,'Relancer','remind']);
    if(t.status==='acompte'&&A.dueDate(t)<=soon)T.push(['€',`Solde à encaisser : ${cname(c)}`,`${eur(t.total-A.paid(t))} avant le ${fmtD(A.dueDate(t))}`,t.id,'Relancer','remind'])});
  return T}

function render(anim){navHTML();const s=A.st();$('#ttl').innerHTML={home:`Bonjour <em>${me?me.n:''}</em>`,trips:'Réservations',clients:'Clients',offers:'Offres',pay:'Paiements',mail:'Emails envoyés',claude:'Claude <em>et MCP</em>'}[view];
  const y=scrollY,v=$('#view'),keepC=$('#cq')?$('#cq').value:'';
  if(view==='claude'&&$('#conv')&&!anim){return}
  v.innerHTML=VIEWS[view](s);
  if($('#cq'))$('#cq').value=keepC;
  if(anim&&ON)G.from('#view>*,#view .kpi,#view .col',{opacity:0,y:24,duration:.8,stagger:.04,ease:'expo.out'});else scrollTo(0,y);
  if(open)drawer(open,true);
}
const VIEWS={
 home(s){const T=todos(),act=s.trips.filter(t=>!['termine'].includes(t.status)),tot=act.reduce((a,t)=>a+t.total,0),paid=act.reduce((a,t)=>a+A.paid(t),0);
  const live=s.session?A.client(s.session):null;
  return `<div class="kpis"><div class="kpi dk"><small>Voyages en cours</small><b>${eur(tot)}</b><span>${act.length} dossiers ouverts</span></div><div class="kpi"><small>Encaissé</small><b>${eur(paid)}</b><span>acomptes et soldes</span></div><div class="kpi"><small>À encaisser</small><b>${eur(tot-paid)}</b><span>${s.trips.filter(t=>t.status==='acompte').length} soldes à venir</span></div><div class="kpi"><small>À traiter</small><b>${T.length}</b><span>${s.trips.filter(t=>t.status==='demande').length} nouvelle${s.trips.filter(t=>t.status==='demande').length>1?'s':''} demande${s.trips.filter(t=>t.status==='demande').length>1?'s':''}</span></div></div>
  <div class="g3"><div style="display:grid;gap:14px">
   <div class="card"><h3>À faire <small>${T.length} tâches</small></h3>${T.length?T.map(t=>`<div class="todo"><span class="ic">${t[0]}</span><div><b>${esc(t[1])}</b><span>${esc(t[2])}</span></div><button class="btn g s" data-todo="${t[5]}" data-id="${t[3]}">${t[4]}</button></div>`).join(''):'<p style="color:var(--mute)">Rien à traiter. Belle journée !</p>'}</div>
   <div class="card"><h3>En direct <small>site, espace client, Claude</small></h3><ul class="feed">${s.activity.slice(0,14).map((a,k)=>`<li class="${k===0&&lastAct&&lastAct!==a.at?'new':''}"><span>${esc(a.text)}<small>${ago(a.at)}</small></span></li>`).join('')}</ul></div></div>
   <div class="phw"><div class="phone"><iframe id="ph" src="index.html#espace" title="Espace client sur mobile"></iframe></div><select id="as" aria-label="Voir l'espace de"><option value="">Choisir un client</option>${s.clients.map(c=>`<option value="${c.id}" ${s.session===c.id?'selected':''}>${esc(cname(c))}</option>`).join('')}</select><p>${live?`Vue mobile de ${esc(cname(live))}, en direct`:'Vue mobile de l\'espace client'}</p></div></div>`},
 trips(s){const cols=[['demande','Demandes'],['devis','Devis envoyés'],['signe','Signés'],['acompte','Acompte reçu'],['solde','Soldés']];
  return `<div class="pipe">${cols.map(([k,l])=>{const ts=s.trips.filter(t=>t.status===k).sort((a,b)=>a.start<b.start?-1:1);return `<div class="col"><h4>${l}<span>${ts.length}</span></h4>${ts.map(t=>{const c=A.client(t.clientId),last=t.messages[t.messages.length-1];return `<button class="tc" data-open="${t.id}"><img src="img/${t.img}.webp" alt=""><b>${esc(cname(c))}</b><span>${esc(t.hotel)} · ${fmtD(t.start)}</span><div class="row"><i>${eur(t.total)}</i>${t.callback?'<span class="tag r">Rappel</span>':last&&last.from==='client'?'<span class="tag w">Message</span>':`<span class="tag">${t.pax.g+(t.pax.n||0)} pers.</span>`}</div></button>`}).join('')}</div>`}).join('')}</div>
  <div class="card" style="margin-top:14px"><h3>Voyages passés</h3>${s.trips.filter(t=>t.status==='termine'||t.status==='voyage').map(t=>`<div class="todo"><span class="ic">⛳</span><div><b>${esc(cname(A.client(t.clientId)))}</b><span>${esc(t.hotel)} · ${fmtD(t.start)}</span></div><button class="btn g s" data-open="${t.id}">Ouvrir</button></div>`).join('')||'<p style="color:var(--mute)">Aucun pour l\'instant.</p>'}</div>`},
 clients(s){return `<div class="card scroll"><table><thead><tr><th>Client</th><th>Contact</th><th>Voyages</th><th class="num">Total</th><th>Depuis</th></tr></thead><tbody>${s.clients.map(c=>{const ts=A.tripsOf(c.id);return `<tr class="cl" data-open="${ts[ts.length-1]?ts[ts.length-1].id:''}"><td><b>${esc(cname(c))}</b><br><span style="color:var(--mute);font-size:13px">${esc(c.city||'')}${c.level?' · '+esc(c.level):''}</span></td><td>${esc(c.email)}<br><span style="color:var(--mute);font-size:13px">${esc(c.phone||'')}</span></td><td>${ts.map(t=>tag(t.status)).join(' ')||'—'}</td><td class="num"><b>${eur(ts.reduce((a,t)=>a+t.total,0))}</b></td><td>${ago(c.since)}${c.confirmed?' <span class="tag ok">Email confirmé</span>':''}</td></tr>`}).join('')||'<tr><td colspan="5">Aucun client pour l\'instant.</td></tr>'}</tbody></table></div>`},
 offers(s){return `<p style="color:var(--mute);margin-bottom:14px">Les changements partent en ligne immédiatement sur le site.</p><div class="of">${s.offers.map(o=>`<div class="ofc"><img src="img/${o.img}.webp" alt=""><div><b>${esc(o.name)}</b><span>${esc(o.place)} · ${o.nights} nuits · jusqu'au ${fmtD(o.until)}</span><label>Prix par personne<input type="number" step="5" value="${o.price}" data-price="${o.id}"></label><label>Publiée sur le site<input class="sw" type="checkbox" ${o.published?'checked':''} data-pub="${o.id}"></label></div></div>`).join('')}</div>`},
 pay(s){const P=s.trips.flatMap(t=>t.payments.map(p=>({...p,t}))).sort((a,b)=>a.at<b.at?1:-1),due=s.trips.filter(t=>t.status==='acompte'||t.status==='signe').sort((a,b)=>A.dueDate(a)<A.dueDate(b)?-1:1);
  return `<div class="g2"><div class="card scroll"><h3>Encaissements <small>${eur(P.reduce((a,p)=>a+p.amount,0))}</small></h3><table><thead><tr><th>Date</th><th>Client</th><th>Type</th><th class="num">Montant</th></tr></thead><tbody>${P.map(p=>`<tr class="cl" data-open="${p.t.id}"><td>${fmtD(p.at.slice(0,10))}</td><td><b>${esc(cname(A.client(p.t.clientId)))}</b><br><span style="color:var(--mute);font-size:13px">${esc(p.method)}</span></td><td>${p.kind==='acompte'?'Acompte':'Solde'}</td><td class="num"><b>${eur(p.amount)}</b></td></tr>`).join('')}</tbody></table></div>
  <div class="card"><h3>À venir</h3>${due.map(t=>`<div class="todo"><span class="ic">€</span><div><b>${esc(cname(A.client(t.clientId)))} · ${eur(t.status==='signe'?Math.round(t.total*.3):t.total-A.paid(t))}</b><span>${t.status==='signe'?'Acompte, devis signé':'Solde avant le '+fmtD(A.dueDate(t))}</span></div><button class="btn g s" data-todo="remind" data-id="${t.id}">Relancer</button></div>`).join('')||'<p style="color:var(--mute)">Rien en attente.</p>'}</div></div>`},
 mail(s){const E=s.emails.slice(0,40);if(!mailSel||!E.find(e=>e.id===mailSel))mailSel=E[0]&&E[0].id;const cur=E.find(e=>e.id===mailSel);
  return `<div class="ml"><div class="card" style="padding:10px;max-height:78vh;overflow:auto">${E.map(e=>{const c=A.client(e.clientId);return `<button class="mi" data-mail="${e.id}" aria-current="${e.id===mailSel}"><b>${esc(A.MAILS[e.kind][0])}</b><span>${esc(cname(c))} · ${ago(e.at)}</span></button>`}).join('')||'<p style="padding:12px;color:var(--mute)">Aucun email envoyé.</p>'}</div>
  <div class="mprev">${cur?A.emailHTML(cur):''}</div></div>`},
 claude(s){return `<div class="g2"><div class="card"><div class="cl-h"><span class="lg">✳</span><div><h3 style="margin:0">Claude, relié à votre agence</h3><span style="color:var(--mute);font-size:14px">Connecteur MCP « A Golfing Experience » · ${s.claude?'<b style="color:var(--ok)">connecté</b>':'déconnecté'}</span></div></div>
  <div class="conv" id="conv" style="margin-top:16px"><div class="cm c">Bonjour ${me?me.n:''}. Je vois vos réservations, vos clients, les paiements et les emails. Demandez-moi ce que vous voulez, en français.</div></div>
  <div class="sugg" id="sugg">${['Résume-moi la journée','Ajoute un green fee à la facture de Claire Martin','Quels soldes dois-je relancer ?','Passe Druids Glen à 1 290 €','Réponds à Julien Roche que l\'Île aux Cerfs est confirmée'].map(x=>`<button>${esc(x)}</button>`).join('')}</div>
  <form class="cbox" id="cf"><input id="cq" placeholder="Demander à Claude…" autocomplete="off" aria-label="Demander à Claude"><button class="btn">Envoyer</button></form></div>
  <div class="card"><h3>Ce que Claude peut faire</h3><p style="color:var(--mute);font-size:14px">Les mêmes données que le site et l'espace client. Chaque action est tracée dans le journal.</p><div class="tools">${['lister_reservations','voir_voyage','creer_devis','modifier_facture','enregistrer_paiement','relancer_solde','envoyer_message','publier_offre','modifier_prix','resumer_appel'].map(x=>`<code>${x}</code>`).join('')}</div>
  <h3 style="margin-top:22px">Dans Claude, sur votre ordinateur</h3><p style="color:var(--mute);font-size:14px">Ajoutez le connecteur une fois dans Claude, et toute l'équipe pilote l'agence en langage naturel : « prépare le devis du groupe des Monts d'Or », « résume l'appel de ce matin et mets à jour le dossier ».</p></div></div>`}};

/* tiroir réservation */
function drawer(id,keep){open=id;const t=A.trip(id);if(!t)return;const c=A.client(t.clientId),D=A.DEST[t.dest],si=['signe','acompte','solde','voyage','termine'],cur=['demande','devis','signe','acompte','solde','voyage','termine'].indexOf(t.status);
  const acts=[];if(t.status==='demande')acts.push(['devis','Envoyer le devis']);if(t.status==='signe')acts.push(['payA','Acompte reçu par virement']);if(t.status==='acompte')acts.push(['remind','Relancer le solde'],['payS','Solde reçu par virement']);if(t.callback)acts.push(['cb','Rappel effectué']);
  const lines=t.invoiceLines||A.quote(t).lines;
  const tabs={res:`<div class="kv"><div><small>Client</small><b>${esc(cname(c))}</b><br>${esc(c.email)}<br>${esc(c.phone||'')}</div><div><small>Séjour</small><b>${fmtD(t.start)}</b>, ${t.nights} nuits<br>${t.pax.g} golfeurs${t.pax.n?`, ${t.pax.n} accomp.`:''}</div><div><small>Montant</small><b>${eur(t.total)}</b><br>réglé ${eur(A.paid(t))}</div><div><small>Conseiller</small><b>${A.TEAM.find(x=>x.id===t.advisor).n}</b><br>${t.signed?'Signé le '+fmtD(t.signed.at.slice(0,10)):'Non signé'}</div></div>
     <h4 style="font-size:20px;color:var(--navy);margin:18px 0 8px">Programme</h4>${t.days.map(d=>`<div class="todo" style="padding:7px 0"><span class="ic" style="width:30px;height:30px;font-size:12px">${d.g?'⛳':'·'}</span><div><b style="font-size:14px">${esc(d.t)}</b><span>${fmtDS(d.d)}${d.tee?' · départ '+d.tee:''}</span></div></div>`).join('')}`,
   fac:`<p style="color:var(--mute);font-size:14px;margin-bottom:8px">Modifiez une ligne : la facture du client se met à jour aussitôt.</p><table class="il"><thead><tr><th>Ligne</th><th>Qté</th><th>Prix</th><th></th></tr></thead><tbody>${lines.map((l,k)=>`<tr><td><input data-l="${k}" data-f="0" value="${esc(l[0])}"></td><td class="q"><input data-l="${k}" data-f="2" type="number" value="${l[2]}"></td><td class="p"><input data-l="${k}" data-f="3" type="number" value="${l[3]}"></td><td><button class="btn g s" data-del="${k}" aria-label="Supprimer">×</button></td></tr>`).join('')}</tbody></table>
     <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn g s" id="addl">Ajouter une ligne</button><button class="btn g s" data-doc="devis">Voir le devis</button><button class="btn g s" data-doc="facture">Voir la facture</button></div><div id="docp" style="margin-top:14px"></div>`,
   msg:`<div class="chat" id="dchat">${t.messages.map(m=>`<div class="msg ${m.from==='agence'?'ag':''}">${esc(m.text)}<small>${m.from==='agence'?esc((A.TEAM.find(x=>x.id===m.who)||{n:'Agence'}).n):esc(c.first)} · ${ago(m.at)}</small></div>`).join('')||'<p style="color:var(--mute)">Aucun message.</p>'}</div><form class="cin" id="dmf"><input id="dmi" placeholder="Répondre à ${esc(c.first)}…" autocomplete="off" aria-label="Réponse"><button class="btn">Envoyer</button></form>`,
   log:`<ul class="feed">${A.st().activity.filter(a=>a.tripId===t.id).map(a=>`<li><span>${esc(a.text)}<small>${ago(a.at)}</small></span></li>`).join('')}${A.st().emails.filter(e=>e.tripId===t.id).map(e=>`<li><span>Email « ${esc(A.MAILS[e.kind][0])} »<small>${ago(e.at)}</small></span></li>`).join('')}</ul>`};
  const keepM=$('#dmi')?$('#dmi').value:'';
  $('#dr').innerHTML=`<div class="dh"><img src="img/${t.img}.webp" alt=""><button class="x" id="dx" aria-label="Fermer">✕</button><div><p>${esc(t.id)} · ${tag(t.status)}</p><h2>${esc(cname(c))}</h2><p>${esc(t.hotel)}, ${esc(D.n)}</p></div></div>
   <div class="db"><div class="steps">${[['signe','Signé'],['acompte','Acompte'],['solde','Soldé'],['voyage','Départ'],['termine','Retour']].map(x=>`<div class="${cur>=['demande','devis','signe','acompte','solde','voyage','termine'].indexOf(x[0])?'on':''}">${x[1]}</div>`).join('')}</div>
   ${acts.length?`<div class="acts">${acts.map(a=>`<button class="btn s" data-a="${a[0]}">${a[1]}</button>`).join('')}</div>`:''}
   <div class="tabs">${[['res','Dossier'],['fac','Facture'],['msg','Messages'],['log','Journal']].map(x=>`<button data-dt="${x[0]}" aria-pressed="${dtab===x[0]}">${x[1]}</button>`).join('')}</div><div id="dtc">${tabs[dtab]}</div></div>`;
  if($('#dmi'))$('#dmi').value=keepM;const ch=$('#dchat');ch&&(ch.scrollTop=ch.scrollHeight);
  if(!keep){$('#dr').classList.add('on');$('#dsc').classList.add('on')}
}
function closeDr(){open=null;$('#dr').classList.remove('on');$('#dsc').classList.remove('on')}
$('#dsc').onclick=closeDr;
const setLines=(t,L)=>{t.invoiceLines=L;t.total=L.reduce((a,l)=>a+(+l[2])*(+l[3]),0)};
$('#dr').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const t=A.trip(open);
  if(b.id==='dx')return closeDr();
  if(b.dataset.dt){dtab=b.dataset.dt;drawer(open,true);return}
  if(b.dataset.a){const a=b.dataset.a;if(a==='devis'){A.setStatus(t.id,'devis');toast('Devis envoyé au client')}if(a==='payA'){A.pay(t.id,'acompte','Virement');toast('Acompte enregistré')}if(a==='payS'){A.pay(t.id,'solde','Virement');toast('Solde enregistré, carnet envoyé')}if(a==='remind'){A.remind(t.id);toast('Relance envoyée')}if(a==='cb'){A.clearCallback(t.id);A.logAct(`${me.n} a rappelé ${cname(A.client(t.clientId))}`,'rappel',t.id);A.save()}return}
  if(b.id==='addl'){const L=(t.invoiceLines||A.quote(t).lines).map(l=>[...l]);L.push(['Nouvelle prestation','',1,0]);setLines(t,L);A.logAct(`${me.n} a ajouté une ligne à la facture ${t.id}`,'facture',t.id);A.save();return}
  if(b.dataset.del){const L=(t.invoiceLines||A.quote(t).lines).map(l=>[...l]);L.splice(+b.dataset.del,1);setLines(t,L);A.logAct(`${me.n} a modifié la facture ${t.id}`,'facture',t.id);A.save();return}
  if(b.dataset.doc){$('#docp').innerHTML=A.doc(t,b.dataset.doc);return}});
$('#dr').addEventListener('change',e=>{const i=e.target.closest('[data-l]');if(!i)return;const t=A.trip(open),L=(t.invoiceLines||A.quote(t).lines).map(l=>[...l]);const f=+i.dataset.f;L[+i.dataset.l][f]=f?Math.max(0,+i.value||0):i.value;setLines(t,L);A.logAct(`${me.n} a modifié la facture ${t.id} (${eur(t.total)})`,'facture',t.id);A.save();toast('Facture mise à jour chez le client')});
$('#dr').addEventListener('submit',e=>{e.preventDefault();const v=$('#dmi').value.trim();if(!v)return;$('#dmi').value='';A.message(open,'agence',v,me.id)});

/* clics de la vue */
$('#view').addEventListener('click',e=>{const b=e.target.closest('[data-open],[data-todo],[data-mail],#sugg button');if(!b)return;
  if(b.dataset.open){dtab='res';drawer(b.dataset.open);return}
  if(b.dataset.mail){mailSel=b.dataset.mail;render();return}
  if(b.dataset.todo){const k=b.dataset.todo,id=b.dataset.id;if(k==='cb'){A.clearCallback(id);A.logAct(`${me.n} a rappelé ${cname(A.client(A.trip(id).clientId))}`,'rappel',id);A.save();toast('Rappel noté comme fait')}else if(k==='devis'){A.setStatus(id,'devis');toast('Devis envoyé')}else if(k==='remind'){A.remind(id);toast('Relance envoyée')}else{dtab='msg';drawer(id)}return}
  if(b.closest('#sugg'))ask(b.textContent)});
$('#view').addEventListener('change',e=>{const p=e.target.dataset.price,u=e.target.dataset.pub;
  if(p){A.updateOffer(p,{price:Math.max(0,+e.target.value)});A.logAct(`${me.n} a passé ${A.st().offers.find(o=>o.id===p).name} à ${eur(+e.target.value)}`,'offre');A.save();toast('Prix mis à jour sur le site')}
  if(u){A.updateOffer(u,{published:e.target.checked});toast(e.target.checked?'Offre publiée':'Offre retirée du site')}
  if(e.target.id==='as'&&e.target.value){A.impersonate(e.target.value);const f=$('#ph');f&&(f.src='index.html#espace')}});
$('#view').addEventListener('submit',e=>{if(e.target.id!=='cf')return;e.preventDefault();const v=$('#cq').value.trim();if(v){$('#cq').value='';ask(v)}});

/* Claude : démonstration d'outils MCP sur les vraies données */
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const findClient=q=>A.st().clients.find(c=>norm(q).includes(norm(c.last))||norm(q).includes(norm(c.first+' '+c.last)));
function ask(q){const conv=$('#conv');if(!conv)return;conv.insertAdjacentHTML('beforeend',`<div class="cm u">${esc(q)}</div><div class="cm c" id="think"><span class="dots"><i></i><i></i><i></i></span></div>`);conv.scrollTop=conv.scrollHeight;
  setTimeout(()=>{const r=answer(q);const th=$('#think');th.removeAttribute('id');th.innerHTML=r;if(ON)G.from(th,{opacity:0,y:10,duration:.5});conv.scrollTop=conv.scrollHeight},900+Math.random()*500)}
function answer(q){const s=A.st(),n=norm(q),T=x=>`<span class="tc2">⚙ ${x}</span>`;
  if(/factur|green ?fee|ajout/.test(n)){const c=findClient(q);if(!c)return 'De quel client s\'agit-il ?';const t=A.tripsOf(c.id).find(t=>!['termine'].includes(t.status));if(!t)return `${esc(cname(c))} n'a pas de voyage en cours.`;
    const L=(t.invoiceLines||A.quote(t).lines).map(l=>[...l]),gf=A.DEST[t.dest].gf||95;L.push(['Green fee supplémentaire',A.DEST[t.dest].c[5]||'Parcours additionnel',t.pax.g,gf]);setLines(t,L);
    const d=t.days.find(d=>!d.g&&d.t.startsWith('Journée libre'))||t.days.find(d=>!d.g&&d!==t.days[0]&&d!==t.days[t.days.length-1]);if(d){d.t=A.DEST[t.dest].c[5]||'Parcours supplémentaire';d.g=1;d.tee='09:20'}
    A.logAct(`Claude a ajouté un green fee à la facture ${t.id} (${eur(t.total)})`,'facture',t.id);A.message(t.id,'agence',`Bonne nouvelle : nous avons ajouté un parcours à ${A.DEST[t.dest].c[5]||'votre programme'}. Votre facture est à jour dans votre espace.`,me.id);
    return `${T(`voir_voyage({ref:"${t.id}"})`)}${T(`modifier_facture({ref:"${t.id}", ajouter:"Green fee", quantite:${t.pax.g}, prix:${gf}})`)}${T(`envoyer_message({ref:"${t.id}"})`)}C'est fait. J'ai ajouté ${t.pax.g} green fee${t.pax.g>1?'s':''} à ${eur(gf)} sur la facture de ${esc(cname(c))}, et le parcours apparaît dans son programme. Nouveau total : <b>${eur(t.total)}</b>. ${esc(c.first)} a reçu un message et voit déjà la facture à jour dans son espace.`}
  if(/relan|solde/.test(n)){const due=s.trips.filter(t=>t.status==='acompte'||t.status==='signe');due.forEach(t=>A.remind(t.id));
    return `${T('lister_reservations({statut:["signe","acompte"]})')}${T(`relancer_solde({refs:[${due.map(t=>'"'+t.id+'"').join(', ')}]})`)}J'ai relancé ${due.length} dossier${due.length>1?'s':''}, chacun avec un email aux couleurs de l'agence :<ul>${due.map(t=>`<li>${esc(cname(A.client(t.clientId)))} : ${eur(t.status==='signe'?Math.round(t.total*.3):t.total-A.paid(t))} ${t.status==='signe'?'(acompte)':'avant le '+fmtD(A.dueDate(t))}</li>`).join('')}</ul>`}
  if(/prix|passe|publi/.test(n)){const o=s.offers.find(o=>n.includes(norm(o.name.split(' ')[0]))&&o.name.length>3)||s.offers.find(o=>n.includes(norm(o.name)));const m=q.replace(/\s/g,'').match(/(\d{3,5})/);if(!o||!m)return 'Quelle offre, et à quel prix ?';
    A.updateOffer(o.id,{price:+m[1],published:true});A.logAct(`Claude a passé ${o.name} à ${eur(+m[1])}`,'offre');A.save();return `${T(`modifier_prix({offre:"${o.id}", prix:${m[1]}})`)}${T(`publier_offre({offre:"${o.id}"})`)}${esc(o.name)} est maintenant à <b>${eur(+m[1])}</b> par personne, en ligne sur le site.`}
  if(/repond|dis a|ecris/.test(n)){const c=findClient(q);if(!c)return 'À quel client ?';const t=A.tripsOf(c.id).find(t=>t.status!=='termine');const txt=`Bonjour ${c.first}, ${q.split(/que |:/).slice(1).join(' ').trim()||'tout est en ordre pour votre voyage'}. Belle journée, ${me.n}`;A.message(t.id,'agence',txt,me.id);
    return `${T(`envoyer_message({ref:"${t.id}"})`)}Message envoyé à ${esc(cname(c))} : « ${esc(txt)} ». Il apparaît dans son espace client.`}
  if(/resum|journee|aujourd|activit/.test(n)){const T2=todos();return `${T('lister_reservations({periode:"aujourd\'hui"})')}${T('lister_activite({limite:20})')}Voici votre journée :<ul><li>${s.trips.filter(t=>t.status==='demande').length} nouvelle(s) demande(s), dont ${esc(cname(A.client((s.trips.find(t=>t.status==='demande')||{}).clientId))||'aucune')}</li><li>${s.trips.filter(t=>t.callback).length} rappel(s) demandé(s)</li><li>${eur(s.trips.reduce((a,t)=>a+A.paid(t),0))} encaissés au total</li><li>${T2.length} tâche(s) à traiter dans « Aujourd'hui »</li></ul>`}
  return 'Je peux par exemple résumer la journée, modifier une facture, relancer les soldes, changer le prix d\'une offre ou écrire à un client.'}

A.on(()=>{const a=A.st().activity[0];render();lastAct=a&&a.at});
lastAct=(A.st().activity[0]||{}).at;
}
