/* Soru görselinin yeri ve boyutu. gyer yoksa uygulama görselin şekline göre kendisi seçer.
   k: konum (sol, sag, ust, alt)  en, boy: soru alanının yüzdesi  koru: görselin oranı bozulmasın */
const GORSEL_KONUM = { sol: 'Solda', sag: 'Sağda', ust: 'Üstte', alt: 'Altta' };
const Gorsel = {
  oto(q) {
    const o = q.oran || 1.4, uzun = duzMetin(q.metin).length > 170;
    if (!q.metin) return { k: 'yalniz', en: 100, boy: 100, koru: true };
    if (o > 2.1) return { k: 'ust', en: 100, boy: uzun ? 45 : 55, koru: true };
    return { k: 'sol', en: o < .85 ? 30 : uzun ? 36 : 42, boy: 100, koru: true };
  },
  yer(q) { if (!q.gyer) return this.oto(q); return q.metin ? (GORSEL_KONUM[q.gyer.k] ? q.gyer : { ...q.gyer, k: 'sol' }) : { ...q.gyer, k: 'yalniz' }; },
  /* Soru kutusunun HTML'i: tahta, canlı ekran ve önizleme aynı işlevi kullanır */
  bloklar(q, { resim, siklar, cv, ust, acik = true, ek = () => '' }) {
    return `<div class="blok-soru" data-blok="soru"><p class="soru-ust">${ust}</p><div class="soru-kutu"><div><p class="soru-metin ${acik ? '' : 'perde'}">${acik ? metinYaz(q.metin) : 'Hazır mısınız?'}</p></div></div></div>
      ${resim ? `<div class="blok-gorsel" data-blok="gorsel"><img src="${esc(resim)}" alt="Soru görseli" draggable="false"></div>` : ''}
      ${acik && siklar ? `<div class="blok-sik" data-blok="siklar"><ol class="siklar">${q.siklar.map((s, i) => `<li class="${cv ? (i === q.dogru ? 'dogru' : 'sonuk') : ''}"><b>${'ABCD'[i]}</b><span>${metinYaz(s)}</span>${ek(i)}</li>`).join('')}</ol></div>` : cv ? `<div class="blok-sik" data-blok="siklar"><p class="cevap-kutu">${ikon('tik')}<span>${metinYaz(cevapMetni(q))}</span></p></div>` : ''}`;
  },
  yerlestir(kutu, q, resim, bitti) {
    kutu.classList.toggle('resimli', !!resim); if (!resim) { delete kutu.dataset.k; return; }
    const y = this.yer(q), yan = y.k === 'sol' || y.k === 'sag'; kutu.dataset.k = y.k;
    const p = (a, v) => kutu.style.setProperty(a, v);
    p('--gc', y.k === 'sol' ? `minmax(0,${y.en}fr) minmax(0,${100 - y.en}fr)` : y.k === 'sag' ? `minmax(0,${100 - y.en}fr) minmax(0,${y.en}fr)` : 'minmax(0,1fr)');
    p('--gr', y.k === 'ust' ? `minmax(0,${y.boy}fr) minmax(0,${100 - y.boy}fr) auto` : y.k === 'alt' ? `minmax(0,${100 - y.boy}fr) minmax(0,${y.boy}fr) auto` : y.k === 'yalniz' ? 'auto minmax(0,1fr) auto' : 'minmax(0,1fr) auto');
    p('--gw', yan ? '100%' : y.en + '%'); p('--gh', yan || y.k === 'yalniz' ? y.boy + '%' : '100%'); p('--gf', y.koru === false ? 'fill' : 'contain');
    const i = $('.blok-gorsel img', kutu); if (i && !q.oran) { const o = () => { if (!i.naturalWidth) return; q.oran = +(i.naturalWidth / i.naturalHeight).toFixed(3); this.yerlestir(kutu, q, resim); bitti?.(); }; i.complete && i.naturalWidth ? o() : i.addEventListener('load', o, { once: true }); }
  },
  /* Elle ayarlanmış tahta düzeninde soru + görsel alanını bu sorunun ayarına göre böler */
  bol([x, y, w, h], g) {
    const e = g.en / 100, b = g.boy / 100, a = 1.5, gw = w * e, gh = h * b;
    if (g.k === 'sol' || g.k === 'sag') { const gy = y + (h - gh) / 2, s = [x, y, w - gw - a, h], r = [x, gy, gw, gh]; if (g.k === 'sol') s[0] = x + gw + a; else r[0] = x + w - gw; return [r, s]; }
    if (g.k === 'yalniz') { const u = Math.min(9, h / 4), H = h - u; return [[x + (w - gw) / 2, y + u + (H - H * b) / 2, gw, H * b], [x, y, w, u]]; }
    const gx = x + (w - gw) / 2; return g.k === 'ust' ? [[gx, y, gw, gh], [x, y + gh + a, w, h - gh - a]] : [[gx, y + h - gh, gw, gh], [x, y, w, h - gh - a]];
  },

  /* Ayar paneli: canlı önizleme + konum, en, boy. oku() → o anki soru */
  ayar(kap, oku, degis) {
    kap.innerHTML = `<div class="ga-ust"><b>Tahtada görünüm</b><span class="ince" id="gaDurum"></span></div>
      <div class="ga-on"><div class="ga-sahne"><div class="sahne-soru blokli"></div></div><div class="ga-kutu">${['nw', 'ne', 'sw', 'se'].map(x => `<i data-y="${x}"></i>`).join('')}</div></div>
      <p class="ince">Görseli sürükleyerek yerini, köşelerinden çekerek boyutunu değiştir.</p>
      <div class="secmeli ga-konum" role="group" aria-label="Görselin yeri"><button type="button" data-k="oto">Otomatik</button>${Object.entries(GORSEL_KONUM).map(([k, v]) => `<button type="button" data-k="${k}">${v}</button>`).join('')}</div>
      <div class="ga-ayar">${[['en', 'En'], ['boy', 'Boy']].map(([k, v]) => `<label><span>${v}</span><input type="range" min="10" max="100" data-r="${k}" aria-label="${v} yüzde"><span class="ga-say"><input type="number" min="10" max="100" data-n="${k}" aria-label="${v} yüzde"> %</span></label>`).join('')}</div>
      <label class="onay"><input type="checkbox" id="gaKoru">Görselin oranını koru <span class="ince">(kapatırsan en ve boya göre esner)</span></label>`;
    const sahne = $('.ga-sahne', kap), kutu = $('.sahne-soru', kap), on = $('.ga-on', kap), cer = $('.ga-kutu', kap); let q;
    const uygula = g => { q.gyer = g; degis(g); ciz(); }, simdi = () => ({ ...this.yer(q), k: this.yer(q).k });
    const sinir = g => ({ ...g, en: Math.round(sinirla(g.en, 10, g.k === 'sol' || g.k === 'sag' ? 85 : 100)), boy: Math.round(sinirla(g.boy, 10, g.k === 'ust' || g.k === 'alt' ? 85 : 100)) });
    const ciz = () => {
      q = oku(); if (!q.resimVeri) return; const y = this.yer(q);
      kutu.innerHTML = this.bloklar(q, { resim: q.resimVeri, siklar: q.siklar.length, cv: false, ust: `<b>Soru</b><span>${esc(q.ders)}</span>` }); this.yerlestir(kutu, q, q.resimVeri, ciz);
      const olcek = on.clientWidth / 1010; sahne.style.transform = `scale(${olcek})`; on.style.height = 470 * olcek + 'px'; if (q.metin) sigdir($('.soru-metin', kutu));
      const a = $('.blok-gorsel img', kutu).getBoundingClientRect(), b = on.getBoundingClientRect(); Object.assign(cer.style, { left: a.left - b.left + 'px', top: a.top - b.top + 'px', width: a.width + 'px', height: a.height + 'px' });
      $$('[data-k]', kap).forEach(d => { if (d.tagName === 'BUTTON') { d.setAttribute('aria-pressed', d.dataset.k === (q.gyer ? y.k : 'oto')); d.disabled = !q.metin && d.dataset.k !== 'oto'; } });
      for (const k of ['en', 'boy']) { $(`[data-r=${k}]`, kap).value = y[k]; if (document.activeElement !== $(`[data-n=${k}]`, kap)) $(`[data-n=${k}]`, kap).value = y[k]; }
      $('#gaKoru', kap).checked = y.koru !== false; $('#gaDurum', kap).textContent = q.gyer ? 'Kendi ayarın' : 'Otomatik ayar';
    };
    $$('button[data-k]', kap).forEach(b => b.onclick = () => { if (b.dataset.k === 'oto') return uygula(null); const g = simdi(), e = (g.k === 'ust' || g.k === 'alt') !== (b.dataset.k === 'ust' || b.dataset.k === 'alt'); uygula(sinir({ ...g, k: b.dataset.k, ...(e ? (b.dataset.k === 'ust' || b.dataset.k === 'alt' ? { en: 100, boy: 50 } : { en: 42, boy: 100 }) : {}) })); });
    $$('[data-r],[data-n]', kap).forEach(i => i.oninput = () => { const v = +i.value; if (v >= 10 && v <= 100) uygula(sinir({ ...simdi(), [i.dataset.r || i.dataset.n]: v })); });
    $('#gaKoru', kap).onchange = e => uygula({ ...simdi(), koru: e.target.checked });
    cer.addEventListener('pointerdown', e => {
      e.preventDefault(); try { cer.setPointerCapture(e.pointerId); } catch { } const boyut = e.target.dataset.y, X = e.clientX, Y = e.clientY;
      const alan = () => { const r = kutu.getBoundingClientRect(), s = $('.blok-sik', kutu)?.getBoundingClientRect(), u = q.metin ? r.top : $('.blok-gorsel', kutu).getBoundingClientRect().top, alt = s ? s.top : r.bottom; return { x: r.left, y: u, w: r.width, h: alt - u }; };
      const kay = m => {
        if (!boyut) { cer.style.transform = `translate(${m.clientX - X}px,${m.clientY - Y}px)`; return; }
        const a = alan(), g = simdi(), mx = (m.clientX - a.x) / a.w, my = (m.clientY - a.y) / a.h, orta = v => Math.abs(v - .5) * 200;
        g.en = g.k === 'sol' ? mx * 100 : g.k === 'sag' ? (1 - mx) * 100 : orta(mx); g.boy = g.k === 'ust' ? my * 100 : g.k === 'alt' ? (1 - my) * 100 : orta(my); uygula(sinir(g));
      }, bit = m => {
        cer.removeEventListener('pointermove', kay); cer.removeEventListener('pointerup', bit); cer.removeEventListener('pointercancel', bit); cer.style.transform = '';
        if (boyut || !q.metin || Math.hypot(m.clientX - X, m.clientY - Y) < 25) return; const a = alan(), dx = (m.clientX - a.x) / a.w - .5, dy = (m.clientY - a.y) / a.h - .5, k = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'sol' : 'sag') : dy < 0 ? 'ust' : 'alt'; if (k !== simdi().k) $(`button[data-k=${k}]`, kap).click();
      };
      cer.addEventListener('pointermove', kay); cer.addEventListener('pointerup', bit); cer.addEventListener('pointercancel', bit);
    });
    q = oku(); requestAnimationFrame(ciz); document.fonts?.ready.then(ciz); return { ciz };
  },
  /* Yarışma sırasında, açık soru için */
  tahtadan() {
    const y = Tahta.y, q = Tahta.soru(), v = Tahta.resim(q); if (!v) return; Tahta.dur(); Tahta.dugmeler(); let g = q.gyer || null; const t = { ...q, resimVeri: v };
    const d = pencere('Görseli ayarla', '<div id="gaK"></div><div class="dugmeler"><button class="dugme" data-kapat>Vazgeç</button><button class="dugme ana" id="gaT">Kaydet</button></div>', 'genis');
    this.ayar($('#gaK', d), () => t, x => { g = x; t.gyer = x; });
    $('#gaT', d).onclick = () => { q.gyer = g; Tahta.kaydet(); const l = Depo.sorular(y.sinif), b = l.find(x => x.id === q.id); if (b) { b.gyer = g; b.oran = q.oran || b.oran; Depo.yaz('sorular' + y.sinif, l); } d.close(); Tahta.ciz(); bildir('Görsel ayarı kaydedildi'); };
  }
};
Eylem.tGorsel = () => Gorsel.tahtadan();

function resimKucult(kaynak, en = 1400, kalite = .82) {
  return new Promise((c, r) => { const i = new Image(), u = typeof kaynak === 'string' ? kaynak : URL.createObjectURL(kaynak); i.onerror = r; i.onload = () => { const o = Math.min(1, en / Math.max(i.width, i.height)), k = document.createElement('canvas'); k.width = Math.round(i.width * o); k.height = Math.round(i.height * o); const x = k.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, k.width, k.height); x.drawImage(i, 0, 0, k.width, k.height); if (u !== kaynak) URL.revokeObjectURL(u); c(k.toDataURL('image/jpeg', kalite)); }; i.src = u; });
}
