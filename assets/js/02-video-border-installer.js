
(function(){
  const selector='button:not(:disabled),a[href],[role="button"]:not([aria-disabled="true"]),input[type="button"]:not(:disabled),input[type="submit"]:not(:disabled),input[type="reset"]:not(:disabled)';
  function install(){
    document.querySelectorAll(selector).forEach(el=>{
      if(el instanceof HTMLInputElement) return;
      if(el.querySelector(':scope > .dicky-video-border')) return;
      const st=getComputedStyle(el);
      if(st.position==='static') el.style.setProperty('position','relative','important');
      if(st.overflow==='visible') el.style.setProperty('overflow','hidden','important');
      const ring=document.createElement('span');
      ring.className='dicky-video-border';
      ring.setAttribute('aria-hidden','true');
      el.appendChild(ring);
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',install,{once:true});
  else install();
})();
