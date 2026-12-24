const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const config = window.SITE_CONFIG || {};
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => value * value * (3 - 2 * value);
document.documentElement.classList.add('js');

// Contacts live in site-config.js.
$$('[data-telegram]').forEach(link => { link.href = config.telegram; link.target = '_blank'; link.rel = 'noopener'; });
$$('[data-phone]').forEach(link => { link.href = 'tel:' + config.phone; });

// ----- opening card: turn it over, then step inside -----
const tarot = $('#tarot-intro');
$('#tarot-card').addEventListener('click', () => {
  if (tarot.classList.contains('is-open')) return;
  tarot.classList.add('is-open');
  setTimeout(() => {
    tarot.classList.add('is-done');
    setTimeout(() => tarot.remove(), 750);
  }, calm.matches ? 500 : 1900);
});

// ----- everything that follows the scroll -----
const hero = $('.hero');
const heroStage = $('.hero-stage');
const hint = $('.hint');
const ride = $('.ride');
const rideStage = $('.ride-stage');
const carriageBody = $('.carriage-body');
const doves = $('.doves');
const nav = $('#nav');
const phone = matchMedia('(max-width: 760px)');

// ----- for her: one step after another, by the clock -----
const duo = $('#duo');
const steps = $$('.chain li');
let staged = false;
let stepsOn = false;
let stepTimers = [];
function playSteps(on) {
  if (on === stepsOn) return;
  stepsOn = on;
  stepTimers.forEach(clearTimeout);
  stepTimers = on ? steps.map((step, n) => setTimeout(() => step.classList.add('is-in'), calm.matches ? 0 : n * 480)) : [];
  if (!on) steps.forEach(step => step.classList.remove('is-in'));
}
new IntersectionObserver(([entry]) => {
  if (!staged && entry.isIntersecting) playSteps(true);
}, {rootMargin: '0px 0px -30% 0px'}).observe($('.chain'));

const sprite = (element, frame, rows) => { element.style.backgroundPosition = (frame % 2) * 100 + '% ' + Math.floor(frame / 2) * (100 / (rows - 1)) + '%'; };
const tones = [['.hero', 'clear'], ['.about', 'paper'], ['.photos', 'black'], ['.reviews', 'paper'], ['.contacts', 'black']].map(([selector, tone]) => [$(selector), tone]);
const menu = $$('.nav a').map(link => [link, $(link.hash)]);
let lastDrive = 1;
let goodbye = false;
let waving = 0;

function follow() {
  scheduled = false;
  const view = innerHeight;
  const turn = clamp(scrollY / Math.max(1, hero.offsetHeight - view * .35));
  if (scrollY < hero.offsetHeight + 50) heroStage.style.setProperty('--turn', turn.toFixed(4));
  hint.classList.toggle('is-gone', scrollY > 40);

  const box = ride.getBoundingClientRect();
  if (box.top < view && box.bottom > 0) {
    const stage = rideStage.offsetHeight;
    const passed = -box.top / stage;
    const arrival = phone.matches ? 1.2 : 1.5;
    const way = calm.matches ? 1 : staged ? clamp((passed + .35) / arrival) : clamp((view * .35 - box.top) / Math.max(1, box.height - view * .8));
    const drive = 1 - ease(clamp((way - .12) / .58));
    rideStage.style.setProperty('--part', ease(clamp(way / .5)).toFixed(4));
    rideStage.style.setProperty('--drive', drive.toFixed(4));
    // After the message the carriage rises, and the two columns unfold under it; it drives off as the stage lets go.
    const up = staged ? ease(clamp((passed - arrival + .35) / .45)) : 0;
    const open = staged ? ease(clamp((passed - arrival + .15) / .35)) : 0;
    const end = box.height / stage - 1;
    const leave = staged ? ease(clamp((passed - end + .2) / .7)) : 0;
    const moving = drive || leave;
    rideStage.style.setProperty('--up', up.toFixed(4));
    rideStage.style.setProperty('--leave', leave.toFixed(4));
    rideStage.style.setProperty('--say', (ease(clamp((way - .5) / .25)) * (1 - clamp(up * 2.5))).toFixed(3));
    rideStage.style.setProperty('--lift', (-Math.abs(Math.sin(moving * 26)) * 7 * Math.min(1, moving * 8)).toFixed(2) + 'px');
    if (staged) {
      duo.style.setProperty('--open', open.toFixed(3));
      duo.inert = open < .5;
      if (open > .6) playSteps(true);
      else if (open === 0) playSteps(false);
      const parting = passed > end - .45;
      if (parting && !goodbye) wave();
      goodbye = parting;
    }
    if (drive < .02 && lastDrive >= .02) wave();
    lastDrive = drive;
  }

  const line = 46;
  let tone = 'clear';
  tones.forEach(([section, name]) => { if (section.getBoundingClientRect().top <= line) tone = name; });
  if (nav.dataset.tone !== tone) nav.dataset.tone = tone;
  let active = null;
  menu.forEach(([link, section]) => { const box = section.getBoundingClientRect(); if (box.top <= view * .4 && box.bottom > view * .4) active = link; });
  menu.forEach(([link]) => link.classList.toggle('is-active', link === active));
}
let scheduled = false;
const schedule = () => { if (!scheduled) { scheduled = true; requestAnimationFrame(follow); } };
addEventListener('scroll', schedule, {passive: true});

// The columns share the stage with the carriage at the largest text that fits.
// Where even the smallest does not (a phone on its side, reduced motion), they stay an ordinary section below the ride.
function setStage(on) {
  staged = on;
  ride.classList.toggle('has-duo', on);
  if (on && duo.parentNode !== rideStage) rideStage.append(duo);
  if (!on) {
    if (duo.parentNode === rideStage) ride.after(duo);
    duo.inert = false;
    ['--up', '--leave'].forEach(name => rideStage.style.removeProperty(name));
  }
}
function fitDuo() {
  let size = 0;
  if (!calm.matches) {
    setStage(true);
    const smallest = phone.matches ? 13 : 14;
    for (size = phone.matches ? 17 : Math.min(26, Math.max(18, Math.round(innerWidth / 80))); size >= smallest; size -= .5) {
      duo.style.setProperty('--size', size + 'px');
      if ($('.side-her').offsetHeight <= duo.clientHeight) break;
    }
    if (size < smallest) size = 0;
  }
  if (!size) setStage(false);
  schedule();
}
let fittedWidth = 0;
let fittedHeight = 0;
addEventListener('resize', () => {
  // A phone hiding its address bar changes innerHeight but not the stage.
  if (innerWidth !== fittedWidth || rideStage.offsetHeight !== fittedHeight) {
    fittedWidth = innerWidth;
    fittedHeight = rideStage.offsetHeight;
    fitDuo();
  }
  schedule();
});
calm.addEventListener('change', fitDuo);
addEventListener('load', schedule);
fitDuo();
fittedWidth = innerWidth;
fittedHeight = rideStage.offsetHeight;
document.fonts.ready.then(fitDuo);
follow();

hint.addEventListener('click', () => $('#about').scrollIntoView());

// He waves twice when the carriage has stopped.
function wave() {
  clearInterval(waving);
  const frames = [0, 1, 2, 3, 4, 5, 2, 1, 0, 1, 2, 3, 4, 5, 2, 1, 0];
  let step = 0;
  waving = setInterval(() => {
    sprite(carriageBody, frames[step++], 3);
    if (step >= frames.length) clearInterval(waving);
  }, 110);
}
// The doves beat their wings only while they are on screen.
let flapping = 0;
let beat = 0;
new IntersectionObserver(([entry]) => {
  clearInterval(flapping);
  if (entry.isIntersecting && !calm.matches) flapping = setInterval(() => sprite(doves, beat++ % 4, 2), 120);
}).observe(ride);

// ----- pictures come into focus -----
const focus = new IntersectionObserver(entries => entries.forEach(entry => {
  if (!entry.isIntersecting) return;
  entry.target.classList.add('is-sharp');
  focus.unobserve(entry.target);
}), {rootMargin: '0px 0px -22% 0px'});
$$('.shot').forEach(shot => focus.observe(shot));

// ----- for him: the gift opens, the car drives in, the note writes itself -----
const gift = $('#gift-button');
const giftBox = $('.gift-box');
const giftCar = $('.gift-car');
const note = $('#gift-text');
const words = note.textContent.trim().split(/\s+/).map(word => Object.assign(document.createElement('span'), {className: 'him-word', textContent: word}));
const lines = document.createElement('span');
lines.append(...words.flatMap((word, n) => n ? [' ', word] : [word]));
note.replaceChildren(lines);
let giftTimers = [];
let carRide = null;
const later = (action, ms) => giftTimers.push(setTimeout(action, ms));
const writeNote = () => {
  note.classList.add('is-on');
  words.forEach((word, n) => later(() => word.classList.add('is-on'), calm.matches ? 0 : 150 + n * 110));
};
const closeGift = () => {
  giftTimers.forEach(clearTimeout);
  giftTimers = [];
  if (carRide) carRide.cancel();
  gift.classList.remove('is-open', 'is-busy');
  gift.setAttribute('aria-expanded', 'false');
  sprite(giftBox, 0, 3);
  giftCar.style.opacity = 0;
  note.classList.remove('is-on');
  words.forEach(word => word.classList.remove('is-on'));
};
gift.addEventListener('click', () => {
  if (gift.classList.contains('is-busy')) return;
  if (gift.classList.contains('is-open')) { closeGift(); return; }
  gift.classList.add('is-open');
  gift.setAttribute('aria-expanded', 'true');
  if (calm.matches) { sprite(giftBox, 5, 3); sprite(giftCar, 0, 3); giftCar.style.opacity = 1; writeNote(); return; }
  gift.classList.add('is-busy');
  [[0, 1], [140, 2], [280, 1], [420, 2], [560, 1], [700, 3], [900, 4], [1350, 5]].forEach(([ms, index]) => later(() => sprite(giftBox, index, 3), ms));
  later(() => {
    const from = -(giftCar.getBoundingClientRect().right + 40);
    giftCar.style.opacity = 1;
    carRide = giftCar.animate([{transform: 'translateX(' + from + 'px)'}, {transform: 'none'}], {duration: 2400, easing: 'cubic-bezier(.16,.7,.2,1)'});
    let dustStep = 0;
    const dust = setInterval(() => sprite(giftCar, 3 + dustStep++ % 3, 3), 90);
    giftTimers.push(dust);
    later(() => { clearInterval(dust); sprite(giftCar, 2, 3); }, 2000);
    later(() => sprite(giftCar, 0, 3), 2250);
  }, 1000);
  later(writeNote, 3000);
  later(() => gift.classList.remove('is-busy'), 3500);
});

// ----- feeds fold and unfold without losing the place -----
$$('.more').forEach(button => button.addEventListener('click', () => {
  const feed = button.closest('.feed');
  const open = feed.classList.toggle('is-open');
  button.textContent = open ? 'Свернуть' : 'Раскрыть';
  button.setAttribute('aria-expanded', String(open));
  if (open) return;
  const last = $('.is-more', feed).previousElementSibling.getBoundingClientRect();
  if (last.bottom < innerHeight * .75) scrollBy({top: last.bottom - innerHeight * .75, behavior: 'instant'});
}));

// ----- reviews -----
const row = $('#rev-row');
$$('.rev-nav button').forEach(button => button.addEventListener('click', () => {
  row.scrollBy({left: Number(button.dataset.step) * $('.rev', row).getBoundingClientRect().width * 1.1, behavior: calm.matches ? 'auto' : 'smooth'});
}));
$$('.rev').forEach(card => $('.rev-more', card).addEventListener('click', event => {
  event.target.textContent = card.classList.toggle('is-open') ? 'Свернуть' : 'Читать полностью';
}));

// ----- photo viewer -----
const photoDialog = $('#photo-dialog');
const photo = $('img', photoDialog);
const items = $$('.gal-item');
let shown = 0;
const show = index => {
  shown = (index + items.length) % items.length;
  photo.src = items[shown].dataset.full;
  photo.alt = $('img', items[shown]).alt;
};
items.forEach((item, index) => item.addEventListener('click', () => { show(index); photoDialog.showModal(); }));
$('.prev', photoDialog).addEventListener('click', event => { event.stopPropagation(); show(shown - 1); });
$('.next', photoDialog).addEventListener('click', event => { event.stopPropagation(); show(shown + 1); });
photoDialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') show(shown - 1);
  if (event.key === 'ArrowRight') show(shown + 1);
});
let swiped = false;
let touchX = 0;
photoDialog.addEventListener('touchstart', event => { swiped = false; touchX = event.touches[0].clientX; }, {passive: true});
photoDialog.addEventListener('touchend', event => {
  const moved = event.changedTouches[0].clientX - touchX;
  if (Math.abs(moved) > 45) { swiped = true; show(shown + (moved < 0 ? 1 : -1)); }
}, {passive: true});
photoDialog.addEventListener('click', () => { if (swiped) swiped = false; else photoDialog.close(); });

// ----- video viewer -----
const videoDialog = $('#video-dialog');
const player = $('iframe', videoDialog);
$$('[data-video]').forEach(tile => tile.addEventListener('click', event => {
  event.preventDefault();
  $('.video-frame').classList.toggle('is-tall', tile.dataset.ratio === 'tall');
  player.title = $('img', tile).alt;
  player.src = 'https://vk.com/video_ext.php?oid=61488431&id=' + tile.dataset.video + '&hd=2&autoplay=1' + (tile.dataset.extra || '');
  videoDialog.showModal();
}));
videoDialog.addEventListener('close', () => { player.src = 'about:blank'; });
videoDialog.addEventListener('click', event => { if (event.target === videoDialog) videoDialog.close(); });
$('.photo-close', videoDialog).addEventListener('click', () => videoDialog.close());

// The heavy sheets are fetched while the guest is still reading, so the ride never stutters.
addEventListener('load', () => setTimeout(() => {
  ['carriage-aligned-microphone-v2', 'dove-flap-sheet-v1', 'gift-car-sheet', 'gift-box-sheet'].forEach(name => { new Image().src = 'img/' + name + '.webp'; });
}, 2500));
