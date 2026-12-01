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
  const map={mResolution:data.resolution,mFps:data.fps,mFormat:data.video_format||data.resolution_label,mBitrate:data.bitrate,mCodec:data.codec,mSize:data.file_size,mContainer:data.container,sRegion:data.region,sReview:data.review_status,sVisibility:data.visibility,sIndex:data.index_visibility,mViews:data.play_count,mLikes:data.like_count,mComments:data.comment_count,mShares:data.share_count,mDuration:data.duration,mCreated:data.created_at?new Date(data.created_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB':'',mMusic:[data.music_title,data.music_author].filter(Boolean).join(' — '),mVideoId:data.video_id};
  Object.entries(map).forEach(([id,value])=>{const el=document.getElementById(id);if(el)el.textContent=(value===null||value===undefined||value==='')?'Tidak tersedia':(typeof value==='number'?value.toLocaleString('id-ID'):value)});
  const creator=document.getElementById('taCreator');if(creator)creator.textContent=data.author_username?'@'+data.author_username:(data.author||'Tidak tersedia');
  const description=document.getElementById('taDescription');if(description)description.textContent=data.description||data.title||'Deskripsi tidak tersedia dari metadata publik.';
  const verdict=document.getElementById('taVerdict');const verdictNote=document.getElementById('taVerdictNote');
  const technical=[data.resolution,data.fps,data.video_format||data.resolution_label,data.bitrate,data.codec,data.file_size,data.container];
  const available=technical.filter(v=>v!==null&&v!==undefined&&String(v).trim()!=='').length;
  if(verdict)verdict.textContent=available===technical.length?'TECHNICAL DATA COMPLETE':available>0?'PARTIAL TECHNICAL DATA':'TECHNICAL DATA UNAVAILABLE';
  if(verdictNote)verdictNote.textContent=available+' dari '+technical.length+' bidang teknis tersedia. Ini indikator kelengkapan data, bukan penilaian mutu video.';
  const limitations=document.getElementById('taLimitations');if(limitations)limitations.textContent=Array.isArray(data.limitations)&&data.limitations.length?data.limitations.join(' '):'Tidak ada keterbatasan tambahan yang dilaporkan analyzer.';

  const preview=document.getElementById('videoPreview');
  if(preview){
   preview.hidden=true;
   preview.onerror=null;
   preview.onload=null;
   preview.removeAttribute('src');
   const placeholder=document.getElementById('ta-preview-placeholder');if(placeholder)placeholder.hidden=false;
   if(data.thumbnail){
    preview.onload=()=>{preview.hidden=false;const placeholder=document.getElementById('ta-preview-placeholder');if(placeholder)placeholder.hidden=true};
    preview.onerror=()=>{preview.hidden=true;preview.removeAttribute('src');const placeholder=document.getElementById('ta-preview-placeholder');if(placeholder)placeholder.hidden=false};
    preview.src=data.thumbnail;
   }
  }
  checkerTitle.textContent='Analisis metadata selesai';
  checkerText.textContent='Metadata publik berhasil diterima. Bidang yang tidak dipublikasikan akan ditandai tidak tersedia.';
  analysisStatus.textContent=data.status==='partial'?'PARTIAL RESULT':data.status==='unavailable'?'DATA UNAVAILABLE':'LIVE RESULT';analysisStatus.className=data.status==='unavailable'?'badge warn':'badge';
 }catch(error){checkerTitle.textContent='Analisis gagal';checkerText.textContent='Permintaan gagal: '+(error?.message||'gangguan jaringan atau CORS')+'.';analysisStatus.textContent='REQUEST FAILED';analysisStatus.className='badge warn'}
 finally{checkerChoose.disabled=false}
}
if(checkerChoose)checkerChoose.addEventListener('click',runTikTokAnalytics);
if(checkerUrl)checkerUrl.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();runTikTokAnalytics()}});
