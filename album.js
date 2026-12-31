'use strict';

// Add future photos here and increase albumPhotoCount in sw.js for offline play.
const AchooAlbum = (() => {
  const photos = [
    {src:'photos/01.webp', description:'Game character screenshot'},
    {src:'photos/02.webp', description:'Portrait by a mirror'},
    {src:'photos/03.webp', description:'Muniii resting by a window'},
    {src:'photos/04.webp', description:'Two handwritten notes'},
    {src:'photos/05.webp', description:'At the cinema'},
    {src:'photos/06.webp', description:'Cozy hooded portrait'},
    {src:'photos/07.webp', description:'An evening under string lights'},
    {src:'photos/08.webp', description:'A playful table selfie'},
    {src:'photos/09.webp', description:'Portrait in red and pink'},
    {src:'photos/10.webp', description:'Game character artwork'},
    {src:'photos/11.webp', description:'A room with bouquets'},
    {src:'photos/12.webp', description:'A smiling selfie together'},
    {src:'photos/13.webp', description:'A smiling outdoor portrait'},
    {src:'photos/14.webp', description:'Family portrait'},
    {src:'photos/15.webp', description:'A smiling selfie together at night'}
  ];
  const pageSize = 3;
  const pageCount = Math.ceil(photos.length / pageSize);
  const album = document.getElementById('albumDialog');
  const photoDialog = document.getElementById('photoDialog');
  const page = document.getElementById('albumPage');
  const prints = document.getElementById('albumPrints');
  const previous = document.getElementById('previousAlbumPage');
  const next = document.getElementById('nextAlbumPage');
  const openedKey = 'achoo-photo-album-opened-v1';
  const seenCountKey = 'achoo-photo-album-seen-count-v1';
  const entry = document.getElementById('openAlbum');
  const badge = document.getElementById('albumBadge');
  let lastSeenCount = 0;
  try {
    const savedCount = localStorage.getItem(seenCountKey);
    if (savedCount !== null) {
      const count = Number(savedCount);
      if (Number.isInteger(count) && count >= 0) lastSeenCount = count;
    } else if (localStorage.getItem(openedKey) === 'true') {
      lastSeenCount = 14; // The previous album had 14 photos.
    }
  } catch {}
  let pageIndex = 0;
  let touchStart = null;
  let suppressClickUntil = 0;

  function renderBadge() {
    const hasNewPhotos = lastSeenCount < photos.length;
    badge.hidden = !hasNewPhotos;
    entry.setAttribute('aria-label', hasNewPhotos ? 'Open new photo scrapbook' : 'Open photo scrapbook');
  }
  renderBadge();

  function openPhoto(photo, index) {
    const image = document.getElementById('largePhoto');
    image.src = photo.src;
    image.alt = photo.description;
    document.getElementById('largePhotoCount').textContent = `Photo ${index + 1} of ${photos.length}`;
    photoDialog.showModal();
    document.getElementById('closePhoto').focus({preventScroll:true});
    AchooSound.play('tap');
  }

  function renderPage(direction = 0) {
    prints.replaceChildren();
    const start = pageIndex * pageSize;
    const currentPhotos = photos.slice(start,start + pageSize);
    page.dataset.count = String(currentPhotos.length);
    currentPhotos.forEach((photo, offset) => {
      const index = start + offset;
      const print = document.createElement('button');
      print.type = 'button';
      print.className = 'polaroid';
      print.setAttribute('aria-label',`View photo ${index + 1} of ${photos.length}: ${photo.description}`);
      const image = document.createElement('img');
      image.src = photo.src;
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      const label = document.createElement('span');
      label.textContent = `♡ ${String(index + 1).padStart(2,'0')}`;
      print.append(image,label);
      print.addEventListener('click',() => openPhoto(photo,index));
      prints.append(print);
    });
    prints.classList.remove('page-next','page-previous');
    if (direction) {
      void prints.offsetWidth;
      prints.classList.add(direction > 0 ? 'page-next' : 'page-previous');
    }
    document.getElementById('albumPageCount').textContent = `${pageIndex + 1} / ${pageCount}`;
    previous.disabled = pageIndex === 0;
    next.disabled = pageIndex === pageCount - 1;
  }

  function turnPage(direction) {
    const target = pageIndex + direction;
    if (target < 0 || target >= pageCount) return;
    pageIndex = target;
    renderPage(direction);
    AchooSound.playPageTurn();
  }

  entry.addEventListener('click',() => {
    lastSeenCount = photos.length;
    try {
      localStorage.setItem(seenCountKey,String(lastSeenCount));
      localStorage.removeItem(openedKey);
    } catch {}
    renderBadge();
    renderPage();
    album.showModal();
    document.getElementById('closeAlbum').focus({preventScroll:true});
    AchooSound.play('tap');
  });
  document.getElementById('closeAlbum').addEventListener('click',() => album.close());
  document.getElementById('closePhoto').addEventListener('click',() => photoDialog.close());
  previous.addEventListener('click',() => turnPage(-1));
  next.addEventListener('click',() => turnPage(1));
  album.addEventListener('keydown',event => {
    if (photoDialog.open) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      turnPage(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  page.addEventListener('touchstart',event => {
    if (event.touches.length !== 1) { touchStart = null; return; }
    touchStart = {x:event.touches[0].clientX,y:event.touches[0].clientY};
  },{passive:true});
  page.addEventListener('touchend',event => {
    if (!touchStart || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - touchStart.x;
    const dy = event.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      suppressClickUntil = performance.now() + 450;
      turnPage(dx < 0 ? 1 : -1);
    }
  },{passive:true});
  page.addEventListener('touchcancel',() => { touchStart = null; });
  page.addEventListener('click',event => {
    if (performance.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopPropagation();
    }
  },true);

  return {photos};
})();
