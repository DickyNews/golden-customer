(() => {
  'use strict';

  const checkerUrl = document.getElementById('checkerUrl');
  const checkerChoose = document.getElementById('checkerChoose');
  const checkerText = document.getElementById('checkerText');
  const processState = document.getElementById('taProcessState');
  const processTitle = document.getElementById('taProcessTitle');
  const report = document.getElementById('taReport');
  if (!checkerUrl || !checkerChoose || !checkerText || !processState || !report) return;

  let state = 'idle';

  const textValue = value => {
    if (value === null || value === undefined || value === '') return 'Tidak tersedia';
    if (typeof value === 'number') return value.toLocaleString('id-ID');
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return String(value);
  };

  const dateValue = value => {
    if (!value) return null;
    const raw = String(value);
    const date = /^\\d{8}$/.test(raw)
      ? new Date(Date.UTC(Number(raw.slice(0, 4)), Number(raw.slice(4, 6)) - 1, Number(raw.slice(6, 8))))
      : new Date(raw);
    return Number.isNaN(date.getTime())
      ? raw
      : date.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB';
  };

  const durationValue = value => {
    const seconds = Number(value);
    if (!Number.isFinite(seconds) || seconds < 0) return null;
    const total = Math.floor(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    return hours
      ? [hours, minutes, secs].map((part, index) => index ? String(part).padStart(2, '0') : String(part)).join(':')
      : [minutes, secs].map(part => String(part).padStart(2, '0')).join(':');
  };

  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = textValue(value);
  };

  function renderResult(data) {
    const statistics = data.statistics || {};
    const quality = data.quality || {};
    const information = data.information || {};
    const analysis = data.analysis || {};

    const fields = {
      mResolution: quality.resolution,
      mFps: quality.fps == null ? null : String(quality.fps) + ' FPS',
      mFormat: quality.format_id || quality.protocol,
      mBitrate: quality.bitrate,
      mCodec: [quality.video_codec, quality.audio_codec && 'Audio: ' + quality.audio_codec].filter(Boolean).join(' · ') || null,
      mSize: quality.file_size,
      mVideoType: quality.hdr == null ? null : (quality.hdr ? 'HDR' : 'SDR'),
      mRegion: information.region || 'N/A',
      mViews: statistics.views,
      mLikes: statistics.likes,
      mComments: statistics.comments,
      mShares: statistics.shares,
      mFavorites: statistics.favorites,
      mTotalEngagement: analysis.total_engagement,
      mEngagementRate: analysis.engagement_rate == null ? null : analysis.engagement_rate + '%',
      mEngagementClass: analysis.engagement_classification,
      mDuration: durationValue(quality.duration),
      mCreated: dateValue(information.upload_date),
      mMusic: information.sound,
      mVideoId: information.video_id
    };
    Object.entries(fields).forEach(([id, value]) => setText(id, value));

    const creator = information.username
      ? (String(information.username).startsWith('@') ? information.username : '@' + information.username)
      : information.creator;
    setText('taCreator', creator);
    setText('taDescription', information.caption || 'Deskripsi tidak tersedia dari metadata publik.');

    const preview = document.getElementById('videoPreview');
    const placeholder = document.getElementById('ta-preview-placeholder');
    if (preview) {
      preview.hidden = true;
      preview.removeAttribute('src');
      if (placeholder) placeholder.hidden = false;
    }
  }

  function resetForAnotherVideo() {
    state = 'idle';
    report.hidden = true;
    processState.hidden = true;
    checkerUrl.disabled = false;
    checkerUrl.value = '';
    checkerChoose.disabled = false;
    checkerChoose.classList.remove('is-loading');
    checkerChoose.innerHTML = '<span aria-hidden="true">⌕</span> ANALYZE VIDEO';
    checkerText.textContent = 'Masukkan tautan video TikTok publik untuk memulai analisis.';
    checkerUrl.focus();
    document.getElementById('tiktok-analytics')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function runTikTokAnalytics() {
    if (state === 'complete') {
      resetForAnotherVideo();
      return;
    }
    if (state === 'loading') return;

    const url = String(checkerUrl.value || '').trim();
    if (!url) {
      checkerText.textContent = 'Tempel link video TikTok terlebih dahulu.';
      checkerUrl.focus();
      return;
    }

    let parsedUrl;
    try { parsedUrl = new URL(url); }
    catch {
      checkerText.textContent = 'Link harus berupa URL TikTok yang valid.';
      processState.hidden = false;
      processTitle.textContent = 'LINK TIDAK VALID';
      return;
    }

    if (!['http:', 'https:'].includes(parsedUrl.protocol) ||
        !(parsedUrl.hostname === 'tiktok.com' || parsedUrl.hostname.endsWith('.tiktok.com'))) {
      checkerText.textContent = 'Gunakan link TikTok yang valid.';
      processState.hidden = false;
      processTitle.textContent = 'LINK TIDAK VALID';
      return;
    }

    const platform = window.GOLDEN_PLATFORM;
    const apiBase = String(platform?.apiBase || '').replace(/\\/+$/, '');
    const endpoint = platform?.endpoints?.analytics || '/public/tiktok-analytics';
    if (!apiBase) {
      processState.hidden = false;
      processTitle.textContent = 'API TIDAK TERSEDIA';
      checkerText.textContent = 'Konfigurasi Golden Customer API tidak ditemukan.';
      return;
    }

    state = 'loading';
    report.hidden = true;
    processState.hidden = false;
    processTitle.textContent = 'MENGANALISIS VIDEO';
    checkerText.textContent = 'Mengambil metadata dan memeriksa kualitas video. Mohon tunggu...';
    checkerUrl.disabled = true;
    checkerChoose.disabled = true;
    checkerChoose.classList.add('is-loading');
    checkerChoose.innerHTML = '<span class="ta-button-spinner" aria-hidden="true"></span> ANALYZING...';

    try {
      const response = await fetch(apiBase + endpoint + '?url=' + encodeURIComponent(url), {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' }
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const message = data?.detail || data?.error || ('HTTP ' + response.status);
        throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
      }
      if (!data || typeof data !== 'object' || !data.quality || !data.statistics) {
        throw new Error('Format hasil analyzer tidak sesuai kontrak.');
      }
      renderResult(data);
      state = 'complete';
      processTitle.textContent = 'ANALISIS SELESAI';
      checkerText.textContent = 'Data analitik video berhasil dimuat.';
      report.hidden = false;
      checkerChoose.disabled = false;
      checkerChoose.classList.remove('is-loading');
      checkerChoose.innerHTML = '<span aria-hidden="true">↻</span> CHECK ANOTHER VIDEO';
      checkerUrl.disabled = true;
      report.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      state = 'error';
      processTitle.textContent = 'ANALISIS GAGAL';
      checkerText.textContent = error?.message || 'Terjadi gangguan saat mengambil data.';
      checkerUrl.disabled = false;
      checkerChoose.disabled = false;
      checkerChoose.classList.remove('is-loading');
      checkerChoose.innerHTML = '<span aria-hidden="true">↻</span> TRY AGAIN';
    }
  }

  checkerChoose.addEventListener('click', runTikTokAnalytics);
  checkerUrl.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      runTikTokAnalytics();
    }
  });
})();
