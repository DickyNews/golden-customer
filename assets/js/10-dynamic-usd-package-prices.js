
(function(){
 const FALLBACK_IDR_PER_USD=18128; // BI reference mid-rate, 30 Oct 2026; used only if live rate is unavailable.
 let idrPerUsd=FALLBACK_IDR_PER_USD;
 const moneyUSD=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
 function render(root){
  (root||document).querySelectorAll('.dn-usd-price[data-idr]').forEach(el=>{
   const idr=Number(el.getAttribute('data-idr'));
   if(!Number.isFinite(idr)||idr<0)return;
   const value=moneyUSD(idr/idrPerUsd);
   const stamp=String(idrPerUsd);
   if(el.dataset.rate===stamp&&el.textContent===('≈ '+value+' USD'))return;
   el.textContent='≈ '+value+' USD';
   el.dataset.rate=stamp;
   el.title='Estimasi konversi; kurs referensi 1 USD = Rp'+Math.round(idrPerUsd).toLocaleString('id-ID');
  });
 }
 async function refreshRate(){
  try{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),2500);
   const response=await fetch('https://open.er-api.com/v6/latest/IDR',{cache:'no-store',signal:controller.signal});
   clearTimeout(timer);
   if(!response.ok)throw new Error('Kurs API HTTP '+response.status);
   const data=await response.json(),usd=Number(data&&data.rates&&data.rates.USD);
   if(data.result!=='success'||!Number.isFinite(usd)||usd<=0)throw new Error('Kurs USD tidak valid');
   idrPerUsd=1/usd;
  }catch(error){console.warn('Kurs USD memakai referensi cadangan:',error)}
  render(document);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>render(document),{once:true});
 else render(document);
 const observer=new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='childList'){
    record.addedNodes.forEach(node=>{
     if(node.nodeType!==1)return;
     if(node.matches&&node.matches('.dn-usd-price[data-idr]'))render(node.parentNode||document);
     else if(node.querySelectorAll)render(node);
    });
   }else if(record.type==='attributes')render(record.target.parentNode||document);
  }
 });
 observer.observe(document.documentElement,{childList:true,subtree:true});
 refreshRate();
})();
