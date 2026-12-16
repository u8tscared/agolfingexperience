/* A Golfing Experience — socle commun du site, de l'espace client et de l'admin.
   Démo : les données vivent dans le navigateur (localStorage) et se synchronisent
   en direct entre les onglets. En production, ce fichier devient l'API (et le serveur MCP). */
(function(){
let MODE='demo';try{MODE=localStorage.getItem('age.mode')||'demo'}catch(e){}
const K=MODE==='live'?'age.platform.live':'age.platform.v2';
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
const OFFERS=[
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
const TEAM=[{id:'stephane',n:'Stéphane',r:'Conseiller voyages, Lyon',c:'#1652a8'},{id:'sophie',n:'Sophie',r:'Conseillère voyages, Angleterre',c:'#0a7a6a'},{id:'christie',n:'Christie',r:'Réservations',c:'#b0526a'},{id:'steve',n:'Steve',r:'Groupes et entreprises',c:'#8a6a1f'}];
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
  const activity=[{at:t(0,9),text:'Nouvelle demande de groupe : Golf Club des Monts d\'Or, Irlande, 16 joueurs',k:'demande',tripId:dg.id},{at:t(-1,17),text:'Devis envoyé à Claire Martin pour Druids Glen',k:'devis',tripId:h.id},{at:t(-2,15),text:'Devis envoyé à Julien Roche pour Anahita',k:'devis',tripId:b.id},{at:t(-4),text:'Thomas Leroy a signé son devis PickAlbatros',k:'signe',tripId:e.id}];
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
const log=(text,k,tripId)=>{st().activity.unshift({at:nowISO(),text,k,tripId});st().activity=st().activity.slice(0,80)};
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
  updateOffer(id,patch){Object.assign(st().offers.find(o=>o.id===id),patch);save()},
  reset(){mem=MODE==='live'?blank():seed();save()},
  mode:()=>MODE,
  setMode(m){try{localStorage.setItem('age.mode',m)}catch(e){}try{bc&&bc.postMessage('mode')}catch(e){}location.reload()},
  logAct:log,save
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
.doc{background:#fff;color:#0a1b3f;font:14px/1.5 Lato,Helvetica,Arial,sans-serif;max-width:820px;margin:0 auto;border-radius:18px;overflow:hidden;box-shadow:0 30px 80px -40px rgba(2,26,71,.45)}
.doc-hd{background:#042662;color:#fff;padding:28px 34px;display:flex;justify-content:space-between;align-items:flex-start;gap:20px;flex-wrap:wrap}
.doc-hd img{width:170px;height:auto}
.doc-hd .k{text-align:right}.doc-hd .k b{display:block;font:300 34px/1 Taviraj,Georgia,serif;letter-spacing:-.01em}.doc-hd .k span{font-size:12.5px;color:#b9c9ea}
.doc-ph{position:relative;height:170px;overflow:hidden}.doc-ph img{width:100%;height:100%;object-fit:cover;display:block}
.doc-ph div{position:absolute;inset:auto 0 0;padding:16px 34px;color:#fff;background:linear-gradient(transparent,rgba(2,26,71,.85));font:400 26px/1.1 Taviraj,Georgia,serif}
.doc-bd{padding:28px 34px 34px}
.doc-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:16px 24px;padding-bottom:22px;border-bottom:1px solid #dbe2ee}
.doc-meta small,.doc-tot small{display:block;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#5d6b88;margin-bottom:3px}
.doc-meta b{font-weight:700}
.doc-t{width:100%;border-collapse:collapse;margin-top:18px}
.doc-t th{text-align:left;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#5d6b88;font-weight:700;padding:8px 0;border-bottom:1px solid #dbe2ee}
.doc-t td{padding:12px 0;border-bottom:1px solid #eef2f8;vertical-align:top}
.doc-t td small{display:block;color:#5d6b88;font-size:12.5px}
.doc-t .n{text-align:right;white-space:nowrap;padding-left:14px}
.doc-tot{display:flex;justify-content:flex-end;margin-top:18px}
.doc-tot div{min-width:270px;background:#eef2f8;border-radius:14px;padding:16px 18px}
.doc-tot p{display:flex;justify-content:space-between;gap:20px;margin:4px 0}
.doc-tot p.big{font:400 26px/1.2 Taviraj,Georgia,serif;color:#042662;border-top:1px solid #dbe2ee;padding-top:10px;margin-top:10px}
.doc-st{display:inline-flex;align-items:center;gap:8px;margin-top:22px;padding:8px 14px;border-radius:99px;font-weight:700;font-size:13px;background:#e6f5ee;color:#0b6b48}
.doc-st.w{background:#fff4dc;color:#7a5200}
.doc-sig{margin-top:18px;font:italic 300 26px Taviraj,Georgia,serif;color:#042662}
.doc-days{list-style:none;padding:0;margin:16px 0 0}
.doc-days li{display:grid;grid-template-columns:110px 1fr auto;gap:12px;padding:11px 0;border-bottom:1px solid #eef2f8}
.doc-days li b{font-size:12.5px;color:#5d6b88;font-weight:700}.doc-days li i{font-style:normal;font-weight:700;color:#1652a8}
.doc-ft{padding:18px 34px;background:#eef2f8;font-size:12px;color:#5d6b88;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
@media (max-width:600px){.doc-hd,.doc-bd,.doc-ft{padding-left:20px;padding-right:20px}.doc-ph div{padding:14px 20px;font-size:22px}.doc-hd img{width:140px}.doc-hd .k b{font-size:28px}.doc-tot div{min-width:0;width:100%}.doc-days li{grid-template-columns:1fr auto}.doc-days li b{grid-column:1/-1}.doc-t th:nth-child(2),.doc-t td:nth-child(2){display:none}}
`;
API.injectDocCSS=()=>{if(document.getElementById('doc-css'))return;const s=document.createElement('style');s.id='doc-css';s.textContent=DOC_CSS;document.head.appendChild(s)};
API.doc=(t,kind,base='')=>{
  const c=client(t.clientId),D=DEST[t.dest],q=t.invoiceLines?(()=>{const tot=t.invoiceLines.reduce((a,l)=>a+l[2]*l[3],0);return{lines:t.invoiceLines,total:tot,deposit:Math.round(tot*.3)}})():quote(t),end=iso(addDays(parse(t.start),t.nights)),adv=TEAM.find(x=>x.id===t.advisor);
  const title={devis:'Devis',facture:'Facture',carnet:'Carnet de voyage'}[kind];
  const num=kind==='facture'?t.id.replace('AGE','FA'):kind==='devis'?t.id.replace('AGE','DV'):t.id;
  const head=`<div class="doc"><div class="doc-hd"><img src="${base}img/logo-w.png" alt="A Golfing Experience"><div class="k"><b>${title}</b><span>N° ${esc(num)} · ${fmtD(t.created.slice(0,10))}</span></div></div>
   <div class="doc-ph"><img src="${base}img/${t.img}.webp" alt=""><div>${esc(t.hotel)}, ${esc(D.n)}</div></div><div class="doc-bd">
   <div class="doc-meta"><div><small>Client</small><b>${esc(c.first)} ${esc(c.last)}</b><br>${esc(c.email)}</div><div><small>Dates</small><b>${fmtD(t.start)}</b><br>au ${fmtD(end)}</div><div><small>Voyageurs</small><b>${t.pax.g} golfeur${t.pax.g>1?'s':''}</b>${t.pax.n?`<br>${t.pax.n} accompagnant${t.pax.n>1?'s':''}`:''}</div><div><small>Conseiller</small><b>${adv.n}</b><br>04 78 39 48 20</div></div>`;
  let body='';
  if(kind==='carnet'){
    body=`<ul class="doc-days">${t.days.map(d=>`<li><b>${fmtDS(d.d)}</b><span>${esc(d.t)}</span>${d.tee?`<i>Départ ${d.tee}</i>`:'<span></span>'}</li>`).join('')}</ul>
    <div class="doc-tot" style="justify-content:flex-start"><div><small>Sur place</small><p>Accueil ${D.airport?'à l\'aéroport de '+D.airport:'à l\'hôtel'}</p><p>Assistance 7j/7 : 04 78 39 48 20</p></div></div>`;
  }else{
    const rows=q.lines.map(l=>`<tr><td>${esc(l[0])}${l[1]?`<small>${esc(l[1])}</small>`:''}</td><td class="n">${l[2]} × ${eur(l[3])}</td><td class="n">${eur(l[2]*l[3])}</td></tr>`).join('');
    const p=paid(t);
    const pays=kind==='facture'?t.payments.map(x=>`<p><span>${x.kind==='acompte'?'Acompte':'Solde'} du ${fmtD(x.at.slice(0,10))}</span><span>− ${eur(x.amount)}</span></p>`).join(''):`<p><span>Acompte à la signature (30 %)</span><span>${eur(q.deposit)}</span></p><p><span>Solde avant le ${fmtD(dueDate(t))}</span><span>${eur(q.total-q.deposit)}</span></p>`;
    body=`<table class="doc-t"><thead><tr><th>Prestation</th><th class="n">Quantité</th><th class="n">Montant</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="doc-tot"><div><p class="big"><span>Total TTC</span><span>${eur(q.total)}</span></p>${pays}${kind==='facture'?`<p style="font-weight:700"><span>Reste à régler</span><span>${eur(q.total-p)}</span></p>`:''}</div></div>
    ${kind==='devis'?(t.signed?`<div class="doc-st">✓ Signé en ligne le ${fmtD(t.signed.at.slice(0,10))} par ${esc(t.signed.name)}</div><div class="doc-sig">${esc(t.signed.name)}</div>`:`<div class="doc-st w">En attente de signature · valable 7 jours</div>`):(q.total-p<=0?`<div class="doc-st">✓ Facture acquittée</div>`:`<div class="doc-st w">Solde de ${eur(q.total-p)} à régler avant le ${fmtD(dueDate(t))}</div>`)}`;
  }
  return head+body+`</div><div class="doc-ft"><span>A Golfing Experience · Lyon et Buckinghamshire · agolfingexperience.com</span><span>TVA sur la marge, régime des agences de voyages · Garantie financière et assurance RCP</span></div></div>`;
};
window.AGE=API;
})();

/* ---------- emails aux couleurs de la marque ---------- */
(function(){
const A=window.AGE,{esc,eur,fmtD,fmtDL}=A.util;
A.emailHTML=(e,base='')=>{
  const c=A.client(e.clientId)||{first:'',last:'',email:''},t=e.tripId?A.trip(e.tripId):null,M=A.MAILS[e.kind]||['Message',''];
  const img=t?t.img:'hero',D=t?A.DEST[t.dest]:null;
  const cta={bienvenue:c.confirmed?'Ouvrir mon espace':'Confirmer mon adresse',devis:'Voir et signer mon devis',signe:'Régler l\'acompte',acompte:'Voir mon voyage',relance:'Régler le solde',solde:'Ouvrir mon carnet',carnet:'Ouvrir mon carnet',demande:'Suivre ma demande',avis:'Donner mon avis'}[e.kind]||'Ouvrir mon espace';
  const box=t?`<table class="em-box"><tr><td><small>Votre voyage</small><b>${esc(t.hotel)}</b>${esc(D.n)} · ${t.nights} nuits</td><td><small>Départ</small><b>${fmtD(t.start)}</b>${t.pax.g+(t.pax.n||0)} voyageur${t.pax.g+(t.pax.n||0)>1?'s':''}</td><td><small>${e.kind==='acompte'||e.kind==='solde'?'Réglé':'Montant'}</small><b>${eur(e.kind==='acompte'?Math.round(t.total*.3):e.kind==='solde'?t.total-Math.round(t.total*.3):t.total)}</b>${e.kind==='acompte'?'acompte de 30 %':'TTC'}</td></tr></table>`:`<table class="em-box"><tr><td><small>Votre identifiant</small><b>${esc(c.email)}</b>Espace client A Golfing Experience</td></tr></table>`;
  return `<div class="em"><div class="em-top"><img src="${base}img/logo-w.png" alt="A Golfing Experience"></div>
  <div class="em-ph"><img src="${base}img/${img}.webp" alt=""></div>
  <div class="em-bd"><p class="em-k">— ${e.kind==='bienvenue'?'Votre compte':t?esc(t.id):''}</p><h2>${esc(M[0])}</h2><p>Bonjour ${esc(c.first)},</p><p>${esc(M[1])}</p>${box}
  <a class="em-btn" data-cta="${e.kind}" href="#espace">${cta}</a>
  <p class="em-sig">À très vite sur les fairways,<br><b>L'équipe A Golfing Experience</b></p></div>
  <div class="em-ft"><img src="${base}img/logo.png" alt=""><span>04 78 39 48 20 · Lyon et Buckinghamshire<br>Vous recevez cet email car vous avez un compte sur agolfingexperience.com</span></div></div>`;
};
const EM_CSS=`.em{max-width:600px;margin:0 auto;background:#fff;font:15px/1.6 Lato,Helvetica,Arial,sans-serif;color:#0a1b3f;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px -30px rgba(2,26,71,.4)}
.em-top{background:#042662;padding:22px;text-align:center}.em-top img{width:170px;height:auto;display:inline-block}
.em-ph{height:190px;overflow:hidden}.em-ph img{width:100%;height:100%;object-fit:cover;display:block}
.em-bd{padding:30px 34px}.em-k{font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#1652a8;margin:0}
.em h2{font:400 30px/1.1 Taviraj,Georgia,serif;color:#042662;margin:10px 0 18px;letter-spacing:-.01em}.em-bd>p{margin:0 0 12px}
.em-box{width:100%;border-collapse:collapse;background:#eef2f8;border-radius:12px;margin:20px 0}.em-box td{padding:14px 16px;font-size:13px;color:#5d6b88;vertical-align:top}
.em-box small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}.em-box b{display:block;color:#042662;font-size:15px}
.em-btn{display:inline-block;background:#042662;color:#fff!important;text-decoration:none;font-weight:700;padding:15px 28px;border-radius:99px;margin:6px 0 22px}
.em-sig{color:#5d6b88}.em-sig b{color:#0a1b3f}
.em-ft{background:#eef2f8;padding:18px 34px;display:flex;gap:16px;align-items:center;font-size:12px;color:#5d6b88}.em-ft img{width:110px;height:auto;flex:none}
@media (max-width:520px){.em-bd{padding:24px 20px}.em-box td{display:block}.em-ft{flex-direction:column;align-items:flex-start;padding:18px 20px}}`;
const inj=A.injectDocCSS;A.injectDocCSS=()=>{inj();if(document.getElementById('em-css'))return;const s=document.createElement('style');s.id='em-css';s.textContent=EM_CSS;document.head.appendChild(s)};
A.confirm=cid=>{const c=A.client(cid);c.confirmed=new Date().toISOString();A.logAct(`${c.first} ${c.last} a confirmé son adresse email`,'compte');A.save()};
})();
