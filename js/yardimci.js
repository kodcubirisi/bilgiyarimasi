/* Ortak yardımcılar: ekran çizimi, pencere, bildirim, ses, metin karşılaştırma */
const $ = (s, k = document) => k.querySelector(s);
const $$ = (s, k = document) => [...k.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let _sayac = 0;
const yeniId = () => Date.now().toString(36) + (++_sayac).toString(36) + Math.random().toString(36).slice(2, 8);
const sinirla = (n, a, b) => Math.min(b, Math.max(a, n));
const siniflar = [5, 6, 7, 8];

const IKON = {
  tik: '<path d="M4 13l5 5L20 6"/>', carpi: '<path d="M5 5l14 14M19 5L5 19"/>',
  geri: '<path d="M9 5L4 10l5 5"/><path d="M4 10h10a6 6 0 010 12h-3"/>',
  tam: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  sol: '<path d="M15 5l-7 7 7 7"/>', sag: '<path d="M9 5l7 7-7 7"/>',
  yukari: '<path d="M5 15l7-7 7 7"/>', asagi: '<path d="M5 9l7 7 7-7"/>',
  tablo: '<path d="M5 20V10M12 20V4M19 20v-7"/>', klavye: '<path d="M3 7h18v11H3zM7 11h.01M11 11h.01M15 11h.01M8 15h8"/>',
  telefon: '<path d="M7 3h10v18H7zM11 18h2"/>', telefonYok: '<path d="M7 7v14h10v-4M9 3h8v8M11 18h2M4 4l16 16"/>',
  goz: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z"/>', duzen: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  cikis: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', tema: '<path d="M12 3a9 9 0 100 18c2 0 2-2 1-3s0-3 2-3h3c2 0 3-1 3-3 0-5-4-9-9-9zM8 9h.01M13 7h.01M7 14h.01"/>',
  ses: '<path d="M4 10v4h4l5 4V6l-5 4zM17 9a4 4 0 010 6"/>', sessiz: '<path d="M4 10v4h4l5 4V6l-5 4zM17 9l5 6M22 9l-5 6"/>',
  kilit: '<path d="M6 11h12v9H6zM9 11V7a3 3 0 016 0v4"/>', kalem: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', cop: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>'
};
const ikon = ad => `<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true">${IKON[ad]}</svg>`;

/* Skorbord rakamları: uygulamanın imzası */
function flap(deger, hane = 0, etiket = '') {
  const s = String(deger).padStart(hane, '0');
  return `<span class="flap" role="text" aria-label="${esc(etiket + s)}">${[...s].map(c => `<b aria-hidden="true">${esc(c)}</b>`).join('')}</span>`;
}
function flapYaz(kap, deger, hane = 0) {
  if (!kap) return;
  const s = String(deger).padStart(hane, '0'), f = $('.flap', kap);
  if (!f || f.children.length !== s.length) { kap.innerHTML = flap(deger, hane); return; }
  f.setAttribute('aria-label', s);
  [...s].forEach((c, i) => {
    const b = f.children[i];
    if (b.textContent !== c) { b.textContent = c; b.classList.remove('don'); void b.offsetWidth; b.classList.add('don'); }
  });
}

/* Tıklamalar: data-is="ad" taşıyan her öğe Eylem[ad] işlevini çağırır */
const Eylem = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-is]');
  if (el && !el.disabled && Eylem[el.dataset.is]) { Ses.hazirla(); Eylem[el.dataset.is](el, e); }
});

let ekranTemizle = null;
function ekran(html, sinif = '', temizle = null) {
  if (ekranTemizle) { const t = ekranTemizle; ekranTemizle = null; t(); }
  document.body.className = sinif;
  $('#uygulama').innerHTML = html;
  window.scrollTo(0, 0);
  ekranTemizle = temizle;
}

function bildir(metin, dugme, islev) {
  const k = $('#bildirim');
  k.innerHTML = `<span>${esc(metin)}</span>` + (dugme ? `<button type="button">${esc(dugme)}</button>` : '');
  if (dugme) $('button', k).onclick = () => { k.classList.remove('acik'); islev(); };
  k.classList.add('acik');
  clearTimeout(bildir.z);
  bildir.z = setTimeout(() => k.classList.remove('acik'), dugme ? 6000 : 3500);
}

function pencere(baslik, govde, sinif = '') {
  const d = document.createElement('dialog');
  d.className = 'pencere ' + sinif;
  d.innerHTML = `<header><h2>${esc(baslik)}</h2><button type="button" class="kare" aria-label="Kapat" data-kapat>${ikon('carpi')}</button></header><div class="pencere-ic">${govde}</div>`;
  document.body.append(d);
  d.addEventListener('click', e => { if (e.target.closest('[data-kapat]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return d;
}
function sor(baslik, metin, evet = 'Evet', tehlike = false) {
  return new Promise(c => {
    const d = pencere(baslik, `<p>${esc(metin)}</p><div class="dugmeler"><button type="button" class="dugme" data-kapat>Vazgeç</button><button type="button" class="dugme ${tehlike ? 'tehlike' : 'ana'}" id="evet">${esc(evet)}</button></div>`, 'dar');
    let s = false;
    $('#evet', d).onclick = () => { s = true; d.close(); };
    d.addEventListener('close', () => c(s));
  });
}
const pencereAcik = () => !!$('dialog[open]');

/* Metni kutusuna sığdırır: tahtada olabildiğince büyük, asla taşmadan */
let yaziCarpan = 1;
function sigdir(el, enBuyuk = 84, enKucuk = 18) {
  if (!el) return;
  const kap = el.parentElement;
  let a = enKucuk, b = Math.round(enBuyuk * yaziCarpan);
  const tasar = () => kap.scrollHeight > kap.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
  while (a < b) { const o = Math.ceil((a + b) / 2); el.style.fontSize = o + 'px'; if (tasar()) b = o - 1; else a = o; }
  el.style.fontSize = a + 'px';
}

/* Şıkları kutularına sığdırır (elle ayarlanmış düzende) */
function sigdirSik(kap) {
  const l = $$('li, .cevap-kutu', kap), ic = kap.firstElementChild; if (!l.length) return; let a = 12, b = 90;
  while (a < b) { const o = Math.ceil((a + b) / 2); ic.style.fontSize = o + 'px'; if (l.some(x => x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1) || kap.scrollHeight > kap.clientHeight + 1) b = o - 1; else a = o; }
  ic.style.fontSize = Math.min(a, 64) + 'px';
}

/* Cevap karşılaştırma: büyük/küçük harf, noktalama ve Türkçe harf farkını hoş görür.
   Eksi, kesir ve ondalık işaretlerini korur: -5 ile 5, 0,8 ile 08 aynı sayılmaz. */
function sadelestir(m) {
  return String(m ?? '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i').replace(/[−–—]/g, '-').replace(/['’‘`]/g, '')
    .replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2').replace(/(\d)\.(\d)/g, '$1,$2')
    .replace(/[^\p{L}\p{N},\/%+\-]/gu, ' ').replace(/,(?!\d)|(?<!\d),/g, ' ').replace(/-(?!\d)|(?<=\S)-/g, ' ')
    .replace(/(\d) (?=\d{3}(\D|$))/g, '$1').replace(/\s+/g, ' ').trim();
}
const cevapDogruMu = (verilen, kabul) => { const v = sadelestir(verilen); return !!v && kabul.some(k => sadelestir(k) === v); };

/* Sesler dosyasız üretilir: eksik ya da yanlış ses dosyası sorunu olmaz */
const Ses = {
  ac: null,
  hazirla() { try { this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)(); if (this.ac.state === 'suspended') this.ac.resume(); } catch { } },
  nota(f, t = 0, s = .15, tip = 'sine', g = .2) {
    if (!Depo.ayar.ses || !this.ac) return;
    const z = this.ac.currentTime + t, o = this.ac.createOscillator(), k = this.ac.createGain();
    o.type = tip; o.frequency.value = f; k.gain.setValueAtTime(0, z); k.gain.linearRampToValueAtTime(g, z + .01); k.gain.exponentialRampToValueAtTime(.001, z + s);
    o.connect(k).connect(this.ac.destination); o.start(z); o.stop(z + s + .02);
  },
  dogru() { this.nota(660, 0, .14); this.nota(990, .1, .28); },
  yanlis() { this.nota(210, 0, .18, 'square', .07); this.nota(150, .14, .28, 'square', .07); },
  tik() { this.nota(1100, 0, .05, 'triangle', .12); },
  acil() { this.nota(1400, 0, .08, 'square', .06); },
  bitti() { [0, .22, .44].forEach(t => this.nota(440, t, .2, 'sawtooth', .09)); },
  katildi() { this.nota(780, 0, .09, 'triangle', .1); },
  alkis() {
    if (!Depo.ayar.ses || !this.ac) return;
    [523, 659, 784, 1047].forEach((f, i) => this.nota(f, i * .13, .4, 'triangle', .16));
    const n = this.ac.sampleRate * 3, b = this.ac.createBuffer(1, n, this.ac.sampleRate), d = b.getChannelData(0);
    for (let k = 0; k < 260; k++) { const p = Math.random() * (n - 900) | 0, g = (1 - p / n) * .5; for (let i = 0; i < 700; i++) d[p + i] += (Math.random() * 2 - 1) * g * Math.exp(-i / 110); }
    const s = this.ac.createBufferSource(), g = this.ac.createGain(), f = this.ac.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .5; g.gain.value = .3; s.buffer = b; s.connect(f).connect(g).connect(this.ac.destination); s.start(this.ac.currentTime + .3);
  }
};

/* Şifre açık yazılmaz, özeti saklanır (SHA-256) */
function ozet(m) {
  const K = [], H = []; let n = 2;
  const kes = x => ((x - Math.floor(x)) * 4294967296) | 0;
  while (K.length < 64) { let a = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { a = false; break; } if (a) { if (H.length < 8) H.push(kes(Math.sqrt(n))); K.push(kes(Math.cbrt(n))); } n++; }
  const b = [...new TextEncoder().encode('bilgi-yarismasi:' + m)], L = b.length * 8; b.push(128); while (b.length % 64 !== 56) b.push(0);
  for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (L >>> (i * 8)) & 255);
  const r = (x, k) => (x >>> k) | (x << (32 - k));
  for (let o = 0; o < b.length; o += 64) {
    const w = []; for (let i = 0; i < 16; i++) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (r(x, 7) ^ r(x, 18) ^ (x >>> 3)) + w[i - 7] + (r(y, 17) ^ r(y, 19) ^ (y >>> 10))) | 0; }
    let [a, c, d, e, f, g, h, j] = H;
    for (let i = 0; i < 64; i++) { const t = (j + (r(f, 6) ^ r(f, 11) ^ r(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + w[i]) | 0, u = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0; j = h; h = g; g = f; f = (e + t) | 0; e = d; d = c; c = a; a = (t + u) | 0; }
    [a, c, d, e, f, g, h, j].forEach((v, i) => H[i] = (H[i] + v) | 0);
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

function indir(ad, veri, tur) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([veri], { type: tur })); a.download = ad; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const tarihYaz = t => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const tarihDosya = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
function betikYukle(yol) {
  betikYukle.o = betikYukle.o || {};
  return betikYukle.o[yol] = betikYukle.o[yol] || new Promise((c, r) => { const s = document.createElement('script'); s.src = yol; s.onload = c; s.onerror = () => r(new Error(yol + ' yüklenemedi')); document.head.append(s); });
}
let _uyanik = null;
async function ekraniAcikTut(ac) { try { if (ac) _uyanik = await navigator.wakeLock.request('screen'); else { _uyanik?.release(); _uyanik = null; } } catch { } }
function tamEkran() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => bildir('Bu tarayıcı tam ekrana izin vermedi. F11 tuşunu dene.')); }

/* Kürsü: üçüncü, ikinci, birinci sırayla açılır */
function kursu(sirali, etiket = o => o.puan + ' puan') {
  const ilk = sirali.filter(o => o.sira <= 3 && o.puan > 0).slice(0, 3);
  if (!ilk.length) return '';
  const yer = [ilk[1], ilk[0], ilk[2]];
  return `<div class="kursu">${yer.map((o, i) => o ? `<div class="basamak b${o.sira}" style="--g:${[1.1, 2.2, 0][i]}s;grid-column:${i + 1}"><strong>${esc(o.ad)}</strong><span class="kaide"><i>${o.sira}</i><span>${etiket(o)}</span></span></div>` : '').join('')}</div>`;
}
const siraVer = (liste, esit) => liste.map((o, i, d) => { o.sira = i && esit(d[i - 1], o) ? d[i - 1].sira : i + 1; return o; });
