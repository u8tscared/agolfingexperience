/* A Golfing Experience — socle commun du site, de l'espace client et de l'admin.
   Démo : les données vivent dans le navigateur (localStorage) et se synchronisent
   en direct entre les onglets. En production, ce fichier devient l'API (et le serveur MCP). */
(function(){
let MODE='demo';try{MODE=localStorage.getItem('age.mode')||'demo'}catch(e){}
const K=MODE==='live'?'age.platform.live3':'age.platform.v3';
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();d.setHours(12,0,0,0);return d};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const MO=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const MOL=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const DOW=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'];
const fmtD=s=>{const d=typeof s==='string'?parse(s):s;return `${d.getDate()} ${MO[d.getMonth()]} ${d.getFullYear()}`};
const fmtDL=s=>{const d=typeof s==='string'?parse(s):s;return `${d.getDate()} ${MOL[d.getMonth()]} ${d.getFullYear()}`};
const fmtDS=s=>{const d=typeof s==='string'?parse(s):s;return `${DOW[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`};
const eur=n=>Math.round(n).toLocaleString('fr-FR')+' €';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=p=>p+Math.random().toString(36).slice(2,8);
const nowISO=()=>new Date().toISOString();
const ago=t=>{const s=(Date.now()-new Date(t))/1000;if(s<60)return 'à l\'instant';if(s<3600)return `il y a ${Math.round(s/60)} min`;if(s<86400)return `il y a ${Math.round(s/3600)} h`;const d=Math.round(s/86400);return d===1?'hier':`il y a ${d} jours`};

/* destinations et parcours */
const DEST={
algarve:{n:'Algarve',pre:'en',country:'Portugal',img:'penina',vol:0,gf:75,off:'Déjeuner de poisson grillé à Alvor, puis spa',c:['Penina Championship','Monte Rei North','Palmares','Quinta do Lago South','Vale do Lobo Royal','Gramacho','Vilamoura Old Course','Amendoeira Faldo','Espiche','Boavista'],airport:'Faro'},
maurice:{n:'Île Maurice',pre:'à l\'',country:'Maurice',img:'anahita',vol:1,gf:0,off:'Catamaran sur le lagon et déjeuner les pieds dans l\'eau',c:['Anahita, parcours Ernie Els','Île aux Cerfs','Constance Legend','Constance Links','Heritage Le Château','Avalon','Mont Choisy','Tamarina','Anahita, parcours Ernie Els','Île aux Cerfs'],airport:'Port-Louis'},
irlande:{n:'Irlande',pre:'en',country:'Irlande',img:'kclub',vol:0,gf:110,off:'Visite d\'une distillerie et soirée dans un pub de Dublin',c:['K Club, Palmer North','Druids Glen','Portmarnock Links','K Club, Palmer South','The European Club','Royal Dublin','Druids Heath','The Island','Carton House','Powerscourt'],airport:'Dublin'},
grece:{n:'Costa Navarino',pre:'à',country:'Grèce',img:'wnavarino',vol:0,gf:95,off:'Baie de Voïdokilia et dîner de taverne à Pylos',c:['The Dunes Course','The Bay Course','International Olympic Academy','Navarino Hills','The Dunes Course','The Bay Course','Navarino Hills','International Olympic Academy','The Dunes Course','The Bay Course'],airport:'Kalamata'},
normandie:{n:'Deauville',pre:'à',country:'France',img:'deauville',vol:0,gf:85,off:'Planches de Deauville et marché aux poissons de Trouville',c:['Golf Barrière Deauville','Golf Barrière Saint-Julien','Golf de l\'Amirauté','Golf d\'Étretat','Golf de Houlgate','Golf Barrière Deauville','Golf Barrière Saint-Julien','Golf de l\'Amirauté','Golf d\'Étretat','Golf de Houlgate'],airport:''},
maroc:{n:'Marrakech',pre:'à',country:'Maroc',img:'albatros',vol:0,gf:80,off:'Médina, souks et dîner sur une terrasse face à l\'Atlas',c:['Royal Palm','Assoufid','Samanah','Al Maaden','Amelkis','Royal Palm','Assoufid','Samanah','Al Maaden','Amelkis'],airport:'Marrakech'},
garde:{n:'Lac de Garde',pre:'au',country:'Italie',img:'termegarda',vol:0,gf:80,off:'Sirmione en bateau et dégustation de Lugana',c:['Arzaga Jack Nicklaus','Chervò','Gardagolf','Arzaga Gary Player','Chervò San Vigilio','Gardagolf','Arzaga Jack Nicklaus','Chervò','Gardagolf','Arzaga Gary Player'],airport:'Vérone'}};
const OFFER_DEF={url:'',description:'',inclus:'',from:'',to:'',stars:5,flights:0};
const OFFERS0=[
{id:'o1',name:'Penina Resort',place:'Algarve',dest:'algarve',price:745,nights:7,golf:'7 green fees',board:'Logement et petit-déjeuner',img:'penina',cat:'soleil',tag:'Soleil d\'hiver',until:'2027-02-18'},
{id:'o2',name:'The Bay Club at Anahita',place:'Île Maurice',dest:'maurice',price:2230,nights:7,golf:'Golf illimité',board:'Demi-pension, vols inclus',img:'anahita',cat:'monde',tag:'Vols inclus',until:'2027-02-05'},
{id:'o3',name:'K Club',place:'Kildare, Irlande',dest:'irlande',price:1905,nights:7,golf:'5 green fees',board:'Logement et petit-déjeuner',img:'kclub',cat:'links',tag:'Parcours de Ryder Cup',until:'2027-04-29'},
{id:'o4',name:'W Costa Navarino',place:'Messénie, Grèce',dest:'grece',price:2095,nights:7,golf:'5 green fees',board:'Logement et petit-déjeuner',img:'wnavarino',cat:'douceur',tag:'Nouveauté',until:'2027-10-30'},
{id:'o5',name:'PickAlbatros Hôtel du Golf',place:'Marrakech',dest:'maroc',price:1370,nights:7,golf:'5 green fees',board:'All inclusive',img:'albatros',cat:'soleil',tag:'Tout compris',until:'2027-01-31'},
{id:'o6',name:'Barrière L\'Hôtel du Golf',place:'Deauville',dest:'normandie',price:495,nights:3,golf:'3 green fees',board:'Logement et petit-déjeuner',img:'deauville',cat:'weekend',tag:'Week-end',until:'2027-04-29'},
{id:'o7',name:'QC Termegarda',place:'Lac de Garde, Italie',dest:'garde',price:1125,nights:7,golf:'7 green fees',board:'Logement et petit-déjeuner',img:'termegarda',cat:'douceur',tag:'Golf et spa',until:'2027-03-25'},
{id:'o8',name:'Constance Belle Mare Plage',place:'Île Maurice',dest:'maurice',price:2375,nights:7,golf:'Golf illimité',board:'Demi-pension, vols inclus',img:'constance',cat:'monde',tag:'Vols inclus',until:'2027-06-06'},
{id:'o9',name:'Druids Glen',place:'Wicklow, Irlande',dest:'irlande',price:1345,nights:7,golf:'5 green fees',board:'Logement et petit-déjeuner',img:'druids',cat:'links',tag:'Irlande',until:'2027-05-31'},
{id:'o10',name:'The Westin Costa Navarino',place:'Messénie, Grèce',dest:'grece',price:1825,nights:7,golf:'5 green fees',board:'Logement et petit-déjeuner',img:'navarino',cat:'douceur',tag:'Bord de mer',until:'2027-03-24'}];
const OFFERS=OFFERS0.map(o=>({...OFFER_DEF,...o,from:iso(today()),to:o.until,inclus:`${o.nights} nuits, ${o.golf}, ${o.board.toLowerCase()}`,flights:o.dest==='maurice'?1:0}));
const TEAM=[{id:'sophie',n:'Sophie',r:'',c:'#0a4f9e'},{id:'stephane',n:'Stéphane',r:'',c:'#042662'},{id:'steve',n:'Steve',r:'',c:'#2d6a8f'},{id:'christie',n:'Christie',r:'',c:'#5b6fa8'}];
const STATUS=[['demande','Demande reçue'],['devis','Devis envoyé'],['signe','Devis signé'],['acompte','Acompte réglé'],['solde','Voyage soldé'],['voyage','En voyage'],['termine','Terminé']];
const SL=Object.fromEntries(STATUS);
const OPTS=[['transfer','Transferts privés','Aéroport, hôtel et parcours, en berline avec chauffeur',45,'pp'],['cart','Voiturettes','Une voiturette pour deux golfeurs, sur chaque parcours',40,'cart'],['flights','Vols aller-retour','Depuis Lyon ou Paris, bagage golf inclus',290,'pp'],['insurance','Assurance annulation','Annulation, interruption et bagages, jusqu\'au jour du départ',0.045,'pct']];

/* devis : même calcul partout (site, espace client, admin, Claude) */
function quote(c){
  const D=DEST[c.dest],N=c.nights,g=Math.max(1,c.pax.g),n=c.pax.n||0,tours=Math.min(c.tours,N);
  const nightPP=c.basePP*(.28+.72*N/7)*(c.std==='4'?.84:1);
  const L=[];
  L.push([`Séjour ${N} nuits, ${c.hotel}`,`${c.room==='single'?'Chambre individuelle':'Chambre double ou twin'}, ${c.board||'petit-déjeuner inclus'}`,g,Math.round(nightPP/5)*5]);
  if(n)L.push(['Accompagnant non-golfeur','Même séjour, sans green fees',n,Math.round(nightPP*.72/5)*5]);
  const extra=tours-Math.min(5,N);
  if(extra>0&&D.gf)L.push([`${extra} parcours supplémentaire${extra>1?'s':''}`,'Green fees avec départs réservés',g,extra*D.gf]);
  if(c.room==='single')L.push(['Supplément chambre individuelle','',1,Math.round(nightPP*.35/5)*5]);
  const o=c.opts||{};
  if(o.transfer)L.push(['Transferts privés','Aéroport, hôtel et parcours',g+n,45]);
  if(o.cart)L.push(['Voiturettes',`${tours} parcours, une pour deux golfeurs`,Math.ceil(g/2)*tours,40]);
  if(o.flights&&!D.vol)L.push(['Vols aller-retour','Depuis Lyon ou Paris, bagage golf inclus',g+n,290]);
  let sub=L.reduce((s,l)=>s+l[2]*l[3],0);
  if(o.insurance){const a=Math.round(sub*.045);L.push(['Assurance annulation multirisque','4,5 % du voyage',1,a]);sub+=a}
  return{lines:L,total:sub,deposit:Math.round(sub*.3),pp:Math.round(sub/(g+n))};
}
function buildDays(c,start){
  const D=DEST[c.dest],N=c.nights,R=Math.min(c.tours,N),slots=R<=N-1?N-1:N,idx=new Set();
  for(let k=0;k<R;k++)idx.add(R===1?Math.floor((slots-1)/2):Math.round(k*(slots-1)/(R-1)));
  const s=parse(start),days=[{d:iso(s),t:D.vol?'Vol, accueil à l\'aéroport et transfert':'Arrivée, accueil et installation',g:0}];
  let ci=0,off=false;const tees=['08:40','09:12','10:04','08:56','09:30','10:20','08:48','09:44','10:12','09:04'];
  for(let k=0;k<N;k++){const d=iso(addDays(s,k+1)),last=k===N-1;
    if(k<slots&&idx.has(k)){days.push({d,t:D.c[ci%D.c.length]+(last?', puis départ':''),g:1,tee:tees[ci%tees.length]});ci++}
    else if(last)days.push({d,t:'Petit-déjeuner, transfert et retour',g:0});
    else{days.push({d,t:off?'Journée libre : practice, piscine ou spa':D.off,g:0});off=true}}
  return days;
}

/* données de démonstration */
function seed(){
  const T=today(),d=n=>iso(addDays(T,n)),t=(days,h=10)=>{const x=addDays(T,days);x.setHours(h,Math.floor(Math.random()*59));return x.toISOString()};
  const clients=[
   {id:'c1',first:'Claire',last:'Martin',email:'claire.martin@exemple.fr',phone:'06 12 48 90 31',city:'Lyon',pw:'golf2027',since:t(-420),idx:'18,4'},
   {id:'c2',first:'Julien',last:'Roche',email:'j.roche@exemple.fr',phone:'06 70 22 15 84',city:'Annecy',pw:'demo',since:t(-9),idx:'12,0'},
   {id:'c3',first:'Isabelle',last:'Bernard',email:'isabelle.bernard@exemple.fr',phone:'06 45 31 77 02',city:'Paris',pw:'demo',since:t(-700),idx:'22,1'},
   {id:'c4',first:'Golf Club',last:'des Monts d\'Or',email:'secretariat@exemple-golfclub.fr',phone:'04 72 00 00 00',city:'Lyon',pw:'demo',since:t(-1),idx:'',group:1},
   {id:'c5',first:'Thomas',last:'Leroy',email:'thomas.leroy@exemple.fr',phone:'07 81 64 20 95',city:'Grenoble',pw:'demo',since:t(-30),idx:'8,7'},
   {id:'c6',first:'Anne',last:'Moreau',email:'anne.moreau@exemple.fr',phone:'06 33 90 12 58',city:'Bordeaux',pw:'demo',since:t(-1100),idx:'15,2'},
   {id:'c7',first:'Marc',last:'Dupuis',email:'marc.dupuis@exemple.fr',phone:'06 21 56 43 87',city:'Dijon',pw:'demo',since:t(-300),idx:'24,0'}];
  const mk=(id,cid,oid,start,nights,tours,pax,opts,status,adv,created,extra={})=>{
    const o=OFFERS.find(x=>x.id===oid),cfg={dest:o.dest,hotel:o.name,img:o.img,offerId:oid,nights,tours,std:'5',pax,room:'double',board:o.board,basePP:o.price*(o.nights===3?7/3*.62:1),opts};
    const q=quote(cfg);return Object.assign({id,clientId:cid,...cfg,start,days:buildDays(cfg,start),total:q.total,status,advisor:adv,created,payments:[],messages:[],signed:null,callback:null},extra)};
  const trips=[
   mk('AGE-27-0142','c1','o1',d(46),7,5,{g:2,n:0},{transfer:1,cart:1,insurance:1},'acompte','stephane',t(-24)),
   mk('AGE-27-0151','c2','o2',d(78),7,5,{g:2,n:0},{transfer:1,insurance:1},'devis','sophie',t(-2,15)),
   mk('AGE-27-0128','c3','o4',d(19),7,5,{g:2,n:1},{transfer:1,cart:1,insurance:1},'solde','stephane',t(-61)),
   mk('AGE-27-0156','c4','o3',d(120),4,3,{g:16,n:0},{transfer:1},'demande','steve',t(0,9)),
   mk('AGE-27-0149','c5','o5',d(33),7,5,{g:2,n:0},{transfer:1},'signe','christie',t(-5)),
   mk('AGE-27-0137','c6','o7',d(92),7,6,{g:1,n:1},{transfer:1,insurance:1},'acompte','sophie',t(-38)),
   mk('AGE-26-0098','c7','o6',d(-26),3,3,{g:2,n:0},{},'termine','christie',t(-80)),
   mk('AGE-27-0153','c1','o9',d(210),7,5,{g:4,n:0},{transfer:1,cart:1},'devis','stephane',t(-1,17))];
  const P=(tr,kind,days,method='Carte bancaire')=>{const amt=kind==='acompte'?Math.round(tr.total*.3):tr.total-Math.round(tr.total*.3);tr.payments.push({id:uid('p'),kind,amount:amt,at:t(days),method})};
  const S=(tr,days,name)=>tr.signed={at:t(days),name};
  const [a,b,c,dg,e,f,g,h]=trips;
  S(a,-23,'Claire Martin');P(a,'acompte',-23);
  S(c,-60,'Isabelle Bernard');P(c,'acompte',-60);P(c,'solde',-12,'Virement');
  S(e,-4,'Thomas Leroy');S(f,-37,'Anne Moreau');P(f,'acompte',-37);
  S(g,-79,'Marc Dupuis');P(g,'acompte',-79);P(g,'solde',-55);
  a.messages=[{from:'agence',who:'stephane',text:'Bonjour Claire, vos départs sont confirmés à Penina et Monte Rei. Je vous ai pris les premiers créneaux du matin, comme vous me l\'aviez demandé.',at:t(-20,11)},{from:'client',text:'Parfait, merci Stéphane ! Est-ce qu\'on peut ajouter un dîner à la Casa Velha le mardi ?',at:t(-19,18)},{from:'agence',who:'stephane',text:'C\'est réservé pour 20h30, table en terrasse. Je l\'ai ajouté à votre programme.',at:t(-19,19)}];
  c.messages=[{from:'agence',who:'stephane',text:'Votre carnet de voyage est disponible dans votre espace. Bon voyage en Grèce !',at:t(-3,10)}];
  dg.messages=[{from:'client',text:'Bonjour, nous sommes 16 joueurs du club et souhaitons organiser notre voyage annuel en Irlande au printemps, avec une petite compétition interne. Pouvez-vous nous faire une proposition ?',at:t(0,9)}];
  dg.callback={at:t(0,9),slot:'Demain matin'};
  const emails=[];const E=(tr,kind,days)=>emails.push({id:uid('e'),tripId:tr.id,clientId:tr.clientId,kind,at:t(days,9)});
  E(a,'bienvenue',-24);E(a,'devis',-24);E(a,'acompte',-23);E(b,'devis',-2);E(c,'acompte',-60);E(c,'solde',-12);E(c,'carnet',-3);E(e,'signe',-4);E(f,'acompte',-37);E(g,'avis',-24);E(h,'devis',-1);E(dg,'demande',0);
  const activity=[{at:t(0,9),text:'Nouvelle demande de groupe : Golf Club des Monts d\'Or, Irlande, 16 joueurs',k:'demande',tripId:dg.id,who:"client:c4",via:"site"},{at:t(-1,17),text:'Devis envoyé à Claire Martin pour Druids Glen',k:'devis',tripId:h.id,who:'stephane',via:'studio'},{at:t(-2,15),text:'Devis envoyé à Julien Roche pour Anahita',k:'devis',tripId:b.id,who:'sophie',via:'claude'},{at:t(-4),text:'Thomas Leroy a signé son devis PickAlbatros',k:'signe',tripId:e.id,who:'client:c5',via:'site'}];
  return{v:2,offers:OFFERS.map(o=>({...o,published:true})),clients,trips,emails,activity,session:null,seq:157,claude:true};
}

/* stockage + synchro en direct */
let mem=null,ls=null;try{ls=window.localStorage;ls.setItem('age.t','1');ls.removeItem('age.t')}catch(e){ls=null}
let bc=null;try{bc=new BroadcastChannel('age')}catch(e){}
const subs=new Set();
function blank(){return{v:2,offers:OFFERS.map(o=>({...o,published:true})),clients:[],trips:[],emails:[],activity:[{at:nowISO(),text:'Plateforme ouverte en version réelle',k:'statut'}],session:null,seq:200,claude:true}}
function load(){if(mem)return mem;try{const s=ls&&ls.getItem(K);if(s){mem=JSON.parse(s);return mem}}catch(e){}mem=MODE==='live'?blank():seed();save(true);return mem}
function save(quiet){try{ls&&ls.setItem(K,JSON.stringify(mem))}catch(e){}if(!quiet){try{bc&&bc.postMessage('u')}catch(e){}subs.forEach(f=>f(mem))}}
function reload(){mem=null;load();subs.forEach(f=>f(mem))}
addEventListener('storage',e=>{if(e.key===K)reload()});
if(bc)bc.onmessage=e=>{if(e.data==='mode')location.reload();else reload()};
addEventListener('storage',e=>{if(e.key==='age.mode')location.reload()});

const st=()=>load();
const client=id=>st().clients.find(c=>c.id===id);
const trip=id=>st().trips.find(t=>t.id===id);
const paid=t=>t.payments.reduce((s,p)=>s+p.amount,0);
const dueDate=t=>iso(addDays(parse(t.start),-30));
let ACTOR=null;/* {who:'sophie', via:'studio'} */
const log=(text,k,tripId,who,via)=>{const s=st();const a=ACTOR||{};st().activity.unshift({at:nowISO(),text,k,tripId,who:who||a.who||(s.session?'client:'+s.session:''),via:via||a.via||'site'});st().activity=st().activity.slice(0,120)};
const mail=(tr,kind)=>st().emails.unshift({id:uid('e'),tripId:tr.id,clientId:tr.clientId,kind,at:nowISO()});

const API={
  st,client,trip,paid,dueDate,quote,buildDays,DEST,TEAM,STATUS,SL,OPTS,
  util:{esc,eur,fmtD,fmtDL,fmtDS,iso,parse,addDays,today,ago,uid},
  on(f){subs.add(f);return()=>subs.delete(f)},
  me(){const s=st().session;return s?client(s):null},
  tripsOf(cid){return st().trips.filter(t=>t.clientId===cid).sort((a,b)=>a.start<b.start?-1:1)},
  signup(f){const s=st();if(s.clients.some(c=>c.email.toLowerCase()===f.email.toLowerCase()))return{err:'Un compte existe déjà avec cet email.'};
    const c={id:uid('c'),first:f.first,last:f.last,email:f.email,phone:f.phone||'',city:f.city||'',pw:f.pw,since:nowISO(),idx:f.idx||''};s.clients.push(c);s.session=c.id;
    log(`Nouveau compte client : ${c.first} ${c.last}`,'compte');st().emails.unshift({id:uid('e'),clientId:c.id,kind:'bienvenue',at:nowISO()});save();return{ok:c}},
  login(email,pw){const c=st().clients.find(c=>c.email.toLowerCase()===String(email).toLowerCase().trim());if(!c||c.pw!==pw)return{err:'Email ou mot de passe incorrect.'};st().session=c.id;save();return{ok:c}},
  logout(){st().session=null;save()},
  impersonate(cid){st().session=cid;save()},
  book(cfg,start,status){const s=st(),q=quote(cfg),id=`AGE-27-0${++s.seq}`;
    const t={id,clientId:s.session,...cfg,start,days:buildDays(cfg,start),total:q.total,status,advisor:cfg.dest==='maurice'||cfg.dest==='garde'?'sophie':'stephane',created:nowISO(),payments:[],messages:[],signed:null,callback:null};
    s.trips.push(t);const c=client(s.session);
    if(status==='demande'){log(`Nouvelle demande : ${c.first} ${c.last}, ${DEST[cfg.dest].n}`,'demande',id);mail(t,'demande')}
    else{log(`Devis en ligne créé par ${c.first} ${c.last} : ${cfg.hotel}, ${eur(q.total)}`,'devis',id);mail(t,'devis')}
    save();return t},
  sign(id,name){const t=trip(id);t.signed={at:nowISO(),name};t.status='signe';const c=client(t.clientId);log(`${c.first} ${c.last} a signé son devis en ligne (${t.hotel})`,'signe',id);mail(t,'signe');save()},
  pay(id,kind,method='Carte bancaire'){const t=trip(id),amt=kind==='acompte'?Math.round(t.total*.3):t.total-paid(t);t.payments.push({id:uid('p'),kind,amount:amt,at:nowISO(),method});
    t.status=kind==='acompte'?'acompte':'solde';const c=client(t.clientId);log(`Paiement reçu : ${kind} de ${eur(amt)}, ${c.first} ${c.last}`,'paiement',id);mail(t,kind);if(kind==='solde')mail(t,'carnet');save();return amt},
  message(id,from,text,who){const t=trip(id);t.messages.push({from,text,who,at:nowISO()});if(from==='client'){const c=client(t.clientId);log(`Message de ${c.first} ${c.last}`,'message',id)}save()},
  callback(id,slot){const t=trip(id);t.callback={at:nowISO(),slot};const c=client(t.clientId);log(`${c.first} ${c.last} demande à être rappelé·e (${slot})`,'rappel',id);save()},
  setStatus(id,s){const t=trip(id);t.status=s;if(s==='devis')mail(t,'devis');log(`${id} passe en « ${SL[s]} »`,'statut',id);save()},
  clearCallback(id){trip(id).callback=null;save()},
  remind(id){const t=trip(id);mail(t,'relance');log(`Relance du solde envoyée pour ${id}`,'email',id);save()},
  updateOffer(id,patch){const o=st().offers.find(o=>o.id===id);Object.assign(o,patch);if(patch.price!==undefined||patch.published!==undefined)log(`Offre ${o.name} : ${patch.price!==undefined?'prix '+eur(o.price):''}${patch.published!==undefined?(o.published?' publiée':' retirée du site'):''}`.trim(),'offre');save()},
  createOffer(o){const s=st(),id=uid('o'),to=iso(addDays(today(),90));const x={...OFFER_DEF,id,name:'Nouvelle offre',place:'',dest:'algarve',price:0,nights:7,golf:'5 green fees',board:'Logement et petit-déjeuner',img:'hero',cat:'soleil',tag:'',from:iso(today()),to,until:to,published:false,...o};s.offers.unshift(x);log(`Nouvelle offre créée : ${x.name}`,'offre');save();return x},
  deleteOffer(id){const s=st(),o=s.offers.find(x=>x.id===id);s.offers=s.offers.filter(x=>x.id!==id);log(`Offre supprimée : ${o?o.name:id}`,'offre');save()},
  setActor(a){ACTOR=a},actor:()=>ACTOR,
  /* qui a fait quoi : {n:'Sophie', via:'Claude', label:'Sophie via Claude', k:'team'|'client'|'site', c:couleur} */
  who(a){const w=a&&a.who||'',v=a&&a.via||'site',V={claude:'Claude',studio:'le Studio',site:'le site'}[v]||v;let n='Le site',k='site',c=null;
    if(w.startsWith('client:')){const x=client(w.slice(7));n=x?x.first+' '+x.last:'Un client';k='client'}else{const t=TEAM.find(x=>x.id===w);if(t){n=t.n;k='team';c=t.c}else if(w==='claude'){n='Claude';k='claude'}}
    return{n,via:V,k,c,label:k==='site'&&v==='site'?'Le site':v==='claude'&&k!=='claude'?`${n} via Claude`:n}},
  reset(){mem=MODE==='live'?blank():seed();save()},
  mode:()=>MODE,
  setMode(m){try{localStorage.setItem('age.mode',m)}catch(e){}try{bc&&bc.postMessage('mode')}catch(e){}location.reload()},
  logAct:log,save,OFFER_DEF
};

/* ---------- emails automatiques ---------- */
const MAILS={
 bienvenue:['Bienvenue chez A Golfing Experience','Votre espace est prêt. Vous y retrouverez vos voyages, vos documents et votre conseiller.'],
 demande:['Nous avons bien reçu votre demande','Votre conseiller revient vers vous sous 24 heures avec une proposition complète.'],
 devis:['Votre devis est prêt','Retrouvez le détail de votre voyage et signez-le en ligne, en deux minutes.'],
 signe:['Devis signé, merci !','Il ne reste qu\'à régler l\'acompte de 30 % pour bloquer vos départs et votre hôtel.'],
 acompte:['Acompte reçu : votre voyage est confirmé','Vos départs sont réservés. Le solde sera à régler 30 jours avant le départ.'],
 relance:['Rappel : solde de votre voyage','Le solde de votre voyage arrive à échéance. Vous pouvez le régler en un clic depuis votre espace.'],
 solde:['Voyage soldé, merci !','Tout est réglé. Votre carnet de voyage est disponible dans votre espace.'],
 carnet:['Votre carnet de voyage','Horaires de départ, adresses, transferts et contacts sur place : tout est dans votre espace.'],
 avis:['Comment s\'est passé votre voyage ?','Deux minutes pour nous dire ce que vous avez aimé, et ce que l\'on peut faire mieux.']};
API.MAILS=MAILS;

/* ---------- documents : devis, facture, carnet ---------- */
const DOC_CSS=`
.doc{container:doc/inline-size;background:#fff;color:#0a1b3f;font:14px/1.55 Lato,Helvetica,Arial,sans-serif;max-width:820px;margin:0 auto;border-radius:6px;overflow:hidden;box-shadow:0 1px 2px rgba(2,26,71,.06),0 30px 70px -40px rgba(2,26,71,.45);font-variant-numeric:tabular-nums lining-nums;-webkit-print-color-adjust:exact;print-color-adjust:exact;text-align:left}
.doc *{box-sizing:border-box}
.doc .tn{font-variant-numeric:tabular-nums lining-nums;white-space:nowrap}
.doc-in{padding:46px 52px 0}
.doc-top{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;padding-bottom:22px;border-bottom:1px solid #042662;position:relative}
.doc-top::after{content:"";position:absolute;left:0;right:0;bottom:-4px;border-bottom:1px solid #042662;opacity:.25}
.doc-top img{width:158px;height:auto;display:block}
.doc-top .k{text-align:right}
.doc-top .k b{display:block;font:300 38px/1 Taviraj,Georgia,serif;color:#042662;letter-spacing:-.01em}
.doc-top .k b em{font-style:italic;font-weight:300}
.doc-top .k span{display:block;margin-top:8px;font-size:12px;color:#5d6b88;letter-spacing:.02em}
.doc-top .k span i{font-style:normal;color:#0a1b3f;font-weight:700}
.doc-ph{position:relative;height:150px;margin-top:26px;border-radius:4px;overflow:hidden;background:#042662}
.doc-ph img{width:100%;height:100%;object-fit:cover;display:block}
.doc-ph::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(2,26,71,.78),rgba(2,26,71,.05) 70%)}
.doc-ph div{position:absolute;z-index:1;left:26px;bottom:20px;color:#fff}
.doc-ph div small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#c7d6f3}
.doc-ph div b{display:block;font:300 28px/1.1 Taviraj,Georgia,serif;margin-top:4px}
.doc-lb{display:flex;align-items:center;gap:10px;font-size:10.5px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#1652a8;margin:0 0 10px}
.doc-lb::before{content:"";width:18px;height:1px;background:currentColor}
.doc-pt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px 28px;margin-top:30px;padding-bottom:26px;border-bottom:1px solid #e3e8f1}
.doc-pt p{margin:0;font-size:13.5px;color:#5d6b88;line-height:1.6;overflow-wrap:anywhere}
.doc-pt p b{display:block;color:#0a1b3f;font-size:14.5px;font-weight:700;margin-bottom:2px}
.doc-sec{margin-top:30px}
.doc-t{width:100%;border-collapse:collapse}
.doc-t th{text-align:left;font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#5d6b88;font-weight:700;padding:0 0 10px;border-bottom:1px solid #0a1b3f}
.doc-t td{padding:15px 0;border-bottom:1px solid #e9edf3;vertical-align:top;font-size:14px}
.doc-t td b{font-weight:700;color:#0a1b3f}
.doc-t td small{display:block;color:#5d6b88;font-size:12.5px;margin-top:2px}
.doc-t td small.dq{display:none}
.doc-t .n{text-align:right;white-space:nowrap;padding-left:18px;font-variant-numeric:tabular-nums lining-nums}
.doc-t td.n{color:#0a1b3f}
.doc-t td.n.m{font-weight:700}
.doc-sum{display:flex;justify-content:flex-end;margin-top:6px}
.doc-sum>div{width:min(100%,330px)}
.doc-sum p{display:flex;justify-content:space-between;gap:20px;margin:0;padding:9px 0;font-size:13.5px;color:#5d6b88;border-bottom:1px solid #e9edf3}
.doc-sum p span:last-child{color:#0a1b3f;font-variant-numeric:tabular-nums lining-nums;white-space:nowrap}
.doc-sum p.tot{border-bottom:0;padding:16px 0 4px;align-items:baseline}
.doc-sum p.tot span:first-child{font-size:10.5px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#042662}
.doc-sum p.tot span:last-child{font:300 34px/1 Taviraj,Georgia,serif;color:#042662;letter-spacing:-.01em}
.doc-sum p.ttc{border:0;padding:0 0 10px;justify-content:flex-end;font-size:11.5px}
.doc-sum p.due{border:0;margin-top:6px;padding:12px 14px;background:#042662;border-radius:4px;color:#c7d6f3}
.doc-sum p.due span:last-child{color:#fff;font-weight:700}
.doc-sum p.ok{border:0;margin-top:6px;padding:12px 14px;background:#eef4f0;border-radius:4px;color:#2c6b4f}
.doc-sum p.ok span:last-child{color:#1d5a40;font-weight:700}
.doc-sch{width:100%;border-collapse:collapse}
.doc-sch td{padding:13px 0;border-bottom:1px solid #e9edf3;font-size:13.5px;vertical-align:middle}
.doc-sch td:first-child b{display:block;color:#0a1b3f}
.doc-sch td small{color:#5d6b88;font-size:12.5px}
.doc-sch .n{text-align:right;white-space:nowrap;padding-left:16px;font-variant-numeric:tabular-nums lining-nums}
.doc-pill{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:99px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;background:#eef4f0;color:#1d5a40}
.doc-pill::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.doc-pill.w{background:#fbf3e2;color:#80580a}
.doc-pill.f{background:#eef2f8;color:#5d6b88}
.doc-sig{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:30px}
.doc-sig>div{border:1px solid #e3e8f1;border-radius:4px;padding:18px 20px;min-height:150px;display:flex;flex-direction:column}
.doc-sig .ink{flex:1;display:flex;align-items:center;min-height:70px}
.doc-sig .ink img{max-width:220px;max-height:76px;width:auto;height:auto;display:block}
.doc-sig .ink b{font:italic 300 32px/1.1 Taviraj,Georgia,serif;color:#042662}
.doc-sig small{display:block;font-size:12px;color:#5d6b88;line-height:1.5}
.doc-sig .wait{border-style:dashed;background:#fafbfd}
.doc-sig .wait .ink b{font:400 15px Lato,Helvetica,Arial,sans-serif;color:#5d6b88}
.doc-cd{display:grid;grid-template-columns:1fr 1fr;gap:6px 28px;margin:0;padding:0;list-style:none}
.doc-cd li{font-size:12px;color:#5d6b88;line-height:1.55;padding-left:14px;position:relative}
.doc-cd li::before{content:"";position:absolute;left:0;top:.7em;width:6px;height:1px;background:#1652a8}
.doc-days{list-style:none;padding:0;margin:0}
.doc-days li{display:grid;grid-template-columns:64px 1fr auto;gap:18px;align-items:center;padding:13px 0;border-bottom:1px solid #e9edf3}
.doc-days .d{text-align:left;line-height:1}
.doc-days .d b{display:block;font:300 28px/1 Taviraj,Georgia,serif;color:#042662}
.doc-days .d small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#5d6b88;margin-top:3px}
.doc-days li>span b{display:block;color:#0a1b3f;font-weight:700}
.doc-days li>span small{color:#5d6b88;font-size:12.5px}
.doc-days li.g .d b{color:#1652a8}
.doc-days i{font-style:normal;font-weight:700;font-size:12px;color:#042662;border:1px solid #c9d6ec;border-radius:99px;padding:5px 11px;white-space:nowrap}
.doc-box{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-top:30px}
.doc-box>div{background:#f4f6fa;border-radius:4px;padding:16px 18px;font-size:13px;color:#5d6b88}
.doc-box>div b{display:block;color:#0a1b3f;margin-bottom:3px}
.doc-ft{margin-top:38px;padding:20px 52px 26px;border-top:1px solid #e3e8f1;text-align:center;font-size:11px;line-height:1.7;color:#7b88a3;letter-spacing:.02em}
.doc-ft b{color:#042662;font-weight:700;letter-spacing:.04em}
@container doc (max-width:600px){
.doc-in{padding:28px 22px 0}.doc-ft{padding:18px 22px 22px}
.doc-top{flex-direction:column;align-items:flex-start;gap:16px}.doc-top .k{text-align:left}.doc-top img{width:132px}.doc-top .k b{font-size:32px}
.doc-ph{height:120px}.doc-ph div{left:18px;bottom:14px}.doc-ph div b{font-size:22px}
.doc-pt{grid-template-columns:1fr 1fr;gap:18px}.doc-pt>div:last-child{grid-column:1/-1}
.doc-t th.h,.doc-t td.h{display:none}.doc-t td small.dq{display:block}
.doc-sum>div{width:100%}
.doc-sig,.doc-cd,.doc-box{grid-template-columns:1fr}
.doc-days li{grid-template-columns:48px 1fr;gap:12px}.doc-days i{grid-column:2;justify-self:start}
.doc-sch td small{display:block}
}
@media print{.doc{box-shadow:none;border-radius:0;max-width:none;font-size:12.5px}.doc-in{padding:0}.doc-top{padding-bottom:12px}.doc-top img{width:130px}.doc-top .k b{font-size:32px}.doc-ph{height:92px;margin-top:14px}.doc-pt{margin-top:16px;padding-bottom:12px}.doc-sec{margin-top:16px}.doc-t td{padding:7px 0;font-size:12.5px}.doc-t th{padding-bottom:7px}.doc-cd li{font-size:11px}.doc-sum p{padding:4px 0}.doc-sum p.due,.doc-sum p.ok{padding:9px 12px}.doc-sum p.ttc{padding-bottom:4px}.doc-sum p.tot{padding-top:10px}.doc-sum p.tot span:last-child{font-size:28px}.doc-sch td{padding:6px 0}.doc-pt p{line-height:1.45}.doc-sig{margin-top:20px}.doc-sig>div{min-height:120px;padding:14px 16px}.doc-days li{padding:8px 0}.doc-box{margin-top:20px}.doc-ft{margin-top:16px;padding:10px 0 0;font-size:10px}.doc-t tr,.doc-days li,.doc-sig,.doc-sum,.doc-sch,.doc-box,.doc-sec{break-inside:avoid}.doc-lb{break-after:avoid}}
`;
API.injectDocCSS=()=>{if(document.getElementById('doc-css'))return;const s=document.createElement('style');s.id='doc-css';s.textContent=DOC_CSS;document.head.appendChild(s)};
const NB=n=>eur(n).replace(/\s€$/,' €');
const hm=s=>{const d=new Date(s);return `${pad(d.getHours())}:${pad(d.getMinutes())}`};
const okSig=s=>typeof s==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s);
API.doc=(t,kind,base='')=>{
  const c=client(t.clientId)||{first:'',last:'',email:'',phone:'',city:''},D=DEST[t.dest]||{n:'',airport:''};
  const lines=t.invoiceLines&&t.invoiceLines.length?t.invoiceLines:quote(t).lines,total=lines.reduce((a,l)=>a+l[2]*l[3],0);
  const end=iso(addDays(parse(t.start),t.nights)),adv=TEAM.find(x=>x.id===t.advisor)||TEAM[1],pax=t.pax.g+(t.pax.n||0);
  const T={devis:['Devis','DV'],facture:['Facture','FA'],carnet:['Carnet <em>de voyage</em>','CV']}[kind]||['Document','AGE'];
  const num=t.id.replace('AGE',T[1]);
  const pays=(t.payments||[]).slice().sort((a,b)=>a.at<b.at?-1:1),paidAmt=pays.reduce((s,p)=>s+p.amount,0);
  const issued=kind==='facture'&&pays.length?pays[0].at.slice(0,10):kind==='carnet'?iso(today()):t.created.slice(0,10);
  const valid=iso(addDays(parse(t.created.slice(0,10)),7));
  const top=`<div class="doc"><div class="doc-in"><div class="doc-top"><img src="${base}img/logo.png" alt="A Golfing Experience"><div class="k"><b>${T[0]}</b><span>N° <i>${esc(num)}</i> · ${kind==='carnet'?'Édité':'Émis'}${kind==='facture'?'e':''} le <i>${fmtD(issued)}</i></span></div></div>`;
  const photo=kind==='facture'?'':`<div class="doc-ph"><img src="${base}img/${esc(t.img)}.webp" alt=""><div><small>${esc(D.n)}${D.country&&D.country!==D.n?' · '+esc(D.country):''}</small><b>${esc(t.hotel)}</b></div></div>`;
  const party=`<div class="doc-pt"><div><p class="doc-lb">Client</p><p><b>${esc(c.first)} ${esc(c.last)}</b>${esc(c.email)}${c.phone?'<br>'+esc(c.phone):''}${c.city?'<br>'+esc(c.city):''}</p></div>
   <div><p class="doc-lb">Voyage</p><p><b>${esc(t.hotel)}</b>${esc(D.n)} · ${t.nights} nuits<br>Du ${fmtD(t.start)} au ${fmtD(end)}<br>${t.pax.g} golfeur${t.pax.g>1?'s':''}${t.pax.n?`, ${t.pax.n} accompagnant${t.pax.n>1?'s':''}`:''}</p></div>
   <div><p class="doc-lb">Conseiller</p><p><b>${esc(adv.n)}</b>Ligne directe 04 78 39 48 20<br>Dossier ${esc(t.id)}</p></div></div>`;
  const legal=`<div class="doc-ft"><b>A Golfing Experience SARL</b> · Lyon · SIREN 523 557 221<br>TVA sur la marge, régime des agences de voyages · Prix en euros, toutes taxes comprises<br>04 78 39 48 20 · agolfingexperience.com</div></div>`;
  if(kind==='carnet'){
    const golf=t.days.filter(d=>d.g).length,o=t.opts||{};
    return top+photo+party+`<div class="doc-sec"><p class="doc-lb">Jour après jour</p><ul class="doc-days">${t.days.map((d,k)=>{const x=parse(d.d);return `<li class="${d.g?'g':''}"><span class="d"><b class="tn">${x.getDate()}</b><small>${fmtDS(d.d).split(' ')[0]} ${MO[x.getMonth()]}</small></span><span><b>${esc(d.t)}</b><small>Jour ${k+1}${k===0?' · '+esc(t.hotel):''}</small></span>${d.tee?`<i class="tn">Départ ${esc(d.tee)}</i>`:'<span></span>'}</li>`}).join('')}</ul></div>
    <div class="doc-box"><div><b>Sur place</b>Accueil ${D.airport?'à l\'aéroport de '+esc(D.airport):'à l\'hôtel'}${o.transfer?', transferts privés en berline':''}.</div><div><b>Vos départs</b>${golf} parcours réservé${golf>1?'s':''}. Présentez-vous au starter 20 minutes avant l'heure.</div><div><b>Assistance 7j/7</b>${esc(adv.n)} et l'équipe, au 04 78 39 48 20, pendant tout le séjour.</div></div>
    <div class="doc-sec"><p class="doc-lb">À emporter</p><ul class="doc-cd"><li>Pièce d'identité valide pour chaque voyageur</li><li>Licence et certificat d'index</li><li>Ce carnet, imprimé ou sur votre téléphone</li><li>Votre référence de dossier : ${esc(t.id)}</li></ul></div>`+legal;
  }
  const ins=lines.filter(l=>/^Assurance/i.test(l[0])),sub=total-ins.reduce((a,l)=>a+l[2]*l[3],0);
  const rows=lines.map(l=>`<tr><td><b>${esc(l[0])}</b>${l[1]?`<small>${esc(l[1])}</small>`:''}<small class="dq tn">${l[2]} × ${NB(l[3])}</small></td><td class="n h">${l[2]}</td><td class="n h">${NB(l[3])}</td><td class="n m">${NB(l[2]*l[3])}</td></tr>`).join('');
  const dep=pays.find(p=>p.kind==='acompte'),depAmt=dep?dep.amount:Math.round(total*.3),solAmt=Math.max(0,total-depAmt);
  const solPaid=pays.filter(p=>p.kind!=='acompte').reduce((s,p)=>s+p.amount,0),solLast=pays.filter(p=>p.kind!=='acompte').slice(-1)[0];
  const pill=(ok,txt,w)=>`<span class="doc-pill ${ok?'':w?'w':'f'}">${txt}</span>`;
  const sched=`<div class="doc-sec"><p class="doc-lb">Échéancier</p><table class="doc-sch"><tbody>
   <tr><td><b>Acompte · 30 %</b><small>${dep?`Réglé le ${fmtD(dep.at.slice(0,10))}${dep.method?', '+esc(dep.method.toLowerCase()):''}`:'À la signature du devis'}</small></td><td class="n">${NB(depAmt)}</td><td class="n">${dep?pill(1,'Réglé'):pill(0,'À régler',!!t.signed)}</td></tr>
   <tr><td><b>Solde · ${total?Math.round(solAmt/total*100):70} %</b><small>${solPaid>=solAmt&&solLast?`Réglé le ${fmtD(solLast.at.slice(0,10))}${solLast.method?', '+esc(solLast.method.toLowerCase()):''}`:`Au plus tard le ${fmtD(dueDate(t))}, 30 jours avant le départ`}</small></td><td class="n">${NB(solAmt)}</td><td class="n">${solPaid>=solAmt&&solAmt>0?pill(1,'Réglé'):solPaid>0?pill(0,`Reste ${NB(solAmt-solPaid)}`,1):pill(0,dep?'À régler':'À venir',!!dep)}</td></tr></tbody></table></div>`;
  const rest=Math.max(0,total-paidAmt);
  const sum=`<div class="doc-sum"><div>${ins.length?`<p><span>Sous-total des prestations</span><span>${NB(sub)}</span></p>${ins.map(l=>`<p><span>Assurance annulation</span><span>${NB(l[2]*l[3])}</span></p>`).join('')}`:''}
   <p class="tot"><span>Total TTC</span><span>${NB(total)}</span></p><p class="ttc"><span>${pax} voyageur${pax>1?'s':''} · soit ${NB(Math.round(total/Math.max(1,pax)))} par personne</span></p>
   ${kind==='facture'?`${paidAmt?`<p><span>Déjà réglé</span><span>− ${NB(paidAmt)}</span></p>`:''}${rest>0?`<p class="due"><span>Reste à régler avant le ${fmtD(dueDate(t))}</span><span>${NB(rest)}</span></p>`:`<p class="ok"><span>Facture acquittée</span><span>${NB(0)}</span></p>`}`:''}</div></div>`;
  const sig=kind==='devis'?(t.signed?`<div class="doc-sig"><div><p class="doc-lb">Bon pour accord</p><div class="ink">${okSig(t.signed.img)?`<img src="${t.signed.img}" alt="Signature de ${esc(t.signed.name)}">`:`<b>${esc(t.signed.name)}</b>`}</div><small>Signé électroniquement par ${esc(t.signed.name)}<br>le ${fmtDL(t.signed.at.slice(0,10))} à ${hm(t.signed.at)}</small></div><div><p class="doc-lb">Pour l'agence</p><div class="ink"><b>${esc(adv.n)}</b></div><small>A Golfing Experience<br>Dossier ${esc(t.id)}</small></div></div>`
   :`<div class="doc-sig"><div class="wait"><p class="doc-lb">Bon pour accord</p><div class="ink"><b>Signature en ligne, depuis votre espace client</b></div><small>Offre valable jusqu'au ${fmtD(valid)}, sous réserve de disponibilité</small></div><div><p class="doc-lb">Pour l'agence</p><div class="ink"><b>${esc(adv.n)}</b></div><small>A Golfing Experience<br>Dossier ${esc(t.id)}</small></div></div>`):'';
  const cond=`<div class="doc-sec"><p class="doc-lb">Conditions</p><ul class="doc-cd"><li>Acompte de 30 % à la signature, solde 30 jours avant le départ.</li><li>Les heures de départ sont confirmées à réception de l'acompte.</li><li>Prix calculés pour ${pax} voyageur${pax>1?'s':''} ; un changement de participants peut les modifier.</li><li>Conditions particulières de vente remises avec ce document.</li></ul></div>`;
  return top+photo+party+`<div class="doc-sec"><table class="doc-t"><thead><tr><th>Désignation</th><th class="n h">Qté</th><th class="n h">Prix unitaire</th><th class="n">Montant</th></tr></thead><tbody>${rows}</tbody></table></div>`+sum+sched+sig+cond+legal;
};
window.AGE=API;
})();

/* ---------- emails aux couleurs de la marque ---------- */
(function(){
const A=window.AGE,{esc,eur,fmtD,fmtDL}=A.util;
A.emailHTML=(e,base='')=>{
  const c=A.client(e.clientId)||{first:'',last:'',email:''},t=e.tripId?A.trip(e.tripId):null,M=A.MAILS[e.kind]||['Message',''];
  const img=t?t.img:'couple',D=t?A.DEST[t.dest]||{n:''}:null,adv=(t&&A.TEAM.find(x=>x.id===t.advisor))||A.TEAM.find(x=>x.id==='stephane')||A.TEAM[0];
  const NB=n=>eur(n).replace(/\s€$/,' €');
  const title=esc(M[0]).replace(/([A-Za-zÀ-ÖØ-öø-ÿ]+)(\s*[!?.]?)$/,'<em>$1</em>$2');
  const cta={bienvenue:c.confirmed?'Ouvrir mon espace':'Confirmer mon adresse',devis:'Voir et signer mon devis',signe:'Régler l\'acompte',acompte:'Voir mon voyage',relance:'Régler le solde',solde:'Ouvrir mon carnet',carnet:'Ouvrir mon carnet',demande:'Suivre ma demande',avis:'Donner mon avis'}[e.kind]||'Ouvrir mon espace';
  const k=t?{devis:`Devis ${t.id.replace('AGE','DV')}`,signe:`Devis ${t.id.replace('AGE','DV')}`,acompte:`Facture ${t.id.replace('AGE','FA')}`,solde:`Facture ${t.id.replace('AGE','FA')}`,relance:`Dossier ${t.id}`,carnet:`Carnet ${t.id}`}[e.kind]||`Dossier ${t.id}`:'Votre compte';
  let box='';
  if(t){const end=A.util.iso(A.util.addDays(A.util.parse(t.start),t.nights)),pax=t.pax.g+(t.pax.n||0),dep=Math.round(t.total*.3);
    const amt=e.kind==='acompte'?['Acompte réglé',NB((t.payments.find(p=>p.kind==='acompte')||{}).amount||dep),'30 % du voyage']:e.kind==='solde'?['Solde réglé',NB(Math.max(0,t.total-((t.payments.find(p=>p.kind==='acompte')||{}).amount||dep))),'Voyage entièrement réglé']:e.kind==='relance'?['Reste à régler',NB(Math.max(0,t.total-A.paid(t))),'Avant le '+fmtD(A.dueDate(t))]:e.kind==='signe'?['Acompte à régler',NB(dep),'30 % à la signature']:['Montant du voyage',NB(t.total),`soit ${NB(Math.round(t.total/Math.max(1,pax)))} par personne`];
    box=`<table class="em-box" role="presentation"><tr><td><small>Voyage</small><b>${esc(t.hotel)}</b>${esc(D.n)} · ${t.nights} nuits</td><td><small>Dates</small><b>${fmtD(t.start)}</b>au ${fmtD(end)}</td></tr>
     <tr><td><small>Voyageurs</small><b>${t.pax.g} golfeur${t.pax.g>1?'s':''}</b>${t.pax.n?`et ${t.pax.n} accompagnant${t.pax.n>1?'s':''}`:'Chambre '+(t.room==='single'?'individuelle':'double ou twin')}</td><td><small>${amt[0]}</small><b class="em-n">${amt[1]}</b>${amt[2]}</td></tr></table>`;
    if(e.kind==='acompte')box+=`<table class="em-sch" role="presentation"><tr><td><i class="ok"></i>Acompte de 30 %</td><td>Réglé</td></tr><tr><td><i></i>Solde de ${NB(Math.max(0,t.total-dep))}</td><td>avant le ${fmtD(A.dueDate(t))}</td></tr></table>`;
    if(e.kind==='carnet'){const g=t.days.find(d=>d.tee);if(g)box+=`<table class="em-sch" role="presentation"><tr><td><i class="ok"></i>Premier départ : ${esc(g.t.replace(/, puis départ$/,''))}</td><td>${fmtD(g.d)} · ${esc(g.tee)}</td></tr></table>`}
  }else box=`<table class="em-box" role="presentation"><tr><td><small>Votre identifiant</small><b>${esc(c.email)}</b>Espace client A Golfing Experience</td></tr></table>`;
  return `<div class="em"><div class="em-top"><img src="${base}img/logo-w.png" alt="A Golfing Experience"></div>
  <div class="em-ph"><img src="${base}img/${esc(img)}.webp" alt="">${t?`<span>${esc(t.hotel)} · ${esc(D.n)}</span>`:''}</div>
  <div class="em-bd"><p class="em-k">${esc(k)}</p><h2>${title}</h2><p>Bonjour ${esc(c.first)},</p><p>${esc(M[1])}</p>${box}
  <p class="em-c"><a class="em-btn" data-cta="${e.kind}" href="#espace">${cta}</a></p>
  <table class="em-sig" role="presentation"><tr><td class="mo"><span>${esc(adv.n[0])}</span></td><td>À très vite sur les fairways,<br><b>${esc(adv.n)}</b><br><small>A Golfing Experience · 04 78 39 48 20</small></td></tr></table></div>
  <div class="em-ft"><img src="${base}img/logo.png" alt=""><p><b>A Golfing Experience SARL</b> · Lyon · SIREN 523 557 221<br>Vous recevez cet email parce que vous avez un compte sur agolfingexperience.com.</p></div></div>`;
};
const EM_CSS=`.em{max-width:600px;margin:0 auto;background:#fff;font:15px/1.65 Lato,Helvetica,Arial,sans-serif;color:#0a1b3f;border-radius:6px;overflow:hidden;box-shadow:0 1px 2px rgba(2,26,71,.06),0 24px 60px -34px rgba(2,26,71,.45);text-align:left}
.em-top{background:#042662;padding:26px 22px 24px;text-align:center;border-bottom:1px solid rgba(255,255,255,.12)}.em-top img{width:150px;height:auto;display:inline-block}
.em-ph{position:relative;height:210px;overflow:hidden;background:#042662}.em-ph img{width:100%;height:100%;object-fit:cover;display:block}
.em-ph span{position:absolute;left:0;right:0;bottom:0;padding:26px 40px 14px;background:linear-gradient(transparent,rgba(2,26,71,.75));color:#fff;font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase}
.em-bd{padding:38px 40px 34px}
.em-k{display:flex;align-items:center;gap:10px;font-size:10.5px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#1652a8;margin:0}.em-k::before{content:"";width:18px;height:1px;background:currentColor}
.em h2{font:400 32px/1.1 Taviraj,Georgia,serif;color:#042662;margin:12px 0 22px;letter-spacing:-.015em}.em h2 em{font-style:italic;font-weight:300}
.em-bd>p{margin:0 0 12px;color:#2a3757}
.em-box{width:100%;border-collapse:collapse;margin:24px 0 8px;border-top:1px solid #042662}
.em-box td{width:50%;padding:14px 16px 14px 0;font-size:13px;color:#5d6b88;vertical-align:top;border-bottom:1px solid #e3e8f1}
.em-box small{display:block;font-size:10px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#5d6b88;margin-bottom:2px}.em-box b{display:block;color:#042662;font-size:15px}
.em-n{font:400 22px/1.2 Taviraj,Georgia,serif!important;font-variant-numeric:tabular-nums lining-nums}
.em-sch{width:100%;border-collapse:collapse;margin:6px 0 0}.em-sch td{padding:10px 0;font-size:13px;color:#2a3757;border-bottom:1px solid #eef2f8}.em-sch td:last-child{text-align:right;color:#5d6b88;white-space:nowrap}
.em-sch i{display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid #1652a8;margin-right:10px;vertical-align:1px}.em-sch i.ok{background:#1652a8}
.em-c{margin:28px 0 30px!important}
.em-btn{display:inline-block;background:#042662;color:#fff!important;text-decoration:none;font-weight:700;font-size:14.5px;letter-spacing:.02em;padding:16px 30px;border-radius:99px}
.em-sig{border-collapse:collapse;border-top:1px solid #e3e8f1;width:100%}.em-sig td{padding:20px 0 0;font-size:14px;color:#5d6b88;vertical-align:middle;line-height:1.5}
.em-sig b{font:italic 300 22px Taviraj,Georgia,serif;color:#042662}.em-sig small{font-size:12px}
.em-sig .mo{width:62px}.em-sig .mo span{display:block;width:48px;height:48px;border-radius:50%;border:1px solid #9fb3d6;box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 40px #eef2f8;text-align:center;font:italic 300 24px/46px Taviraj,Georgia,serif;color:#042662}
.em-ft{background:#f4f6fa;padding:22px 40px 24px;text-align:center;font-size:11.5px;line-height:1.7;color:#7b88a3}.em-ft img{width:96px;height:auto;display:inline-block;margin-bottom:8px}.em-ft p{margin:0}.em-ft b{color:#042662}
@media (max-width:520px){.em-bd{padding:28px 22px 26px}.em h2{font-size:28px}.em-ph{height:170px}.em-ph span{padding:20px 22px 12px}.em-box td{display:block;width:auto}.em-ft{padding:20px 22px}}`;
const inj=A.injectDocCSS;A.injectDocCSS=()=>{inj();if(document.getElementById('em-css'))return;const s=document.createElement('style');s.id='em-css';s.textContent=EM_CSS;document.head.appendChild(s)};
A.confirm=cid=>{const c=A.client(cid);c.confirmed=new Date().toISOString();A.logAct(`${c.first} ${c.last} a confirmé son adresse email`,'compte');A.save()};
})();
