// GÉNÉRÉ par mcp/build-core.mjs depuis assets/store.js — ne pas modifier à la main.
// deno-lint-ignore-file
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

export { DEST, OFFERS, TEAM, STATUS, SL, OPTS, quote, buildDays, seed, iso, parse, addDays, today, eur, fmtD, uid };
