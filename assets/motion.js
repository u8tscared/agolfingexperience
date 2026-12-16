/* A Golfing Experience — couche « motion » : micro-animations transverses (site, espace client, réservation, Studio).
   Uniquement transform / opacity (Web Animations API), aucune logique métier, rien ne bloque la lecture.
   Tout est coupé si l'utilisateur a demandé de réduire les animations. */
(()=>{
const RM=matchMedia('(prefers-reduced-motion:reduce)');
if(RM.matches||!Element.prototype.animate)return;
const d=document,root=d.documentElement,$=(s,p=d)=>p.querySelector(s),$$=(s,p=d)=>[...p.querySelectorAll(s)];
const STUDIO=!!d.getElementById('gate')&&!!d.getElementById('dr');
const EXPO='cubic-bezier(.16,1,.3,1)',SOFT='cubic-bezier(.2,.8,.2,1)';
const raf2=f=>requestAnimationFrame(()=>requestAnimationFrame(f));
root.classList.add('mo');

/* ---------- 1. photos : squelette doux pendant le chargement, puis fondu ---------- */
const PH='.ph img,.es-hero>img,.cv>img,.ee-im img,.sof .ph img';
const settle=img=>{const p=img.parentNode;img.classList.remove('mo-wait');p&&p.classList&&p.classList.remove('mo-sk');
  img.animate([{opacity:0},{opacity:1}],{duration:650,easing:SOFT})};
const watchImg=img=>{if(img.dataset.mo)return;img.dataset.mo='1';
  if(img.complete&&img.naturalWidth)return;
  img.classList.add('mo-wait');img.parentNode&&img.parentNode.classList&&img.parentNode.classList.add('mo-sk');
  const done=()=>{img.removeEventListener('load',done);img.removeEventListener('error',fail);settle(img)};
  const fail=()=>{img.removeEventListener('load',done);img.removeEventListener('error',fail);img.classList.remove('mo-wait');const p=img.parentNode;p&&p.classList&&p.classList.remove('mo-sk')};
  img.addEventListener('load',done);img.addEventListener('error',fail);
  /* garde-fou : jamais plus de 6 s masquée */
  setTimeout(()=>{if(img.classList.contains('mo-wait')){img.classList.remove('mo-wait');const p=img.parentNode;p&&p.classList&&p.classList.remove('mo-sk')}},6000)};
const scanImgs=n=>{if(n.nodeType!==1)return;if(n.matches&&n.matches(PH))watchImg(n);n.querySelectorAll&&n.querySelectorAll(PH).forEach(watchImg)};

/* ---------- 2. sélecteurs segmentés : la pastille glisse d'une option à l'autre ---------- */
const GRP='.seg,.ct-sg,.chips,#nav,.pm-sg,.mode';
const ON_='[aria-pressed=true],[aria-current=true],[aria-current=page]';
const keyOf=g=>{const cls=[...g.classList].filter(c=>!/^mo-/.test(c)),sel=g.id?'#'+g.id:(cls.length?'.'+cls.join('.'):g.tagName.toLowerCase());
  const lab=g.getAttribute('aria-label');const L=$$(sel);return {sel,lab,idx:L.indexOf(g)}};
const findKey=k=>{const L=$$(k.sel);if(k.lab!=null)return L.find(g=>g.getAttribute('aria-label')===k.lab)||null;return L[k.idx]||null};
let segBusy=0;
d.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('button,a');if(!b)return;const g=b.closest(GRP);if(!g||segBusy)return;
  const cur=$(':scope>'+ON_.split(',').join(',:scope>'),g)||$(ON_,g);if(!cur||cur===b)return;
  const cs=getComputedStyle(cur);const bg=cs.backgroundColor,sh=cs.boxShadow;
  if((/rgba\(0, 0, 0, 0\)|transparent/.test(bg))&&(!sh||sh==='none'))return;
  const r0=cur.getBoundingClientRect(),key=keyOf(g),rad=cs.borderRadius;
  raf2(()=>{const g2=d.contains(g)?g:findKey(key);if(!g2)return;const nb=$(':scope>'+ON_.split(',').join(',:scope>'),g2)||$(ON_,g2);if(!nb)return;
    const r1=nb.getBoundingClientRect();if(Math.abs(r1.left-r0.left)<2&&Math.abs(r1.top-r0.top)<2)return;
    if(Math.abs(r1.top-r0.top)>r1.height*1.5)return;/* retour à la ligne : on laisse tel quel */
    const gr=g2.getBoundingClientRect();const pill=d.createElement('span');pill.className='mo-pill';pill.setAttribute('aria-hidden','true');
    const ncs=getComputedStyle(nb);
    Object.assign(pill.style,{left:(r1.left-gr.left+g2.scrollLeft-g2.clientLeft)+'px',top:(r1.top-gr.top+g2.scrollTop-g2.clientTop)+'px',width:r1.width+'px',height:r1.height+'px',background:ncs.backgroundColor,boxShadow:ncs.boxShadow,borderRadius:ncs.borderRadius||rad});
    g2.classList.add('mo-sl');nb.classList.add('mo-under');g2.prepend(pill);segBusy=1;
    const a=pill.animate([{transform:`translate(${r0.left-r1.left}px,${r0.top-r1.top}px) scaleX(${r0.width/r1.width})`},{transform:'none'}],{duration:420,easing:EXPO});
    const end=()=>{pill.remove();nb.classList.remove('mo-under');g2.classList.remove('mo-sl');segBusy=0};
    a.onfinish=end;a.oncancel=end;setTimeout(()=>segBusy&&end(),900)})
},true);

/* ---------- 3. toasts : arrivée douce, légère respiration ---------- */
const toastEl=$('#toast');
if(toastEl){let was=toastEl.classList.contains('on');
  new MutationObserver(()=>{const on=toastEl.classList.contains('on');if(on&&!was){toastEl.animate([{opacity:0,transform:'translateY(18px) scale(.94)'},{opacity:1,transform:'translateY(-3px) scale(1.01)',offset:.6},{opacity:1,transform:'none'}],{duration:560,easing:SOFT});
      const ic=toastEl.querySelector('svg');ic&&ic.animate([{transform:'scale(.4) rotate(-30deg)',opacity:0},{transform:'scale(1.15)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:620,delay:120,easing:SOFT,fill:'backwards'})}
    was=on}).observe(toastEl,{attributes:true,attributeFilter:['class']})}

/* ---------- 4. compteurs : un nombre qui défile jusqu'à sa valeur (texte final strictement identique) ---------- */
const countTo=(el,from,dur=1200,delay=0)=>{const txt=el.textContent,m=txt.match(/^(\D*)([\d\s  .,]*\d)(.*)$/s);if(!m)return;
  const to=parseInt(m[2].replace(/\D/g,''),10);if(!isFinite(to))return;const fmt=v=>m[1]+(m[2].match(/[\s  ]/)?Math.round(v).toLocaleString('fr-FR'):String(Math.round(v)))+m[3];
  const t0=performance.now()+delay;const step=t=>{if(!el.isConnected)return;const k=Math.min(1,Math.max(0,(t-t0)/dur)),e=1-Math.pow(1-k,4);
    if(k>=1){el.textContent=txt;return}el.textContent=fmt(from+(to-from)*e);requestAnimationFrame(step)};
  el.textContent=fmt(from);requestAnimationFrame(step)};

/* ---------- 5. confettis très discrets + balle de golf (réservation confirmée) ---------- */
const COL=['#042662','#1652a8','#9fbbe8','#c9a66b','#dfe9fb'];
function celebrate(host,cx,cy){const lay=d.createElement('div');lay.className='mo-cf';lay.setAttribute('aria-hidden','true');host.appendChild(lay);
  const hr=host.getBoundingClientRect(),x0=cx-hr.left,y0=cy-hr.top;
  for(let i=0;i<34;i++){const p=d.createElement('i'),c=COL[i%COL.length],w=i%3?6:4,h=i%3?10:4;
    Object.assign(p.style,{left:x0+'px',top:y0+'px',width:w+'px',height:h+'px',background:c,borderRadius:i%3?'2px':'50%'});lay.appendChild(p);
    const a=-Math.PI/2+(Math.random()-.5)*Math.PI*1.25,v=120+Math.random()*170,dx=Math.cos(a)*v,dy=Math.sin(a)*v,rot=(Math.random()-.5)*720;
    p.animate([{transform:'translate(-50%,-50%) scale(.3)',opacity:0},{transform:`translate(calc(-50% + ${dx*.55}px),calc(-50% + ${dy*.55}px)) rotate(${rot*.4}deg)`,opacity:1,offset:.25},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy+170}px)) rotate(${rot}deg)`,opacity:0}],{duration:1500+Math.random()*700,delay:Math.random()*90,easing:'cubic-bezier(.2,.6,.4,1)',fill:'both'})}
  /* la balle roule et tombe dans le trou */
  const ball=d.createElement('b');ball.className='mo-ball';lay.appendChild(ball);Object.assign(ball.style,{left:x0+'px',top:y0+'px'});
  ball.animate([{transform:'translate(-170px,-120px) scale(.9)',opacity:0},{transform:'translate(-120px,-150px)',opacity:1,offset:.18},{transform:'translate(-40px,-60px)',offset:.48},{transform:'translate(-14px,-34px)',offset:.62},{transform:'translate(0,-8px) scale(.85)',offset:.82,opacity:1},{transform:'translate(0,6px) scale(.2)',opacity:0}],{duration:1300,easing:'cubic-bezier(.3,.1,.3,1)',fill:'both'});
  setTimeout(()=>lay.remove(),2600)}

/* ---------- SITE : espace client et réservation ---------- */
if(!STUDIO){
  /* fine ligne de progression de lecture */
  const bar=d.createElement('div');bar.className='mo-prog';bar.setAttribute('aria-hidden','true');d.body.appendChild(bar);
  let tk=0;const upd=()=>{tk=0;const h=root.scrollHeight-innerHeight;bar.style.transform=`scaleX(${h>0?Math.min(1,Math.max(0,scrollY/h)):0})`};
  addEventListener('scroll',()=>{if(!tk){tk=1;requestAnimationFrame(upd)}},{passive:true});addEventListener('resize',upd);upd();

  let armed=d.body.classList.contains('v-esp');
  /* réservation : confirmation */
  const bk=d.getElementById('bk');
  if(bk){let last=bk.dataset.step,bo=bk.classList.contains('on');new MutationObserver(()=>{const o=bk.classList.contains('on');if(bo&&!o&&d.body.classList.contains('v-esp')){armed=1;setTimeout(cdTry,60)}bo=o;const s=bk.dataset.step;if(s===last)return;last=s;
      if(s==='6'&&bk.classList.contains('on'))setTimeout(()=>{const c=$('#bk .done svg');if(!c)return;const r=c.getBoundingClientRect();if(!r.width)return;celebrate(bk,r.left+r.width/2,r.top+r.height/2);
        const t=$('#bk .done .tick .tn');t&&countTo(t,0,1000)},950);
    }).observe(bk,{attributes:true,attributeFilter:['data-step','class']})}

  /* espace client : compte à rebours des jours avant le départ, à l'entrée dans l'espace */
  new MutationObserver(()=>{const v=d.body.classList.contains('v-esp');if(v&&!armed)armed=1;else if(!v)armed=0}).observe(d.body,{attributes:true,attributeFilter:['class']});
  addEventListener('hashchange',()=>{if(location.hash==='#espace'){armed=1;setTimeout(cdTry,60)}});
  const cdTry=()=>{if(armed!==1&&armed!==true)return;const b=$('.es-cd b');if(!b)return;armed=2;const n=parseInt(b.textContent,10);if(n>0)countTo(b,n+Math.min(60,Math.max(12,Math.round(n*.6))),1300,350)};
  new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(scanImgs);cdTry()}).observe(d.body,{childList:true,subtree:true});
  scanImgs(d.body);setTimeout(cdTry,120);
}

/* ---------- STUDIO ---------- */
if(STUDIO){
  /* ouverture d'un dossier : zoom depuis la ligne cliquée (FLIP) */
  const ROW='[data-opent],[data-open],tr.cl,.tc,.clc,.ofc,.mem,.pht,.feed li,.mi';
  let src=null;
  d.addEventListener('pointerdown',e=>{const r=e.target.closest&&e.target.closest(ROW);if(!r||r.closest('#dr,#sheet,#pal'))return;const b=r.getBoundingClientRect();
    if(b.width<40||b.height<20||b.height>innerHeight*.7)return;src={r:b,t:performance.now()}},true);
  const dr=d.getElementById('dr');let open=dr.classList.contains('on');
  new MutationObserver(()=>{const on=dr.classList.contains('on');if(on&&!open&&src&&performance.now()-src.t<1500){const s=src.r;src=null;
      dr.classList.add('mo-flip');const f=dr.getBoundingClientRect();if(!f.width){dr.classList.remove('mo-flip');open=on;return}
      const gh=d.createElement('div');gh.className='mo-ghost';gh.setAttribute('aria-hidden','true');
      Object.assign(gh.style,{left:f.left+'px',top:f.top+'px',width:f.width+'px',height:f.height+'px',borderRadius:getComputedStyle(dr).borderTopLeftRadius});d.body.appendChild(gh);
      const sx=s.width/f.width,sy=s.height/f.height;
      gh.animate([{transform:`translate(${s.left-f.left}px,${s.top-f.top}px) scale(${sx},${sy})`,opacity:.5},{transform:'none',opacity:1}],{duration:440,easing:EXPO});
      dr.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1}],{duration:560,easing:'ease-out'});
      setTimeout(()=>{gh.animate([{opacity:1},{opacity:0}],{duration:220,easing:'ease-out'}).onfinish=()=>gh.remove();dr.classList.remove('mo-flip')},380)}
    open=on}).observe(dr,{attributes:true,attributeFilter:['class']});

  /* devis sur mesure : les lignes glissent à leur nouvelle place */
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-qa=up],[data-qa=down]');if(!b||b.disabled)return;
    const i=+b.dataset.i,j=b.dataset.qa==='up'?i-1:i+1;const a=$(`.qr[data-qk="${i}"]`),c=$(`.qr[data-qk="${j}"]`);if(!a||!c)return;
    const ra=a.getBoundingClientRect(),rc=c.getBoundingClientRect();
    raf2(()=>{const na=$(`.qr[data-qk="${j}"]`),nc=$(`.qr[data-qk="${i}"]`);if(!na||!nc)return;const qa=na.getBoundingClientRect(),qc=nc.getBoundingClientRect();
      na.animate([{transform:`translateY(${ra.top-qa.top}px)`,boxShadow:'0 18px 34px -18px rgba(2,26,71,.45)'},{transform:'none',boxShadow:'0 0 0 rgba(0,0,0,0)'}],{duration:460,easing:EXPO});
      nc.animate([{transform:`translateY(${rc.top-qc.top}px)`},{transform:'none'}],{duration:460,easing:EXPO})})},true);
  d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-qa=add]');if(!b)return;
    raf2(()=>{const L=$$('.qr[data-qk]');const n=L[L.length-1];n&&n.animate([{opacity:0,transform:'translateY(-8px) scale(.985)'},{opacity:1,transform:'none'}],{duration:420,easing:EXPO})})},true);

  /* changement de page : les lignes de tableau et les cartes arrivent en cascade légère */
  const view=d.getElementById('view'),ttl=d.getElementById('ttl');let lastT='';
  const cascade=()=>{const t=ttl?ttl.textContent:'';if(t===lastT)return;lastT=t;
    const rows=$$('#view .tb2 tbody tr').slice(0,14);rows.forEach((r,k)=>r.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:520,delay:120+k*28,easing:EXPO,fill:'backwards'}));
    $$('#view .feed li').slice(0,10).forEach((r,k)=>r.animate([{opacity:0,transform:'translateX(-8px)'},{opacity:1,transform:'none'}],{duration:520,delay:160+k*35,easing:EXPO,fill:'backwards'}))};
  if(view)new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(scanImgs);cascade()}).observe(view,{childList:true});
  const dimg=new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(scanImgs)});dimg.observe(dr,{childList:true,subtree:true});
  const sh=d.getElementById('sheet');sh&&dimg.observe(sh,{childList:true,subtree:true});
  view&&new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(scanImgs)}).observe(view,{childList:true,subtree:true});
  scanImgs(d.body);
  /* palette de recherche : la boîte s'ouvre en douceur */
  const pal=d.getElementById('pal');if(pal){let po=pal.classList.contains('on');new MutationObserver(()=>{const on=pal.classList.contains('on');if(on&&!po){const b=$('.pal-in',pal);b&&b.animate([{opacity:0,transform:'translateY(-10px) scale(.985)'},{opacity:1,transform:'none'}],{duration:380,easing:EXPO})}po=on}).observe(pal,{attributes:true,attributeFilter:['class']})}
}
})();
