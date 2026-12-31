const $ = (id) => document.getElementById(id);
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fx = createFireworks($('sky'), { onLaunch: Sound.launch, onBoom: Sound.boom, calm });
const launch = (x, y) => fx && fx.launch(x, y);
const say = (text) => { $('status').textContent = text; };
let showTimer = null, celebrating = false;

function setShow(on) {
  clearInterval(showTimer);
  showTimer = null;
  Sound.setShow(on);
  if (on) showTimer = setInterval(() => {
    if (document.hidden) return;
    launch();
    if (!calm && Math.random() < 0.35) launch();
  }, calm ? 1800 : 650);
  $('show').setAttribute('aria-pressed', on);
  $('show').textContent = on ? 'Stop show' : 'Start show';
}

// Countdown to local midnight
const target = new Date(2027, 0, 1).getTime();
function tick() {
  const left = Math.ceil((target - Date.now()) / 1000);
  if (left <= 0) {
    if (!celebrating) {
      celebrating = true;
      $('title').textContent = 'Happy New Year 2027!';
      $('clock').hidden = true;
      document.body.classList.add('party');
      setShow(true);
    }
    return;
  }
  const pad = (n) => String(n).padStart(2, '0');
  $('d').textContent = Math.floor(left / 86400);
  $('h').textContent = pad(Math.floor(left / 3600) % 24);
  $('m').textContent = pad(Math.floor(left / 60) % 60);
  $('s').textContent = pad(left % 60);
}
tick();
setInterval(tick, 250);

// Personalised greeting from the link
const params = new URLSearchParams(location.search);
const to = (params.get('to') || '').slice(0, 30), from = (params.get('from') || '').slice(0, 30);
if (to) { $('to').textContent = `Dear ${to},`; $('to').hidden = false; }
if (from) $('from').textContent = `With warm wishes from ${from}`;

$('sky').addEventListener('pointerdown', (e) => launch(e.clientX, Math.min(e.clientY, innerHeight - 80)));
$('show').addEventListener('click', () => setShow(!showTimer));
function toggleSound() {
  const on = Sound.toggle();
  $('sound').textContent = on ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed', on);
}
// Browsers block audio until a tap, so the first tap anywhere starts it
function firstTap(e) {
  document.removeEventListener('click', firstTap, true);
  if (e.target !== $('sound')) toggleSound();
}
document.addEventListener('click', firstTap, true);
$('sound').addEventListener('click', toggleSound);
document.addEventListener('visibilitychange', () => document.hidden ? Sound.pause() : Sound.resume());

$('share').addEventListener('click', async () => {
  const url = new URL(location.href);
  url.search = '';
  for (const [key, id] of [['to', 'toName'], ['from', 'fromName']]) {
    const value = $(id).value.trim();
    if (value) url.searchParams.set(key, value);
  }
  if (url.protocol === 'file:') return say('Put the site online first, then you can share its link.');
  const data = { title: 'Happy New Year 2027', text: 'A New Year greeting for you', url: url.href };
  try {
    if (navigator.share) await navigator.share(data);
    else { await navigator.clipboard.writeText(url.href); say('Link copied.'); }
  } catch (err) {
    if (err.name !== 'AbortError') say(`Copy this link: ${url.href}`);
  }
});

if (!fx) say('Your browser cannot draw the fireworks, but the countdown still works.');
else setTimeout(launch, 300);
