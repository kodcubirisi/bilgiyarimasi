/* Cihazlar arası bağlantı. Üç yol, tek arayüz:
   f = Firebase, p = hızlı bağlantı (PeerJS), y = aynı bilgisayarda deneme.
   Yarışmayı öğretmen ekranı yönetir; doğru cevap süre bitene kadar telefona gönderilmez. */
const Baglanti = {
  mod: () => window.FIREBASE_AYAR ? 'f' : 'p',
  ad: { f: 'Firebase', p: 'Hızlı bağlantı', y: 'Deneme (yalnız bu bilgisayar)' },
  sunucu(o) { return this['sunucu_' + o.mod](o); },
  istemci(o) { return this['istemci_' + o.mod](o); },
  gizli() { let g = Depo.oku('kimlik'); if (!g) { g = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); Depo.yaz('kimlik', g); } return g; },

  /* --- Firebase --- */
  async fb() {
    if (!this._fb) this._fb = (async () => {
      await betikYukle('kutuphane/firebase-app-compat.js');
      await Promise.all([betikYukle('kutuphane/firebase-auth-compat.js'), betikYukle('kutuphane/firebase-database-compat.js')]);
      firebase.initializeApp(window.FIREBASE_AYAR); window.FIREBASE_HAZIRLA?.();
      const uid = (await firebase.auth().signInAnonymously()).user.uid, db = firebase.database(); let fark = 0;
      db.ref('.info/serverTimeOffset').on('value', s => fark = s.val() || 0);
      return { uid, db, simdi: () => Date.now() + fark };
    })().catch(e => { this._fb = null; throw e; });
    return this._fb;
  },
  async sunucu_f({ kod, mesaj, hal }) {
    const { uid, db, simdi } = await this.fb(); db.goOnline(); const oda = db.ref('odalar/' + kod), onceki = {};
    try { await Promise.race([oda.child('sahip').set(uid), new Promise((_, r) => setTimeout(() => r(new Error('zaman aşımı')), 15000))]); } catch (e) { throw /permission/i.test(e.message + e.code) ? new Error('dolu') : e; }
    for (const e of Depo.oku('eskiOda', [])) if (e !== kod) for (const y of ['durum', 'gelen', 'ozel', 'sahip']) db.ref(`odalar/${e}/${y}`).remove().catch(() => { });
    Depo.yaz('eskiOda', null);
    const gelen = oda.child('gelen'), info = db.ref('.info/connected');
    const al = s => Object.entries(s.val() || {}).sort((a, b) => a[0] < b[0] ? 1 : -1).forEach(([t, v]) => { const a = s.key + t; if (onceki[a] !== v) { onceki[a] = v; try { mesaj(s.key, JSON.parse(v)); } catch (e) { console.warn(e); } } });
    gelen.on('child_added', al); gelen.on('child_changed', al); info.on('value', s => hal(!!s.val()));
    const hata = e => { console.warn(e); hal(false); };
    return {
      simdi, yayin: d => { oda.child('durum').set(JSON.stringify(d)).catch(hata); }, gonder: (k, m) => { oda.child('ozel/' + k).set(JSON.stringify({ ...m, r: Math.random() })).catch(hata); }, kop() { },
      async kapat() { gelen.off(); info.off(); for (const y of ['durum', 'gelen', 'ozel', 'sahip']) await oda.child(y).remove().catch(() => { }); }
    };
  },
  async istemci_f({ kod, durum, mesaj, hal, yok }) {
    const { uid, db, simdi } = await this.fb(); try { [localStorage, sessionStorage].forEach(d => d.removeItem('firebase:previous_websocket_failure')); } catch { } /* kısa süren önceki bağlantı yüzünden yavaş yola düşmesin */
    db.goOnline(); const oda = db.ref('odalar/' + kod), d = oda.child('durum'), z = oda.child('ozel/' + uid), info = db.ref('.info/connected');
    d.on('value', s => s.val() ? durum(JSON.parse(s.val())) : yok()); z.on('value', s => s.val() && mesaj(JSON.parse(s.val()))); info.on('value', s => hal(!!s.val()));
    return { simdi, gonder: m => { oda.child(`gelen/${uid}/${m.t}`).set(JSON.stringify({ ...m, r: Math.random() })).catch(console.warn); }, kapat() { d.off(); z.off(); info.off(); db.goOffline(); } }; /* bağlantı yeri boşalır */
  },

  /* --- Hızlı bağlantı --- */
  peer: (id) => { const a = window.PEER_AYAR || {}; return id ? new Peer(id, a) : new Peer(a); },
  async sunucu_p({ kod, mesaj, hal, devam }) {
    await betikYukle('kutuphane/peerjs.min.js');
    const baglar = new Map(); let son = null, kapandi = false, p;
    const kur = () => new Promise((c, r) => {
      p = this.peer('bilgi-yarismasi-tr-' + kod); let acildi = false;
      const sure = setTimeout(() => { if (!acildi) { p.destroy(); r(new Error('ag')); } }, 15000);
      p.on('open', () => { acildi = true; clearTimeout(sure); hal(true); c(); });
      p.on('disconnected', () => { if (kapandi || p.destroyed || !acildi) return; hal(false); setTimeout(() => { if (!kapandi && !p.destroyed) p.reconnect(); }, 2000); });
      p.on('error', e => { if (!acildi) { clearTimeout(sure); p.destroy(); r(new Error(e.type === 'unavailable-id' ? 'dolu' : 'ag')); } else console.warn(e.type); });
      p.on('connection', b => {
        const k = String(b.metadata?.gizli || '').slice(0, 64); if (!/^[0-9a-f]{32}$/.test(k)) return b.close();
        b.on('open', () => { const e = baglar.get(k); if (e && e !== b) e.close(); baglar.set(k, b); if (son) b.send({ d: son, an: Date.now() }); });
        b.on('data', v => { if (v === 'ping') return b.send('pong'); if (v && typeof v === 'object' && JSON.stringify(v).length < 400) mesaj(k, v); });
        b.on('close', () => { if (baglar.get(k) === b) baglar.delete(k); });
      });
    });
    for (let i = 0; ; i++) { try { await kur(); break; } catch (e) { if (!devam || e.message !== 'dolu' || i > 14) throw e; await new Promise(c => setTimeout(c, 4000)); } }
    const at = (b, v) => { try { if (b?.open) b.send(v); } catch (e) { console.warn(e); } };
    return { simdi: Date.now, yayin(d) { son = d; const an = Date.now(); baglar.forEach(b => at(b, { d, an })); }, gonder: (k, m) => at(baglar.get(k), { m, an: Date.now() }), kop: k => setTimeout(() => baglar.get(k)?.close(), 300), async kapat() { kapandi = true; await new Promise(c => setTimeout(c, 400)); p.destroy(); } };
  },
  async istemci_p({ kod, durum, mesaj, hal, yok }) {
    await betikYukle('kutuphane/peerjs.min.js');
    let p, b, fark = 0, kapandi = false, son = 0, z, gorundu = false; const gizli = this.gizli();
    const yeniden = () => { if (kapandi || z) return; hal(false); z = setTimeout(() => { z = null; kur(); }, 2000); };
    const kur = () => {
      if (kapandi) return; p?.destroy(); const q = p = this.peer(); son = Date.now();
      q.on('open', () => {
        const c = b = q.connect('bilgi-yarismasi-tr-' + kod, { reliable: true, metadata: { gizli } });
        c.on('open', () => { son = Date.now(); gorundu = true; hal(true); });
        c.on('data', v => { if (q !== p) return; son = Date.now(); if (v === 'pong') return; if (v.an) fark = v.an - Date.now(); if (v.d) durum(v.d); if (v.m) mesaj(v.m); });
        c.on('close', () => q === p && yeniden());
      });
      q.on('error', e => { if (q !== p) return; if (e.type === 'peer-unavailable' && !gorundu) yok(); yeniden(); });
      q.on('disconnected', () => { if (q === p && !b?.open) yeniden(); });
    };
    const nabiz = setInterval(() => { if (b?.open) b.send('ping'); if (Date.now() - son > 14000 && !z) { son = Date.now(); yeniden(); } }, 4000);
    kur();
    return { simdi: () => Date.now() + fark, gonder: m => { if (b?.open) b.send(m); }, kapat() { kapandi = true; clearInterval(nabiz); clearTimeout(z); p?.destroy(); } };
  },

  /* --- Deneme: aynı tarayıcıda sekmeler arası --- */
  async sunucu_y({ kod, mesaj, hal }) {
    const k = new BroadcastChannel('by-' + kod); let son = null;
    k.onmessage = ({ data: v }) => { if (v.kime !== 's') return; if (v.sor) return k.postMessage({ kime: v.kim, d: son, var: 1 }); mesaj(v.kim, v.m); };
    hal(true); return { simdi: Date.now, yayin(d) { son = d; k.postMessage({ kime: '*', d }); }, gonder: (kime, m) => k.postMessage({ kime, m }), kop() { }, async kapat() { k.close(); } };
  },
  async istemci_y({ kod, durum, mesaj, hal, yok }) {
    const k = new BroadcastChannel('by-' + kod), ben = sessionStorage.byDeneme = sessionStorage.byDeneme || yeniId(); let buldu = false;
    k.onmessage = ({ data: v }) => { if (v.kime !== '*' && v.kime !== ben) return; buldu = true; if (v.d) durum(v.d); if (v.m) mesaj(v.m); };
    const sor = () => k.postMessage({ kime: 's', kim: ben, sor: 1 }); sor(); hal(true); const z = setInterval(() => { if (!buldu) { yok(); sor(); } }, 1500);
    return { simdi: Date.now, gonder: m => k.postMessage({ kime: 's', kim: ben, m }), kapat() { clearInterval(z); k.close(); } };
  },
  denemeVarMi: kod => new Promise(c => { const k = new BroadcastChannel('by-' + kod), t = setTimeout(() => { k.close(); c(false); }, 350); k.onmessage = () => { clearTimeout(t); k.close(); c(true); }; k.postMessage({ kime: 's', kim: 'yokla', sor: 1 }); })
};
