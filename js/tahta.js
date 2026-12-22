/* Tahta yarışması. Her sorunun akışı:
   soruyu göster > süre > doğru cevap > sınıfların cevapları > puan sıralaması > sonraki soru
   asama: gizli, acik (soru ekranda), cevap (doğru cevap açık)
   gorunum: soru, al (sınıfların cevapları), sira (puan sıralaması) */
const Tahta = {
  y: null, z: null,
  kaydet() { if (!Duzen.acik) Depo.yaz('aktif', this.y); },
  yeni(sinif, katilan, telefon) {
    const sorular = Depo.sorular(sinif), t = Depo.subeler(sinif).filter(x => !katilan || katilan.includes(x.id));
    if (!sorular.length) return bildir('Bu sınıfta soru yok. Önce Sorular bölümünden ekle.');
    if (!t.length) return bildir('Yarışacak sınıf yok. Önce Sınıflar bölümünden ekle.');
    const sirali = [...sorular.filter(q => !q.yedek), ...sorular.filter(q => q.yedek)];
    if (this.y) this.arsivle();
    this.y = { id: yeniId(), sinif, bas: Date.now(), sorular: sirali.map(q => ({ ...q, resim: q.resim })), takimlar: t, puan: {}, verilen: {}, i: 0, asama: 'gizli', gorunum: 'soru', cg: false, sg: false, kalan: sirali[0].sure, sayiyor: false, siklar: false, geri: [] };
    if (telefon) this.y.gorunum = 'karekod'; this.kaydet(); this.ac(); if (telefon) Telefon.ac(telefon);
  },
  baslat() { this.y = Depo.oku('aktif'); if (this.y) { this.y.sayiyor = false; this.y.verilen = this.y.verilen || {}; this.y.gorunum = this.y.gorunum || 'soru'; } },
  soru() { return this.y.sorular[this.y.i]; },
  resim(q) { return q.resim === 1 ? Resim.al(Depo.sorular(this.y.sinif).find(x => x.id === q.id)?.resim) : Resim.al(q.resim); },
  toplam(t) { return this.y.sorular.reduce((a, q) => a + (this.y.puan[t.id]?.[q.id] === 'd' ? q.puan : 0), 0); },
  siralama() {
    const l = this.y.takimlar.map(t => { const p = Object.values(this.y.puan[t.id] || {}); return { ad: t.ad, puan: this.toplam(t), dogru: p.filter(x => x === 'd').length, yanlis: p.filter(x => x === 'y').length }; });
    return siraVer(l.sort((a, b) => b.puan - a.puan || a.ad.localeCompare(b.ad, 'tr')), (a, b) => a.puan === b.puan);
  },
  kayit() {
    const y = this.y;
    return { id: y.id, tur: 'tahta', sinif: y.sinif, tarih: y.bas, telefon: Telefon.kayit(), siralama: this.siralama(), tablo: puanTablosu(y.sorular, y.takimlar.map(t => ({ ad: t.ad, h: y.sorular.map(q => { const m = { d: 'Doğru', y: 'Yanlış' }[y.puan[t.id]?.[q.id]] || '', c = y.verilen[t.id]?.[q.id]; return m && c ? `${m} (${c})` : m || c || ''; }) }))) };
  },
  puanVar() { return this.y && (Object.values(this.y.puan).some(p => Object.keys(p).length) || (Telefon.y() && Canli.liste().some(o => Object.keys(o.c).length))); },
  arsivle() { if (this.puanVar()) Depo.gecmiseEkle(this.kayit()); const c = Telefon.y(); this.y = null; Depo.yaz('aktif', null); if (c) Canli.kapat(true); },

  ac() {
    const y = this.y;
    ekran(`<header class="ust">
      <h1>${y.sinif}. sınıf</h1>
      <nav class="serit" aria-label="Sorular"></nav>
      <div class="araclar">
        <button class="kare" data-is="tGeri" id="tGeri" title="Son puanı geri al (Z)" aria-label="Son puanı geri al">${ikon('geri')}</button>
        <button class="dugme kisa" data-is="tKarekod" id="tKarekod" title="Telefonla katılım">Karekod</button>
        <button class="dugme kisa" data-is="tTelDur" id="tTelDur" hidden></button>
        <button class="dugme kisa" data-is="tPuanGoster" id="tPuanGoster" title="Alttaki sınıf puanları (G)"></button>
        <button class="dugme kisa" data-is="tDuzen" title="Düzeni ayarla" aria-label="Düzeni ayarla">${ikon('duzen')}<span>Düzeni ayarla</span></button>
        <button class="kare" data-is="tKisayol" title="Klavye kısayolları (?)" aria-label="Klavye kısayolları">${ikon('klavye')}</button>
        <button class="kare" data-is="temaSec" title="Tema" aria-label="Tema değiştir">${ikon('tema')}</button>
        <button class="kare" data-is="tamEkran" title="Tam ekran (F)" aria-label="Tam ekran">${ikon('tam')}</button>
        <button class="kare" data-is="tCik" title="Panele dön" aria-label="Panele dön">${ikon('cikis')}</button>
      </div></header>
      <div class="duzlem" id="duzlem"><section class="sahne" id="gSoru"><div class="sahne-soru blokli"></div>
        <aside class="saat" data-blok="saat"><div id="sayac"></div><div class="saat-cubuk"><i></i></div><p class="sure-bitti">Süre bitti</p><p class="gelen-tel" id="tGelen" hidden></p>
          <button class="dugme" data-is="tSiklar" id="tSiklar"></button><button class="dugme" data-is="tTel" id="tTel" hidden>Telefon cevapları</button><button class="dugme" data-is="tGorsel" id="tGorsel">Görseli ayarla</button><button class="dugme" data-is="tSureBitir" id="tSureBitir">Süreyi bitir</button><button class="dugme" data-is="tBastan">Süreyi baştan al</button></aside></section>
      <section class="diger" id="gDiger" data-blok="liste" hidden></section>
      <section class="kumanda adimlar" data-blok="kumanda">
        <button class="kare" data-is="tOnceki" aria-label="Önceki soru" title="Önceki soru">${ikon('sol')}</button>
        ${['tAsil', 'tCevap', 'tAl', 'tSira', 'tSonraki'].map(k => `<button class="dugme" data-is="${k}" id="${k}"></button>`).join('')}
      </section>
      <section class="takimlar" data-blok="puan" style="--n:${Math.min(y.takimlar.length, 6)}">${y.takimlar.map(t => `<article class="takim" data-id="${esc(t.id)}"><h2><span>${esc(t.ad)}</span></h2><div class="takim-puan">${flap(this.toplam(t), 3)}</div></article>`).join('')}</section></div>`,
      'tahta', () => { this.dur(); window.removeEventListener('resize', this.boy); ekraniAcikTut(false); });
    this.boy = () => { Duzen.uygula(); if (this.y.gorunum !== 'soru') return; if ($('.soru-metin')?.offsetParent) sigdir($('.soru-metin')); const k = $('[data-blok=siklar]'); if (k && $('.ozel')) sigdirSik(k); };
    window.addEventListener('resize', this.boy); ekraniAcikTut(true); document.fonts?.ready.then(this.boy);
    this.ciz(); if (!Duzen.acik) Telefon.surdur();
  },
  ciz() {
    const y = this.y, q = this.soru(), r = y.asama !== 'gizli' && this.resim(q);
    const siklar = q.siklar.length && (y.siklar || y.asama === 'cevap');
    if ($('.serit')) $('.serit').innerHTML = y.sorular.map((s, i) => { const v = y.takimlar.some(t => y.puan[t.id]?.[s.id]); return `<button data-is="tGit" data-i="${i}" class="${i === y.i ? 'simdi' : ''} ${v ? 'dolu' : ''} ${s.yedek ? 'yedek' : ''}" aria-label="${s.yedek ? 'Yedek soru' : 'Soru'} ${i + 1}"${i === y.i ? ' aria-current="true"' : ''}>${i + 1}</button>`; }).join('');
    const kutu = $('.sahne-soru'), acik = y.asama !== 'gizli', cv = y.asama === 'cevap';
    kutu.innerHTML = Gorsel.bloklar(q, { resim: r, siklar, cv, acik, ust: `<b>${q.yedek ? 'Yedek soru' : 'Soru'} ${y.i + 1}</b><span>${esc(q.ders)}</span><span>${q.puan} puan</span>` });
    Gorsel.yerlestir(kutu, q, r, () => { this.kaydet(); this.boy(); });
    this.gorunumCiz(); this.dugmeler(); this.takimCiz(); this.saatCiz();
  },
  isaretsiz() { const y = this.y, q = this.soru(); return y.takimlar.filter(t => !y.puan[t.id]?.[q.id]); },
  /* Boşluk tuşunun yapacağı ve renkli duran düğme */
  siradaki() {
    const y = this.y; if (y.asama === 'gizli' || (y.kalan > 0 && !y.cg)) return 'tAsil';
    if (!y.cg) return 'tCevap'; if (this.isaretsiz().length) return 'tAl'; return y.sg && y.gorunum !== 'sira' ? 'tSonraki' : 'tSira';
  },
  dugmeler() {
    const y = this.y, q = this.soru(), son = y.i === y.sorular.length - 1, bitti = y.kalan <= 0 || y.cg, s = $('#tSiklar');
    $('#tAsil').textContent = y.asama === 'gizli' ? 'Soruyu göster' : bitti ? 'Süre bitti' : y.sayiyor ? 'Süreyi durdur' : y.kalan < q.sure ? 'Süreye devam et' : 'Süreyi başlat';
    $('#tAsil').disabled = y.asama !== 'gizli' && bitti;
    $('#tCevap').textContent = y.asama === 'cevap' ? 'Doğru cevabı gizle' : 'Doğru cevabı göster'; $('#tCevap').disabled = !bitti || y.asama === 'gizli';
    $('#tAl').textContent = y.gorunum === 'al' ? 'Soruya dön' : 'Sınıfların cevapları'; $('#tAl').disabled = !y.cg;
    $('#tSira').textContent = y.gorunum === 'sira' ? 'Sıralamayı kapat' : 'Puan sıralaması';
    $('#tSonraki').textContent = son ? 'Yarışmayı bitir' : 'Sonraki soru';
    const n = this.siradaki(); $$('.adimlar .dugme').forEach(b => b.classList.toggle('ana', b.id === n && !(n === 'tAl' && y.gorunum === 'al')));
    s.textContent = y.siklar ? 'Şıkları gizle' : 'Şıkları göster'; s.hidden = !q.siklar.length || y.asama !== 'acik';
    $('#tGorsel').hidden = !q.resim || y.asama === 'gizli' || y.sayiyor || Duzen.acik;
    $('#tSureBitir').hidden = y.asama === 'gizli' || bitti; $('[data-is=tBastan]').hidden = y.asama !== 'acik' || y.cg || (!y.sayiyor && y.kalan === q.sure);
    $('[data-is=tOnceki]').disabled = !y.i; if ($('#tGeri')) $('#tGeri').disabled = !y.geri.length;
    if (!Duzen.acik) { Telefon.esle(); Telefon.guncelle(); }
  },
  gorunumCiz() {
    const y = this.y, q = this.soru(), d = $('#gDiger'), g = y.gorunum;
    $('#gSoru').hidden = g !== 'soru'; d.hidden = g === 'soru'; const gz = Depo.ayar.puanGizli; $('.takimlar').hidden = (g !== 'soru' && !Duzen.ozelMi()) || (gz && !Duzen.acik); if ($('#tPuanGoster')) { const w = gz ? 'Puanları göster' : 'Puanları gizle'; $('#tPuanGoster').innerHTML = `${ikon('goz')}<span>${w}</span>`; $('#tPuanGoster').setAttribute('aria-label', w); $('#tPuanGoster').title = w + ' (G)'; } d.className = 'diger g-' + g; $('#bildirim').classList.remove('acik');
    if (g === 'soru') return this.boy(); Duzen.uygula();
    if (g === 'karekod') return Telefon.karekodCiz(); if (g === 'telefon') return Telefon.sonucCiz();
    if (g === 'sira') {
      const l = this.siralama(), ust = l[0]?.puan || 1;
      d.innerHTML = `<h2>Puan sıralaması</h2><ol class="sira ${l.length > 6 ? 'cift' : ''}">${l.map(o => `<li><b>${o.sira}</b><span>${esc(o.ad)}</span><i style="--w:${o.puan / ust * 100}%"></i><strong>${o.puan} puan</strong></li>`).join('')}</ol>`; return;
    }
    d.innerHTML = `<div class="al-ust"><h2>Sınıfların cevapları</h2><p class="al-dogru ${y.asama === 'cevap' ? '' : 'gizli'}">${y.asama === 'cevap' ? `Doğru cevap: <b>${q.siklar.length ? 'ABCD'[q.dogru] + ') ' : ''}${metinYaz(cevapMetni(q))}</b>` : 'Doğru cevap gizli'}</p></div>
      <ol class="al-liste ${y.takimlar.length > 6 ? 'cift' : ''}">${y.takimlar.map((t, i) => `<li data-id="${esc(t.id)}"><h3>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}<span>${esc(t.ad)}</span></h3><input value="${esc(y.verilen[t.id]?.[q.id] || '')}" maxlength="60" placeholder="Verdiği cevap (isteğe bağlı)" aria-label="${esc(t.ad)} cevabı" autocomplete="off"><button data-is="tPuan" data-v="d">${ikon('tik')}Doğru <b>${q.puan}</b></button><button data-is="tPuan" data-v="y">${ikon('carpi')}Yanlış <b>0</b></button><div class="takim-puan">${flap(this.toplam(t), 3)}</div></li>`).join('')}</ol>`;
    $$('.al-liste input', d).forEach(i => { i.oninput = () => { const k = i.closest('li').dataset.id; (y.verilen[k] = y.verilen[k] || {})[q.id] = i.value.trim(); this.kaydet(); }; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); }; });
  },
  gorunum(g) { const y = this.y; y.gorunum = y.gorunum === g ? (g === 'sira' && y.onceki === 'al' && this.isaretsiz().length ? 'al' : 'soru') : (y.onceki = y.gorunum, g); if (y.gorunum === 'sira') { if (y.sayiyor) this.dur(); if (!this.isaretsiz().length) y.sg = true; } this.kaydet(); this.gorunumCiz(); this.dugmeler(); this.takimCiz(); },
  takimCiz() {
    const y = this.y, q = this.soru(), ust = Math.max(...y.takimlar.map(t => this.toplam(t)));
    $$('.takim, .al-liste li').forEach(el => {
      const t = y.takimlar.find(x => x.id === el.dataset.id), p = y.puan[t.id]?.[q.id], n = this.toplam(t);
      el.classList.toggle('d', p === 'd'); el.classList.toggle('y', p === 'y'); el.classList.toggle('onde', n === ust && n > 0);
      flapYaz($('.takim-puan', el), n, 3); $$('button', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === p));
    });
  },
  saatCiz() {
    const y = this.y, q = this.soru(), s = $('.saat'); if (!s) return;
    flapYaz($('#sayac'), y.kalan, 2); $('.saat-cubuk i').style.transform = `scaleX(${y.kalan / q.sure})`;
    s.classList.toggle('acil', y.kalan <= 10 && y.asama === 'acik' && y.kalan < q.sure); s.classList.toggle('bitti', y.kalan <= 0 && y.asama !== 'gizli');
  },
  dur() { clearInterval(this.z); this.z = null; if (this.y) { this.y.sayiyor = false; this.kaydet(); } },
  say() {
    const y = this.y, hedef = Date.now() + y.kalan * 1000; clearInterval(this.z); y.sayiyor = true;
    this.z = setInterval(() => {
      const k = Math.max(0, Math.ceil((hedef - Date.now()) / 1000)); if (k === y.kalan) return;
      y.kalan = k; k <= 0 ? Ses.bitti() : k <= 10 ? Ses.acil() : Ses.tik(); this.saatCiz();
      if (k <= 0) { this.dur(); this.dugmeler(); } else this.kaydet();
    }, 100);
  },
  git(i) { const y = this.y; if (i < 0 || i >= y.sorular.length || i === y.i) return; this.dur(); const v = y.takimlar.some(t => y.puan[t.id]?.[y.sorular[i].id]); /* puanlanmış soruya dönülürse düzeltme açık olsun */
    Object.assign(y, { i, asama: v ? 'acik' : 'gizli', gorunum: 'soru', cg: v, sg: v, kalan: v ? 0 : y.sorular[i].sure, siklar: false }); this.kaydet(); this.ciz(); },
  asil() {
    const y = this.y;
    if (y.asama === 'gizli') { Telefon.yeniTur(); y.asama = 'acik'; y.gorunum = 'soru'; this.kaydet(); return this.ciz(); }
    if (y.kalan <= 0 || y.cg) return;
    if (y.gorunum !== 'soru') { y.gorunum = 'soru'; this.gorunumCiz(); }
    y.sayiyor ? this.dur() : this.say(); this.dugmeler();
  },
  bosluk() { const n = this.siradaki(); if (n === 'tAl' && this.y.gorunum === 'al') return bildir(`İşaretlenmeyen: ${this.isaretsiz().map(t => t.ad).join(', ')}`); Eylem[n](); },
  sureBitir() { const y = this.y; if (y.asama === 'gizli' || y.kalan <= 0) return; y.kalan = 0; this.dur(); Ses.bitti(); this.saatCiz(); this.dugmeler(); },
  cevap() { const y = this.y; if (y.asama === 'gizli') return; if (y.kalan > 0 && !y.cg) return bildir('Önce süre bitmeli. İstersen “Süreyi bitir”e bas.'); this.dur(); y.asama = y.asama === 'cevap' ? 'acik' : 'cevap'; y.cg = true; if (y.gorunum === 'sira') y.gorunum = 'soru'; this.kaydet(); this.ciz(); },
  al() { if (!this.y.cg) return bildir('Önce doğru cevabı göster.'); this.gorunum('al'); },
  async sonraki() {
    const y = this.y, k = this.isaretsiz();
    if (y.cg && k.length && !await sor('İşaretlenmeyen sınıf var', `${k.map(t => t.ad).join(', ')} için doğru ya da yanlış seçilmedi. 0 puan sayılıp devam edilsin mi?`, 'Devam et')) return;
    if (y.i < y.sorular.length - 1) return this.git(y.i + 1); this.bitirSor();
  },
  async bitirSor() { if (await sor('Yarışmayı bitir', 'Sonuçlar açıklanacak ve Sonuçlar bölümüne kaydedilecek.', 'Bitir')) this.bitir(); },
  bitir() { this.dur(); const k = this.kayit(); Depo.gecmiseEkle(k); const c = Telefon.acik(); if (c) { Canli.y.evre = 'son'; Canli.kaydet(); Canli.yayinla(); } this.y = null; Depo.yaz('aktif', null); sonucEkrani(k, c); },
  puanla(tid, v) {
    if (this.y.gorunum !== 'al') return bildir('Puan vermek için “Sınıfların cevapları”nı aç.');
    const y = this.y, q = this.soru(), p = y.puan[tid] = y.puan[tid] || {}, t = y.takimlar.find(x => x.id === tid), once = p[q.id] || null, yeni = once === v ? null : v;
    y.geri.push({ tid, qid: q.id, once }); if (y.geri.length > 200) y.geri.shift();
    if (yeni) p[q.id] = yeni; else delete p[q.id];
    yeni === 'd' ? Ses.dogru() : yeni && Ses.yanlis();
    this.kaydet(); this.takimCiz(); this.dugmeler(); const isaret = $$('.serit button')[y.i]; isaret.classList.toggle('dolu', y.takimlar.some(x => y.puan[x.id]?.[q.id]));
    bildir(yeni === 'd' ? `${t.ad}: +${q.puan} puan` : yeni ? `${t.ad}: yanlış` : `${t.ad}: işaret kaldırıldı`, 'Geri al', () => this.geriAl());
  },
  geriAl() {
    const y = this.y, g = y?.geri.pop(); if (!g) return bildir('Geri alınacak işlem yok');
    if (g.once) y.puan[g.tid][g.qid] = g.once; else delete y.puan[g.tid][g.qid];
    const n = y.sorular.findIndex(q => q.id === g.qid), t = y.takimlar.find(x => x.id === g.tid);
    this.kaydet(); if ($('.takimlar')) { if (y.gorunum === 'sira') this.gorunumCiz(); this.takimCiz(); this.dugmeler(); $$('.serit button')[n]?.classList.toggle('dolu', y.takimlar.some(x => y.puan[x.id]?.[g.qid])); }
    bildir(`${t.ad}, ${n + 1}. soru geri alındı`);
  },
  kisayol() {
    pencere('Klavye kısayolları', `<dl class="kisayollar">${[['Boşluk', 'Sıradaki adım (renkli düğme)'], ['C', 'Doğru cevabı göster / gizle'], ['A', 'Sınıfların cevaplarını aç / kapat'], ['1 – 9', 'Cevaplar açıkken o sınıfa doğru ver'], ['Shift + 1 – 9', 'Cevaplar açıkken o sınıfa yanlış ver'], ['P', 'Puan sıralamasını aç / kapat'], ['K', 'Karekodu aç / kapat'], ['T', 'Telefonları durdur / aç'], ['Z', 'Son puanı geri al'], ['S', 'Şıkları göster / gizle'], ['← →', 'Önceki / sonraki soru'], ['G', 'Alttaki sınıf puanlarını gizle / göster'], ['+ −', 'Soru yazısını büyüt / küçült'], ['F', 'Tam ekran']].map(([a, b]) => `<dt><kbd>${a}</kbd></dt><dd>${b}</dd>`).join('')}</dl>`);
  },
  tus(e) {
    if (Duzen.acik) return;
    const m = /^(Digit|Numpad)([1-9])$/.exec(e.code);
    if (m && !e.ctrlKey && !e.altKey) { const t = this.y.takimlar[m[2] - 1]; if (t) { e.preventDefault(); this.puanla(t.id, e.shiftKey ? 'y' : 'd'); } return; }
    const k = e.key.toLocaleLowerCase('tr');
    if (e.ctrlKey || e.metaKey) { if (k === 'z') { e.preventDefault(); this.geriAl(); } return; }
    const is = { ' ': () => this.bosluk(), a: () => this.al(), z: () => this.geriAl(), c: () => this.cevap(), s: () => Eylem.tSiklar(), arrowleft: () => this.git(this.y.i - 1), arrowright: () => this.sonraki(), pagedown: () => this.sonraki(), pageup: () => this.git(this.y.i - 1), p: () => this.gorunum('sira'), k: () => this.gorunum('karekod'), t: () => Eylem.tTelDur(), f: tamEkran, g: () => Eylem.tPuanGoster(), '?': () => this.kisayol(), '+': () => this.yazi(.1), '-': () => this.yazi(-.1) }[k];
    if (is) { e.preventDefault(); document.activeElement?.blur(); is(); }
  },
  yazi(d) { yaziCarpan = sinirla(yaziCarpan + d, .4, 1.6); this.boy(); }
};
Object.assign(Eylem, {
  tAsil: () => Tahta.asil(), tCevap: () => Tahta.cevap(), tSonraki: () => Tahta.sonraki(), tOnceki: () => Tahta.git(Tahta.y.i - 1), tGit: el => Tahta.git(+el.dataset.i),
  tSiklar() { const y = Tahta.y; if (y.asama !== 'acik' || !Tahta.soru().siklar.length) return; y.siklar = !y.siklar; Tahta.kaydet(); Tahta.ciz(); },
  tBastan() { Tahta.dur(); Telefon.yeniTur(); Tahta.y.kalan = Tahta.soru().sure; Tahta.kaydet(); Tahta.saatCiz(); Tahta.dugmeler(); },
  tPuan: el => Tahta.puanla(el.closest('[data-id]').dataset.id, el.dataset.v), tGeri: () => Tahta.geriAl(), tSira: () => Tahta.gorunum('sira'), tAl: () => Tahta.al(), tSureBitir: () => Tahta.sureBitir(), tKisayol: () => Tahta.kisayol(), tCik: () => Panel.ac('yarisma'), tamEkran, tDuzen: () => Duzen.ac(),
  tPuanGoster() { Depo.ayarla({ puanGizli: !Depo.ayar.puanGizli }); Tahta.gorunumCiz(); }
});

const siralamaTablosu = l => `<table class="tablo"><thead><tr><th>Sıra</th><th>Ad</th><th class="sayi">Doğru</th><th class="sayi">Yanlış</th><th class="sayi">Puan</th></tr></thead><tbody>${l.map(o => `<tr class="s${o.sira}"><td><b>${o.sira}</b></td><td>${esc(o.ad)}</td><td class="sayi">${o.dogru}</td><td class="sayi">${o.yanlis}</td><td class="sayi"><b>${o.puan}</b></td></tr>`).join('')}</tbody></table>`;
/* canli: telefonlar hâlâ bağlıysa sıralama açılınca onlara da gider */
function sonucEkrani(k, canli) {
  $('#bildirim').classList.remove('acik');
  const t = k.telefon?.siralama?.length ? k.telefon : null;
  ekran(`<div class="sonuc"><h1>${k.sinif}. sınıf sonuçları</h1>${kursu(k.siralama)}${siralamaTablosu(k.siralama)}
    <div class="dugmeler orta">${t ? '<button class="dugme" id="st"></button>' : ''}<button class="dugme" id="sx">Excel olarak indir</button><button class="dugme" data-is="tamEkran">Tam ekran</button><button class="dugme ana" id="sp">Panele dön</button></div>${t ? '<section class="tel-sonuc" id="tb" hidden></section>' : ''}</div>`, 'sonuc-sayfa');
  $('#sx').onclick = () => Excel.sonucYaz(k); setTimeout(() => Ses.alkis(), 2200);
  $('#sp').onclick = async () => { if (canli && Canli.y?.tahta) await Canli.kapat(true); Panel.ac('sonuclar'); };
  if (!t) return; const d = $('#st'), b = $('#tb'), yaz = () => d.textContent = b.hidden ? 'Telefon sıralamasını göster' : 'Telefon sıralamasını gizle'; yaz();
  d.onclick = () => { b.hidden = !b.hidden; b.innerHTML = b.hidden ? '' : Telefon.bolum(t); yaz(); if (!b.hidden) { b.scrollIntoView({ behavior: 'smooth' }); setTimeout(() => Ses.alkis(), 2200); } if (canli && Canli.b) { Canli.y.evre = b.hidden ? 'son' : 'bitti'; Canli.yayinla(); } };
}
