/* A Golfing Experience — assistant du site public.
   La bulle n'apparaît que si le serveur répond « ready » (clé Anthropic posée côté Supabase).
   ?assistant dans l'adresse l'affiche quand même (pour la tester), ?assistant=off la masque. */
(function(){
  'use strict';
  var API='https://sdeaihcpcqbqxrrbrxmx.supabase.co/functions/v1/agolfing-assistant';
  var KEY='age-assistant-v1';
  var qs=new URLSearchParams(location.search);
  if(qs.get('assistant')==='off')return;
  var force=qs.has('assistant');

  var css=document.createElement('link');css.rel='stylesheet';
  var me=document.currentScript&&document.currentScript.src||'';
  css.href=me?me.replace(/assistant\.js(\?.*)?$/,'assistant.css$1'):'assets/assistant.css';
  document.head.appendChild(css);

  var I={
    chat:'<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2.5v15"/><path d="M6 3l8 3-8 3"/><path d="M2.5 17.5c2-1 5-1.4 7.5-1.4s5.2.4 7.5 1.4"/></svg>',
    x:'<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 2l10 10M12 2L2 12"/></svg>',
    send:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8h12M9 3l5 5-5 5"/></svg>'
  };
  var EN=/^en\b/i.test(document.documentElement.lang||'');
  var TX=EN?{btn:'A question?',sub:'Your online advisor',hello:'Hello! I can help you choose a golf break, explain what is included, or tell you how quotes work. What are you looking for?',ph:'Ask your question…',note:'Automatic answers, checked by our advisors before any booking.',err:'The assistant could not answer. Call us on +33 4 78 39 48 20.',sugg:['How quickly do I get a quote?','A sunny idea for this winter?','What is included in an offer?','We are a group of 12']}
    :{btn:'Une question ?',sub:'Votre conseiller en ligne',hello:'Bonjour ! Je peux vous aider à choisir un séjour, vous dire ce qui est inclus ou comment se passe un devis. Que recherchez-vous ?',ph:'Posez votre question…',note:'Réponses automatiques, toujours vérifiées par un conseiller avant toute réservation.',err:'L\'assistant n\'a pas pu répondre. Appelez-nous au 04 78 39 48 20.',sugg:['Quel délai pour recevoir un devis ?','Une idée au soleil cet hiver ?','Que comprend une offre ?','Nous sommes un groupe de 12']};

  var hist=[];try{hist=JSON.parse(sessionStorage.getItem(KEY)||'[]')||[]}catch(e){hist=[]}
  var save=function(){try{sessionStorage.setItem(KEY,JSON.stringify(hist.slice(-20)))}catch(e){}};
  var busy=false,ready=false,root,list,ta,sendB,sugg;

  var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  /* markdown réduit : **gras** et liens internes [texte](#ancre) ; rien d'autre n'est interprété */
  function md(s){
    var h=esc(s);
    h=h.replace(/\[([^\]]{1,80})\]\((#[a-z0-9_-]{1,60})\)/gi,function(_,t,a){return'<a href="'+a+'" data-aia-link>'+t+'</a>'});
    h=h.replace(/\*\*([^*]{1,120})\*\*/g,'<b>$1</b>');
    h=h.replace(/^\s*[-•]\s+/gm,'• ');
    return h;
  }

  function build(){
    root=document.createElement('div');root.id='aia';root.hidden=true;
    root.innerHTML='<button class="aia-b" type="button" aria-haspopup="dialog" aria-controls="aia-p"><i>'+I.chat+'</i><span>'+TX.btn+'</span></button>'+
      '<section class="aia-p" id="aia-p" role="dialog" aria-modal="false" aria-label="'+TX.sub+'">'+
        '<header class="aia-h"><img src="img/logo.png" alt=""><div><b>A Golfing Experience</b><small>'+TX.sub+'</small></div><button class="aia-x" type="button" aria-label="Fermer">'+I.x+'</button></header>'+
        '<div class="aia-l" data-lenis-prevent aria-live="polite"></div>'+
        '<div class="aia-s"></div>'+
        '<form class="aia-f"><textarea rows="1" maxlength="800" placeholder="'+TX.ph+'" aria-label="'+TX.ph+'"></textarea><button type="submit" aria-label="Envoyer">'+I.send+'</button></form>'+
        '<div class="aia-n">'+TX.note+'</div>'+
      '</section>';
    document.body.appendChild(root);
    list=root.querySelector('.aia-l');ta=root.querySelector('textarea');sendB=root.querySelector('.aia-f button');sugg=root.querySelector('.aia-s');
    root.querySelector('.aia-b').addEventListener('click',open);
    root.querySelector('.aia-x').addEventListener('click',close);
    root.querySelector('form').addEventListener('submit',function(e){e.preventDefault();ask(ta.value)});
    ta.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(ta.value)}});
    ta.addEventListener('input',grow);
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&root.classList.contains('open'))close()});
    list.addEventListener('click',function(e){
      var a=e.target.closest&&e.target.closest('a[data-aia-link]');if(!a)return;
      if(matchMedia('(max-width:560px)').matches)close();
      var h=a.getAttribute('href');
      if(/^#hotel-/.test(h))return; /* la fiche hôtel s'ouvre par le changement d'ancre */
      var el=document.querySelector(h);if(!el)return;e.preventDefault();
      if(window.lenis&&window.lenis.scrollTo)window.lenis.scrollTo(el,{offset:-80});else el.scrollIntoView({behavior:'smooth'});
    });
    render();
  }
  function grow(){ta.style.height='auto';ta.style.height=Math.min(120,ta.scrollHeight)+'px'}
  function bubble(role,text){
    var d=document.createElement('div');d.className='aia-m '+(role==='user'?'u':role==='error'?'e':'a');
    if(role==='user')d.textContent=text;else d.innerHTML=md(text);
    list.appendChild(d);list.scrollTop=list.scrollHeight;return d;
  }
  function render(){
    list.innerHTML='';bubble('assistant',TX.hello);
    hist.forEach(function(m){bubble(m.role,m.content)});
    sugg.innerHTML='';
    if(!hist.length)TX.sugg.forEach(function(s){var b=document.createElement('button');b.type='button';b.textContent=s;b.addEventListener('click',function(){ask(s)});sugg.appendChild(b)});
  }
  function open(){root.classList.add('open');setTimeout(function(){if(!matchMedia('(pointer:coarse)').matches)ta.focus()},350);list.scrollTop=list.scrollHeight}
  function close(){root.classList.remove('open');root.querySelector('.aia-b').focus({preventScroll:true})}
  function pageContext(){
    var m=location.hash.match(/^#hotel-(.+)$/);if(!m)return'';
    var t=document.querySelector('#ht h1, #ht h2');return t?('fiche '+t.textContent.trim()+' ['+decodeURIComponent(m[1])+']'):'';
  }

  function ask(q){
    q=String(q||'').trim();if(!q||busy)return;
    if(!ready){bubble('user',q);bubble('error',TX.err);return}
    busy=true;sendB.disabled=true;ta.value='';grow();sugg.innerHTML='';
    hist.push({role:'user',content:q});save();bubble('user',q);
    var out=bubble('assistant','');out.innerHTML='<span class="aia-dots"><i></i><i></i><i></i></span>';
    var txt='',done=false;
    var ctl=typeof AbortController!=='undefined'?new AbortController():null;
    var timer=setTimeout(function(){ctl&&ctl.abort()},90000);
    fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:hist.slice(-12),page:pageContext()}),signal:ctl&&ctl.signal})
      .then(function(r){
        if(!r.ok||!r.body)return r.json().catch(function(){return{}}).then(function(j){throw new Error(j.error||TX.err)});
        var rd=r.body.getReader(),dec=new TextDecoder(),buf='';
        function pump(){return rd.read().then(function(x){
          if(x.done)return;
          buf+=dec.decode(x.value,{stream:true});
          var lines=buf.split('\n');buf=lines.pop();
          lines.forEach(function(l){if(!l.trim())return;var o;try{o=JSON.parse(l)}catch(e){return}
            if(o.t){txt+=o.t;out.innerHTML=md(txt);list.scrollTop=list.scrollHeight}
            if(o.error)throw new Error(o.error);
            if(o.done)done=true;});
          return pump();
        })}
        return pump();
      })
      .then(function(){
        if(!txt)throw new Error(TX.err);
        hist.push({role:'assistant',content:txt});save();
      })
      .catch(function(e){
        if(!txt){out.remove();hist.pop();save()}
        bubble('error',(e&&e.name!=='AbortError'&&e.message)||TX.err);
      })
      .then(function(){clearTimeout(timer);busy=false;sendB.disabled=false;list.scrollTop=list.scrollHeight});
  }

  function show(){root.hidden=false;root.querySelector('.aia-b').classList.add('in')}
  function start(){
    build();
    var ctl=typeof AbortController!=='undefined'?new AbortController():null;
    setTimeout(function(){ctl&&ctl.abort()},6000);
    fetch(API,{signal:ctl&&ctl.signal}).then(function(r){return r.json()}).then(function(j){ready=!!(j&&j.ready);if(ready||force)setTimeout(show,1200)})
      .catch(function(){if(force)show()});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
