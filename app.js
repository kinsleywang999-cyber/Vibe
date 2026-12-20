(() => {
 'use strict';
 const $ = s => document.querySelector(s);
 const video = $('#greeting'), intro = $('#intro'), details = $('#details'), shareDialog = $('#share-dialog');
 const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
 let preference = null;
 try { preference = localStorage.getItem('kinsley-reduce-motion'); } catch {}
 const motion = $('#reduce-motion');
 motion.checked = preference === null ? motionQuery.matches : preference === 'true';
 let introTimer, stallTimer, statusTimer, lastTrigger, hovering = null;
 let introRun = 0;
 const states = [...document.querySelectorAll('.state')];
 function setState(key) {
  states.forEach(img => img.classList.toggle('active', img.dataset.state === key && img.complete && img.naturalWidth > 0));
 }
 function finishIntro() {
  introRun++;
  clearTimeout(introTimer); clearTimeout(stallTimer);
  video.pause(); intro.hidden = true;
 }
 function announce(message) {
  clearTimeout(statusTimer); $('#status').textContent = message;
  statusTimer = setTimeout(() => { $('#status').textContent = ''; }, 4200);
 }
 async function playIntro() {
  if (motion.checked) { finishIntro(); announce('已启用减少动态 / Reduced motion is on'); return; }
  const run = ++introRun;
  clearTimeout(introTimer); clearTimeout(stallTimer);
  setState(null); intro.hidden = false;
  video.muted = true;
  try {
   video.currentTime = 0;
   introTimer = setTimeout(() => { if (run === introRun) finishIntro(); }, 15000);
   await video.play();
   if (run !== introRun) return;
  } catch { if (run === introRun) finishIntro(); }
 }
 video.addEventListener('playing', () => {
  clearTimeout(introTimer); clearTimeout(stallTimer);
  // A corrupt/infinite stream must not trap the visitor in the opening.
  introTimer = setTimeout(finishIntro, Number.isFinite(video.duration) ? Math.min(video.duration * 1000 + 5000, 120000) : 60000);
 });
 video.addEventListener('waiting', () => { clearTimeout(stallTimer); stallTimer = setTimeout(finishIntro, 8000); });
 video.addEventListener('ended', finishIntro);
 video.addEventListener('error', finishIntro);
 video.querySelector('source').addEventListener('error', finishIntro);
 $('#skip').addEventListener('click', () => { finishIntro(); $('#replay').focus(); });
 $('#replay').addEventListener('click', playIntro);
 function applyMotion() {
  document.documentElement.classList.toggle('reduce-motion', motion.checked);
  if (motion.checked) finishIntro();
 }
 motion.addEventListener('change', () => {
  try { localStorage.setItem('kinsley-reduce-motion', String(motion.checked)); } catch {}
  applyMotion();
 });
 motionQuery.addEventListener('change', event => {
  motion.checked = event.matches;
  applyMotion();
 });
 document.querySelectorAll('[data-section]').forEach(button => {
  button.addEventListener('pointerenter', event => {
   if (event.pointerType !== 'mouse' || !intro.hidden || details.open) return;
   hovering = button.dataset.section; setState(hovering);
  });
  button.addEventListener('pointerleave', () => { hovering = null; setState(null); });
  button.addEventListener('focus', () => { if (intro.hidden && !details.open) setState(button.dataset.section); });
  button.addEventListener('blur', () => setState(null));
  button.addEventListener('click', () => openDetails(button.dataset.section, button));
 });
 states.forEach(img => img.addEventListener('load', () => { if (hovering === img.dataset.state) setState(hovering); }));
 function el(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
 }
 function openDetails(key, trigger) {
  const data = window.RESUME[key]; if (!data) return;
  finishIntro(); setState(null); lastTrigger = trigger;
  $('#detail-number').textContent = data.number + ' / KINSLEY';
  $('#detail-title').textContent = data.title;
  $('#detail-subtitle').textContent = data.subtitle;
  const content = $('#detail-content');
  content.replaceChildren(); content.classList.toggle('timeline', !!data.timeline);
  data.entries.forEach(item => {
   const article = el('article', '', 'entry');
   if (item.date) article.append(el('p', item.date, 'date'));
   article.append(el('h3', item.title));
   article.append(el('p', item.en, 'en-title'));
   if (item.role) article.append(el('p', item.role, 'role'));
   if (item.bullets) {
    const list = el('ul');
    item.bullets.forEach(([zh,en]) => {
     const li = el('li', zh); const translation = el('span', en, 'translation'); translation.lang = 'en'; li.append(translation); list.append(li);
    }); article.append(list);
   }
   content.append(article);
  });
  document.body.classList.add('modal-open');
  details.showModal(); details.scrollTop = 0; $('#close-details').focus();
 }
 function restoreBody() { if (!details.open && !shareDialog.open) document.body.classList.remove('modal-open'); }
 $('#close-details').addEventListener('click', () => details.close());
 details.addEventListener('close', () => { restoreBody(); lastTrigger?.focus({preventScroll:true}); setState(null); });
 [details, shareDialog].forEach(dialog => dialog.addEventListener('click', event => {
  const rect = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
 }));
 async function copyUrl() {
  try { await navigator.clipboard.writeText(location.href.split('#')[0]); return true; } catch { return false; }
 }
 $('#share').addEventListener('click', async () => {
  const url = location.href.split('#')[0];
  if (navigator.share) {
   try { await navigator.share({title:'Kinsley / Portfolio',url}); return; }
   catch (error) { if (error.name === 'AbortError') return; }
  }
  if (await copyUrl()) { announce('链接已复制 / Link copied'); return; }
  $('#share-url').value = url; $('#copy-status').textContent = '';
  shareDialog.showModal(); document.body.classList.add('modal-open'); $('#share-url').focus(); $('#share-url').select();
 });
 $('#close-share').addEventListener('click', () => shareDialog.close());
 shareDialog.addEventListener('close', restoreBody);
 $('#copy-link').addEventListener('click', async () => {
  $('#copy-status').textContent = await copyUrl() ? '链接已复制 / Link copied' : '请长按或使用 Ctrl/Cmd + C 复制选中的链接 / Copy the selected link.';
  $('#share-url').focus(); $('#share-url').select();
 });
 document.addEventListener('visibilitychange', () => { if (document.hidden && !intro.hidden) finishIntro(); });
 applyMotion();
 if (!motion.checked) playIntro();
})();
