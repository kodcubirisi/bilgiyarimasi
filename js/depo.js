/* Kayıtlar: her şey bu tarayıcıda (localStorage) durur, her işlemde yazılır */
const Depo = {
  on: 'bilgiYarismasi5_',
  oku(k, v = null) { try { const s = localStorage.getItem(this.on + k); return s ? JSON.parse(s) : v; } catch { return v; } },
  yaz(k, v) {
    try { v == null ? localStorage.removeItem(this.on + k) : localStorage.setItem(this.on + k, JSON.stringify(v)); return true; }
    catch { bildir('Kaydedilemedi: tarayıcı hafızası dolu ya da kapalı. Panelden yedek indir, sonra eski sonuçları veya resimleri sil.'); return false; }
  },
  ayar: null,
  baslat() {
    this.ayar = Object.assign({ tema: 'iznik', ses: true, sifre: null, puanGizli: false, duzen: null, okul: 'Çavuşoğlu İsmail Yeşilyurt İmam Hatip Ortaokulu', adres: '', firebase: null }, this.oku('ayar', {}));
    if (!window.FIREBASE_AYAR && this.ayar.firebase) window.FIREBASE_AYAR = this.ayar.firebase;
    /* Önceki sürümün kendiliğinden eklediği, hiç değiştirilmemiş 5-A … 5-E listesi temizlenir */
    if (!this.oku('surum')) { siniflar.forEach(s => { const l = this.oku('subeler' + s, []); if (l.map(t => t.ad).join() === ['A', 'B', 'C', 'D', 'E'].map(h => `${s}-${h}`).join() || l.map(t => t.ad).join() === 'A Şubesi,B Şubesi,C Şubesi,D Şubesi,E Şubesi') this.yaz('subeler' + s, []); }); this.yaz('surum', 6); }
    siniflar.forEach(s => {
      if (!this.oku('sorular' + s)) this.yaz('sorular' + s, this.hazir(s));
      if (!this.oku('subeler' + s)) this.yaz('subeler' + s, []);
    });
  },
  hazir: s => (window.HAZIR_SORULAR[s] || []).map(([ders, metin, kabul, siklar, sure, yedek]) =>
    soruKur({ ders, metin, kabul, siklar, dogru: 0, sure, yedek: !!yedek, karistir: true })),
  ayarla(d) { Object.assign(this.ayar, d); this.yaz('ayar', this.ayar); },
  /* Varsayılan öğretmen şifresinin özeti. Panelden değiştirilebilir. */
  VARSAYILAN: 'f83f19de9663c2b6024f43c234ee796d6de92d152893d5bf6cb91743d2b9a3cf',
  sifreDogru(m) { return ozet(m) === (this.ayar.sifre || this.VARSAYILAN); },
  sorular: s => Depo.oku('sorular' + s, []),
  subeler: s => Depo.oku('subeler' + s, []),
  gecmis: () => Depo.oku('gecmis', []),
  gecmiseEkle(k) { const g = this.gecmis().filter(x => x.id !== k.id); g.unshift(k); this.yaz('gecmis', g.slice(0, 60)); },
  yedekAl() { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(this.on)) o[k.slice(this.on.length)] = localStorage.getItem(k); } return JSON.stringify({ tur: 'bilgi-yarismasi-yedek', tarih: Date.now(), veri: o, resimler: Object.fromEntries(Resim.m) }); },
  yedekYukle(m) {
    const y = JSON.parse(m); if (y.tur !== 'bilgi-yarismasi-yedek') throw new Error('Bu dosya bir yedek dosyası değil.');
    const izin = /^(ayar|gecmis|aktif|canli|surum|sorular[5-8]|subeler[5-8])$/;
    for (const [k, v] of Object.entries(y.veri)) if (izin.test(k)) { JSON.parse(v); localStorage.setItem(this.on + k, v); }
    return Promise.all(Object.entries(y.resimler || {}).filter(([k, v]) => /^r:\w+$/.test(k) && /^data:image\//.test(v)).map(([k, v]) => Resim.yaz(k, v)));
  }
};

const gyerKur = g => g && /^(sol|sag|ust|alt|yalniz)$/.test(g.k) ? { k: g.k, en: sinirla(+g.en || 42, 10, 100), boy: sinirla(+g.boy || 100, 10, 100), koru: g.koru !== false } : null;
/* Tek soru biçimi. Şıklıysa kabul listesinin ilk öğesi doğru şıktır. */
function soruKur(q) {
  let siklar = (q.siklar || []).map(x => String(x).trim()).filter(Boolean).slice(0, 4), dogru = q.dogru ?? -1;
  let kabul = (q.kabul || []).map(x => String(x).trim()).filter(Boolean);
  if (siklar.length >= 2) {
    if (q.karistir) {
      const d = siklar[dogru]; let h = 0; for (const c of q.metin) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      for (let i = siklar.length - 1; i > 0; i--) { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 374761393) >>> 0; const j = (h >>> 8) % (i + 1); [siklar[i], siklar[j]] = [siklar[j], siklar[i]]; } dogru = siklar.indexOf(d);
    }
    if (!kabul.length) kabul = [siklar[dogru]];
  } else { siklar = []; dogru = -1; }
  return { id: q.id || yeniId(), ders: String(q.ders || 'Genel').trim(), metin: String(q.metin).trim(), siklar, dogru, kabul, sure: sinirla(parseInt(q.sure) || 60, 5, 600), puan: sinirla(parseInt(q.puan) || 10, 1, 1000), yedek: !!q.yedek, resim: /^(data:image\/|r:)/.test(q.resim || '') ? q.resim : null, gyer: gyerKur(q.gyer), oran: q.oran > 0 ? +q.oran : null };
}
const cevapMetni = q => q.siklar.length ? q.siklar[q.dogru] : q.kabul[0];

function puanTablosu(sorular, satirlar) { /* sonuç kaydının ortak biçimi */
  return { sorular: sorular.map(q => ({ metin: duzMetin(q.metin) || '(Görselli soru)', ders: q.ders, cevap: duzMetin(cevapMetni(q)), puan: q.puan })), satirlar };
}

/* Görseller IndexedDB'de durur: localStorage'ın 5 MB sınırına takılmaz. Açılışta belleğe alınır. */
const Resim = {
  m: new Map(), db: null,
  async baslat(temizle) {
    try {
      this.db = await new Promise((c, r) => { const i = indexedDB.open('bilgiYarismasi', 1); i.onupgradeneeded = () => i.result.createObjectStore('resim'); i.onsuccess = () => c(i.result); i.onerror = () => r(i.error); });
      await new Promise((c, r) => { const i = this.db.transaction('resim').objectStore('resim').openCursor(); i.onsuccess = () => { const k = i.result; if (!k) return c(); this.m.set(k.key, k.value); k.continue(); }; i.onerror = () => r(i.error); });
      if (temizle) { const kul = Object.keys(localStorage).filter(k => k.startsWith(Depo.on)).map(k => localStorage[k]).join(); for (const k of [...this.m.keys()]) if (!kul.includes(k)) { this.m.delete(k); this.db.transaction('resim', 'readwrite').objectStore('resim').delete(k); } }
    } catch (e) { console.warn('Görsel deposu açılamadı', e); this.db = null; }
  },
  yaz(k, v) { this.m.set(k, v); return new Promise((c, r) => { const t = this.db.transaction('resim', 'readwrite'); t.objectStore('resim').put(v, k); t.oncomplete = c; t.onerror = t.onabort = () => r(t.error); }); },
  /* Kaydeder ve soruda duracak kısa adı döndürür. Depo yoksa görselin kendisi soruda kalır. */
  async koy(v) { if (!v || !v.startsWith('data:') || !this.db) return v; const k = 'r:' + yeniId(); await this.yaz(k, v); return k; },
  al(v) { return !v ? null : String(v).startsWith('r:') ? this.m.get(v) || null : /^data:image\//.test(v) ? v : null; }
};
