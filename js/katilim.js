/* Öğrenci (telefon) ekranı */
const Katilim = {
  b: null, d: null, id: null,
  /* Bağlantı ancak ad yazılınca açılır: sayfayı açıp bekleyen telefon yer kaplamaz */
  async baslat(kod, mod) {
    this.kapat(); this.kod = kod; this.elle = !mod; this.mod = mod || (await Baglanti.denemeVarMi(kod) ? 'y' : Baglanti.mod()); history.replaceState(null, '', `#katil=${kod}&b=${this.mod}`); const e = Depo.oku('katilim');
    this.eski = e?.kod === kod && this.mod !== 'y'; this.ad = this.eski ? e.ad : ''; this.top = 0; this.verilen = -1;
    if (this.ad) { this.bekle('Odaya bağlanılıyor', 'Adın: ' + this.ad); this.baglan(); } else this.adSor();
  },
  async baglan() {
    const ot = this.oturum = (this.oturum || 0) + 1, o = f => (...a) => ot === this.oturum && f(...a); this.bagli = false; this.kn = yeniId();
    /* İlk kez giren telefon 20 saniyede bağlanamazsa vazgeçer; yarışan telefon denemeyi sürdürür */
    clearTimeout(this.sure); this.sure = setTimeout(o(() => { if (!this.id && !this.eski && !this.d) this.doldu('Bağlanılamadı', 'Oda dolu olabilir ya da internetin zayıf. Biraz sonra yeniden dene.'); }), 20000);
    try {
      const b = await Baglanti.istemci({ kod: this.kod, mod: this.mod, durum: o(d => this.durum(d)), mesaj: o(m => this.mesaj(m)), hal: o(k => { this.bagli = k; $('#kopuk')?.classList.toggle('acik', !k && !!this.id); if (k) this.katil(); }), yok: o(() => this.yok()) });
      if (ot !== this.oturum) return b.kapat(); this.b = b; this.katil();
    } catch (h) { console.warn(h); if (ot === this.oturum) return this.doldu('Bağlanılamadı', /too-many/.test(h.code) ? 'Bu ağdan çok fazla telefon girdi. Mobil internetle dene.' : 'İnternetini kontrol edip yeniden dene.'); }
    clearInterval(this.z); this.z = setInterval(() => { if (this.ad && !this.id) this.katil(); if (this.bekleyen && this.d?.evre === 'soru') this.b?.gonder(this.bekleyen); }, 2500);
  },
  /* Bağlantıyı bırakır, böylece başkasının yerini tutmaz */
  birak() { this.oturum = (this.oturum || 0) + 1; this.b?.kapat(); this.b = null; clearInterval(this.z); clearTimeout(this.sure); this.bekleyen = null; ekraniAcikTut(false); },
  doldu(b, m) { this.birak(); this.id = null; this.d = null; this.kabuk(`<div class="tel-orta"><h1>${esc(b)}</h1><p>${esc(m)}</p><button class="dugme ana" data-is="kTekrar">Tekrar dene</button><button class="dugme" data-is="anaSayfa">Ana sayfa</button></div>`); },
  kapat() { this.birak(); clearInterval(this.s); this.id = null; this.d = null; },
  katil() { if (this.ad && this.b) this.b.gonder({ t: 'katil', ad: this.ad, kn: this.kn }); },
  yok() {
    /* Kod elle yazıldıysa ve Firebase'de yoksa öğretmen hızlı bağlantıyla açmış olabilir */
    if (this.elle && this.mod === 'f' && !this.id && !this.d) { this.elle = false; this.birak(); this.mod = 'p'; history.replaceState(null, '', `#katil=${this.kod}&b=p`); return this.baglan(); }
    if (this.id || this.d) { if (this.d?.evre !== 'bitti' && this.d?.evre !== 'kapandi') this.d = null, this.bekle('Oda kapandı', 'Öğretmen odayı kapattı.', true); return; } const u = $('#odaYok'); if (u) u.textContent = `${this.kod} kodlu açık oda bulunamadı. Kodu kontrol et; oda açılınca kendiliğinden bağlanır.`; else this.bekle('Oda bulunamadı', `${this.kod} kodunu kontrol et. Oda açıksa birazdan bağlanır.`, true); },
  mesaj(m) {
    if (m.kn && m.kn !== this.kn) return; /* önceki denemeden kalan yanıt */
    if (m.t === 'hosgeldin') { const ilk = !this.id; this.id = m.id; this.ad = m.ad; this.top = m.top; if (m.c >= 0) { this.verilen = m.c; this.bekleyen = null; } clearTimeout(this.sure); if (this.mod !== 'y') { this.eski = true; Depo.yaz('katilim', { kod: this.kod, ad: this.ad }); } ekraniAcikTut(true); if (ilk) this.d ? this.durum(this.d, true) : this.bekle('Odadasın', 'Yarışmanın başlaması bekleniyor.'); else if (m.c >= 0 && this.d?.evre === 'soru') this.ciz(); }
    if (m.t === 'red' && m.kes && !this.id) return this.doldu(m.b, m.n);
    if (m.t === 'red') { const a = this.ad; this.ad = ''; if (this.id) { this.kapat(); this.bekle('Odadan çıktın', m.n, true); } else { this.adSor(a); $('#odaYok').textContent = m.n; } }
    if (m.t === 'alindi' && m.s === this.d?.i) { this.bekleyen = null; const e = $('#ulasti'); if (e) e.textContent = 'Cevabın ulaştı. Süre bitince sonuç açıklanacak.'; }
  },
  durum(d, zorla) {
    if (!d) return; const e = this.d; this.d = d; if (d.tema) temaUygula(d.tema); if (!this.id) { if ($('#odaYok')) $('#odaYok').textContent = ''; this.katil(); return; }
    if (e && !zorla && e.evre === d.evre && e.i === d.i && e.bitis === d.bitis && e.tur === d.tur) return;
    if (e && (e.i !== d.i || e.tur !== d.tur)) { this.verilen = -1; this.bekleyen = null; }
    this.ciz();
  },
  kabuk(ic, s = '') { ekran(`<header class="tel-ust"><strong>${esc(this.ad)}</strong>${this.id ? `<span>${this.d?.tahta ? `<b>${this.top} doğru</b>` : flap(this.top)}</span>` : ''}</header><p id="kopuk" class="${this.bagli ? '' : 'acik'}">Bağlantı koptu, yeniden bağlanılıyor</p><section class="tel ${s}">${ic}</section>`, 'telefon', () => clearInterval(this.s)); },
  bekle(b, m, geri) { this.kabuk(`<div class="tel-orta"><h1>${esc(b)}</h1><p>${esc(m)}</p>${geri ? '<button class="dugme ana" data-is="anaSayfa">Başka kod gir</button>' : ''}</div>`); },
  adSor(a = '') {
    ekran(`<section class="tel giris-ad"><form class="tel-orta" id="adForm"><p>Oda ${esc(this.kod)}</p><h1>Adın ne?</h1><input id="ad" maxlength="20" autocomplete="off" value="${esc(a)}" placeholder="Örnek: Zeynep 5A" aria-label="Adın"><p id="odaYok" class="hata" role="status"></p><button class="dugme ana buyuk">Katıl</button><button type="button" class="dugme sade" data-is="anaSayfa">Başka kod gir</button></form></section>`, 'telefon');
    $('#ad').focus(); $('#adForm').onsubmit = e => { e.preventDefault(); const v = $('#ad').value.trim(); if (v.length < 2) return $('#odaYok').textContent = 'En az 2 harf yaz.'; this.ad = v; Ses.hazirla(); $('#odaYok').textContent = 'Bağlanılıyor…'; this.b ? this.katil() : this.baglan(); };
  },
  ver(c) { if (this.verilen === this.d.i || this.d.evre !== 'soru') return; this.verilen = this.d.i; this.secim = c; this.bekleyen = { t: 'cevap', s: this.d.i, tur: this.d.tur, c }; this.b.gonder(this.bekleyen); navigator.vibrate?.(30); this.ciz(); },
  ciz() {
    const d = this.d, ben = d.kisi?.[this.id]; if (ben) this.top = ben.top; clearInterval(this.s);
    if (d.evre === 'lobi') return this.bekle('Odadasın', 'Öğretmenin yarışmayı başlatması bekleniyor.');
    if (d.evre === 'kapandi') return this.bekle('Oda kapandı', 'Öğretmen odayı kapattı.', true);
    if (d.evre === 'hazir') return this.kabuk(`<div class="tel-orta"><p>${d.i + 1}. soru</p><h1>${esc(d.ders)}</h1><p>Hazır ol</p></div>`);
    if (d.evre === 'kapali') return this.bekle('Telefonla yarışma durduruldu', 'Yarışmayı tahtadan izle. Öğretmenin yeniden açarsa buradan devam edersin, sayfayı kapatma.');
    if (d.evre === 'oku' || d.evre === 'dur') return this.kabuk(`<p class="tel-durum">${d.evre === 'dur' ? 'Süre durduruldu' : 'Süre başlayınca cevaplayabilirsin'}</p>${d.soru.resim && /^data:image\//.test(d.soru.resim) ? `<img src="${esc(d.soru.resim)}" alt="Soru görseli">` : ''}<p class="tel-soru">${metinYaz(d.soru.metin)}</p>${this.verilen === d.i ? '<p class="tel-durum">Cevabını verdin.</p>' : ''}`);
    if (d.evre === 'sure') return this.kabuk(`<div class="tel-orta"><h1>Süre bitti</h1><p>${this.verilen === d.i ? 'Cevabını verdin.' : 'Bu soruyu cevaplamadın.'} Doğru cevap tahtada açıklanacak.</p></div>`);
    if (d.evre === 'cevap' && d.tahta) return this.kabuk(`<div class="tel-orta"><h1>${ben?.d === 1 ? 'Doğru!' : ben?.d === 0 ? 'Yanlış' : 'Cevap vermedin'}</h1>${ben?.d === 1 ? `<p class="arti">${String(ben.sn).replace('.', ',')} sn</p><p>Cevaplama süren</p>` : `<p>Doğru cevap</p><p class="secim">${metinYaz(d.cevap)}</p>`}</div>`, ben?.d === 1 ? 'iyi' : ben?.d === 0 ? 'kotu' : '');
    if (d.evre === 'son' || (d.evre === 'bitti' && d.tahta)) {
      const g = d.evre === 'bitti' && ben;
      return this.kabuk(`<div class="tel-orta"><h1>${g && ben.sira <= 3 && ben.top ? `Tebrikler, ${ben.sira}. oldun!` : g ? `${ben.sira}. oldun` : 'Yarışma bitti'}</h1><p>${d.n} sorudan ${ben?.top ?? 0} doğru${ben?.top ? `, toplam ${snYaz(ben.ms)}` : ''}</p>${d.ilk?.length ? `<ol class="ilk3">${d.ilk.map(o => `<li><b>${o.sira}</b><span>${esc(o.ad)}</span><strong>${o.dogru} doğru</strong></li>`).join('')}</ol>` : '<p>Katıldığın için teşekkürler.</p>'}</div>`, g && ben.sira <= 3 && ben.top ? 'iyi' : '');
    }
    if (d.evre === 'soru') {
      if (this.verilen === d.i) return this.kabuk(`<div class="tel-orta"><h1>Cevabını verdin</h1>${this.secim != null ? `<p class="secim">${d.soru.siklar.length ? 'ABCD'[this.secim] + ') ' + metinYaz(d.soru.siklar[this.secim]) : esc(this.secim)}</p>` : ''}<p id="ulasti">${this.bekleyen ? 'Gönderiliyor…' : 'Cevabın ulaştı. Süre bitince sonuç açıklanacak.'}</p></div>`);
      const q = d.soru;
      this.kabuk(`<div class="tel-sure"><span id="sayac"></span><div class="saat-cubuk"><i></i></div></div>${q.resim && /^data:image\//.test(q.resim) ? `<img src="${esc(q.resim)}" alt="Soru görseli">` : ''}<p class="tel-soru">${metinYaz(q.metin)}</p>${q.siklar.length ? `<div class="tel-siklar">${q.siklar.map((s, i) => `<button class="k${i}" data-is="kCevap" data-c="${i}"><b>${'ABCD'[i]}</b><span>${metinYaz(s)}</span></button>`).join('')}</div>` : `<form id="yaz"><input id="cevap" maxlength="80" autocomplete="off" autocapitalize="off" placeholder="Cevabını yaz" aria-label="Cevabın"><button class="dugme ana buyuk">Gönder</button></form>`}`, 'tel-yaris');
      const f = $('#yaz'); if (f) { f.onsubmit = e => { e.preventDefault(); const v = $('#cevap').value.trim(); if (v) this.ver(v); }; $('#cevap').focus(); }
      const say = () => { const k = sinirla(Math.ceil((d.bitis - (this.b ? this.b.simdi() : Date.now())) / 1000), 0, d.sure); flapYaz($('#sayac'), k, 2); const c = $('.saat-cubuk i'); if (c) c.style.transform = `scaleX(${k / d.sure})`; $('.tel-sure')?.classList.toggle('acil', k <= 10); if (k <= 0) { clearInterval(this.s); $$('.tel-siklar button, #yaz button').forEach(b => b.disabled = true); } };
      say(); this.s = setInterval(say, 200); return;
    }
    if (d.evre === 'cevap') return this.kabuk(`<div class="tel-orta"><h1>${ben?.d === 1 ? 'Doğru!' : ben?.d === 0 ? 'Yanlış' : 'Cevap vermedin'}</h1>${ben?.d === 1 ? `<p class="arti">+${ben.p}</p>` : `<p>Doğru cevap</p><p class="secim">${metinYaz(d.cevap)}</p>`}${ben ? `<p>${d.say} kişi içinde ${ben.sira}. sıradasın</p>` : ''}</div>`, ben?.d === 1 ? 'iyi' : ben?.d === 0 ? 'kotu' : '');
    if (d.evre === 'sira') return this.kabuk(`<div class="tel-orta"><p>Sıran</p><div class="buyuk-sira">${flap(ben?.sira ?? '-')}</div><p>${d.say} kişi arasında, ${ben?.top ?? 0} puan</p></div>`);
    if (d.evre === 'bitti') { setTimeout(() => this.d === d && this.birak(), 4000); return this.kabuk(`<div class="tel-orta"><h1>${ben && ben.sira <= 3 ? `Tebrikler, ${ben.sira}. oldun!` : `${ben ? ben.sira + '. oldun' : 'Yarışma bitti'}`}</h1><p>${ben?.top ?? 0} puan</p><ol class="ilk3">${(d.ilk || []).map(o => `<li><b>${o.sira}</b><span>${esc(o.ad)}</span><strong>${o.puan}</strong></li>`).join('')}</ol><button class="dugme" data-is="anaSayfa">Ana sayfa</button></div>`, ben && ben.sira <= 3 ? 'iyi' : ''); }
  }
};
Eylem.kTekrar = () => { if (!Katilim.ad) return Katilim.adSor(); Katilim.bekle('Odaya bağlanılıyor', 'Adın: ' + Katilim.ad); Katilim.baglan(); };
Eylem.kCevap = el => Katilim.ver(+el.dataset.c);
