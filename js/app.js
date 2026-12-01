/**
 * Pro Color Extractor — Studio UI Controller
 * Zero external runtime dependencies; works offline over HTTPS and file://.
 * @author Oathan Rex (https://oathanrex.github.io)
 * @license MIT
 */
(function () {
  'use strict';

  const CE = window.ColorEngine;
  if (!CE) return;

  const SAMPLES = [
    {
      id: 'alpine',
      name: 'Alpine Dusk',
      draw(ctx, w, h) {
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#1B2A4A');
        sky.addColorStop(0.55, '#4A6FA5');
        sky.addColorStop(1, '#E07A5F');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#2B3A42';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(w * 0.35, h * 0.45);
        ctx.lineTo(w * 0.68, h * 0.72);
        ctx.lineTo(w, h * 0.38);
        ctx.lineTo(w, h);
        ctx.fill();
        ctx.fillStyle = '#F2CC8F';
        ctx.beginPath();
        ctx.arc(w * 0.72, h * 0.28, h * 0.12, 0, Math.PI * 2);
        ctx.fill();
      },
    },
    {
      id: 'terracotta',
      name: 'Terracotta Studio',
      draw(ctx, w, h) {
        ctx.fillStyle = '#F4EDE4';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#C85A32';
        ctx.fillRect(w * 0.08, h * 0.12, w * 0.42, h * 0.76);
        ctx.fillStyle = '#2D5A4C';
        ctx.beginPath();
        ctx.arc(w * 0.68, h * 0.48, h * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D99B26';
        ctx.fillRect(w * 0.54, h * 0.68, w * 0.36, h * 0.18);
      },
    },
    {
      id: 'bauhaus',
      name: 'Swiss Bauhaus',
      draw(ctx, w, h) {
        ctx.fillStyle = '#EAE6DF';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#181A1F';
        ctx.fillRect(0, 0, w * 0.28, h);
        ctx.fillStyle = '#D62828';
        ctx.beginPath();
        ctx.arc(w * 0.62, h * 0.45, h * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1D4ED8';
        ctx.fillRect(w * 0.28, h * 0.62, w * 0.44, h * 0.38);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(w * 0.72, h * 0.12, w * 0.2, h * 0.5);
      },
    },
    {
      id: 'botanical',
      name: 'Kyoto Botanical',
      draw(ctx, w, h) {
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#14362B');
        bg.addColorStop(1, '#2B5B46');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#A3C49A';
        ctx.beginPath();
        ctx.ellipse(w * 0.36, h * 0.5, w * 0.18, h * 0.32, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#C94C4C';
        ctx.beginPath();
        ctx.arc(w * 0.68, h * 0.36, h * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EBD9B4';
        ctx.fillRect(w * 0.58, h * 0.62, w * 0.28, h * 0.22);
      },
    },
  ];

  const state = {
    currentFormat: 'hex',
    sortBy: 'dominance',
    exportFormat: 'tailwind4',
    extractedColors: [],
    currentImage: null,
    currentImageName: 'palette',
    isProcessing: false,
    previewObjectUrl: null,
    pickedPixel: null,
    sampleCanvasW: 0,
    sampleCanvasH: 0,
  };

  const $ = (id) => document.getElementById(id);
  const el = {};

  function cacheElements() {
    for (const id of [
      'analysisCanvas',
      'pickerCanvas',
      'toastContainer',
      'themeToggle',
      'sunIcon',
      'moonIcon',
      'dropZone',
      'uploadPrompt',
      'previewStage',
      'eyedropperChip',
      'eyedropperText',
      'addPickedBtn',
      'imageName',
      'removeImage',
      'fileInput',
      'urlInput',
      'loadUrlBtn',
      'processingBar',
      'progressFill',
      'samplesGrid',
      'resultsSection',
      'colorCount',
      'paletteSizeSelect',
      'sortSelect',
      'formatTabs',
      'paletteBar',
      'colorGrid',
      'contextPreview',
      'exportTabs',
      'exportFilename',
      'exportCode',
      'copyExportBtn',
      'downloadExportBtn',
      'downloadPngBtn',
      'openChromaticLabLink',
      'openCssStudioLink',
    ]) {
      el[id] = $(id);
    }
  }

  function showToast(msg, type = 'success') {
    el.toastContainer.innerHTML = '';
    const node = document.createElement('div');
    node.className = `toast${type === 'error' ? ' toast--error' : ''}`;
    node.textContent = msg;
    el.toastContainer.appendChild(node);
    setTimeout(() => {
      if (node.parentNode) node.remove();
    }, 2200);
  }

  async function copyToClipboard(text) {
    if (!text) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(`Copied ${text}`);
        return;
      }
    } catch {
      // Fallback below
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0;width:1px;height:1px;font-size:16px';
    document.body.appendChild(ta);
    ta.focus({ preventScroll: true });
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    showToast(ok ? `Copied ${text}` : `Copy failed — select manually: ${text}`, ok ? 'success' : 'error');
  }

  /* Theme */
  function applyTheme(isDark) {
    document.documentElement.classList.toggle('dark', isDark);
    el.sunIcon.hidden = isDark;
    el.moonIcon.hidden = !isDark;
    el.themeToggle.setAttribute('aria-pressed', String(isDark));
  }

  function initTheme() {
    const saved = localStorage.getItem('theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved === 'dark' || (!saved && prefersDark));

    el.themeToggle.addEventListener('click', () => {
      const nowDark = !document.documentElement.classList.contains('dark');
      localStorage.setItem('theme', nowDark ? 'dark' : 'light');
      applyTheme(nowDark);
    });
  }

  /* Samples */
  function renderSamples() {
    const frag = document.createDocumentFragment();
    SAMPLES.forEach((sample) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sample-btn';
      btn.dataset.sample = sample.id;

      const thumb = document.createElement('canvas');
      thumb.width = 240;
      thumb.height = 128;
      sample.draw(thumb.getContext('2d'), thumb.width, thumb.height);

      const label = document.createElement('span');
      label.textContent = sample.name;

      btn.appendChild(thumb);
      btn.appendChild(label);
      btn.addEventListener('click', () => loadSample(sample));
      frag.appendChild(btn);
    });
    el.samplesGrid.innerHTML = '';
    el.samplesGrid.appendChild(frag);
  }

  function loadSample(sample) {
    if (state.isProcessing) return;
    revokePreviewUrl();
    const off = document.createElement('canvas');
    off.width = 640;
    off.height = 360;
    sample.draw(off.getContext('2d'), off.width, off.height);
    const img = new Image();
    img.onload = () => {
      state.currentImage = img;
      state.currentImageName = sample.name;
      showImageOnStage(img, `${sample.name} (Sample)`);
      extractFromImage(img);
    };
    img.src = off.toDataURL('image/png');
  }

  /* File / URL / Paste */
  function revokePreviewUrl() {
    if (state.previewObjectUrl) {
      URL.revokeObjectURL(state.previewObjectUrl);
      state.previewObjectUrl = null;
    }
  }

  function handleFile(file) {
    if (!file) return;
    if (state.isProcessing) {
      showToast('Processing in progress...', 'error');
      return;
    }
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('File too large (max 10 MB).', 'error');
      return;
    }
    revokePreviewUrl();
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      state.currentImage = img;
      state.previewObjectUrl = objectUrl;
      state.currentImageName = file.name.replace(/\.[^.]+$/, '') || 'palette';
      showImageOnStage(img, file.name);
      extractFromImage(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      showToast('Could not decode this image file.', 'error');
    };
    img.src = objectUrl;
  }

  function loadFromUrl(rawUrl) {
    const url = rawUrl.trim();
    if (!url) {
      showToast('Enter an image URL first.', 'error');
      return;
    }
    let parsed;
    try {
      parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol');
    } catch {
      showToast('Enter a valid http/https image URL.', 'error');
      return;
    }
    if (state.isProcessing) return;
    showToast('Loading image...');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      revokePreviewUrl();
      state.currentImage = img;
      const baseName = parsed.pathname.split('/').pop() || 'url-image';
      state.currentImageName = baseName.replace(/\.[^.]+$/, '') || 'url-image';
      showImageOnStage(img, baseName);
      extractFromImage(img);
      el.urlInput.value = '';
    };
    img.onerror = () => {
      showToast('Failed to load URL — server blocked CORS or image unavailable.', 'error');
    };
    img.src = url;
  }

  function showImageOnStage(img, displayName) {
    el.uploadPrompt.hidden = true;
    el.previewStage.hidden = false;
    el.imageName.textContent = displayName.length > 36 ? `${displayName.slice(0, 33)}...` : displayName;

    const maxPreview = 640;
    const scale = Math.min(1, maxPreview / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    const pw = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const ph = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
    el.pickerCanvas.width = pw;
    el.pickerCanvas.height = ph;
    el.pickerCanvas.getContext('2d').drawImage(img, 0, 0, pw, ph);

    state.pickedPixel = null;
    el.eyedropperChip.style.backgroundColor = 'transparent';
    el.eyedropperText.textContent = 'Hover or click image to pick pixel';
    el.addPickedBtn.hidden = true;
  }

  function extractFromImage(img) {
    state.isProcessing = true;
    el.processingBar.hidden = false;
    el.progressFill.style.width = '35%';

    requestAnimationFrame(() => {
      const maxDim = 220;
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const ratio = Math.min(1, maxDim / Math.max(iw, ih));
      const w = Math.max(1, Math.round(iw * ratio));
      const h = Math.max(1, Math.round(ih * ratio));
      el.analysisCanvas.width = w;
      el.analysisCanvas.height = h;
      const ctx = el.analysisCanvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);

      let rgba;
      try {
        rgba = ctx.getImageData(0, 0, w, h).data;
      } catch {
        state.isProcessing = false;
        el.processingBar.hidden = true;
        showToast('Canvas blocked by CORS policy. Upload the file directly.', 'error');
        return;
      }

      el.progressFill.style.width = '80%';
      const targetCount = parseInt(el.paletteSizeSelect.value, 10) || 8;
      state.extractedColors = CE.extractFromRgbaData(rgba, targetCount);

      if (state.extractedColors.length === 0) {
        state.isProcessing = false;
        el.processingBar.hidden = true;
        showToast('No opaque colors found in image.', 'error');
        return;
      }

      el.progressFill.style.width = '100%';
      setTimeout(() => {
        state.isProcessing = false;
        el.processingBar.hidden = true;
        el.progressFill.style.width = '0%';
        el.resultsSection.hidden = false;
        renderResults();
        showToast(`${state.extractedColors.length} colors extracted`);
      }, 140);
    });
  }

  function resetStage() {
    revokePreviewUrl();
    state.currentImage = null;
    state.extractedColors = [];
    state.pickedPixel = null;
    el.fileInput.value = '';
    el.uploadPrompt.hidden = false;
    el.previewStage.hidden = true;
    el.resultsSection.hidden = true;
    el.colorGrid.innerHTML = '';
    el.paletteBar.innerHTML = '';
    el.analysisCanvas.width = 1;
    el.analysisCanvas.height = 1;
  }

  /* Eyedropper on #pickerCanvas */
  function readCanvasPixel(event) {
    const canvas = el.pickerCanvas;
    if (!canvas.width || !canvas.height) return null;
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(canvas.width - 1, Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * canvas.width)));
    const y = Math.min(canvas.height - 1, Math.max(0, Math.floor(((event.clientY - rect.top) / rect.height) * canvas.height)));
    try {
      const d = canvas.getContext('2d', { willReadFrequently: true }).getImageData(x, y, 1, 1).data;
      return { r: d[0], g: d[1], b: d[2], x, y };
    } catch {
      return null;
    }
  }

  /* Render Palette + Previews + Exporters */
  function renderResults() {
    const ordered = CE.sortColors(state.extractedColors, state.sortBy);
    if (!ordered.length) return;
    state.extractedColors = ordered;

    const fmt = state.currentFormat;
    el.colorCount.textContent = `${ordered.length} colors extracted · click any swatch or segment to copy ${fmt.toUpperCase()}`;

    /* 1. Proportional Dominance Bar */
    const barFrag = document.createDocumentFragment();
    ordered.forEach((c, idx) => {
      const seg = document.createElement('div');
      seg.className = 'palette-bar__seg';
      seg.style.flexGrow = String(Math.max(c.percent || 5, 5));
      seg.style.backgroundColor = c.hex;
      seg.style.color = c.contrastLabel;
      seg.dataset.ci = String(idx);
      seg.setAttribute('role', 'button');
      seg.setAttribute('tabindex', '0');
      const val = CE.formatColor(c, fmt);
      seg.setAttribute('aria-label', `Copy color ${val} (${c.percent}%)`);
      seg.title = `${val} (${c.percent}%)`;
      if (ordered.length <= 12 && (c.custom || c.percent >= 4)) {
        seg.textContent = c.custom ? 'PIN' : `${c.percent}%`;
      }

      const handleCopy = () => copyToClipboard(CE.formatColor(state.extractedColors[idx], state.currentFormat));
      seg.addEventListener('click', handleCopy);
      seg.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCopy();
        }
      });
      barFrag.appendChild(seg);
    });
    el.paletteBar.innerHTML = '';
    el.paletteBar.appendChild(barFrag);

    /* 2. Swatch Grid */
    const gridFrag = document.createDocumentFragment();
    ordered.forEach((c, idx) => {
      const val = CE.formatColor(c, fmt);
      const card = document.createElement('article');
      card.className = 'color-swatch';
      card.dataset.ci = String(idx);

      const top = document.createElement('div');
      top.className = 'swatch-top';
      top.style.backgroundColor = c.hex;
      top.setAttribute('role', 'button');
      top.setAttribute('tabindex', '0');
      top.setAttribute('aria-label', `Copy ${val}`);
      const chipBg = c.contrastLabel === '#ffffff' ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.1)';

      const idxChip = document.createElement('span');
      idxChip.className = 'swatch-chip';
      idxChip.style.background = chipBg;
      idxChip.style.color = c.contrastLabel;
      idxChip.textContent = c.custom ? `PICK · #${idx + 1}` : `#${String(idx + 1).padStart(2, '0')} · ${c.percent}%`;

      const wcagChip = document.createElement('span');
      wcagChip.className = 'swatch-chip';
      wcagChip.style.background = chipBg;
      wcagChip.style.color = c.contrastLabel;
      wcagChip.textContent = c.bestBadge;

      top.appendChild(idxChip);
      top.appendChild(wcagChip);

      const copyHandler = () => copyToClipboard(CE.formatColor(c, state.currentFormat));
      top.addEventListener('click', copyHandler);
      top.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          copyHandler();
        }
      });

      const body = document.createElement('div');
      body.className = 'swatch-body';

      const head = document.createElement('div');
      head.className = 'swatch-head';

      const valueEl = document.createElement('span');
      valueEl.className = 'swatch-value color-value';
      valueEl.textContent = val;
      valueEl.title = val;

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn--secondary btn--xs';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', copyHandler);

      head.appendChild(valueEl);
      head.appendChild(copyBtn);

      const sub = document.createElement('div');
      sub.className = 'swatch-sub';
      const altEl = document.createElement('span');
      altEl.textContent = fmt === 'hex' ? c.oklch : c.hex;
      const ratioEl = document.createElement('span');
      ratioEl.textContent = `W:${c.contrast.white} B:${c.contrast.black}`;
      sub.appendChild(altEl);
      sub.appendChild(ratioEl);

      const actions = document.createElement('div');
      actions.className = 'swatch-actions';

      const badge = document.createElement('span');
      const tier = c.bestBadge === 'AAA' ? 'aaa' : c.bestBadge.startsWith('AA') ? 'aa' : 'low';
      badge.className = `wcag-pill wcag-pill--${tier}`;
      badge.textContent = `WCAG ${c.bestBadge}`;

      const labAnchor = document.createElement('a');
      labAnchor.href = `https://oathanrex.github.io/chromatic-laboratory/?hex=${encodeURIComponent(c.hex)}`;
      labAnchor.target = '_blank';
      labAnchor.rel = 'noopener noreferrer';
      labAnchor.className = 'btn btn--secondary btn--xs';
      labAnchor.textContent = 'Scale ↗';

      actions.appendChild(badge);
      actions.appendChild(labAnchor);

      body.appendChild(head);
      body.appendChild(sub);
      body.appendChild(actions);

      card.appendChild(top);
      card.appendChild(body);
      gridFrag.appendChild(card);
    });
    el.colorGrid.innerHTML = '';
    el.colorGrid.appendChild(gridFrag);

    /* 3. Palette-in-Context Preview */
    renderContextPreview(ordered);

    /* 4. Exporter & Deep Links */
    renderExporter(ordered);
    updateSuiteLinks(ordered);
  }

  function renderContextPreview(colors) {
    const byLum = CE.sortColors(colors, 'luminance');
    const darkest = byLum[0];
    const lightest = byLum[byLum.length - 1];
    const vibrant =
      colors.slice().sort((a, b) => b.hslObj.s - a.hslObj.s)[0] || colors[0];
    const useLightSurface = lightest.luminance >= 175;
    const bgHex = useLightSurface ? lightest.hex : '#FAF9F6';
    const bgLum = useLightSurface ? lightest.luminance : 249;
    const inkHex = darkest.luminance <= 95 ? darkest.hex : '#141518';
    const secondary =
      colors.find((c) => c.hex !== vibrant.hex && Math.abs(c.luminance - bgLum) >= 55) || darkest;

    el.contextPreview.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'context-card';
    card.style.backgroundColor = bgHex;
    card.style.color = inkHex;

    const eye = document.createElement('span');
    eye.className = 'context-card__eyebrow';
    eye.style.color = vibrant.contrast.white >= 3.5 || vibrant.luminance < 150 ? vibrant.hex : inkHex;
    eye.textContent = 'Palette Specimen · Auto-Mapped Contrast';

    const h = document.createElement('h3');
    h.className = 'context-card__h';
    h.textContent = 'Editorial Surface & Accent Balance';

    const p = document.createElement('p');
    p.className = 'context-card__p';
    p.textContent = `Testing ${vibrant.hex} as primary action, ${secondary.hex} as secondary tint, and ${inkHex} ink on ${bgHex}.`;

    const row = document.createElement('div');
    row.className = 'context-card__row';

    const b1 = document.createElement('span');
    b1.className = 'context-btn';
    b1.style.backgroundColor = vibrant.hex;
    b1.style.color = vibrant.contrastLabel;
    b1.textContent = `Primary (${vibrant.hex})`;

    const b2 = document.createElement('span');
    b2.className = 'context-btn';
    b2.style.border = `2px solid ${secondary.hex}`;
    b2.style.color = inkHex;
    b2.textContent = `Outline (${secondary.hex})`;

    row.appendChild(b1);
    row.appendChild(b2);
    card.appendChild(eye);
    card.appendChild(h);
    card.appendChild(p);
    card.appendChild(row);
    el.contextPreview.appendChild(card);
  }

  function renderExporter(colors) {
    const spec = CE.EXPORT_SPECS[state.exportFormat] || CE.EXPORT_SPECS.tailwind4;
    el.exportFilename.textContent = spec.filename;
    el.exportCode.textContent = CE.generateExport(state.exportFormat, colors);
    el.exportTabs.querySelectorAll('.export-tab').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.export === state.exportFormat));
    });
  }

  function updateSuiteLinks(colors) {
    if (colors[0] && el.openChromaticLabLink) {
      el.openChromaticLabLink.href = `https://oathanrex.github.io/chromatic-laboratory/?hex=${encodeURIComponent(colors[0].hex)}`;
    }
    if (colors.length >= 2 && el.openCssStudioLink) {
      const pal = colors.slice(0, 5).map((c) => c.hex.replace('#', '')).join(',');
      el.openCssStudioLink.href = `https://oathanrex.github.io/css-studio-pro/?palette=${encodeURIComponent(pal)}`;
    }
  }

  function downloadPngCard() {
    const colors = state.extractedColors;
    if (!colors.length) return;
    const W = 1200;
    const cols = Math.min(colors.length, 4);
    const rows = Math.ceil(colors.length / cols);
    const padX = 56;
    const startY = 148;
    const gap = 20;
    const cardW = (W - padX * 2 - gap * (cols - 1)) / cols;
    const cardH = colors.length <= 8 ? 190 : 152;
    const H = Math.max(460, startY + rows * cardH + Math.max(0, rows - 1) * gap + 48);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#F7F7F5';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#141518';
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Palette — ${state.currentImageName}`, 56, 72);

    ctx.fillStyle = '#52555E';
    ctx.font = '18px ui-monospace, monospace';
    ctx.fillText(`Pro Color Extractor · ${colors.length} colors · oathanrex.github.io/pro-color-extractor`, 56, 108);

    colors.forEach((col, i) => {
      const colIdx = i % cols;
      const rowIdx = Math.floor(i / cols);
      const x = padX + colIdx * (cardW + gap);
      const y = startY + rowIdx * (cardH + gap);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y, cardW, cardH);
      ctx.strokeStyle = '#E2E2DC';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, cardW, cardH);

      ctx.fillStyle = col.hex;
      ctx.fillRect(x, y, cardW, cardH * 0.62);

      ctx.fillStyle = '#141518';
      ctx.font = 'bold 20px ui-monospace, monospace';
      ctx.fillText(col.hex, x + 14, y + cardH * 0.62 + 30);

      ctx.fillStyle = '#52555E';
      ctx.font = '13px ui-monospace, monospace';
      ctx.fillText(`${col.oklch} · ${col.percent}%`, x + 14, y + cardH * 0.62 + 54);
    });

    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${state.currentImageName}-palette.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('Downloaded PNG palette card');
  }

  function bindEvents() {
    /* Dropzone */
    el.dropZone.addEventListener('click', (e) => {
      if (e.target.closest('#previewStage')) return;
      el.fileInput.click();
    });
    el.dropZone.addEventListener('keydown', (e) => {
      if (e.target.closest('#previewStage')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.fileInput.click();
      }
    });
    el.fileInput.addEventListener('change', (e) => {
      if (e.target.files[0]) handleFile(e.target.files[0]);
    });

    ['dragenter', 'dragover'].forEach((evt) => {
      el.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.dropZone.classList.add('drag-over');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      el.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.dropZone.classList.remove('drag-over');
      });
    });
    el.dropZone.addEventListener('drop', (e) => {
      const f = e.dataTransfer?.files?.[0];
      if (f) handleFile(f);
    });

    el.removeImage.addEventListener('click', (e) => {
      e.stopPropagation();
      resetStage();
    });

    /* URL loader */
    el.loadUrlBtn.addEventListener('click', () => loadFromUrl(el.urlInput.value));
    el.urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') loadFromUrl(el.urlInput.value);
    });

    /* Clipboard paste */
    let lastPaste = 0;
    document.addEventListener('paste', (e) => {
      if (Date.now() - lastPaste < 400) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          lastPaste = Date.now();
          const f = item.getAsFile();
          if (f) handleFile(f);
          break;
        }
      }
    });

    /* Interactive Picker Canvas Eyedropper */
    el.pickerCanvas.addEventListener('mousemove', (e) => {
      const px = readCanvasPixel(e);
      if (!px) return;
      const hex = CE.rgbToHex(px.r, px.g, px.b);
      el.eyedropperChip.style.backgroundColor = hex;
      el.eyedropperText.textContent = `${hex} · (${px.x}, ${px.y})`;
    });
    el.pickerCanvas.addEventListener('click', (e) => {
      e.stopPropagation();
      const px = readCanvasPixel(e);
      if (!px) return;
      state.pickedPixel = px;
      const hex = CE.rgbToHex(px.r, px.g, px.b);
      el.eyedropperChip.style.backgroundColor = hex;
      el.eyedropperText.textContent = `Picked ${hex} (${px.x}, ${px.y})`;
      el.addPickedBtn.hidden = false;
      copyToClipboard(hex);
    });
    el.addPickedBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const px = state.pickedPixel;
      if (!px) return;
      const hex = CE.rgbToHex(px.r, px.g, px.b);
      if (state.extractedColors.some((c) => c.hex === hex)) {
        showToast(`${hex} is already in palette`);
        return;
      }
      const totalWeight = state.extractedColors.reduce((a, c) => a + (c.weight || 1), 0) || 100;
      const entry = CE.buildColorEntry(px.r, px.g, px.b, Math.round(totalWeight * 0.05), totalWeight, true);
      state.extractedColors.push(entry);
      el.resultsSection.hidden = false;
      renderResults();
      showToast(`Added ${hex} to palette`);
    });

    /* Controls */
    el.paletteSizeSelect.addEventListener('change', () => {
      if (state.currentImage) extractFromImage(state.currentImage);
    });

    el.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderResults();
    });

    el.formatTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('.format-tab');
      if (!tab) return;
      state.currentFormat = tab.dataset.format;
      el.formatTabs.querySelectorAll('.format-tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-checked', String(active));
      });
      renderResults();
    });

    el.exportTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.export-tab');
      if (!btn) return;
      state.exportFormat = btn.dataset.export;
      renderExporter(state.extractedColors);
    });

    el.copyExportBtn.addEventListener('click', () => copyToClipboard(el.exportCode.textContent));

    el.downloadExportBtn.addEventListener('click', () => {
      const spec = CE.EXPORT_SPECS[state.exportFormat] || CE.EXPORT_SPECS.tailwind4;
      const blob = new Blob([el.exportCode.textContent], { type: spec.mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = spec.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Downloaded ${spec.filename}`);
    });

    el.downloadPngBtn.addEventListener('click', downloadPngCard);
  }

  function init() {
    cacheElements();
    initTheme();
    renderSamples();
    bindEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
