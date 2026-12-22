/* Tahta yarışmasına telefonla katılım. Asıl yarışan sınıflardır; telefonlar ayrı sıralanır.
   Süreyi yalnız tahta yönetir: telefonların hepsi cevaplasa da süre sonuna kadar işler.
   Oda Canli nesnesini kullanır (Canli.y.tahta = tahta yarışmasının kimliği). */
const snYaz = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' sn';
const Telefon = {
  durumu: '', /* '', 'aciliyor', 'hata' */
  y() { const y = Canli.y; return y?.tahta && y.tahta === Tahta.y?.id ? y : null; },
  acik() { return !!this.y() && !!Canli.b; },
  async ac({ mod, sinir }) {
    const t = Tahta.y; if (!t || this.durumu === 'aciliyor') return; if (Canli.y) await Canli.kapat(true);
    Canli.y = { id: yeniId(), kod: '', mod, sinif: t.sinif, bas: Date.now(), sorular: t.sorular.map(q => ({ ...q })), i: t.i, evre: 'lobi', oyuncular: {}, no: 0, kilit: false, sinir, yasak: [], tahta: t.id, tur: 1, basladi: t.i > 0 || t.asama !== 'gizli' };
    await this.baglan(false);
  },
  async baglan(devam) {
    const y = Canli.y; this.durumu = 'aciliyor'; this.guncelle(); await Canli.kucukHazirla(); if (Canli.y !== y) return;
    const ok = await Canli.baglan(devam); if (Canli.y !== y) return; this.durumu = ok ? '' : 'hata'; if (ok) { Canli.kaydet(); this.anahtar = ''; this.esle(); } this.guncelle();
  },
  /* Sayfa yenilendiyse aynı odaya döner */
  surdur() { const y = this.y(); if (y && !Canli.b && !this.durumu) this.baglan(!!y.kod); },
  hata(e) { this.hataMetni = Canli.y?.mod === 'f' ? 'Firebase’e ulaşılamadı. İnternetini kontrol et.' : 'Bağlantı sunucusuna ulaşılamadı. İnternet yok ya da ağ engelliyor.'; console.warn(e); },
  /* Soru yeniden sorulunca o sorunun telefon cevapları silinir */
  yeniTur() { const y = this.y(); if (!y) return; y.tur++; Object.values(y.oyuncular).forEach(o => delete o.c[Tahta.y.i]); Canli.puanTopla(); },
  /* Tahtanın o anki hâlini telefonlara aktarır */
  esle() {
    const c = this.y(), t = Tahta.y; if (!c || !Canli.b || Duzen.acik) return; const q = Tahta.soru(), b = Canli.b;
    if (t.asama !== 'gizli' || t.i > 0) c.basladi = true;
    c.i = t.i; const evre = c.durdu ? 'kapali' : !c.basladi ? 'lobi' : t.asama === 'gizli' ? 'hazir' : t.cg ? 'cevap' : t.kalan <= 0 ? 'sure' : t.sayiyor ? 'soru' : t.kalan < q.sure ? 'dur' : 'oku', a = c.durdu ? 'kapali' + c.id : [evre, t.i, c.tur, c.id].join();
    if (a === this.anahtar) return; this.anahtar = a; c.evre = evre;
    if (evre === 'soru') c.bitis = b.simdi() + t.kalan * 1000; if (evre === 'sure') c.bitis = Math.min(c.bitis || 0, b.simdi());
    if (evre === 'cevap') Canli.puanTopla(); Canli.kaydet(); Canli.yayinla(); this.guncelle();
  },
  cevaplayan() { const y = this.y(); return y ? Canli.liste().filter(o => o.c[Tahta.y.i]).length : 0; },
  guncelle() {
    const y = this.y(), n = y ? Canli.liste().length : 0, d = $('#tKarekod'); if (d) d.textContent = y ? `Karekod (${n})` : 'Karekod';
    const dd = $('#tTelDur'); if (dd) { const w = y?.durdu ? 'Telefonları aç' : 'Telefonları durdur'; dd.hidden = !y || !!this.durumu; dd.innerHTML = `${ikon(y?.durdu ? 'telefon' : 'telefonYok')}<span>${w}</span>`; dd.title = w + ' (T)'; dd.setAttribute('aria-label', w); dd.classList.toggle('durdu', !!y?.durdu); }
    const g = $('#tGelen'); if (g && Tahta.y) { g.hidden = !y || !n || Tahta.y.asama === 'gizli'; g.innerHTML = y?.durdu ? '<b>Telefonlar durduruldu</b>' : `<b>${this.cevaplayan()} / ${n}</b> telefon cevapladı`; }
    if ($('#tTel')) $('#tTel').hidden = !y || !n || !Tahta.y?.cg;
    const v = Tahta.y?.gorunum; if (v === 'karekod' && $('#gDiger')) this.karekodCiz(); if (v === 'telefon' && $('#gDiger')) this.sonucCiz();
  },
  karekodCiz() {
    const y = this.y(), d = $('#gDiger'); if (!d) return;
    if (!y || this.durumu) { d.innerHTML = `<div class="orta-sayfa">${this.durumu === 'aciliyor' ? '<h2>Oda açılıyor</h2><p>Bağlantı kuruluyor.</p>' : this.durumu === 'hata' ? `<h2>Telefonlar bağlanamadı</h2><p>${esc(this.hataMetni)} Sınıfların yarışması telefonsuz devam edebilir.</p><button class="dugme ana" data-is="telTekrar">Tekrar dene</button>` : `<h2>Telefonla katılım kapalı</h2><p>Açarsan izleyenler karekodla girip aynı soruları telefondan cevaplar. Sınıfların yarışmasını ve süreyi etkilemez.</p><button class="dugme ana buyuk" data-is="telAc">Karekodu aç</button>`}</div>`; return; }
    const a = Canli.adres(y.kod, y.mod), l = Canli.liste();
    d.innerHTML = `<div class="karekod"><div class="qr">${Canli.qr(a)}</div><div class="kk-sag"><h2>Telefonla katıl</h2><p>Karekodu okut ya da adresi açıp bu sayıyı yaz.</p><div class="kod">${flap(y.kod)}</div><p class="adres">${esc(a.split('#')[0].replace(/^https?:\/\//, ''))}</p>${y.mod === 'y' ? `<a class="dugme" target="_blank" href="${esc(a)}">Deneme oyuncusu aç</a>` : ''}
      <div class="kk-bas"><b>${l.length ? `${l.length} / ${y.sinir} kişi` : 'Henüz katılan yok'}</b><button class="dugme kisa" data-is="telKilit">${ikon('kilit')}${y.kilit ? 'Girişi aç' : 'Girişi kapat'}</button></div>${y.durdu ? '<p class="uyari">Telefonlar durduruldu. Katılanlar cevap veremez, yarışmayı tahtadan izler.</p>' : ''}<ul id="kisiler">${l.map(o => `<li><button data-is="cCikar" data-id="${o.id}" title="Odadan çıkar">${esc(o.ad)}${ikon('carpi')}</button></li>`).join('')}</ul></div></div>`;
  },
  sonucCiz() {
    const y = this.y(), d = $('#gDiger'); if (!y) { d.innerHTML = '<h2>Telefonla katılan yok</h2>'; return; } const i = Tahta.y.i, l = Canli.liste(), c = l.filter(o => o.c[i]?.d).sort((a, b) => a.c[i].ms - b.c[i].ms), v = l.filter(o => o.c[i]).length, g = Canli.sirali().filter(o => o.dogru).slice(0, 10);
    d.innerHTML = `<div class="tel-iki"><section><h2>Bu soruyu bilenler</h2><p>${c.length} doğru, ${v - c.length} yanlış, ${l.length - v} boş</p><ol class="tel-liste">${c.map((o, n) => `<li><b>${n + 1}</b><span>${esc(o.ad)}</span><strong>${snYaz(o.c[i].ms)}</strong></li>`).join('') || '<li><span>Bilen çıkmadı.</span></li>'}</ol></section><section><h2>Genel sıralama</h2><p>Doğru sayısı, eşitlikte toplam süre</p><ol class="tel-liste">${g.map(o => `<li><b>${o.sira}</b><span>${esc(o.ad)}</span><strong>${o.dogru} doğru, ${snYaz(o.ms)}</strong></li>`).join('') || '<li><span>Henüz doğru cevap yok.</span></li>'}</ol></section></div>`;
  },
  /* Sonuç kaydına eklenen bölüm: her kişinin her soruda doğruluğu ve süresi */
  kayit() {
    const y = this.y(); if (!y || !Canli.liste().length) return null; Canli.puanTopla(); const s = Canli.sirali();
    return { siralama: s.map(o => { const c = Object.values(o.c); return { sira: o.sira, ad: o.ad, dogru: o.dogru, yanlis: c.length - o.dogru, ms: Math.round(o.ms) }; }), satirlar: s.map(o => ({ ad: o.ad, h: y.sorular.map((_, i) => o.c[i] ? (o.c[i].d ? 'D ' : 'Y ') + (o.c[i].ms / 1000).toFixed(1).replace('.', ',') : '') })) };
  },
  bolum(t) {
    const l = t.siralama;
    return `<h2>Telefonla katılanlar</h2><p>${l.length} kişi. Doğru sayısına göre, eşitlikte daha kısa sürede cevaplayan önde.</p>${kursu(l.map(o => ({ ...o, puan: o.dogru })), o => `${o.dogru} doğru<br>${snYaz(o.ms)}`)}<table class="tablo"><thead><tr><th>Sıra</th><th>Ad</th><th class="sayi">Doğru</th><th class="sayi">Yanlış</th><th class="sayi">Doğruların süresi</th></tr></thead><tbody>${l.map(o => `<tr class="s${o.sira}"><td><b>${o.sira}</b></td><td>${esc(o.ad)}</td><td class="sayi"><b>${o.dogru}</b></td><td class="sayi">${o.yanlis}</td><td class="sayi">${snYaz(o.ms)}</td></tr>`).join('')}</tbody></table>`;
  },
  varsayilan() { const f = !!window.FIREBASE_AYAR; return { mod: f ? 'f' : 'p', sinir: f ? 90 : 40 }; }
};
Object.assign(Eylem, {
  tKarekod: () => Tahta.gorunum('karekod'), tTel: () => Tahta.gorunum('telefon'), telTekrar: () => Telefon.baglan(!!Canli.y?.kod && Canli.liste().length > 0),
  telAc() { if (adresGerek() && !Depo.ayar.adres) return bildir('Önce Karekod kurulumu bölümüne GitHub adresini yaz.'); Telefon.ac(Telefon.varsayilan()); },
  /* Yalnız telefonları durdurur ya da açar. Süre, sınıflar ve o ana kadarki telefon sonuçları değişmez. */
  tTelDur() { const y = Telefon.y(); if (!y || !Canli.b) return; y.durdu = !y.durdu; Canli.kaydet(); Telefon.esle(); Telefon.guncelle(); bildir(y.durdu ? 'Telefonlar durduruldu, sınıflar devam ediyor' : 'Telefonlar yeniden açıldı'); },
  telKilit() { Canli.y.kilit = !Canli.y.kilit; Canli.kaydet(); Telefon.guncelle(); }
});
const adresGerek = () => location.protocol === 'file:' || /^(localhost|127\.)/.test(location.hostname);
