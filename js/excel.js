/* Excel (.xlsx), CSV ve eski uygulamanın JSON dosyalarını okur; Excel yazar. İnternet gerekmez. */
const Excel = {
  oku(bayt) {
    const z = fflate.unzipSync(bayt, { filter: f => /\.(xml|rels)$/.test(f.name) && f.originalSize < 6e7 }), m = a => z[a] ? fflate.strFromU8(z[a]) : '';
    const x = s => new DOMParser().parseFromString(s, 'application/xml'), et = (k, a) => [...k.getElementsByTagNameNS('*', a)];
    const kitap = x(m('xl/workbook.xml')), ilk = et(kitap, 'sheet')[0];
    if (!ilk) throw new Error('Bu dosya bir Excel çalışma kitabı değil.');
    const rid = ilk.getAttribute('r:id') || ilk.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const bag = et(x(m('xl/_rels/workbook.xml.rels')), 'Relationship').find(r => r.getAttribute('Id') === rid);
    let yol = bag ? bag.getAttribute('Target') : 'worksheets/sheet1.xml'; yol = yol[0] === '/' ? yol.slice(1) : 'xl/' + yol;
    const yazi = si => et(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
    const ortak = m('xl/sharedStrings.xml') ? et(x(m('xl/sharedStrings.xml')), 'si').map(yazi) : [];
    return et(x(m(yol)), 'row').map(r => {
      const s = []; let i = 0;
      et(r, 'c').forEach(c => {
        const h = (c.getAttribute('r') || '').match(/^[A-Z]+/); if (h) i = [...h[0]].reduce((a, b) => a * 26 + b.charCodeAt(0) - 64, 0) - 1;
        const t = c.getAttribute('t'), v = et(c, 'v')[0]?.textContent ?? '';
        s[i++] = t === 's' ? ortak[+v] ?? '' : t === 'inlineStr' ? yazi(c) : t === 'b' ? (v === '1' ? 'evet' : '') : t === 'e' ? '' : t === 'str' || v === '' ? v : String(+(+v).toPrecision(12)).replace('.', ',');
      });
      return Array.from(s, v => (v ?? '').trim());
    });
  },
  csv(m) {
    m = m.replace(/^\uFEFF/, ''); const ilk = m.split('\n')[0], a = ['\t', ';', ','].sort((p, q) => ilk.split(q).length - ilk.split(p).length)[0];
    const s = [[]]; let h = '', t = false;
    for (let i = 0; i < m.length; i++) {
      const c = m[i];
      if (t) { if (c === '"') { if (m[i + 1] === '"') { h += c; i++; } else t = false; } else h += c; }
      else if (c === '"') t = true; else if (c === a) { s[s.length - 1].push(h.trim()); h = ''; }
      else if (c === '\n') { s[s.length - 1].push(h.trim()); h = ''; s.push([]); } else if (c !== '\r') h += c;
    }
    s[s.length - 1].push(h.trim()); return s;
  },
  sutunlar: { ders: ['ders', 'bolum', 'konu', 'bolum adi'], metin: ['soru', 'soru metni'], a: ['a', 'a sikki', 'sik a'], b: ['b', 'b sikki', 'sik b'], c: ['c', 'c sikki', 'sik c'], d: ['d', 'd sikki', 'sik d'], cevap: ['dogru cevap', 'cevap', 'dogru'], sure: ['sure', 'sure saniye', 'saniye'], puan: ['puan'], yedek: ['yedek', 'yedek mi'] },
  soruyaCevir(satirlar) {
    const hatalar = [], sorular = []; let b = -1, y = {};
    for (let i = 0; i < Math.min(10, satirlar.length) && b < 0; i++) {
      const s = satirlar[i].map(sadelestir), k = {};
      for (const [ad, l] of Object.entries(this.sutunlar)) { const n = s.findIndex(h => l.includes(h)); if (n >= 0) k[ad] = n; }
      if (k.metin != null && k.cevap != null) { b = i; y = k; }
    }
    if (b < 0) throw new Error('“Soru” ve “Doğru cevap” başlıkları bulunamadı. Şablonu indirip sorularını onun içine yaz.');
    satirlar.slice(b + 1).forEach((r, n) => {
      const al = k => y[k] == null ? '' : (r[y[k]] || ''), no = b + n + 2;
      if (!r.some(Boolean)) return;
      const metin = al('metin'), cevap = al('cevap'), hs = ['a', 'b', 'c', 'd'].map(al), siklar = hs.filter(Boolean);
      if (!metin) return hatalar.push(`${no}. satır: soru metni boş`);
      if (!cevap) return hatalar.push(`${no}. satır: doğru cevap boş`);
      let dogru = -1, kabul = [];
      if (siklar.length >= 2) {
        const es = siklar.findIndex(s => sadelestir(s) === sadelestir(cevap)), hi = 'abcd'.indexOf(cevap.replace(/[).\s]/g, '').toLowerCase());
        const secilen = es >= 0 ? siklar[es] : hi >= 0 && cevap.replace(/[).\s]/g, '').length === 1 ? hs[hi] : '';
        dogru = siklar.indexOf(secilen); if (!secilen || dogru < 0) return hatalar.push(`${no}. satır: doğru cevap “${cevap}” şıklarda yok`);
      } else kabul = cevap.split(';');
      sorular.push(soruKur({ ders: al('ders'), metin, siklar, dogru, kabul, sure: al('sure'), puan: al('puan'), yedek: /^(evet|e|x|1|yedek)$/i.test(al('yedek')) }));
    });
    return { sorular, hatalar };
  },
  /* Eski uygulamanın dosyası: yan yana iki liste olsa da ikisini de alır */
  eskiJson(m) {
    const parcalar = []; let der = 0, bas = -1, t = false;
    for (let i = 0; i < m.length; i++) { const c = m[i]; if (t) { if (c === '\\') i++; else if (c === '"') t = false; continue; } if (c === '"') t = true; else if (c === '[' || c === '{') { if (!der++) bas = i; } else if ((c === ']' || c === '}') && !--der) parcalar.push(JSON.parse(m.slice(bas, i + 1))); }
    const l = parcalar.flat().filter(q => q && (q.text || q.metin)), hatalar = [];
    if (!l.length) throw new Error('Dosyada soru bulunamadı.');
    const sorular = []; l.forEach((q, i) => {
      const kabul = q.correctAnswerTexts || q.kabul || [], metin = q.text || q.metin;
      if (!kabul.length) return hatalar.push(`${i + 1}. soru: doğru cevap yok`);
      const ham = String(q.section || q.ders || 'Genel');
      sorular.push(soruKur({ ders: ham.replace(/^.*Konu\s+/i, '').replace(/\(Yedek\)/i, ''), metin, kabul, siklar: q.siklar, dogru: q.dogru, sure: q.timeLimit || q.sure, puan: q.puan, yedek: q.yedek || /yedek/i.test(ham), resim: q.image || q.resim }));
    });
    return { sorular, hatalar };
  },
  async dosyadan(f) {
    if (f.size > 2e7) throw new Error('Dosya çok büyük (en fazla 20 MB).');
    const u = new Uint8Array(await f.arrayBuffer()), ad = f.name.toLowerCase();
    if (u[0] === 0x50 && u[1] === 0x4B) return this.soruyaCevir(this.oku(u));
    if (u[0] === 0xD0 && u[1] === 0xCF) throw new Error('Bu eski bir .xls dosyası. Excel’de “Farklı kaydet” ile .xlsx olarak kaydedip tekrar yükle.');
    let m; try { m = new TextDecoder('utf-8', { fatal: true }).decode(u); } catch { m = new TextDecoder('windows-1254').decode(u); }
    return ad.endsWith('.json') ? this.eskiJson(m) : this.soruyaCevir(this.csv(m));
  },
  yaz(ad, sayfalar) {
    const e = s => esc(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ''), h = n => { let s = ''; for (n++; n; n = (n - 1) / 26 | 0) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
    const B = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/', S = M + 'spreadsheetml/2006/main', R = M + 'officeDocument/2006/relationships', d = {};
    d['[Content_Types].xml'] = `${B}<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sayfalar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
    d['_rels/.rels'] = `${B}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
    d['xl/workbook.xml'] = `${B}<workbook xmlns="${S}" xmlns:r="${R}"><sheets>${sayfalar.map((s, i) => `<sheet name="${e(s.ad)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`;
    d['xl/_rels/workbook.xml.rels'] = `${B}<Relationships xmlns="${M}package/2006/relationships">${sayfalar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId99" Type="${R}/styles" Target="styles.xml"/></Relationships>`;
    d['xl/styles.xml'] = `${B}<styleSheet xmlns="${S}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1B3FA0"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0"/><xf numFmtId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="49" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>`;
    sayfalar.forEach((s, i) => {
      d[`xl/worksheets/sheet${i + 1}.xml`] = `${B}<worksheet xmlns="${S}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.gen.map((g, k) => `<col min="${k + 1}" max="${k + 1}" width="${g}" customWidth="1" style="2"/>`).join('')}</cols><sheetData>${s.satirlar.map((r, y) => `<row r="${y + 1}">${r.map((v, k) => v === '' || v == null ? '' : typeof v === 'number' ? `<c r="${h(k)}${y + 1}"><v>${v}</v></c>` : `<c r="${h(k)}${y + 1}" t="inlineStr" s="${y ? 2 : 1}"><is><t xml:space="preserve">${e(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
    });
    const veri = {}; for (const k in d) veri[k] = fflate.strToU8(d[k]);
    indir(ad, fflate.zipSync(veri), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  },
  BASLIK: ['Ders', 'Soru', 'A', 'B', 'C', 'D', 'Doğru cevap', 'Süre', 'Puan', 'Yedek'], GEN: [18, 60, 20, 20, 20, 20, 24, 8, 8, 8],
  sablon() {
    this.yaz('soru-sablonu.xlsx', [{ ad: 'Sorular', gen: this.GEN, satirlar: [this.BASLIK, ['Fen Bilimleri', 'Güneş sistemindeki en büyük gezegen hangisidir?', 'Mars', 'Jüpiter', 'Venüs', 'Satürn', 'B', 30, 10, ''], ['Matematik', '1/2 + 0,3 işleminin sonucu kaçtır?', '', '', '', '', '0,8; 4/5', 60, 20, ''], ['Türkçe', '“Kalem” sözcüğü isimdir.', 'Doğru', 'Yanlış', '', '', 'A', 20, 10, 'Evet']] },
    { ad: 'Açıklama', gen: [22, 90], satirlar: [['Sütun', 'Nasıl doldurulur'], ['Soru', 'Zorunlu.'], ['A, B, C, D', 'Şıklı soru için en az iki şık yaz. Yazmalı soru için dördünü de boş bırak.'], ['Doğru cevap', 'Şıklı soruda harf (A, B, C, D) ya da şıkkın kendisi. Yazmalı soruda birden çok cevap kabul edilecekse noktalı virgülle ayır: 0,8; 4/5'], ['Matematik', 'Formülü \\( ve \\) arasına yaz: \\(\\frac{1}{2}\\) kesir, \\(\\sqrt{16}\\) karekök, \\(2^{3}\\) üs. Kolayı: soruyu yükleyip uygulamada Düzenle ile eklemek.'], ['Görsel', 'Excel ile yüklenmez, uygulamada soruyu düzenleyerek eklenir.'], ['Süre', 'Saniye. Boşsa 60.'], ['Puan', 'Boşsa 10.'], ['Yedek', 'Yedek soruysa Evet yaz.'], ['Örnekler', 'İlk sayfadaki üç örnek satırı silip kendi sorularını yaz.']] }]);
  },
  sorulariYaz(s, l) { this.yaz(`sorular-${s}-sinif-${tarihDosya()}.xlsx`, [{ ad: 'Sorular', gen: this.GEN, satirlar: [this.BASLIK, ...l.map(q => [q.ders, q.metin, ...[0, 1, 2, 3].map(i => q.siklar[i] || ''), q.siklar.length ? 'ABCD'[q.dogru] : q.kabul.join('; '), q.sure, q.puan, q.yedek ? 'Evet' : ''])] }]); },
  sonucYaz(k) {
    const t = k.tablo;
    const tel = k.telefon, sn = ms => Math.round(ms / 100) / 10, ek = !tel ? [] : [
      { ad: 'Telefon sıralaması', gen: [8, 28, 10, 10, 24], satirlar: [['Sıra', 'Ad', 'Doğru', 'Yanlış', 'Doğruların süresi (sn)'], ...tel.siralama.map(o => [o.sira, o.ad, o.dogru, o.yanlis, sn(o.ms)])] },
      { ad: 'Telefon soru soru', gen: [26, ...t.sorular.map(() => 17)], satirlar: [['Ad', ...t.sorular.map((_, i) => `Soru ${i + 1}`)], ...tel.satirlar.map(s => [s.ad, ...s.h.map(h => h ? `${h[0] === 'D' ? 'Doğru' : 'Yanlış'}, ${h.slice(2)} sn` : '-')])] }];
    this.yaz(`sonuc-${k.sinif}-sinif-${tarihDosya()}.xlsx`, [
      { ad: 'Sıralama', gen: [8, 30, 12, 10, 10], satirlar: [['Sıra', 'Ad', 'Puan', 'Doğru', 'Yanlış'], ...k.siralama.map(o => [o.sira, o.ad, o.puan, o.dogru, o.yanlis])] },
      { ad: 'Soru soru', gen: [6, 50, 24, ...t.satirlar.map(() => 14)], satirlar: [['No', 'Soru', 'Doğru cevap', ...t.satirlar.map(s => s.ad)], ...t.sorular.map((q, i) => [i + 1, q.metin, q.cevap, ...t.satirlar.map(s => s.h[i] || '-')])] }, ...ek]);
  }
};
