/* Canlı yarışma, öğretmen ekranı. Kuralları ve puanı bu ekran yönetir. */
const Canli = {
  y: null, b: null, z: null, oto: null,
  kaydet() { Depo.yaz('canli', this.y); },
  baslat() { this.y = Depo.oku('canli'); if (this.y?.tahta && this.y.tahta !== Tahta.y?.id) { if (this.y.mod === 'f' && this.y.kod) Depo.yaz('eskiOda', [...Depo.oku('eskiOda', []), this.y.kod].slice(-20)); this.y = null; Depo.yaz('canli', null); } },
  adres(kod, mod) { return (Depo.ayar.adres || location.href).split('#')[0] + `#katil=${kod}&b=${mod}`; },
  async kur(a) {
    const sorular = Depo.sorular(a.sinif).filter(q => a.yedek || !q.yedek); let l = [...sorular];
    if (!l.length) return bildir('Bu sınıfta soru yok. Önce Sorular bölümünden ekle.');
    if (a.karisik) l.sort(() => Math.random() - .5);
    l = l.slice(0, a.adet || l.length).map(q => ({ ...q, sure: a.sure || q.sure, resim: q.resim }));
    if (this.y) await this.kapat(true);
    this.y = { id: yeniId(), kod: '', mod: a.mod, sinif: a.sinif, bas: Date.now(), sorular: l, i: -1, evre: 'lobi', oyuncular: {}, no: 0, kilit: false, sinir: a.sinir || 90, otomatik: a.otomatik, yasak: [] };
    this.ac(false);
  },
  async baglan(devam) {
    const y = this.y;
    for (let d = 0; ; d++) {
      if (!devam) y.kod = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000);
      try {
        const b = await Baglanti.sunucu({ kod: y.kod, mod: y.mod, devam, mesaj: (k, m) => this.y === y && this.mesaj(k, m), hal: ok => this.hal(ok) });
        if (this.y !== y) { b.kapat(); return false; } this.b = b; return true;
      } catch (e) { console.warn(e); if (e.message === 'dolu' && !devam && d < 5) continue; if (this.y === y) y.tahta ? Telefon.hata(e) : this.hata(e); return false; }
    }
  },
  hata(e) {
    const f = this.y.mod === 'f';
    ekran(`<div class="orta-sayfa"><h1>Oda açılamadı</h1><p>${f ? 'Firebase’e ulaşılamadı. İnternetini, js/firebase-ayar.js içindeki değerleri, “Anonim” girişin açık olduğunu ve kuralları kontrol et.' : 'Bağlantı sunucusuna ulaşılamadı. İnternet yok ya da okul ağı bu bağlantıyı engelliyor. Telefon internetiyle dene ya da “Karekod kurulumu” adımlarıyla Firebase’e geç.'}</p><p class="ince">Teknik bilgi: ${esc(e.code || e.message)}</p><div class="dugmeler orta"><button class="dugme" data-is="panelYarisma">Panele dön</button><button class="dugme ana" id="tekrar">Tekrar dene</button></div></div>`, '');
    $('#tekrar').onclick = () => this.ac(!!this.y.kod && this.y.evre !== 'lobi');
  },
  /* Telefonlara küçültülmüş görsel gider: hızlı açılır, veri kotası dolmaz */
  kucuk: {},
  async kucukHazirla() { this.kucuk = {}; for (const q of this.y.sorular) { const v = this.resim(q); if (v) try { this.kucuk[q.id] = await resimKucult(v, 720, .72); } catch (e) { console.warn(e); } } },
  async ac(devam) {
    ekran(`<div class="orta-sayfa"><h1>${devam ? 'Odaya dönülüyor' : 'Oda açılıyor'}</h1><p>${devam ? 'Öğrenciler kendiliğinden yeniden bağlanacak. Bir dakika sürebilir.' : 'Bağlantı kuruluyor.'}</p><button class="dugme" data-is="panelYarisma">Vazgeç</button></div>`);
    if (this.b) { await this.b.kapat(); this.b = null; }
    await this.kucukHazirla(); if (!this.y) return;
    if (!await this.baglan(devam)) return;
    if (devam && (this.y.evre === 'soru' || this.y.evre === 'hazir')) { this.y.evre = 'hazir'; Object.values(this.y.oyuncular).forEach(o => delete o.c[this.y.i]); this.puanTopla(); this.kaydet(); return this.hazir(); }
    this.kaydet(); this.ciz(); this.yayinla();
  },
  hal(ok) { this.bagli = ok; if (this.y?.tahta) return; const e = $('#hal'); if (e) { e.textContent = ok ? 'Bağlı' : 'Bağlantı koptu, yeniden deneniyor'; e.classList.toggle('kotu', !ok); } },
  liste() { return Object.values(this.y.oyuncular); },
  soru() { return this.y.sorular[this.y.i]; },
  sirali() { return siraVer(this.liste().sort((a, b) => b.top - a.top || a.ms - b.ms || a.no - b.no), (a, b) => a.top === b.top && a.ms === b.ms); },
  puanTopla() { this.liste().forEach(o => { const c = Object.values(o.c); o.dogru = c.filter(x => x.d).length; o.top = this.y.tahta ? o.dogru : c.reduce((a, x) => a + x.p, 0); o.ms = c.filter(x => x.d).reduce((a, x) => a + x.ms, 0); }); },
  mesaj(k, m) {
    const y = this.y; let o = Object.values(y.oyuncular).find(x => x.k === k);
    if (m.t === 'katil') {
      const yanit = v => this.b.gonder(k, { ...v, kn: String(m.kn || '').slice(0, 40) });
      if (y.yasak.includes(k)) return yanit({ t: 'red', n: 'Öğretmen seni odadan çıkardı.' });
      if (!o) {
        const kapali = this.kapaliMi(); if (kapali) return yanit({ t: 'red', kes: 1, b: kapali[0], n: kapali[1] });
        let ad = String(m.ad || '').replace(/\s+/g, ' ').trim().slice(0, 20); if (ad.length < 2) return yanit({ t: 'red', n: 'Adın en az 2 harf olmalı.' });
        const var_ = new Set(this.liste().map(x => x.ad.toLocaleLowerCase('tr'))), kok = ad; for (let n = 2; var_.has(ad.toLocaleLowerCase('tr')); n++) ad = `${kok} ${n}`;
        o = y.oyuncular['o' + ++y.no] = { id: 'o' + y.no, no: y.no, k, ad, top: 0, dogru: 0, ms: 0, c: {} }; this.kaydet(); Ses.katildi(); this.lobiCiz(); if (this.liste().length === y.sinir) bildir(`Oda doldu: ${y.sinir} kişi`);
        if (y.tahta) Telefon.guncelle(); else if (y.evre !== 'lobi') this.sayacCiz();
      }
      return yanit({ t: 'hosgeldin', id: o.id, ad: o.ad, top: o.top, c: o.c[y.i] ? y.i : -1, ben: k });
    }
    if (m.t === 'cevap' && o) {
      if (o.c[m.s]) return this.b.gonder(k, { t: 'alindi', s: m.s });
      const simdi = this.b.simdi(); if (!(y.evre === 'soru' || y.evre === 'sure') || m.s !== y.i || (m.tur && m.tur !== y.tur) || simdi > y.bitis + 700) return;
      const q = this.soru(), sik = q.siklar.length > 0, v = sik ? Number(m.c) : String(m.c ?? '').slice(0, 80); if (sik && !(Number.isInteger(v) && v >= 0 && v < q.siklar.length)) return;
      const d = sik ? v === q.dogru : cevapDogruMu(v, q.kabul), ms = sinirla(simdi - (y.bitis - q.sure * 1000), 0, q.sure * 1000);
      o.c[y.i] = { c: v, d, ms, p: d ? Math.round(q.puan * 100 * (1 - ms / (q.sure * 1000) / 2)) : 0 };
      this.b.gonder(k, { t: 'alindi', s: y.i }); this.kaydet(); y.tahta ? Telefon.guncelle() : this.sayacCiz(); /* herkes cevaplasa da süre bitmez */
    }
  },
  /* Yeni katılıma kapalıysa telefona gösterilecek [başlık, açıklama] */
  kapaliMi() { const y = this.y; return y.evre === 'bitti' || y.evre === 'son' ? ['Yarışma bitti', 'Bu yarışma sona erdi.'] : y.kilit ? ['Giriş kapalı', 'Öğretmen yeni girişleri kapattı.'] : this.liste().length >= (y.sinir || 90) ? ['Oda dolu', `Bu yarışma ${y.sinir || 90} kişilik ve yer kalmadı. Bir arkadaşının telefonundan birlikte yarışabilirsin.`] : null; },
  yayinla() {
    const y = this.y, q = this.soru(), d = { evre: y.evre, tema: Depo.ayar.tema, okul: Depo.ayar.okul, sinif: y.sinif, i: y.i, n: y.sorular.length, tur: y.tur };
    if (y.tahta) return this.b?.yayin(this.tahtaDurumu(d, q));
    if (q && (y.evre === 'hazir' || y.evre === 'soru')) { d.bitis = y.bitis; d.ders = q.ders; d.sure = q.sure; }
    if (y.evre === 'soru') d.soru = { metin: q.metin, siklar: q.siklar, puan: q.puan, resim: this.kucuk[q.id] || null };
    if (y.evre === 'cevap' || y.evre === 'sira' || y.evre === 'bitti') {
      const s = this.sirali(); d.kisi = {}; s.forEach(o => { const c = o.c[y.i]; d.kisi[o.id] = { d: c ? (c.d ? 1 : 0) : -1, p: c?.p || 0, top: o.top, sira: o.sira }; }); d.say = s.length;
      if (y.evre === 'cevap') d.cevap = cevapMetni(q); if (y.evre === 'bitti') d.ilk = s.slice(0, 3).map(o => ({ ad: o.ad, puan: o.top, sira: o.sira }));
    }
    this.b?.yayin(d);
  },
  /* Tahta yarışmasında telefona gidenler. Sıra ve ilk üç yalnız öğretmen açarsa gönderilir. */
  tahtaDurumu(d, q) {
    const y = this.y, e = y.evre; d.tahta = 1; d.ders = q.ders; d.sure = q.sure; if (e === 'soru') d.bitis = y.bitis;
    if (e === 'oku' || e === 'dur' || e === 'soru') d.soru = { metin: q.metin, siklar: e === 'soru' ? q.siklar : [], resim: this.kucuk[q.id] || null };
    if (e === 'cevap' || e === 'son' || e === 'bitti') { const s = this.sirali(); d.kisi = {}; s.forEach(o => { const c = o.c[y.i]; d.kisi[o.id] = { d: c ? (c.d ? 1 : 0) : -1, sn: c ? Math.round(c.ms / 100) / 10 : 0, top: o.top, ms: Math.round(o.ms), ...(e === 'bitti' ? { sira: o.sira } : {}) }; }); d.say = s.length; if (e !== 'cevap') d.n = y.sorular.filter((_, i) => s.some(o => o.c[i])).length; if (e === 'cevap') d.cevap = cevapMetni(q); if (e === 'bitti') d.ilk = s.filter(o => o.dogru).slice(0, 3).map(o => ({ ad: o.ad, dogru: o.dogru, ms: Math.round(o.ms), sira: o.sira })); }
    return d;
  },
  resim(q) { return q.resim === 1 ? Resim.al(Depo.sorular(this.y.sinif).find(x => x.id === q.id)?.resim) : Resim.al(q.resim); },
  evreyeGec(e) { clearTimeout(this.oto); clearInterval(this.z); this.y.evre = e; this.kaydet(); this.yayinla(); this.ciz(); },
  sonrakiSoru() { const y = this.y; if (y.i >= y.sorular.length - 1) return this.bitir(); y.i++; this.hazir(); },
  hazir() {
    this.y.tur = (this.y.tur || 0) + 1; this.y.bitis = this.b.simdi() + 3500; this.evreyeGec('hazir');
    this.oto = setTimeout(() => { const y = this.y; y.bitis = this.b.simdi() + this.soru().sure * 1000; this.evreyeGec('soru'); let son = -1; this.z = setInterval(() => { const k = Math.max(0, Math.ceil((y.bitis - this.b.simdi()) / 1000)); if (k === son) return; son = k; flapYaz($('#sayac'), k, 2); const c = $('.saat-cubuk i'); if (c) c.style.transform = `scaleX(${k / this.soru().sure})`; $('.saat')?.classList.toggle('acil', k <= 10); if (k <= 5 && k > 0) Ses.acil(); if (k <= 0) { clearInterval(this.z); Ses.bitti(); this.oto = setTimeout(() => y.evre === 'soru' && this.goster(), 900); } }, 100); }, 3500);
  },
  goster() { this.puanTopla(); this.evreyeGec('cevap'); if (this.y.otomatik) this.oto = setTimeout(() => this.sira(), 6000); },
  sira() { if (this.y.i >= this.y.sorular.length - 1) return this.bitir(); this.evreyeGec('sira'); if (this.y.otomatik) this.oto = setTimeout(() => this.sonrakiSoru(), 6000); },
  kayit() {
    const y = this.y, n = y.sorular.slice(0, y.i + 1);
    return { id: y.id, tur: 'canli', sinif: y.sinif, tarih: y.bas, siralama: this.sirali().map(o => ({ sira: o.sira, ad: o.ad, puan: o.top, dogru: o.dogru, yanlis: Object.values(o.c).length - o.dogru })), tablo: puanTablosu(n, this.sirali().map(o => ({ ad: o.ad, h: n.map((_, i) => o.c[i] ? `${o.c[i].d ? 'Doğru' : 'Yanlış'} (${snYaz(o.c[i].ms)})` : 'Boş') }))) };
  },
  bitir() { this.puanTopla(); if (this.y.i >= 0 && this.liste().length) Depo.gecmiseEkle(this.kayit()); this.evreyeGec('bitti'); setTimeout(() => Ses.alkis(), 2200); },
  async kapat(sessiz) {
    clearTimeout(this.oto); clearInterval(this.z); const y = this.y;
    if (y && !y.tahta && y.evre !== 'bitti' && y.i >= 0 && this.liste().length) { this.puanTopla(); Depo.gecmiseEkle(this.kayit()); }
    if (this.b) { if (y.evre !== 'bitti' && y.evre !== 'son') this.b.yayin({ evre: 'kapandi', tema: Depo.ayar.tema }); const b = this.b; this.b = null; await new Promise(c => setTimeout(c, 250)); b.kapat(); }
    this.y = null; Depo.yaz('canli', null); if (!sessiz) Panel.ac('sonuclar');
  },
  asil() {
    const y = this.y; if (!y || !this.b) return;
    ({ lobi: () => this.liste().length ? this.sonrakiSoru() : bildir('Başlamak için en az bir öğrenci katılmalı.'), soru: () => this.goster(), cevap: () => this.sira(), sira: () => this.sonrakiSoru(), bitti: () => this.kapat() }[y.evre] || (() => { }))();
  },
  ust() { const y = this.y; return `<header class="ust"><h1>${y.sinif}. sınıf</h1><p class="ust-bilgi"><span>Kod <b>${y.kod}</b></span><span>${esc(Baglanti.ad[y.mod])}</span><span id="hal" class="${this.bagli ? '' : 'kotu'}">${this.bagli ? 'Bağlı' : 'Bağlantı koptu, yeniden deneniyor'}</span></p><div class="araclar"><button class="kare" data-is="temaSec" aria-label="Tema değiştir" title="Tema">${ikon('tema')}</button><button class="kare" data-is="tamEkran" aria-label="Tam ekran" title="Tam ekran (F)">${ikon('tam')}</button><button class="kare" data-is="cKapat" aria-label="Yarışmayı kapat" title="Yarışmayı kapat">${ikon('carpi')}</button></div></header>`; },
  ciz() {
    const y = this.y, q = this.soru(), son = y.i >= y.sorular.length - 1; let ic = '';
    if (y.evre === 'lobi') {
      const a = this.adres(y.kod, y.mod), yerel = !Depo.ayar.adres && (location.protocol === 'file:' || /^(localhost|127\.)/.test(location.hostname));
      ic = `<section class="lobi"><div class="lobi-kod"><div class="qr">${this.qr(a)}</div><p>Kodu telefonunla okut ya da adresi açıp bu sayıyı yaz</p><div class="kod">${flap(y.kod)}</div><p class="adres">${esc(a.split('#')[0].replace(/^https?:\/\//, ''))}</p>${y.mod === 'y' ? '<p class="uyari">Deneme odası: yalnız bu tarayıcının başka sekmelerinden katılınır.</p><a class="dugme" target="_blank" href="' + esc(a) + '">Deneme oyuncusu aç</a>' : yerel ? '<p class="uyari">Uygulama bilgisayarındaki dosyadan açık. Telefonların ulaşması için GitHub adresini “Karekod kurulumu” bölümüne yaz.</p>' : ''}</div>
        <div class="lobi-kisi"><div class="lobi-bas"><h2><span id="kisiSay"></span></h2><button class="dugme" data-is="cKilit" id="kilit"></button></div><ul id="kisiler"></ul><button class="dugme ana buyuk" data-is="cAsil" id="cBasla">Yarışmayı başlat</button></div></section>`;
    } else if (y.evre === 'hazir') ic = `<section class="bekle"><p>${y.i + 1}. soru</p><h2>${esc(q.ders)}</h2><p>Hazır olun</p></section>`;
    else if (y.evre === 'soru' || y.evre === 'cevap') {
      const r = this.resim(q), c = y.evre === 'cevap', cv = this.liste().map(o => o.c[y.i]).filter(Boolean), dogru = this.liste().filter(o => o.c[y.i]?.d).sort((a, b) => a.c[y.i].ms - b.c[y.i].ms);
      ic = `<section class="sahne"><div class="sahne-soru blokli">${Gorsel.bloklar(q, { resim: r, siklar: q.siklar.length, cv: c, ust: `<b>Soru ${y.i + 1} / ${y.sorular.length}</b><span>${esc(q.ders)}</span><span>${q.puan * 100} puana kadar</span>`, ek: i => { if (!c) return ''; const n = cv.filter(x => x.c === i).length; return `<em>${n} kişi</em><i class="oran" style="width:${cv.length ? n / cv.length * 100 : 0}%"></i>`; } })}${!q.siklar.length && !c ? '<p class="blok-sik ince">Cevabını telefonuna yaz</p>' : ''}</div>
        <aside class="saat">${c ? `<h2>${dogru.length} doğru</h2>${dogru.length ? `<p>En hızlılar</p><ol class="hizli">${dogru.slice(0, 5).map(o => `<li><span>${esc(o.ad)}</span><b>${(o.c[y.i].ms / 1000).toFixed(1).replace('.', ',')} sn</b></li>`).join('')}</ol>` : '<p>Bu soruyu bilen çıkmadı.</p>'}` : `<div id="sayac"></div><div class="saat-cubuk"><i></i></div><p class="gelen"><b id="gelen"></b> cevap geldi</p>`}</aside></section>
        <section class="kumanda"><button class="dugme ana buyuk" data-is="cAsil">${c ? (son ? 'Sonuçları açıkla' : 'Sıralamayı göster') : 'Süreyi bitir'}</button></section>`;
    } else if (y.evre === 'sira') { const l = this.sirali(), t = l[0]?.top || 1; ic = `<section class="sira-sayfa"><h2>Sıralama</h2><ol class="sira">${l.slice(0, 8).map(o => `<li><b>${o.sira}</b><span>${esc(o.ad)}</span><i style="--w:${o.top / t * 100}%"></i><strong>${o.top}</strong></li>`).join('')}</ol></section><section class="kumanda"><button class="dugme ana buyuk" data-is="cAsil">Sonraki soru</button></section>`; }
    else if (y.evre === 'bitti') { const k = this.kayit(); ic = `<div class="sonuc"><h1>Kazananlar</h1>${kursu(k.siralama)}${siralamaTablosu(k.siralama)}<div class="dugmeler orta"><button class="dugme" data-is="cExcel">Excel olarak indir</button><button class="dugme ana" data-is="cAsil">Odayı kapat</button></div></div>`; }
    ekran(this.ust() + ic, 'canli ' + (['soru', 'cevap'].includes(y.evre) ? 'tahta' : '') + ' e-' + y.evre, () => { window.removeEventListener('resize', this.boy); });
    this.boy = () => { const m = $('.soru-metin'); if (m?.offsetParent) sigdir(m); }; window.addEventListener('resize', this.boy); if ($('.blokli')) Gorsel.yerlestir($('.blokli'), q, this.resim(q), this.boy); this.boy(); ekraniAcikTut(true);
    this.lobiCiz(); this.sayacCiz();
  },
  qr(m) { const q = qrcode(0, 'M'); q.addData(m); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true, alt: 'Katılım QR kodu' }); },
  lobiCiz() {
    if (this.y?.tahta) return; const u = $('#kisiler'); if (!u) return; const l = this.liste();
    $('#kisiSay').textContent = l.length ? `${l.length} / ${this.y.sinir || 90} kişi${l.length >= (this.y.sinir || 90) ? ', oda dolu' : ''}` : 'Öğrenciler bekleniyor'; $('#cBasla').disabled = !l.length; $('#kilit').innerHTML = ikon('kilit') + (this.y.kilit ? 'Girişi aç' : 'Girişi kapat');
    u.innerHTML = l.map(o => `<li><button data-is="cCikar" data-id="${o.id}" title="Odadan çıkar">${esc(o.ad)}${ikon('carpi')}</button></li>`).join('');
  },
  sayacCiz() { const g = $('#gelen'); if (g) g.textContent = `${this.liste().filter(o => o.c[this.y.i]).length} / ${this.liste().length}`; },
  tus(e) { const k = e.key.toLocaleLowerCase('tr'); if (e.ctrlKey || e.metaKey || e.altKey) return; const is = { ' ': () => this.y.evre !== 'bitti' && this.asil(), f: tamEkran, '+': () => { yaziCarpan = sinirla(yaziCarpan + .1, .4, 1.6); this.boy(); }, '-': () => { yaziCarpan = sinirla(yaziCarpan - .1, .4, 1.6); this.boy(); } }[k]; if (is) { e.preventDefault(); document.activeElement?.blur(); is(); } }
};
Object.assign(Eylem, {
  cAsil: () => Canli.asil(), cExcel: () => Excel.sonucYaz(Canli.kayit()),
  cKilit() { Canli.y.kilit = !Canli.y.kilit; Canli.kaydet(); Canli.lobiCiz(); },
  async cCikar(el) { const o = Canli.y?.oyuncular[el.dataset.id]; if (!o || !await sor('Odadan çıkar', `${o.ad} odadan çıkarılsın mı?`, 'Çıkar', true)) return; Canli.y.yasak.push(o.k); delete Canli.y.oyuncular[o.id]; Canli.b.gonder(o.k, { t: 'red', n: 'Öğretmen seni odadan çıkardı.' }); Canli.b.kop(o.k); Canli.kaydet(); Canli.y.tahta ? Telefon.guncelle() : Canli.lobiCiz(); },
  async cKapat() { if (Canli.y.evre === 'bitti' || await sor('Yarışmayı kapat', 'Oda kapanacak ve öğrenciler çıkarılacak. Şu ana kadarki puanlar Sonuçlar bölümüne kaydedilir.', 'Kapat', true)) Canli.kapat(); }
});
