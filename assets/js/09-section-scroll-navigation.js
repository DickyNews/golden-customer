
(function(){
 if(window.__dickyGoldenScrollNav)return;
 window.__dickyGoldenScrollNav=true;
 const items=[
  {id:'method-flow',label:'ALUR'},
  {id:'bitrate-ideal',label:'BITRATE'},
  {id:'uploadSection',label:'UPLOAD'},
  {id:'subscriptionPanel',label:'PAKET'},
  {id:'vip-packages',label:'VIP'},
  {id:'payment-options',label:'PEMBAYARAN'},
  {id:'tiktok-analytics',label:'ANALITIK'}
 ].filter(x=>document.getElementById(x.id));
 if(!items.length)return;
 const progress=document.createElement('div');
 progress.className='golden-scroll-progress';progress.setAttribute('aria-hidden','true');
 progress.innerHTML='<i></i>';
 const left=document.createElement('aside');
 left.className='golden-scroll-left';left.setAttribute('aria-live','polite');
 left.innerHTML='<span class="golden-scroll-kicker">SCROLL PROGRESS</span><strong class="golden-scroll-section">INTRODUCTION</strong><span class="golden-scroll-percent">0% · 0 / '+items.length+'</span>';
 const rail=document.createElement('nav');
 rail.className='golden-scroll-rail';rail.setAttribute('aria-label','Posisi bagian halaman');
 rail.innerHTML=items.map((x,i)=>'<a class="golden-scroll-dot" href="#'+x.id+'" data-scroll-target="'+x.id+'" aria-label="'+x.label+'" title="'+x.label+'"></a>').join('');
 document.body.append(progress,left,rail);
 const bar=progress.querySelector('i'),sectionText=left.querySelector('.golden-scroll-section'),percentText=left.querySelector('.golden-scroll-percent');
 const dots=[...rail.querySelectorAll('[data-scroll-target]')];
 let active=0,scheduled=false;
 function activate(index){
  active=Math.max(0,Math.min(items.length-1,index));
  const label=items[active].label;
  sectionText.textContent=label;
  dots.forEach(a=>a.classList.toggle('is-active',a.dataset.scrollTarget===items[active].id));
 }
 function update(){
  scheduled=false;
  const doc=document.documentElement,scrollable=Math.max(1,doc.scrollHeight-window.innerHeight);
  const pct=Math.max(0,Math.min(100,window.scrollY/scrollable*100));
  bar.style.width=pct.toFixed(2)+'%';
  percentText.textContent=Math.round(pct)+'% · '+(active+1)+' / '+items.length;
  const y=window.innerHeight*.34;
  let next=0;
  items.forEach((item,i)=>{const el=document.getElementById(item.id);if(el&&el.getBoundingClientRect().top<=y)next=i});
  activate(next);
  const show=window.scrollY>220;
  left.classList.toggle('is-visible',window.scrollY>180);
  rail.classList.toggle('is-visible',window.scrollY>280);
 }
 function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(update)}
 function goTo(event){
  const link=event.target.closest('[data-scroll-target]');
  if(!link)return;
  const target=document.getElementById(link.dataset.scrollTarget);
  if(!target)return;
  event.preventDefault();
  target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  history.replaceState(null,'','#'+link.dataset.scrollTarget);
 }
 rail.addEventListener('click',goTo);
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule,{passive:true});
 window.addEventListener('load',schedule,{once:true});
 update();
})();
