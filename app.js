(() => {
  'use strict';

  // Fallback gallery (used if opened locally without a web server)
  const FALLBACK_PHOTOS = [
    { src: 'fotos/placeholders/mes-01.svg', date: '2025-12-20', label: 'Mes 1', caption: 'Recién nacido' },
    { src: 'fotos/placeholders/mes-02.svg', date: '2026-01-20', label: 'Mes 2', caption: 'Primeras sonrisas' },
    { src: 'fotos/placeholders/mes-04.svg', date: '2026-03-20', label: 'Mes 4', caption: 'Descubriendo el mundo' },
    { src: 'fotos/placeholders/mes-06.svg', date: '2026-05-20', label: 'Mes 6', caption: 'Medio añito' },
    { src: 'fotos/placeholders/mes-08.svg', date: '2026-07-20', label: 'Mes 8', caption: 'Con mi mascota' },
    { src: 'fotos/placeholders/mes-10.svg', date: '2026-09-20', label: 'Mes 10', caption: 'Primeros pasos' },
    { src: 'fotos/placeholders/mes-11.svg', date: '2026-10-20', label: 'Mes 11', caption: 'Casi un año' },
    { src: 'fotos/placeholders/mes-12.svg', date: '2026-12-01', label: 'Mes 12', caption: '¡Mi primer año!' },
  ];

  const track = document.getElementById('filmTrack');
  const prevBtn = document.getElementById('filmPrev');
  const nextBtn = document.getElementById('filmNext');
  const counterEl = document.getElementById('filmCounter');
  const progressFill = document.getElementById('filmProgressFill');

  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightboxImg');
  const lbTitle = document.getElementById('lightboxTitle');
  const lbSub = document.getElementById('lightboxSub');
  const lbClose = document.getElementById('lightboxClose');
  const lbPrev = document.getElementById('lightboxPrev');
  const lbNext = document.getElementById('lightboxNext');

  const copyBtn = document.getElementById('copyAddressBtn');
  const toastEl = document.getElementById('toast');

  let photos = [];
  let currentLbIndex = 0;

  // Format YYYY-MM-DD cleanly into Spanish short date (e.g. "Dic 2025")
  function formatDateEs(isoDate) {
    if (!isoDate) return '';
    const parts = String(isoDate).split('-');
    if (parts.length < 2) return isoDate;
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const m = parseInt(parts[1], 10) - 1;
    if (m >= 0 && m < 12) {
      return `${months[m]} ${parts[0]}`;
    }
    return isoDate;
  }

  // Sort oldest to newest reliably
  function sortOldestToNewest(list) {
    return [...list].sort((a, b) => {
      if (typeof a.order === 'number' && typeof b.order === 'number') {
        return a.order - b.order;
      }
      const da = a.date ? Date.parse(a.date) : 0;
      const db = b.date ? Date.parse(b.date) : 0;
      if (!Number.isNaN(da) && !Number.isNaN(db) && da !== db) {
        return da - db;
      }
      return String(a.src || '').localeCompare(String(b.src || ''), undefined, { numeric: true });
    });
  }

  function renderFilmRoll(list) {
    photos = sortOldestToNewest(list);
    track.innerHTML = '';

    photos.forEach((photo, index) => {
      const frameNum = String(index + 1).padStart(2, '0');
      const btn = document.createElement('button');
      btn.type = 'button';
      const orientClass = photo.orientation ? ` film-frame--${photo.orientation}` : '';
      btn.className = `film-frame${orientClass}`;
      btn.setAttribute('aria-label', `Ver foto ${index + 1}: ${photo.caption || photo.label || ''}`);

      const imgSrc = photo.thumb || photo.src;
      const dateLabel = photo.label || formatDateEs(photo.date);

      btn.innerHTML = `
        <div class="film-frame-meta" aria-hidden="true">
          <span>◄ ${frameNum}A</span>
          <span>35MM</span>
        </div>
        <div class="film-photo-box">
          <img src="${imgSrc}" alt="${photo.caption || dateLabel || 'Fotografía'}" loading="${index < 5 ? 'eager' : 'lazy'}" decoding="async">
        </div>
        <div class="film-frame-footer">
          <span class="film-frame-label">${dateLabel}</span>
          <span class="film-frame-date">#${frameNum}</span>
        </div>
      `;

      btn.addEventListener('click', () => {
        if (wasDragging) return;
        openLightbox(index);
      });

      track.appendChild(btn);
    });

    updateScrollUI();
  }

  function updateScrollUI() {
    if (!track || photos.length === 0) return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, track.scrollLeft / maxScroll)) : 1;

    // Approximate active frame index
    const activeIndex = Math.min(
      photos.length,
      Math.max(1, Math.round(ratio * (photos.length - 1)) + 1)
    );

    if (counterEl) {
      counterEl.textContent = `${activeIndex} / ${photos.length}`;
    }

    if (progressFill) {
      const minPct = Math.max(12, 100 / photos.length);
      const pct = minPct + ratio * (100 - minPct);
      progressFill.style.width = `${pct.toFixed(1)}%`;
    }

    if (prevBtn) prevBtn.disabled = track.scrollLeft <= 4;
    if (nextBtn) nextBtn.disabled = track.scrollLeft >= maxScroll - 4;
  }

  function scrollByFrame(direction) {
    const firstFrame = track.querySelector('.film-frame');
    const step = firstFrame ? firstFrame.getBoundingClientRect().width + 20 : 280;
    track.scrollBy({ left: direction * step, behavior: 'smooth' });
  }

  if (prevBtn) prevBtn.addEventListener('click', () => scrollByFrame(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => scrollByFrame(1));
  if (track) {
    track.addEventListener('scroll', updateScrollUI, { passive: true });
    window.addEventListener('resize', updateScrollUI, { passive: true });
  }

  // Clickable progress bar to scrub quickly across all 61 photos
  const progressBar = progressFill ? progressFill.parentElement : null;
  if (progressBar && track) {
    progressBar.addEventListener('click', (e) => {
      const rect = progressBar.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      track.scrollTo({ left: ratio * maxScroll, behavior: 'smooth' });
    });
  }

  // Smooth desktop mouse drag-to-scroll on film roll
  let isPointerDown = false;
  let startX = 0;
  let startScrollLeft = 0;
  let wasDragging = false;

  if (track) {
    track.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      isPointerDown = true;
      wasDragging = false;
      startX = e.pageX;
      startScrollLeft = track.scrollLeft;
      track.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', (e) => {
      if (!isPointerDown) return;
      const dx = e.pageX - startX;
      if (Math.abs(dx) > 6) wasDragging = true;
      track.scrollLeft = startScrollLeft - dx * 1.15;
    });

    window.addEventListener('mouseup', () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      track.classList.remove('is-dragging');
      setTimeout(() => { wasDragging = false; }, 50);
    });
  }

  // Lightbox viewer (loads full high-res image & preloads neighbors)
  function openLightbox(index) {
    currentLbIndex = (index + photos.length) % photos.length;
    const item = photos[currentLbIndex];
    if (!item) return;
    lbImg.src = item.src;
    lbImg.alt = item.caption || item.label || 'Fotografía';
    lbTitle.textContent = item.caption || item.label || `Foto ${currentLbIndex + 1}`;
    lbSub.textContent = `Foto ${currentLbIndex + 1} de ${photos.length}`;
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    // Preload prev & next full-res images smoothly
    [currentLbIndex - 1, currentLbIndex + 1].forEach((nIdx) => {
      const neighbor = photos[(nIdx + photos.length) % photos.length];
      if (neighbor && neighbor.src) {
        const pre = new Image();
        pre.src = neighbor.src;
      }
    });
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => openLightbox(currentLbIndex - 1));
  if (lbNext) lbNext.addEventListener('click', () => openLightbox(currentLbIndex + 1));

  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    // Touch swipe inside lightbox
    let touchStartX = 0;
    lightbox.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) {
        openLightbox(currentLbIndex + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });
  }

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') openLightbox(currentLbIndex - 1);
    if (e.key === 'ArrowRight') openLightbox(currentLbIndex + 1);
  });

  // Copy address button
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const address = 'HFJC+46, Anapoima, Cundinamarca 252648';
      try {
        await navigator.clipboard.writeText(address);
        showToast('¡Dirección copiada!');
      } catch {
        const tmp = document.createElement('textarea');
        tmp.value = address;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        document.body.removeChild(tmp);
        showToast('¡Dirección copiada!');
      }
    });
  }

  // Scroll reveal
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // Load photos manifest (with seamless fallback)
  async function initGallery() {
    try {
      const res = await fetch('fotos/photos.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('manifest unavailable');
      const data = await res.json();
      if (data && Array.isArray(data.photos) && data.photos.length > 0) {
        renderFilmRoll(data.photos);
        return;
      }
    } catch {
      // Fallback when opened directly via file://
    }
    renderFilmRoll(FALLBACK_PHOTOS);
  }

  initGallery();
})();
