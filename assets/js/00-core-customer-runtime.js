
/* ============================================================
   CUSTOMER WEB CONTRACT — JANGAN UBAH STRUKTUR BACKEND
   UI boleh direvisi. API contract dan pemisahan 3 pilar tetap.
   ============================================================ */
// Prefer the same-origin Cloudflare Pages API proxy on the customer site.
// This avoids third-party-cookie restrictions in Safari and embedded browsers.
const GOLDEN_CUSTOMER_API_BASE = (
  location.hostname === 'dickynews.com' ||
  location.hostname === 'www.dickynews.com' ||
  location.hostname.endsWith('.pages.dev')
) ? `${location.origin}/api` : 'https://api.dickynews.com';
window.GOLDEN_PLATFORM = Object.freeze({
  pillar: 'customer-web',
  apiBase: GOLDEN_CUSTOMER_API_BASE,
  serviceCodes: Object.freeze({
    sdr: 'golden_hd_tiktok',
    hdr: 'golden_hdr_tiktok'
  }),
  endpoints: Object.freeze({
    health: '/health',
    settings: '/public/settings',
    claimKey: '/customer/claim',
    wallet: '/customer/wallet',
    logout: '/customer/logout',
    topup: '/customer/topup',
    upload: '/customer/jobs',
    job: '/customer/jobs/',
    analytics: '/public/tiktok-analytics'
  })
});
const file=document.getElementById('file'),drop=document.getElementById('drop'),title=document.getElementById('dropTitle'),text=document.getElementById('dropText'),modal=document.getElementById('modal'),close=document.getElementById('close'),buy=document.getElementById('buy'),sdrBtn=document.getElementById('sdrBtn'),hdrBtn=document.getElementById('hdrBtn');let selectedMode='sdr',selectedPrice=1,processing=false;

const servicePrices={sdr:1,hdr:7},serviceActive={sdr:true,hdr:false};let maxFileSizeBytes=4096*1024*1024; // fallback ceiling; public service and active subscription settings narrow this value.
function renderPrices(){
  const sdr=document.getElementById('sdrPrice'),hdr=document.getElementById('hdrPrice'),summary=document.getElementById('priceSummary');
  if(sdr)sdr.textContent='✓ USER VIP AKTIF';
  if(hdr)hdr.textContent='KLIK DISINI HDR';
  if(summary&&!summary.dataset.activePlan)summary.textContent='Belum ada paket';
  sdrBtn.disabled=!serviceActive.sdr;hdrBtn.disabled=false;
  sdrBtn.title=serviceActive.sdr?'':'Layanan ini sedang dinonaktifkan oleh admin.';hdrBtn.title='Klik untuk mendapatkan mesin HDR.';
  sdrBtn.setAttribute('aria-disabled',String(!serviceActive.sdr));hdrBtn.setAttribute('aria-disabled','false');
  if(!serviceActive[selectedMode]){const next=serviceActive.sdr?'sdr':(serviceActive.hdr?'hdr':null);if(next)selectedMode=next;}
}
async function loadPublicSettings(){
  try{
    const r=await fetch(GOLDEN_PLATFORM.apiBase+GOLDEN_PLATFORM.endpoints.settings,{cache:'no-store'});
    if(!r.ok)return;
    const d=await r.json();
    const services=Array.isArray(d.services)?d.services:(Array.isArray(d.items)?d.items:[]);
    const all=services.length?services:[d];
    for(const s of all){
      if(s.service_code===GOLDEN_PLATFORM.serviceCodes.sdr){if(Number.isFinite(Number(s.coin_cost)))servicePrices.sdr=Number(s.coin_cost);if(typeof s.is_active==='boolean')serviceActive.sdr=s.is_active;}
      if(s.service_code===GOLDEN_PLATFORM.serviceCodes.hdr){if(Number.isFinite(Number(s.coin_cost)))servicePrices.hdr=Number(s.coin_cost);serviceActive.hdr=false;}
      // Only the selected SDR service controls customer upload size. Inactive HDR settings must never cap SDR uploads.
      if(s.service_code===GOLDEN_PLATFORM.serviceCodes.sdr&&Number.isFinite(Number(s.max_file_size_bytes))&&Number(s.max_file_size_bytes)>0)maxFileSizeBytes=Math.min(maxFileSizeBytes,Number(s.max_file_size_bytes));
    }
    renderPrices();
  }catch(e){}
}
function showSubscriptionRequired(){
  modal.classList.add('show');
  close.style.display='block';
  close.textContent='Tutup';
  document.getElementById('modalTitle').textContent='Paket Langganan Diperlukan';
  document.getElementById('modalText').textContent='Silahkan beli kuota untuk menggunakan fitur unlimited.\nPilih paket langganan untuk mengaktifkan Inject TikTok HD Unlimited.';
  let action=document.getElementById('goToSubscription');
  if(!action){
    action=document.createElement('button');
    action.id='goToSubscription';
    action.type='button';
    action.className='btn btn-primary';
    action.style.cssText='display:block;width:100%;margin-top:12px;border-radius:14px;';
    action.textContent='Pilih Paket Langganan';
    document.getElementById('modalText').insertAdjacentElement('afterend',action);
    action.addEventListener('click',()=>{
      closeModal();
      const panel=document.getElementById('subscriptionPanel');
      if(panel){panel.scrollIntoView({behavior:'smooth',block:'center'});panel.style.outline='2px solid rgba(98,243,255,.8)';setTimeout(()=>panel.style.outline='',1800);}
    });
  }
  action.hidden=false;
}
function selectMode(mode,price){
  if(!customerAuthenticated){
    showSubscriptionRequired();
    return;
  }
  const existingAction=document.getElementById('goToSubscription');
  if(existingAction)existingAction.hidden=true;
  if(!serviceActive[mode]){modal.classList.add('show');close.style.display='block';document.getElementById('modalTitle').textContent='Layanan Tidak Tersedia';document.getElementById('modalText').textContent='Layanan ini sedang dinonaktifkan oleh admin. Silakan pilih mode lain.';return}
  selectedMode=mode;selectedPrice=servicePrices[mode]??price;
  sdrBtn.classList.toggle('active',mode==='sdr');
  hdrBtn.classList.toggle('active',mode==='hdr');
  file.value='';
  file.click();
}
sdrBtn.onclick=()=>selectMode('sdr',servicePrices.sdr);
document.getElementById('methodProcessingButton').addEventListener('click',()=>{document.getElementById('sdrBtn').click();});
hdrBtn.onclick=()=>{const message=encodeURIComponent('Halo Bang, Saya Mau Mesin HDR');window.open('https://wa.me/6289616438173?text='+message,'_blank','noopener,noreferrer');};
renderPrices();

const dnProgressState={startedAt:0,lastActivityAt:0,lastSampleAt:0,lastLoaded:0,rate:0,mode:'upload',timer:null};
function dnFormatBytes(v){const n=Math.max(0,Number(v)||0);if(n<1024)return n.toFixed(0)+' B';const u=['KB','MB','GB','TB'];let x=n/1024,i=0;while(x>=1024&&i<u.length-1){x/=1024;i++;}return x.toFixed(x>=100?0:x>=10?1:2)+' '+u[i];}
function dnFormatDuration(v){if(!Number.isFinite(v)||v<0)return '—';const s=Math.ceil(v),h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return h?String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(r).padStart(2,'0'):String(m).padStart(2,'0')+':'+String(r).padStart(2,'0');}
function dnSetStage(mode){const idx={upload:0,processing:1,download:2,done:3,error:3}[mode]??0;document.querySelectorAll('#dnProgressPanel .dn-progress-step').forEach((e,i)=>{e.classList.toggle('done',i<idx||mode==='done');e.classList.toggle('active',i===idx&&mode!=='done'&&mode!=='error');});const s=document.getElementById('dnProgressStage');if(s)s.textContent=({upload:'UPLOAD VIDEO',processing:'PEMROSESAN SERVER',download:'DOWNLOAD HASIL',done:'SELESAI',error:'PERLU PERHATIAN'}[mode]||'PROSES VIDEO');const b=document.getElementById('dnProgressServerStatus');if(b)b.textContent=({upload:'MENGIRIM',processing:'MEMPROSES',download:'MENGIRIM HASIL',done:'SELESAI',error:'GANGGUAN'}[mode]||'AKTIF');}
function dnStartProgress(mode,file,label){dnProgressState.startedAt=Date.now();dnProgressState.lastActivityAt=Date.now();dnProgressState.lastSampleAt=0;dnProgressState.lastLoaded=0;dnProgressState.rate=0;dnProgressState.mode=mode;const p=document.getElementById('dnProgressPanel');if(p)p.hidden=false;const n=document.getElementById('dnProgressFileName');if(n)n.textContent=file?.name||'Video hasil pemrosesan';const z=document.getElementById('dnProgressFileSize');if(z)z.textContent=file?.size?'Ukuran file '+dnFormatBytes(file.size):'Ukuran file menunggu informasi server';const t=document.getElementById('dnProgressTransfer');if(t)t.textContent=file?.size?'0 B / '+dnFormatBytes(file.size):'Menunggu ukuran transfer';dnSetStage(mode);setProgress(0,label,{mode,detail:'Koneksi sedang disiapkan.'});dnStopProgressTicker();dnProgressState.timer=setInterval(()=>{const el=document.getElementById('dnProgressElapsed');if(el)el.textContent=dnFormatDuration((Date.now()-dnProgressState.startedAt)/1000);const idle=(Date.now()-dnProgressState.lastActivityAt)/1000,h=document.getElementById('dnProgressHint'),m=dnProgressState.mode;if(h){if(m==='processing')h.textContent=idle>8?'Server belum mengirim perubahan angka. Pemantauan job tetap aktif dan waktu proses terus dihitung.':'Server dipantau berkala. Indikator bergerak selama sesi masih berlangsung.';else if((m==='upload'||m==='download')&&idle>5)h.textContent='Belum ada paket data baru. Jaringan mungkin lambat; koneksi tetap dipantau.';}},1000);}
function dnStopProgressTicker(){if(dnProgressState.timer){clearInterval(dnProgressState.timer);dnProgressState.timer=null;}}
function dnSetProgress(p,label,d={}){const n=Math.max(0,Math.min(100,Number(p)||0)),m=d.mode||dnProgressState.mode||'upload';dnProgressState.mode=m;dnProgressState.lastActivityAt=Date.now();const panel=document.getElementById('dnProgressPanel');if(panel)panel.hidden=false;const tr=document.getElementById('dnProgressTrack'),bar=document.getElementById('dnProgressBar');if(tr){tr.classList.add('active');tr.classList.remove('indeterminate');}if(bar)bar.style.width=n+'%';const pc=document.getElementById('dnProgressPercent');if(pc)pc.textContent=Math.round(n)+'%';const l=document.getElementById('dnProgressLabel');if(l)l.textContent=label||'Memproses';const tx=document.getElementById('modalText');if(tx)tx.textContent=(label||'Memproses')+' '+Math.round(n)+'%.';if(d.detail){const h=document.getElementById('dnProgressHint');if(h)h.textContent=d.detail;}if(d.loaded!=null&&d.total>0){const t=document.getElementById('dnProgressTransfer');if(t)t.textContent=dnFormatBytes(d.loaded)+' / '+dnFormatBytes(d.total);const s=document.getElementById('dnProgressSpeed');if(s)s.textContent=d.speed?dnFormatBytes(d.speed)+'/s':'Mengukur kecepatan…';const r=document.getElementById('dnProgressRate');if(r)r.textContent=d.speed?dnFormatBytes(d.speed)+'/s':'Mengukur…';const e=document.getElementById('dnProgressEta');if(e)e.textContent=d.eta!=null?dnFormatDuration(d.eta):'Menghitung…';const z=document.getElementById('dnProgressFileSize');if(z)z.textContent='Ukuran transfer '+dnFormatBytes(d.total);}dnSetStage(m);}
function dnSetIndeterminateProgress(mode,label,detail){
  dnProgressState.mode=mode;dnProgressState.lastActivityAt=Date.now();
  const p=document.getElementById('dnProgressPanel');if(p)p.hidden=false;
  const t=document.getElementById('dnProgressTrack'),b=document.getElementById('dnProgressBar');
  if(t)t.classList.add('active','indeterminate');if(b)b.style.width='34%';
  const pc=document.getElementById('dnProgressPercent');if(pc)pc.textContent='—';
  const l=document.getElementById('dnProgressLabel');if(l)l.textContent=label||'Memproses';
  const tx=document.getElementById('modalText');if(tx)tx.textContent=label||'Memproses';
  const h=document.getElementById('dnProgressHint');if(h)h.textContent=detail||'Aktivitas tetap dipantau. Waktu proses terus berjalan.';
  const speed=document.getElementById('dnProgressSpeed');if(speed)speed.textContent='Menunggu data';
  const rate=document.getElementById('dnProgressRate');if(rate)rate.textContent='—';
  const eta=document.getElementById('dnProgressEta');if(eta)eta.textContent='Menunggu';
  dnSetStage(mode);
}
function setProgress(p,label,details){dnSetProgress(p,label,details||{});}
function dnUpdateTransfer(mode,loaded,total,label){
  const now=Date.now(),bytes=Math.max(0,Number(loaded)||0),all=Math.max(0,Number(total)||0);
  let speed=0;
  if(dnProgressState.lastSampleAt&&now>dnProgressState.lastSampleAt){
    const dt=(now-dnProgressState.lastSampleAt)/1000,delta=bytes-dnProgressState.lastLoaded;
    if(dt>0&&delta>=0)speed=delta/dt;
  }
  if(speed>0)dnProgressState.rate=speed;
  dnProgressState.lastSampleAt=now;dnProgressState.lastLoaded=bytes;dnProgressState.lastActivityAt=now;
  const pct=all>0?Math.max(0,Math.min(100,bytes/all*100)):0;
  const eta=all>bytes&&dnProgressState.rate>0?(all-bytes)/dnProgressState.rate:null;
  dnSetProgress(pct,label||'Transfer berlangsung',{mode,loaded:bytes,total:all,speed:dnProgressState.rate,eta,detail:all>0?'Data diterima '+dnFormatBytes(bytes)+' dari '+dnFormatBytes(all)+'.':'Transfer berlangsung; ukuran total belum tersedia.'});
  const track=document.getElementById('dnProgressTrack');if(track)track.classList.remove('indeterminate');
  const pc=document.getElementById('dnProgressPercent');if(pc)pc.textContent=all>0?Math.floor(pct)+'%':'—';
}
function dnSetErrorProgress(label,detail){
  dnProgressState.mode='error';dnProgressState.lastActivityAt=Date.now();
  const track=document.getElementById('dnProgressTrack');if(track){track.classList.remove('indeterminate');track.classList.add('active');}
  const pc=document.getElementById('dnProgressPercent');if(pc)pc.textContent='!';
  const l=document.getElementById('dnProgressLabel');if(l)l.textContent=label||'Proses terhenti';
  const h=document.getElementById('dnProgressHint');if(h)h.textContent=detail||'Periksa koneksi dan status pekerjaan.';
  dnSetStage('error');dnStopProgressTicker();
}
function dnFormatApiDetail(value,fallback){
  if(value==null)return fallback||'Permintaan gagal.';
  if(typeof value==='string')return value;
  if(typeof value==='object')return String(value.message||value.msg||value.error||value.detail||JSON.stringify(value));
  return String(value);
}
function formatApiDetail(value,fallback){return dnFormatApiDetail(value,fallback);}
const DN_TG_KEY_NAME='dickynews_telegram_free_key';
const dnTgPanel=document.getElementById('dnTelegramFreePanel');
const dnTgState=document.getElementById('dnTgState');
const dnTgMessage=document.getElementById('dnTgMessage');
const dnTgQuota=document.getElementById('dnTgQuota');
const dnTgConnect=document.getElementById('dnTgConnect');
const dnTgJoin=document.getElementById('dnTgJoin');
const dnTgVerify=document.getElementById('dnTgVerify');
function dnTgKey(){try{return localStorage.getItem(DN_TG_KEY_NAME)||''}catch(e){return ''}}
function dnTgHeaders(){const key=dnTgKey();return key?{'X-Telegram-Free-Key':key,'Accept':'application/json'}:{'Accept':'application/json'}}
function dnTgRender(data){
 if(!dnTgPanel)return;
 if(!data||!data.linked){
  dnTgState.textContent=data&&data.pending?'MENUNGGU TELEGRAM':'BELUM TERHUBUNG';
  dnTgMessage.textContent=data&&data.pending?'Buka bot Telegram dari tautan yang sudah dibuat, tekan Start, lalu kembali ke halaman ini.':'Hubungkan Telegram, gabung channel resmi, lalu verifikasi keanggotaan.';
  dnTgConnect.style.display='inline-flex';dnTgJoin.style.display='inline-flex';dnTgVerify.style.display='none';dnTgQuota.textContent='— / 3';
  return false;
 }
 dnTgState.textContent=data.is_member?'TERVERIFIKASI':'BELUM FOLLOW CHANNEL';
 dnTgMessage.textContent=data.is_member?'Telegram terhubung. Akses Inject Gratis aktif.':'Telegram terhubung. Gabung @dickynewsofficial lalu tekan Verifikasi Channel.';
 dnTgConnect.style.display='none';dnTgJoin.style.display=data.is_member?'none':'inline-flex';dnTgVerify.style.display=data.is_member?'none':'inline-flex';
 dnTgQuota.textContent=String(data.used_24h??0)+' / '+String(data.quota_limit??3)+' terpakai';
 return !!data.is_member;
}
async function dnTgRefresh(){
 const key=dnTgKey();
 if(!key){dnTgRender(null);return null}
 try{
  const r=await fetch(GOLDEN_PLATFORM.apiBase+'/public/telegram-free/status',{cache:'no-store',headers:dnTgHeaders()});
  const d=await r.json().catch(()=>({}));
  if(!r.ok){if(r.status===401){localStorage.removeItem(DN_TG_KEY_NAME);dnTgRender(null);return null}throw new Error(formatApiDetail(d.detail,'HTTP '+r.status))}
  dnTgRender(d);return d;
 }catch(e){dnTgMessage.textContent='Status Telegram belum dapat dimuat. Periksa koneksi lalu coba lagi.';return null}
}
if(dnTgConnect)dnTgConnect.addEventListener('click',async()=>{
 dnTgConnect.disabled=true;dnTgMessage.textContent='Membuat tautan penghubung aman…';
 try{
  const r=await fetch(GOLDEN_PLATFORM.apiBase+'/public/telegram-free/link/start',{method:'POST',cache:'no-store',headers:{Accept:'application/json'}});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(formatApiDetail(d.detail,'HTTP '+r.status));
  localStorage.setItem(DN_TG_KEY_NAME,d.browser_key);
  window.open(d.bot_url,'_blank','noopener');
  dnTgMessage.textContent='Bot Telegram dibuka. Tekan Start di bot, lalu tunggu status terhubung di halaman ini.';
  await dnTgRefresh();
  for(let i=0;i<120;i++){
   await new Promise(resolve=>setTimeout(resolve,3000));
   const status=await dnTgRefresh();
   if(status&&status.linked)break;
  }
 }catch(e){dnTgMessage.textContent=e.message||'Gagal membuat tautan Telegram.'}
 finally{dnTgConnect.disabled=false}
});
if(dnTgVerify)dnTgVerify.addEventListener('click',async()=>{
 dnTgVerify.disabled=true;dnTgMessage.textContent='Memeriksa keanggotaan channel…';
 try{
  const r=await fetch(GOLDEN_PLATFORM.apiBase+'/public/telegram-free/verify',{method:'POST',cache:'no-store',headers:dnTgHeaders()});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(formatApiDetail(d.detail,'HTTP '+r.status));
  await dnTgRefresh();
  if(!d.is_member)dnTgMessage.textContent='Belum terdeteksi sebagai anggota @dickynewsofficial. Gabung channel lalu verifikasi ulang.';
 }catch(e){dnTgMessage.textContent=e.message||'Verifikasi gagal.'}
 finally{dnTgVerify.disabled=false}
});
dnTgRefresh();
async function uploadFreeVideo(f){
 if(processing||customerAuthenticated||!f)return;
 await freeMaxSettingsPromise;
 if(f.size>freeMaxBytes){showFreeSizeLimit();freeInjectFile.value='';return;}
 if(!/\.(mp4|mov|webm|mkv)$/i.test(f.name)){showModal('Format Video Tidak Didukung','Pilih video MP4, MOV, WEBM, atau MKV.');freeInjectFile.value='';return;}
 const tgStatus=await dnTgRefresh();
 if(!tgStatus||!tgStatus.linked){showModal('Hubungkan Telegram','Hubungkan akun Telegram melalui panel Inject Gratis sebelum mengunggah video.');freeInjectFile.value='';return;}
 if(!tgStatus.is_member){showModal('Wajib Follow Channel','Gabung @dickynewsofficial, lalu tekan Verifikasi Channel sebelum mengunggah video.');freeInjectFile.value='';return;}
 if(Number(tgStatus.remaining)<=0){showModal('Kuota Gratis Habis','Kuota gratis 3 encode dalam 24 jam sudah digunakan. Silakan tunggu kuota diperbarui atau pilih paket langganan.');freeInjectFile.value='';return;}
 processing=true;modal.classList.add('show');close.style.display='block';close.textContent='Tutup Tampilan Proses';
 document.getElementById('modalTitle').textContent='Inject Gratis · Dicky News Method';
 dnStartProgress('upload',f,'Mengunggah video gratis ke server');
 let jobId=null,token=null;
 try{
  const fd=new FormData();fd.append('file',f,f.name);
  const data=await new Promise((resolve,reject)=>{
   const xhr=new XMLHttpRequest();xhr.open('POST',GOLDEN_PLATFORM.apiBase+'/public/telegram-free/jobs',true);xhr.timeout=15*60*1000;
   const key=dnTgKey();if(key)xhr.setRequestHeader('X-Telegram-Free-Key',key);
   xhr.upload.onprogress=e=>dnUpdateTransfer('upload',e.loaded,e.total,'Mengunggah video gratis');
   xhr.onerror=()=>reject(new Error('Koneksi upload gratis terputus. Periksa jaringan.'));
   xhr.ontimeout=()=>reject(new Error('Upload gratis melewati batas waktu 15 menit.'));
   xhr.onload=()=>{let d={};try{d=JSON.parse(xhr.responseText||'{}')}catch(e){}
    if(xhr.status<200||xhr.status>=300){if(xhr.status===413)return reject(new Error('Ukuran video melebihi batas gratis yang ditetapkan admin.'));if(d.detail==='TELEGRAM_CHANNEL_REQUIRED')return reject(new Error('Keanggotaan channel tidak aktif. Verifikasi ulang Telegram.'));return reject(new Error(formatApiDetail(d.detail,'HTTP '+xhr.status)));}
    resolve(d);
   };xhr.send(fd);
  });
  jobId=data.job_id;token=data.token;
  if(!jobId||!token)throw new Error('Server belum memberikan akses job gratis.');
  dnSetIndeterminateProgress('processing','Upload diterima · menunggu ULTIMATE','File sudah diterima server. Antrean dan worker sedang dipantau; indikator aktivitas tetap bergerak.');
  let downloadUrl=null;
  for(let i=0;i<180;i++){
   await new Promise(resolve=>setTimeout(resolve,2000));
   const sr=await fetch(GOLDEN_PLATFORM.apiBase+'/public/telegram-free/jobs/'+encodeURIComponent(jobId)+'?token='+encodeURIComponent(token),{cache:'no-store'});
   const d=await sr.json().catch(()=>({}));
   if(!sr.ok)throw new Error(formatApiDetail(d.detail,'HTTP '+sr.status));
   const st=String(d.status||'').toLowerCase(),p=normalizeProgress(d);
   const label=d.progress_label||d.stage_label||({queued:'Video masuk antrean, menunggu worker…',processing:'ULTIMATE sedang memproses video…',running:'ULTIMATE sedang memproses video…'}[st]||'ULTIMATE sedang memproses video…');
   if(p!==null)setProgress(p,label,{mode:'processing',detail:'Persentase aktual dari server. Waktu dan pemantauan tetap berjalan.'});
   else dnSetIndeterminateProgress('processing',label,'ULTIMATE sedang bekerja. Server belum mengirim persentase; animasi aktivitas dan waktu tetap berjalan.');
   if(d.download_url&&['completed','complete','done','success','finished'].includes(st)){downloadUrl=d.download_url;break;}
   if(['failed','error','cancelled','canceled'].includes(st))throw new Error(d.error||'Proses video gagal di server.');
  }
  if(!downloadUrl)throw new Error('Proses masih berjalan. Periksa kembali riwayat beberapa saat lagi.');
  dnStartProgress('download',null,'Mengunduh hasil video');
  const target=downloadUrl.startsWith('http')?downloadUrl:(GOLDEN_PLATFORM.apiBase+(downloadUrl.startsWith('/')?'':'/')+downloadUrl);
  const blob=await new Promise((resolve,reject)=>{
   const xhr=new XMLHttpRequest();xhr.open('GET',target,true);xhr.responseType='blob';xhr.timeout=15*60*1000;
   xhr.onprogress=e=>dnUpdateTransfer('download',e.loaded,e.total,'Mengunduh hasil video');
   xhr.onerror=()=>reject(new Error('Koneksi terputus saat mengunduh hasil.'));
   xhr.ontimeout=()=>reject(new Error('Unduhan melewati batas waktu 15 menit.'));
   xhr.onload=()=>{if(xhr.status<200||xhr.status>=300)return reject(new Error('Unduhan gagal (HTTP '+xhr.status+').'));if(!(xhr.response instanceof Blob)||!xhr.response.size)return reject(new Error('File hasil kosong.'));resolve(xhr.response);};
   xhr.send();
  });
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='dickynews.com - dicky news method - '+f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
  setProgress(100,'Unduhan selesai',{mode:'done',loaded:blob.size,total:blob.size,detail:'File hasil sudah diterima browser dan unduhan telah dimulai.'});
  dnStopProgressTicker();document.getElementById('modalTitle').textContent='Inject Gratis Berhasil';
  document.getElementById('modalText').textContent='Hasil video berhasil diproses dan unduhan telah dimulai.';close.style.display='block';
  await dnTgRefresh();
 }catch(e){
  if(e.message==='FREE_SIZE_LIMIT')showFreeSizeLimit();
  else{document.getElementById('modalTitle').textContent='Inject Gratis';dnSetErrorProgress('Proses terhenti',e.message||'Gagal memproses video.');document.getElementById('modalText').textContent=e.message||'Gagal memproses video.';close.style.display='block';}
 }finally{processing=false;freeInjectFile.value='';}
}
function extractJobId(d){
  return d?.job_id ?? d?.id ?? d?.job?.id ?? d?.job?.job_id ?? d?.data?.job_id ?? d?.data?.id ?? null;
}
function extractDownload(d){
  return d?.download_url ?? d?.output_url ?? d?.result_url ?? d?.job?.download_url ?? d?.job?.output_url ?? d?.data?.download_url ?? d?.data?.output_url ?? null;
}
function normalizeProgress(d){const raw=d?.progress??d?.percent??d?.percentage??d?.job?.progress??d?.job?.percent??d?.data?.progress;if(typeof raw==='number'&&Number.isFinite(raw))return Math.max(0,Math.min(100,raw<=1?raw*100:raw));if(typeof raw==='string'){const n=parseFloat(raw);if(!Number.isNaN(n))return Math.max(0,Math.min(100,n<=1?n*100:n));}const st=String(d?.status??d?.job?.status??d?.data?.status??'').toLowerCase();if(['completed','complete','done','success','finished'].includes(st))return 100;return null;}
async function pollJob(jobId){for(let i=0;i<180;i++){await new Promise(r=>setTimeout(r,2000));const r=await fetch(GOLDEN_PLATFORM.apiBase+GOLDEN_PLATFORM.endpoints.job+encodeURIComponent(jobId),{credentials:'include',headers:customerAuthHeaders()});let d={};try{d=await r.json()}catch(e){}if(!r.ok)throw new Error(formatApiDetail(d.detail,'HTTP '+r.status));const p=normalizeProgress(d),st=String(d?.status??d?.job?.status??d?.data?.status??'').toLowerCase(),label=d?.progress_label||d?.stage_label||d?.message||({queued:'Video masuk antrean, menunggu worker…',pending:'Menunggu antrean pemrosesan…',processing:'ULTIMATE sedang memproses video…',running:'ULTIMATE sedang memproses video…'}[st]||'ULTIMATE sedang memproses video…');if(p!==null)setProgress(p,label,{mode:'processing',detail:'Persentase berasal dari status job server. Waktu proses dan aktivitas pemantauan tetap berjalan.'});else dnSetIndeterminateProgress('processing',label,'ULTIMATE sedang bekerja. Server belum menyediakan persentase tahap ini; animasi aktivitas dan waktu berjalan tetap diperbarui.');const url=extractDownload(d);if(url&&(p===null||p>=100||['completed','complete','done','success','finished'].includes(st)))return url;if(['failed','error','cancelled','canceled'].includes(st))throw new Error(d?.error||d?.detail||'Proses video gagal di server.');}throw new Error('Proses server melebihi batas waktu pemantauan.');}


const freeInjectBtn=document.getElementById('freeInjectBtn');
const freeInjectFile=document.getElementById('freeInjectFile');
let freeMaxFileSizeMb=50;
let freeMaxBytes=freeMaxFileSizeMb*1024*1024;
let freeMaxSettingsLoaded=false;
async function loadFreeMaxSettings(){
  try{
    const response=await fetch(GOLDEN_PLATFORM.apiBase+'/public/free-inject/settings',{cache:'no-store',headers:{Accept:'application/json'}});
    if(!response.ok)return;
    const data=await response.json();
    const candidate=Number(data.max_file_size_mb??data.max_mb??(Number(data.max_file_size_bytes)>0?Number(data.max_file_size_bytes)/1048576:NaN));
    if(Number.isFinite(candidate)&&candidate>=1&&candidate<=4096){
      freeMaxFileSizeMb=candidate;
      freeMaxBytes=candidate*1024*1024;
      freeMaxSettingsLoaded=true;
    }
  }catch(e){
    /* Backend tetap menjadi sumber validasi final jika pengaturan publik tidak dapat dimuat. */
  }
}
const freeMaxSettingsPromise=loadFreeMaxSettings();
function updateFreeInjectVisibility(){const wrap=document.getElementById('freeInjectWrap');if(wrap)wrap.hidden=!!customerAuthenticated;}
function showFreeSizeLimit(){
  const limitLabel=(Number.isInteger(freeMaxFileSizeMb)?String(freeMaxFileSizeMb):String(Number(freeMaxFileSizeMb.toFixed(2))))+'MB';
  showModal('Batas Inject Gratis','Ukuran Maksimal Mode Gratis adalah '+limitLabel+', silakan pilih paket langganan yang sesuai untuk batas ukuran lebih besar.');
  close.style.display='block';
  close.textContent='Tutup';
  const box=document.querySelector('.modal-box');
  const old=document.getElementById('freeTopupLink');if(old)old.remove();
  const link=document.createElement('a');link.id='freeTopupLink';link.className='btn btn-primary free-topup-link';
  link.href='#subscriptionPanel';link.onclick=function(e){e.preventDefault();closeModal();document.getElementById('subscriptionPanel')?.scrollIntoView({behavior:'smooth',block:'start'});};
  link.target='_blank';link.rel='noopener noreferrer';
  link.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20.52 3.48A11.78 11.78 0 0 0 12.13 0C5.57 0 .23 5.34.23 11.9c0 2.1.55 4.15 1.6 5.96L0 24l6.3-1.65a11.9 11.9 0 0 0 5.82 1.48h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.51-8.45ZM12.13 21.8a9.9 9.9 0 0 1-5.05-1.39l-.36-.21-3.74.98 1-3.65-.24-.37a9.85 9.85 0 1 1 8.39 4.64Zm5.41-7.39c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.79-1.49-1.76-1.66-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.5 1.71.64.72.23 1.37.2 1.89.12.58-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z"/></svg><span>Lihat Paket Langganan</span>';
  box.appendChild(link);
}
/* Browser geolocation intentionally removed. */

/* Free uses the shared detailed progress workflow defined above. */

if(freeInjectBtn&&freeInjectFile){
  freeInjectBtn.addEventListener('click',()=>{if(!customerAuthenticated)freeInjectFile.click();});
  freeInjectFile.addEventListener('change',()=>{
    const f=freeInjectFile.files&&freeInjectFile.files[0];
    if(!f)return;
    /* Precheck on file selection, before any upload request is created. */
    if(freeMaxSettingsLoaded&&f.size>freeMaxBytes){showFreeSizeLimit();freeInjectFile.value='';return;}
    uploadFreeVideo(f);
  });
}

async function dnPrepareUltimateVideo(f){
  if(processing||!f)return;
  const supportedVideoExt=/\.(mp4|mov|m4v|webm|mkv)$/i.test(f.name);
  const supportedVideoMime=!f.type||/^video\/(mp4|quicktime|x-m4v|webm|x-matroska|matroska|mkv)$/i.test(f.type);
  if(!supportedVideoExt||!supportedVideoMime){file.value='';showModal('Format Video Tidak Didukung','Pilih video MP4, MOV, WEBM, atau MKV.');return;}
  if(!serviceActive[selectedMode]){file.value='';showModal('Layanan Tidak Tersedia','Mode yang dipilih sedang dinonaktifkan oleh admin.');return;}
  if(f.size>maxFileSizeBytes){file.value='';showModal('Ukuran Video Melebihi Batas','Ukuran file '+dnFormatSize(f.size)+', sedangkan batas layanan '+dnFormatSize(maxFileSizeBytes)+'. Pilih file yang lebih kecil.');return;}
  uploadVideo(f);
}

async function uploadVideo(f){
  if(processing)return;
  if(!f)return;
  processing=true;
  modal.classList.add('show');close.style.display='none';close.textContent='Tutup';
  document.getElementById('modalTitle').textContent=selectedMode==='hdr'?'HDR + Inject TikTok HD':'Inject TikTok HD';
  dnStartProgress('upload',f,'Mengunggah video ke server');
  try{
    const fd=new FormData();
    fd.append('service_code',GOLDEN_PLATFORM.serviceCodes[selectedMode]);
    fd.append('file',f,f.name);
    const xhr=new XMLHttpRequest();
    const response=await new Promise((resolve,reject)=>{
      xhr.open('POST','https://103-235-74-92.sslip.io'+GOLDEN_PLATFORM.endpoints.upload,true);
      xhr.withCredentials=true;
      xhr.timeout=15*60*1000;
      const sessionToken=localStorage.getItem('golden_customer_session_token');if(sessionToken)xhr.setRequestHeader('Authorization','Bearer '+sessionToken);
      xhr.upload.onprogress=e=>{
        dnUpdateTransfer('upload',e.loaded,e.total,'Mengunggah video ke server');
      };
      xhr.onerror=()=>reject(new Error('Browser gagal menyelesaikan koneksi ke Golden API. Periksa jaringan, TLS/CORS, lalu cek status job sebelum mengunggah ulang.'));
      xhr.ontimeout=()=>reject(new Error('Upload melewati batas waktu 15 menit. Periksa status job sebelum mencoba lagi agar tidak membuat job ganda.'));
      xhr.onabort=()=>reject(new Error('Upload dibatalkan oleh browser. Periksa status job sebelum mencoba lagi.'));
      xhr.onload=()=>{
        let d={};try{d=JSON.parse(xhr.responseText||'{}')}catch(e){}
        if(xhr.status<200||xhr.status>=300)return reject(new Error(formatApiDetail(d.detail,'HTTP '+xhr.status)));
        resolve(d);
      };
      xhr.send(fd);
    });
    dnSetIndeterminateProgress('processing','Upload selesai · menunggu ULTIMATE','Server sudah menerima video. Menunggu worker dan pemrosesan.');
    let url=extractDownload(response);
    const jobId=extractJobId(response);
    if(!url && jobId)url=await pollJob(jobId);
    if(!url)throw new Error('Server menerima job tetapi belum memberikan ID job atau link hasil download.');
    dnSetIndeterminateProgress('download','Pemrosesan selesai · menyiapkan unduhan','Hasil sudah siap. Menyiapkan transfer file kembali ke perangkat Anda.');
    close.style.display='none';
    document.getElementById('modalTitle').textContent='Proses Berhasil';
    document.getElementById('modalText').textContent='Pemrosesan video selesai 100%. Menyiapkan unduhan otomatis…';
    close.style.display='block';close.textContent='Tutup Tampilan Proses';
    const old=document.getElementById('downloadResult');if(old)old.remove();
    const a=document.createElement('button');a.id='downloadResult';
    a.type='button';
    a.className='btn btn-primary';a.style.display='block';a.style.width='100%';a.style.textAlign='center';a.style.marginTop='14px';a.textContent='MENGUNDUH 0%';
    let downloadBusy=false,downloadComplete=false;
    async function downloadResultNow(){
      if(downloadBusy||downloadComplete)return;
      downloadBusy=true;a.disabled=true;a.textContent='MENGUNDUH...';
      close.style.display='none';
      document.getElementById('modalTitle').textContent='Mengunduh hasil video';
      dnStartProgress('download',null,'Mengunduh hasil video');
      let objectUrl=null;
      let transferComplete=false;
      try{
        const downloadUrl=jobId
          ? `${GOLDEN_PLATFORM.apiBase}${GOLDEN_PLATFORM.endpoints.job}${encodeURIComponent(jobId)}/download`
          : (url.startsWith('http')?url:(GOLDEN_PLATFORM.apiBase+(url.startsWith('/')?'':'/')+url));
        const blob=await new Promise((resolve,reject)=>{
          const xhr=new XMLHttpRequest();
          xhr.open('GET',downloadUrl,true);
          xhr.withCredentials=true;
          const sessionToken=localStorage.getItem('golden_customer_session_token');if(sessionToken)xhr.setRequestHeader('Authorization','Bearer '+sessionToken);
          xhr.responseType='blob';
          xhr.onprogress=e=>{dnUpdateTransfer('download',e.loaded,e.total,'Mengunduh hasil video');if(e.lengthComputable&&e.total>0)a.textContent='MENGUNDUH '+Math.floor(e.loaded/e.total*100)+'%';else a.textContent='MENGUNDUH...';};
          xhr.onerror=()=>reject(new Error('Koneksi terputus saat mengunduh.'));
          xhr.onabort=()=>reject(new Error('Unduhan dibatalkan.'));
          xhr.onload=()=>{
            if(xhr.status<200||xhr.status>=300){
              const reader=new FileReader();
              reader.onload=()=>{let detail='HTTP '+xhr.status;try{const d=JSON.parse(reader.result||'{}');detail=d.detail||detail}catch(e){}reject(new Error(detail));};
              reader.onerror=()=>reject(new Error('HTTP '+xhr.status));
              if(xhr.response instanceof Blob)reader.readAsText(xhr.response);else reject(new Error('HTTP '+xhr.status));
              return;
            }
            if(!(xhr.response instanceof Blob)||!xhr.response.size)return reject(new Error('File hasil kosong.'));
            resolve(xhr.response);
          };
          xhr.send();
        });
        transferComplete=true;
        objectUrl=URL.createObjectURL(blob);
        const save=document.createElement('a');
        save.href=objectUrl;save.download='dickynews.com - dicky news method - '+f.name;
        save.style.display='none';document.body.appendChild(save);save.click();save.remove();
        setProgress(100,'Unduhan selesai',{mode:'done',loaded:blob.size,total:blob.size,detail:'Seluruh data video sudah diterima browser. Mengonfirmasi pembersihan file server…'});dnStopProgressTicker();
        a.textContent='UNDUHAN SELESAI · 100%';
        document.getElementById('modalTitle').textContent='Unduhan selesai 100%';
        document.getElementById('modalText').textContent='Seluruh data video sudah diterima browser. Mengonfirmasi pembersihan file server…';
        if(jobId){
          const ack=await fetch(`${GOLDEN_PLATFORM.apiBase}${GOLDEN_PLATFORM.endpoints.job}${encodeURIComponent(jobId)}/download/ack`,{
            method:'POST',credentials:'include',cache:'no-store',headers:customerAuthHeaders()
          });
          if(!ack.ok){
            let detail='HTTP '+ack.status;try{const d=await ack.json();detail=d.detail||detail}catch(e){}
            throw new Error('Video sudah diterima browser, tetapi pembersihan file server belum terkonfirmasi ('+detail+').');
          }
          await Promise.allSettled([loadJobHistory()]);
        }
        downloadComplete=true;
        a.disabled=true;
        close.style.display='block';
        document.getElementById('modalText').textContent='Terima kasih 😊';
      }catch(e){
        let failureNote='';
        if(!transferComplete&&jobId){
          try{
            const failUrl=`${GOLDEN_PLATFORM.apiBase}${GOLDEN_PLATFORM.endpoints.job}${encodeURIComponent(jobId)}/download/fail`;
            const fr=await fetch(failUrl,{method:'POST',credentials:'include',cache:'no-store',headers:customerAuthHeaders()});
            const result=await fr.json().catch(()=>({}));
            if(fr.ok&&result.ok){
              failureNote=result.refunded
                ?' File server dibersihkan; kuota dikembalikan jika berlaku.'
                :' Penanganan refund sudah tercatat dan file server dibersihkan.';
              await Promise.allSettled([loadWallet(),loadJobHistory()]);
            }else{
              failureNote=' Refund belum terkonfirmasi ('+(result.detail||('HTTP '+fr.status))+'); hubungi admin.';
            }
          }catch(refundError){
            failureNote=' API refund tidak dapat dijangkau; saldo perlu diperiksa admin.';
          }
        }
        dnSetErrorProgress('Unduhan belum selesai',e.message||'Koneksi terputus.');
        document.getElementById('modalTitle').textContent='Unduhan belum selesai';
        document.getElementById('modalText').textContent='Unduhan gagal: '+(e.message||'Kesalahan jaringan')+'.'+failureNote+(transferComplete?' Transfer video sudah diterima browser; refund tidak diminta.':' Tekan tombol untuk mencoba lagi.');
        a.textContent='COBA UNDUH LAGI';
        close.style.display='block';
      }finally{
        if(objectUrl)setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);
        downloadBusy=false;
        if(!downloadComplete)a.disabled=false;
      }
    }
    a.onclick=downloadResultNow;
    document.querySelector('.modal-box').appendChild(a);
    // Mulai unduhan otomatis setelah job selesai; tombol tetap tersedia jika browser/jaringan gagal.
    setTimeout(()=>{downloadResultNow();},0);
    await loadWallet();
    await loadJobHistory();
  }catch(e){
    dnSetErrorProgress('Proses belum selesai',e.message||'Proses mengalami kendala.');
    const timedOut=String(e?.message||'').includes('melebihi batas waktu pemantauan');
    document.getElementById('modalTitle').textContent=timedOut?'Job Masih Menunggu':'Proses Gagal';
    document.getElementById('modalText').textContent=timedOut?'Server belum memberikan hasil dalam 6 menit. Job tidak otomatis dianggap gagal; periksa statusnya di Riwayat Pemrosesan dan muat ulang beberapa saat lagi.':(e.message||'Gagal memproses video.');
    const old=document.getElementById('downloadResult');if(old)old.remove();
    close.style.display='block';
    // Refresh authoritative wallet/history after any upload or processing error;
    // a backend failure may already have refunded COIN or finalized the job.
    await Promise.allSettled([loadWallet(),loadJobHistory()]);
  }finally{processing=false;}
}


file.onchange=()=>{const f=file.files[0];if(f)dnPrepareUltimateVideo(f);};

['dragenter','dragover'].forEach(e=>drop.addEventListener(e,x=>{x.preventDefault();drop.classList.add('drag')}));['dragleave','drop'].forEach(e=>drop.addEventListener(e,x=>{x.preventDefault();drop.classList.remove('drag')}));drop.addEventListener('drop',e=>{if(e.dataTransfer.files.length){file.files=e.dataTransfer.files;file.dispatchEvent(new Event('change'))}});
close.onclick=()=>{modal.classList.remove('show');close.textContent='Tutup';const result=document.getElementById('downloadResult');if(result)result.remove();};buy.onclick=()=>{window.open('https://wa.me/6289616438173?text='+encodeURIComponent('Halo Bang, Saya Mau Isi Paket'),'_blank','noopener')};document.getElementById('claimKey').onclick=()=>{const key=document.getElementById('claimKeyInput').value.trim();if(!key){document.getElementById('claimKeyInput').focus();return}modal.classList.add('show');document.getElementById('modalTitle').textContent='Claim Akun';document.getElementById('modalText').textContent='Key diterima. Verifikasi akun akan dilakukan oleh API server.'};
const stars=document.getElementById('stars');for(let i=0;i<78;i++){const s=document.createElement('i');s.className='star';s.style.left=Math.random()*100+'%';s.style.top=Math.random()*100+'%';s.style.setProperty('--l',(55+Math.random()*155)+'px');s.style.setProperty('--r',(-68+Math.random()*136)+'deg');s.style.setProperty('--x1',(-260+Math.random()*520)+'px');s.style.setProperty('--y1',(-210+Math.random()*420)+'px');s.style.setProperty('--x2',(-520+Math.random()*1040)+'px');s.style.setProperty('--y2',(-410+Math.random()*820)+'px');s.style.setProperty('--x3',(-300+Math.random()*600)+'px');s.style.setProperty('--y3',(-240+Math.random()*480)+'px');s.style.setProperty('--m',(12+Math.random()*20)+'s');s.style.setProperty('--d',(1.5+Math.random()*3)+'s');s.style.animationDelay=(-Math.random()*32)+'s';stars.appendChild(s)}
document.querySelectorAll('.stars .star').forEach(s=>{s.style.setProperty('--x1',(-110+Math.random()*220)+'px');s.style.setProperty('--y1',(-90+Math.random()*180)+'px');s.style.setProperty('--x2',(-180+Math.random()*360)+'px');s.style.setProperty('--y2',(-150+Math.random()*300)+'px');s.style.setProperty('--x3',(-110+Math.random()*220)+'px');s.style.setProperty('--y3',(-90+Math.random()*180)+'px');s.style.setProperty('--m',(9+Math.random()*13)+'s');s.style.animationDelay=(-Math.random()*20)+'s'});

// LIVE CUSTOMER AUTH + WALLET
const claimBtn=document.getElementById('claimKey'),claimInput=document.getElementById('claimKeyInput'),claimUsernameInput=document.getElementById('claimUsernameInput');
const walletBadge=document.querySelector('.wallet-title .badge');
const logoutBtn=document.getElementById('customerLogout');
const walletStats=document.querySelectorAll('.wallet-stat b');
const walletProgressHead=document.querySelector('.wallet-progress-head strong');
const walletProgressBar=document.querySelector('.wallet-progress .bar i');
const walletBottomCost=document.querySelector('.wallet-bottom strong');

let customerAuthenticated=false;
let customerUsername='';
const historySection=document.getElementById("job-history");
function setCustomerAuth(auth,balance=null){
  customerAuthenticated=!!auth;
  updateFreeInjectVisibility();
  if(logoutBtn){logoutBtn.hidden=!customerAuthenticated;logoutBtn.removeAttribute("hidden");logoutBtn.style.setProperty("display",customerAuthenticated?"inline-flex":"none","important");}
  const hideHistory=!customerAuthenticated;
  if(historySection){historySection.classList.toggle("hidden",hideHistory);historySection.setAttribute("aria-hidden",String(hideHistory));}
  const b=document.getElementById("walletAuthBadge");
  if(b){b.textContent=!customerAuthenticated?"BELUM LOGIN":"PAKET AKTIF";b.className="badge "+(customerAuthenticated?"":"warn");}
  const panelTitle=document.getElementById("accountPanelTitle");const claimBox=document.getElementById("claimBox");const accountDetails=document.getElementById("customerSubscriptionCurrent");const walletCard=document.querySelector(".wallet-card");if(walletCard)walletCard.classList.toggle("account-authenticated",customerAuthenticated);
  if(panelTitle)panelTitle.textContent=customerAuthenticated?"Detail Paket Aktif":"Akun";if(claimBox)claimBox.hidden=customerAuthenticated;if(accountDetails){accountDetails.hidden=false;accountDetails.style.removeProperty("display");}
  if(!customerAuthenticated&&historyList)historyList.replaceChildren();
}
function customerAuthHeaders(extra={}){const token=localStorage.getItem('golden_customer_session_token');return token?{...extra,Authorization:'Bearer '+token}:{...extra};}
function showModal(titleText,textText){dnStopProgressTicker();const progressPanel=document.getElementById('dnProgressPanel');if(progressPanel)progressPanel.hidden=true;modal.classList.add('show');document.getElementById('modalTitle').textContent=titleText;document.getElementById('modalText').textContent=textText}
function closeModal(){modal.classList.remove('show');dnStopProgressTicker();const progressPanel=document.getElementById('dnProgressPanel');if(progressPanel)progressPanel.hidden=true;const subscriptionAction=document.getElementById('goToSubscription');if(subscriptionAction)subscriptionAction.hidden=true;}
function setWallet(d){
  customerUsername=String(d?.customer?.name ?? d?.name ?? '').trim();
  const wallet=d?.wallet ?? d;
  const balance=Number(wallet?.coin_balance ?? wallet?.coins ?? wallet?.balance ?? d?.customer?.coin_balance ?? d?.coin_balance ?? 0);
  const used=Number(wallet?.encode_used ?? wallet?.encodes_used ?? wallet?.usage_count ?? wallet?.completed_jobs ?? d?.encode_used ?? d?.encodes_used ?? d?.usage_count ?? 0);
  const topup=Number(wallet?.topup_count ?? wallet?.topups ?? d?.topup_count ?? d?.topups ?? 0);
  if(walletStats[0])walletStats[0].textContent="Aktif";
  if(walletStats[1])walletStats[1].textContent=used;
  if(walletStats[2])walletStats[2].textContent=topup;
  if(walletBadge){walletBadge.textContent="AKUN TERHUBUNG";walletBadge.className="badge"}
  setCustomerAuth(true,balance);
  if(window.goldenRefreshSubscription)window.goldenRefreshSubscription();
  if(walletProgressHead)walletProgressHead.textContent='Akses langganan aktif';
  if(walletProgressBar)walletProgressBar.style.width='0%';
}
let customerLastActivity=Date.now();
['pointerdown','keydown','touchstart','wheel','click'].forEach(eventName=>{
  window.addEventListener(eventName,()=>{customerLastActivity=Date.now();},{passive:true});
});
function maintainActiveCustomerSession(){
  const token=localStorage.getItem('golden_customer_session_token');
  const recentlyActive=(Date.now()-customerLastActivity)<150*1000;
  if(token&&((document.visibilityState==='visible'&&recentlyActive)||processing))loadWallet();
}
setInterval(maintainActiveCustomerSession,3*60*1000);
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible')maintainActiveCustomerSession();
});
async function loadWallet(){
  try{
    const r=await fetch(window.GOLDEN_PLATFORM.apiBase+window.GOLDEN_PLATFORM.endpoints.wallet,{credentials:"include",cache:"no-store",headers:customerAuthHeaders()});
    if(r.status===401||r.status===403){
      // An explicit auth rejection means this device session was revoked,
      // replaced by a newer login, or expired. Clear only the local stale token.
      localStorage.removeItem('golden_customer_session_token');
      setCustomerAuth(false);
      if(walletBadge){walletBadge.textContent="SESI PERLU LOGIN ULANG";walletBadge.className="badge warn";}
      return false;
    }
    if(!r.ok){
      // Server errors are not proof that the customer's session has expired.
      if(walletBadge){walletBadge.textContent="API SEMENTARA BERMASALAH";walletBadge.className="badge warn";}
      return false;
    }
    const d=await r.json();setWallet(d);return true;
  }catch(e){
    // Network/CORS failures must not be treated as an explicit logout.
    if(walletBadge){walletBadge.textContent="KONEKSI API TERGANGGU";walletBadge.className="badge warn";}
    return false;
  }
}
if(logoutBtn)logoutBtn.addEventListener('click',async()=>{
  logoutBtn.disabled=true;
  try{
    const r=await fetch(window.GOLDEN_PLATFORM.apiBase+window.GOLDEN_PLATFORM.endpoints.logout,{method:'POST',credentials:'include',cache:'no-store',headers:customerAuthHeaders()});
    let d={};try{d=await r.json()}catch(e){}
    if(!r.ok)throw new Error(d.detail||('HTTP '+r.status));
    localStorage.removeItem('golden_customer_session_token');
    claimInput.value='';
    window.location.reload();
  }catch(e){
    showModal('Logout Gagal',e.message||'Tidak dapat mengakhiri sesi. Silakan coba lagi.');
  }finally{logoutBtn.disabled=false;}
});
claimBtn.onclick=async()=>{
  const username=claimUsernameInput.value.trim();
  const key=claimInput.value.trim();
  if(!username){claimUsernameInput.focus();return}
  if(!key){claimInput.focus();return}
  claimBtn.disabled=true;
  showModal('Claim Akun','Memverifikasi key ke API server...');
  const claimController=new AbortController();
  const claimTimeout=setTimeout(()=>claimController.abort(),30000);
  try{
    const r=await fetch(window.GOLDEN_PLATFORM.apiBase+window.GOLDEN_PLATFORM.endpoints.claimKey,{
      method:'POST',
      credentials:'include',
      headers:{'Content-Type':'application/json'},
      signal:claimController.signal,
      body:JSON.stringify({username,key})
    });
    let d={};try{d=await r.json()}catch(e){}
    if(!r.ok)throw new Error(d.detail||('HTTP '+r.status));
    if(typeof d.session_token==='string'&&d.session_token)localStorage.setItem('golden_customer_session_token',d.session_token);
    const walletLoaded=await loadWallet();
    if(!walletLoaded){
      document.getElementById('modalTitle').textContent='Sesi Login Belum Aktif';
      document.getElementById('modalText').textContent='Claim key diterima server, tetapi sesi login tidak terbaca oleh browser. Wallet belum bisa ditampilkan. Jangan klaim berulang; masalah sesi cookie perlu diperbaiki.';
      return;
    }
    await loadJobHistory();
    if(window.goldenRefreshSubscription)await window.goldenRefreshSubscription();
    const balance=Number(d?.coin_balance ?? d?.customer?.coin_balance ?? d?.customer?.coins ?? d?.customer?.balance ?? walletStats[0]?.textContent ?? 0);
    document.getElementById('modalTitle').textContent='Akun Berhasil Terhubung';
    document.getElementById('modalText').textContent='Claim berhasil. Akun berhasil terhubung. Status paket langganan tersedia pada panel paket.';
    claimInput.value='';
  }catch(e){
    document.getElementById('modalTitle').textContent='Claim Gagal';
    document.getElementById('modalText').textContent=e?.name==='AbortError'
      ?'Server belum merespons dalam 30 detik. Jangan klaim berulang; periksa koneksi dan status akun terlebih dahulu.'
      :(e.message||'Terjadi kesalahan saat menghubungkan akun.');
  }finally{
    clearTimeout(claimTimeout);
    claimBtn.disabled=false;
  }
};

const historyList=document.getElementById('historyList');
const refreshHistoryBtn=document.getElementById('refreshHistory');
function formatHistoryDate(value){
  if(!value)return 'Waktu tidak tersedia';
  const date=new Date(value);
  return Number.isNaN(date.getTime())?String(value):date.toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'})+' WIB';
}
function historyStatusLabel(status){
  const s=String(status||'unknown').toLowerCase();
  return ({queued:'Dalam antrean',pending:'Menunggu',processing:'Diproses',running:'Diproses',completed:'Selesai',complete:'Selesai',done:'Selesai',failed:'Gagal',error:'Gagal',cancelled:'Dibatalkan',canceled:'Dibatalkan'})[s]||s;
}
function renderJobHistory(payload){
  const rows=Array.isArray(payload)?payload:(Array.isArray(payload?.jobs)?payload.jobs:(Array.isArray(payload?.items)?payload.items:(Array.isArray(payload?.data)?payload.data:(Array.isArray(payload?.data?.jobs)?payload.data.jobs:[]))));
  historyList.replaceChildren();
  if(!rows.length){
    const empty=document.createElement('div');empty.className='history-empty';
    empty.textContent='Belum ada riwayat pemrosesan untuk akun ini.';
    historyList.appendChild(empty);return;
  }
  for(const raw of rows){
    const job=raw?.job||raw;
    const status=String(job.status||raw.status||'unknown').toLowerCase();
    const item=document.createElement('article');item.className='history-item';
    const info=document.createElement('div');
    const name=document.createElement('div');name.className='history-name';name.textContent=job.original_filename||job.filename||('Job #'+(job.id??job.job_id??'—'));
    const meta=document.createElement('div');meta.className='history-meta';
    const service=String(job.service_code||job.service||'').toLowerCase();
    const serviceLabel=service.includes('hdr')?'HDR':'SDR';
    const inputSize=Number(job.input_size_bytes);
    const outputSize=Number(job.output_size_bytes);
    const details=[
      'Job #'+(job.id??job.job_id??'—'),
      serviceLabel,
      'Langganan',
      formatHistoryDate(job.created_at||job.started_at||job.createdAt)
    ];
    if(Number.isFinite(inputSize)&&inputSize>0)details.push('Input '+(inputSize/1048576).toFixed(1)+' MB');
    if(Number.isFinite(outputSize)&&outputSize>0)details.push('Output '+(outputSize/1048576).toFixed(1)+' MB');
    for(const value of details){const span=document.createElement('span');span.textContent=value;meta.appendChild(span);}
    const statusEl=document.createElement('span');statusEl.className='history-status '+status.replace(/[^a-z]/g,'');statusEl.textContent=historyStatusLabel(status);
    info.append(name,meta);
    const actions=document.createElement('div');actions.className='history-actions';actions.appendChild(statusEl);
    item.append(info,actions);historyList.appendChild(item);
  }
  const historyItems=[...historyList.querySelectorAll('.history-item')];
  if(historyItems.length>3){
    const toggle=document.createElement('button');toggle.type='button';toggle.className='history-toggle';toggle.setAttribute('aria-expanded','false');
    const updateToggle=(expanded)=>{historyItems.forEach((item,index)=>{item.hidden=!expanded&&index>=3;});toggle.setAttribute('aria-expanded',String(expanded));toggle.innerHTML=expanded?'Tampilkan lebih sedikit <span aria-hidden="true">⌃</span>':'Selengkapnya ('+(historyItems.length-3)+' lainnya) <span aria-hidden="true">⌄</span>';};
    updateToggle(false);toggle.addEventListener('click',()=>updateToggle(toggle.getAttribute('aria-expanded')!=='true'));
    historyList.appendChild(toggle);
  }
}
async function loadJobHistory(){
  if(!historyList)return;
  if(!customerAuthenticated){setCustomerAuth(false);return;}
  historyList.innerHTML='<div class="history-empty">Memuat riwayat dari server…</div>';
  try{
    const r=await fetch(GOLDEN_PLATFORM.apiBase+GOLDEN_PLATFORM.endpoints.upload,{credentials:'include',cache:'no-store',headers:customerAuthHeaders()});
    let d={};try{d=await r.json()}catch(e){}
    if(r.status===401){
      historyList.innerHTML='<div class="history-empty">Hubungkan akun melalui Claim Key untuk melihat riwayat pemrosesan.</div>';return;
    }
    if(!r.ok)throw new Error(d.detail||('HTTP '+r.status));
    renderJobHistory(d);
  }catch(e){
    historyList.innerHTML='<div class="history-empty">Riwayat belum dapat dimuat dari server. Coba tekan Muat Ulang.</div>';
  }
}
if(refreshHistoryBtn)refreshHistoryBtn.addEventListener('click',loadJobHistory);

loadPublicSettings();(async()=>{const ok=await loadWallet();if(ok)await loadJobHistory();else if(historyList)historyList.replaceChildren();})();/* Scroll reveal disabled: keep content static while scrolling. */
const checkerUrl=document.getElementById('checkerUrl'),checkerChoose=document.getElementById('checkerChoose'),checkerTitle=document.getElementById('checkerTitle'),checkerText=document.getElementById('checkerText'),analysisStatus=document.getElementById('analysisStatus');
async function runTikTokAnalytics(){
 const url=String(checkerUrl?.value||'').trim();
 if(!url){checkerText.textContent='Tempel link video TikTok terlebih dahulu.';checkerUrl?.focus();return}
 let parsedUrl;try{parsedUrl=new URL(url)}catch{checkerText.textContent='Link harus berupa URL TikTok yang valid.';return}
 if(!['http:','https:'].includes(parsedUrl.protocol)||!(parsedUrl.hostname==='tiktok.com'||parsedUrl.hostname.endsWith('.tiktok.com'))){checkerText.textContent='Gunakan link TikTok yang valid.';return}
 const apiBase=String(window.GOLDEN_TIKTOK_ANALYTICS_API||'').trim().replace(/\/+$/,'');
 if(!apiBase){checkerTitle.textContent='Analyzer belum diaktifkan';checkerText.textContent='URL Worker belum dikonfigurasi.';analysisStatus.textContent='CONFIG REQUIRED';analysisStatus.className='badge warn';return}
 checkerChoose.disabled=true;checkerTitle.textContent='Mengambil data TikTok...';checkerText.textContent='Memeriksa metadata publik video.';analysisStatus.textContent='ANALYZING';analysisStatus.className='badge warn';
 try{
  const response=await fetch(apiBase+'/public/tiktok-analytics?url='+encodeURIComponent(url),{method:'GET',mode:'cors',cache:'no-store',headers:{'Accept':'application/json'}});
  const data=await response.json().catch(()=>null);if(!response.ok)throw new Error(data?.error||('HTTP '+response.status));if(!data||typeof data!=='object')throw new Error('Respons API tidak valid.');
  const dimensionSource=String(data.resolution||data.resolution_label||'');
  const dimensionMatch=dimensionSource.match(/(\d{3,5})\s*[x×X]\s*(\d{3,5})/);
  const resolutionText=dimensionMatch?dimensionMatch[1]+'×'+dimensionMatch[2]:'';
  const formatSource=String(data.video_format||data.resolution_label||'');
  const formatMatch=formatSource.match(/\b(8K|6K|5K|4K|2K|1080P|720P|480P)\b/i);
  const formatText=formatMatch?formatMatch[1].toUpperCase():'';
  const map={mResolution:resolutionText,mFps:data.fps,mFormat:formatText,mBitrate:data.bitrate,mCodec:data.codec,mSize:data.file_size,mContainer:data.container,sRegion:data.region,sReview:data.review_status,sVisibility:data.visibility,sIndex:data.index_visibility,mViews:data.play_count,mLikes:data.like_count,mComments:data.comment_count,mShares:data.share_count,mDuration:data.duration,mCreated:data.created_at?new Date(data.created_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB':'',mMusic:[data.music_title,data.music_author].filter(Boolean).join(' — '),mVideoId:data.video_id};
  Object.entries(map).forEach(([id,value])=>{const el=document.getElementById(id);if(el)el.textContent=(value===null||value===undefined||value==='')?'Tidak tersedia':(typeof value==='number'?value.toLocaleString('id-ID'):value)});
  const preview=document.getElementById('videoPreview');
  if(preview){if(data.thumbnail){preview.src=data.thumbnail;preview.hidden=false;preview.onerror=()=>{preview.hidden=true;preview.removeAttribute('src')}}else{preview.hidden=true;preview.removeAttribute('src')}}
  checkerTitle.textContent='Analisis metadata selesai';
  const creatorAccount=[data.author_username?'@'+data.author_username:'',data.author&&data.author!==data.author_username?data.author:''].filter(Boolean).join(' · ');
  const videoTitle=data.title||data.description||'';
  const notes=[creatorAccount?'Akun kreator: '+creatorAccount:'',videoTitle?'Judul video: '+videoTitle:''];
  checkerText.textContent=notes.filter(Boolean).join(' | ')||'Informasi akun kreator dan judul video tidak tersedia.';
  analysisStatus.textContent=data.status==='partial'?'PARTIAL RESULT':data.status==='unavailable'?'DATA UNAVAILABLE':'LIVE RESULT';analysisStatus.className=data.status==='unavailable'?'badge warn':'badge';
 }catch(error){checkerTitle.textContent='Analisis gagal';checkerText.textContent='Permintaan gagal: '+(error?.message||'gangguan jaringan atau CORS')+'.';analysisStatus.textContent='REQUEST FAILED';analysisStatus.className='badge warn'}
 finally{checkerChoose.disabled=false}
}
if(checkerChoose)checkerChoose.addEventListener('click',runTikTokAnalytics);
if(checkerUrl)checkerUrl.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();runTikTokAnalytics()}});

/* Interactive cyberpunk motion controller. Randomizes visual preset per interaction. */
(function(){
 const root=document.querySelector('.app');if(!root)return;
 const presets=['pulse','float','glitch','orbit','scan'];
 const glow=document.createElement('div');glow.className='cursor-glow';glow.setAttribute('aria-hidden','true');
 const trail=document.createElement('div');trail.className='cursor-trail';trail.setAttribute('aria-hidden','true');
 document.body.append(glow,trail);
 const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const coarsePointer=window.matchMedia&&window.matchMedia('(hover: none), (pointer: coarse)').matches;
 let lastPreset='',motionTimer=0,trailX=0,trailY=0,framePending=false;
 const choosePreset=()=>{let choices=presets.filter(p=>p!==lastPreset);const next=choices[Math.floor(Math.random()*choices.length)]||presets[0];lastPreset=next;root.dataset.motion=next;root.classList.remove('motion-change');void root.offsetWidth;root.classList.add('motion-change');clearTimeout(motionTimer);motionTimer=setTimeout(()=>root.classList.remove('motion-change'),720)};
 const updatePointer=e=>{glow.style.left=e.clientX+'px';glow.style.top=e.clientY+'px';if(!framePending){framePending=true;requestAnimationFrame(()=>{trail.style.left=trailX+'px';trail.style.top=trailY+'px';framePending=false})}};
 document.addEventListener('pointermove',e=>{
   updatePointer(e);
   const target=e.target.closest&&e.target.closest('button,a,.btn,.mode-btn');
   if(target&&e.pointerType==='mouse'){
     glow.classList.add('active');trail.classList.add('active');
     const r=target.getBoundingClientRect();target.style.setProperty('--mx',Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100))+'%');target.style.setProperty('--my',Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100))+'%');
     trailX=e.clientX;trailY=e.clientY;target.style.setProperty('--cursor-x',(e.clientX-r.left)+'px');target.style.setProperty('--cursor-y',(e.clientY-r.top)+'px');
   }else{glow.classList.remove('active');trail.classList.remove('active')}
 });
 document.addEventListener('pointerdown',e=>{
   const target=e.target.closest&&e.target.closest('button,a,.btn,.mode-btn');
   if(!target||target.disabled||reduced||coarsePointer)return;
   choosePreset();
   const r=target.getBoundingClientRect(),size=Math.max(r.width,r.height)*.65;
   const ripple=document.createElement('span');ripple.className='cursor-ripple';ripple.style.width=size+'px';ripple.style.height=size+'px';ripple.style.left=(e.clientX-r.left-size/2)+'px';ripple.style.top=(e.clientY-r.top-size/2)+'px';target.appendChild(ripple);setTimeout(()=>ripple.remove(),720);
 });
 document.addEventListener('click',e=>{
   if(reduced||coarsePointer)return;
   const target=e.target.closest&&e.target.closest('button,a,[role="button"],.mode-btn');
   if(!target)return;
   /* Keep native, predictable anchor scrolling; no randomized scroll animation. */
 });
 root.dataset.motion=presets[Math.floor(Math.random()*presets.length)];
 if(reduced){root.removeAttribute('data-motion');return}
 // Initial reveal stagger, without changing hidden/conditional UI.
 document.querySelectorAll('.hero,.grid>.card,.grid>.side,.section,.footer').forEach((el,i)=>{el.style.animationDelay=Math.min(i*55,330)+'ms'});
})();


/* Neon precision interactions: give non-button controls subtle responsive feedback too. */
(function(){
 const app=document.querySelector('.app');if(!app)return;
 const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 document.querySelectorAll('.card,.step,.metric,.wallet-stat,.history-item').forEach((el,i)=>{el.style.setProperty('--component-delay',((i%9)*.17)+'s')});
 document.addEventListener('focusin',e=>{const el=e.target;if(el.matches('input,textarea,select')){el.style.borderColor='#62f3ff';el.style.boxShadow='0 0 0 3px rgba(98,243,255,.1),0 0 20px rgba(98,243,255,.08)'}});
 document.addEventListener('focusout',e=>{const el=e.target;if(el.matches('input,textarea,select')){el.style.borderColor='';el.style.boxShadow=''}});
 if(reduce)return;
 const targets='.card,.step,.metric,.wallet-stat,.feature,.signal,.history-item,.drop,.mode-btn,.btn';
 document.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse')return;
   const el=e.target.closest&&e.target.closest(targets);if(!el)return;
   const r=el.getBoundingClientRect();
   el.style.setProperty('--pointer-x',((e.clientX-r.left)/Math.max(r.width,1)*100)+'%');
   el.style.setProperty('--pointer-y',((e.clientY-r.top)/Math.max(r.height,1)*100)+'%');
 });
 document.addEventListener('click',e=>{
   const el=e.target.closest&&e.target.closest('button,a,[role="button"],.mode-btn');if(!el)return;
   const choices=['pulse','float','glitch','orbit','scan'];let next=app.dataset.motion;
   while(next===app.dataset.motion)next=choices[Math.floor(Math.random()*choices.length)];
   app.dataset.motion=next;
 });
})();

