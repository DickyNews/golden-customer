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
  if(preview){
   preview.hidden=true;
   preview.onerror=null;
   preview.onload=null;
   preview.removeAttribute('src');
   if(data.thumbnail){
    preview.onload=()=>{preview.hidden=false};
    preview.onerror=()=>{preview.hidden=true;preview.removeAttribute('src')};
    preview.src=data.thumbnail;
   }
  }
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
