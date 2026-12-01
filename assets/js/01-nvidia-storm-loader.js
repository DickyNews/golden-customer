
(function(){
 const loader=document.getElementById('nvidiaStormLoader');if(!loader)return;
 let finished=false;
 const started=Date.now();
 function dismiss(){if(finished)return;finished=true;const wait=Math.max(0,1050-(Date.now()-started));setTimeout(()=>{loader.classList.add('is-done');setTimeout(()=>loader.remove(),500)},wait)}
 window.addEventListener('load',dismiss,{once:true});
 setTimeout(dismiss,1800);setTimeout(()=>{loader.classList.add("is-done");setTimeout(()=>loader.remove(),500)},5000);
})();
