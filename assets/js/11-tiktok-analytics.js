(() => {
  'use strict';

  const checkerUrl = document.getElementById('checkerUrl');
  const checkerChoose = document.getElementById('checkerChoose');
  const checkerTitle = document.getElementById('checkerTitle');
  const checkerText = document.getElementById('checkerText');
  const analysisStatus = document.getElementById('analysisStatus');

  const textValue = value => {
    if (value === null || value === undefined || value === '') return 'Tidak tersedia';
    if (typeof value === 'number') return value.toLocaleString('id-ID');
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return String(value);
  };

  const dateValue = value => {
    if (!value) return null;
    const raw = String(value);
    const date = /^\d{8}$/.test(raw)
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
    const status = data.status || {};
    const analysis = data.analysis || {};
    const processing = data.processing || {};

    const resolution = quality.resolution || null;
    const fps = quality.fps == null ? null : String(quality.fps) + ' FPS';
    const format = quality.video_codec || quality.container || null;
    const bitrate = quality.bitrate || null;
    const codec = [quality.video_codec, quality.audio_codec && 'Audio: ' + quality.audio_codec]
      .filter(Boolean).join(' · ') || null;
    const fileSize = quality.file_size || null;

    const fields = {
      mResolution: resolution,
      mFps: fps,
      mFormat: format,
      mBitrate: bitrate,
      mCodec: codec,
      mSize: fileSize,
      mContainer: quality.container,
      sRegion: information.region,
      sReview: 'Tidak dapat diverifikasi dari metadata publik',
      sVisibility: status.availability || 'Tidak tersedia',
      sIndex: 'Tidak dapat diverifikasi dari metadata publik',
      mViews: statistics.views,
      mLikes: statistics.likes,
      mComments: statistics.comments,
      mShares: statistics.shares,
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

    const technical = [
      quality.resolution, quality.fps, quality.video_codec, quality.bitrate,
      quality.file_size, quality.container, quality.pixel_format
    ];
    const available = technical.filter(value => value !== null && value !== undefined && value !== '').length;
    const verdict = document.getElementById('taVerdict');
    const verdictNote = document.getElementById('taVerdictNote');
    if (verdict) verdict.textContent = available === technical.length
      ? 'TECHNICAL DATA COMPLETE'
      : available > 0 ? 'PARTIAL TECHNICAL DATA' : 'TECHNICAL DATA UNAVAILABLE';
    if (verdictNote) {
      verdictNote.textContent = available + ' dari ' + technical.length +
        ' bidang teknis tersedia. Ini indikator kelengkapan data, bukan penilaian mutu video.';
    }

    const warnings = Array.isArray(processing.warnings) ? processing.warnings : [];
    const notes = [status.notes, 'Status shadowban: ' + (status.shadowban || 'Unverifiable') + '.'];
    if (quality.original_processed) notes.push('Status original/processed: ' + quality.original_processed + '.');
    if (quality.hdr !== null && quality.hdr !== undefined) notes.push('HDR: ' + (quality.hdr ? 'Yes' : 'No') + '.');
    const limitations = document.getElementById('taLimitations');
    if (limitations) {
      limitations.textContent = [...notes, ...warnings].filter(Boolean).join(' ') ||
        'Analyzer tidak mengembalikan catatan keterbatasan.';
    }

    const preview = document.getElementById('videoPreview');
    const placeholder = document.getElementById('ta-preview-placeholder');
    if (preview) {
      preview.hidden = true;
      preview.removeAttribute('src');
      if (placeholder) placeholder.hidden = false;
    }

    const title = document.getElementById('checkerTitle');
    if (title) title.textContent = 'Analisis metadata selesai';
    checkerText.textContent = 'Hasil berasal dari analyzer TikTok yang digunakan bot WhatsApp Dicky News. Data yang tidak tersedia tidak dibuat-buat.';
    analysisStatus.textContent = processing.completeness === 'complete' ? 'COMPLETE DATA' : 'PARTIAL DATA';
    analysisStatus.className = processing.completeness === 'complete' ? 'ta-status' : 'ta-status warn';

    // Keep the remaining analyzer metrics available in the report for accessibility/debugging.
    const report = document.getElementById('taLimitations');
    if (report) report.dataset.engagementRate = analysis.engagement_rate == null ? '' : String(analysis.engagement_rate);
  }

  async function runTikTokAnalytics() {
    const url = String(checkerUrl?.value || '').trim();
    if (!url) {
      checkerText.textContent = 'Tempel link video TikTok terlebih dahulu.';
      checkerUrl?.focus();
      return;
    }

    let parsedUrl;
    try { parsedUrl = new URL(url); }
    catch {
      checkerText.textContent = 'Link harus berupa URL TikTok yang valid.';
      return;
    }

    if (!['http:', 'https:'].includes(parsedUrl.protocol) ||
        !(parsedUrl.hostname === 'tiktok.com' || parsedUrl.hostname.endsWith('.tiktok.com'))) {
      checkerText.textContent = 'Gunakan link TikTok yang valid.';
      return;
    }

    const platform = window.GOLDEN_PLATFORM;
    const apiBase = String(platform?.apiBase || '').replace(/\/+$/, '');
    const endpoint = platform?.endpoints?.analytics || '/public/tiktok-analytics';
    if (!apiBase) {
      checkerTitle.textContent = 'API belum tersedia';
      checkerText.textContent = 'Konfigurasi Golden Customer API tidak ditemukan.';
      analysisStatus.textContent = 'CONFIG REQUIRED';
      analysisStatus.className = 'ta-status warn';
      return;
    }

    checkerChoose.disabled = true;
    checkerTitle.textContent = 'Mengambil data TikTok...';
    checkerText.textContent = 'Menggunakan analyzer produksi Dicky News.';
    analysisStatus.textContent = 'ANALYZING';
    analysisStatus.className = 'ta-status warn';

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
    } catch (error) {
      checkerTitle.textContent = 'Analisis gagal';
      checkerText.textContent = 'Permintaan gagal: ' + (error?.message || 'gangguan jaringan') + '.';
      analysisStatus.textContent = 'REQUEST FAILED';
      analysisStatus.className = 'ta-status warn';
    } finally {
      checkerChoose.disabled = false;
    }
  }

  if (checkerChoose) checkerChoose.addEventListener('click', runTikTokAnalytics);
  if (checkerUrl) checkerUrl.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      runTikTokAnalytics();
    }
  });
})();
