'use strict';

const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');

if (menuToggle && nav) {
  const desktop = window.matchMedia('(min-width: 1001px)');
  const isMenuOpen = () => menuToggle.getAttribute('aria-expanded') === 'true';
  const setMenuOpen = (open) => {
    nav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
  };
  const outsideMenu = (target) => !nav.contains(target) && !menuToggle.contains(target);

  setMenuOpen(false);
  menuToggle.addEventListener('click', () => setMenuOpen(!desktop.matches && !isMenuOpen()));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a[href]')) setMenuOpen(false);
  });
  document.addEventListener('click', (event) => {
    if (isMenuOpen() && outsideMenu(event.target)) setMenuOpen(false);
  });
  document.addEventListener('focusin', (event) => {
    if (isMenuOpen() && outsideMenu(event.target)) setMenuOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || !isMenuOpen()) return;
    event.preventDefault();
    setMenuOpen(false);
    menuToggle.focus();
  });
  desktop.addEventListener('change', () => {
    if (desktop.matches) setMenuOpen(false);
  });
}

const hero = document.getElementById('hero');
const previousSlide = document.getElementById('prevSlide');
const nextSlide = document.getElementById('nextSlide');
const currentSlide = document.getElementById('currentSlide');
const slideStatus = document.getElementById('slideStatus');

if (hero && previousSlide && nextSlide && currentSlide && slideStatus) {
  const slides = [...hero.querySelectorAll('[data-slide]')];
  if (slides.length) {
    let activeIndex = 0;
    let touchStart;

    const showSlide = (index, fallbackFocus) => {
      const previous = slides[activeIndex];
      const focused = document.activeElement;
      activeIndex = (index + slides.length) % slides.length;
      const active = slides[activeIndex];
      active.hidden = false;

      if (previous !== active && previous.contains(focused)) {
        const focusable = 'a[href], button:not([disabled])';
        const focusedIndex = [...previous.querySelectorAll(focusable)].indexOf(focused);
        const counterpart = active.querySelectorAll(focusable)[focusedIndex];
        (counterpart || fallbackFocus).focus({ preventScroll: true });
      }

      for (const slide of slides) slide.hidden = slide !== active;
      const position = activeIndex + 1;
      hero.dataset.active = String(position);
      currentSlide.textContent = String(position).padStart(2, '0');
      slideStatus.textContent = `${slides.length}枚中の${position}枚目　${active.dataset.slide}`;
    };

    const moveSlide = (direction) => {
      showSlide(activeIndex + direction, direction < 0 ? previousSlide : nextSlide);
    };
    previousSlide.addEventListener('click', () => moveSlide(-1));
    nextSlide.addEventListener('click', () => moveSlide(1));
    hero.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!event.target.closest('a[href], button')) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      moveSlide(event.key === 'ArrowLeft' ? -1 : 1);
    });
    hero.addEventListener('touchstart', (event) => {
      touchStart = event.touches.length === 1 ? event.touches[0] : undefined;
    }, { passive: true });
    hero.addEventListener('touchcancel', () => { touchStart = undefined; });
    hero.addEventListener('touchend', (event) => {
      if (!touchStart) return;
      const end = [...event.changedTouches].find(touch => touch.identifier === touchStart.identifier);
      const start = touchStart;
      touchStart = undefined;
      if (!end || event.touches.length) return;
      const horizontal = end.clientX - start.clientX;
      const vertical = end.clientY - start.clientY;
      if (Math.abs(horizontal) >= 50 && Math.abs(horizontal) > Math.abs(vertical) * 1.5) {
        moveSlide(horizontal > 0 ? -1 : 1);
      }
    }, { passive: true });
    showSlide(0, nextSlide);
  }
}

const share = document.getElementById('share');
const shareText = document.getElementById('shareText');
const copyText = document.getElementById('copyText');
const copyStatus = document.getElementById('copyStatus');

if (share && shareText && copyText && copyStatus) {
  const topics = [...share.querySelectorAll('button[data-topic]')];
  let copyAttempt = 0;

  const selectShareText = () => {
    const selection = window.getSelection();
    if (!selection) return false;
    const range = document.createRange();
    range.selectNodeContents(shareText);
    selection.removeAllRanges();
    selection.addRange(range);
    return true;
  };

  const selectTopic = (topic) => {
    copyAttempt += 1;
    for (const option of topics) option.setAttribute('aria-pressed', String(option === topic));
    shareText.textContent = `${topic.dataset.message}\n${topic.dataset.url}`;
    copyStatus.textContent = '';
  };

  for (const topic of topics) topic.addEventListener('click', () => selectTopic(topic));
  if (topics.length) selectTopic(topics[0]);
  for (const link of document.querySelectorAll('a[data-for-topic]')) {
    link.addEventListener('click', () => {
      const topic = topics.find(button => button.dataset.topic === link.dataset.forTopic);
      if (topic) selectTopic(topic);
    });
  }

  copyText.addEventListener('click', async () => {
    const attempt = ++copyAttempt;
    copyStatus.textContent = '';
    let copied = false;

    if (location.protocol !== 'file:' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareText.textContent);
        copied = true;
      } catch {
        // The selected text can still be copied where clipboard permission is unavailable.
      }
    }

    if (attempt !== copyAttempt) return;
    if (!copied && selectShareText()) {
      try { copied = document.execCommand('copy'); }
      catch { copied = false; }
      if (copied) window.getSelection()?.removeAllRanges();
    }
    if (copied) recordAction('intro_copy', 'share', currentTopic());
    copyStatus.textContent = copied
      ? 'コピーしました。送信前にご自身の言葉を添えてお使いください。'
      : '文章を選択しました。お使いの端末の操作でコピーしてください。';
  });
}

const dialogTriggers = new Map();
for (const button of document.querySelectorAll('button[data-open]')) {
  const dialog = document.getElementById(button.dataset.open);
  if (!(dialog instanceof HTMLDialogElement)) continue;
  if (!dialogTriggers.has(dialog)) dialogTriggers.set(dialog, []);
  dialogTriggers.get(dialog).push(button);
}

function findLocalAnchor(link) {
  if (!link?.hash || link.hash === '#' || link.origin !== location.origin
      || link.pathname !== location.pathname || link.search !== location.search) return null;
  try { return document.getElementById(decodeURIComponent(link.hash.slice(1))); }
  catch { return null; }
}

for (const [dialog, triggers] of dialogTriggers) {
  let opener;
  let beganOnBackdrop = false;

  for (const button of triggers) {
    button.addEventListener('click', () => {
      if (dialog.open) return;
      opener = button;
      dialog.showModal();
    });
  }
  const isBackdrop = (event) => {
    if (event.target !== dialog) return false;
    const bounds = dialog.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom;
  };
  dialog.addEventListener('pointerdown', (event) => { beganOnBackdrop = isBackdrop(event); });
  dialog.addEventListener('pointercancel', () => { beganOnBackdrop = false; });
  dialog.addEventListener('click', (event) => {
    const target = event.target;
    const anchor = findLocalAnchor(target.closest('a[href]'));
    if (target.closest('[data-close]') || (beganOnBackdrop && isBackdrop(event)) || (anchor && !dialog.contains(anchor))) {
      dialog.close();
    }
    beganOnBackdrop = false;
  });
  dialog.addEventListener('close', () => {
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = undefined;
  });
}

const business = document.getElementById('business');
const filterResult = document.getElementById('filterResult');

if (business && filterResult) {
  const filters = [...business.querySelectorAll('button[data-filter]')];
  const services = [...business.querySelectorAll('[data-service]')];

  const applyFilter = (category) => {
    for (const filter of filters) filter.setAttribute('aria-pressed', String(filter.dataset.filter === category));
    let visibleCount = 0;
    for (const service of services) {
      service.hidden = category !== 'all' && service.dataset.service !== category;
      if (!service.hidden) visibleCount += 1;
    }
    filterResult.textContent = `${visibleCount}件を表示中`;
  };

  for (const filter of filters) filter.addEventListener('click', () => applyFilter(filter.dataset.filter));
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const anchor = findLocalAnchor(event.target.closest('a[href]'));
    if (anchor && business.contains(anchor)) applyFilter('all');
  });
  window.addEventListener('hashchange', () => {
    const anchor = findLocalAnchor(location);
    if (anchor && business.contains(anchor)) applyFilter('all');
  });
  applyFilter('all');
  // Preserve links shared from the current corporate site.
  function followServiceLink() {
    const legacy = { '#service': 'business', '#svc-advisor': 'advisory', '#svc-bond': 'sales' };
    const target = document.getElementById(legacy[location.hash] || location.hash.slice(1));
    if (!target || !business.contains(target)) return;
    applyFilter('all');
    if (target.matches('details')) target.open = true;
    if (legacy[location.hash] || target.matches('details')) {
      requestAnimationFrame(() => target.scrollIntoView({block: 'start', behavior: 'instant'}));
    }
  }
  window.addEventListener('hashchange', followServiceLink);
  followServiceLink();
}
// Only controlled labels enter a pre-existing analytics queue. No outbound requests.
const topicsById = ["general","advisory","training","club","sales","talent","operations"];
const briefSelect = document.querySelector('#briefSelect');
const briefText = document.querySelector('#briefText');
const briefStatus = document.querySelector('#briefStatus');
const currentTopic = () => topicsById[document.querySelector('[data-topic][aria-pressed=true]')?.dataset.topic] || 'general';
function recordAction(action, placement, topic = 'general') {
  if (![...topicsById, 'referred', 'partner'].includes(topic)) return;
  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({ event: 'comix_action', action, placement, topic });
  }
}
function refreshBrief() {
  briefText.textContent = briefSelect.selectedOptions[0].dataset.briefText;
  briefStatus.textContent = '';
  const next = document.querySelector('#contact .contact-links .pill'); if(next) next.href='contact/index.html?service='+briefSelect.value;
}
if(briefSelect){
briefSelect.addEventListener('change', refreshBrief);
refreshBrief();

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented) return;
  const place = link.closest('.mast') ? 'header' : link.closest('#hero') ? 'hero' :
    link.closest('.service-actions') ? 'service' : link.closest('#cases') ? 'cases' : 'other';
  switch (link.getAttribute('href')) {
    case '#business':
      recordAction('service_start', place);
      break;
    case '#share':
      recordAction('intro_start', place, currentTopic());
      break;
    case '#contact':
      if (link.dataset.brief) {
        briefSelect.value = link.dataset.brief;
        refreshBrief();
      }
      recordAction('contact_start', place, briefSelect?.value);
      break;
    case 'https://www.comix.co.jp/contact/':
      recordAction('contact_outbound', 'contact', briefSelect.value);
  }
});

document.querySelector('#copyBrief').addEventListener('click', async () => {
  const topic = briefSelect.value;
  let ok = false;
  if (location.protocol !== 'file:' && navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(briefText.textContent); ok = true; }
    catch { /* fall back to manual selection */ }
  }
  if (briefSelect.value !== topic) return;
  if (!ok) {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(briefText);
    selection.removeAllRanges();
    selection.addRange(range);
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    if (ok) selection.removeAllRanges();
  }
  if (ok) recordAction('brief_copy', 'contact', topic);
  briefStatus.textContent = ok ? 'コピーしました。' : '選択した文をコピーしてください。';
});
}
const deviceShare = document.querySelector('#deviceShare');
if (deviceShare && window.isSecureContext && typeof navigator.share === 'function') {
  deviceShare.hidden = false;
  deviceShare.addEventListener('click', async () => {
    const option = document.querySelector('button[data-topic][aria-pressed=true]');
    const topic = currentTopic();
    copyStatus.textContent = '';
    try {
      await navigator.share({ title: '株式会社コミクス', text: option.dataset.message, url: option.dataset.url });
      recordAction('intro_share', 'share', topic);
    } catch (error) {
      if (error.name !== 'AbortError') copyStatus.textContent = 'この端末では共有できません。コピーしてお使いください。';
    }
  });
}
