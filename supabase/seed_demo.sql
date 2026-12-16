begin;
delete from age_activity; delete from age_emails; delete from age_messages; delete from age_payments; delete from age_trip_lines; delete from age_trips; delete from age_offers; delete from age_clients;
insert into age_clients (id,first,last,email,phone,city,idx,is_group,confirmed,since) values
('c1','Claire','Martin','claire.martin@exemple.fr','06 12 48 90 31','Lyon','18,4',false,true,'2025-10-22T10:03:00.000Z'),
('c2','Julien','Roche','j.roche@exemple.fr','06 70 22 15 84','Annecy','12,0',false,true,'2026-12-07T10:30:00.000Z'),
('c3','Isabelle','Bernard','isabelle.bernard@exemple.fr','06 45 31 77 02','Paris','22,1',false,true,'2025-01-15T10:10:00.000Z'),
('c4','Golf Club','des Monts d''Or','secretariat@exemple-golfclub.fr','04 72 00 00 00','Lyon','',true,true,'2026-12-15T10:13:00.000Z'),
('c5','Thomas','Leroy','thomas.leroy@exemple.fr','07 81 64 20 95','Grenoble','8,7',false,true,'2026-11-16T10:04:00.000Z'),
('c6','Anne','Moreau','anne.moreau@exemple.fr','06 33 90 12 58','Bordeaux','15,2',false,true,'2023-12-12T10:15:00.000Z'),
('c7','Marc','Dupuis','marc.dupuis@exemple.fr','06 21 56 43 87','Dijon','24,0',false,true,'2026-02-19T10:21:00.000Z');

insert into age_offers (id,name,place,dest,price,nights,golf,board,img,cat,tag,until,published) values
('o1','Penina Resort','Algarve','algarve',745,7,'7 green fees','Logement et petit-déjeuner','penina','soleil','Soleil d''hiver','2027-02-18',true),
('o2','The Bay Club at Anahita','Île Maurice','maurice',2230,7,'Golf illimité','Demi-pension, vols inclus','anahita','monde','Vols inclus','2027-02-05',true),
('o3','K Club','Kildare, Irlande','irlande',1905,7,'5 green fees','Logement et petit-déjeuner','kclub','links','Parcours de Ryder Cup','2027-04-29',true),
('o4','W Costa Navarino','Messénie, Grèce','grece',2095,7,'5 green fees','Logement et petit-déjeuner','wnavarino','douceur','Nouveauté','2027-10-30',true),
('o5','PickAlbatros Hôtel du Golf','Marrakech','maroc',1370,7,'5 green fees','All inclusive','albatros','soleil','Tout compris','2027-01-31',true),
('o6','Barrière L''Hôtel du Golf','Deauville','normandie',495,3,'3 green fees','Logement et petit-déjeuner','deauville','weekend','Week-end','2027-04-29',true),
('o7','QC Termegarda','Lac de Garde, Italie','garde',1125,7,'7 green fees','Logement et petit-déjeuner','termegarda','douceur','Golf et spa','2027-03-25',true),
('o8','Constance Belle Mare Plage','Île Maurice','maurice',2375,7,'Golf illimité','Demi-pension, vols inclus','constance','monde','Vols inclus','2027-06-06',true),
('o9','Druids Glen','Wicklow, Irlande','irlande',1345,7,'5 green fees','Logement et petit-déjeuner','druids','links','Irlande','2027-05-31',true),
('o10','The Westin Costa Navarino','Messénie, Grèce','grece',1825,7,'5 green fees','Logement et petit-déjeuner','navarino','douceur','Bord de mer','2027-03-24',true);

insert into age_trips (id,client_id,dest,hotel,img,offer_id,start,nights,tours,std,pax,room,board,base_pp,opts,days,total,status,advisor,signed,callback,created) values
('AGE-27-0142','c1','algarve','Penina Resort','penina','o1','2027-01-31',7,5,'5','{"g":2,"n":0}'::jsonb,'double','Logement et petit-déjeuner',745,'{"transfer":1,"cart":1,"insurance":1}'::jsonb,'[{"d":"2027-01-31","t":"Arrivée, accueil et installation","g":0},{"d":"2027-02-01","t":"Penina Championship","g":1,"tee":"08:40"},{"d":"2027-02-02","t":"Monte Rei North","g":1,"tee":"09:12"},{"d":"2027-02-03","t":"Déjeuner de poisson grillé à Alvor, puis spa","g":0},{"d":"2027-02-04","t":"Palmares","g":1,"tee":"10:04"},{"d":"2027-02-05","t":"Quinta do Lago South","g":1,"tee":"08:56"},{"d":"2027-02-06","t":"Vale do Lobo Royal","g":1,"tee":"09:30"},{"d":"2027-02-07","t":"Petit-déjeuner, transfert et retour","g":0}]'::jsonb,1860,'acompte','stephane','{"at":"2026-11-23T10:28:00.000Z","name":"Claire Martin"}'::jsonb,null,'2026-11-22T10:33:00.000Z'),
('AGE-27-0151','c2','maurice','The Bay Club at Anahita','anahita','o2','2027-03-04',7,5,'5','{"g":2,"n":0}'::jsonb,'double','Demi-pension, vols inclus',2230,'{"transfer":1,"insurance":1}'::jsonb,'[{"d":"2027-03-04","t":"Vol, accueil à l''aéroport et transfert","g":0},{"d":"2027-03-05","t":"Anahita, parcours Ernie Els","g":1,"tee":"08:40"},{"d":"2027-03-06","t":"Île aux Cerfs","g":1,"tee":"09:12"},{"d":"2027-03-07","t":"Catamaran sur le lagon et déjeuner les pieds dans l''eau","g":0},{"d":"2027-03-08","t":"Constance Legend","g":1,"tee":"10:04"},{"d":"2027-03-09","t":"Constance Links","g":1,"tee":"08:56"},{"d":"2027-03-10","t":"Heritage Le Château","g":1,"tee":"09:30"},{"d":"2027-03-11","t":"Petit-déjeuner, transfert et retour","g":0}]'::jsonb,4755,'devis','sophie',null,null,'2026-12-14T15:11:00.000Z'),
('AGE-27-0128','c3','grece','W Costa Navarino','wnavarino','o4','2027-01-04',7,5,'5','{"g":2,"n":1}'::jsonb,'double','Logement et petit-déjeuner',2095,'{"transfer":1,"cart":1,"insurance":1}'::jsonb,'[{"d":"2027-01-04","t":"Arrivée, accueil et installation","g":0},{"d":"2027-01-05","t":"The Dunes Course","g":1,"tee":"08:40"},{"d":"2027-01-06","t":"The Bay Course","g":1,"tee":"09:12"},{"d":"2027-01-07","t":"Baie de Voïdokilia et dîner de taverne à Pylos","g":0},{"d":"2027-01-08","t":"International Olympic Academy","g":1,"tee":"10:04"},{"d":"2027-01-09","t":"Navarino Hills","g":1,"tee":"08:56"},{"d":"2027-01-10","t":"The Dunes Course","g":1,"tee":"09:30"},{"d":"2027-01-11","t":"Petit-déjeuner, transfert et retour","g":0}]'::jsonb,6307,'solde','stephane','{"at":"2026-10-17T10:45:00.000Z","name":"Isabelle Bernard"}'::jsonb,null,'2026-10-16T10:23:00.000Z'),
('AGE-27-0156','c4','irlande','K Club','kclub','o3','2027-04-15',4,3,'5','{"g":16,"n":0}'::jsonb,'double','Logement et petit-déjeuner',1905,'{"transfer":1}'::jsonb,'[{"d":"2027-04-15","t":"Arrivée, accueil et installation","g":0},{"d":"2027-04-16","t":"K Club, Palmer North","g":1,"tee":"08:40"},{"d":"2027-04-17","t":"Druids Glen","g":1,"tee":"09:12"},{"d":"2027-04-18","t":"Portmarnock Links","g":1,"tee":"10:04"},{"d":"2027-04-19","t":"Petit-déjeuner, transfert et retour","g":0}]'::jsonb,21760,'demande','steve',null,'{"at":"2026-12-16T09:28:00.000Z","slot":"Demain matin"}'::jsonb,'2026-12-16T09:35:00.000Z'),
('AGE-27-0149','c5','maroc','PickAlbatros Hôtel du Golf','albatros','o5','2027-01-18',7,5,'5','{"g":2,"n":0}'::jsonb,'double','All inclusive',1370,'{"transfer":1}'::jsonb,'[{"d":"2027-01-18","t":"Arrivée, accueil et installation","g":0},{"d":"2027-01-19","t":"Royal Palm","g":1,"tee":"08:40"},{"d":"2027-01-20","t":"Assoufid","g":1,"tee":"09:12"},{"d":"2027-01-21","t":"Médina, souks et dîner sur une terrasse face à l''Atlas","g":0},{"d":"2027-01-22","t":"Samanah","g":1,"tee":"10:04"},{"d":"2027-01-23","t":"Al Maaden","g":1,"tee":"08:56"},{"d":"2027-01-24","t":"Amelkis","g":1,"tee":"09:30"},{"d":"2027-01-25","t":"Petit-déjeuner, transfert et retour","g":0}]'::jsonb,2830,'signe','christie','{"at":"2026-12-12T10:55:00.000Z","name":"Thomas Leroy"}'::jsonb,null,'2026-12-11T10:25:00.000Z'),
('AGE-27-0137','c6','garde','QC Termegarda','termegarda','o7','2027-03-18',7,6,'5','{"g":1,"n":1}'::jsonb,'double','Logement et petit-déjeuner',1125,'{"transfer":1,"insurance":1}'::jsonb,'[{"d":"2027-03-18","t":"Arrivée, accueil et installation","g":0},{"d":"2027-03-19","t":"Arzaga Jack Nicklaus","g":1,"tee":"08:40"},{"d":"2027-03-20","t":"Chervò","g":1,"tee":"09:12"},{"d":"2027-03-21","t":"Gardagolf","g":1,"tee":"10:04"},{"d":"2027-03-22","t":"Arzaga Gary Player","g":1,"tee":"08:56"},{"d":"2027-03-23","t":"Chervò San Vigilio","g":1,"tee":"09:30"},{"d":"2027-03-24","t":"Gardagolf","g":1,"tee":"10:20"},{"d":"2027-03-25","t":"Petit-déjeuner, transfert et retour","g":0}]'::jsonb,2200,'acompte','sophie','{"at":"2026-11-09T10:40:00.000Z","name":"Anne Moreau"}'::jsonb,null,'2026-11-08T10:51:00.000Z'),
('AGE-26-0098','c7','normandie','Barrière L''Hôtel du Golf','deauville','o6','2026-11-20',3,3,'5','{"g":2,"n":0}'::jsonb,'double','Logement et petit-déjeuner',716.1,'{}'::jsonb,'[{"d":"2026-11-20","t":"Arrivée, accueil et installation","g":0},{"d":"2026-11-21","t":"Golf Barrière Deauville","g":1,"tee":"08:40"},{"d":"2026-11-22","t":"Golf Barrière Saint-Julien","g":1,"tee":"09:12"},{"d":"2026-11-23","t":"Golf de l''Amirauté, puis départ","g":1,"tee":"10:04"}]'::jsonb,840,'termine','christie','{"at":"2026-09-28T10:18:00.000Z","name":"Marc Dupuis"}'::jsonb,null,'2026-09-27T10:20:00.000Z'),
('AGE-27-0153','c1','irlande','Druids Glen','druids','o9','2027-07-14',7,5,'5','{"g":4,"n":0}'::jsonb,'double','Logement et petit-déjeuner',1345,'{"transfer":1,"cart":1}'::jsonb,'[{"d":"2027-07-14","t":"Arrivée, accueil et installation","g":0},{"d":"2027-07-15","t":"K Club, Palmer North","g":1,"tee":"08:40"},{"d":"2027-07-16","t":"Druids Glen","g":1,"tee":"09:12"},{"d":"2027-07-17","t":"Visite d''une distillerie et soirée dans un pub de Dublin","g":0},{"d":"2027-07-18","t":"Portmarnock Links","g":1,"tee":"10:04"},{"d":"2027-07-19","t":"K Club, Palmer South","g":1,"tee":"08:56"},{"d":"2027-07-20","t":"The European Club","g":1,"tee":"09:30"},{"d":"2027-07-21","t":"Petit-déjeuner, transfert et retour","g":0}]'::jsonb,5960,'devis','stephane',null,null,'2026-12-15T17:39:00.000Z');

insert into age_payments (id,trip_id,kind,amount,method,at) values
('pt1duho','AGE-27-0142','acompte',558,'Carte bancaire','2026-11-23T10:26:00.000Z'),
('pndurkt','AGE-27-0128','acompte',1892,'Carte bancaire','2026-10-17T10:26:00.000Z'),
('ptexpvq','AGE-27-0128','solde',4415,'Virement','2026-12-04T10:44:00.000Z'),
('p4irnf7','AGE-27-0137','acompte',660,'Carte bancaire','2026-11-09T10:41:00.000Z'),
('p7obvh8','AGE-26-0098','acompte',252,'Carte bancaire','2026-09-28T10:32:00.000Z'),
('puvng0f','AGE-26-0098','solde',588,'Carte bancaire','2026-10-22T10:38:00.000Z');

insert into age_messages (trip_id,"from",who,text,at) values
('AGE-27-0142','agence','stephane','Bonjour Claire, vos départs sont confirmés à Penina et Monte Rei. Je vous ai pris les premiers créneaux du matin, comme vous me l''aviez demandé.','2026-11-26T11:56:00.000Z'),
('AGE-27-0142','client',null,'Parfait, merci Stéphane ! Est-ce qu''on peut ajouter un dîner à la Casa Velha le mardi ?','2026-11-27T18:14:00.000Z'),
('AGE-27-0142','agence','stephane','C''est réservé pour 20h30, table en terrasse. Je l''ai ajouté à votre programme.','2026-11-27T19:17:00.000Z'),
('AGE-27-0128','agence','stephane','Votre carnet de voyage est disponible dans votre espace. Bon voyage en Grèce !','2026-12-13T10:27:00.000Z'),
('AGE-27-0156','client',null,'Bonjour, nous sommes 16 joueurs du club et souhaitons organiser notre voyage annuel en Irlande au printemps, avec une petite compétition interne. Pouvez-vous nous faire une proposition ?','2026-12-16T09:15:00.000Z');

insert into age_emails (id,trip_id,client_id,kind,at) values
('e8l3eew','AGE-27-0142','c1','bienvenue','2026-11-22T09:05:00.000Z'),
('enx6d3v','AGE-27-0142','c1','devis','2026-11-22T09:52:00.000Z'),
('e4vy0v7','AGE-27-0142','c1','acompte','2026-11-23T09:10:00.000Z'),
('elv2csi','AGE-27-0151','c2','devis','2026-12-14T09:58:00.000Z'),
('euap11d','AGE-27-0128','c3','acompte','2026-10-17T09:50:00.000Z'),
('edx5m8n','AGE-27-0128','c3','solde','2026-12-04T09:44:00.000Z'),
('e0xsixa','AGE-27-0128','c3','carnet','2026-12-13T09:35:00.000Z'),
('edkjq4g','AGE-27-0149','c5','signe','2026-12-12T09:53:00.000Z'),
('eyd1yqg','AGE-27-0137','c6','acompte','2026-11-09T09:10:00.000Z'),
('exc3pv9','AGE-26-0098','c7','avis','2026-11-22T09:33:00.000Z'),
('e3df55y','AGE-27-0153','c1','devis','2026-12-15T09:21:00.000Z'),
('ejseaon','AGE-27-0156','c4','demande','2026-12-16T09:52:00.000Z');

insert into age_activity (trip_id,k,text,at) values
('AGE-27-0156','demande','Nouvelle demande de groupe : Golf Club des Monts d''Or, Irlande, 16 joueurs','2026-12-16T09:01:00.000Z'),
('AGE-27-0153','devis','Devis envoyé à Claire Martin pour Druids Glen','2026-12-15T17:11:00.000Z'),
('AGE-27-0151','devis','Devis envoyé à Julien Roche pour Anahita','2026-12-14T15:49:00.000Z'),
('AGE-27-0149','signe','Thomas Leroy a signé son devis PickAlbatros','2026-12-12T10:46:00.000Z');
commit;
