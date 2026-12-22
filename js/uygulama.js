/* Açılış, temalar, öğretmen girişi, klavye */
const TEMALAR = { iznik: 'İznik', stadyum: 'Stadyum', karatahta: 'Kara tahta', defter: 'Defter', gokyuzu: 'Gökyüzü', piksel: 'Piksel', kilim: 'Kilim', cumhuriyet: 'Cumhuriyet', orman: 'Orman', projeksiyon: 'Projeksiyon' };
const temaUygula = t => { if (TEMALAR[t] && document.documentElement.dataset.tema !== t) { document.documentElement.dataset.tema = t; $('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--ana').trim(); setTimeout(() => window.dispatchEvent(new Event('resize')), 60); } };
const temaKartlari = () => `<div class="temalar">${Object.entries(TEMALAR).map(([k, v]) => `<button data-is="temaVer" data-tema="${k}" aria-pressed="${k === Depo.ayar.tema}"><span class="tema-ornek"><b>7</b><b>5</b><i></i></span><span class="tema-ad">${v}</span></button>`).join('')}</div>`;
Object.assign(Eylem, {
  temaSec: () => pencere('Tema', temaKartlari(), 'genis'),
  temaVer(el) { const t = el.dataset.tema; Depo.ayarla({ tema: t }); temaUygula(t); $$('.temalar button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tema === t)); if (Canli.b) Canli.yayinla(); },
  anaSayfa: () => anaSayfa(), ogretmen: () => sessionStorage.ogretmen ? Panel.ac('yarisma') : ogretmenGirisi()
});

function anaSayfa() {
  Katilim.kapat(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); temaUygula(Depo.ayar.tema);
  const yerel = location.protocol === 'file:';
  ekran(`<div class="ana-sayfa"><section class="ana-sol"><h1>Bilgi Yarışması</h1><p>${esc(Depo.ayar.okul)}</p></section>
    <section class="ana-sag">${yerel ? '<button class="dugme ana buyuk" data-is="ogretmen">Yarışmayı aç</button><p class="ince">Öğretmen şifresiyle açılır. Tahta yarışması için internet gerekmez.</p>' : ''}<form id="kodF"><label for="kod">${yerel ? 'Karekodla katılıyorsan kodu yaz' : 'Yarışma kodunu yaz'}</label><div class="kod-gir"><input id="kod" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" aria-describedby="kodH"><div class="flap" aria-hidden="true">${'<b></b>'.repeat(6)}</div></div><p class="hata" id="kodH" role="status"></p><button class="dugme ${yerel ? '' : 'ana buyuk'}">Yarışmaya katıl</button></form>${yerel ? '' : '<button class="dugme" data-is="ogretmen">Öğretmen girişi</button>'}</section></div>`, 'ana');
  const i = $('#kod'), k = $$('.kod-gir b'), yaz = () => { i.value = i.value.replace(/\D/g, '').slice(0, 6); k.forEach((b, n) => { b.textContent = i.value[n] || ''; b.classList.toggle('sirada', n === i.value.length); }); };
  i.oninput = () => { yaz(); $('#kodH').textContent = ''; }; yaz();
  $('#kodF').onsubmit = e => { e.preventDefault(); if (i.value.length !== 6) { $('#kodH').textContent = 'Kod 6 rakamdan oluşur.'; return i.focus(); } Katilim.baslat(i.value); };
}
function ogretmenGirisi() {
  ekran(`<div class="orta-sayfa"><form id="sF"><h1>Öğretmen girişi</h1><label>Şifre<input type="password" id="sI" autocomplete="current-password"></label><p class="hata" id="sH" role="alert"></p><div class="dugmeler orta"><button type="button" class="dugme" data-is="anaSayfa">Ana sayfa</button><button class="dugme ana">Giriş yap</button></div></form></div>`);
  $('#sI').focus(); $('#sF').onsubmit = e => { e.preventDefault(); if (Depo.sifreDogru($('#sI').value)) { sessionStorage.ogretmen = 1; Ses.hazirla(); Panel.ac('yarisma'); } else { $('#sH').textContent = 'Şifre yanlış. Tekrar dene.'; $('#sI').select(); } };
}
document.addEventListener('keydown', e => {
  if (pencereAcik() || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.repeat) return;
  if ($('.takimlar')) Tahta.tus(e); else if (document.body.classList.contains('canli')) Canli.tus(e);
});
window.addEventListener('beforeunload', e => { if (Canli.b && !['lobi', 'bitti', 'son'].includes(Canli.y?.evre)) e.preventDefault(); });
window.addEventListener('hashchange', yonlendir);
function yonlendir() { const m = /^#katil=(\d{6})(?:&b=([fpy]))?$/.exec(location.hash); if (m) Katilim.baslat(m[1], m[2] === 'f' && !window.FIREBASE_AYAR ? undefined : m[2]); return !!m; }

(async () => {
  Depo.baslat(); temaUygula(Depo.ayar.tema); await Resim.baslat(!location.hash);
  Tahta.baslat(); Canli.baslat();
  if (!yonlendir()) (sessionStorage.ogretmen && (Tahta.y || Canli.y)) ? Panel.ac('yarisma') : anaSayfa();
})();
