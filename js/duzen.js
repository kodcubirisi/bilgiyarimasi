/* Tahta düzeni: alanları sürükleyerek taşıma ve boyutlandırma.
   Ayar yüzde olarak saklanır, farklı ekranlarda aynı oranda görünür. null = varsayılan düzen. */
const Duzen = {
  acik: false, d: null, asil: null,
  ad: { soru: 'Soru metni', gorsel: 'Görsel', siklar: 'Şıklar ve cevap', saat: 'Süre', kumanda: 'Düğmeler', puan: 'Sınıf puanları', liste: 'Cevaplar ve sıralama' },
  gorunumler: { soru: 'Soru ekranı', gorsel: 'Görselli soru', liste: 'Cevaplar ekranı' },
  /* Görselli soruda metin ve şıkların yeri ayrı tutulur */
  anahtar(b) { return $('[data-blok=gorsel]') && (b === 'soru' || b === 'siklar') ? b + 'G' : b; },
  ozelMi() { return !!(this.acik ? this.d : Depo.ayar.duzen) && innerWidth > 900; },
  uygula() {
    const k = $('#duzlem'); if (!k) return; const d = this.acik ? this.d : Depo.ayar.duzen, o = this.ozelMi();
    k.classList.toggle('ozel', o);
    /* Kendi ayarı olan görselli soru, ayrılan alanı kendine göre böler */
    let oz = null; const q = !this.acik && Tahta.y && Tahta.soru();
    if (o && q?.gyer && $('[data-blok=gorsel]', k)) { const a = d.soruG, g = d.gorsel, x = Math.min(a[0], g[0]), y = Math.min(a[1], g[1]), [r, s] = Gorsel.bol([x, y, Math.max(a[0] + a[2], g[0] + g[2]) - x, Math.max(a[1] + a[3], g[1] + g[3]) - y], Gorsel.yer(q)); oz = { gorsel: r, soru: s }; }
    $$('[data-blok]', k).forEach(b => { const v = o && (oz?.[b.dataset.blok] || d[this.anahtar(b.dataset.blok)]); ['left', 'top', 'width', 'height'].forEach((y, i) => b.style[y] = v ? v[i] + '%' : ''); });
  },
  ornek(g) {
    const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'><rect width='400' height='300' fill='#dfe8f2'/><path d='M60 230h280L200 60z' fill='none' stroke='#33507f' stroke-width='6'/><text x='200' y='275' font-family='sans-serif' font-size='26' text-anchor='middle' fill='#33507f'>Örnek görsel</text></svg>";
    const q = { id: 'ornek', ders: 'Örnek', metin: 'Soru metni burada görünür. Bu yazı yalnız düzeni ayarlaman için bir örnektir.', siklar: ['Birinci şık', 'İkinci şık', 'Üçüncü şık', 'Dördüncü şık'], dogru: 0, kabul: ['Birinci şık'], sure: 60, puan: 10, resim: g === 'gorsel' ? 'data:image/svg+xml,' + encodeURIComponent(svg) : null };
    return { ...this.asil, sorular: [q], i: 0, asama: 'acik', siklar: true, kalan: 45, sayiyor: false, cg: false, sg: false, puan: {}, verilen: {}, geri: [], gorunum: g === 'liste' ? 'al' : 'soru' };
  },
  ac() {
    if (innerWidth <= 900) return bildir('Düzen ayarı geniş ekranda yapılır.');
    Tahta.dur(); this.asil = Tahta.y; this.acik = true; this.d = structuredClone(Depo.ayar.duzen); this.degisti = !!this.d; this.g = 'soru';
    Tahta.y = this.ornek('soru'); Tahta.ac(); if (!this.d) this.olc();
    $('.ust').outerHTML = `<header class="ust duzen-ust"><h1>Düzeni ayarla</h1><div class="secmeli" role="group" aria-label="Ekran">${Object.entries(this.gorunumler).map(([k, v]) => `<button data-is="dGorunum" data-g="${k}">${v}</button>`).join('')}</div><div class="araclar"><button class="dugme" data-is="dVarsayilan">Varsayılan düzen</button><button class="dugme" data-is="dVazgec">Vazgeç</button><button class="dugme ana" data-is="dKaydet">Düzeni kaydet</button></div></header>`;
    this.goster('soru'); bildir('Taşımak için ortasından, boyut için kenar ve köşelerinden sürükle.');
  },
  /* Başlangıç yerleri: varsayılan düzenin ekrandaki gerçek ölçüleri */
  olc() {
    this.d = null; const y = {};
    for (const g of ['liste', 'gorsel', 'soru']) {
      Tahta.y = this.ornek(g); Tahta.ciz(); const k = $('#duzlem').getBoundingClientRect();
      $$('#duzlem [data-blok]').forEach(b => { const r = b.getBoundingClientRect(); if (r.width) y[this.anahtar(b.dataset.blok)] = [(r.left - k.left) / k.width * 100, (r.top - k.top) / k.height * 100, r.width / k.width * 100, r.height / k.height * 100].map(x => +x.toFixed(2)); });
    }
    y.liste[3] = +(y.kumanda[1] - y.liste[1]).toFixed(2); this.d = y;
  },
  goster(g) {
    this.g = g; Tahta.y = this.ornek(g); Tahta.ciz(); $$('.duzen-ust [data-g]').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === g));
    $('.tutamaclar')?.remove(); const t = document.createElement('div'); t.className = 'tutamaclar';
    t.innerHTML = $$('#duzlem [data-blok]').filter(b => b.offsetWidth).map(b => `<div class="cerceve" data-b="${b.dataset.blok}" tabindex="0" aria-label="${this.ad[b.dataset.blok]}: ok tuşları taşır, Shift ile boyutlandırır"><span>${this.ad[b.dataset.blok]}</span>${['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'].map(y => `<i data-y="${y}"></i>`).join('')}</div>`).join('');
    $('#duzlem').append(t); this.cerceveler(); t.addEventListener('pointerdown', e => this.tut(e));
    t.addEventListener('keydown', e => { const y = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], c = e.target.closest('.cerceve'); if (!y || !c) return; e.preventDefault(); const k = this.anahtar(c.dataset.b); this.ayarla(k, this.d[k], e.shiftKey ? 'se' : '', ...y); });
  },
  cerceveler() { $$('.cerceve').forEach(c => { const v = this.d[this.anahtar(c.dataset.b)]; ['left', 'top', 'width', 'height'].forEach((y, i) => c.style[y] = v[i] + '%'); }); },
  ayarla(k, [x, y, w, h], yon, dx, dy) {
    const mw = 8, mh = 7; let sag = x + w, alt = y + h;
    if (!yon) { x = sinirla(x + dx, 0, 100 - w); y = sinirla(y + dy, 0, 100 - h); }
    else { if (yon.includes('w')) { x = sinirla(x + dx, 0, sag - mw); w = sag - x; } if (yon.includes('e')) w = sinirla(w + dx, mw, 100 - x); if (yon.includes('n')) { y = sinirla(y + dy, 0, alt - mh); h = alt - y; } if (yon.includes('s')) h = sinirla(h + dy, mh, 100 - y); }
    this.d[k] = [x, y, w, h].map(v => +v.toFixed(2)); this.degisti = true; this.cerceveler(); cancelAnimationFrame(this.f); this.f = requestAnimationFrame(() => Tahta.boy());
  },
  tut(e) {
    const c = e.target.closest('.cerceve'); if (!c) return; e.preventDefault(); c.focus(); $$('.cerceve').forEach(x => x.classList.toggle('secili', x === c));
    const k = this.anahtar(c.dataset.b), ilk = [...this.d[k]], yon = e.target.dataset.y || '', r = $('#duzlem').getBoundingClientRect(), X = e.clientX, Y = e.clientY;
    try { c.setPointerCapture(e.pointerId); } catch { }
    const kay = m => this.ayarla(k, ilk, yon, (m.clientX - X) / r.width * 100, (m.clientY - Y) / r.height * 100), bit = () => { c.removeEventListener('pointermove', kay); c.removeEventListener('pointerup', bit); c.removeEventListener('pointercancel', bit); };
    c.addEventListener('pointermove', kay); c.addEventListener('pointerup', bit); c.addEventListener('pointercancel', bit);
  },
  kapat(kaydet) { if (kaydet) Depo.ayarla({ duzen: this.degisti ? this.d : null }); this.acik = false; Tahta.y = this.asil; this.asil = null; Tahta.ac(); if (kaydet) bildir(this.degisti ? 'Düzen kaydedildi' : 'Varsayılan düzen kullanılıyor'); }
};
Object.assign(Eylem, {
  dGorunum: el => Duzen.goster(el.dataset.g), dKaydet: () => Duzen.kapat(true), dVazgec: () => Duzen.kapat(false),
  dVarsayilan() { yaziCarpan = 1; const g = Duzen.g; Duzen.olc(); Duzen.degisti = false; Duzen.goster(g); bildir('Varsayılan düzene dönüldü. Kalıcı olması için kaydet.'); }
});
