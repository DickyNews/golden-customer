
(function(){
 const API=window.GOLDEN_PLATFORM.apiBase;
 const walletTitle=document.getElementById('accountPanelTitle');if(walletTitle)walletTitle.textContent=localStorage.getItem('golden_customer_session_token')?'Detail Paket Aktif':'Akun';
 const plansEl=document.getElementById('customerSubscriptionPlans');
 if(!plansEl)return;
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const money=n=>'Rp'+Number(n||0).toLocaleString('id-ID');
 async function load(){
  try{
   const r=await fetch(API+'/public/subscription/plans',{cache:'no-store'});
   if(!r.ok)throw new Error('HTTP '+r.status);
   const d=await r.json(),plans=Array.isArray(d.plans)?d.plans:[];
   plansEl.innerHTML=plans.map(p=>{
    const quota=Number(p.process_quota||0), size=Number(p.max_file_size_mb||0), days=Number(p.duration_days||0);
    const sizeText=size>=1024?(size/1024).toLocaleString('id-ID',{maximumFractionDigits:2})+' GB':size+' MB';
    const price=money(p.price_idr);
    const message='Halo, saya ingin berlangganan paket '+p.name+' Golden HD. Harga: '+price+'. Kuota: '+quota+' token/video. Maksimal ukuran file: '+sizeText+'/video. Masa aktif: '+days+' hari. Mohon informasi pembayaran dan aktivasi.';
    return '<article style="padding:16px;border:1px solid rgba(255,255,255,.16);border-radius:15px;background:rgba(255,255,255,.035);display:flex;flex-direction:column;gap:8px"><b>'+esc(p.name)+'</b><div class="dn-package-price-wrap"><strong style="font-size:22px;color:#62f3ff">'+price+'</strong><small class="dn-usd-price" data-idr="'+Number(p.price_idr||0)+'">Menghitung USD…</small></div><span>'+quota.toLocaleString('id-ID')+' Token Video</span><span>Maksimal '+quota.toLocaleString('id-ID')+' video diproses</span><span>Maks. '+esc(sizeText)+'/video</span><span>'+days+' hari</span><div style="margin-top:5px;padding-top:9px;border-top:1px solid rgba(255,255,255,.14);display:grid;gap:6px;font-size:12px;line-height:1.35"><b style="font-size:11px;letter-spacing:.5px">FITUR PAKET</b>'+(Array.isArray(p.features)&&p.features.length?p.features:['1080P 60 FPS','2K 60 FPS','4K 60 FPS','Ultra HDR with Dolby Vision']).filter(f=>!/(120 FPS processing follows|All frame rates follow)/i.test(typeof f==='string'?f:String(f&&typeof f==='object'?(f.label||f.name||''):''))).map(f=>'<span>✓　'+esc(typeof f==='string'?f:(f.label||f.name||''))+'</span>').join('')+'</div><a href="https://wa.me/6289616438173?text='+encodeURIComponent(message)+'" target="_blank" rel="noopener noreferrer" style="margin-top:6px;text-align:center;text-decoration:none;padding:10px;border-radius:10px;background:#62f3ff;color:#061014;font-weight:800">Pilih Paket</a></article>';
   }).join('')||'<p>Belum ada paket aktif.</p>';
   const badge=document.getElementById('subscriptionStatusBadge');badge.textContent='PAKET TERSINKRON';badge.className='badge ok';
  }catch(e){document.getElementById('subscriptionStatusBadge').textContent='API TIDAK TERSEDIA';plansEl.innerHTML='<p>Daftar paket belum dapat dimuat. Coba segarkan halaman.</p>'}
 }
async function loadSubscriptionUsage(token){
 const box=document.getElementById('dnSubscriptionUsage');if(!box)return;
 const cacheKey='dn_subscription_usage_v1';
 try{
  const cached=window.__dnUsageCache;
  let totals=cached&&cached.token===token&&Date.now()-cached.at<60000?cached.data:null;
  if(!totals){
   let offset=0,scanned=0,completed=0,input=0,output=0,partial=false;
   while(scanned<5000){
    const r=await fetch(window.GOLDEN_PLATFORM.apiBase+window.GOLDEN_PLATFORM.endpoints.upload+'?limit=100&offset='+offset,{credentials:'include',cache:'no-store',headers:{Authorization:'Bearer '+token}});
    if(!r.ok)throw new Error('HTTP '+r.status);
    const payload=await r.json();
    const rows=Array.isArray(payload)?payload:(Array.isArray(payload.jobs)?payload.jobs:[]);
    for(const job of rows){
     const status=String(job.status||'').toLowerCase();
     if(['completed','complete','done'].includes(status)){
      completed++;input+=Number(job.input_size_bytes)||0;output+=Number(job.output_size_bytes)||0;
     }
    }
    scanned+=rows.length;offset+=rows.length;
    if(rows.length<100)break;
   }
   if(scanned>=5000)partial=true;
   totals={completed,input,output,total:input+output,partial};
   window.__dnUsageCache={at:Date.now(),token,data:totals};
  }
  const fmt=n=>{n=Math.max(0,Number(n)||0);if(n>=1024**3)return (n/1024**3).toLocaleString('id-ID',{maximumFractionDigits:2})+' GB';if(n>=1024**2)return (n/1024**2).toLocaleString('id-ID',{maximumFractionDigits:1})+' MB';if(n>=1024)return (n/1024).toLocaleString('id-ID',{maximumFractionDigits:1})+' KB';return n.toLocaleString('id-ID')+' B';};
  box.innerHTML='<div class="dn-usage-title">TOTAL DATA USAGE</div><div class="dn-usage-total">'+fmt(totals.total)+'</div><div class="dn-usage-breakdown"><span>Input video <b>'+fmt(totals.input)+'</b></span><span>Output hasil <b>'+fmt(totals.output)+'</b></span><span>Job selesai <b>'+totals.completed.toLocaleString('id-ID')+'</b></span></div>'+(totals.partial?'<small class="dn-usage-note">Ringkasan dibatasi 5.000 riwayat terbaru.</small>':'<small class="dn-usage-note">Akumulasi seluruh riwayat job selesai yang tersedia.</small>');
 }catch(e){box.innerHTML='<div class="dn-usage-title">TOTAL DATA USAGE</div><div class="dn-usage-total">Belum tersedia</div><small class="dn-usage-note">Data penggunaan belum dapat dimuat. Informasi paket dan kuota tetap aktif.</small>';}
}
 async function loadCurrent(){
  const el=document.getElementById('customerSubscriptionCurrent');
  const token=localStorage.getItem('golden_customer_session_token');
  if(!token){el.textContent='Login untuk melihat status paket dan sisa kuota akun Anda.';const summary=document.getElementById('priceSummary');if(summary){summary.textContent='Belum login';summary.dataset.activePlan='';}return}
  try{
   const r=await fetch(API+'/customer/subscription',{credentials:'include',cache:'no-store',headers:{Authorization:'Bearer '+token}});
   if(!r.ok){el.textContent='Status langganan belum tersedia untuk sesi ini.';return}
   const d=await r.json(),s=d.subscription;
   if(!s){el.innerHTML='<div class="active-plan-empty">Belum ada paket langganan aktif pada akun ini.</div>';const summary=document.getElementById('priceSummary');if(summary){summary.textContent='Belum ada paket';summary.dataset.activePlan='';}return}
   if(typeof maxFileSizeBytes!=='undefined')maxFileSizeBytes=Math.min(maxFileSizeBytes,Number(s.max_file_size_bytes)||maxFileSizeBytes);
   const expDate=new Date(s.expires_at),startDate=new Date(s.starts_at),now=new Date();
   const exp=Number.isNaN(expDate.getTime())?'—':expDate.toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'})+' WIB';
   const starts=Number.isNaN(startDate.getTime())?'—':startDate.toLocaleDateString('id-ID',{dateStyle:'medium'});
   const remainingDays=Number.isNaN(expDate.getTime())?null:Math.max(0,Math.ceil((expDate-now)/86400000));
   const quota=Number(s.process_quota)||0,used=Number(s.processes_used)||0,left=Number(s.processes_remaining??Math.max(0,quota-used))||0;
   const quotaPct=quota>0?Math.min(100,Math.max(0,used/quota*100)):0;
   const maxMb=Number(s.max_file_size_mb)||0;
   const sizeLabel=maxMb>=1024?(maxMb/1024).toLocaleString('id-ID',{maximumFractionDigits:2})+' GB':maxMb.toLocaleString('id-ID',{maximumFractionDigits:0})+' MB';
   const planLabel=String(s.plan_name||s.plan_code||'Paket Langganan');const summary=document.getElementById('priceSummary');if(summary){summary.textContent=planLabel;summary.dataset.activePlan='true';summary.title='Paket layanan aktif: '+planLabel;}
   el.innerHTML='<div class="dn-active-plan"><div class="dn-plan-head"><div><span class="dn-plan-kicker">PAKET AKTIF</span><h3>'+esc(planLabel)+'</h3><span class="dn-plan-status"><i></i> AKTIF</span></div><div class="dn-plan-days"><b>'+(remainingDays===null?'—':remainingDays)+'</b><small>HARI TERSISA</small></div></div><div class="dn-plan-username"><small>USERNAME CUSTOMER</small><b>'+esc(customerUsername||'—')+'</b></div><div class="dn-plan-grid"><div class="dn-plan-metric"><small>MULAI AKTIF</small><b>'+esc(starts)+'</b></div><div class="dn-plan-metric"><small>KEDALUWARSA</small><b>'+esc(exp)+'</b></div><div class="dn-plan-metric"><small>BATAS PER VIDEO</small><b>'+esc(sizeLabel)+'</b></div><div class="dn-plan-metric"><small>STATUS PAKET</small><b>Terhubung</b></div></div><div class="dn-quota"><div class="dn-quota-head"><span>KUOTA PEMROSESAN</span><b>'+used.toLocaleString('id-ID')+' / '+quota.toLocaleString('id-ID')+'</b></div><div class="dn-quota-track"><i style="width:'+quotaPct.toFixed(1)+'%"></i></div><div class="dn-quota-foot"><span>'+left.toLocaleString('id-ID')+' pemrosesan tersisa</span><span>'+quotaPct.toFixed(1)+'% digunakan</span></div></div><div class="dn-usage" id="dnSubscriptionUsage"><div class="dn-usage-title">TOTAL DATA USAGE</div><div class="dn-usage-total">Menghitung penggunaan data…</div></div></div>';
   loadSubscriptionUsage(token);
  }catch(e){el.textContent='Tidak dapat memuat status langganan saat ini.'}
 }
 window.goldenRefreshSubscription=loadCurrent;
 load();loadCurrent();
})();
