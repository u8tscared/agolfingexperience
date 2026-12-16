/* AGE Studio — espace équipe d'A Golfing Experience
   Toutes les données passent par AGE (assets/store.js) : le site, l'espace client,
   le Studio et Claude (serveur MCP) lisent et écrivent la même chose. */
(()=>{
const A=window.AGE;if(!A)return;
if(A.SL)A.SL.demande='Demande de devis'; /* ce qui vient du site, ce sont des demandes de devis, pas des réservations */
const {esc,eur,fmtD,fmtDS,iso,parse,addDays,today,ago,uid}=A.util;
const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)];
const G=window.gsap,RM=matchMedia('(prefers-reduced-motion:reduce)').matches,ON=!!G&&!RM;
const MOB=()=>matchMedia('(max-width:760px)').matches;
const T0=Date.now();setTimeout(()=>{if(typeof me!=='undefined'&&me&&A.mode()==='live')syncHTML()},9500);
const liveKey=()=>{try{return localStorage.getItem('age.live.key')||''}catch(e){return ''}};
A.injectDocCSS();

/* ---------- icônes (trait 1,5 px, famille unique) ---------- */
const P={
 today:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
 me:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21c1.4-3.9 4.3-6 7.5-6s6.1 2.1 7.5 6"/>',
 trips:'<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.5A2.5 2.5 0 0 1 11 3h2a2.5 2.5 0 0 1 2.5 2.5V7M3 12.5h18M10 12.5v2h4v-2"/>',
 clients:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.6 3.6-5.6 6.5-5.6s5.5 2 6.5 5.6"/><path d="M15.5 4.7a3.5 3.5 0 0 1 0 6.6M17.6 14.7c1.9.8 3.2 2.6 3.9 5.3"/>',
 offers:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.6" cy="7.6" r="1.4"/>',
 docs:'<path d="M14 3H6.5A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V9z"/><path d="M14 3v6h6M8.5 13h7M8.5 17h4.5"/>',
 invoice:'<path d="M5.5 3h13v18l-2.6-1.6L13.3 21l-2.6-1.6L8.1 21l-2.6-1.6z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
 contract:'<path d="M14 3H6.5A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V9z"/><path d="M14 3v6h6"/><path d="M8 17c1.2-1.6 2-2.4 2.6-2.4.9 0 .4 2.4 1.4 2.4.7 0 1.2-1 2-1 .6 0 .9.6 2 .6"/>',
 book:'<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3M8.5 7.5h7"/>',
 card:'<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.8 6.8 8.2 6.2 8.2-6.2"/>',
 team:'<circle cx="12" cy="7.5" r="3"/><circle cx="5" cy="10" r="2.2"/><circle cx="19" cy="10" r="2.2"/><path d="M6.8 20c.7-3.3 2.8-5.3 5.2-5.3s4.5 2 5.2 5.3M1.8 18c.4-2 1.6-3.2 3.2-3.2M22.2 18c-.4-2-1.6-3.2-3.2-3.2"/>',
 spark:'<path d="M12 2.8v4.4M12 16.8v4.4M2.8 12h4.4M16.8 12h4.4M5.5 5.5l3.1 3.1M15.4 15.4l3.1 3.1M5.5 18.5l3.1-3.1M15.4 8.6l3.1-3.1"/>',
 plug:'<path d="M9 2.5V7M15 2.5V7M6.5 7h11v3.5a5.5 5.5 0 0 1-11 0zM12 16v5.5"/>',
 cal:'<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><circle cx="8" cy="14" r=".6"/><circle cx="12" cy="14" r=".6"/><circle cx="16" cy="14" r=".6"/>',
 cloud:'<path d="M7 18.5a4.5 4.5 0 1 1 .7-8.95A6 6 0 0 1 19.3 11 3.75 3.75 0 0 1 18 18.5z"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2.2h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 file:'<path d="M14 3H6.5A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V9z"/><path d="M14 3v6h6"/>',
 phone:'<path d="M5.2 3.5h3.3l1.8 4.6-2.2 1.4a11 11 0 0 0 6.4 6.4l1.4-2.2 4.6 1.8v3.3a2 2 0 0 1-2.2 2A17 17 0 0 1 3.2 5.7a2 2 0 0 1 2-2.2z"/>',
 chat:'<path d="M20.5 11.5a8 8 0 0 1-11.8 7.1L3.5 20l1.4-4.8a8 8 0 1 1 15.6-3.7z"/>',
 euro:'<path d="M17.5 6.5a7 7 0 1 0 0 11"/><path d="M4 10h9.5M4 14h9.5"/>',
 flag:'<path d="M6 21V3.5"/><path d="M6 4h11.5l-2.8 4.2L17.5 12.5H6"/><path d="M3.5 21h7"/>',
 plane:'<path d="M10.5 13.5 4 11l1.5-1.5 7 1 4.2-4.2a2.1 2.1 0 0 1 3 3L15.5 13.5l1 7L15 22l-2.5-6.5-3 3v2.5l-1.5 1-1-3.5-3.5-1 1-1.5H7z"/>',
 check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 minus:'<path d="M5 12h14"/>',
 copy:'<rect x="8.5" y="8.5" width="12.5" height="12.5" rx="2.5"/><path d="M15.5 8.5V5.5A2.5 2.5 0 0 0 13 3H5.5A2.5 2.5 0 0 0 3 5.5V13a2.5 2.5 0 0 0 2.5 2.5h3"/>',
 download:'<path d="M12 3.5v12M7 10.5l5 5 5-5M4.5 20.5h15"/>',
 ext:'<path d="M14 4h6v6M20 4l-8.5 8.5M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
 pen:'<path d="M16.3 3.7a2.3 2.3 0 0 1 3.3 3.3L8.5 18.1 4 19.5l1.4-4.5z"/><path d="M14.5 5.5l3.3 3.3"/>',
 trash:'<path d="M4 6.5h16M10 11v6M14 11v6M6 6.5l1 13.5h10l1-13.5M9 6.5V4h6v2.5"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
 arrow:'<path d="M5 12h14M13.5 6.5 19 12l-5.5 5.5"/>',
 back:'<path d="M19 12H5M10.5 6.5 5 12l5.5 5.5"/>',
 right:'<path d="m9.5 6 6 6-6 6"/>',
 left:'<path d="m14.5 6-6 6 6 6"/>',
 more:'<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
 bell:'<path d="M6 9a6 6 0 0 1 12 0c0 6.5 2.5 8.5 2.5 8.5h-17S6 15.5 6 9z"/><path d="M10.2 20.5a2 2 0 0 0 3.6 0"/>',
 logout:'<path d="M9.5 20.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5h3.5M16 16.5l4.5-4.5L16 7.5M20.5 12H9.5"/>',
 pin:'<path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
 star:'<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
 image:'<rect x="3" y="3.5" width="18" height="17" rx="2.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="m21 15.5-5-5-11 10"/>',
 link:'<path d="M10 13.5a4.5 4.5 0 0 0 6.8.5l2.7-2.7a4.5 4.5 0 0 0-6.4-6.4L11.6 6.4"/><path d="M14 10.5a4.5 4.5 0 0 0-6.8-.5l-2.7 2.7a4.5 4.5 0 0 0 6.4 6.4l1.5-1.5"/>',
 send:'<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"/>',
 moon:'<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.3 6.3 0 0 0 10 10z"/>',
 meal:'<path d="M7 3v7.5M5 3v4.5a2 2 0 0 0 4 0V3M7 10.5V21M17 21V3c-2 1-3.3 3.3-3.3 6.5V14H17"/>',
 globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.2-3.5-8.5S9.6 5.9 12 3.5z"/>',
 key:'<circle cx="8" cy="15" r="4.5"/><path d="M11.3 11.7 20 3M16.5 6.5l2.5 2.5M14.5 8.5l2 2"/>',
 upload:'<path d="M12 15.5v-12M7 8.5l5-5 5 5M4.5 20.5h15"/>',
 grip:'<circle cx="9" cy="6" r=".9"/><circle cx="15" cy="6" r=".9"/><circle cx="9" cy="12" r=".9"/><circle cx="15" cy="12" r=".9"/><circle cx="9" cy="18" r=".9"/><circle cx="15" cy="18" r=".9"/>',
 trend:'<path d="M3 17l6-6 4 4 7.5-7.5"/><path d="M15 7.5h5.5V13"/>',
 wallet:'<path d="M19 7V5.5A1.5 1.5 0 0 0 17.5 4h-12A2.5 2.5 0 0 0 3 6.5v11A2.5 2.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/><path d="M21 10h-5a2.5 2.5 0 0 0 0 5h5z"/>',
 lock:'<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
 home:'<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v11.5h13V9"/>',
 install:'<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M12 7.5v7M9 11.5l3 3 3-3M10.5 18.5h3"/>',
 layers:'<path d="m12 3.5 9 4.5-9 4.5L3 8z"/><path d="m3 12.5 9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"/>',
 dup:'<rect x="8.5" y="8.5" width="12.5" height="12.5" rx="2.5"/><path d="M15.5 8.5V5.5A2.5 2.5 0 0 0 13 3H5.5A2.5 2.5 0 0 0 3 5.5V13a2.5 2.5 0 0 0 2.5 2.5h3M14.7 12v6M11.7 15h6"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21c1.4-3.9 4.3-6 7.5-6s6.1 2.1 7.5 6"/>',
 refresh:'<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6l2.5 2.5"/><path d="M20.5 3.5v5h-5"/>',
 tool:'<path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-1.5 1.5L14 9M14.5 6.5 13 5l1.5-1.5L20 9"/><path d="M13.5 10.5 4.7 19.3a1.8 1.8 0 0 1-2.5-2.5L11 8"/>'
};
const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n]||''}</svg>`;

/* ---------- formats ---------- */
const nf=n=>Math.round(n).toLocaleString('fr-FR');
const money=(n,cls='')=>`<span class="fig ${cls}" data-v="${Math.round(n)}"><span class="nv">${nf(n)}</span><span class="cu">€</span></span>`;
const cname=c=>c?(c.group?`${c.first} ${c.last}`:`${c.first} ${c.last}`):'Client';
const plural=(n,s,p)=>`${n} ${n>1?(p||s+'s'):s}`;
const daysTo=d=>Math.round((parse(d)-today())/864e5);
const inDays=d=>{const n=daysTo(d);return n===0?'aujourd\'hui':n===1?'demain':n>0?`dans ${n} jours`:n===-1?'hier':`il y a ${-n} jours`};
const DOWL=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],MOL=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],MOS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const longDate=d=>`${DOWL[d.getDay()]} ${d.getDate()} ${MOL[d.getMonth()]}`;
const nowISO=()=>new Date().toISOString();
const since=t=>{const d=Math.round((Date.now()-new Date(t))/864e5);return d<1?'depuis aujourd\'hui':d<60?`depuis ${d} jour${d>1?'s':''}`:d<730?`depuis ${Math.round(d/30.4)} mois`:`depuis ${Math.round(d/365)} ans`};
const toast=(t,icn='check')=>{const e=$('#toast');e.innerHTML=ic(icn,'s')+`<span>${esc(t)}</span>`;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3200)};

/* ---------- équipe ---------- */
const MC={sophie:'#1652a8',stephane:'#042662',steve:'#2b6e74',christie:'#94653f'};
const PAL=['#5b4b8a','#2f7d6d','#8a4f5c','#3d5a80','#6d6a3b'];
const roster=()=>{const s=A.st();if(Array.isArray(s.team))return s.team;if(!Array.isArray(s.staff))s.staff=[];return s.staff};
const team=()=>{const base=A.TEAM.map(t=>({...t,c:MC[t.id]||t.c}));const extra=(Array.isArray(A.st().team)?A.st().team:(A.st().staff||[])).filter(x=>x&&x.id&&!base.some(b=>b.id===x.id));return base.concat(extra.map((x,k)=>({c:PAL[k%PAL.length],...x})))};
const member=id=>team().find(t=>t.id===id);
const online=m=>me&&m.id===me.id||A.st().activity.some(a=>a.who===m.id&&Date.now()-new Date(a.at)<15*6e4);
/* visage d'un membre : sa photo (choisie dans le Studio) ou, à défaut, son parcours fétiche */
const MIMG={sophie:'navarino',stephane:'druids',steve:'kclub',christie:'penina'},XIMG=['marbella','samanah','maurice','termegarda','anahita'],FAV={navarino:'Costa Navarino',druids:'Druids Glen',kclub:'The K Club',penina:'Penina',marbella:'Marbella',samanah:'Samanah',maurice:'Île Maurice',termegarda:'Terme di Garda',anahita:'Anahita'};
const faceOwn=m=>{try{return localStorage.getItem('age.face.'+m.id)||m.photo||''}catch(e){return m.photo||''}};
const favOf=m=>MIMG[m.id]||XIMG[[...m.id].reduce((a,c)=>a+c.charCodeAt(0),0)%XIMG.length];
const faceOf=m=>faceOwn(m)||new URL(`img/${favOf(m)}.webp`,location.href).href;
const mono=(m,cls='',pres)=>m?`<span class="mg nmp ${cls} ${pres?(online(m)?'on':'off'):''}" style="--c:${m.c}" title="${esc(m.n)}">${esc(m.n)}</span>`:'';
const cmono=(c,cls='')=>{if(!c)return '';const i=c.group?(c.last.replace(/^des?\s+|^du\s+/i,'')[0]||'G'):(c.first[0]+(c.last[0]||''));return `<span class="mg cl ${cls}" title="${esc(cname(c))}"><b>${esc(i.toUpperCase())}</b></span>`};
const whoOf=a=>{const r=A.who(a),w=(a&&a.who)||'';const m=w&&!w.startsWith('client:')?member(w):null;const cl=w.startsWith('client:')?A.client(w.slice(7)):null;
  let label=r.label;if(m)label=a.via==='claude'?`${m.n} via Claude`:m.n;return{...r,k:m?'team':r.k,m,cl,label}};
const avOf=(a,cls='sm')=>{const w=whoOf(a);if(w.m)return mono(w.m,cls);if(w.cl)return cmono(w.cl,cls);if(w.k==='claude')return `<span class="mg ai ${cls}" style="--c:#c2643f">${brand('claude')}</span>`;return `<span class="mg st ${cls}" style="color:#8a96ae">${ic('globe','s')}</span>`};
const chanOf=a=>a.via==='claude'?'claude':a.via==='studio'?'studio':(a.who||'').startsWith('client:')?'client':'site';
const CHAN={studio:['Studio','home'],claude:['Claude','spark'],client:['Client','user'],site:['Site','globe']};
const viaTag=a=>{const c=chanOf(a);return `<span class="via ${c}">${ic(CHAN[c][1])}${CHAN[c][0]}</span>`};

/* ---------- état de l'interface ---------- */
let view='home',memSel=null,tripV='list',stF='all',palSel=0,me=null,open=null,dtab='res',mailSel=null,offSel=null,docSel=null,docEdit=false,docF='all',docTab='docs',teamTab='members',jfP='all',jfC='all',pipeF='all',cq='',oq='',wkOff=0,lastAct=null,mcpTeam=null,instEvt=null;
const V=[
 ['grp','Agence'],['home','Tableau de bord','home'],['trips','Dossiers','trips'],['docs','Factures et devis','invoice'],['quote','Atelier de devis','pen'],['offers','Offres','offers'],['photos','Photos','image'],['clients','Clients','clients'],['mail','Emails','mail'],['int','Intégrations','plug'],
 ['grp','Équipe'],['@team'],['team','Journal de l\'équipe','clock'],['@claude','Claude','spark']];
const VN={me:'Mon espace',home:'Tableau de bord',trips:'Dossiers',docs:'Factures et devis',quote:'Atelier de devis',offers:'Offres',photos:'Photos',clients:'Clients',mail:'Emails',team:'Journal de l\'équipe',claude:'Claude',int:'Intégrations'};
const TABS=['home','trips','docs','offers'];
const TITLES={home:['Aujourd\'hui',()=>`Bonjour <em>${esc(me?me.n:'')}</em>`],me:['Équipe',()=>{const M=member(memSel);return M&&M.id!==me.id?`Espace <em>de ${esc(M.n)}</em>`:`Mon <em>espace</em>`}],trips:['Agence',()=>`Dossiers`],clients:['Agence',()=>`Clients`],offers:['Agence',()=>offSel?`Éditer <em>l'offre</em>`:`Offres`],photos:['Agence',()=>`Média<em>thèque</em>`],docs:['Agence',()=>`Factures <em>et devis</em>`],quote:['Agence',()=>`Atelier <em>de devis</em>`],mail:['Agence',()=>`Emails <em>envoyés</em>`],team:['Équipe',()=>`L'<em>équipe</em>`],claude:['Équipe',()=>`Claude <em>et MCP</em>`],int:['Agence',()=>`Intégra<em>tions</em>`]};

/* ---------- tâches ---------- */
function todos(only){const s=A.st(),T=[],soon=iso(addDays(today(),45));
  s.trips.forEach(t=>{if(only&&t.advisor!==only)return;const c=A.client(t.clientId);if(!c)return;const last=t.messages[t.messages.length-1];
    if(t.callback)T.push({i:'phone',tone:'r',ti:`Rappeler ${cname(c)}`,sub:`${t.callback.slot}${c.phone?' · '+c.phone:''}`,id:t.id,a:'cb',l:'C\'est fait'});
    if(t.status==='demande')T.push({i:'contract',tone:'b',ti:`Préparer le devis de ${cname(c)}`,sub:`${A.DEST[t.dest].n}, ${plural(t.pax.g,'golfeur')}, ${t.nights} nuits`,id:t.id,a:'devis',l:'Envoyer'});
    if(last&&last.from==='client')T.push({i:'chat',tone:'w',ti:`Répondre à ${cname(c)}`,sub:last.text,id:t.id,a:'msg',l:'Répondre'});
    if(t.status==='signe')T.push({i:'euro',tone:'',ti:`Acompte attendu · ${cname(c)}`,sub:`${eur(A.payPlan(t).deposit)}, devis signé ${t.signed?ago(t.signed.at):''}`,id:t.id,a:'remind',l:'Relancer'});
    if(t.status==='acompte'&&A.dueDate(t)<=soon&&t.total-A.paid(t)>0.5)T.push({i:'wallet',tone:'',ti:`Solde à encaisser · ${cname(c)}`,sub:`${eur(t.total-A.paid(t))} avant le ${fmtD(A.dueDate(t))}`,id:t.id,a:'remind',l:'Relancer'})});
  return T}
const taskHTML=x=>{const t=A.trip(x.id),m=t&&member(t.advisor);return `<div class="task tk-go" data-open="${x.id}" role="button" tabindex="0" title="Ouvrir le dossier"><span class="ti ${x.tone}">${ic(x.i)}</span><div><b>${esc(x.ti)}</b><span>${esc(x.sub)}</span></div>${m?mono(m,'xs'):''}<button class="btn g s" data-todo="${x.a}" data-id="${x.id}">${esc(x.l)}</button></div>`};

/* ---------- petits graphiques SVG ---------- */
function spark(vals,col='#1652a8',fill=true){const w=240,h=46,mx=Math.max(1,...vals),n=vals.length-1||1;const pts=vals.map((v,k)=>[k/n*w,h-4-(v/mx)*(h-10)]);
  const d=pts.map((p,k)=>(k?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');const g='g'+Math.random().toString(36).slice(2,7);const l=pts[pts.length-1];
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".16"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>${fill?`<path d="${d} L${w} ${h} L0 ${h}Z" fill="url(#${g})"/>`:''}<path class="ln" d="${d}" fill="none" stroke="${col}" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><circle cx="${l[0]}" cy="${l[1]}" r="2.5" fill="${col}"/></svg>`}
function bars(vals,labels,col='#fff'){const w=240,h=46,mx=Math.max(1,...vals),bw=w/vals.length;
  return `<svg class="spark" style="height:62px" viewBox="0 0 ${w} ${h+12}" preserveAspectRatio="none" aria-hidden="true">${vals.map((v,k)=>{const bh=Math.max(2,(v/mx)*(h-6));return `<rect class="br" x="${k*bw+bw*.22}" y="${h-bh}" width="${bw*.56}" height="${bh}" rx="2" fill="${col}" opacity="${v?.85:.25}"/><text x="${k*bw+bw/2}" y="${h+11}" text-anchor="middle" font-size="8.5" font-family="Lato,Arial" fill="${col}" opacity=".6">${labels[k]}</text>`}).join('')}</svg>`}

/* courbe lissée sans dépassement (monotone) : points [x,y] en % */
function smoothD(P){const n=P.length;if(n<2)return '';const dx=[],m=[],t=[];for(let i=0;i<n-1;i++){dx[i]=P[i+1][0]-P[i][0];m[i]=(P[i+1][1]-P[i][1])/(dx[i]||1)}
  t[0]=m[0];t[n-1]=m[n-2];for(let i=1;i<n-1;i++)t[i]=m[i-1]*m[i]<=0?0:(m[i-1]+m[i])/2;
  for(let i=0;i<n-1;i++){if(!m[i]){t[i]=t[i+1]=0;continue}const a=t[i]/m[i],b=t[i+1]/m[i],s=a*a+b*b;if(s>9){const k=3/Math.sqrt(s);t[i]=k*a*m[i];t[i+1]=k*b*m[i]}}
  let d=`M${P[0][0].toFixed(2)} ${P[0][1].toFixed(2)}`;for(let i=0;i<n-1;i++){const h=dx[i]/3;d+=` C${(P[i][0]+h).toFixed(2)} ${(P[i][1]+t[i]*h).toFixed(2)} ${(P[i+1][0]-h).toFixed(2)} ${(P[i+1][1]-t[i+1]*h).toFixed(2)} ${P[i+1][0].toFixed(2)} ${P[i+1][1].toFixed(2)}`}return d}
/* grande courbe du tableau de bord : volume par mois de départ, repère « aujourd'hui » */
function areaChart(vals,labels,cur,full){const n=vals.length,sm=vals.map((v,k)=>.5*v+.25*(vals[k-1]!=null?vals[k-1]:v)+.25*(vals[k+1]!=null?vals[k+1]:v)),mx=Math.max(1,...sm)*1.12,X=k=>(k+.5)/n*100,Y=v=>100-v/mx*100;
  const P=sm.map((v,k)=>[X(k),Y(v)]),line=smoothD([[0,P[0][1]],...P,[100,P[n-1][1]]]),area=`${line} L100 100 L0 100Z`,pk=vals.indexOf(Math.max(...vals)),lb=(full||labels)[pk];
  return `<div class="dac"><div class="dac-c"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="acg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8fb2f0" stop-opacity=".6"/><stop offset=".55" stop-color="#3f73c9" stop-opacity=".2"/><stop offset="1" stop-color="#1652a8" stop-opacity="0"/></linearGradient></defs>
   ${[25,50,75].map(y=>`<line x1="0" x2="100" y1="${y}" y2="${y}" class="gl"/>`).join('')}<path d="${area}" fill="url(#acg)"/><path d="${line}" class="cv"/></svg>
   <span class="dnow" style="left:${X(cur)}%"></span><span class="dpt dnow-p" style="left:${X(cur)}%;top:${Y(sm[cur])}%"></span>
   ${vals[pk]?`<span class="dpt pk${pk<n/4?' l':pk>n*3/4?' r':''}" style="left:${X(pk)}%;top:${Y(sm[pk])}%"><b><small>${esc(lb)}</small>${nf(vals[pk])} €</b></span>`:''}</div>
   <div class="dac-x">${labels.map((l,k)=>`<span class="${k===cur?'on':''}">${l}</span>`).join('')}</div></div>`}
/* anneau de règlement : part du volume en cours déjà encaissée */
function dRing(pct){return `<svg class="drg" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="tr"/><circle cx="60" cy="60" r="52" class="vl" pathLength="100" style="--p:${100-pct}"/></svg>`}
/* ---------- connexion d'un membre ---------- */
function gateHTML(){const s=A.st();
  $('#team').innerHTML=team().map((m,k)=>{const n=s.trips.filter(t=>t.advisor===m.id&&t.status!=='termine').length,la=s.activity.find(a=>a.who===m.id);
    return `<button data-id="${esc(m.id)}" style="--c:${m.c}"><span class="gn">${String(k+1).padStart(2,'0')}</span><b class="nm">${esc(m.n)}</b><span class="sub">${n?plural(n,'dossier')+' en cours':m.email?esc(m.email):'Aucun dossier'}${la?' · '+ago(la.at):''}</span><i>${ic('arrow','s')}</i></button>`}).join('');
  $('#gft').innerHTML=A.mode()==='live'?(liveKey()?'Version réelle · données de l\'agence':'Version réelle non connectée : ouvrez le lien <code>?live=…</code> fourni, ou <button data-gm="demo">revenez à la démo</button>'):'Données de démonstration · rien n\'est envoyé aux clients'}
gateHTML();
let saved=null;try{saved=sessionStorage.getItem('age.team')}catch(e){}
function enter(id,first){me=member(id);if(!me)return;try{sessionStorage.setItem('age.team',id)}catch(e){}
  A.setActor({who:me.id,via:'studio'});
  if(!first){const la=A.st().activity.find(a=>a.who===id&&a.k==='equipe'&&/^Connexion/.test(a.text));if(!la||Date.now()-new Date(la.at)>36e5){A.logAct('Connexion au Studio','equipe');A.save()}}
  meHTML();const g=$('#gate');
  if(ON&&!first){G.to('#gate .g-in',{opacity:0,y:-30,duration:.5,ease:'power2.in'});G.to(g,{yPercent:-100,duration:1,delay:.25,ease:'expo.inOut',onComplete:()=>{G.set(g,{clearProps:'all'});G.set('#gate .g-in',{clearProps:'all'});g.style.display='none'}})}else g.style.display='none';
  render(true)}
function leave(){closeAll();try{sessionStorage.removeItem('age.team')}catch(e){}me=null;A.setActor(null);gateHTML();const g=$('#gate');g.style.display='';
  if(ON){G.fromTo(g,{yPercent:-100},{yPercent:0,duration:.9,ease:'expo.inOut'});G.fromTo('#gate .g-team button',{opacity:0,y:24},{opacity:1,y:0,duration:.9,delay:.5,stagger:.06,ease:'expo.out',clearProps:'transform,opacity'})}}
$('#gft').onclick=e=>{if(e.target.closest('[data-gm]'))A.setMode('demo')};
$('#team').onclick=e=>{const b=e.target.closest('button');b&&enter(b.dataset.id)};

function meHTML(){if(!me)return;
  $('#me').innerHTML=`${mono(me,'dk',true)}<div><b>${esc(me.n)}</b><span>${A.mode()==='live'?'Version réelle':'Démonstration'}</span></div><button data-act="leave" aria-label="Changer de membre" title="Changer de membre">${ic('logout','s')}</button>`;
  $('#topme').innerHTML=mono(me,'sm dk',true);$('#topme').title=`${me.n} · menu, changer de membre`}

/* ---------- haut de page ---------- */
$$('#mode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===A.mode()));
$('#mode').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.m!==A.mode())switchMode(b.dataset.m)};
$('#site').innerHTML=`${ic('ext','s')}Voir le site`;
function syncHTML(){const lv=A.live&&A.live.on,live=A.mode()==='live';$('#sync').className='sync'+(lv?' lv':live?' wt':'');$('#sync').innerHTML=`<i></i>${lv?'En direct':live?(liveKey()?'Connexion…':'Non connecté'):'Synchronisé entre onglets'}`;$('#sync').title=lv?'Version réelle : le Studio, le site et Claude partagent la même base':live?'Version réelle sans connexion à la base':'Démonstration : les onglets ouverts de ce navigateur se mettent à jour ensemble';
  $('#mode').title=A.mode()==='live'?'Vous êtes sur la version réelle de l\'agence':'Vous êtes sur les données de démonstration';
  const lb=$('#lvb'),fail=live&&liveKey()&&!lv&&Date.now()-T0>9000;if(fail){$('#sync').className='sync wt';$('#sync').innerHTML='<i></i>Connexion impossible'}
  lb.innerHTML=fail?`<div class="lvb">${ic('key')}<div><b>La version réelle ne répond pas.</b><p>La clé enregistrée dans ce navigateur n'a pas permis de charger les données de l'agence (clé erronée ou réseau coupé). Rien n'a été modifié.</p></div><button class="btn g s" data-act="lvkey">Changer de clé</button><button class="btn s" data-act="mode">Revenir à la démo</button></div>`:live&&!liveKey()?`<div class="lvb">${ic('key')}<div><b>Version réelle non connectée.</b><p>Ce navigateur n'a pas la clé de l'agence : rien ne s'affiche tant qu'elle manque. Ouvrez le lien <code>?live=…</code> fourni, ou revenez à la démonstration.</p></div><button class="btn g s" data-act="lvkey">Saisir le lien</button><button class="btn s" data-act="mode">Revenir à la démo</button></div>`:''}
/* Démo / Réel : on ne bascule en réel que si la clé de l'agence est connue */
function switchMode(m){if(m==='demo'){A.setMode('demo');return}if(liveKey()){A.setMode('live');return}liveSheet()}
function liveSheet(){sheet(`<form id="lvf"><div class="sh-h"><div><span class="lbl">Version réelle</span><h3>Ouvrir les <em>vraies données</em></h3></div><button type="button" class="btn g ib" data-close aria-label="Fermer">${ic('x','s')}</button></div>
  <div class="sh-b"><p class="mute">Le Studio affiche pour l'instant la <b>démonstration</b> : des clients et des dossiers fictifs, rien n'est envoyé. La version réelle s'ouvre avec le lien personnel de l'agence, de la forme <code>…/admin.html?live=&lt;clé&gt;</code>. Ce navigateur ne l'a pas encore reçu.</p>
  <ol class="guide" style="margin-top:16px"><li><div><b>Ouvrez le lien fourni</b><p>Il mémorise la clé dans ce navigateur ; ensuite, « Réel » suffit.</p></div></li><li><div><b>Ou collez-le ici</b><p>Le lien complet ou la clé seule.</p></div></li></ol>
  <label class="field" style="margin-top:14px"><span>Lien ou clé de la version réelle</span><input class="inp" name="k" autocomplete="off" spellcheck="false" placeholder="https://…/admin.html?live=…"></label>
  <p class="note" style="margin-top:12px">${ic('lock','s')}<span>Sans clé, la version réelle resterait vide : le Studio reste donc en démonstration.</span></p></div>
  <div class="sh-f"><button type="button" class="btn g" data-close>Rester en démo</button><button class="btn">${ic('key','s')}Ouvrir la version réelle</button></div></form>`)}


/* ---------- navigation ---------- */
function counts(){const s=A.st(),X={};for(const k in EXTC)try{X[k]=EXTC[k]()}catch(e){}return{...X,home:todos().length,me:me?todos(me.id).length:0,trips:s.trips.filter(t=>t.status==='demande').length,docs:s.trips.filter(t=>['signe','acompte'].includes(t.status)).length}}
function navHTML(){const C=counts(),s=A.st(),td=iso(today());
  const mb=m=>{const cur=view==='me'&&(memSel||me.id)===m.id,n=todos(m.id).length;return `<button class="mem-b" data-v="me" data-mem="${esc(m.id)}" aria-current="${cur}" title="Espace de ${esc(m.n)}">${mono(m,'xs dk')}<span class="l">${esc(m.n)}${m.id===me.id?'<small>vous</small>':''}</span>${n&&m.id===me.id?`<span class="cnt">${n}</span>`:''}<i class="dot ${online(m)?'on':''}" title="${online(m)?'En ligne':'Hors ligne'}"></i></button>`};
  $('#nav').innerHTML=V.map(v=>v[0]==='grp'?(XG[v[1]]?grpBtn(v[1],C):`<p class="grp">${v[1]}</p>`):XV[v[0]]&&fold(XV[v[0]])&&view!==v[0]?'':v[0]==='@claude'?'':v[0]==='@team'?team().map(mb).join('')+`<button data-act="invite" class="inv-b" title="Inviter un membre">${ic('plus')}<span class="l">Inviter un membre</span></button>`:`<button data-v="${v[0]}" aria-current="${view===v[0]}" title="${esc(v[1])}">${ic(v[2])}<span class="l">${v[1]}</span>${C[v[0]]?`<span class="cnt ${v[0]==='trips'?'h':''}">${C[v[0]]}</span>`:''}</button>`).join('');
  const ca=s.activity.filter(a=>a.via==='claude'),cd=ca.filter(a=>(a.at||'').slice(0,10)===td).length,lv=A.live&&A.live.on;
  $('#nav').insertAdjacentHTML('beforeend',`<span class="sb-sp"></span><button class="sb-cl" data-v="claude" aria-current="${view==='claude'}"><b>${ic('spark','s')}Claude via MCP</b><span>${cd?`${plural(cd,'action')} faite${cd>1?'s':''} depuis l'app Claude aujourd'hui, signée${cd>1?'s':''} au prénom.`:ca.length?`${plural(ca.length,'action')} faite${ca.length>1?'s':''} depuis l'app Claude, tracée${ca.length>1?'s':''} ici.`:'Claude travaille depuis son app : guide de connexion et suivi.'}</span></button>`);
  const L={home:'Accueil',trips:'Dossiers',docs:'Factures',offers:'Offres'};
  $('#tb').innerHTML=TABS.map(k=>{const v=V.find(x=>x[0]===k);return `<button data-v="${k}" aria-current="${view===k}">${ic(v[2])}${L[k]}${k==='trips'&&C.trips?`<span class="cnt">${C.trips}</span>`:''}</button>`}).join('')+`<button data-act="more" aria-current="${!TABS.includes(view)}">${ic('more')}Plus</button>`;
  const crumb=view==='me'?(memSel&&memSel!==me.id?['Équipe',member(memSel).n]:['Équipe','Mon espace']):view==='offers'&&offSel?['Offres',(A.st().offers.find(o=>o.id===offSel)||{}).name||'Offre']:[VN[view]];
  $('#crumb').innerHTML=`<button data-v="home">Studio</button>${crumb.map((c,k)=>`${ic('right','s')}${k===crumb.length-1?`<b>${esc(c)}</b>`:`<button data-v="${view==='offers'?'offers':view==='me'?'team':view}">${esc(c)}</button>`}`).join('')}`}
const go=(v,mem)=>{mem=v==='me'?(mem&&mem!==me.id?mem:null):null;if(v===view&&!offSel&&mem===memSel)return;view=v;memSel=mem;if(v!=='offers')offSel=null;closeAll();closePal();render(true);scrollTo(0,0)};
$('#nav').onclick=e=>{const gb=e.target.closest('button[data-grp]');if(gb){const k=gb.dataset.grp;localStorage.setItem('age.sb.fold.'+k,fold(k)?'0':'1');render();return}const b=e.target.closest('button[data-v]');if(b){if(offSel)view='';offSel=null;if(b.dataset.v==='team')teamTab='journal';go(b.dataset.v,b.dataset.mem)}};
$('#crumb').onclick=e=>{const b=e.target.closest('button[data-v]');if(b){offSel=null;view='';go(b.dataset.v)}};
$('#tb').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v){if(offSel)view='';offSel=null;go(b.dataset.v)}else moreSheet()};
$('#topme').onclick=()=>moreSheet();
addEventListener('scroll',()=>$('#hdr').classList.toggle('sc',scrollY>4),{passive:true});

/* ---------- rendu, sans perdre la saisie en cours ---------- */
function render(anim){if(!me)return;navHTML();syncHTML();
  const T=TITLES[view];$('#kick').textContent=T[0]==='Aujourd\'hui'?longDate(new Date()):T[0];$('#ttl').innerHTML=T[1]();$('#tact').innerHTML=(TACT[view]||(()=>''))();
  const ae=document.activeElement,key=ae&&ae.dataset&&ae.dataset.k,val=ae&&'value' in ae?ae.value:null,sel=ae&&ae.selectionStart!=null?[ae.selectionStart,ae.selectionEnd]:null;
  const sc={};['.db','.paper','.mlist','.msgs','.sh-b'].forEach(q=>{const n=$(q);if(n)sc[q]=n.scrollTop});
  const y=scrollY;$('#view').innerHTML=VIEWS[view]();
  if(open)drawer(true);
  if(key){const n=$(`[data-k="${CSS.escape(key)}"]`);if(n){if(val!=null&&n.type!=='checkbox'&&n.tagName!=='SELECT')n.value=val;n.focus({preventScroll:true});if(sel)try{n.setSelectionRange(sel[0],sel[1])}catch(e){}}}
  Object.keys(sc).forEach(q=>{const n=$(q);if(n)n.scrollTop=sc[q]});
  if(anim&&ON){G.fromTo('#view>*',{opacity:0,y:22},{opacity:1,y:0,duration:.9,stagger:.06,ease:'expo.out',clearProps:'transform,opacity'});
    G.fromTo('#ttl',{opacity:0,y:12},{opacity:1,y:0,duration:.8,ease:'expo.out',clearProps:'all'});
    $$('#view .kpi .fig[data-v]').forEach(f=>{const nv=$('.nv',f),o={v:0},to=+f.dataset.v;G.to(o,{v:to,duration:1.4,ease:'expo.out',onUpdate:()=>nv.textContent=nf(o.v)})});
    $$('#view .spark .ln').forEach(p=>{const L=p.getTotalLength?p.getTotalLength():0;if(L){G.fromTo(p,{strokeDasharray:L,strokeDashoffset:L},{strokeDashoffset:0,duration:1.6,ease:'expo.out',delay:.2})}});
    G.from('#view .spark .br',{scaleY:0,transformOrigin:'50% 100%',duration:1,stagger:.05,ease:'expo.out',delay:.2});
    G.from('#view .prog i',{scaleX:0,duration:1.4,ease:'expo.out',delay:.2})}
  else if(!anim)scrollTo(0,y)}

/* actions de page, à droite du titre */
const TACT={home:()=>`<button class="btn g" data-go="docs">${ic('invoice','s')}Factures et devis</button><button class="btn" data-go="trips">${ic('trips','s')}Dossiers</button>`,
 trips:()=>`<div class="seg" role="group" aria-label="Affichage"><button data-tv="list" aria-pressed="${tripV==='list'}">${ic('layers','s')}Liste</button><button data-tv="board" aria-pressed="${tripV==='board'}">${ic('more','s')}Tableau</button></div><button class="btn" data-qnew="">${ic('plus','s')}Devis sur mesure</button>`,
 docs:()=>`<button class="btn" data-qnew="">${ic('pen','s')}Atelier de devis</button>`,
 quote:()=>`<span class="pill w">${ic('lock','s')}Paiement : démonstration</span>`,
 me:()=>{const M=member(memSel)||me;return `<button class="btn g" data-go="team" data-tt="journal" data-jpm="${esc(M.id)}">${ic('clock','s')}${M.id===me.id?'Tout mon journal':'Tout son journal'}</button>`}};

/* ---------- recherche rapide (Ctrl K) ---------- */
function palItems(q){const s=A.st(),n=norm(q.trim()),R=[],hit=x=>!n||norm(x).includes(n);
  Object.entries(VN).forEach(([k,l])=>{if(k!=='me'&&hit(l+' page'))R.push({g:'Pages',i:(V.find(v=>v[0]===k)||[])[2]||'home',t:l,s:'Ouvrir la page',go:k})});
  team().forEach(m=>{if(hit(m.n+' équipe espace'))R.push({g:'Équipe',m,t:m.id===me.id?'Mon espace':`Espace de ${m.n}`,s:'Dossiers, tâches et journal',mem:m.id})});
  if(n){s.trips.forEach(t=>{const c=A.client(t.clientId);if(hit([t.id,t.id.replace('AGE','FA'),cname(c),t.hotel,(A.DEST[t.dest]||{}).n].join(' ')))R.push({g:'Dossiers',i:'trips',t:`${cname(c)} · ${t.hotel}`,s:`${t.id} · ${A.SL[t.status]} · ${eur(t.total)}`,open:t.id})});
   s.clients.forEach(c=>{if(hit(cname(c)+' '+(c.email||'')+' '+(c.city||'')))R.push({g:'Clients',c,t:cname(c),s:[c.email,c.city].filter(Boolean).join(' · '),client:c.id})});
   s.offers.forEach(o=>{if(hit(o.name+' '+(o.place||'')))R.push({g:'Offres',i:'offers',t:o.name,s:`${o.published?'En ligne':'Brouillon'} · dès ${eur(o.price)}`,offer:o.id})})}
  return R.slice(0,n?40:18)}
function palHTML(){const q=$('#palq').value,L=palItems(q);palSel=Math.min(palSel,Math.max(0,L.length-1));let g='';
  $('#palr').innerHTML=L.map((x,k)=>{const h=x.g!==g?`<p class="pal-g">${x.g}</p>`:'';g=x.g;return h+`<button role="option" data-pk="${k}" aria-selected="${k===palSel}">${x.m?mono(x.m,'xs dk'):x.c?cmono(x.c,'xs'):`<span class="pal-i">${ic(x.i,'s')}</span>`}<span class="pal-t"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${ic('right','s')}</button>`}).join('')||`<div class="empty">${ic('search')}Rien ne correspond à « ${esc(q)} ».</div>`;palHTML.L=L}
function openPal(){if(!me)return;closeSheet();$('#pal').classList.add('on');$('#palq').value='';palSel=0;palHTML();setTimeout(()=>$('#palq').focus(),30)}
function closePal(){$('#pal').classList.remove('on')}
function palGo(k){const x=(palHTML.L||[])[k];if(!x)return;closePal();
  if(x.go){offSel=null;view='';go(x.go)}else if(x.mem){view='';go('me',x.mem)}else if(x.open){openTrip(x.open)}else if(x.client){openClient(x.client)}else if(x.offer){offSel=x.offer;edTab='ess';view='offers';closeAll();render(true);scrollTo(0,0)}}
$('#qk').onclick=openPal;
$('#qkk').textContent=/mac|iphone|ipad/i.test(navigator.platform||navigator.userAgent)?'⌘K':'Ctrl K';
$('#pal').addEventListener('click',e=>{if(e.target.id==='pal')return closePal();const b=e.target.closest('[data-pk]');if(b)palGo(+b.dataset.pk)});
$('#palq').addEventListener('input',()=>{palSel=0;palHTML()});
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#pal').classList.contains('on')?closePal():openPal();return}
  if(!$('#pal').classList.contains('on'))return;const L=palHTML.L||[];
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closePal()}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();palSel=(palSel+(e.key==='ArrowDown'?1:-1)+L.length)%Math.max(1,L.length);palHTML();const a=$('#palr [aria-selected=true]');a&&a.scrollIntoView({block:'nearest'})}
  else if(e.key==='Enter'){e.preventDefault();palGo(palSel)}},true);

/* ---------- vues ---------- */
const VIEWS={};
VIEWS.home=()=>{const s=A.st(),T=todos(),act=s.trips.filter(t=>t.status!=='termine'),tot=act.reduce((a,t)=>a+t.total,0),paidAll=s.trips.reduce((a,t)=>a+A.paid(t),0),conf=act.filter(t=>!['demande','devis'].includes(t.status)),totC=conf.reduce((a,t)=>a+t.total,0),paidAct=conf.reduce((a,t)=>a+A.paid(t),0),due=Math.max(0,totC-paidAct),fresh=!$('#view .dsh');
  const months=[...Array(12)].map((_,k)=>{const d=new Date(today());d.setDate(1);d.setMonth(d.getMonth()+k-5);return d}),mv=months.map(d=>s.trips.filter(t=>{const x=parse(t.start);return x.getMonth()===d.getMonth()&&x.getFullYear()===d.getFullYear()}).reduce((a,t)=>a+t.total,0));
  const P=s.trips.flatMap(t=>t.payments),cum=[...Array(13)].map((_,k)=>{const lim=addDays(today(),-(12-k)*7);return P.filter(p=>new Date(p.at)<=lim).reduce((a,p)=>a+p.amount,0)}),wk=cum[12]-cum[0];
  const pct=totC?Math.round(paidAct/totC*100):0,next=s.trips.filter(t=>t.status==='acompte').sort((a,b)=>A.dueDate(a)<A.dueDate(b)?-1:1)[0];
  const dem=s.trips.filter(t=>t.status==='demande').length,cb=s.trips.filter(t=>t.callback).length,msg=s.trips.filter(t=>{const l=t.messages[t.messages.length-1];return l&&l.from==='client'}).length;
  const deps=s.trips.filter(t=>daysTo(t.start)>=0&&t.status!=='termine').sort((a,b)=>a.start<b.start?-1:1).slice(0,5);
  const sig=s.trips.filter(t=>t.status==='signe').reduce((a,t)=>a+Math.max(0,A.payPlan(t).deposit-A.paid(t)),0),sol=Math.max(0,due-sig);
  const pax=act.reduce((a,t)=>a+t.pax.g+(t.pax.n||0),0),dn={};act.forEach(t=>{const n=(A.DEST[t.dest]||{}).n;if(n)dn[n]=(dn[n]||0)+1});const dl=Object.entries(dn).sort((a,b)=>b[1]-a[1]);
  const seg=[[dem,'Devis à préparer','b'],[cb,'Clients à rappeler','r'],[msg,'Messages en attente','w'],[Math.max(0,T.length-dem-cb-msg),'Paiements à suivre','g']];
  return `<div class="dsh${fresh?' in':''}"><section class="dsh-top">
   <div class="kpi hx"><div class="hx-h"><div><span class="dk-l">Volume en cours</span>${money(tot,'xl')}<p><b>${plural(act.length,'dossier')}</b> ouverts · ${plural(pax,'voyageur')} · ${plural(dl.length,'destination')}</p></div><div class="hx-d">${dl.slice(0,3).map(([n,c])=>`<span>${esc(n)}<b>${c}</b></span>`).join('')}</div></div>
    <div class="hx-c"><div class="hx-cl"><span>Saisonnalité des départs</span><small>Montant des voyages par mois de départ, sur douze mois</small></div>${areaChart(mv,months.map(d=>MOS[d.getMonth()].replace('.','')),5,months.map(d=>d.toLocaleDateString('fr-FR',{month:'long'})))}</div></div>
   <div class="kpi dq"><span class="dk-l">Encaissements</span><div class="dq-b"><div class="dq-r">${dRing(pct)}<div class="dq-c"><span class="fig" data-v="${pct}"><span class="nv">${pct}</span><span class="cu">%</span></span><small>réglé</small></div></div>
     <div class="dq-n"><small>Encaissé</small>${money(paidAll)}<small>À encaisser</small>${money(due,'sm')}</div></div>
    <ul class="dq-l"><li><i class="b"></i>Acomptes attendus<b>${eur(sig)}</b></li><li><i class="c"></i>Soldes à venir<b>${eur(sol)}</b></li></ul>
    <p class="dq-f">${next?`Prochain solde : <b>${esc(cname(A.client(next.clientId)))}</b>, ${fmtD(A.dueDate(next))}`:'Aucun solde en attente'}</p>
    <div class="dq-s"><span>12 semaines · <b>+${eur(wk)}</b></span>${spark(cum,'#1652a8')}</div></div>
   <div class="kpi dt2"><span class="dk-l">À traiter</span><div class="dt2-n"><span class="fig" data-v="${T.length}"><span class="nv">${T.length}</span></span><small>${T.length>1?'tâches<br>aujourd\'hui':T.length?'tâche<br>aujourd\'hui':'rien<br>en attente'}</small></div>
    <div class="dt2-b">${seg.filter(x=>x[0]).map(x=>`<i class="${x[2]}" style="flex:${x[0]}"></i>`).join('')||'<i class="e" style="flex:1"></i>'}</div>
    <ul class="dt2-l">${seg.map(x=>`<li class="${x[0]?'':'z'}"><i class="${x[2]}"></i>${x[1]}<b>${x[0]}</b></li>`).join('')}</ul>${T.length?`<a class="btn g s dt2-go" href="#dsh-prio">Voir les priorités ${ic('arrow','s')}</a>`:''}</div>
  </section>
  <section class="card dsh-dep"><div class="card-h"><div><span class="lbl">Départs</span><h3>Prochains <em>départs</em></h3></div><button class="btn t s" data-go="trips">Tous les dossiers ${ic('arrow','s')}</button></div>${deps.length?`<div class="dpc">${deps.map(dcardHTML).join('')}</div>`:`<div class="empty">${ic('plane')}Aucun départ prévu.</div>`}</section>
  <div class="g-home"><section class="card" id="dsh-prio"><div class="card-h"><div><span class="lbl">À faire</span><h3>Les priorités <em>du jour</em></h3></div><span class="mute">${plural(T.length,'tâche')}</span></div>${T.length?T.map(taskHTML).join(''):`<div class="empty">${ic('check')}Tout est traité. Belle journée.</div>`}</section>
  <section class="card"><div class="card-h"><div><span class="lbl">En direct</span><h3>Journal <em>de l'agence</em></h3></div><div class="mgs">${team().map(m=>mono(m,'sm',true)).join('')}</div></div><ul class="feed">${s.activity.slice(0,8).map((a,k)=>feedHTML(a,k)).join('')}</ul><button class="btn g s" style="margin-top:14px" data-go="team" data-tt="journal">Tout le journal ${ic('arrow','s')}</button></section>
  </div></div>`};
const dcardHTML=t=>{const c=A.client(t.clientId),d=parse(t.start),m=member(t.advisor),n=daysTo(t.start),D=A.DEST[t.dest]||{};
  return `<button class="dpk" data-open="${t.id}"><img src="${esc(AGE.img(t.img))}" alt="" loading="lazy"><span class="dpk-t"><span class="dpk-d">${String(d.getDate()).padStart(2,'0')} ${MOS[d.getMonth()]}</span><span class="dpk-n">${n===0?'<b>Aujourd\'hui</b>':n===1?'<b>Demain</b>':`<b>J-${n}</b>`}</span></span>
   <span class="dpk-b"><small>${esc(D.n||'')}</small><b>${esc(cname(c))}</b><span>${esc(t.hotel)} · ${t.nights} nuits · ${plural(t.pax.g+(t.pax.n||0),'voyageur')}</span>${m?`<span class="dpk-m">${mono(m,'xs')}${esc(m.n)}</span>`:''}</span></button>`};
const depHTML=t=>{const c=A.client(t.clientId),d=parse(t.start),m=member(t.advisor);return `<div class="dep" data-open="${t.id}"><div class="dt"><b>${String(d.getDate()).padStart(2,'0')}</b><small>${MOS[d.getMonth()]}</small></div><div><h4>${esc(cname(c))}</h4><p>${esc(t.hotel)} · ${t.nights} nuits · ${plural(t.pax.g+(t.pax.n||0),'voyageur')}</p></div><div class="in">${inDays(t.start)}<div style="display:flex;justify-content:flex-end;margin-top:6px">${mono(m,'xs')}</div></div></div>`};
const feedHTML=(a,k)=>{const w=whoOf(a);return `<li class="${k===0&&lastAct&&lastAct!==a.at?'new':''}">${avOf(a)}<div class="t"><b>${esc(w.label)}</b><br>${esc(a.text)}<small>${ago(a.at)} ${viaTag(a)}</small></div>${a.tripId&&A.trip(a.tripId)?`<button class="go" data-open="${esc(a.tripId)}" aria-label="Ouvrir le dossier">${ic('right','s')}</button>`:'<span></span>'}</li>`};

VIEWS.me=()=>{const M=member(memSel)||me,self=M.id===me.id,s=A.st(),mine=s.trips.filter(t=>t.advisor===M.id),act=mine.filter(t=>t.status!=='termine'),T=todos(M.id),vol=act.reduce((a,t)=>a+t.total,0),due=act.reduce((a,t)=>a+Math.max(0,t.total-A.paid(t)),0),LA=s.activity.filter(a=>a.who===M.id),LC=LA.filter(a=>a.via==='claude').length,log=LA.slice(0,14);
  const ag=agendaItems(0,75).filter(e=>e.m&&e.m.id===M.id).slice(0,6);
  return `<section class="mh">${mono(M,'xl dk',true)}<div><span class="lbl" style="color:#9fb8ea">${self?'Mon espace':'Espace équipe'}</span><h2>${esc(M.n)}<em>${self?', votre journée':', sa journée'}</em></h2><p>${online(M)?'En ligne':'Hors ligne'}${M.email?' · '+esc(M.email):''} · ${T.length?`${plural(T.length,'chose')} à faire sur ${self?'vos':'ses'} dossiers.`:`Rien en attente sur ${self?'vos':'ses'} dossiers.`}</p></div>
   <div class="ms"><div><small>Dossiers</small><span class="fig">${act.length}</span></div><div><small>Volume</small>${money(vol)}</div><div><small>À encaisser</small>${money(due)}</div></div></section>
  <div class="g-home"><div class="col2">
   <section class="card"><div class="card-h"><div><span class="lbl">${self?'Mes tâches':'Ses tâches'}</span><h3>À faire <em>${self?'pour moi':'pour '+esc(M.n)}</em></h3></div></div>${T.length?T.map(taskHTML).join(''):`<div class="empty">${ic('check')}Aucune tâche en attente.</div>`}</section>
   <section class="card"><div class="card-h"><div><span class="lbl">${self?'Mes dossiers':'Ses dossiers'}</span><h3>${plural(act.length,'voyage')} <em>en cours</em></h3></div></div><div class="mtrips">${act.map(tcHTML).join('')||`<div class="empty">${ic('trips')}Aucun dossier attribué pour l\'instant.</div>`}</div></section>
  </div><div class="col2">
   <section class="card"><div class="card-h"><div><span class="lbl">${self?'Mon agenda':'Son agenda'}</span><h3>Prochaines <em>dates</em></h3></div><button class="btn t s" data-go="int">Outlook ${ic('arrow','s')}</button></div>${ag.map(e=>`<div class="task"><span class="ti ${e.tone}">${ic(e.i)}</span><div><b>${esc(e.t)}</b><span>${fmtDS(e.d)} · ${esc(e.s)}</span></div></div>`).join('')||`<div class="empty">${ic('cal')}Rien de prévu.</div>`}</section>
   <section class="card"><div class="card-h"><div><span class="lbl">${self?'Mon journal':'Son journal'}</span><h3>Qui a fait <em>quoi</em></h3></div><span class="mute">${plural(LA.length,'action')}${LC?` · dont ${LC} via Claude`:''}</span></div><ul class="feed">${log.map(a=>feedHTML(a)).join('')||`<div class="empty">${ic('clock')}Les actions apparaîtront ici, signées et datées.</div>`}</ul></section>
  </div></div>`};

const COLS=[['demande','Demandes de devis'],['devis','Devis envoyés'],['signe','Signés'],['acompte','Acompte reçu'],['solde','Soldés']];
const tcHTML=t=>{const c=A.client(t.clientId),m=member(t.advisor),last=t.messages[t.messages.length-1];
  const flag=t.callback?'<span class="pill r">Rappel</span>':last&&last.from==='client'?'<span class="pill w">Message</span>':`<span class="pill n">${plural(t.pax.g+(t.pax.n||0),'pers.','pers.')}</span>`;
  return `<button class="tc" data-open="${t.id}" draggable="true" data-drag="${t.id}"><div class="ph"><img src="${esc(AGE.img(t.img))}" alt="" loading="lazy" draggable="false"><span class="lc">${esc(A.DEST[t.dest].n)} · ${fmtDS(t.start)}</span></div><div class="bd">${mono(m)}<h4>${esc(cname(c))}</h4><p>${esc(t.hotel)} · ${t.nights} nuits</p><div class="ft">${money(t.total)}${flag}</div></div></button>`};
const STG=[['all','Toutes'],['demande','Demandes de devis'],['devis','Devis'],['signe','Signés'],['acompte','Acompte'],['solde','Soldés'],['voyage','En voyage'],['termine','Terminés']];
const STP={demande:'w',devis:'b',signe:'b',acompte:'ok',solde:'ok',voyage:'nv',termine:'n'};
function tripList(s,f){const L=s.trips.filter(t=>f(t)&&(stF==='all'||t.status===stF)).sort((a,b)=>stF==='all'&&(a.status==='termine')!==(b.status==='termine')?(a.status==='termine'?1:-1):a.start<b.start?-1:1),C=k=>s.trips.filter(t=>f(t)&&(k==='all'||t.status===k)).length;
  return `<section class="card rsv"><div class="rsv-h"><div class="seg sc" role="group" aria-label="Étape">${STG.map(([k,l])=>`<button data-st="${k}" aria-pressed="${stF===k}">${l}<span>${C(k)}</span></button>`).join('')}</div><span class="mute sm">${plural(L.length,'dossier')} · ${eur(L.reduce((a,t)=>a+t.total,0))}</span></div>
  ${L.length?`<div class="scroll"><table class="tbl rsp"><thead><tr><th>Client</th><th>Voyage</th><th>Départ</th><th>Étape</th><th class="hm">Réglé</th><th class="hm">Conseiller</th><th class="r">Montant</th></tr></thead><tbody>${L.map(t=>{const c=A.client(t.clientId),m=member(t.advisor),pd=A.paid(t),pc=t.total?Math.round(pd/t.total*100):0,last=t.messages[t.messages.length-1],fl=t.callback?'<span class="pill r">Rappel</span>':last&&last.from==='client'?'<span class="pill w">Message</span>':'';
   return `<tr data-open="${t.id}" tabindex="0"><td><div class="cl"><span class="th"><img src="${esc(AGE.img(t.img))}" alt="" loading="lazy"></span><span><b>${esc(cname(c))}</b><small>${t.id} · ${plural(t.pax.g+(t.pax.n||0),'pers.','pers.')}</small></span></div></td><td><span class="tv">${esc(t.hotel)}</span><small>${esc((A.DEST[t.dest]||{}).n||'')} · ${t.nights} nuits</small></td><td class="nw"><span class="tv">${fmtD(t.start)}</span><small>${inDays(t.start)}</small></td><td><span class="pill ${STP[t.status]||''}">${esc(A.SL[t.status])}</span>${fl?' '+fl:''}</td><td class="hm"><div class="prog sm2" title="${pc} % réglé"><i style="width:${pc}%"></i></div><small>${pc} %</small></td><td class="hm">${m?`<span class="who2">${mono(m,'xs')}${esc(m.n)}</span>`:''}</td><td class="r">${money(t.total)}</td></tr>`}).join('')}</tbody></table></div>`:`<div class="empty">${ic('trips')}Aucun dossier à cette étape${pipeF!=='all'?' pour ce conseiller':''}.<br><button class="btn g s" data-st="all" style="margin-top:12px">Voir toutes les étapes</button></div>`}</section>`}
VIEWS.trips=()=>{const s=A.st(),f=t=>pipeF==='all'||t.advisor===pipeF;
  if(tripV==='list')return `<div class="bar"><div class="chips"><button class="chip" data-pf="all" aria-pressed="${pipeF==='all'}">Toute l'équipe</button>${team().map(m=>`<button class="chip" data-pf="${m.id}" aria-pressed="${pipeF===m.id}">${mono(m)}${esc(m.n)}</button>`).join('')}</div></div>${tripList(s,f)}`;
  return `<div class="bar"><div class="chips"><button class="chip" data-pf="all" aria-pressed="${pipeF==='all'}">Toute l'équipe</button>${team().map(m=>`<button class="chip" data-pf="${m.id}" aria-pressed="${pipeF===m.id}">${mono(m)}${esc(m.n)}</button>`).join('')}</div><span class="sp"></span><span class="mute sm">${MOB()?'Touchez un dossier pour l\'ouvrir':'Glissez une carte pour changer d\'étape'}</span></div>
  <div class="pipe">${COLS.map(([k,l])=>{const ts=s.trips.filter(t=>t.status===k&&f(t)).sort((a,b)=>a.start<b.start?-1:1);return `<div class="col" data-col="${k}"><div class="col-h"><b>${l}</b><span>${ts.length}</span></div><p class="col-s">${eur(ts.reduce((a,t)=>a+t.total,0))}</p>${ts.map(tcHTML).join('')}</div>`}).join('')}</div>
  <section class="card passe"><div class="card-h"><div><span class="lbl">Sur place et rentrés</span><h3>En voyage <em>et terminés</em></h3></div></div>${s.trips.filter(t=>(t.status==='termine'||t.status==='voyage')&&f(t)).map(t=>{const c=A.client(t.clientId);return `<div class="task"><span class="ti">${ic('flag')}</span><div><b>${esc(cname(c))}</b><span>${esc(t.hotel)} · ${fmtD(t.start)} · ${esc(A.SL[t.status])}</span></div>${mono(member(t.advisor),'xs')}<button class="btn g s" data-open="${t.id}">Ouvrir</button></div>`}).join('')||`<div class="empty">${ic('flag')}Aucun pour l'instant.</div>`}</section>`};

VIEWS.clients=()=>{const s=A.st(),q=cq.toLowerCase(),L=s.clients.filter(c=>!q||(cname(c)+' '+c.email+' '+(c.city||'')).toLowerCase().includes(q)).sort((a,b)=>a.since<b.since?1:-1);
  return `<div class="bar"><label class="srch">${ic('search','s')}<input data-k="cq" id="cq" placeholder="Rechercher un client" value="${esc(cq)}" aria-label="Rechercher un client"></label><span class="sp"></span><span class="mute sm">${plural(s.clients.length,'client')}</span></div>
  <div class="cls">${L.map(c=>{const ts=A.tripsOf(c.id),cur=ts.filter(t=>t.status!=='termine'),v=ts.reduce((a,t)=>a+t.total,0),nx=cur[0];return `<button class="clc" data-client="${c.id}"><div class="top2">${cmono(c,'lg')}<div><h4>${esc(cname(c))}</h4><p class="mute sm">${esc(c.city||'')}${c.idx?' · index '+esc(c.idx):''}${c.group?' · groupe':''}</p></div></div>
   <p class="sm" style="margin-top:14px;color:var(--mute)">${nx?`${esc(nx.hotel)} · ${esc(A.SL[nx.status])}`:'Aucun voyage en cours'}</p>
   <div class="meta"><div><span class="lbl m">${plural(ts.length,'voyage')}</span>${money(v)}</div><span class="mute sm">${c.confirmed?'Email confirmé · ':''}client ${since(c.since)}</span></div></button>`}).join('')||`<div class="empty">${ic('clients')}Aucun client trouvé.</div>`}</div>`};

/* offres */
const IMGS=['penina','monterei','anahita','constance','maurice','kclub','druids','wnavarino','navarino','albatros','samanah','deauville','termegarda','marbella','couple','hero'];
const CATS=[['soleil','Soleil d\'hiver'],['monde','Bout du monde'],['links','Links'],['douceur','Douceur de vivre'],['weekend','Week-end']];
const sofHTML=o=>{const D=A.DEST[o.dest]||{};return `<div class="sof ${o.published?'':'off'}"><div class="ph"><img src="${esc(AGE.img(o.img))}" alt="">${o.tag?`<span class="tag">${esc(o.tag)}</span>`:''}<div class="pr"><div><small>${o.nights} nuits, dès</small><b>${nf(o.price)} €</b></div><span>${ic('arrow','s')}</span></div></div><p class="loc">${[D.country,(o.place||'').split(',')[0]].filter(Boolean).map(esc).join(' · ')}</p><h3>${esc(o.name)}</h3><p>${esc(o.golf)} · ${esc(o.board)}</p></div>`};
VIEWS.offers=()=>{const s=A.st();if(offSel){const o=s.offers.find(x=>x.id===offSel);if(o)return offEd(o);offSel=null}
  const q=oq.toLowerCase(),L=s.offers.filter(o=>!q||(o.name+' '+o.place).toLowerCase().includes(q)),pub=s.offers.filter(o=>o.published).length;
  return `<div class="bar"><label class="srch">${ic('search','s')}<input data-k="oq" id="oq" placeholder="Rechercher une offre" value="${esc(oq)}" aria-label="Rechercher une offre"></label><span class="sp"></span><span class="mute sm">${pub} en ligne sur ${s.offers.length}</span><button class="btn g" data-go="photos">${ic('image','s')}Photos</button><button class="btn" data-act="newoffer">${ic('plus','s')}Nouvelle offre</button></div>
  <div class="callout" style="margin-bottom:18px"><span class="cmark br" style="width:40px;height:40px;border-radius:12px">${brand('claude')}</span><div style="flex:1"><b>Claude peut aussi importer vos offres depuis un site partenaire.</b><p>Donnez-lui le lien de la page partenaire : il crée ou met à jour les offres ici (outil <code>importer_offres</code>), et le site suit aussitôt.</p></div><button class="btn g s" data-copy="Importe les offres de notre site partenaire et mets à jour le Studio : " data-copymsg="Demande copiée : collez-la dans l'app Claude avec le lien">${ic('copy','s')}Copier la demande</button></div>
  <div class="ofs">${L.map(o=>{const n=photosOf(o).length;return `<button class="ofc ${o.published?'':'off'}" data-offer="${o.id}"><div class="ph"><img src="${esc(AGE.img(o.img))}" alt="" loading="lazy"><span class="pill ${o.published?'ok':'n'}">${o.published?'En ligne':'Brouillon'}</span>${n>1?`<span class="phn" title="${n} photos">${ic('image','s')}${n}</span>`:''}</div><div class="bd"><span class="loc">${esc((A.DEST[o.dest]||{}).n||'')}</span><h4>${esc(o.name)}</h4><p>${o.nights} nuits · ${esc(o.golf)} · ${esc(o.board)}</p><div class="ft"><div><small>dès, par personne</small>${money(o.price)}</div><span class="mute sm">${o.until?'jusqu\'au '+fmtD(o.until):''}</span></div></div></button>`}).join('')}<button class="ofc new" data-act="newoffer"><div>${ic('plus')}<b>Nouvelle offre</b><p>Hôtel, nuits, green fees, prix</p></div></button></div>`};
const fld=(o,f,label,cls,html)=>{const t=/^<(input|select|textarea)/.test(html)?'label':'div';return `<${t} class="field ${cls}"><span>${label}</span>${html}</${t}>`};
const inp=(o,f,type='text',extra='')=>`<input class="inp ${type==='number'?'n':''}" type="${type}" data-of="${f}" data-k="of-${o.id}-${f}" value="${esc(o[f]??'')}" ${extra}>`;

/* ---------- photos : médiathèque, galerie de chaque offre, fiche hôtel ---------- */
let edTab='ess',phF='all',phq='',gq='',phBusy=false;
const MAXW=1600;
const mediaArr=()=>{const s=A.st();if(!Array.isArray(s.media))s.media=[];return s.media};
const listOf=(o,f)=>Array.isArray(o[f])?o[f].filter(Boolean):[];
/* la galerie d'une offre : photos[0] est la photo principale, et img la suit */
const photosOf=o=>{const p=listOf(o,'photos');if(!o.img)return p;if(!p.length)return [o.img];if(p[0]===o.img)return p;return [o.img,...p.filter(x=>x!==o.img)]};
const kindOf=x=>/^data:/.test(x)?'import':/^https?:/.test(x)?'url':'local';
const KIND={import:['Importée','upload'],url:['Adresse web','link'],local:['Photo du site','image']};
const localKey=x=>String(x).replace(/^img\//,'').replace(/\.webp$/,'');
const midOf=x=>(/^data:[^,]*;age=([\w-]+)[;,]/.exec(x)||[])[1];
const mediaFor=x=>{const M=mediaArr(),id=midOf(x);return (id&&M.find(m=>m.id===id))||M.find(m=>m.src===x)};
const kb=n=>n>=1e6?(n/1e6).toFixed(1).replace('.',',')+' Mo':Math.max(1,Math.round(n/1e3))+' Ko';
const dataSize=x=>/^data:/.test(x)?Math.round((x.length-x.indexOf(',')-1)*.75):0;
const urlName=x=>{try{const u=new URL(x);return decodeURIComponent(u.pathname.split('/').filter(Boolean).pop()||u.hostname).replace(/\.[a-z0-9]{2,5}$/i,'').replace(/-\d+x\d+$/,'').replace(/[-_]+/g,' ').trim()||u.hostname}catch(e){return 'Photo'}};
const LOCALN={hero:'Golf au coucher du soleil',couple:'Couple de golfeurs',maurice:'Île Maurice, le lagon',marbella:'Marbella',samanah:'Samanah, Marrakech',monterei:'Monte Rei, Algarve'};
const nameOf=x=>{const m=mediaFor(x);if(m&&m.name)return m.name;const k=kindOf(x);if(k==='local'){const key=localKey(x),o=A.st().offers.find(o=>localKey(o.img||'')===key);return o?o.name:LOCALN[key]||key[0].toUpperCase()+key.slice(1)}return k==='url'?urlName(x):'Photo importée'};
/* les photos importées ne sont stockées qu'une fois : dans l'offre qui les utilise, sinon dans la médiathèque */
function tidyMedia(){const used=new Set(A.st().offers.flatMap(photosOf).filter(x=>/^data:/.test(x)));mediaArr().forEach(m=>{if(m.src&&/^data:/.test(m.src)&&used.has(m.src))delete m.src})}
const keepSrc=x=>{if(!/^data:/.test(x))return;const m=mediaFor(x);if(m&&!m.src)m.src=x};
/* tout ce qui sert de photo, avec les offres qui l'utilisent */
function library(){const s=A.st(),E=new Map(),M=mediaArr();
  const add=src=>{const k=kindOf(src),key=k==='local'?localKey(src):(k==='import'&&midOf(src))||src;let e=E.get(key);if(!e){e={src:k==='local'?key:src,kind:k,ref:k==='import'?(midOf(src)?'m:'+midOf(src):null):key,uses:[],m:mediaFor(src)};E.set(key,e)}return e};
  M.forEach(m=>{if(m.src)add(m.src)});
  s.offers.forEach(o=>photosOf(o).forEach((p,k)=>{const e=add(p);if(!e.ref)e.ref=`o:${o.id}:${k}`;if(!e.uses.some(u=>u.o===o))e.uses.push({o,main:k===0})}));
  IMGS.forEach(add);
  const L=[...E.values()],at=e=>e.m&&e.m.at||'';
  return L.sort((a,b)=>(at(b)>at(a))-(at(b)<at(a))||(a.kind==='local')-(b.kind==='local'))}
const fromRef=r=>{if(!r)return null;if(r.startsWith('m:')){const m=mediaArr().find(x=>x.id===r.slice(2));if(m&&m.src)return m.src;const o=A.st().offers.flatMap(photosOf).find(x=>midOf(x)===r.slice(2));return o||null}
  if(r.startsWith('o:')){const [,oid,k]=r.split(':'),o=A.st().offers.find(x=>x.id===oid);return o?photosOf(o)[+k]||null:null}return r};
const entryOf=r=>library().find(e=>e.ref===r);
/* stockage du navigateur (démo) : on vérifie avant d'enregistrer */
const LSK=()=>{try{const live=A.mode()==='live';return Object.keys(localStorage).filter(k=>/^age\.platform/.test(k)&&/live/.test(k)===live).sort().pop()||null}catch(e){return null}};
function fits(){const k=LSK();if(!k)return true;try{localStorage.setItem(k,JSON.stringify(A.st()));return true}catch(e){return false}}
const usage=()=>{let n=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=k.length+(localStorage.getItem(k)||'').length}}catch(e){}return n};
const QUOTA=5e6;
function fullSheet(){sheet(`<div class="sh-h"><div><span class="lbl">Stockage</span><h3>Le navigateur <em>est plein</em></h3></div><button class="btn g ib" data-close aria-label="Fermer">${ic('x','s')}</button></div>
  <div class="sh-b"><p class="mute">Rien n'a été perdu : ces photos n'ont simplement pas été ajoutées. Dans cette démonstration, les photos importées sont gardées dans ce navigateur, qui n'accepte qu'environ 5 Mo. En production, elles sont rangées sur le serveur, sans cette limite.</p>
  <ol class="guide" style="margin-top:16px"><li><div><b>Retirez les photos importées inutilisées</b><p>Filtre « Non utilisées » dans la médiathèque.</p></div></li><li><div><b>Ajoutez plutôt la photo par son adresse</b><p>Une photo du site de l'agence ou de l'hôtel ne prend presque pas de place.</p></div></li></ol></div>
  <div class="sh-f"><button class="btn g" data-close>Fermer</button><button class="btn" data-go="photos" data-phf="unused">${ic('image','s')}Voir les photos</button></div>`)}
/* redimensionner et compresser dans le navigateur */
const loadImg=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('img'));i.src=src});
async function shrink(file){const u=URL.createObjectURL(file);try{const i=await loadImg(u),w=Math.min(MAXW,i.naturalWidth),h=Math.max(1,Math.round(i.naturalHeight*w/i.naturalWidth));
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(i,0,0,w,h);
  let src=c.toDataURL('image/webp',.8);if(!/^data:image\/webp/.test(src))src=c.toDataURL('image/jpeg',.82);return{src,w,h,ow:i.naturalWidth,oh:i.naturalHeight}}finally{URL.revokeObjectURL(u)}}
const tagSrc=(src,id)=>src.replace(/^data:(image\/[\w+.-]+);base64,/,`data:$1;age=${id};base64,`);
async function importFiles(list,oid){const files=[...(list||[])].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|gif|avif|heic)$/i.test(f.name));
  if(!files.length){toast('Choisissez des fichiers image : JPEG, PNG ou WebP','x');return}if(phBusy)return;phBusy=true;
  toast(files.length>1?`Préparation de ${files.length} photos…`:'Préparation de la photo…','upload');const out=[];
  for(const f of files){try{const r=await shrink(f),id=uid('m'),src=tagSrc(r.src,id);out.push({id,src,name:f.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' '),w:r.w,h:r.h,size:dataSize(src),orig:f.size,at:nowISO(),by:me.id,from:'import'})}catch(e){toast(`« ${f.name} » n'a pas pu être lue`,'x')}}
  phBusy=false;if(!out.length)return;
  const o=oid&&A.st().offers.find(x=>x.id===oid),M=mediaArr(),before=o?{photos:o.photos,img:o.img}:null;
  M.unshift(...out);if(o){const p=[...photosOf(o),...out.map(x=>x.src)];o.photos=p;o.img=p[0]}tidyMedia();
  if(!fits()){out.forEach(x=>{const i=M.indexOf(x);if(i>-1)M.splice(i,1)});if(o){o.photos=before.photos;o.img=before.img}A.save();fullSheet();return}
  const sz=out.reduce((a,x)=>a+x.size,0),one=out[0];
  A.logAct(`${out.length>1?out.length+' photos importées':'Photo importée'}${o?` dans l'offre ${o.name}`:' dans la médiathèque'} (${kb(sz)})`,'offre');
  if(o)A.updateOffer(o.id,{photos:o.photos,img:o.img});else A.save();
  toast(out.length>1?`${out.length} photos ajoutées · ${kb(sz)} au total`:`Photo ajoutée · ${one.w} × ${one.h} px, ${kb(one.size)}`,'image');return out}
/* galerie d'une offre : chaque changement part tout de suite sur le site */
function setPhotos(o,arr,what){if(!arr.length){toast('Une offre garde au moins une photo','x');return false}
  photosOf(o).filter(x=>!arr.includes(x)).forEach(keepSrc);o.photos=arr;o.img=arr[0];tidyMedia();
  A.logAct(`Offre ${o.name} : ${what}`,'offre');A.updateOffer(o.id,{photos:arr,img:arr[0]});return true}
function addPhoto(o,src,main){const p=photosOf(o);if(p.includes(src)){if(main&&p[0]!==src)return setPhotos(o,[src,...p.filter(x=>x!==src)],'nouvelle photo principale');toast('Cette photo est déjà dans la galerie','image');return false}
  return setPhotos(o,main?[src,...p]:[...p,src],main?'nouvelle photo principale':`photo ajoutée (${p.length+1} photos)`)}
const curOffer=()=>A.st().offers.find(x=>x.id===offSel);
/* services et parcours en étiquettes */
const SVC=['Spa','Piscine','Restaurant gastronomique','Practice','Putting green','Académie de golf','Salle de sport','Plage privée','Bar','Navette golf','Tennis','Club enfants','Hammam','Wi-Fi'];
function setList(o,f,arr,what){A.logAct(`Offre ${o.name} : ${what}`,'offre');A.updateOffer(o.id,{[f]:arr})}
const tagBox=(o,f,ph,sugg)=>{const L=listOf(o,f),S=sugg.filter((x,i)=>sugg.indexOf(x)===i&&!L.some(y=>y.toLowerCase()===x.toLowerCase())).slice(0,8);
  return `<div class="tgs" data-tgbox="${f}">${L.map((x,i)=>`<span class="tg">${esc(x)}<button type="button" data-tagx="${f}|${i}" aria-label="Retirer ${esc(x)}">${ic('x','s')}</button></span>`).join('')}<input class="tgi" data-tagf="${f}" data-k="tg-${o.id}-${f}" placeholder="${esc(ph)}" aria-label="${esc(ph)}" enterkeyhint="done" autocomplete="off"></div>
  ${S.length?`<div class="sug"><span>Suggestions</span>${S.map(x=>`<button type="button" data-tagadd="${f}|${esc(x)}">${ic('plus','s')}${esc(x)}</button>`).join('')}</div>`:''}`};
/* aperçu de la fiche, comme sur le site */
const starsHTML=n=>n?`<span class="fi-st" aria-label="${n} étoiles">${[...Array(n)].map(()=>ic('star','s')).join('')}</span>`:'';
function ficheHTML(o){const ph=photosOf(o),n=Math.min(ph.length,4),S=listOf(o,'services'),C=listOf(o,'courses'),D=A.DEST[o.dest]||{};
  return `<div class="fi">${n?`<div class="fi-g n${n}">${ph.slice(0,4).map(p=>`<img src="${esc(AGE.img(p))}" alt="" loading="lazy">`).join('')}${ph.length>4?`<span class="fi-m">${ic('image','s')}${ph.length} photos</span>`:''}</div>`:''}
   <div class="fi-b"><p class="loc">${[D.country,(o.place||'').split(',')[0]].filter(Boolean).map(esc).join(' · ')}</p><h4>${esc(o.name)}</h4>${starsHTML(o.stars||0)}
   ${o.description?`<p class="fi-d">${esc(o.description)}</p>`:`<p class="fi-d mute">La description de l'hôtel s'affichera ici.</p>`}
   ${S.length?`<p class="fi-k">Services</p><div class="fi-s">${S.map(x=>`<span>${ic('check','s')}${esc(x)}</span>`).join('')}</div>`:''}
   ${C.length?`<p class="fi-k">Parcours à proximité</p><ul class="fi-c">${C.map(x=>`<li>${ic('flag','s')}${esc(x)}</li>`).join('')}</ul>`:''}
   ${o.url?`<p class="fi-u">${ic('ext','s')}Site de l'hôtel</p>`:''}</div></div>`}
const pvHTML=o=>`${sofHTML(o)}<span class="lbl" style="margin-top:26px">La fiche de l'hôtel</span>${ficheHTML(o)}`;
/* éditeur d'offre : l'essentiel, la fiche hôtel, les photos */
function offEd(o){const ph=photosOf(o),T=[['ess','L\'essentiel','offers'],['fiche','Fiche hôtel','book'],['photos','Photos','image']];
  return `<div class="bar"><button class="btn g s" data-act="offback">${ic('back','s')}Toutes les offres</button><span class="sp"></span>
   <label class="chip" style="gap:10px">${o.published?'En ligne sur le site':'Brouillon'}<input class="sw" type="checkbox" data-of="published" data-k="of-${o.id}-pub" ${o.published?'checked':''} aria-label="Publiée sur le site"></label>
   <button class="btn g s" data-act="dupoffer">${ic('dup','s')}Dupliquer</button><button class="btn g s d" data-act="deloffer">${ic('trash','s')}Supprimer</button></div>
  <div class="ofed"><section class="card"><div class="tabs etabs" role="tablist">${T.map(t=>`<button role="tab" data-etab="${t[0]}" aria-pressed="${edTab===t[0]}" aria-selected="${edTab===t[0]}">${ic(t[2],'s')}${t[1]}${t[0]==='photos'?`<span class="cnt2">${ph.length}</span>`:t[0]==='fiche'&&(listOf(o,'services').length+listOf(o,'courses').length)?`<span class="cnt2">${listOf(o,'services').length+listOf(o,'courses').length}</span>`:''}</button>`).join('')}</div>
  ${edTab==='photos'?galHTML(o,ph):edTab==='fiche'?ficheEd(o):essEd(o,ph)}</section>
  <aside class="pv"><span class="lbl">Aperçu sur le site</span><div id="pv" style="margin-top:14px">${pvHTML(o)}</div><p class="note">${ic('eye','s')}<span>${o.published?'Visible maintenant sur le site : chaque changement y apparaît aussitôt.':'Brouillon : invisible sur le site tant que l\'offre n\'est pas publiée.'}</span></p>
   <div class="callout" style="margin-top:16px"><span style="color:#c2643f">${ic('spark')}</span><div><p>Avec Claude : « Passe ${esc(o.name)} à ${nf(o.price+50)} € et ajoute une nuit. » Le Studio et le site se mettent à jour ensemble.</p></div></div></aside></div>`}
function essEd(o,ph){return `<div class="frm">
   ${fld(o,'name','Nom de l\'hôtel','c4',inp(o,'name'))}${fld(o,'stars','Étoiles','c2',`<div class="stars" role="group" aria-label="Étoiles">${[1,2,3,4,5].map(n=>`<button type="button" data-star="${n}" aria-pressed="${n<=(o.stars||0)}" aria-label="${n} étoile${n>1?'s':''}">${ic('star','l')}</button>`).join('')}</div>`)}
   ${fld(o,'dest','Destination','c3',`<select class="inp" data-of="dest" data-k="of-${o.id}-dest">${Object.entries(A.DEST).map(([k,d])=>`<option value="${k}" ${o.dest===k?'selected':''}>${esc(d.n)}, ${esc(d.country)}</option>`).join('')}</select>`)}
   ${fld(o,'place','Lieu affiché','c3',inp(o,'place','text','placeholder="Ville, pays"'))}
   ${fld(o,'price','Prix par personne (€)','c2',inp(o,'price','number','min="0" step="5"'))}
   ${fld(o,'nights','Nuits','c2',`<div class="stp"><button type="button" data-step="-1" aria-label="Une nuit de moins">${ic('minus','s')}</button><input type="number" min="1" max="30" data-of="nights" data-k="of-${o.id}-nights" value="${o.nights}" aria-label="Nuits"><button type="button" data-step="1" aria-label="Une nuit de plus">${ic('plus','s')}</button></div>`)}
   ${fld(o,'flights','Vols inclus','c2',`<div style="display:flex;align-items:center;gap:10px;height:44px"><input class="sw" type="checkbox" data-of="flights" data-k="of-${o.id}-fl" ${o.flights?'checked':''} aria-label="Vols inclus"><em class="sm mute" style="font-style:normal">${o.flights?'Oui':'Non'}</em></div>`)}
   ${fld(o,'golf','Golf','c3',inp(o,'golf','text','placeholder="5 green fees"'))}${fld(o,'board','Pension','c3',inp(o,'board','text','placeholder="Logement et petit-déjeuner"'))}
   ${fld(o,'tag','Étiquette sur la photo','c3',inp(o,'tag','text','placeholder="Nouveauté"'))}${fld(o,'cat','Rubrique du site','c3',`<select class="inp" data-of="cat" data-k="of-${o.id}-cat">${CATS.map(c=>`<option value="${c[0]}" ${o.cat===c[0]?'selected':''}>${c[1]}</option>`).join('')}</select>`)}
   ${fld(o,'from','Valable du','c3',inp(o,'from','date'))}${fld(o,'until','Jusqu\'au','c3',inp(o,'until','date'))}
   ${fld(o,'inclus','Ce qui est inclus','c6',`<textarea class="inp" data-of="inclus" data-k="of-${o.id}-inclus" rows="2">${esc(o.inclus||'')}</textarea>`)}
   ${fld(o,'img','Photos','c6',`<div class="ph-strip">${ph.slice(0,6).map((p,k)=>`<button type="button" data-etab="photos" aria-label="${k?'Photo '+(k+1):'Photo principale'}"><img src="${esc(AGE.img(p))}" alt="" loading="lazy">${k?'':`<i>${ic('star','s')}</i>`}</button>`).join('')}<button type="button" class="more" data-etab="photos">${ic('image','s')}<span>${ph.length>6?'+'+(ph.length-6)+' · ':''}Gérer les photos</span></button></div>`)}
  </div>`}
function ficheEd(o){const D=A.DEST[o.dest]||{c:[]};return `<p class="mute sm" style="margin:-4px 0 18px">Tout ce qui s'affiche sur la page de l'hôtel : présentation, services et parcours. Tapez puis Entrée pour ajouter une étiquette.</p><div class="frm">
   ${fld(o,'url','Site de l\'hôtel','c6',`<div class="urlrow">${inp(o,'url','url','placeholder="https://" aria-label="Site de l\'hôtel" inputmode="url"')}${o.url?`<a class="btn g" href="${esc(o.url)}" target="_blank" rel="noopener">${ic('ext','s')}Voir l'hôtel</a>`:''}</div>`)}
   ${fld(o,'description','Présentation de l\'hôtel','c6',`<textarea class="inp" data-of="description" data-k="of-${o.id}-desc" rows="7" placeholder="L'emplacement, l'ambiance, les chambres, ce qui rend ce séjour unique.">${esc(o.description||'')}</textarea>`)}
   ${fld(o,'services',`Services de l'hôtel · ${listOf(o,'services').length}`,'c6',tagBox(o,'services','Spa, piscine, restaurant…',SVC))}
   ${fld(o,'courses',`Parcours à proximité · ${listOf(o,'courses').length}`,'c6',tagBox(o,'courses','Nom du parcours',D.c||[]))}
  </div>`}
function galHTML(o,ph){const L=library().filter(e=>!ph.includes(e.src)&&!(e.kind==='local'&&ph.some(p=>localKey(p)===e.src))),q=gq.toLowerCase(),F=L.filter(e=>!q||(nameOf(e.src)+' '+e.uses.map(u=>u.o.name).join(' ')).toLowerCase().includes(q));
  return `<div class="gal-h"><div><b>${plural(ph.length,'photo')}</b><span>La première est la photo principale sur le site. Glissez pour changer l'ordre.</span></div>
   <label class="btn s up">${ic('upload','s')}Importer<input class="sr" type="file" accept="image/*" multiple data-gimp="${o.id}" aria-label="Importer des photos dans cette offre"></label><button class="btn g s" data-act="phurl" data-o="${o.id}">${ic('link','s')}Depuis une adresse</button></div>
  <div class="gal" data-drop="${o.id}">${ph.map((p,k)=>`<figure class="gt ${k?'':'main'}" draggable="true" data-gdrag="${k}"><img src="${esc(AGE.img(p))}" alt="" loading="lazy" draggable="false"><span class="gt-n">${k?k+1:ic('star','s')+'Photo principale'}</span>
    <div class="gt-a"><button type="button" data-gmove="${k}|-1" aria-label="Déplacer vers la gauche" ${k?'':'disabled'}>${ic('left','s')}</button><button type="button" data-gmove="${k}|1" aria-label="Déplacer vers la droite" ${k<ph.length-1?'':'disabled'}>${ic('right','s')}</button><span class="sp"></span>${k?`<button type="button" data-gmain="${k}" aria-label="Définir comme photo principale" title="Photo principale">${ic('star','s')}</button>`:''}<button type="button" class="d" data-gdel="${k}" aria-label="Retirer de la galerie" title="Retirer">${ic('trash','s')}</button></div></figure>`).join('')}
   <label class="gadd">${ic('plus')}<b>Ajouter</b><span>ou déposer ici</span><input class="sr" type="file" accept="image/*" multiple data-gimp="${o.id}" aria-label="Ajouter des photos"></label></div>
  <div class="gal-lib"><div class="card-h" style="margin:28px 0 12px"><div><span class="lbl">Médiathèque</span><h3>Ajouter <em>une photo existante</em></h3></div><button class="btn t s" data-go="photos">Toute la médiathèque ${ic('arrow','s')}</button></div>
   <label class="srch" style="margin-bottom:12px">${ic('search','s')}<input id="gq" data-k="gq" placeholder="Rechercher une photo ou un hôtel" value="${esc(gq)}" aria-label="Rechercher dans la médiathèque"></label>
   <div class="mini">${F.slice(0,18).map(e=>`<button type="button" data-gadd="${esc(e.ref)}" title="${esc(nameOf(e.src))}" aria-label="Ajouter ${esc(nameOf(e.src))}"><img src="${esc(AGE.img(e.src))}" alt="" loading="lazy"><i>${ic('plus','s')}</i><span>${esc(nameOf(e.src))}</span></button>`).join('')||`<div class="empty" style="grid-column:1/-1">${ic('image')}Aucune autre photo${q?' pour cette recherche':''}.</div>`}</div></div>`}

/* la médiathèque */
const PHF=[['all','Toutes'],['import','Importées'],['url','Adresses web'],['local','Photos du site'],['unused','Non utilisées']];
VIEWS.photos=()=>{const L=library(),q=phq.toLowerCase(),C={all:L.length,unused:L.filter(e=>!e.uses.length).length};['import','url','local'].forEach(k=>C[k]=L.filter(e=>e.kind===k).length);
  const F=L.filter(e=>(phF==='all'||(phF==='unused'?!e.uses.length:e.kind===phF))&&(!q||(nameOf(e.src)+' '+e.uses.map(u=>u.o.name+' '+u.o.place).join(' ')).toLowerCase().includes(q)));
  const u=usage(),pct=Math.min(100,Math.round(u/QUOTA*100));
  return `<section class="drop" data-drop="lib"><span class="dz-i">${ic('upload','l')}</span><div><h3>Glissez vos photos <em>ici</em></h3><p>Depuis l'ordinateur ou le téléphone. Elles sont redimensionnées à 1 600 px et compressées en WebP, puis prêtes à placer dans une offre.</p>
   <div class="acts2"><label class="btn up">${ic('upload','s')}Importer des photos<input class="sr" type="file" accept="image/*" multiple data-limp aria-label="Importer des photos"></label><button class="btn g" data-act="phurl">${ic('link','s')}Depuis une adresse</button></div></div>
   <div class="meter"><span class="lbl m">Stockage de la démo</span><b class="tn">${kb(u)} <span>sur 5 Mo</span></b><div class="prog"><i style="width:${pct}%;${pct>80?'background:var(--red)':''}"></i></div><p>${pct>80?'Presque plein : préférez les adresses web.':'Les photos par adresse ne prennent presque pas de place.'}</p></div></section>
  <div class="callout" style="margin-bottom:22px"><span class="cmark br" style="width:40px;height:40px;border-radius:12px">${brand('claude')}</span><div style="flex:1"><b>Avec Claude : « Récupère les photos de l'hôtel depuis cette page et ajoute-les à l'offre. »</b><p>Donnez-lui le lien de la page de l'offre sur votre site, ou celui du site de l'hôtel : avec l'outil <code>importer_offres</code>, il ajoute les photos à la galerie de l'offre, et le site les affiche aussitôt.</p></div><button class="btn g s" data-copy="Récupère les photos de l'hôtel depuis cette page et ajoute-les à l'offre : " data-copymsg="Demande copiée : collez-la dans Claude avec le lien">${ic('copy','s')}Copier la demande</button></div>
  <div class="bar"><label class="srch">${ic('search','s')}<input data-k="phq" id="phq" placeholder="Rechercher une photo ou un hôtel" value="${esc(phq)}" aria-label="Rechercher une photo"></label><div class="chips">${PHF.map(f=>`<button class="chip" data-phf="${f[0]}" aria-pressed="${phF===f[0]}">${f[1]}<span class="cn">${C[f[0]]}</span></button>`).join('')}</div></div>
  <div class="phs">${F.map(phTile).join('')||`<div class="empty" style="grid-column:1/-1">${ic('image')}Aucune photo ${q?'pour cette recherche':'dans ce filtre'}.</div>`}</div>`};
function phTile(e){const m=e.m,w=m&&m.by?member(m.by):null,u=e.uses,K=KIND[e.kind];
  return `<button class="pht ${u.length?'':'unused'}" data-ph="${esc(e.ref)}"><div class="ph"><img src="${esc(AGE.img(e.src))}" alt="" loading="lazy"><span class="k">${ic(K[1],'s')}${K[0]}</span>${u.length?`<span class="u" title="Utilisée dans ${plural(u.length,'offre')}">${u.length}</span>`:''}</div>
  <div class="bd"><b>${esc(nameOf(e.src))}</b><small>${u.length?`${u.some(x=>x.main)?ic('star','s'):''}${esc(u[0].o.name)}${u.length>1?` et ${u.length-1} autre${u.length>2?'s':''}`:''}`:'Non utilisée'}</small>${m&&m.at?`<small class="by">${w?mono(w,'xs'):''}${w?esc(w.n)+' · ':''}${ago(m.at)}${m.size?' · '+kb(m.size):''}</small>`:''}</div></button>`}
function phSheet(ref){const e=entryOf(ref);if(!e)return;const m=e.m,w=m&&m.by?member(m.by):null,offs=A.st().offers,abs=e.kind==='local'?new URL(AGE.img(e.src),location.href).href:e.kind==='url'?e.src:'';
  sheet(`<div class="sh-h"><div><span class="lbl">${KIND[e.kind][0]}</span><h3>${esc(nameOf(e.src))}</h3></div><button class="btn g ib" data-close aria-label="Fermer">${ic('x','s')}</button></div>
  <div class="sh-b"><div class="phd"><img src="${esc(AGE.img(e.src))}" alt="" id="phdi"></div>
   <div class="phm"><div><span class="lbl m">Taille</span><b id="phdim" class="tn">${m&&m.w?`${m.w} × ${m.h} px`:'—'}</b>${m&&m.size?`<p>${kb(m.size)}${m.orig?` · ${kb(m.orig)} à l'origine`:''}</p>`:''}</div><div><span class="lbl m">Ajoutée</span>${m&&m.at?`<b>${w?esc(w.n):'L\'équipe'}</b><p>${ago(m.at)}</p>`:`<b>${e.kind==='local'?'Photo du site':'Depuis une offre'}</b>`}</div></div>
   <p class="lbl m" style="margin:20px 0 8px">Utilisée dans</p>${e.uses.length?`<div class="phu">${e.uses.map(x=>`<button data-offer="${x.o.id}" data-et="photos"><img src="${esc(AGE.img(x.o.img))}" alt=""><span><b>${esc(x.o.name)}</b><small>${x.main?'Photo principale':'Dans la galerie'} · ${x.o.published?'en ligne':'brouillon'}</small></span>${ic('right','s')}</button>`).join('')}</div>`:`<p class="mute sm">Aucune offre pour l'instant.</p>`}
   <p class="lbl m" style="margin:22px 0 8px">Ajouter à une offre</p><div class="phadd"><select class="inp" id="pho" aria-label="Offre">${offs.map(o=>`<option value="${o.id}" ${offSel===o.id?'selected':''}>${esc(o.name)}${o.published?'':' (brouillon)'}</option>`).join('')}</select><label class="chk"><input type="checkbox" id="phmain"> Comme photo principale</label><button class="btn" data-act="phadd" data-r="${esc(ref)}">${ic('plus','s')}Ajouter</button></div></div>
  <div class="sh-f">${abs?`<button class="btn g" data-copy="${esc(abs)}">${ic('copy','s')}Copier l'adresse</button>`:''}<span style="flex:1"></span>${m?`<button class="btn g d" data-act="phrm" data-r="${esc(ref)}">${ic('trash','s')}Retirer</button>`:''}</div>`);
  const i=$('#phdi');if(i&&!(m&&m.w)){const f=()=>{const d=$('#phdim');if(d&&i.naturalWidth)d.textContent=`${i.naturalWidth} × ${i.naturalHeight} px`};i.complete?f():i.onload=f}}
function urlSheet(oid){const offs=A.st().offers;
  sheet(`<form id="phuf"><div class="sh-h"><div><span class="lbl">Photo par adresse</span><h3>Ajouter <em>depuis le web</em></h3></div><button type="button" class="btn g ib" data-close aria-label="Fermer">${ic('x','s')}</button></div>
  <div class="sh-b"><p class="mute" style="margin-bottom:16px">Collez l'adresse d'une photo : celle de votre site (clic droit, « Copier l'adresse de l'image ») ou celle du site de l'hôtel. Elle ne prend presque pas de place.</p>
   <div class="frm" style="grid-template-columns:1fr"><label class="field"><span>Adresse de l'image</span><input class="inp" id="phu" name="u" type="url" inputmode="url" required autocomplete="off" placeholder="https://www.agolfingexperience.com/wp-content/uploads/…"></label>
   <div class="php" id="phup"><span>${ic('image')}L'aperçu s'affiche ici</span></div>
   <label class="field"><span>Nom de la photo</span><input class="inp" id="phn" name="n" autocomplete="off" placeholder="Par exemple : Penina, le parcours"></label>
   <label class="field"><span>Ajouter à</span><select class="inp" name="o" id="phuo"><option value="">La médiathèque seulement</option>${offs.map(o=>`<option value="${o.id}" ${oid===o.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select></label></div></div>
  <div class="sh-f"><button type="button" class="btn g" data-close>Annuler</button><button class="btn" id="phub" disabled>${ic('plus','s')}Ajouter la photo</button></div></form>`)}
let phuT=null,phuOK=null;
function previewURL(v){clearTimeout(phuT);phuOK=null;const box=$('#phup'),b=$('#phub');if(!box)return;b&&(b.disabled=true);v=v.trim();
  if(!/^https?:\/\/\S+$/i.test(v)){box.className='php';box.innerHTML=`<span>${ic('image')}${v?'Une adresse commence par https://':'L\'aperçu s\'affiche ici'}</span>`;return}
  box.className='php ld';box.innerHTML=`<span>${ic('refresh')}Chargement de l'aperçu…</span>`;
  phuT=setTimeout(()=>loadImg(v).then(i=>{if(($('#phu')||{}).value.trim()!==v)return;phuOK={src:v,w:i.naturalWidth,h:i.naturalHeight};box.className='php ok';box.innerHTML=`<img src="${esc(v)}" alt=""><em>${i.naturalWidth} × ${i.naturalHeight} px</em>`;if(b)b.disabled=false;const n=$('#phn');if(n&&!n.value)n.placeholder=urlName(v)},
    ()=>{if(($('#phu')||{}).value.trim()!==v)return;box.className='php er';box.innerHTML=`<span>${ic('x')}Cette adresse n'affiche pas d'image. Vérifiez qu'elle mène bien à la photo elle-même (.jpg, .png, .webp).</span>`}),350)}
function addURL(f){if(!phuOK)return;const name=f.n.value.trim()||urlName(phuOK.src),oid=f.o.value,o=oid&&A.st().offers.find(x=>x.id===oid),M=mediaArr();
  if(!M.some(m=>m.src===phuOK.src))M.unshift({id:uid('m'),src:phuOK.src,name,w:phuOK.w,h:phuOK.h,at:nowISO(),by:me.id,from:'url'});
  if(!fits()){M.shift();fullSheet();return}closeSheet();
  if(o){addPhoto(o,phuOK.src,false);toast(`Photo ajoutée à ${o.name}`,'image')}else{A.logAct(`Photo ajoutée à la médiathèque par adresse : ${name}`,'offre');A.save();toast('Photo ajoutée à la médiathèque','image')}phuOK=null}
function removeMedia(ref){const e=entryOf(ref);if(!e||!e.m)return;const go=()=>{const M=mediaArr(),i=M.indexOf(e.m);
    e.uses.forEach(({o})=>{const p=photosOf(o).filter(x=>x!==e.src);const next=p.length?p:[(A.DEST[o.dest]||{}).img||'hero'];o.photos=next;o.img=next[0]});
    if(i>-1)M.splice(i,1);tidyMedia();A.logAct(`Photo retirée de la médiathèque : ${nameOf(e.src)}${e.uses.length?` (et de ${plural(e.uses.length,'offre')})`:''}`,'offre');A.save();closeSheet();toast('Photo retirée','trash')};
  if(e.uses.length)confirmSheet(`Retirer <em>cette photo</em> ?`,`Elle est utilisée dans ${e.uses.map(u=>esc(u.o.name)).join(', ')} : elle disparaîtra aussi de ${e.uses.length>1?'ces offres':'cette offre'} et du site.`,'Retirer',go);else go()}

/* factures et devis */
function docList(){const s=A.st(),D=[];
  s.trips.forEach(t=>{const c=A.client(t.clientId);if(!c)return;const rem=t.total-A.paid(t);
    if(t.status!=='demande')D.push({t,c,ty:'devis',n:t.id.replace('AGE','DV'),d:t.created,amt:t.total,st:t.signed?['ok','Signé']:['w','À signer']});
    if(['signe','acompte','solde','voyage','termine'].includes(t.status))D.push({t,c,ty:'facture',n:t.id.replace('AGE','FA'),d:(t.signed&&t.signed.at)||t.created,amt:t.total,rem,st:rem<-0.5?['w','Trop-perçu '+eur(-rem)]:rem<=0.5?['ok','Acquittée']:A.paid(t)>0?['w','Reste '+eur(rem)]:['r','À régler']});
    if(['solde','voyage','termine'].includes(t.status)){const lp=t.payments[t.payments.length-1];D.push({t,c,ty:'carnet',n:t.id,d:lp?lp.at:t.created,amt:null,st:['b','Envoyé']})}});
  return D.sort((a,b)=>a.d<b.d?1:-1)}
const DTY={devis:['Devis','contract',''],facture:['Facture','invoice','f'],carnet:['Carnet','book','c']};
function linesOf(t){return (t.invoiceLines||A.quote(t).lines).map(l=>[...l])}
function editorHTML(t){const L=linesOf(t);return `<table class="ed"><thead><tr><th>Prestation</th><th>Qté</th><th>Prix unitaire</th><th style="text-align:right">Total</th><th></th></tr></thead><tbody>${L.map((l,k)=>`<tr><td class="l"><input class="inp" data-l="${k}" data-f="0" data-t="${t.id}" data-k="l-${t.id}-${k}-0" value="${esc(l[0])}" aria-label="Prestation"><div class="d"><input class="inp" data-l="${k}" data-f="1" data-t="${t.id}" data-k="l-${t.id}-${k}-1" value="${esc(l[1]||'')}" placeholder="Détail (facultatif)" aria-label="Détail"></div></td><td class="q"><input class="inp n" type="number" min="0" data-l="${k}" data-f="2" data-t="${t.id}" data-k="l-${t.id}-${k}-2" value="${l[2]}" aria-label="Quantité"></td><td class="p"><input class="inp n" type="number" step="5" data-l="${k}" data-f="3" data-t="${t.id}" data-k="l-${t.id}-${k}-3" value="${l[3]}" aria-label="Prix unitaire"></td><td class="tt">${eur(l[2]*l[3])}</td><td class="x"><button class="btn t ib" data-dell="${k}" data-t="${t.id}" aria-label="Supprimer la ligne">${ic('trash','s')}</button></td></tr>`).join('')}</tbody></table>
  <div class="ed-f"><button class="btn g s" data-addl="${t.id}">${ic('plus','s')}Ajouter une ligne</button>${t.invoiceLines?`<button class="btn t s" data-resetl="${t.id}">${ic('refresh','s')}Revenir au calcul automatique</button>`:''}<div class="tot"><span class="lbl m">Total TTC</span>${money(L.reduce((a,l)=>a+l[2]*l[3],0))}</div></div>`}
const pdfURL=(t,ty)=>`doc.html?ref=${encodeURIComponent(t.id)}&type=${ty}`;
VIEWS.docs=()=>{const s=A.st();
  const head=`<div class="bar"><div class="seg"><button data-dtab="docs" aria-pressed="${docTab==='docs'}">${ic('docs','s')}Documents</button><button data-dtab="pay" aria-pressed="${docTab==='pay'}">${ic('card','s')}Encaissements</button></div><span class="sp"></span>${docTab==='docs'?`<div class="chips">${[['all','Tous'],['devis','Devis'],['facture','Factures'],['carnet','Carnets'],['due','À régler']].map(f=>`<button class="chip" data-df="${f[0]}" aria-pressed="${docF===f[0]}">${f[1]}</button>`).join('')}</div>`:''}</div>`;
  if(docTab==='pay'){const P=s.trips.flatMap(t=>t.payments.map(p=>({...p,t}))).sort((a,b)=>a.at<b.at?1:-1),due=s.trips.filter(t=>t.status==='acompte'||t.status==='signe').sort((a,b)=>A.dueDate(a)<A.dueDate(b)?-1:1);
    return head+`<div class="docs"><section class="card scroll"><div class="card-h"><div><span class="lbl">Reçus</span><h3>Encaissements</h3></div>${money(P.reduce((a,p)=>a+p.amount,0))}</div><table class="tb2 rsp"><thead><tr><th>Date</th><th>Client</th><th class="hm">Type</th><th class="r">Montant</th></tr></thead><tbody>${P.map(p=>`<tr class="cl" data-open="${p.t.id}"><td class="hm">${fmtD(p.at.slice(0,10))}</td><td><div class="who">${cmono(A.client(p.t.clientId),'sm')}<div><b>${esc(cname(A.client(p.t.clientId)))}</b><span>${p.kind==='acompte'?'Acompte':'Solde'} · ${esc(p.method)} · ${fmtD(p.at.slice(0,10))}</span></div></div></td><td class="hm">${p.kind==='acompte'?'Acompte':'Solde'}</td><td class="r">${money(p.amount)}</td></tr>`).join('')||'<tr><td colspan="4" class="empty">Aucun encaissement.</td></tr>'}</tbody></table></section>
    <section class="card"><div class="card-h"><div><span class="lbl">Échéances</span><h3>À <em>venir</em></h3></div></div>${due.map(t=>{const c=A.client(t.clientId),amt=t.status==="signe"?Math.max(0,A.payPlan(t).deposit-A.paid(t)):Math.max(0,t.total-A.paid(t));return `<div class="task"><span class="ti ${daysTo(A.dueDate(t))<15?'w':''}">${ic(t.status==='signe'?'euro':'wallet')}</span><div><b>${esc(cname(c))} · ${eur(amt)}</b><span>${t.status==='signe'?'Acompte, devis signé':'Solde avant le '+fmtD(A.dueDate(t))}</span></div><button class="btn g s" data-todo="remind" data-id="${t.id}">Relancer</button><button class="btn s" data-payk="${t.status==='signe'?'acompte':'solde'}" data-id="${t.id}">Reçu</button></div>`}).join('')||`<div class="empty">${ic('check')}Rien en attente.</div>`}</section></div>`}
  let D=docList();if(docF==='due')D=D.filter(d=>d.ty==='facture'&&d.rem>0);else if(docF!=='all')D=D.filter(d=>d.ty===docF);
  if(!docSel||!D.some(d=>d.t.id+'|'+d.ty===docSel))docSel=D[0]?D[0].t.id+'|'+D[0].ty:null;
  const cur=D.find(d=>d.t.id+'|'+d.ty===docSel);
  return head+`<div class="docs"><section class="card scroll" style="padding:14px 10px"><table class="tb2 rsp"><thead><tr><th>Document</th><th class="r">Montant</th><th class="r">Statut</th></tr></thead><tbody>${D.map(d=>`<tr class="cl" data-doc="${d.t.id}|${d.ty}" aria-current="${d.t.id+'|'+d.ty===docSel}"><td><div class="who"><span class="dt-ty ${DTY[d.ty][2]}">${ic(DTY[d.ty][1],'s')}</span><div><b>${DTY[d.ty][0]} ${esc(d.n)}</b><span>${esc(cname(d.c))} · ${fmtD(d.d.slice(0,10))}</span></div></div></td><td class="r">${d.amt!=null?money(d.amt):'<span class="mute">—</span>'}</td><td class="r"><span class="pill ${d.st[0]}">${esc(d.st[1])}</span></td></tr>`).join('')||`<tr><td colspan="4"><div class="empty">${ic('docs')}Aucun document.</div></td></tr>`}</tbody></table></section>
  ${cur?`<section class="dpv"><div class="dpv-h"><div><span class="lbl">${DTY[cur.ty][0]} · ${esc(cname(cur.c))}</span><h3 style="font-size:26px;margin-top:4px">${esc(cur.n)}</h3></div>
    <a class="btn" href="${pdfURL(cur.t,cur.ty)}" target="_blank" rel="noopener">${ic('download','s')}Télécharger en PDF</a>${cur.ty!=='carnet'?`<button class="btn g" data-act="docedit" aria-pressed="${docEdit}">${ic('pen','s')}${docEdit?'Terminer':'Modifier les lignes'}</button>`:''}<button class="btn g ib" data-open="${cur.t.id}" title="Ouvrir le dossier" aria-label="Ouvrir le dossier">${ic('trips','s')}</button></div>
    ${cur.ty==='facture'&&cur.rem>0?`<div class="callout" style="margin-bottom:14px"><span style="color:var(--warn)">${ic('wallet')}</span><div style="flex:1"><b>Reste ${eur(cur.rem)} à régler</b><p>${A.paid(cur.t)?'Acompte reçu. ':''}Échéance du solde : ${fmtD(A.dueDate(cur.t))}.</p></div><button class="btn g s" data-todo="remind" data-id="${cur.t.id}">Relancer</button><button class="btn s" data-payk="${A.paid(cur.t)?'solde':'acompte'}" data-id="${cur.t.id}">${A.paid(cur.t)?'Solde reçu':'Acompte reçu'}</button></div>`:''}
    ${docEdit&&cur.ty!=='carnet'?`<div class="card" style="margin-bottom:14px"><p class="mute sm" style="margin-bottom:12px">Chaque modification met à jour la facture et le devis dans l'espace du client.</p>${editorHTML(cur.t)}</div>`:''}
    <div class="paper">${A.doc(cur.t,cur.ty)}</div></section>`:''}</div>`};

VIEWS.mail=()=>{const s=A.st(),E=s.emails.slice(0,60);if(!mailSel||!E.find(e=>e.id===mailSel))mailSel=E[0]&&E[0].id;const cur=E.find(e=>e.id===mailSel);
  const MI={bienvenue:'user',demande:'mail',devis:'contract',signe:'check',acompte:'euro',relance:'bell',relance_acompte:'bell',solde:'wallet',carnet:'book',avis:'star'};
  return `<div class="ml"><section class="card mlist">${E.map(e=>{const c=A.client(e.clientId);return `<button class="mi" data-mail="${e.id}" aria-current="${e.id===mailSel}"><span class="ti mk-${e.kind}">${ic(MI[e.kind]||'mail','s')}</span><div><b>${esc((A.MAILS[e.kind]||['Email'])[0])}</b><span>${esc(cname(c))} · ${ago(e.at)}</span></div></button>`}).join('')||`<div class="empty">${ic('mail')}Aucun email envoyé.</div>`}</section>
  <section class="mprev">${cur?A.emailHTML(cur):''}</section></div>`};

/* équipe et journal */
VIEWS.team=()=>{const s=A.st(),T=team();
  const head=`<div class="bar"><div class="seg"><button data-ttab="members" aria-pressed="${teamTab==='members'}">${ic('team','s')}Membres</button><button data-ttab="journal" aria-pressed="${teamTab==='journal'}">${ic('clock','s')}Journal</button></div><span class="sp"></span><button class="btn" data-act="invite">${ic('plus','s')}Inviter un membre</button></div>`;
  if(teamTab==='members')return head+`<div class="team">${T.map(m=>{const mine=s.trips.filter(t=>t.advisor===m.id&&t.status!=='termine'),la=s.activity.find(a=>a.who===m.id),n=s.activity.filter(a=>a.who===m.id).length;
    return `<button class="mem" data-go="me" data-gm="${esc(m.id)}" title="Ouvrir l'espace de ${esc(m.n)}">${me.id===m.id?'<span class="pill b you">Vous</span>':''}${mono(m,'lg',true)}<h4>${esc(m.n)}</h4><p class="mute sm">${m.email?esc(m.email):online(m)?'En ligne':'Hors ligne'}${m.invited?' · invité·e '+ago(m.invited):''}</p>
     <div class="st2"><div><span class="fig">${mine.length}</span><small>${mine.length>1?'dossiers':'dossier'}</small></div><div>${money(mine.reduce((a,t)=>a+t.total,0))}<small>en charge</small></div></div><p class="la">${la?`${esc(la.text)} · ${ago(la.at)}`:'Pas encore d\'action.'}</p></button>`}).join('')}<button class="mem inv" data-act="invite"><div>${ic('plus')}<b>Inviter un membre</b><p class="sm">Prénom et email, c'est tout.</p></div></button></div>
   <div class="callout" style="margin-top:18px"><span style="color:#c2643f">${ic('spark')}</span><div style="flex:1"><b>Chaque membre a sa propre adresse Claude.</b><p>Ce que Claude fait est signé à son prénom dans le journal (« Sophie via Claude »).</p></div><button class="btn g s" data-go="claude">Connecter Claude</button></div>`;
  let L=s.activity.slice();if(jfP!=='all')L=L.filter(a=>jfP==='clients'?(a.who||'').startsWith('client:'):a.who===jfP);if(jfC!=='all')L=L.filter(a=>chanOf(a)===jfC);
  let lastD='';const rows=L.slice(0,80).map(a=>{const d=a.at.slice(0,10),h=d!==lastD?`<li class="day" style="display:block;border:0">${d===iso(today())?'Aujourd\'hui':d===iso(addDays(today(),-1))?'Hier':longDate(new Date(a.at))}</li>`:'';lastD=d;return h+feedHTML(a)}).join('');
  return head+`<section class="card"><div class="jf"><div class="chips"><button class="chip" data-jp="all" aria-pressed="${jfP==='all'}">Tout le monde</button>${T.map(m=>`<button class="chip" data-jp="${m.id}" aria-pressed="${jfP===m.id}">${mono(m)}${esc(m.n)}</button>`).join('')}<button class="chip" data-jp="clients" aria-pressed="${jfP==='clients'}">Clients</button></div>
   <div class="chips"><button class="chip" data-jc="all" aria-pressed="${jfC==='all'}">Tous les canaux</button>${Object.entries(CHAN).map(([k,v])=>`<button class="chip" data-jc="${k}" aria-pressed="${jfC===k}">${ic(v[1],'s')}${v[0]}</button>`).join('')}</div></div>
   <ul class="feed">${rows||`<div class="empty">${ic('clock')}Aucune action pour ce filtre.</div>`}</ul></section>`};

/* Claude : il travaille dans l'app Claude, relié au Studio par le connecteur MCP. Aucune conversation ici. */
const MCP_G=[
 ['search','Lire et chercher','Le point du jour, une recherche, ce qui a bougé.',['tableau_de_bord','rechercher','activite_recente']],
 ['trips','Dossiers et devis','Préparer, chiffrer et faire avancer un voyage.',['creer_devis','estimer_prix','lister_reservations','voir_voyage','modifier_voyage','changer_statut']],
 ['wallet','Factures et paiements','Facturer, encaisser, relancer.',['voir_facture','modifier_facture','conditions_paiement','enregistrer_paiement','envoyer_lien_paiement','relancer_solde']],
 ['clients','Clients et joueurs','Fiches, handicaps, préférences et messages.',['creer_client','voir_client','modifier_client','profil_joueur','envoyer_message']],
 ['offers','Offres et site','Ce que le site affiche, à jour tout de suite.',['lister_offres','publier_offre','modifier_prix','importer_offres']],
 ['team','Équipe','Qui fait quoi, et les nouveaux venus.',['equipe','inviter_membre','reinitialiser_demo']]];
const MCP_W=['creer_devis','modifier_voyage','changer_statut','modifier_facture','conditions_paiement','enregistrer_paiement','envoyer_lien_paiement','relancer_solde','creer_client','modifier_client','profil_joueur','envoyer_message','publier_offre','modifier_prix','importer_offres','inviter_membre','reinitialiser_demo'];
const MCP_N=MCP_G.reduce((a,g)=>a+g[3].length,0);
const MCP_EX=[
 ['pen','Devis','Prépare un devis pour Claire Martin à Penina, 7 nuits, 2 joueurs.'],
 ['wallet','Paiement','Relance le solde de Thomas Leroy.'],
 ['plane','Agenda','Quels départs la semaine prochaine ?'],
 ['card','Paiement','Envoie à Julien Roche le lien de paiement de son acompte.'],
 ['flag','Joueur','Note que Claire Martin joue handicap 14 et préfère les départs du matin.'],
 ['offers','Offres','Passe Druids Glen à 1 290 € et publie-la sur le site.'],
 ['today','Journée','Résume-moi la journée de l\'agence.']];
function loadMcp(){if(mcpTeam!==null||!(A.live&&A.live.on))return;mcpTeam='loading';let k='';try{k=localStorage.getItem('age.live.key')||''}catch(e){}
  fetch('https://sdeaihcpcqbqxrrbrxmx.supabase.co/functions/v1/agolfing-mcp/api/team?key='+encodeURIComponent(k),{cache:'no-store'}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{mcpTeam=Array.isArray(j)?j:(j&&j.team)||[];if(view==='claude')render()}).catch(()=>{mcpTeam='error';if(view==='claude')render()})}
function addrHTML(){const lv=A.live&&A.live.on;
  if(!lv)return `<div class="addr cx-ph"><div>${mono(me,'sm')}<div><b>${esc(me.n)} · vous</b><code>https://…/agolfing-mcp/mcp?cle=••••••••</code><small>${ic('lock','s')}Exemple : dans la version en direct, votre adresse personnelle s'affiche ici, prête à copier.</small></div></div></div>`;
  loadMcp();
  return `<div class="addr">${team().map(m=>{const r=Array.isArray(mcpTeam)?mcpTeam.find(x=>x.id===m.id):null;
   return `<div class="${me.id===m.id?'me':''}">${mono(m,'sm')}<div><b>${esc(m.n)}${me.id===m.id?' · vous':''}</b>${r&&r.mcp_url?`<code>${esc(r.mcp_url)}</code>`:`<span class="na">${mcpTeam==='loading'?'Chargement…':'Adresse à créer par l\'administrateur'}</span>`}</div>${r&&r.mcp_url?`<button class="btn g s" data-copy="${esc(r.mcp_url)}" data-copymsg="Adresse copiée : collez-la dans l'app Claude">${ic('copy','s')}Copier</button>`:''}</div>`}).join('')}</div>`}
VIEWS.claude=()=>{const lv=A.live&&A.live.on,s=A.st(),CA=s.activity.filter(a=>a.via==='claude'),td=iso(today()),cd=CA.filter(a=>(a.at||'').slice(0,10)===td).length,who=[...new Set(CA.map(a=>a.who).filter(Boolean))].map(member).filter(Boolean);
  const st=(n,l)=>`<li><b>${n}</b><span>${l}</span></li>`;
  return `<section class="cx-hero"><div class="cx-hx"><span class="lbl">Comment ça marche</span>
    <h2>Claude travaille dans <em>l'app Claude</em>, relié à AGE Studio par le connecteur MCP.</h2>
    <p>On ne parle pas à Claude ici. Chacun lui écrit dans claude.ai ou l'application Claude, sur ordinateur ou téléphone : il lit et modifie les mêmes dossiers que le Studio, et chaque action revient ici, signée « ${esc(me.n)} via Claude ».</p>
    <div class="cx-pills"><span class="pill ${lv?'ok':'ai'}">${lv?'Connecteur en direct':'Version démo'}</span><span class="cx-p">${ic('plug','s')}${MCP_N} outils</span><span class="cx-p">${ic('key','s')}Une adresse par membre</span></div></div>
   <div class="cx-flow" aria-hidden="true"><div class="cx-n cl"><span>${brand('claude')}</span><b>App Claude</b><small>claude.ai · ordinateur · téléphone</small></div>
    <div class="cx-w"><i></i><em>MCP</em><i></i></div>
    <div class="cx-n st"><span>${ic('home')}</span><b>AGE Studio</b><small>Dossiers · factures · offres · journal</small></div></div></section>
  <div class="cx-g">
   <section class="card cx-guide"><div class="card-h"><div><span class="lbl">Connecter Claude</span><h3>Cinq minutes, <em>une seule fois</em></h3></div></div>
    <ol class="guide"><li><div><b>Ouvrez l'app Claude</b><p>claude.ai dans le navigateur, ou l'application Claude sur ordinateur ou téléphone, avec votre propre compte.</p></div></li>
    <li><div><b>Allez dans les connecteurs</b><div class="path"><span>Paramètres</span>${ic('right','s')}<span>Connecteurs</span></div></div></li>
    <li><div><b>Ajoutez un connecteur personnalisé</b><div class="path"><span>Ajouter un connecteur personnalisé</span></div><p style="margin-top:8px">Nom : « A Golfing Experience ». Sur un abonnement Team, c'est le propriétaire de l'organisation qui l'ajoute.</p></div></li>
    <li><div><b>Collez votre adresse MCP personnelle</b><p>Chacun a la sienne : ce que Claude fait est signé à votre prénom dans le journal.</p>${addrHTML()}</div></li>
    <li><div><b>Autorisez, puis parlez normalement</b><p>Validez l'accès et activez le connecteur dans la conversation (menu des outils). C'est tout.</p></div></li></ol>
    <p class="mute sm cx-inv">${ic('plus','s')}<span>Un nouveau membre ? Invitez-le depuis la page <button class="btn t s" data-go="team">Équipe</button>, puis il suit ces étapes avec sa propre adresse.</span></p></section>
   <section class="card cx-ex"><div class="card-h"><div><span class="lbl">Ce que vous pouvez demander</span><h3>À taper <em>dans Claude</em></h3></div></div>
    <p class="mute sm cx-note">${ic('spark','s')}Quelques exemples, en français, comme à un collègue. Copiez-en un et collez-le dans l'app Claude.</p>
    <ul class="cx-q">${MCP_EX.map(x=>`<li><span class="cx-qi">${ic(x[0],'s')}</span><div><small>${x[1]}</small><q>${esc(x[2])}</q></div><button class="btn g ib" data-copy="${esc(x[2])}" data-copymsg="Demande copiée : collez-la dans l'app Claude" aria-label="Copier la demande">${ic('copy','s')}</button></li>`).join('')}</ul></section>
  </div>
  <div class="cx-g b">
   <section class="card cx-log"><div class="card-h"><div><span class="lbl">Ce que Claude a fait</span><h3>Tout est <em>tracé</em></h3></div><button class="btn g s" data-go="team" data-tt="journal">${ic('clock','s')}Journal complet</button></div>
    <ul class="cx-st">${st(CA.length,CA.length>1?'actions via Claude':'action via Claude')}${st(cd,'aujourd\'hui')}${st(who.length,who.length>1?'membres':'membre')}</ul>
    ${CA.length?`<ul class="feed">${CA.slice(0,10).map((a,k)=>feedHTML(a,k)).join('')}</ul>`:`<div class="empty">${ic('spark')}Rien pour l'instant. Dès qu'un membre demande quelque chose à Claude, l'action apparaît ici, signée à son prénom.</div>`}</section>
   <section class="card cx-tools"><div class="card-h"><div><span class="lbl">Outils du connecteur</span><h3>${MCP_N} <em>outils</em></h3></div></div>
    <p class="mute sm cx-note"><span class="cx-k"><code>lecture</code><code class="w">écriture, tracée</code></span>Claude choisit l'outil tout seul : vous n'avez pas à les connaître.</p>
    <div class="cx-tg">${MCP_G.map(g=>`<div><h5><span>${ic(g[0],'s')}</span>${g[1]}</h5><p>${g[2]}</p><div class="tools">${g[3].map(x=>`<code class="${MCP_W.includes(x)?'w':''}">${x}</code>`).join('')}</div></div>`).join('')}</div></section>
  </div>`};

/* intégrations */
function agendaItems(off,len=7){const s=A.st(),from=addDays(today(),off),to=addDays(from,len),E=[];const inR=d=>{const x=parse(d);return x>=from&&x<to};
  s.trips.forEach(t=>{const c=A.client(t.clientId),m=member(t.advisor);if(!c)return;
    if(t.status!=='termine'&&inR(t.start))E.push({d:t.start,i:'plane',tone:'b',t:`Départ · ${cname(c)}`,s:`${t.hotel}`,m,id:t.id,h:'08:00'});
    const back=iso(addDays(parse(t.start),t.nights));if(t.status!=='termine'&&inR(back))E.push({d:back,i:'home',tone:'',t:`Retour · ${cname(c)}`,s:t.hotel,m,id:t.id,h:'18:00'});
    if(t.callback){const d=/demain/i.test(t.callback.slot)?iso(addDays(parse(t.callback.at.slice(0,10)),1)):t.callback.at.slice(0,10);if(inR(d))E.push({d,i:'phone',tone:'r',t:`Rappel · ${cname(c)}`,s:t.callback.slot,m,id:t.id,h:/matin/i.test(t.callback.slot)?'09:30':'14:30'})}
    if(t.status==='acompte'&&inR(A.dueDate(t))&&t.total-A.paid(t)>0.5)E.push({d:A.dueDate(t),i:'wallet',tone:'w',t:`Échéance du solde · ${cname(c)}`,s:eur(t.total-A.paid(t)),m,id:t.id,h:'10:00'})});
  return E.sort((a,b)=>(a.d+a.h)<(b.d+b.h)?-1:1)}
/* logos des services (marques), dessinés simplement en SVG */
const BR={
 claude:'<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#D97757" stroke-width="4.2" stroke-linecap="round">'+[0,30,60,90,120,150,180,210,240,270,300,330].map((d,k)=>{const r=d*Math.PI/180,a=k%2?7:5.5,b=k%2?17:20;return `<line x1="${(24+Math.cos(r)*a).toFixed(1)}" y1="${(24+Math.sin(r)*a).toFixed(1)}" x2="${(24+Math.cos(r)*b).toFixed(1)}" y2="${(24+Math.sin(r)*b).toFixed(1)}"/>`}).join('')+'</g></svg>',
 outlook:'<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="bOl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#28A8EA"/><stop offset="1" stop-color="#0F6CBD"/></linearGradient></defs><rect x="15" y="8" width="28" height="32" rx="4" fill="url(#bOl)"/><path d="M15 22l14 9 14-9v14a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4z" fill="#0A5AA8" opacity=".55"/><rect x="5" y="13" width="22" height="22" rx="4" fill="#0F4C97"/><ellipse cx="16" cy="24" rx="5.2" ry="6.2" fill="none" stroke="#fff" stroke-width="2.8"/></svg>',
 calendar:'<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="bCa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#28A8EA"/><stop offset="1" stop-color="#0F6CBD"/></linearGradient></defs><rect x="7" y="9" width="34" height="32" rx="6" fill="url(#bCa)"/><rect x="7" y="9" width="34" height="9" rx="6" fill="#0F4C97"/><rect x="7" y="14" width="34" height="4" fill="#0F4C97"/><path d="M16 6v7M32 6v7" stroke="#0F4C97" stroke-width="3" stroke-linecap="round"/><g fill="#fff"><rect x="13" y="23" width="5" height="4" rx="1"/><rect x="21.5" y="23" width="5" height="4" rx="1"/><rect x="30" y="23" width="5" height="4" rx="1"/><rect x="13" y="31" width="5" height="4" rx="1"/><rect x="21.5" y="31" width="5" height="4" rx="1" opacity=".55"/></g></svg>',
 onedrive:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M19.5 15.5a11 11 0 0 1 19 4.6A8 8 0 0 1 38 36H14z" fill="#0364B8"/><path d="M12.5 21.5a10 10 0 0 1 17.6-1.3L38 36H13a8 8 0 0 1-.5-14.5z" fill="#1490DF"/><path d="M13 36a8 8 0 0 1-2.2-15.7L26 36z" fill="#28A8EA"/><path d="M38.4 20.1A8 8 0 0 1 38 36H22l11.2-14.8a8 8 0 0 1 5.2-1.1z" fill="#0078D4"/></svg>',
 sharepoint:'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="26" cy="16" r="11" fill="#036C70"/><circle cx="33" cy="27" r="9" fill="#1A9BA1"/><circle cx="27" cy="36" r="7" fill="#37C6D0"/><rect x="5" y="14" width="21" height="21" rx="4" fill="#03787C"/><path d="M19.3 19.8c-1-.8-2.3-1.2-3.7-1.2-2.4 0-3.9 1.3-3.9 3 0 3.6 6.8 2.4 6.8 5.4 0 1.2-1.1 2-2.9 2-1.5 0-2.9-.6-3.9-1.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>'
};
const brand=(n,c='')=>`<span class="brand ${c}">${BR[n]||''}</span>`;
const MS4='<span class="ms4"><i style="background:#f25022"></i><i style="background:#7fba00"></i><i style="background:#00a4ef"></i><i style="background:#ffb900"></i></span>';
VIEWS.int=()=>{const s=A.st(),lv=A.live&&A.live.on,mon=addDays(today(),-((today().getDay()+6)%7)+wkOff*7),off=Math.round((mon-today())/864e5),E=agendaItems(off,7).filter(e=>pipeF==='all'||e.m&&e.m.id===pipeF);
  const days=[...Array(7)].map((_,k)=>addDays(mon,k));const ex=s.trips.filter(t=>t.status!=='demande').slice(0,3);
  return `<p class="mute" style="max-width:720px;margin-bottom:20px">L'agence travaille sous Microsoft 365. Une fois branché, chaque membre retrouve ses départs, ses rappels et ses échéances dans son propre agenda Outlook, et chaque dossier a son classeur dans SharePoint. Claude lit le Drive de l'agence de son côté.</p>
  <div class="int">
   <section class="itg"><div class="itg-h"><span class="logo-t">${brand('outlook')}</span><div><h4>Outlook <em>Calendar</em></h4><span class="pill w">À connecter</span></div>${MS4}</div><p>Un agenda par membre, rempli tout seul depuis le Studio.</p><ul><li>${ic('plane','s')}Départs et retours de ses clients</li><li>${ic('phone','s')}Rappels demandés sur le site</li><li>${ic('wallet','s')}Échéances d'acompte et de solde</li></ul><button class="btn g s" data-act="ms" data-what="Outlook">${ic('lock','s')}Connecter avec Microsoft 365</button></section>
   <section class="itg"><div class="itg-h"><span class="logo-t">${brand('onedrive')}</span><div><h4>OneDrive <em>et SharePoint</em></h4><span class="pill w">À connecter</span></div>${MS4}</div><p>Les devis, factures et carnets rangés dans un dossier par client, à chaque version.</p><ul><li>${ic('folder','s')}Un classeur par dossier de voyage</li><li>${ic('docs','s')}PDF déposés à chaque envoi</li><li>${ic('team','s')}Partagé avec toute l'équipe</li></ul><button class="btn g s" data-act="ms" data-what="SharePoint">${ic('lock','s')}Connecter avec Microsoft 365</button></section>
   <section class="itg"><div class="itg-h"><span class="logo-t cl">${brand('claude')}</span><div><h4>Claude <em>(MCP)</em></h4><span class="pill ${lv?'ok':'ai'}">${lv?'Connecté':'Version démo'}</span></div></div><p>Le connecteur « A Golfing Experience » : Claude lit et modifie les mêmes données que le Studio.</p><ul><li>${ic('key','s')}Une adresse personnelle par membre</li><li>${ic('clock','s')}Chaque action signée dans le journal</li><li>${ic('cloud','s')}Le Drive de l'agence, côté Claude</li></ul><button class="btn s" data-go="claude">${ic('arrow','s')}Guide de connexion</button></section>
  </div>
  <section class="card"><div class="card-h"><div><span class="lbl">Aperçu de l'agenda · construit depuis vos dossiers</span><h3>Semaine du <em>${mon.getDate()} ${MOL[mon.getMonth()]}</em></h3></div><button class="btn g ib" data-wk="-1" aria-label="Semaine précédente">${ic('left','s')}</button><button class="btn g s" data-wk="0">Cette semaine</button><button class="btn g ib" data-wk="1" aria-label="Semaine suivante">${ic('right','s')}</button></div>
   <div class="chips" style="margin-bottom:14px"><button class="chip" data-pf="all" aria-pressed="${pipeF==='all'}">Toute l'équipe</button>${team().map(m=>`<button class="chip" data-pf="${m.id}" aria-pressed="${pipeF===m.id}">${mono(m)}${esc(m.n)}</button>`).join('')}</div>
   <div class="wk">${days.map(d=>{const ev=E.filter(e=>e.d===iso(d));return `<div class="${iso(d)===iso(today())?'td':''} ${ev.length?'':'e'}"><h5>${DOWL[d.getDay()].slice(0,3)}.<b>${d.getDate()}</b></h5>${ev.map(e=>`<button class="ev" style="--c:${e.m?e.m.c:'#1652a8'}" data-open="${e.id}"><b>${e.h} · ${esc(e.t)}</b><small>${esc(e.s)}${e.m?' · '+esc(e.m.n):''}</small></button>`).join('')}</div>`}).join('')}</div>
   ${E.length?'':'<p class="mute sm" style="margin-top:12px">Rien cette semaine : utilisez les flèches pour voir les suivantes.</p>'}</section>
  <section class="card" style="margin-top:18px"><div class="card-h"><div><span class="lbl">Aperçu du classement SharePoint</span><h3>Documents <em>de l'agence</em></h3></div><span class="pill w">À connecter</span></div>
   <div class="tree"><div>${ic('folder','s')}<b>A Golfing Experience</b></div><div class="l2">${ic('folder','s')}Dossiers clients</div>${ex.map(t=>`<div class="l3 f">${ic('folder','s')}${esc(t.id)} · ${esc(cname(A.client(t.clientId)))}</div><div class="l4">${ic('file','s')}Devis ${esc(t.id.replace('AGE','DV'))}.pdf</div>${['signe','acompte','solde','voyage','termine'].includes(t.status)?`<div class="l4">${ic('file','s')}Facture ${esc(t.id.replace('AGE','FA'))}.pdf</div>`:''}`).join('')}<div class="l2">${ic('folder','s')}Offres et contrats hôtels</div></div></section>`};

/* ---------- atelier de devis sur mesure ---------- */
let qd=null;
const QSUG=d=>{const D=A.DEST[d.dest]||{},g=d.g,px=d.g+d.n,base=d.basePP||0;return [
 ['flag','Green fee supplémentaire','Départ réservé, parcours au choix',g,D.gf||90],
 ['tool','Voiturettes','Une voiturette pour deux golfeurs, par parcours',Math.ceil(g/2)*Math.min(5,d.nights),40],
 ['trips','Transferts privés','Aéroport, hôtel et parcours, berline avec chauffeur',px,45],
 ['plane','Vols aller-retour','Depuis Lyon ou Paris, bagage golf inclus',px,290],
 ['moon','Nuit supplémentaire',d.hotel||'Même hôtel, même chambre',px,Math.max(60,Math.round(base/7/5)*5||120)],
 ['lock','Assurance annulation multirisque','4,5 % du voyage',1,'ins'],
 ['meal','Dîner gastronomique','Menu dégustation, hors boissons',px,85],
 ['star','Location de clubs','Série complète, pour le séjour',g,120],
 ['user','Leçon avec le pro du club','45 minutes, vidéo du swing',1,90],
 ['image','Surclassement vue mer','Pour tout le séjour',1,240]]};
const qPos=L=>L.filter(l=>!l.pct&&l.u>0).reduce((a,l)=>a+l.q*l.u,0);
const qSum=L=>L.reduce((a,l)=>a+l.q*l.u,0);
function qFix(){qd.lines.forEach(l=>{if(l.pct)l.u=-Math.round(qPos(qd.lines.filter(x=>x!==l))*l.pct/100)})}
function qCfg(){const o=A.st().offers.find(x=>x.id===qd.offerId);return{dest:qd.dest,hotel:qd.hotel||'Hôtel à préciser',img:qd.img||(o&&o.img)||(A.DEST[qd.dest]||{}).img||'hero',offerId:qd.offerId||'',nights:qd.nights,tours:Math.min(qd.nights,qd.tours||5),std:'5',pax:{g:qd.g,n:qd.n},room:qd.room,board:qd.board||'Logement et petit-déjeuner',basePP:qd.basePP||0,opts:qd.opts||{}}}
function qAuto(){const q=A.quote(qCfg());qd.lines=q.lines.map(l=>({l:l[0],d:l[1]||'',q:+l[2],u:+l[3]}));qd.auto=true}
function qBase(oid){const o=A.st().offers.find(x=>x.id===oid);if(!o)return;Object.assign(qd,{offerId:o.id,hotel:o.name,dest:o.dest,img:o.img,board:o.board,basePP:Math.round(o.price*(o.nights===3?7/3*.62:1)),nights:qd.touchedN?qd.nights:o.nights})}
function qNew(cid){const o=A.st().offers.find(x=>x.published)||A.st().offers[0];
  qd={id:null,cmode:'ex',clientId:cid||(A.st().clients[0]||{}).id||'',nc:{first:'',last:'',email:'',phone:''},base:'offer',offerId:'',hotel:'',dest:'algarve',img:'',board:'',basePP:0,start:iso(addDays(today(),60)),nights:7,tours:5,g:2,n:0,room:'double',opts:{transfer:1},lines:[],auto:true,pay:{...A.PAY_DEF},payTouched:false,dirty:false,saved:null};
  if(o)qBase(o.id);qAuto()}
function qFromTrip(t){qd={id:t.id,cmode:'ex',clientId:t.clientId,nc:{first:'',last:'',email:'',phone:''},base:t.offerId?'offer':'free',offerId:t.offerId||'',hotel:t.hotel,dest:t.dest,img:t.img,board:t.board,basePP:t.basePP||0,start:t.start,nights:t.nights,tours:t.tours||5,g:t.pax.g,n:t.pax.n||0,room:t.room||'double',opts:{...(t.opts||{})},
  lines:linesOf(t).map(l=>{const m=+l[3]<0&&/^(\d+(?:[.,]\d+)?)\s?%/.exec(l[1]||'');return{l:l[0],d:l[1]||'',q:+l[2],u:+l[3],pct:m?parseFloat(m[1].replace(',','.')):0}}),auto:!t.invoiceLines,pay:{...A.PAY_DEF,...(t.pay||{})},payTouched:!!t.pay,dirty:false,saved:t.id}}
function qTrip(){const s=A.st(),cfg=qCfg(),old=qd.id&&A.trip(qd.id),L=qd.lines.map(l=>[l.l,l.d,l.q,l.u]);
  return{...(old||{}),id:qd.id||`AGE-27-0${s.seq+1}`,clientId:qd.cmode==='new'?'__qnew':qd.clientId,...cfg,start:qd.start,days:A.buildDays(cfg,qd.start),total:qSum(qd.lines),status:old?old.status:'devis',advisor:old?old.advisor:me.id,created:old?old.created:nowISO(),payments:old?old.payments:[],messages:old?old.messages:[],signed:old?old.signed:null,invoiceLines:L,pay:{...qd.pay}}}
function qDoc(){const s=A.st(),t=qTrip();let tmp=null;if(qd.cmode==='new'){tmp={id:'__qnew',first:qd.nc.first||'Nouveau',last:qd.nc.last||'client',email:qd.nc.email||'adresse à renseigner',phone:qd.nc.phone,city:''};s.clients.push(tmp)}
  try{return A.doc(t,'devis')}finally{if(tmp)s.clients.splice(s.clients.indexOf(tmp),1)}}
const qMg=()=>{try{return localStorage.getItem('age.q.mg')==='1'}catch(e){return false}};
const qCost=()=>{try{return +(localStorage.getItem('age.q.cost')||80)}catch(e){return 80}};
function qTotHTML(){const L=qd.lines,pos=L.filter(l=>l.u>0).reduce((a,l)=>a+l.q*l.u,0),neg=L.filter(l=>l.u<0).reduce((a,l)=>a+l.q*l.u,0),tot=pos+neg,px=Math.max(1,qd.g+qd.n),P=A.payPlan({total:tot,payments:[],pay:qd.pay,start:qd.start});
  const cost=Math.round(pos*qCost()/100),mg=tot-cost;
  return `<p><span>Prestations</span><b class="tn">${eur(pos)}</b></p>${neg?`<p class="neg"><span>Remises</span><b class="tn">− ${eur(-neg)}</b></p>`:''}<p class="tot"><span>Total TTC</span>${money(tot)}</p><p class="pp"><span>${plural(px,'voyageur')}</span><b class="tn">${eur(Math.round(tot/px))} / pers.</b></p><p><span>Acompte ${P.pct} %</span><b class="tn">${eur(P.deposit)}</b></p>
   <div class="qmg ${qMg()?'on':''}"><button class="lnk2" data-qa="mg">${qMg()?'Masquer':'Afficher'} la marge indicative</button>${qMg()?`<div class="mg-b"><label>Coût fournisseurs estimé <input class="inp n" type="number" min="0" max="100" data-qc="cost" data-k="q-cost" value="${qCost()}"> %</label><p><span>Coût estimé</span><b class="tn">${eur(cost)}</b></p><p><span>Marge</span><b class="tn ${mg<0?'r':''}">${eur(mg)} · ${tot?Math.round(mg/tot*100):0} %</b></p><small>Visible seulement dans le Studio, jamais par le client.</small></div>`:''}</div>`}
const qE=v=>v<0?'− '+eur(-v):eur(v);
function qLinesHTML(){return `<div class="ql">${qd.lines.map((l,k)=>`<div class="qr ${l.u<0?'neg':''}" data-qk="${k}"><div class="qr-mv"><button data-qa="up" data-i="${k}" aria-label="Monter" ${k?'':'disabled'}>${ic('left','s')}</button><button data-qa="down" data-i="${k}" aria-label="Descendre" ${k<qd.lines.length-1?'':'disabled'}>${ic('right','s')}</button></div>
   <div class="qr-t"><input class="inp" data-ql="l" data-i="${k}" data-k="ql-${k}-l" value="${esc(l.l)}" aria-label="Libellé"><input class="inp d" data-ql="d" data-i="${k}" data-k="ql-${k}-d" value="${esc(l.d)}" placeholder="Détail (facultatif)" aria-label="Détail"></div>
   <label class="qr-n"><small>Qté</small><input class="inp n" type="number" min="0" data-ql="q" data-i="${k}" data-k="ql-${k}-q" value="${l.q}" ${l.pct?'readonly':''}></label>
   <label class="qr-n"><small>${l.pct?'Remise':'Prix unit.'}</small><input class="inp n" type="number" step="5" data-ql="u" data-i="${k}" data-k="ql-${k}-u" value="${l.u}" ${l.pct?'readonly':''}></label>
   <b class="qr-tt tn" data-qtt="${k}">${qE(l.q*l.u)}</b>
   <div class="qr-x"><button data-qa="dup" data-i="${k}" aria-label="Dupliquer">${ic('dup','s')}</button><button data-qa="del" data-i="${k}" aria-label="Supprimer">${ic('trash','s')}</button></div></div>`).join('')||`<div class="empty">${ic('invoice')}Aucune ligne : ajoutez une prestation.</div>`}</div>`}
VIEWS.quote=()=>{if(!qd)qNew();const s=A.st(),off=s.offers.slice().sort((a,b)=>a.name<b.name?-1:1),cl=s.clients.slice().sort((a,b)=>cname(a)<cname(b)?-1:1),ed=qd.id&&A.trip(qd.id);
  const sg=QSUG(qd);
  return `<div class="qa-top"><div class="seg"><button data-qa="new" aria-pressed="${!qd.id}">${ic('plus','s')}Nouveau devis</button>${ed?`<button aria-pressed="true">${ic('pen','s')}${esc(ed.id)} · ${esc(cname(A.client(ed.clientId)))}</button>`:''}</div>
   <label class="qa-pick"><span>Reprendre un dossier</span><select class="inp" data-qc="load" data-k="q-load"><option value="">Choisir…</option>${s.trips.filter(t=>t.status!=='termine').map(t=>`<option value="${t.id}" ${qd.id===t.id?'selected':''}>${esc(t.id)} · ${esc(cname(A.client(t.clientId)))} · ${esc(t.hotel)}</option>`).join('')}</select></label>
   <span class="pill ${qd.auto?'n':'b'}">${qd.auto?'Calcul automatique':'Lignes sur mesure'}</span></div>
  <div class="qa"><div class="qa-ed">
   <section class="card"><div class="qh"><span class="qn">1</span><div><span class="lbl">Client</span><h3 class="h3">Pour <em>qui</em> ?</h3></div><div class="seg"><button data-qa="cm" data-v="ex" aria-pressed="${qd.cmode==='ex'}">Client existant</button><button data-qa="cm" data-v="new" aria-pressed="${qd.cmode==='new'}" ${qd.id?'disabled':''}>Nouveau client</button></div></div>
    ${qd.cmode==='ex'?`<label class="field"><span>Client</span><select class="inp" data-qc="clientId" data-k="q-cl">${cl.map(c=>`<option value="${c.id}" ${qd.clientId===c.id?'selected':''}>${esc(cname(c))} · ${esc(c.email)}</option>`).join('')}</select></label>${(()=>{const c=A.client(qd.clientId);const sm=c&&A.pfSummary(c,true);return sm?`<div class="tgs" style="margin-top:10px">${sm.split(' · ').map(x=>`<span class="tg">${esc(x)}</span>`).join('')}</div>`:''})()}`
    :`<div class="frm">${[['first','Prénom'],['last','Nom'],['email','Email'],['phone','Téléphone']].map(f=>`<label class="field"><span>${f[1]}</span><input class="inp" data-qn="${f[0]}" data-k="q-nc-${f[0]}" value="${esc(qd.nc[f[0]])}" ${f[0]==='email'?'type="email"':''}></label>`).join('')}</div>`}</section>
   <section class="card"><div class="qh"><span class="qn">2</span><div><span class="lbl">Le voyage</span><h3 class="h3">Point <em>de départ</em></h3></div><div class="seg"><button data-qa="base" data-v="offer" aria-pressed="${qd.base==='offer'}">D'une offre</button><button data-qa="base" data-v="free" aria-pressed="${qd.base==='free'}">De zéro</button></div></div>
    <div class="frm">${qd.base==='offer'?`<label class="field c6"><span>Offre du catalogue</span><select class="inp" data-qc="offerId" data-k="q-of">${off.map(o=>`<option value="${o.id}" ${qd.offerId===o.id?'selected':''}>${esc(o.name)} · ${esc(o.place||'')} · dès ${eur(o.price)}</option>`).join('')}</select></label>`
     :`<label class="field"><span>Hôtel ou programme</span><input class="inp" data-qc="hotel" data-k="q-ho" value="${esc(qd.hotel)}" placeholder="Nom de l'hôtel"></label><label class="field"><span>Destination</span><select class="inp" data-qc="dest" data-k="q-de">${Object.entries(A.DEST).map(([k,d])=>`<option value="${k}" ${qd.dest===k?'selected':''}>${esc(d.n)}</option>`).join('')}</select></label>`}
     <label class="field"><span>Départ</span><input class="inp" type="date" data-qc="start" data-k="q-st" value="${qd.start}"></label>
     <div class="field"><span>Nuits</span><div class="stp"><button type="button" data-qa="st" data-f="nights" data-v="-1" aria-label="Moins">${ic('minus','s')}</button><input type="number" min="1" max="30" data-qc="nights" data-k="q-ni" value="${qd.nights}"><button type="button" data-qa="st" data-f="nights" data-v="1" aria-label="Plus">${ic('plus','s')}</button></div></div>
     <div class="field"><span>Golfeurs</span><div class="stp"><button type="button" data-qa="st" data-f="g" data-v="-1" aria-label="Moins">${ic('minus','s')}</button><input type="number" min="1" data-qc="g" data-k="q-g" value="${qd.g}"><button type="button" data-qa="st" data-f="g" data-v="1" aria-label="Plus">${ic('plus','s')}</button></div></div>
     <div class="field"><span>Accompagnants</span><div class="stp"><button type="button" data-qa="st" data-f="n" data-v="-1" aria-label="Moins">${ic('minus','s')}</button><input type="number" min="0" data-qc="n" data-k="q-n" value="${qd.n}"><button type="button" data-qa="st" data-f="n" data-v="1" aria-label="Plus">${ic('plus','s')}</button></div></div>
     <label class="field"><span>Chambre</span><select class="inp" data-qc="room" data-k="q-ro"><option value="double" ${qd.room!=='single'?'selected':''}>Double ou twin</option><option value="single" ${qd.room==='single'?'selected':''}>Individuelle</option></select></label></div>
    ${!qd.auto?`<p class="mute sm" style="margin-top:10px">Lignes sur mesure : changer le séjour ne modifie plus les prix. <button class="lnk2" data-qa="auto">Revenir au calcul automatique</button></p>`:''}</section>
   <section class="card"><div class="qh"><span class="qn">3</span><div><span class="lbl">Prestations</span><h3 class="h3">Les <em>lignes</em></h3></div><button class="btn g s" data-qa="add">${ic('plus','s')}Ligne libre</button></div>
    ${qLinesHTML()}
    <p class="lbl m" style="margin:18px 0 10px">Ajouter en un clic</p><div class="qs">${sg.map((x,k)=>`<button data-qa="sug" data-i="${k}">${ic(x[0],'s')}<span>${x[1]}</span><small class="tn">${x[4]==='ins'?'4,5 %':eur(x[4])}</small></button>`).join('')}</div>
    <div class="qd"><span class="lbl m">Remise</span><input class="inp" data-qd="label" data-k="q-dl" value="${esc(qd.dl||'Remise fidélité')}" aria-label="Libellé de la remise"><input class="inp n" type="number" min="0" data-qd="v" data-k="q-dv" value="${esc(qd.dv||10)}" aria-label="Valeur"><div class="seg"><button data-qa="dt" data-v="pct" aria-pressed="${(qd.dt||'pct')==='pct'}">%</button><button data-qa="dt" data-v="eur" aria-pressed="${qd.dt==='eur'}">€</button></div><button class="btn s" data-qa="disc">${ic('minus','s')}Appliquer</button></div></section>
   <section class="card"><div class="qh"><span class="qn">4</span><div><span class="lbl">Paiement</span><h3 class="h3">Acompte <em>et solde</em></h3></div><span class="pill w">Démonstration</span></div>
    <div class="frm"><label class="field"><span>Acompte (%)</span><input class="inp" type="number" min="0" max="100" step="5" data-qp="depositPct" data-k="q-pp" value="${qd.pay.depositPct}"></label><label class="field"><span>Ou montant fixe (€)</span><input class="inp" type="number" min="0" step="10" data-qp="depositAmt" data-k="q-pa" value="${qd.pay.depositAmt??''}" placeholder="—"></label>
     <label class="field"><span>Acompte avant le</span><input class="inp" type="date" data-qp="depositDue" data-k="q-pd" value="${qd.pay.depositDue||''}"></label><label class="field"><span>Solde, jours avant départ</span><input class="inp" type="number" min="0" max="120" data-qp="balanceDays" data-k="q-pb" value="${qd.pay.balanceDays}"></label>
     <div class="field c6"><span>Moyens</span><div class="chips">${[['virement','Virement'],['lien','Lien de paiement en ligne'],['cb','Carte par téléphone']].map(m=>`<button class="chip" data-qa="meth" data-v="${m[0]}" aria-pressed="${qd.pay.methods.includes(m[0])}">${m[1]}</button>`).join('')}</div></div></div></section>
  </div>
  <aside class="qa-pv"><section class="card qa-sum"><div class="qa-sh"><span class="lbl">Total</span>${ed?`<span class="pill ${ed.status==='demande'?'n':ed.status==='devis'?'b':'ok'}">${esc(ed.id)} · ${ed.status==='demande'?'Brouillon':esc(A.SL[ed.status]||'')}</span>`:'<span class="pill n">Non enregistré</span>'}</div><div id="qtot">${qTotHTML()}</div>
    <div class="qa-act">${cta(qd.id?'Enregistrer et envoyer':'Créer et envoyer au client','data-qa="send"')}<button class="btn g" data-qa="save">${ic('check','s')}${qd.id?'Enregistrer':'Enregistrer le brouillon'}</button>${qd.auto?'':`<button class="btn t s" data-qa="auto">${ic('refresh','s')}Revenir au calcul automatique</button>`}${qd.id?`<button class="btn t s" data-opent="${qd.id}">${ic('trips','s')}Ouvrir le dossier</button>`:''}</div></section>
   <div class="qa-doc"><p class="lbl m">Aperçu · ce que reçoit le client</p><div class="paper-in" id="qpv">${qDoc()}</div></div></aside></div>`};
function qLive(){qFix();const t=$('#qtot');if(t){const f0=$('.tot .fig',t),v0=f0?+f0.dataset.v:0;t.innerHTML=qTotHTML();const f1=$('.tot .fig',t);if(f1)cuFig(f1,v0,.7)}const p=$('#qpv');if(p)p.innerHTML=qDoc();qd.lines.forEach((l,k)=>{const e=$(`[data-qtt="${k}"]`);if(e)e.textContent=qE(l.q*l.u);const u=$(`[data-ql="u"][data-i="${k}"]`);if(u&&l.pct&&document.activeElement!==u)u.value=l.u})}
function qSet(f,v){if(f==='nights'||f==='g'||f==='n'){v=Math.max(f==='n'?0:1,Math.min(f==='nights'?30:99,+v||0));if(f==='nights')qd.touchedN=1}
  if(f==='offerId'){qd.touchedN=0;qBase(v)}else qd[f]=v;
  if(f==='hotel'&&!qd.auto&&qd.lines[0]&&/^Séjour/.test(qd.lines[0].l))qd.lines[0].l=`Séjour ${qd.nights} nuits, ${v}`;
  if(qd.auto&&['offerId','nights','g','n','room','dest','start'].includes(f))qAuto();
  else if(!qd.auto&&['offerId','nights','g','n','room'].includes(f)){const keep=qd.lines.filter(l=>l.u<0||l.pct);qAuto();qd.auto=false;qd.lines=qd.lines.concat(keep.map(l=>({...l,q:l.pct?1:l.q})));toast(keep.length?'Prix recalculés, remises conservées':'Prix recalculés','check')}
  qFix();qd.dirty=true}
function qSave(send){const s=A.st();
  if(qd.cmode==='new'&&(!qd.nc.first.trim()||!qd.nc.email.trim())){toast('Indiquez au moins le prénom et l\'email du client','x');return}
  if(!qd.lines.length){toast('Ajoutez au moins une ligne','x');return}
  if(qd.cmode!=='new'&&!A.client(qd.clientId)){toast('Choisissez ou créez un client','x');return}
  if(!qd.start){toast('Indiquez la date de départ','x');return}
  by('studio',()=>{let c;
    if(qd.cmode==='new'){c=s.clients.find(x=>x.email.toLowerCase()===qd.nc.email.trim().toLowerCase());if(!c){c={id:uid('c'),first:qd.nc.first.trim(),last:qd.nc.last.trim(),email:qd.nc.email.trim(),phone:qd.nc.phone.trim(),city:'',pw:'',since:nowISO(),idx:''};s.clients.push(c);A.logAct(`Nouveau client créé dans l'atelier : ${cname(c)}`,'compte')}qd.cmode='ex';qd.clientId=c.id}
    else c=A.client(qd.clientId);
    const cfg=qCfg(),L=qd.lines.map(l=>[l.l,l.d,+l.q,+l.u]),tot=qSum(qd.lines),disc=qd.lines.filter(l=>l.u<0);let t=qd.id&&A.trip(qd.id);
    if(!t){t={id:`AGE-27-0${++s.seq}`,clientId:c.id,...cfg,start:qd.start,days:A.buildDays(cfg,qd.start),total:tot,status:'demande',advisor:me.id,created:nowISO(),payments:[],messages:[],signed:null,callback:null};s.trips.push(t);qd.id=t.id}
    else{const re=t.start!==qd.start||t.nights!==cfg.nights||t.dest!==cfg.dest;Object.assign(t,cfg,{clientId:c.id,start:qd.start});if(re)t.days=A.buildDays(t,t.start)}
    if(qd.auto){delete t.invoiceLines;t.total=A.quote(t).total}else{t.invoiceLines=L;t.total=tot}
    if(qd.payTouched)t.pay={...A.PAY_DEF,...(t.pay||{}),...qd.pay};
    A.logAct(`Devis sur mesure ${qd.saved?'mis à jour':'créé'} pour ${cname(c)} : ${t.hotel}, ${eur(t.total)}${qd.auto?'':` (${plural(L.length,'ligne')}${disc.length?', '+disc.map(l=>l.l).join(', '):''})`}`,'devis',t.id);
    qd.saved=t.id;qd.dirty=false;A.save();
    if(send){if(['demande','devis'].includes(t.status))A.setStatus(t.id,'devis');else{s.emails.unshift({id:uid('e'),tripId:t.id,clientId:t.clientId,kind:'devis',at:nowISO()});A.logAct(`Devis mis à jour renvoyé à ${cname(c)}`,'devis',t.id);A.save()}toast(`Devis envoyé à ${cname(c)}`,'send')}
    else toast('Devis enregistré')})}
function qGo(id,cid){if(id){const t=A.trip(id);if(t)qFromTrip(t)}else qNew(cid);closeAll();offSel=null;view='';go('quote')}

/* ---------- tiroir : dossier ou client ---------- */
const STEPS=['demande','devis','signe','acompte','solde','voyage','termine'];
function drawer(keep){const dr=$('#dr');if(!open)return;
  const keepM=$('#dmi')?$('#dmi').value:'';
  if(open.type==='client'){const c=A.client(open.id);if(!c)return closeAll();dr.classList.add('wide','full');dr.innerHTML=clientHTML(c)}
  else{const t=A.trip(open.id);if(!t)return closeAll();dr.classList.remove('wide');dr.classList.add('full');dr.innerHTML=tripHTML(t)}
  if($('#dmi'))$('#dmi').value=keepM;const ch=$('.msgs');if(ch&&!keep)ch.scrollTop=ch.scrollHeight;
  if(!keep){dr.classList.add('on');$('#scrim').classList.add('on');document.body.style.overflow='hidden';if(ON)drIn()}}
/* entrée du tiroir : contenu en cascade, montants et anneaux qui se remplissent */
function cuFig(f,from,dur=1.2){const nv=$('.nv',f),to=+f.dataset.v;if(!nv||!ON||from===to)return;const o={v:from};G.to(o,{v:to,duration:dur,ease:'expo.out',onUpdate:()=>nv.textContent=nf(o.v)})}
function ringIn(root){if(!root)return;$$('.ring .fg',root).forEach(c=>{const C=+c.getAttribute('stroke-dasharray');if(C)G.from(c,{attr:{'stroke-dashoffset':C},duration:1.3,delay:.25,ease:'expo.out'})})}
function drIn(){const dr=$('#dr'),els=$$('.dz-hero, .dz-main>*, .dz-side>*, .dh, .db>*:not(.dz)',dr);
  G.from(els,{opacity:0,y:18,duration:.8,stagger:.045,delay:.12,ease:'expo.out',clearProps:'opacity,transform'});
  const h=$('.dz-hero img',dr);if(h)G.from(h,{scale:1.08,duration:1.6,ease:'expo.out',clearProps:'transform'});
  $$('.dz-amt .fig[data-v], .cl-st .fig[data-v]',dr).forEach(f=>cuFig(f,0,1.4));ringIn(dr)}
function tabIn(){if(!ON)return;const x=$$('#dtc>*');G.from(x,{opacity:0,y:10,duration:.5,stagger:.04,ease:'expo.out',clearProps:'opacity,transform'});ringIn($('#dtc'))}
function openTrip(id,tab){open={type:'trip',id};dtab=tab||'res';drawer()}
function openClient(id){open={type:'client',id};drawer()}
function closeAll(){open=null;$('#dr').classList.remove('on');$('#scrim').classList.remove('on');$('#sheet').classList.remove('on');document.body.style.overflow=''}
/* ---------- dossier voyage, façon espace client ---------- */
const FRISE=[['devis','Devis'],['signe','Signé'],['acompte','Acompte'],['solde','Solde'],['voyage','Départ']];
const FRI={demande:-1,devis:0,signe:1,acompte:2,solde:3,voyage:4,termine:5};
const docURL=(t,ty)=>`doc.html?type=${ty}&ref=${encodeURIComponent(t.id)}`;
const cta=(label,attrs,cls='')=>`<button class="btn cta ${cls}" ${attrs}><span>${label}</span><i>${ic('arrow','s')}</i></button>`;
const ring=(pct,lbl,sz=74)=>{const r=sz/2-5,C=2*Math.PI*r;return `<span class="ring" style="--s:${sz}px"><svg viewBox="0 0 ${sz} ${sz}"><circle cx="${sz/2}" cy="${sz/2}" r="${r}" class="bg"/><circle cx="${sz/2}" cy="${sz/2}" r="${r}" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-Math.min(100,Math.max(0,pct))/100)}"/></svg><b>${Math.round(pct)}<small>%</small></b>${lbl?`<em>${lbl}</em>`:''}</span>`};
function nextOf(t,c){const P=A.payPlan(t),D=A.DEST[t.dest]||{n:''},LK=P.link&&!P.link.paidAt&&P.link.amount>0?P.link:null,pvB=cta('Voir la page de paiement du client',`data-pv="page" data-t="${t.id}"`);
  return{demande:['À faire','Préparer le devis sur mesure',`${D.n} · ${plural(t.pax.g,'golfeur')} · ${t.nights} nuits${t.callback?' · rappel demandé : '+t.callback.slot.toLowerCase():''}`,cta('Ouvrir l\'atelier de devis',`data-qopen="${t.id}"`)],
   devis:['En attente du client','Signature du devis en ligne',`${eur(t.total)} · envoyé ${ago(t.created)} · valable 7 jours`,cta(`Écrire à ${esc(c.first)}`,'data-dt="msg"')],
   signe:['À encaisser',`Acompte de ${eur(Math.max(0,P.deposit-P.paid))} · ${P.pct} %`,LK?`Lien envoyé ${ago(LK.sentAt)} à ${esc(c.first)} · simulez son paiement (démonstration)`:`${P.depositDue?'Au plus tard le '+fmtD(P.depositDue):'À la signature'} · virement ou paiement en ligne`,LK?pvB:cta('Envoyer un lien de paiement',`data-plink="${t.id}"`)],
   acompte:P.paid>=t.total-0.5?['Tout est réglé',P.paid>t.total+0.5?`Trop-perçu de ${eur(P.paid-t.total)}`:'Rien à encaisser',P.paid>t.total+0.5?'À rembourser au client ou à garder en avoir':'Le total est couvert par les paiements reçus','']:['À encaisser',`Solde de ${eur(P.rest)} avant le ${fmtD(A.dueDate(t))}`,LK?`Lien du solde envoyé ${ago(LK.sentAt)} · simulez le paiement (démonstration)`:`Échéance ${inDays(A.dueDate(t))} · ${P.balanceDays} jours avant le départ`,LK?pvB:cta('Envoyer le lien du solde',`data-plink="${t.id}"`)],
   solde:['Tout est prêt','Le carnet de voyage est disponible',`Départ ${inDays(t.start)} · ${esc(t.hotel)}`,`<a class="btn cta" href="${docURL(t,'carnet')}" target="_blank" rel="noopener"><span>Ouvrir le carnet</span><i>${ic('arrow','s')}</i></a>`],
   voyage:['En voyage',`${esc(c.first)} est à ${esc(D.n)}`,'Assistance 7j/7 au 04 78 39 48 20',cta(`Écrire à ${esc(c.first)}`,'data-dt="msg"')],
   termine:['Voyage terminé','Demander un avis et proposer le prochain voyage','Le client garde son profil et ses préférences',cta('Nouveau devis pour ce client',`data-qnew="${c.id}"`)]}[t.status]||['','','','']}
const DTABS=[['res','Aperçu'],['fac','Devis et facture'],['pay','Paiements'],['prg','Programme'],['car','Carnet'],['msg','Messages'],['pf','Profil client'],['docs','Documents'],['log','Journal']];
function payTab(t,c){const P=A.payPlan(t),p={...A.PAY_DEF,...(t.pay||{})},pays=t.payments.slice().sort((a,b)=>a.at<b.at?1:-1),pct=t.total?P.paid/t.total*100:0,L=P.link;
  const depOk=t.payments.some(x=>x.kind==='acompte'),solOk=P.rest<=0&&t.total>0;
  return `<div class="demo-b">${ic('lock','s')}<span><b>Démonstration.</b> Les liens, le RIB et la page de paiement sont factices : aucun argent ne circule.</span></div>
  <section class="card pz"><div class="pz-h">${ring(pct,'réglé',96)}<div><span class="lbl">Échéancier</span><h3>${eur(P.paid)} <em>réglés sur ${eur(t.total)}</em></h3><p class="mute sm">${P.custom?'Conditions sur mesure':'Conditions standard : 30 % à la signature, solde 30 jours avant le départ'}</p></div></div>
   <ol class="pz-l"><li class="${depOk?'ok':''}"><span class="d">${depOk?ic('check','s'):'1'}</span><div><b>Acompte · ${P.pct} %</b><small>${depOk?'Réglé':P.depositDue?'Au plus tard le '+fmtD(P.depositDue):'À la signature du devis'}</small></div><b class="tn">${eur(P.deposit)}</b><span class="pill ${depOk?'ok':t.status==='signe'?'w':'n'}">${depOk?'Réglé':t.status==='signe'?'À régler':'À venir'}</span></li>
   <li class="${solOk?'ok':''}"><span class="d">${solOk?ic('check','s'):'2'}</span><div><b>Solde · ${100-P.pct} %</b><small>${solOk?'Réglé':'Avant le '+fmtD(A.dueDate(t))+' · '+P.balanceDays+' jours avant le départ'}</small></div><b class="tn">${eur(P.balance)}</b><span class="pill ${solOk?'ok':depOk?'w':'n'}">${solOk?'Réglé':depOk?'À régler':'À venir'}</span></li></ol></section>
  <div class="pz-g">
  <section class="card"><span class="lbl">Conditions</span><h3 class="h3">Acompte <em>et échéances</em></h3>
   <div class="frm" style="margin-top:14px"><div class="field c6"><span>Acompte</span><div class="seg"><button data-paym="pct" aria-pressed="${p.depositAmt==null||p.depositAmt===''}">En %</button><button data-paym="amt" aria-pressed="${p.depositAmt!=null&&p.depositAmt!==''}">Montant fixe</button></div></div>
    ${p.depositAmt!=null&&p.depositAmt!==''?`<label class="field"><span>Montant de l'acompte (€)</span><input class="inp" type="number" min="0" step="10" data-pay="depositAmt" data-k="py-${t.id}-amt" value="${esc(p.depositAmt)}"></label>`:`<label class="field"><span>Pourcentage</span><div class="pct"><input class="inp" type="number" min="0" max="100" step="5" data-pay="depositPct" data-k="py-${t.id}-pct" value="${esc(p.depositPct)}"><em>%</em></div></label>`}
    <label class="field"><span>Acompte à régler avant</span><input class="inp" type="date" data-pay="depositDue" data-k="py-${t.id}-dd" value="${esc(p.depositDue||'')}"></label>
    <label class="field"><span>Solde, jours avant le départ</span><input class="inp" type="number" min="0" max="120" data-pay="balanceDays" data-k="py-${t.id}-bd" value="${esc(p.balanceDays)}"></label>
    <div class="field"><span>Moyens proposés</span><div class="chips">${[['virement','Virement'],['lien','Lien de paiement en ligne'],['cb','Carte par téléphone']].map(m=>`<button class="chip" data-paymeth="${m[0]}" aria-pressed="${(p.methods||[]).includes(m[0])}">${m[1]}</button>`).join('')}</div></div>
    <label class="field c6"><span>Note sur le devis (facultatif)</span><input class="inp" data-pay="note" data-k="py-${t.id}-note" value="${esc(p.note||'')}" placeholder="Ex. solde en deux fois possible"></label></div>
   <p class="mute sm" style="margin-top:12px">Le devis, la facture et les emails du client suivent ces conditions.${t.pay?` <button class="lnk2" data-payreset="${t.id}">Revenir aux conditions standard</button>`:''}</p></section>
  <section class="card plk"><span class="lbl">Paiement en ligne</span><h3 class="h3">Lien <em>de paiement</em></h3>
   ${L?`<div class="plk-u"><code>${esc(L.url)}</code><button class="btn g s" data-copy="${esc(L.url)}" data-copymsg="Lien copié">${ic('copy','s')}Copier</button></div><p class="mute sm plk-s">${L.kind==='solde'?'Solde':'Acompte'} de <b>${eur(L.amount)}</b> · envoyé ${ago(L.sentAt)} à ${esc(c.email)}${L.paidAt?` <span class="pill ok">${ic('check','s')}Payé ${ago(L.paidAt)}</span>`:` <span class="pill w">En attente du client</span>`}</p>`:`<p class="mute sm" style="margin:8px 0 14px">Un lien sécurisé façon Stripe, envoyé par email : carte, Apple Pay ou Google Pay.</p>`}
   <div class="quick">${P.rest>0?cta(L&&!L.paidAt?'Renvoyer le lien':'Générer et envoyer le lien',`data-plink="${t.id}"`):`<span class="pill ok">${ic('check','s')}Dossier entièrement réglé</span>`}<button class="btn g s" data-pv="mail" data-t="${t.id}">${ic('mail','s')}Aperçu de l'email</button><button class="btn g s" data-pv="page" data-t="${t.id}">${ic('card','s')}Page de paiement client</button></div>
   <div class="rib"><span class="lbl m">Virement bancaire</span><p><b>A Golfing Experience SARL</b></p><p class="tn">IBAN FR76 •••• •••• •••• •••• •••• ••• <i>à renseigner</i></p><p class="tn">BIC •••••••• <i>à renseigner</i></p><p class="mute sm">Référence à indiquer : <b>${esc(t.id)}</b></p></div></section></div>
  <section class="card"><span class="lbl">Encaissements</span><h3 class="h3">Enregistrer <em>un paiement reçu</em></h3>
   <form class="frm payrec" id="prf" style="margin-top:14px"><label class="field"><span>Type</span><select class="inp" name="k"><option value="acompte" ${depOk?'':'selected'}>Acompte</option><option value="solde" ${depOk?'selected':''}>Solde</option></select></label>
    <label class="field"><span>Montant (€)</span><input class="inp" name="a" type="number" min="0" step="1" value="${depOk?P.rest:Math.max(0,P.deposit-P.paid)}"></label>
    <label class="field"><span>Moyen</span><select class="inp" name="m">${['Virement','Lien de paiement','Carte bancaire','Chèque'].map(x=>`<option>${x}</option>`).join('')}</select></label>
    <div class="field"><span>&nbsp;</span><button class="btn">${ic('check','s')}Enregistrer</button></div></form>
   <ul class="pay-h">${pays.map(x=>`<li><span class="ti">${ic(x.kind==='acompte'?'euro':'wallet')}</span><div><b>${x.kind==='acompte'?'Acompte':'Solde'} · ${esc(x.method||'')}</b><small>${fmtD(x.at.slice(0,10))} · ${ago(x.at)}</small></div><b class="tn">${eur(x.amount)}</b></li>`).join('')||`<li class="mute sm">Aucun paiement reçu pour l'instant.</li>`}</ul></section>`}
function pfTab(c){const p=A.profile(c),L=A.pfLabel,X=A.PFX,done=A.pfDone(p);
  const row=(k,v)=>`<div><span class="lbl m">${k}</span><b>${v||'<span class="mute">—</span>'}</b></div>`;
  const tags=a=>a.filter(Boolean).map(x=>`<span class="tg">${esc(x)}</span>`).join('');
  return `<section class="card pf-h"><div class="pf-idx"><span class="lbl">Index</span><b class="fig">${A.idxFmt(p.idx)}</b><p>${A.idxCat(p.idx)}${p.club?' · '+esc(p.club):''}</p></div>${ring(done,'profil',96)}<div class="pf-s"><span class="lbl m">En une ligne</span><p>${esc(A.pfSummary(c))||'Profil à compléter avec le client.'}</p></div></section>
  <div class="pf-g"><section class="card"><span class="lbl">Le golf</span><div class="kv2">${row('Fréquence',esc(L(X.FREQ,p.freq)))}${row('Départs',esc(L(X.TEE,p.tee)))}${row('Voiturette',p.cart==null?'':p.cart?'Oui':'Non')}${row('Clubs',p.rent?'Location ('+(p.hand==='gaucher'?'gaucher':'droitier')+')':'Les siens')}</div><div class="tgs">${tags(p.style.map(x=>L(X.STYLE,x)))}</div></section>
  <section class="card"><span class="lbl">La chambre</span><div class="kv2">${row('Lit',esc(L(X.BED,p.bed)))}${row('Étage',esc(L(X.FLOOR,p.floor)))}${row('Vue',esc(L(X.VIEW,p.view)))}${row('Occasion',esc(L(X.OCC,p.occ))+(p.occDate?' · '+fmtD(p.occDate):''))}</div></section>
  <section class="card"><span class="lbl">Table et voyage</span><div class="kv2">${row('Aéroport',esc(L(X.AIR,p.air)))}${row('Classe',esc(L(X.CLS,p.cls)))}${row('Allergie',esc(p.allergy))}${row('Accompagnants',p.nong?plural(p.nong,'non-golfeur'):'')}</div><div class="tgs">${tags(p.diet.map(x=>L(X.DIET,x)))}</div></section>
  <section class="card"><span class="lbl">Notes de l'équipe</span><textarea class="inp" data-cnote="${c.id}" data-k="cn2-${c.id}" rows="5" style="margin-top:10px" placeholder="Préférences, habitudes, partenaires de jeu…">${esc(c.notes||'')}</textarea><p class="mute sm" style="margin-top:6px">Le client remplit son profil depuis son espace ; Claude le lit aussi.</p></section></div>`}
function docsTab(t){const em=A.st().emails.filter(e=>e.tripId===t.id),cnf=['signe','acompte','solde','voyage','termine'].includes(t.status);
  const D=[['devis','Devis',t.id.replace('AGE','DV'),'contract',t.status!=='demande'],['facture','Facture',t.id.replace('AGE','FA'),'invoice',cnf],['carnet','Carnet de voyage',t.id,'book',['solde','voyage','termine'].includes(t.status)]];
  return `<div class="dcs">${D.map(d=>`<div class="dc ${d[4]?'':'off'}"><span class="dc-i">${ic(d[3])}</span><div><b>${d[1]}</b><small>N° ${esc(d[2])} · ${d[4]?'visible par le client':'pas encore envoyé'}</small></div><a class="btn g s" href="${docURL(t,d[0])}" target="_blank" rel="noopener">${ic('eye','s')}Ouvrir</a></div>`).join('')}</div>
  <section class="card" style="margin-top:16px"><span class="lbl">Emails</span><h3 class="h3">Envoyés <em>au client</em></h3><ul class="pay-h">${em.map(e=>`<li><span class="ti">${ic('mail')}</span><div><b>${esc((A.MAILS[e.kind]||['Message'])[0])}</b><small>${fmtD(e.at.slice(0,10))} · ${ago(e.at)}</small></div><button class="btn g s" data-emv="${e.id}">${ic('eye','s')}Lire</button></li>`).join('')||'<li class="mute sm">Aucun email.</li>'}</ul></section>`}
function tlHTML(t){const cur={demande:1,devis:2,signe:3,acompte:4,solde:5,voyage:5,termine:6}[t.status]??0,P=A.payPlan(t),pa=k=>t.payments.find(x=>x.kind===k),em=k=>A.st().emails.slice().reverse().find(e=>e.tripId===t.id&&e.kind===k),d=x=>x?fmtDS(x.slice(0,10)):'';
  const st=[['Demande de devis',d(t.created)||'Reçue'],['Devis envoyé',em('devis')?d(em('devis').at):cur>=2?d(t.created):'À préparer'],['Signé',t.signed?d(t.signed.at):cur>2?'Signé':'En attente'],['Acompte',pa('acompte')?d(pa('acompte').at)+' · '+eur(pa('acompte').amount):eur(P.deposit)],['Solde',pa('solde')?d(pa('solde').at)+' · '+eur(pa('solde').amount):cur>4?'Réglé':'Avant le '+fmtDS(A.dueDate(t))],['Départ',t.status==='voyage'?'En voyage':fmtDS(t.start)]];
  return `<section class="card dz-tl" aria-label="Étapes du dossier"><ol>${st.map((x,i)=>`<li class="${i<cur?'ok':''} ${i===cur?'cur':''}"><span class="d">${i<cur?ic('check','s'):i+1}</span><b>${x[0]}</b><small class="tn">${esc(x[1])}</small></li>`).join('')}</ol></section>`}
function crewHTML(t,c){const p=A.profile(c),L=A.pfLabel,X=A.PFX,g=t.pax.g,n=t.pax.n||0,row=(k,v)=>v?`<p><span>${k}</span><b>${v}</b></p>`:'';
  const ppl=[`<li>${cmono(c,'sm')}<div><b>${esc(cname(c))}</b><small>Golfeur · titulaire du dossier${p.idx!=null?' · index '+A.idxFmt(p.idx):''}</small></div></li>`].concat(Array.from({length:Math.max(0,g-1)},(_,i)=>`<li><span class="dz-av">${i+2}</span><div><b>Golfeur ${i+2}</b><small>Nom et index à compléter</small></div></li>`),Array.from({length:n},(_,i)=>`<li><span class="dz-av nb">${ic('user','s')}</span><div><b>Accompagnant${n>1?' '+(i+1):''}</b><small>Non-golfeur</small></div></li>`));
  return `<section class="card dz-crew"><div class="card-h"><div><span class="lbl">Voyageurs et golf</span><h3 class="h3">${plural(g+n,'voyageur')}</h3></div><button class="btn t s" data-dt="pf">${ic('user','s')}Profil complet</button></div>
   <div class="dz-crew-g"><ul class="dz-ppl">${ppl.join('')}</ul><div class="dz-gp"><div class="dz-idx"><span class="lbl m">Index</span><b class="fig">${A.idxFmt(p.idx)}</b><small>${esc(A.idxCat(p.idx)||'')}</small></div>${row('Départs',esc(L(X.TEE,p.tee)))}${row('Voiturette',p.cart==null?'':p.cart?'Oui':'Non')}${row('Clubs',p.rent?'Location ('+(p.hand==='gaucher'?'gaucher':'droitier')+')':'Les siens')}${row('Chambre',esc(L(X.BED,p.bed)))}${row('Régime',esc((p.diet||[]).map(x=>L(X.DIET,x)).join(', ')))}</div></div></section>`}
function tripHTML(t){const c=A.client(t.clientId)||{first:'',last:'',email:''},D=A.DEST[t.dest]||{n:'',country:''},m=member(t.advisor),end=iso(addDays(parse(t.start),t.nights)),fi=FRI[t.status]??-1,P=A.payPlan(t),dl=daysTo(t.start),nx=nextOf(t,c);
  const acts=[];if(t.status==='demande')acts.push(['devis','Envoyer le devis','send']);if(t.status==='devis')acts.push(['sign','Marquer comme signé','contract']);if(t.status==='signe')acts.push(['payA','Acompte reçu','euro']);if(t.status==='acompte')acts.push(['remind','Relancer le solde','bell'],['payS','Solde reçu','wallet']);if(t.callback)acts.push(['cb','Rappel effectué','phone']);
  const o=t.opts||{},opts=[o.transfer&&'Transferts privés',o.cart&&'Voiturettes',o.flights&&'Vols',o.insurance&&'Assurance annulation'].filter(Boolean);
  const tabs={
   res:`${t.req&&A.reqLines?(()=>{const L=A.reqLines(t)||[];return L.length?`<section class="card rq"><div class="rq-h"><span class="ti mk-demande">${ic('mail','s')}</span><div><span class="lbl">Demande de devis du client</span><h3 class="h3">Ce que ${esc(c.group?cname(c):(c.first||"le client"))} <em>a demandé</em></h3></div></div><dl class="rq-l">${L.map(x=>`<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl></section>`:''})():''}<section class="card"><span class="lbl">Le séjour</span><div class="kv2" style="margin-top:12px"><div><span class="lbl m">Dates</span><b>${fmtD(t.start)}</b><p>au ${fmtD(end)} · ${t.nights} nuits</p></div><div><span class="lbl m">Voyageurs</span><b>${plural(t.pax.g,'golfeur')}</b><p>${t.pax.n?plural(t.pax.n,'accompagnant'):'Chambre '+(t.room==='single'?'individuelle':'double ou twin')}</p></div><div><span class="lbl m">Hôtel</span><b>${esc(t.hotel)}</b><p>${esc(t.board||'')}</p></div><div><span class="lbl m">Golf</span><b>${plural(t.days.filter(d=>d.g).length,'parcours','parcours')}</b><p>${opts.join(', ')||'Sans option'}</p></div></div>
     <div class="dz-crs">${t.days.filter(d=>d.g).map(d=>`<span class="tg">${ic('flag','s')}${esc(d.t.replace(/^Golf\s*[:·-]?\s*/i,''))}<small class="tn">${fmtDS(d.d)}${d.tee?' · '+d.tee:''}</small></span>`).join('')}</div></section>
     ${crewHTML(t,c)}
     <section class="card"><span class="lbl">Modifier</span><h3 class="h3">Le <em>dossier</em></h3>
     <div class="frm" style="margin-top:14px"><label class="field"><span>Date de départ</span><input class="inp" type="date" data-tf="start" data-k="tf-${t.id}-start" value="${t.start}"></label>
      <div class="field"><span>Nuits</span><div class="stp"><button type="button" data-tstep="nights:-1" aria-label="Une nuit de moins">${ic('minus','s')}</button><input type="number" min="1" max="30" data-tf="nights" data-k="tf-${t.id}-n" value="${t.nights}" aria-label="Nuits"><button type="button" data-tstep="nights:1" aria-label="Une nuit de plus">${ic('plus','s')}</button></div></div>
      <div class="field"><span>Golfeurs</span><div class="stp"><button type="button" data-tstep="g:-1" aria-label="Un golfeur de moins">${ic('minus','s')}</button><input type="number" min="1" data-tf="g" data-k="tf-${t.id}-g" value="${t.pax.g}" aria-label="Golfeurs"><button type="button" data-tstep="g:1" aria-label="Un golfeur de plus">${ic('plus','s')}</button></div></div>
      <div class="field"><span>Accompagnants</span><div class="stp"><button type="button" data-tstep="n:-1" aria-label="Un accompagnant de moins">${ic('minus','s')}</button><input type="number" min="0" data-tf="n" data-k="tf-${t.id}-na" value="${t.pax.n||0}" aria-label="Accompagnants"><button type="button" data-tstep="n:1" aria-label="Un accompagnant de plus">${ic('plus','s')}</button></div></div>
      <label class="field"><span>Conseiller</span><select class="inp" data-tf="advisor" data-k="tf-${t.id}-adv">${team().map(x=>`<option value="${x.id}" ${t.advisor===x.id?'selected':''}>${esc(x.n)}</option>`).join('')}</select></label>
      <label class="field"><span>Étape</span><select class="inp" data-tf="status" data-k="tf-${t.id}-st">${A.STATUS.map(x=>`<option value="${x[0]}" ${t.status===x[0]?'selected':''}>${esc(x[1])}</option>`).join('')}</select></label></div>
     <p class="mute sm" style="margin-top:10px">${t.invoiceLines?'Le devis a des lignes sur mesure : son total ne change pas avec le séjour.':'Le prix se recalcule tout seul quand le séjour change.'}</p></section>
     <section class="card"><span class="lbl">Récemment</span><ul class="feed" style="margin-top:6px">${A.st().activity.filter(a=>a.tripId===t.id).slice(0,4).map(a=>feedHTML(a)).join('')||`<div class="empty">${ic('clock')}Rien pour l'instant.</div>`}</ul></section>`,
   fac:`<section class="card"><div class="fac-h"><div><span class="lbl">${t.invoiceLines?'Sur mesure':'Calcul automatique'}</span><h3 class="h3">Lignes <em>du devis</em></h3><p class="mute sm">Chaque modification met à jour le devis et la facture du client, aussitôt.</p></div>${cta('Ouvrir dans l\'atelier',`data-qopen="${t.id}"`)}</div>${editorHTML(t)}</section>
     <div class="quick" style="margin:16px 0">${['devis','facture','carnet'].map(k=>`<button class="btn g s" data-docgo="${t.id}|${k}">${ic(DTY[k][1],'s')}${DTY[k][0]}</button>`).join('')}<a class="btn s" href="${pdfURL(t,['signe','acompte','solde','voyage','termine'].includes(t.status)?'facture':'devis')}" target="_blank" rel="noopener">${ic('download','s')}PDF</a></div>
     <div class="paper-in">${A.doc(t,['signe','acompte','solde','voyage','termine'].includes(t.status)?'facture':'devis')}</div>`,
   pay:payTab(t,c),
   prg:`<section class="card"><span class="lbl">Jour après jour</span><h3 class="h3">Le <em>programme</em></h3><ul class="prg2">${t.days.map((d,k)=>{const x=parse(d.d);return `<li class="${d.g?'g':''}"><span class="d"><b class="tn">${x.getDate()}</b><small>${fmtDS(d.d).split(' ')[0]}</small></span><span class="dot">${ic(d.g?'flag':'pin','s')}</span><div><b>${esc(d.t)}</b><small>Jour ${k+1}</small></div>${d.tee?`<i class="tn">Départ ${d.tee}</i>`:'<span></span>'}</li>`}).join('')}</ul></section>`,
   car:`<div class="fac-h" style="margin-bottom:14px"><div><span class="lbl">Carnet de voyage</span><h3 class="h3">Ce que <em>${esc(c.first)}</em> emporte</h3><p class="mute sm">${['solde','voyage','termine'].includes(t.status)?'Disponible dans son espace client.':'Il sera envoyé au client dès le solde réglé.'}</p></div><a class="btn cta" href="${docURL(t,'carnet')}" target="_blank" rel="noopener"><span>Ouvrir le carnet</span><i>${ic('arrow','s')}</i></a></div><div class="paper-in">${A.doc(t,'carnet')}</div>`,
   msg:`<section class="card"><div class="msgs">${t.messages.map(x=>{const w=x.from==='agence'?member(x.who):null;return `<div class="msg ${x.from==='agence'?'ag':'cl'}">${esc(x.text)}<small>${x.from==='agence'?esc(w?w.n:'Agence'):esc(c.first)} · ${ago(x.at)}</small></div>`}).join('')||`<div class="empty">${ic('chat')}Aucun message.</div>`}</div><form class="cin" id="dmf"><input class="inp" id="dmi" data-k="dmi-${t.id}" placeholder="Répondre à ${esc(c.first)}…" autocomplete="off" aria-label="Réponse"><button class="btn" aria-label="Envoyer">${ic('send','s')}</button></form></section>`,
   pf:pfTab(c),
   docs:docsTab(t),
   log:`<section class="card"><span class="lbl">Journal du dossier</span><h3 class="h3">Qui a fait <em>quoi</em></h3><ul class="feed" style="margin-top:8px">${A.st().activity.filter(a=>a.tripId===t.id).map(a=>feedHTML(a)).join('')||`<div class="empty">${ic('clock')}Rien pour l'instant.</div>`}</ul></section>`};
  if(!tabs[dtab])dtab='res';
  const unread=t.messages.length&&t.messages[t.messages.length-1].from==='client';
  return `<div class="db dz"><button class="x" data-act="close" aria-label="Fermer">${ic('x','s')}</button>
  <section class="dz-hero"><img src="${esc(AGE.img(t.img))}" alt=""><div class="dz-top"><span class="dz-st">${esc(A.SL[t.status])}</span>${dl>=0&&t.status!=='termine'?`<span class="dz-cd"><b class="tn">${dl}</b><small>jour${dl>1?'s':''} avant<br>le départ</small></span>`:''}</div>
   <div class="dz-bot"><span class="dz-k">${esc(t.id)} · ${esc(D.n)}</span><h2>${esc(t.hotel)}</h2><p>${esc(cname(c))} · ${fmtD(t.start)} → ${fmtD(end)} · ${t.nights} nuits · ${plural(t.pax.g,'golfeur')}${t.pax.n?' + '+t.pax.n:''}</p>
</div>
   <div class="dz-amt">${money(t.total)}<small>${P.paid?eur(P.paid)+' réglés':'Rien de réglé'}</small></div></section>
  <div class="dz-g"><div class="dz-main">
   ${tlHTML(t)}
   <section class="card dz-nx"><span class="ti">${ic(t.status==='signe'||t.status==='acompte'?'wallet':t.status==='demande'?'contract':'flag')}</span><div><span class="lbl">${nx[0]}</span><h3>${nx[1]}</h3><p>${nx[2]}</p></div>${nx[3]}</section>
   ${acts.length?`<div class="acts">${acts.map(a=>`<button class="btn s g" data-a="${a[0]}">${ic(a[2],'s')}${a[1]}</button>`).join('')}</div>`:''}
   <div class="tabs dz-tabs" role="tablist">${DTABS.map(x=>`<button data-dt="${x[0]}" aria-pressed="${dtab===x[0]}">${x[1]}${x[0]==='msg'&&t.messages.length?`<span class="n ${unread?'h':''}">${t.messages.length}</span>`:''}</button>`).join('')}</div>
   <div id="dtc">${tabs[dtab]}</div></div>
  <aside class="dz-side">
   <section class="card dz-cl"><div class="who">${cmono(c,'lg')}<div><span class="lbl">Client</span><b>${esc(cname(c))}</b><span>${esc(c.city||'')}${A.profile(c).idx!=null?' · index '+A.idxFmt(A.profile(c).idx):''}</span></div></div>
    <p class="dz-ln">${ic('mail','s')}<span>${esc(c.email||'')}</span></p>${c.phone?`<p class="dz-ln">${ic('phone','s')}<a href="tel:${esc(c.phone.replace(/\s/g,''))}">${esc(c.phone)}</a></p>`:''}
    ${(()=>{const x=(A.pfSummary(c,true)||'').split(' · ').filter(y=>y&&!/^index/i.test(y));return x.length?`<div class="tgs dz-tgs">${x.map(y=>`<span class="tg">${esc(y)}</span>`).join('')}</div>`:''})()}
    <div class="quick"><button class="btn g s" data-client="${c.id}">${ic('user','s')}Fiche</button><button class="btn g s" data-act="seeas" data-c="${c.id}">${ic('eye','s')}Son espace</button></div></section>
   <section class="card dz-adv"><div class="who">${mono(m,'lg',true)}<div><span class="lbl">Conseiller</span><b>${esc(m?m.n:'')}</b><span>${t.signed?'Signé le '+fmtD(t.signed.at.slice(0,10)):'Devis non signé'}</span></div></div></section>
   <section class="card dz-sum"><span class="lbl">En bref</span><div class="dz-pay">${ring(t.total?P.paid/t.total*100:0,'réglé',84)}<div><p><span>Total TTC</span><b class="tn">${eur(t.total)}</b></p><p><span>Acompte ${P.pct} %</span><b class="tn">${eur(P.deposit)}</b></p>${restRow(t.total,P.paid)}</div></div></section>
   <section class="card dz-qa"><span class="lbl">Actions rapides</span><div class="qa-l">
    <button data-sendq="${t.id}">${ic('send')}<span>Envoyer le devis</span>${ic('right','s')}</button>
    <button data-a="remind">${ic('bell')}<span>${t.status==='signe'?'Relancer l\'acompte':'Relancer le solde'}</span>${ic('right','s')}</button>
    <button data-plink="${t.id}">${ic('link')}<span>Envoyer un lien de paiement</span>${ic('right','s')}</button>
    <a href="${docURL(t,'carnet')}" target="_blank" rel="noopener">${ic('book')}<span>Ouvrir le carnet</span>${ic('ext','s')}</a>
    <button data-dt="msg">${ic('chat')}<span>Écrire au client</span>${ic('right','s')}</button>
    <button data-qopen="${t.id}">${ic('pen')}<span>Atelier de devis</span>${ic('right','s')}</button></div></section>
  </aside></div></div>`}

/* historique complet d'un client : demandes, devis, signatures, paiements, emails, messages, actions de l'équipe */
function histHTML(c,ts){const s=A.st(),E=[],tid=new Set(ts.map(t=>t.id)),PK={acompte:'Acompte',solde:'Solde'};
  ts.forEach(t=>{const h=esc(t.hotel);
    if(t.created)E.push({at:t.created,i:'mail',k:'b',ti:'Demande de devis',sub:`${h} · ${t.nights} nuits · ${plural(t.pax.g,'golfeur')}`,go:`data-opent="${t.id}"`});
    if(t.signed&&t.signed.at)E.push({at:t.signed.at,i:'contract',k:'g',ti:'Devis signé',sub:`${h} · signé par ${esc(t.signed.name||cname(c))}`,go:`data-opent="${t.id}"`});
    (t.payments||[]).forEach(p=>E.push({at:p.at,i:'euro',k:'g',ti:`${PK[p.kind]||'Paiement'} reçu · ${eur(p.amount)}`,sub:`${h} · ${esc(p.method||'')}`,go:`data-opent="${t.id}" data-tab="pay"`}));
    (t.messages||[]).forEach(m=>E.push({at:m.at,i:'chat',k:m.from==='client'?'a':'n',ti:m.from==='client'?`Message de ${esc(c.first||cname(c))}`:`Message envoyé${m.who&&member(m.who)?' par '+esc(member(m.who).n):''}`,sub:esc(String(m.text||'').slice(0,120)),go:`data-opent="${t.id}" data-tab="msg"`}))});
  s.emails.filter(e=>e.clientId===c.id||tid.has(e.tripId)).forEach(e=>E.push({at:e.at,i:'send',k:'n',ti:`Email : ${esc((A.MAILS[e.kind]||['Email'])[0])}`,sub:e.tripId&&A.trip(e.tripId)?esc(A.trip(e.tripId).hotel):'',go:`data-mail="${e.id}"`}));
  s.activity.filter(a=>(a.who==='client:'+c.id||tid.has(a.tripId))&&!/^(Paiement|Acompte|Solde)/.test(a.text||'')).forEach(a=>{const w=whoOf(a);E.push({at:a.at,i:a.via==='claude'?'spark':'clock',k:a.via==='claude'?'c':'n',ti:esc(a.text),sub:`${esc(w.label)}`,go:a.tripId&&A.trip(a.tripId)?`data-opent="${a.tripId}"`:''})});
  if(c.since)E.push({at:c.since,i:'user',k:'n',ti:'Compte client créé',sub:esc(c.email||''),go:''});
  E.sort((a,b)=>a.at<b.at?1:-1);
  const seen=new Set(),L=E.filter(e=>{const k=e.ti+'|'+String(e.at).slice(0,16);if(seen.has(k))return false;seen.add(k);return true});
  return `<section class="card hist"><div class="card-h"><div><span class="lbl">Historique</span><h3 class="h3">Tout ce qui s'est passé <em>avec ${esc(c.first||cname(c))}</em></h3></div><span class="mute sm">${plural(L.length,'événement')}</span></div>
   <ol class="hl">${L.map(e=>`<li><button class="hl-i" ${e.go||'disabled'}><span class="ti hk-${e.k}">${ic(e.i,'s')}</span><div><b>${e.ti}</b>${e.sub?`<small>${e.sub}</small>`:''}</div><time>${fmtD(String(e.at).slice(0,10))}<small>${ago(e.at)}</small></time></button></li>`).join('')||`<div class="empty">${ic('clock')}Rien pour l'instant.</div>`}</ol></section>`}
/* reste à régler, ou trop-perçu quand le total a baissé après paiement */
const restRow=(tot,paid)=>paid>tot+.5?`<p class="over"><span>Trop-perçu</span><b class="tn">${eur(paid-tot)}</b></p><p class="over-n">À rembourser au client ou à garder en avoir</p>`:`<p><span>Reste</span><b class="tn">${eur(Math.max(0,tot-paid))}</b></p>`;
function clientHTML(c){const ts=A.tripsOf(c.id).slice().sort((a,b)=>a.start<b.start?1:-1),v=ts.reduce((a,t)=>a+t.total,0),p=ts.reduce((a,t)=>a+A.paid(t),0),img=(ts[0]||{}).img||'couple',pf=A.profile(c),cur=ts.find(t=>t.status!=='termine');
  const log=A.st().activity.filter(a=>ts.some(t=>t.id===a.tripId)||a.who==='client:'+c.id).slice(0,10);
  const tone=st=>st==='termine'?'n':st==='demande'?'w':st==='devis'?'b':'ok';
  return `<div class="db dz dzc"><button class="x" data-act="close" aria-label="Fermer">${ic('x','s')}</button>
  <section class="dz-hero dzc-hero"><img src="${esc(AGE.img(img))}" alt=""><div class="dz-top"><span class="dz-st">${c.group?'Groupe':'Client'} · ${esc(since(c.since))}</span></div>
   <div class="dz-bot"><div class="dzc-id">${cmono(c,'xl')}<div><span class="dz-k">${plural(ts.length,'voyage')}${pf.idx!=null?' · index '+A.idxFmt(pf.idx):''}</span><h2>${esc(cname(c))}</h2><p>${esc(c.city||'Ville à renseigner')} · ${esc(c.email||'')}</p></div></div></div>
   <div class="dz-amt">${money(v)}<small>${p?eur(p)+' réglés':'Rien de réglé'}</small></div></section>
  <div class="dz-g"><div class="dz-main">
   <div class="acts dzc-acts">${c.phone?`<a class="btn s" href="tel:${esc(c.phone.replace(/\s/g,''))}">${ic('phone','s')}Appeler</a>`:''}<a class="btn g s" href="mailto:${esc(c.email)}">${ic('mail','s')}Écrire</a>${cur?`<button class="btn g s" data-opent="${cur.id}" data-tab="msg">${ic('chat','s')}Messages</button>`:''}<button class="btn g s" data-act="seeas" data-c="${c.id}">${ic('eye','s')}Voir son espace</button><button class="btn s" data-qnew="${c.id}">${ic('pen','s')}Nouveau devis</button></div>
   <section class="card"><div class="card-h"><div><span class="lbl">Voyages</span><h3 class="h3">${ts.length?'Ses <em>dossiers</em>':'Aucun voyage'}</h3></div></div>
    <div class="dzc-tr">${ts.map(t=>{const pc=t.total?Math.min(100,A.paid(t)/t.total*100):0;return `<button class="dzc-t" data-opent="${t.id}"><img src="${esc(AGE.img(t.img))}" alt="" loading="lazy"><div class="dzc-tb"><span class="pill ${tone(t.status)}">${esc(A.SL[t.status]||'')}</span><b>${esc(t.hotel)}</b><small>${esc((A.DEST[t.dest]||{n:''}).n)} · ${fmtD(t.start)} · ${t.nights} nuits · ${plural(t.pax.g,'golfeur')}</small><span class="dzc-bar"><i style="width:${pc}%"></i></span></div><div class="dzc-ta">${money(t.total)}<small class="tn">${eur(A.paid(t))} réglés</small></div></button>`}).join('')||`<div class="empty">${ic('trips')}Pas encore de voyage.<button class="btn s" data-qnew="${c.id}" style="margin-top:12px">${ic('pen','s')}Préparer un devis</button></div>`}</div></section>
   ${histHTML(c,ts)}
   ${pfTab(c)}</div>
  <aside class="dz-side">
   <section class="card dz-cl"><span class="lbl">Coordonnées</span>
    <p class="dz-ln">${ic('mail','s')}<span>${esc(c.email||'—')}</span></p><p class="dz-ln dzc-sub">${c.confirmed?'Adresse confirmée':'Adresse non confirmée'}</p>
    <p class="dz-ln">${ic('phone','s')}${c.phone?`<a href="tel:${esc(c.phone.replace(/\s/g,''))}">${esc(c.phone)}</a>`:'<span>—</span>'}</p>
    <p class="dz-ln">${ic('globe','s')}<span>${esc(c.city||'—')}</span></p></section>
   <section class="card dz-sum"><span class="lbl">En bref</span><div class="dz-pay">${ring(v?p/v*100:0,'réglé',84)}<div><p><span>Volume total</span><b class="tn">${eur(v)}</b></p><p><span>Réglé</span><b class="tn">${eur(p)}</b></p>${restRow(v,p)}</div></div></section>
  </aside></div></div>`}

/* ---------- feuilles ---------- */
function sheet(html){const s=$('#sheet');s.innerHTML=html;s.classList.add('on');$('#scrim').classList.add('on');const f=$('input',s);if(f&&!MOB()&&!$('.spay',s))setTimeout(()=>f.focus(),300)}
function closeSheet(){$('#sheet').classList.remove('on');if(!open)$('#scrim').classList.remove('on')}
function moreSheet(){const ios=/iphone|ipad/i.test(navigator.userAgent),st=matchMedia('(display-mode:standalone)').matches;
  sheet(`<div class="sh-h"><div><span class="lbl">AGE Studio</span><h3>${esc(me.n)}<em>, que voulez-vous ouvrir ?</em></h3></div><button class="btn g ib" data-close aria-label="Fermer">${ic('x','s')}</button></div>
  <div class="sh-b"><button class="more-q" data-act="pal">${ic('search','s')}<span>Rechercher un client, un dossier…</span></button>
  <p class="more-g">Agence</p><div class="more">${[['quote','Atelier de devis','pen'],['clients','Clients','clients'],['photos','Photos','image'],['mail','Emails','mail'],['claude','Claude','spark'],['int','Intégrations','plug']].map(x=>`<button data-go="${x[0]}" aria-current="${view===x[0]}">${ic(x[2])}${x[1]}</button>`).join('')}<a href="index.html" target="_blank" rel="noopener">${ic('globe')}Le site</a></div>
  ${Object.keys(XG).map(g=>`<p class="more-g">${esc(g)}</p><div class="more">${V.filter(x=>XV[x[0]]===g).map(x=>`<button data-go="${x[0]}" aria-current="${view===x[0]}">${ic(x[2])}${x[1]}</button>`).join('')}</div>`).join('')}
  <p class="more-g">Équipe</p><div class="more-t">${team().map(m=>`<button data-go="me" data-gm="${esc(m.id)}">${mono(m,'sm dk',true)}<span>${esc(m.n)}${m.id===me.id?'<small>vous</small>':''}</span></button>`).join('')}<button data-go="team" data-tt="journal">${ic('clock')}<span>Journal</span></button><button data-act="invite">${ic('plus')}<span>Inviter</span></button></div>
  <p class="more-g">Données</p><div class="mode-m"><div class="mode" role="group" aria-label="Données affichées"><button data-act="mode" aria-pressed="${A.mode()==='demo'}" ${A.mode()==='demo'?'disabled':''}>Démo</button><button data-act="mode" aria-pressed="${A.mode()==='live'}" ${A.mode()==='live'?'disabled':''}>Réel</button></div><span class="mute sm">${A.mode()==='live'?(A.live&&A.live.on?'Version réelle, en direct':'Version réelle'):'Démonstration : rien n\'est envoyé aux clients'}</span></div>
  <button class="more-x" data-act="leave">${ic('logout','s')}Changer de membre</button>
  ${st?'':`<div class="callout" style="margin-top:16px"><span style="color:var(--royal)">${ic('install')}</span><div style="flex:1"><b>Installer AGE Studio</b><p>${instEvt?'Ajoutez le Studio à votre écran d\'accueil, comme une application.':ios?'Dans Safari : bouton Partager, puis « Sur l\'écran d\'accueil ».':'Dans le menu du navigateur : « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ».'}</p></div>${instEvt?`<button class="btn s" data-act="install">Installer</button>`:''}</div>`}
  </div>`)}
function inviteSheet(){sheet(`<form id="invf"><div class="sh-h"><div><span class="lbl">Équipe</span><h3>Inviter <em>un membre</em></h3></div><button type="button" class="btn g ib" data-close aria-label="Fermer">${ic('x','s')}</button></div>
  <div class="sh-b"><p class="mute" style="margin-bottom:18px">Il apparaîtra tout de suite dans le choix de connexion du Studio. Il pourra ensuite connecter Claude avec sa propre adresse.</p><div class="frm" style="grid-template-columns:1fr"><label class="field"><span>Prénom</span><input class="inp" name="n" required autocomplete="off" placeholder="Prénom"></label><label class="field"><span>Email professionnel</span><input class="inp" name="e" type="email" required autocomplete="off" placeholder="prenom@agolfingexperience.com"></label></div></div>
  <div class="sh-f"><button type="button" class="btn g" data-close>Annuler</button><button class="btn">${ic('send','s')}Inviter</button></div></form>`)}
function confirmSheet(title,text,btn,fn){sheet(`<div class="sh-h"><div><span class="lbl">Confirmer</span><h3>${title}</h3></div></div><div class="sh-b"><p class="mute">${text}</p></div><div class="sh-f"><button class="btn g" data-close>Annuler</button><button class="btn" style="background:var(--red)" data-yes>${btn}</button></div>`);confirmSheet.fn=fn}

/* ---------- actions métier (toutes signées par le membre connecté) ---------- */
const by=(via,fn)=>{const prev=A.actor();A.setActor({who:me.id,via});try{return fn()}finally{A.setActor(prev)}};
const setLines=(t,L)=>{t.invoiceLines=L;t.total=L.reduce((a,l)=>a+(+l[2])*(+l[3]),0)};
function recompute(t){t.tours=Math.min(t.tours||t.nights,t.nights);t.days=A.buildDays(t,t.start);if(!t.invoiceLines)t.total=A.quote(t).total}
function moveTrip(id,s){const t=A.trip(id);if(!t||t.status===s)return;const c=A.client(t.clientId);
  const ORD=['demande','devis','signe','acompte','solde','voyage','termine'],back=ORD.indexOf(s)<ORD.indexOf(t.status);
  if(back&&t.payments.length&&!(s==='acompte'&&A.paid(t)<t.total)&&!['voyage','solde'].includes(s)){toast('Ce dossier a déjà des paiements : on ne peut pas le faire reculer ici','x');render();return}
  if(back&&['demande','devis'].includes(s))t.signed=null;
  if(s==='solde'&&!t.payments.some(p=>p.kind==='acompte')&&!t.payments.length){if(!t.signed)t.signed={at:nowISO(),name:cname(c)};A.pay(id,'acompte','Virement')}
  if((s==='signe'||s==='acompte'||s==='solde')&&!t.signed)t.signed={at:nowISO(),name:cname(c)};
  if(s==='acompte'&&!t.payments.some(p=>p.kind==='acompte')){A.pay(id,'acompte','Virement');toast(`Acompte enregistré pour ${cname(c)}`)}
  else if(s==='solde'&&A.paid(t)<t.total){A.pay(id,'solde','Virement');toast(`Solde enregistré, carnet envoyé à ${c.first}`)}
  else{A.setStatus(id,s);toast(`${cname(c)} : ${A.SL[s]}`)}}
function doTodo(k,id){const t=A.trip(id),c=t&&A.client(t.clientId);if(!t)return;
  if(k==='cb'){t.callback=null;A.logAct(`Rappel effectué : ${cname(c)}`,'rappel',id);A.save();toast('Rappel noté comme fait')}
  else if(k==='devis'){A.setStatus(id,'devis');toast(`Devis envoyé à ${cname(c)}`)}
  else if(k==='remind'){A.remind(id);toast(`Relance envoyée à ${cname(c)}`)}
  else openTrip(id,'msg')}

/* ---------- événements ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('button,a,[data-open],[data-opent],[data-client],[data-doc],.dep');if(!b||!me)return;const d=b.dataset;
  if(b.closest('#gate'))return;
  if(d.close!==undefined){closeSheet();return}
  if(d.yes!==undefined){closeSheet();confirmSheet.fn&&confirmSheet.fn();return}
  if(d.go){closeSheet();if(d.tt)teamTab=d.tt;if(d.jpm){jfP=d.jpm;jfC='all'}if(d.phf)phF=d.phf;offSel=null;view='';go(d.go,d.gm);return}
  if(d.act){const a=d.act;
    if(a==='close')return closeAll();
    if(a==='leave'){closeSheet();return leave()}
    if(a==='more')return moreSheet();
    if(a==='pal')return openPal();
    if(a==='mode'){closeSheet();return switchMode(A.mode()==='live'?'demo':'live')}
    if(a==='lvkey')return liveSheet();
    if(a==='install'&&instEvt){instEvt.prompt();instEvt=null;closeSheet();return}
    if(a==='invite')return inviteSheet();
    if(a==='newoffer'){const x=A.createOffer({name:'Nouvelle offre',place:'Algarve',dest:'algarve',img:'penina',tag:'Nouveauté',golf:'5 green fees',nights:7,price:0,published:false});offSel=x.id;edTab='ess';view='offers';render(true);scrollTo(0,0);toast('Offre créée en brouillon');return}
    if(a==='offback'){offSel=null;render(true);return}
    if(a==='dupoffer'){const o=A.st().offers.find(x=>x.id===offSel);if(!o)return;const {id,...rest}=o;const x=A.createOffer({...rest,name:o.name+' (copie)',published:false});if(!fits()){A.st().offers=A.st().offers.filter(y=>y!==x);A.save();fullSheet();return}offSel=x.id;render(true);toast('Offre dupliquée en brouillon');return}
    if(a==='deloffer'){const o=A.st().offers.find(x=>x.id===offSel);if(!o)return;confirmSheet(`Supprimer <em>${esc(o.name)}</em> ?`,'L\'offre disparaît du site et du Studio. Les dossiers déjà créés ne changent pas.','Supprimer',()=>{photosOf(o).forEach(keepSrc);A.deleteOffer(o.id);offSel=null;render(true);toast('Offre supprimée','trash')});return}
    if(a==='phurl'){urlSheet(d.o||offSel||'');return}
    if(a==='phadd'){const src=fromRef(d.r),o=A.st().offers.find(x=>x.id===($('#pho')||{}).value);if(!src||!o)return;const mn=($('#phmain')||{}).checked;closeSheet();if(addPhoto(o,src,mn))toast(`Photo ajoutée à ${o.name}${mn?' en photo principale':''}`,'image');return}
    if(a==='phrm'){removeMedia(d.r);return}
    if(a==='docedit'){docEdit=!docEdit;render();return}
    if(a==='ms'){sheet(`<div class="sh-h"><div><span class="lbl">Microsoft 365</span><h3>Connecter <em>${esc(d.what)}</em></h3></div><button class="btn g ib" data-close aria-label="Fermer">${ic('x','s')}</button></div><div class="sh-b"><p class="mute">La connexion se fait une fois, avec le compte administrateur Microsoft 365 de l'agence : chaque membre autorise ensuite son propre agenda. Elle sera activée à la mise en production du Studio.</p><ol class="guide" style="margin-top:16px"><li><div><b>L'administrateur autorise AGE Studio</b><p>Dans le centre d'administration Microsoft 365.</p></div></li><li><div><b>Chaque membre se connecte</b><p>Bouton « Connecter » ici, avec son compte Outlook.</p></div></li><li><div><b>Tout se remplit tout seul</b><p>Départs, rappels et échéances arrivent dans son agenda.</p></div></li></ol></div><div class="sh-f"><button class="btn" data-close>Compris</button></div>`);return}
    if(a==='seeas'){A.impersonate(d.c);window.open('index.html#espace','_blank','noopener');return}
    return}
  if(d.copy){navigator.clipboard&&navigator.clipboard.writeText(d.copy).then(()=>toast(d.copymsg||'Adresse copiée'),()=>toast('Copie impossible : sélectionnez l\'adresse','x'));return}
  if(d.a){const t=A.trip(open.id),c=A.client(t.clientId),a=d.a;
    if(a==='devis'){A.setStatus(t.id,'devis');toast(`Devis envoyé à ${cname(c)}`)}
    if(a==='sign'){t.signed={at:nowISO(),name:cname(c)};A.setStatus(t.id,'signe');toast('Devis marqué comme signé')}
    if(a==='payA'){A.pay(t.id,'acompte','Virement');toast('Acompte enregistré')}
    if(a==='payS'){A.pay(t.id,'solde','Virement');toast('Solde enregistré, carnet envoyé')}
    if(a==='remind'){A.remind(t.id);toast('Relance envoyée')}
    if(a==='cb')doTodo('cb',t.id);return}
  if(d.dt){const same=dtab===d.dt;dtab=d.dt;const db0=$('#dr .db'),y0=db0?db0.scrollTop:0;drawer(true);const db=$('#dr .db'),tb=$('.dz-tabs');if(db){db.scrollTop=tb?(b.closest('.dz-tabs')?Math.min(y0,Math.max(0,tb.offsetTop-16)):Math.max(0,tb.offsetTop-16)):0}if(!same)tabIn();return}
  if(d.todo){doTodo(d.todo,d.id);return}
  if(d.payk){const t=A.trip(d.id),c=A.client(t.clientId);if(d.payk==='acompte'&&!t.signed)t.signed={at:nowISO(),name:cname(c)};A.pay(d.id,d.payk,'Virement');toast(d.payk==='acompte'?'Acompte enregistré':'Solde enregistré, carnet envoyé');return}
  if(d.open){if(b.closest('#dr')&&open&&open.type==='trip'&&open.id===d.open)return;openTrip(d.open);return}
  if(d.opent){openTrip(d.opent,d.tab);return}
  if(d.client){openClient(d.client);return}
  if(d.doc){docSel=d.doc;render();if(MOB())$('.dpv')&&$('.dpv').scrollIntoView({behavior:RM?'auto':'smooth'});return}
  if(d.docgo){closeAll();docSel=d.docgo;docTab='docs';docF='all';view='docs';render(true);return}
  if(d.mail){mailSel=d.mail;if(view!=='mail'){closeAll();view='mail';render(true);scrollTo(0,0);return}render();if(MOB())$('.mprev')&&$('.mprev').scrollIntoView({behavior:RM?'auto':'smooth'});return}
  if(d.offer){closeSheet();offSel=d.offer;edTab=d.et||'ess';view='offers';render(true);scrollTo(0,0);return}
  if(d.etab){edTab=d.etab;render();return}
  if(d.phf){phF=d.phf;render();return}
  if(d.ph){phSheet(d.ph);return}
  if(d.gadd){const o=curOffer(),src=fromRef(d.gadd);if(o&&src&&addPhoto(o,src,false))toast('Photo ajoutée à la galerie','image');return}
  if(d.gmove){const o=curOffer();if(!o)return;const [k,dd]=d.gmove.split('|').map(Number),p=photosOf(o),j=k+dd;if(j<0||j>=p.length)return;[p[k],p[j]]=[p[j],p[k]];setPhotos(o,p,j===0||k===0?'nouvelle photo principale':'ordre des photos modifié');setTimeout(()=>{const n=$(`[data-gmove="${j}|${dd}"]`)||$(`[data-gmove="${j}|${-dd}"]`);n&&n.focus({preventScroll:true})},0);return}
  if(d.gmain){const o=curOffer();if(!o)return;const p=photosOf(o),x=p.splice(+d.gmain,1)[0];if(setPhotos(o,[x,...p],'nouvelle photo principale'))toast('Photo principale mise à jour sur le site','star');return}
  if(d.gdel){const o=curOffer();if(!o)return;const p=photosOf(o);p.splice(+d.gdel,1);if(setPhotos(o,p,`photo retirée (${plural(p.length,'photo')})`))toast('Photo retirée de la galerie','trash');return}
  if(d.tagx){const o=curOffer();if(!o)return;const [f,i]=d.tagx.split('|'),L=listOf(o,f),x=L.splice(+i,1)[0];setList(o,f,L,`${f==='services'?'service':'parcours'} retiré (${x})`);return}
  if(d.tagadd){const o=curOffer();if(!o)return;const k=d.tagadd.indexOf('|'),f=d.tagadd.slice(0,k);addTag(o,f,d.tagadd.slice(k+1));return}
  if(d.pf){pipeF=d.pf;render();return}
  if(d.st){stF=d.st;render();return}
  if(d.tv){tripV=d.tv;render(true);return}
  if(d.dtab){docTab=d.dtab;render();return}
  if(d.df){docF=d.df;render();return}
  if(d.ttab){teamTab=d.ttab;render();return}
  if(d.jp){if(b.classList.contains('mem')){teamTab='journal';jfC='all'}jfP=d.jp;render(!!b.classList.contains('mem'));return}
  if(d.jc){jfC=d.jc;render();return}
  if(d.wk){wkOff=d.wk==='0'?0:wkOff+(+d.wk);render();return}
  if(d.img){const o=curOffer();o&&addPhoto(o,d.img,true);return}
  if(d.star){const o=A.st().offers.find(x=>x.id===offSel);commitOffer('stars',o&&o.stars===+d.star?+d.star-1:+d.star);return}
  if(d.step){const i=b.parentNode.querySelector('input');i.value=Math.max(1,Math.min(30,(+i.value||0)+(+d.step)));commitOffer('nights',+i.value);return}
  if(d.tstep){const [f,n]=d.tstep.split(':'),i=b.parentNode.querySelector('input');i.value=Math.max(f==='n'?0:1,(+i.value||0)+(+n));tripField(f,i.value);return}
  if(d.addl){const t=A.trip(d.addl),L=linesOf(t);L.push(['Nouvelle prestation','',1,0]);by('studio',()=>{setLines(t,L);A.logAct(`Ligne ajoutée à la facture ${t.id.replace('AGE','FA')}`,'facture',t.id)});A.save();return}
  if(d.dell!==undefined&&d.t){const t=A.trip(d.t),L=linesOf(t),rm=L.splice(+d.dell,1)[0];setLines(t,L);A.logAct(`Ligne « ${rm?rm[0]:''} » retirée de la facture ${t.id.replace('AGE','FA')} (${eur(t.total)})`,'facture',t.id);A.save();toast('Ligne supprimée','trash');return}
  if(d.resetl){const t=A.trip(d.resetl);delete t.invoiceLines;t.total=A.quote(t).total;A.logAct(`Facture ${t.id.replace('AGE','FA')} recalculée automatiquement (${eur(t.total)})`,'facture',t.id);A.save();toast('Facture recalculée');return}
});
$('#scrim').onclick=()=>{closeSheet();closeAll()};
document.addEventListener('keydown',e=>{const r=e.target.closest&&e.target.closest('tr[data-open]');if(r&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openTrip(r.dataset.open)}});
addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#sheet').classList.contains('on'))closeSheet();else closeAll()}});

/* photo de profil : recadrée en carré, gardée sur cet appareil */
document.addEventListener('change',async e=>{const f=e.target;if(f.id!=='facef'||!me||!f.files||!f.files[0])return;
  const u=URL.createObjectURL(f.files[0]);try{const im=await loadImg(u),S=320,c=document.createElement('canvas'),k=Math.min(im.naturalWidth,im.naturalHeight);c.width=c.height=S;
    c.getContext('2d').drawImage(im,(im.naturalWidth-k)/2,(im.naturalHeight-k)/2.6,k,k,0,0,S,S);let src=c.toDataURL('image/webp',.82);if(!/^data:image\/webp/.test(src))src=c.toDataURL('image/jpeg',.85);
    localStorage.setItem('age.face.'+me.id,src);closeSheet();meHTML();render();toast('Votre photo est en place','image')}catch(x){toast('Photo illisible, essayez un JPEG ou un PNG','x')}finally{URL.revokeObjectURL(u)}});
document.addEventListener('change',e=>{const i=e.target;if(!me)return;
  if(i.dataset.limp!==undefined||i.dataset.gimp!==undefined){const fs=[...i.files];i.value='';importFiles(fs,i.dataset.gimp||null);return}
  if(i.dataset.tagf){const o=curOffer();if(o&&i.value.trim()){const v=i.value;i.value='';addTag(o,i.dataset.tagf,v)}return}
  if(i.dataset.l!==undefined&&i.dataset.t){const t=A.trip(i.dataset.t),L=linesOf(t),f=+i.dataset.f;L[+i.dataset.l][f]=f===2?Math.max(0,+i.value||0):f===3?(+i.value||0):i.value;setLines(t,L);A.logAct(`Facture ${t.id.replace('AGE','FA')} modifiée : ${L[+i.dataset.l][0]} (${eur(t.total)})`,'facture',t.id);A.save();toast('Facture mise à jour chez le client');return}
  if(i.dataset.of){const f=i.dataset.of;commitOffer(f,i.type==='checkbox'?i.checked:i.type==='number'?Math.max(0,+i.value||0):i.value);return}
  if(i.dataset.tf){tripField(i.dataset.tf,i.value);return}
  if(i.dataset.cnote){const c=A.client(i.dataset.cnote);if((c.notes||'')===i.value)return;c.notes=i.value;A.logAct(`Notes mises à jour sur la fiche de ${cname(c)}`,'client');A.save();toast('Notes enregistrées');return}});
document.addEventListener('input',e=>{const i=e.target;
  if(i.id==='cq'){cq=i.value;render();return}
  if(i.id==='oq'){oq=i.value;render();return}
  if(i.id==='phq'){phq=i.value;render();return}
  if(i.id==='gq'){gq=i.value;render();return}
  if(i.id==='phu'){previewURL(i.value);return}
  if(i.dataset.of&&offSel&&$('#pv')){const o={...A.st().offers.find(x=>x.id===offSel)};o[i.dataset.of]=i.type==='checkbox'?i.checked:i.type==='number'?+i.value:i.value;$('#pv').innerHTML=pvHTML(o)}});
document.addEventListener('submit',e=>{const f=e.target;e.preventDefault();
  if(f.id==='lvf'){const v=f.k.value.trim();let k=v;try{const u=new URL(v);k=u.searchParams.get('live')||new URLSearchParams(u.hash.replace(/^#/,'?')).get('live')||''}catch(x){k=v.replace(/^.*[?&#]live=/,'').replace(/[&#].*$/,'')}
    if(!k||/\s/.test(k)){toast('Lien ou clé introuvable : collez le lien ?live=… fourni','x');return}try{localStorage.setItem('age.live.key',k)}catch(x){}toast('Clé enregistrée : ouverture de la version réelle','key');setTimeout(()=>A.setMode('live'),500);return}
  if(f.id==='phuf'){addURL(f);return}
  if(f.id==='dmf'){const v=$('#dmi').value.trim();if(!v)return;$('#dmi').value='';A.message(open.id,'agence',v,me.id);A.logAct(`Message envoyé à ${cname(A.client(A.trip(open.id).clientId))}`,'message',open.id);A.save();toast('Message envoyé dans l\'espace client');return}
  if(f.id==='invf'){const n=f.n.value.trim(),em=f.e.value.trim();if(!n||!em)return;const R=roster();if(team().some(m=>m.email&&m.email.toLowerCase()===em.toLowerCase())){toast('Ce membre est déjà invité','x');return}
    const id=n.toLowerCase().normalize('NFD').replace(/[^a-z]/g,'').slice(0,12)+'-'+Math.random().toString(36).slice(2,5);R.push({id,n:n[0].toUpperCase()+n.slice(1),email:em,invited:nowISO(),by:me.id});
    A.logAct(`${n} a été invité·e dans le Studio (${em})`,'equipe');A.save();closeSheet();teamTab='members';toast(`${n} est invité·e`)}});

function commitOffer(f,v){const o=A.st().offers.find(x=>x.id===offSel);if(!o)return;if(o[f]===v)return;
  const LB={services:'services',courses:'parcours',name:'nom',place:'lieu',dest:'destination',url:'lien de l\'hôtel',nights:'nuits',golf:'golf',board:'pension',tag:'étiquette',cat:'rubrique',from:'début de validité',until:'fin de validité',inclus:'inclus',description:'description',img:'photo',stars:'étoiles',flights:'vols'};
  const patch={[f]:v};if(f==='until')patch.to=v;if(f==='dest'&&!o.place)patch.place=A.DEST[v].n;if(f==='nights'&&o.inclus===`${o.nights} nuits, ${o.golf}, ${o.board.toLowerCase()}`)patch.inclus=`${v} nuits, ${o.golf}, ${o.board.toLowerCase()}`;
  A.updateOffer(o.id,patch);
  if(f!=='price'&&f!=='published'){A.logAct(`Offre ${o.name} mise à jour : ${LB[f]||f}${f==='nights'?' ('+v+')':''}`,'offre');A.save()}
  toast(f==='published'?(v?'Offre publiée sur le site':'Offre retirée du site'):f==='price'?`Prix mis à jour : ${eur(v)}`:'Offre mise à jour sur le site')}
function tripField(f,v){const t=A.trip(open&&open.id);if(!t)return;const c=A.client(t.clientId);
  if(f==='status'){moveTrip(t.id,v);return}
  if(f==='advisor'){if(t.advisor===v)return;t.advisor=v;A.logAct(`Dossier ${t.id} confié à ${member(v).n}`,'statut',t.id);A.save();toast(`Dossier confié à ${member(v).n}`);return}
  if(f==='start'){if(!v||t.start===v)return;t.start=v}
  if(f==='nights'){const n=Math.max(1,Math.min(30,+v||1));if(t.nights===n)return;t.nights=n}
  if(f==='g'){const n=Math.max(1,+v||1);if(t.pax.g===n)return;t.pax={...t.pax,g:n}}
  if(f==='n'){const n=Math.max(0,+v||0);if((t.pax.n||0)===n)return;t.pax={...t.pax,n}}
  recompute(t);A.logAct(`Séjour de ${cname(c)} modifié : ${fmtD(t.start)}, ${t.nights} nuits, ${plural(t.pax.g,'golfeur')}${t.pax.n?', '+plural(t.pax.n,'accompagnant'):''} (${eur(t.total)})`,'statut',t.id);A.save();toast('Dossier mis à jour')}

/* glisser-déposer dans le pipeline */
document.addEventListener('dragstart',e=>{const c=e.target.closest&&e.target.closest('[data-drag]');if(!c)return;e.dataTransfer.setData('text/plain',c.dataset.drag);e.dataTransfer.effectAllowed='move';c.classList.add('drag')});
document.addEventListener('dragend',e=>{$$('.tc.drag').forEach(x=>x.classList.remove('drag'));$$('.col.over').forEach(x=>x.classList.remove('over'))});
document.addEventListener('dragover',e=>{const c=e.target.closest&&e.target.closest('[data-col]');if(!c)return;e.preventDefault();$$('.col.over').forEach(x=>x!==c&&x.classList.remove('over'));c.classList.add('over')});
document.addEventListener('drop',e=>{const c=e.target.closest&&e.target.closest('[data-col]');if(!c)return;e.preventDefault();c.classList.remove('over');const id=e.dataTransfer.getData('text/plain');if(id)moveTrip(id,c.dataset.col)});

/* étiquettes : taper puis Entrée */
function addTag(o,f,v){const L=listOf(o,f),N=String(v).split(/[,;\n]/).map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean).map(x=>x[0].toUpperCase()+x.slice(1)).filter(x=>!L.some(y=>y.toLowerCase()===x.toLowerCase()));
  if(!N.length)return;setList(o,f,[...L,...N],`${f==='services'?(N.length>1?'services ajoutés':'service ajouté'):'parcours ajouté'+(N.length>1?'s':'')} (${N.join(', ')})`);toast(f==='services'?'Service ajouté à la fiche':'Parcours ajouté à la fiche')}
document.addEventListener('keydown',e=>{const i=e.target;if(!i.dataset||!i.dataset.tagf||!me)return;const o=curOffer();if(!o)return;
  if((e.key==='Enter'||e.key===',')&&!e.isComposing){e.preventDefault();const v=i.value;i.value='';addTag(o,i.dataset.tagf,v)}
  else if(e.key==='Backspace'&&!i.value){const L=listOf(o,i.dataset.tagf);if(L.length){const x=L.pop();setList(o,i.dataset.tagf,L,`${i.dataset.tagf==='services'?'service':'parcours'} retiré (${x})`)}}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.tgs');if(b&&e.target===b){const i=$('.tgi',b);i&&i.focus()}});

/* glisser-déposer : photos depuis l'ordinateur, et ordre de la galerie */
let gFrom=null;
const hasFiles=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
document.addEventListener('dragstart',e=>{const t=e.target.closest&&e.target.closest('[data-gdrag]');if(!t)return;gFrom=+t.dataset.gdrag;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/x-age-photo',String(gFrom));t.classList.add('drag')});
document.addEventListener('dragend',()=>{gFrom=null;$$('.gt.drag,.gt.ovt').forEach(x=>x.classList.remove('drag','ovt'));$$('[data-drop].ov').forEach(x=>x.classList.remove('ov'))});
document.addEventListener('dragover',e=>{if(hasFiles(e)){e.preventDefault();const z=e.target.closest&&e.target.closest('[data-drop]');e.dataTransfer.dropEffect=z?'copy':'none';$$('[data-drop].ov').forEach(x=>x!==z&&x.classList.remove('ov'));z&&z.classList.add('ov');return}
  if(gFrom==null)return;const t=e.target.closest&&e.target.closest('.gt');if(!t)return;e.preventDefault();$$('.gt.ovt').forEach(x=>x!==t&&x.classList.remove('ovt'));t.classList.add('ovt')});
document.addEventListener('dragleave',e=>{const z=e.target.closest&&e.target.closest('[data-drop]');if(z&&!z.contains(e.relatedTarget))z.classList.remove('ov')});
document.addEventListener('drop',e=>{if(hasFiles(e)){e.preventDefault();$$('[data-drop].ov').forEach(x=>x.classList.remove('ov'));const z=e.target.closest&&e.target.closest('[data-drop]');if(z&&me)importFiles(e.dataTransfer.files,z.dataset.drop==='lib'?null:z.dataset.drop);return}
  if(gFrom==null)return;const t=e.target.closest&&e.target.closest('.gt'),o=curOffer();if(!t||!o)return;e.preventDefault();const to=+t.dataset.gdrag,from=gFrom;gFrom=null;if(to===from)return;
  const p=photosOf(o),x=p.splice(from,1)[0];p.splice(to,0,x);setPhotos(o,p,to===0||from===0?'nouvelle photo principale':'ordre des photos modifié');toast(to===0?'Photo principale mise à jour sur le site':'Ordre des photos enregistré','image')});

/* ---------- utilitaire de recherche ---------- */
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');

/* ---------- atelier, paiements et dossier : événements ---------- */
const PVW=(title,k,html)=>sheet(`<div class="sh-h"><div><span class="lbl">${k}</span><h3>${title}</h3></div><button class="btn g ib" data-close aria-label="Fermer">${ic('x','s')}</button></div><div class="sh-b pv-b">${html}</div>`);
function payPage(t){const c=A.client(t.clientId)||{},P=A.payPlan(t),LK=P.link&&!P.link.paidAt?P.link:null,kind=LK?LK.kind:P.paid>=P.deposit&&P.deposit>0?'solde':'acompte',amt=Math.max(0,LK?Math.min(LK.amount,P.rest):kind==='solde'?P.rest:P.deposit-P.paid);
  return `<div class="demo-b">${ic('lock','s')}<span><b>Démonstration.</b> Page de paiement simulée : aucune carte n'est débitée, aucun argent ne circule. Le dossier, l'échéancier et le journal se mettent à jour comme en vrai.</span></div>
  <div class="spay-url"><i></i><i></i><i></i><span>${ic('lock','s')}paiement.agolfingexperience.com<small>/demo/${esc(t.id)}</small></span><em>Démo</em></div><div class="spay"><div class="spay-l"><img src="img/logo.png" alt="A Golfing Experience"><span class="lbl m">${kind==='solde'?'Solde':'Acompte'} · dossier ${esc(t.id)}</span><b class="fig">${eur(amt)}</b><div class="spay-h"><img src="${esc(AGE.img(t.img))}" alt=""><div><b>${esc(t.hotel)}</b><small>${fmtD(t.start)} · ${t.nights} nuits · ${plural(t.pax.g+(t.pax.n||0),'voyageur')}</small></div></div><ul class="spay-g"><li>${ic('lock','s')}Paiement chiffré, 3-D Secure</li><li>${ic('mail','s')}Reçu envoyé à ${esc(c.email||'votre adresse')}</li><li>${ic('check','s')}Échéancier mis à jour dans votre espace</li></ul><div class="spay-t"><p><span>Total du voyage</span><b class="tn">${eur(t.total)}</b></p><p><span>Déjà réglé</span><b class="tn">${eur(P.paid)}</b></p><p><span>Reste après ce paiement</span><b class="tn">${eur(Math.max(0,P.rest-amt))}</b></p></div></div>
  <div class="spay-r" id="spr">${amt>0?`<form id="spf" data-t="${t.id}" data-k="${kind}" data-a="${amt}" novalidate><p class="spay-for">Payer en tant que <b>${esc(cname(c))}</b></p><div class="spay-w"><button type="button" data-spw>Apple Pay</button><button type="button" data-spw>Google Pay</button></div><p class="spay-or"><span>ou par carte</span></p>
   <label>Email<input class="inp" name="em" type="email" value="${esc(c.email||'')}" autocomplete="off"></label><label>Numéro de carte<input class="inp tn" name="cn" inputmode="numeric" value="4242 4242 4242 4242" autocomplete="off"></label><div class="spay-2"><label>Expiration<input class="inp tn" name="ex" value="12 / 29" autocomplete="off"></label><label>CVC<input class="inp tn" name="cv" value="123" inputmode="numeric" autocomplete="off"></label></div><label>Titulaire<input class="inp" name="nm" value="${esc(cname(c))}" autocomplete="off"></label>
   <button class="btn spay-b" type="submit"><span>Payer ${eur(amt)}</span></button><p class="spay-s">${ic('lock','s')}Carte de test · aucun débit réel</p></form>`
   :`<div class="spay-ok">${ic('check')}<h4>Rien à régler</h4><p>Ce dossier est entièrement réglé.</p></div>`}</div></div>`}
function payDemo(f){const t=A.trip(f.dataset.t);if(!t||f.dataset.busy)return;const cn=(f.cn.value||'').replace(/\D/g,'');
  if(cn.length<15){f.cn.focus();toast('Numéro de carte incomplet','x');return}
  f.dataset.busy='1';$$('[data-spw]',f).forEach(x=>x.disabled=true);const b=$('.spay-b',f);b.disabled=true;b.classList.add('ld');b.innerHTML=`<i class="spin"></i><span>Paiement en cours…</span>`;
  setTimeout(()=>{const k=f.dataset.k,amt=+f.dataset.a,c=A.client(t.clientId)||{},prev=A.actor(),ref='DEMO-'+Math.random().toString(36).slice(2,8).toUpperCase();
    A.setActor({who:'client:'+t.clientId,via:'site'});
    try{if(!t.signed)t.signed={at:nowISO(),name:cname(c)};if(t.pay&&t.pay.link&&!t.pay.link.paidAt)t.pay.link.paidAt=nowISO();A.pay(t.id,k,'Lien de paiement (démo)',amt)}finally{A.setActor(prev)}
    const P2=A.payPlan(t),st=$('.spay-t');if(st)st.innerHTML=`<p><span>Total du voyage</span><b class="tn">${eur(t.total)}</b></p><p><span>Déjà réglé</span><b class="tn">${eur(P2.paid)}</b></p><p><span>Reste à régler</span><b class="tn">${eur(P2.rest)}</b></p>`;
    const r=$('#spr');if(r){r.innerHTML=`<div class="spay-ok">${ic('check')}<h4>Paiement accepté</h4><b class="fig">${eur(amt)}</b><p>${k==='solde'?'Solde':'Acompte'} du dossier ${esc(t.id)} · référence <b class="tn">${ref}</b></p><ul><li>${ic('check','s')}Dossier passé à « ${esc(A.SL[t.status]||'')} »</li><li>${ic('check','s')}Confirmation envoyée à ${esc(c.email||'')}</li><li>${ic('check','s')}Inscrit au journal de l'équipe</li></ul><button class="btn" data-close>Revenir au dossier</button><p class="spay-s">${ic('lock','s')}Démonstration · aucun débit réel</p></div>`;if(MOB())r.scrollIntoView({block:'start',behavior:RM?'auto':'smooth'});if(ON)G.from('#spr .spay-ok>*',{opacity:0,y:12,duration:.6,stagger:.06,ease:'expo.out',clearProps:'all'})}
    toast(`${k==='solde'?'Solde':'Acompte'} de ${eur(amt)} payé par ${c.first||'le client'} (démonstration)`,'check');
    if(open&&open.type==='trip'&&open.id===t.id){dtab='pay';drawer(true)}},RM?200:1300)}
function sendLink(id){const t=A.trip(id);if(!t)return;const c=A.client(t.clientId);if(A.payPlan(t).rest<=0){toast('Ce dossier est déjà entièrement réglé');return}let L;by('studio',()=>{L=A.payLink(id)});toast(`Lien de paiement envoyé à ${c.first} (démonstration)`,'link');
  if(open&&open.type==='trip'){dtab='pay';drawer(true)}}
document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b||!me||b.closest('#gate'))return;const d=b.dataset;
  if(d.qopen!==undefined){qGo(d.qopen);return}
  if(d.qnew!==undefined){qGo(null,d.qnew);return}
  if(d.sendq){const t=A.trip(d.sendq),c=A.client(t.clientId);by('studio',()=>{if(['demande','devis'].includes(t.status))A.setStatus(t.id,'devis');else{A.st().emails.unshift({id:uid('e'),tripId:t.id,clientId:t.clientId,kind:'devis',at:nowISO()});A.logAct(`Devis renvoyé à ${cname(c)}`,'devis',t.id);A.save()}});toast(`Devis envoyé à ${cname(c)}`,'send');return}
  if(d.plink){sendLink(d.plink);return}
  if(d.pv){const t=A.trip(d.t);if(!t)return;if(d.pv==='page'){PVW('Page de <em>paiement</em>','Côté client',payPage(t));return}
    let em=A.st().emails.find(x=>x.tripId===t.id&&x.kind==='lien');const tmp=em?null:{id:'__pv',tripId:t.id,clientId:t.clientId,kind:'lien',at:nowISO()};PVW('Email <em>du lien de paiement</em>','Aperçu',`${em?'':'<p class="mute sm" style="margin-bottom:12px">Aperçu : le lien n\'a pas encore été envoyé.</p>'}${A.emailHTML(em||tmp)}`);return}
  if(d.emv){const em=A.st().emails.find(x=>x.id===d.emv);if(em)PVW(esc((A.MAILS[em.kind]||['Email'])[0]),'Email envoyé',A.emailHTML(em));return}
  if(d.payreset){by('studio',()=>A.clearPay(d.payreset));toast('Conditions standard rétablies');return}
  if(d.paym&&open){const t=A.trip(open.id);by('studio',()=>A.setPay(t.id,d.paym==='amt'?{depositAmt:A.payPlan(t).deposit}:{depositAmt:null}));return}
  if(d.paymeth&&open){const t=A.trip(open.id),M=[...((t.pay||A.PAY_DEF).methods||[])],i=M.indexOf(d.paymeth);i>-1?M.splice(i,1):M.push(d.paymeth);by('studio',()=>A.setPay(t.id,{methods:M},`Moyens de paiement de ${t.id} : ${M.join(', ')||'aucun'}`));return}
  if(d.qa&&view==='quote'&&qd){const a=d.qa,i=+d.i;
    if(a==='new'){qNew();render(true);return}
    if(a==='cm'){qd.cmode=d.v;render();return}
    if(a==='base'){qd.base=d.v;if(d.v==='free'){qd.offerId='';qd.basePP=0;qd.hotel=qd.hotel||'';qd.auto=false;qd.lines=[{l:`Séjour ${qd.nights} nuits, ${qd.hotel||'hôtel à préciser'}`,d:'Chambre double ou twin, petit-déjeuner',q:qd.g,u:0}]}else{qBase((A.st().offers.find(o=>o.published)||A.st().offers[0]).id);qAuto()}render();return}
    if(a==='st'){qSet(d.f,(+qd[d.f]||0)+(+d.v));render();return}
    if(a==='add'){qd.lines.push({l:'Nouvelle prestation',d:'',q:1,u:0});qd.auto=false;qFix();render();setTimeout(()=>{const n=$(`[data-k="ql-${qd.lines.length-1}-l"]`);n&&(n.focus(),n.select())},30);return}
    if(a==='sug'){const x=QSUG(qd)[i];const u=x[4]==='ins'?Math.round(qPos(qd.lines)*.045):x[4];qd.lines.push({l:x[1],d:x[2],q:x[3],u});qd.auto=false;qFix();render();toast(`${x[1]} ajouté`);return}
    if(a==='up'||a==='down'){const j=a==='up'?i-1:i+1;if(j<0||j>=qd.lines.length)return;[qd.lines[i],qd.lines[j]]=[qd.lines[j],qd.lines[i]];qd.auto=false;render();return}
    if(a==='dup'){qd.lines.splice(i+1,0,{...qd.lines[i]});qd.auto=false;qFix();render();return}
    if(a==='del'){qd.lines.splice(i,1);qd.auto=false;qFix();render();return}
    if(a==='dt'){qd.dt=d.v;render();return}
    if(a==='disc'){const v=+qd.dv||+(($('[data-qd=v]')||{}).value)||0,lb=(qd.dl||'Remise fidélité').trim();if(v<=0){toast('Indiquez une remise','x');return}
      if((qd.dt||'pct')==='pct')qd.lines.push({l:`${lb} −${String(v).replace('.',',')} %`,d:`${String(v).replace('.',',')} % sur les prestations`,q:1,u:0,pct:v});else qd.lines.push({l:lb,d:'Remise accordée par votre conseiller',q:1,u:-Math.round(v)});
      qd.auto=false;qFix();render();toast('Remise appliquée');return}
    if(a==='meth'){const M=qd.pay.methods,k=M.indexOf(d.v);k>-1?M.splice(k,1):M.push(d.v);qd.payTouched=true;render();return}
    if(a==='auto'){qAuto();render();toast('Calcul automatique rétabli');return}
    if(a==='mg'){try{localStorage.setItem('age.q.mg',qMg()?'0':'1')}catch(_){}qLive();return}
    if(a==='save'||a==='send'){qSave(a==='send');return}}
},true);
document.addEventListener('input',e=>{const i=e.target;if(!qd||view!=='quote')return;
  if(i.dataset.ql){const l=qd.lines[+i.dataset.i];if(!l)return;const f=i.dataset.ql;l[f]=f==='q'||f==='u'?(+i.value||0):i.value;qd.auto=false;qd.dirty=true;qLive();return}
  if(i.dataset.qn){qd.nc[i.dataset.qn]=i.value;qLive();return}
  if(i.dataset.qd){qd[i.dataset.qd==='label'?'dl':'dv']=i.value;return}
  if(i.dataset.qp){const f=i.dataset.qp,tot=Math.max(0,qSum(qd.lines));let v=f==='depositDue'?(i.value||null):f==='depositAmt'?(i.value===''?null:Math.max(0,+i.value||0)):Math.max(0,+i.value||0);
    if(f==='depositPct'&&v>100){v=100;i.value=100}if(f==='depositAmt'&&v!=null&&v>tot){v=tot;i.value=tot}if(f==='balanceDays'&&v>365){v=365;i.value=365}
    qd.pay[f]=v;qd.payTouched=true;qLive();return}
  if(i.dataset.qc==='cost'){try{localStorage.setItem('age.q.cost',i.value)}catch(_){}const t=$('#qtot');qLive();return}
  if(i.dataset.qc==='hotel'){qSet('hotel',i.value);qLive();return}});
document.addEventListener('change',e=>{const i=e.target;if(!me)return;
  if(i.dataset.pay&&open&&open.type==='trip'){const t=A.trip(open.id),f=i.dataset.pay;let v=i.value;if(f==='depositPct'||f==='balanceDays')v=Math.max(0,Math.min(f==='depositPct'?100:365,+v||0));if(f==='depositAmt')v=v===''?null:Math.max(0,+v||0);if(f==='depositDue')v=v||null;
    if(t.pay&&t.pay[f]===v)return;by('studio',()=>A.setPay(t.id,{[f]:v}));toast('Conditions de paiement mises à jour chez le client');return}
  if(!qd||view!=='quote')return;
  if(i.dataset.qc==='load'){if(i.value)qGo(i.value);return}
  if(i.dataset.qc&&i.dataset.qc!=='cost'&&i.dataset.qc!=='hotel'){qSet(i.dataset.qc,i.type==='number'?+i.value:i.value);setTimeout(render,0);return}});
document.addEventListener('submit',e=>{if(e.target.id==='spf'){e.preventDefault();e.stopImmediatePropagation();payDemo(e.target)}},true);
document.addEventListener('input',e=>{const i=e.target;if(i.name==='cn'&&i.closest('#spf')){const v=i.value.replace(/\D/g,'').slice(0,16);i.value=v.replace(/(\d{4})(?=\d)/g,'$1 ')}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-spw]');if(b){const f=b.closest('form');if(f&&f.requestSubmit)f.requestSubmit()}});
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='prf'||!open)return;e.preventDefault();e.stopImmediatePropagation();const t=A.trip(open.id),amt=Math.max(0,+f.a.value||0),k=f.k.value,c=A.client(t.clientId);
  if(!amt){toast('Indiquez un montant','x');return}if(k==='acompte'&&!t.signed)t.signed={at:nowISO(),name:cname(c)};
  by('studio',()=>A.pay(t.id,k,f.m.value,amt));toast(`Paiement de ${eur(amt)} enregistré`)},true);

/* ---------- application installable ---------- */
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEvt=e});

/* ---------- modules ajoutés par d'autres fichiers (assets/st-gestion.js…) ----------
   STUDIO.register({id,label,icon,group,title:()=>html,view:()=>html,tact,count,icons}) ajoute une page et son entrée de menu. */
const EXTC={},XG={},XV={};
/* groupes ajoutés par les modules (Gestion…) : repliables dans la barre latérale, repliés par défaut sauf si on y est */
function fold(g){const v=localStorage.getItem('age.sb.fold.'+g);return v===null?!V.some(x=>XV[x[0]]===g&&x[0]===view):v==='1'}
function grpBtn(g,C){const f=fold(g),n=V.reduce((t,x)=>t+(XV[x[0]]===g&&C[x[0]]?+C[x[0]]||0:0),0);return `<button class="grp grp-t" data-grp="${esc(g)}" aria-expanded="${!f}"><span>${esc(g)}</span>${f&&n?`<span class="cnt">${n}</span>`:''}<i aria-hidden="true">${f?'+':'–'}</i></button>`}
window.STUDIO={A,$,$$,ic,brand,esc,eur,toast,sheet,closeAll,member,mono,team,openTrip,openClient,plural,
 me:()=>me,view:()=>view,go:v=>go(v),render:()=>{if(me)render()},
 register(m){if(VIEWS[m.id])return;Object.assign(P,m.icons||{});
  let gi=V.findIndex(v=>v[0]==='grp'&&v[1]==='Équipe');if(gi<0)gi=V.length;
  if(m.group&&!V.some(v=>v[0]==='grp'&&v[1]===m.group))V.splice(gi++,0,['grp',m.group]);if(m.group){XG[m.group]=1;XV[m.id]=m.group}
  V.splice(gi,0,[m.id,m.label,m.icon]);VN[m.id]=m.label;TITLES[m.id]=[m.kicker||m.group||'Agence',m.title||(()=>esc(m.label))];VIEWS[m.id]=m.view;
  if(m.tact)TACT[m.id]=m.tact;if(m.count)EXTC[m.id]=m.count;if(me)render()}};
/* fond marine du haut : suit le bandeau de la version réelle quand il est affiché */
(()=>{const m=$('main'),fit=()=>{const l=$('#lvb'),t=$('#top');if(!m||!t)return;if(l&&l.offsetHeight){m.style.setProperty('--nh',Math.round(t.getBoundingClientRect().bottom-m.getBoundingClientRect().top+68)+'px')}else m.style.removeProperty('--nh')};
  if(window.ResizeObserver){const ro=new ResizeObserver(fit);['#lvb','#top'].forEach(q=>$(q)&&ro.observe($(q)))}addEventListener('resize',fit)})();
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('tk-go')){e.preventDefault();openTrip(e.target.dataset.open)}});
/* ---------- synchronisation en direct ---------- */
A.on(()=>{if(!me){gateHTML();return}const a=A.st().activity[0];render();meHTML();lastAct=a&&a.at});
lastAct=(A.st().activity[0]||{}).at;
if(saved&&member(saved))enter(saved,true);else if(ON){G.from('.g-ph img',{scale:1.15,duration:2.4,ease:'expo.out'});G.from('.g-lg,.g-k,#gate h1,.g-p',{opacity:0,y:26,duration:1.1,stagger:.08,ease:'expo.out'});G.fromTo('#gate .g-team button',{opacity:0,y:30},{opacity:1,y:0,duration:1,delay:.35,stagger:.07,ease:'expo.out',clearProps:'transform,opacity'})}
})();
