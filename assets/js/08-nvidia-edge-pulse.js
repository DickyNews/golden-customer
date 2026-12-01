
(function(){
  function ensureEdge(side){
    var id='dnNvidiaEdgePulse'+side;
    var edge=document.getElementById(id);
    if(!edge){
      edge=document.createElement('div');
      edge.id=id;
      edge.className='dn-nvidia-edge-pulse';
      edge.setAttribute('aria-hidden','true');
      (document.body||document.documentElement).appendChild(edge);
    }else{
      edge.classList.add('dn-nvidia-edge-pulse');
      edge.setAttribute('aria-hidden','true');
      if(edge.parentNode!==(document.body||document.documentElement)){
        (document.body||document.documentElement).appendChild(edge);
      }
    }
  }
  ensureEdge('Left');
  ensureEdge('Right');
})();
