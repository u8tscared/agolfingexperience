/* Carte du parcours (style « Carnet de parcours », choisi par Marceau le 17/12/2026).
   Tracé réel d'OpenStreetMap (licence ODbL), un fichier par offre : assets/maps/<offreId>.json
   Format : {course,wood,water,fairway,green,bunker,tee:[ "dx,dy dx,dy …" ], hole:[{r:n°,p:par,d:"dx,dy …"}], src}
   Coordonnées en mètres, x vers l'est, y vers le sud, chaque point relatif au précédent.
   Pars, distances et handicaps viennent de la carte de score de l'offre (pas de la carte OSM). */
(function(){
const IDS=new Set(['ap-cabanas','barcelo-montecastillo','camiral','casa-de-campo','dona-filipa','fairplay-golf-resort','hacienda-del-mar','il-picciolo-etna','kimpton-atlantico','la-cala-golf-spa','la-finca-golf-spa','lavida','mim-sotogrande','nau-morgado','o9','octant-praia-verde','sunday-resort-el-rompido','wine-books']);
const cache={},CSS=`.hmap{position:relative;margin:22px 0 6px;border-radius:24px;overflow:hidden;background:#f3efe2}
.hmap svg{display:block;width:100%;height:auto}.hmap .hz{cursor:pointer}.hmap .hz:focus{outline:none}.hmap .hz:focus-visible circle.lb{stroke:#1652a8;stroke-width:3}
.hmap .hmc{position:absolute;right:14px;top:14px;display:flex;gap:14px;align-items:baseline;padding:10px 16px;border-radius:16px;background:rgba(255,255,255,.88);backdrop-filter:blur(8px);color:#0a1b3f;font:400 13px/1.2 Lato,Helvetica,Arial,sans-serif}
.hmap .hmc b{font:400 26px/1 Taviraj,Georgia,serif;color:#042662}.hmap .hmc small{font-weight:700;font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#1652a8;margin-right:-6px}
.hmap .hmo{position:absolute;right:14px;bottom:10px;font:400 11px/1.3 Lato,Helvetica,Arial,sans-serif;color:#5d6b88;background:rgba(243,239,226,.8);padding:3px 8px;border-radius:8px}
.hmap .hmo a{color:inherit}
@media(max-width:640px){.hmap{border-radius:18px;margin:16px 0 4px}.hmap .hmc{right:8px;top:8px;padding:7px 11px;gap:10px;font-size:12px}.hmap .hmc b{font-size:20px}.hmap .hmo{font-size:10px;right:8px;bottom:6px}}`;
let st;function css(){if(st)return;st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st)}
const rd=s=>{let x=0,y=0;return String(s).split(' ').map(t=>{const [a,b]=t.split(',').map(Number);x+=a;y+=b;return [x,y]})};
function prep(D,narrow){const G={};['course','wood','water','fairway','green','bunker','tee'].forEach(k=>G[k]=(D[k]||[]).map(rd));
  const HO=(D.hole||[]).map(h=>({n:+h.r,par:+h.p,p:rd(h.d)})).filter(h=>h.n>0).sort((a,b)=>a.n-b.n);
  const all=[...(G.course.length?G.course:Object.values(G).flat()),...HO.map(h=>h.p)].flat();
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;all.forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)});
  const P=40;x0-=P;y0-=P;x1+=P;y1+=P;const tall=(y1-y0)>(x1-x0)*1.15,wide=(x1-x0)>(y1-y0)*1.15,rot=narrow?wide:tall;
  const R=rot?(narrow?([x,y])=>[y1-y,x-x0]:([x,y])=>[y-y0,x1-x]):([x,y])=>[x-x0,y-y0];
  return {G,HO,R,rot:rot?(narrow?'r':'l'):'',W:rot?y1-y0:x1-x0,H:rot?x1-x0:y1-y0,src:D.src||''}}
const f=v=>v.toFixed(1);
const sm=(pts,R)=>{const P=pts.map(R);if(P.length<3)return P.map((p,i)=>(i?'L':'M')+f(p[0])+' '+f(p[1])).join('')+'Z';let s='M'+f(P[0][0])+' '+f(P[0][1]);
  for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];s+=` Q${f(a[0])} ${f(a[1])} ${f((a[0]+b[0])/2)} ${f((a[1]+b[1])/2)}`}return s+` L${f(P[P.length-1][0])} ${f(P[P.length-1][1])}Z`};
function base(M,u){const {G,R,W,H}=M,F=(a,fill,stroke,sw,ex='')=>a.map(p=>`<path d="${sm(p,R)}" fill="${fill}"${stroke?` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"`:''}${ex}/>`).join('');
  return `<defs><pattern id="hm-st" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="13" height="26" fill="rgba(255,255,255,.16)"/></pattern>
  <filter id="hm-sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#042662" flood-opacity=".25"/></filter></defs>
  <rect width="${f(W)}" height="${f(H)}" fill="#f3efe2"/>${F(G.course,'#cfdcb2')}${F(G.wood,'#b9cc98')}${F(G.water,'#9cc3e6','#7aa9d6',1.2)}${F(G.tee,'#8fbc68')}
  ${F(G.fairway,'#a9c97a')}${G.fairway.map(p=>`<path d="${sm(p,R)}" fill="url(#hm-st)"/>`).join('')}${F(G.green,'#7fb25a','#5f9440',1.2)}${F(G.bunker,'#f4e6c2','#d9c08d',1)}
  <g transform="translate(${f(24*u)} ${f(H-4*u)}) scale(${f(u*.7)})" stroke="#042662" stroke-width="1.4" opacity=".75" fill="none"><circle r="15"/><path d="${M.rot==='l'?'M-10 0L8 -5L8 5Z':M.rot==='r'?'M10 0L-8 -5L-8 5Z':'M0 -10L-5 8L5 8Z'}" fill="#042662"/><text ${M.rot==='l'?'x="-28" y="5"':M.rot==='r'?'x="28" y="5"':'x="0" y="-21"'} font-size="12" font-weight="900" stroke="none" fill="#042662" text-anchor="middle" font-family="Lato,Arial,sans-serif">N</text></g>`}
function holes(M,sel,u){u=u||1;return M.HO.map(h=>{const on=h.n===sel,P=h.p.map(M.R),d=P.map((p,i)=>(i?'L':'M')+f(p[0])+' '+f(p[1])).join(''),e=P[P.length-1],t=P[0],r=(on?13:9.5)*u;
  return `<g class="hz" data-hole="${h.n}" tabindex="-1" role="button" aria-label="Trou ${h.n}" opacity="${sel&&!on?.5:1}"><path d="${d}" fill="none" stroke="transparent" stroke-width="${f(18*u)}"/><path d="${d}" fill="none" stroke="${on?'#042662':'rgba(4,38,98,.55)'}" stroke-width="${f((on?2.6:1.2)*u)}" stroke-dasharray="${on?'0':f(1.5*u)+' '+f(4.5*u)}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${f(e[0])}" cy="${f(e[1])}" r="${f((on?3.5:2.2)*u)}" fill="${on?'#042662':'rgba(4,38,98,.55)'}"/><g${on?' filter="url(#hm-sh)"':''}><circle class="lb" cx="${f(t[0])}" cy="${f(t[1])}" r="${r}" fill="${on?'#042662':'#fff'}" stroke="${on?'none':'#042662'}" stroke-width="${f(1.1*u)}"/><text x="${f(t[0])}" y="${f(t[1]+(on?4.6:3.6)*u)}" text-anchor="middle" font-size="${f((on?13:10)*u)}" font-weight="900" fill="${on?'#fff':'#042662'}" font-family="Lato,Arial,sans-serif">${h.n}</text></g></g>`}).join('')}
function chip(h){return h?`<small>Trou</small><b>${h.n}</b><span>par ${h.par}</span><span>${Number(h.m).toLocaleString('fr-FR')} m</span>`:''}
function draw(el,M,sel,info){const H=info&&info(sel),u=M.W/Math.max(280,(el.parentElement||el).clientWidth||700);
  el.innerHTML=`<svg viewBox="0 0 ${f(M.W)} ${f(M.H+22*u)}" role="img" aria-label="Plan du parcours, tracé réel"><g class="hmb">${base(M,u)}</g><g class="hmh">${holes(M,sel,u)}</g></svg><p class="hmc" aria-hidden="true">${chip(H)}</p><p class="hmo">Tracé © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">contributeurs OpenStreetMap</a> (ODbL)</p>`;
  el._m=M;el._info=info;el._u=u}
/* API : AGE_MAP.has(id), AGE_MAP.mount(el,id,sel,info), AGE_MAP.select(el,sel) */
window.AGE_MAP={has:id=>IDS.has(id),
  mount(el,id,sel,info){if(!el||!IDS.has(id))return;css();const go=M=>{if(!el.isConnected)return;draw(el,M,sel,info);el.hidden=false};
    const nw=matchMedia('(max-width:640px)').matches,k=id+(nw?'|n':'');if(cache[k])return go(cache[k]);fetch('assets/maps/'+encodeURIComponent(id)+'.json?v=1217b').then(r=>r.ok?r.json():Promise.reject()).then(D=>{cache[k]=prep(D,nw);go(cache[k])}).catch(()=>{el.remove()})},
  select(el,sel){if(!el||!el._m)return;const g=el.querySelector('.hmh');g&&(g.innerHTML=holes(el._m,sel,el._u));const c=el.querySelector('.hmc');c&&(c.innerHTML=chip(el._info&&el._info(sel)))}};
})();
