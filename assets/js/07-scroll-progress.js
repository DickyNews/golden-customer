
(function(){
  var existing=document.getElementById('dnScrollProgress');
  if(existing){
    var oldFill=document.getElementById('dnScrollProgressFill');
    if(oldFill)oldFill.style.width='100%';
    existing.remove();
  }
  var bar=document.createElement('div');
  bar.id='dnScrollProgress';
  bar.setAttribute('aria-hidden','true');
  var fill=document.createElement('span');
  fill.id='dnScrollProgressFill';
  bar.appendChild(fill);
  (document.body||document.documentElement).appendChild(bar);

  var queued=false;
  function getScrollMetrics(){
    var root=document.scrollingElement||document.documentElement;
    var body=document.body;
    var totalHeight=Math.max(
      root?root.scrollHeight:0,
      document.documentElement?document.documentElement.scrollHeight:0,
      body?body.scrollHeight:0
    );
    var viewportHeight=window.innerHeight||document.documentElement.clientHeight||1;
    var maxScroll=Math.max(0,totalHeight-viewportHeight);
    var y=window.scrollY;
    if(typeof y!=='number'||!isFinite(y))y=root?root.scrollTop:0;
    y=Math.max(0,Math.min(maxScroll,y||0));
    return {y:y,max:maxScroll};
  }
  function update(){
    queued=false;
    var m=getScrollMetrics();
    var ratio=m.max>0?m.y/m.max:0;
    ratio=Math.max(0,Math.min(1,ratio));
    fill.style.transform='scaleX('+ratio.toFixed(5)+')';
    fill.setAttribute('data-progress',String(Math.round(ratio*100)));
  }
  function schedule(){
    if(queued)return;
    queued=true;
    window.requestAnimationFrame(update);
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('orientationchange',schedule,{passive:true});
  window.addEventListener('load',schedule,{once:true});
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize',schedule,{passive:true});
  }
  if('ResizeObserver'in window){
    var observer=new ResizeObserver(schedule);
    observer.observe(document.documentElement);
    if(document.body)observer.observe(document.body);
  }
  if(document.fonts&&document.fonts.ready){
    document.fonts.ready.then(schedule).catch(function(){});
  }
  schedule();
})();
