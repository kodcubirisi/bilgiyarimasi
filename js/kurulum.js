/* Karekod kurulumu: GitHub ve Firebase adımları, ayarı okuma, sınama, dosya üretme */
const FIREBASE_KURALLAR = "{\n  \"rules\": {\n    \".read\": false,\n    \".write\": false,\n    \"odalar\": {\n      \"$kod\": {\n        \"sahip\": {\n          \".read\": \"auth != null\",\n          \".write\": \"auth != null && (!data.exists() || data.val() === auth.uid)\",\n          \".validate\": \"newData.val() === auth.uid && $kod.matches(/^[0-9]{6}$/)\"\n        },\n        \"durum\": {\n          \".read\": \"auth != null\",\n          \".write\": \"auth != null && root.child('odalar/' + $kod + '/sahip').val() === auth.uid\",\n          \".validate\": \"newData.isString() && newData.val().length < 900000\"\n        },\n        \"gelen\": {\n          \".read\": \"auth != null && root.child('odalar/' + $kod + '/sahip').val() === auth.uid\",\n          \".write\": \"auth != null && root.child('odalar/' + $kod + '/sahip').val() === auth.uid\",\n          \"$uid\": {\n            \"$tur\": {\n              \".write\": \"auth != null && $uid === auth.uid && root.child('odalar/' + $kod + '/sahip').exists()\",\n              \".validate\": \"newData.isString() && newData.val().length < 400 && ($tur === 'katil' || $tur === 'cevap')\"\n            }\n          }\n        },\n        \"ozel\": {\n          \".write\": \"auth != null && root.child('odalar/' + $kod + '/sahip').val() === auth.uid\",\n          \"$uid\": {\n            \".read\": \"auth != null && $uid === auth.uid\",\n            \".validate\": \"newData.isString() && newData.val().length < 2000\"\n          }\n        }\n      }\n    }\n  }\n}\n";
const adresDuzelt = v => { v = String(v || '').trim().split(/[#?]/)[0].replace(/index\.html$/, ''); if (/^[\w-]+\.github\.io/.test(v)) v = 'https://' + v; if (!/^https:\/\/[^\s/]+\.[^\s/]+/.test(v)) return ''; return v.endsWith('/') ? v : v + '/'; };
const Kurulum = {
  anahtarlar: ['apiKey', 'authDomain', 'databaseURL', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'],
  coz(m) { const a = {}; for (const k of this.anahtarlar) { const e = new RegExp(k + '["\']?\\s*:\\s*["\']([^"\']+)["\']').exec(m); if (e) a[k] = e[1].trim(); } return a; },
  dbDuzelt(v) { v = String(v || '').trim().replace(/\/+$/, ''); if (v && !/^https?:/.test(v)) v = 'https://' + v; const m = /^(https:\/\/[\w-]+(?:\.[\w-]+)?\.(?:firebasedatabase\.app|firebaseio\.com))/.exec(v); return m ? m[1] : /^http:\/\/127\.0\.0\.1/.test(v) ? v : ''; },
  dosya: a => `/* Karekodla canlı yarışmanın Firebase ayarı. Bu değerler gizli değildir, güvenliği Firebase kuralları sağlar. */\nwindow.FIREBASE_AYAR = ${JSON.stringify(a, null, 2)};\n`,
  /* Her aşamayı ayrı dener, neresi eksikse onu söyler */
  async sina(a, yaz) {
    const sureli = (p, m) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error(m)), 12000))]);
    await betikYukle('kutuphane/firebase-app-compat.js'); await Promise.all([betikYukle('kutuphane/firebase-auth-compat.js'), betikYukle('kutuphane/firebase-database-compat.js')]);
    const app = firebase.initializeApp(a, 'sina' + yeniId()); let uid;
    try {
      try { uid = (await sureli(app.auth().signInAnonymously(), 'zaman')).user.uid; } catch (e) {
        const k = String(e.code || e.message);
        throw new Error(/api-key|invalid-api/i.test(k) ? '9. adım: apiKey yanlış. Ayarı Firebase’den yeniden kopyala.' : /configuration-not-found|operation-not-allowed|admin-restricted/.test(k) ? '7. adım eksik: Authentication bölümünde Anonymous açık değil.' : /network|zaman/.test(k) ? 'Firebase’e ulaşılamadı. İnternetin kapalı ya da ağ engelliyor. Telefon internetiyle dene.' : 'Giriş yapılamadı: ' + k);
      }
      yaz('Giriş çalışıyor'); const kod = String(Math.floor(Math.random() * 900000) + 100000), oda = app.database().ref('odalar/' + kod);
      try { await sureli(oda.child('sahip').set(uid), 'zaman'); await sureli(oda.child('durum').set('"deneme"'), 'zaman'); } catch (e) { throw new Error(/permission/i.test(e.code + e.message) ? '6. adım eksik: kurallar yapıştırılmamış ya da Publish’e basılmamış.' : 'Veritabanına ulaşılamadı. 5. adımdaki veritabanı adresini kontrol et.'); }
      let acik = false; try { await sureli(app.database().ref('odalar').once('value'), 'zaman'); acik = true; } catch { }
      await oda.child('durum').remove(); await oda.child('sahip').remove();
      if (acik) throw new Error('Veritabanı herkese açık (test modu). 6. adımdaki kuralları yapıştırıp Publish’e bas.');
      yaz('Veritabanı ve kurallar çalışıyor');
    } finally { app.delete().catch(() => { }); }
  }
};
Panel.kurulum = function () {
  const a = window.FIREBASE_AYAR, l = (h, w) => `<a href="${h}" target="_blank" rel="noopener">${w}</a>`;
  $('#p').innerHTML = `<div class="kurulum"><p>Bir kez yapılır. Sırayla git; sondaki <b>Bağlantıyı sına</b> düğmesi eksik kalan adımı söyler.</p>
    <section><h2>Uygulamayı GitHub’a koy</h2><ol class="adimlar-liste">
      <li>${l('https://github.com/signup', 'github.com')} adresinde hesap aç ya da giriş yap. Sağ üstte <b>+</b>, <b>New repository</b>. Ad: <code>bilgi-yarismasi</code>, <b>Public</b> seçili, <b>Create repository</b>.</li>
      <li><b>uploading an existing file</b> yazısına bas (sonradan: <b>Add file</b>, <b>Upload files</b>). Zipten çıkan klasörü aç, <b>içindeki her şeyi</b> seçip sayfaya sürükle. <code>index.html</code> en üstte olmalı. Dosyalar yüklenince <b>Commit changes</b>.</li>
      <li><b>Settings</b>, soldan <b>Pages</b>. Source: <b>Deploy from a branch</b>, Branch: <b>main</b> ve <b>/(root)</b>, <b>Save</b>. Birkaç dakika sonra sayfanın üstünde adresin çıkar.<label class="genis-alan">Adresi buraya yapıştır<input id="kA" inputmode="url" value="${esc(Depo.ayar.adres || (location.protocol === 'https:' ? location.href.split('#')[0] : ''))}" placeholder="https://kullanici.github.io/bilgi-yarismasi/"></label></li></ol></section>
    <section><h2>Firebase’i hazırla</h2><ol class="adimlar-liste" start="4">
      <li>${l('https://console.firebase.google.com/', 'console.firebase.google.com')} adresine Google hesabınla gir, <b>Create a project</b>. Ad: <code>bilgi-yarismasi</code>. Gemini ve Google Analytics sorularını kapatıp devam et. Ücretsiz plan (Spark) yeter, kart istemez. Proje sınırına ulaştıysan yeni proje açma: listendeki kullanmadığın bir projeyi seçip 5. adımdan devam et.</li>
      <li>Soldan <b>Databases &amp; Storage</b>, <b>Realtime Database</b>, <b>Create database</b>. Konum: <b>Belgium (europe-west1)</b>. <b>Locked mode</b> seç, bitir. Firestore değil, <b>Realtime Database</b> olmalı.<label class="genis-alan">Data sekmesinde görünen veritabanı adresini buraya yapıştır<input id="kD" value="${esc(a?.databaseURL || '')}" placeholder="https://bilgi-yarismasi-default-rtdb.europe-west1.firebasedatabase.app"></label></li>
      <li>Aynı yerde <b>Rules</b> sekmesi. İçindekilerin tümünü sil, kuralları yapıştır, <b>Publish</b>.<button class="dugme" data-is="kKural">Kuralları kopyala</button></li>
      <li>Soldan <b>Security</b>, <b>Authentication</b>, <b>Get started</b>. <b>Sign-in method</b> sekmesinde <b>Anonymous</b>, <b>Enable</b>, <b>Save</b>. Öğrenci hesap açmaz, telefon arka planda girer.</li>
      <li>Sol üstte dişli çark, <b>Project settings</b>. <b>General</b> sekmesinde aşağıda <b>Your apps</b>, <b>&lt;/&gt;</b> simgesi. Takma ad yaz, Hosting’i işaretleme, <b>Register app</b>. <b>Config</b> seçeneğini seç.</li>
      <li>Çıkan <code>firebaseConfig</code> yazısının tamamını kopyalayıp buraya yapıştır.<label class="genis-alan">firebaseConfig<textarea id="kC" rows="7" spellcheck="false" placeholder="const firebaseConfig = {&#10;  apiKey: &quot;...&quot;,&#10;  authDomain: &quot;...&quot;,&#10;  projectId: &quot;...&quot;,&#10;  appId: &quot;...&quot;&#10;};">${a ? esc(JSON.stringify(a, null, 2)) : ''}</textarea></label></li></ol></section>
    <section><h2>Bağla ve sına</h2><ol class="adimlar-liste" start="10">
      <li><button class="dugme ana" data-is="kSina">Bağlantıyı sına</button><div id="kS" class="sinama" role="status"></div></li>
      <li>Sınama geçince ayar dosyasını indir.<button class="dugme" data-is="kIndir">firebase-ayar.js indir</button></li>
      <li>GitHub’daki deponda <b>js</b> klasörünü aç, <b>Add file</b>, <b>Upload files</b>. İndirdiğin <code>firebase-ayar.js</code> dosyasını sürükle, <b>Commit changes</b>. Eskisinin yerine geçer. Telefonlar ayarı buradan okur.</li>
      <li>Birkaç dakika bekle, sonra kontrol et.<button class="dugme" data-is="kGit">GitHub’daki ayarı kontrol et</button><div id="kG" class="sinama" role="status"></div></li>
      <li><b>Yarışma</b> bölümünde Bağlantı olarak <b>Firebase</b> seçili gelir. <b>Yarışmayı aç</b>a bas, çıkan karekodu bir telefonla dene.</li></ol></section></div>`;
  $('#kA').onchange = e => { const v = adresDuzelt(e.target.value); if (!v) return bildir('Adres https:// ile başlamalı.'); e.target.value = v; Depo.ayarla({ adres: v }); bildir('Adres kaydedildi'); };
  $('#kC').oninput = () => { const v = Kurulum.coz($('#kC').value); if (v.databaseURL && !$('#kD').value) $('#kD').value = v.databaseURL; };
};
Kurulum.oku = function () {
  const a = this.coz($('#kC').value), d = this.dbDuzelt($('#kD').value || a.databaseURL), e = ['apiKey', 'projectId', 'appId'].filter(k => !a[k]);
  if (e.length) throw new Error(`9. adım: firebaseConfig eksik (${e.join(', ')} bulunamadı). Yazının tamamını yapıştır.`); if (!d) throw new Error('5. adım: veritabanı adresini yapıştır. firebasedatabase.app ile biter.'); return { ...a, databaseURL: d };
};
Object.assign(Eylem, {
  async kKural() { try { await navigator.clipboard.writeText(FIREBASE_KURALLAR); bildir('Kurallar kopyalandı. Rules sekmesine yapıştır.'); } catch { const d = pencere('Kurallar', `<textarea rows="14" readonly>${esc(FIREBASE_KURALLAR)}</textarea><p class="ince">Tümünü seçip kopyala.</p>`); $('textarea', d).select(); } },
  async kSina(el) {
    const s = $('#kS'), y = (m, c) => s.insertAdjacentHTML('beforeend', `<p class="${c}">${ikon(c === 'olmadi' ? 'carpi' : 'tik')}<span>${esc(m)}</span></p>`); s.innerHTML = '<p>Sınanıyor…</p>'; el.disabled = true;
    try { const a = Kurulum.oku(); s.innerHTML = '<p>Sınanıyor…</p>'; await Kurulum.sina(a, m => { $('p:not([class])', s)?.remove(); y(m, 'oldu'); }); const eski = window.FIREBASE_AYAR; Depo.ayarla({ firebase: a }); window.FIREBASE_AYAR = a; if (eski && JSON.stringify(eski) !== JSON.stringify(a)) Baglanti._fb = null; y('Firebase hazır, ayar bu bilgisayara kaydedildi', 'oldu'); }
    catch (e) { $('p:not([class])', s)?.remove(); y(e.message, 'olmadi'); } el.disabled = false;
  },
  kIndir() { try { indir('firebase-ayar.js', Kurulum.dosya(Kurulum.oku()), 'text/javascript'); } catch (e) { bildir(e.message); } },
  async kGit() {
    const s = $('#kG'), v = adresDuzelt($('#kA').value); if (!v) return bildir('3. adımdaki GitHub adresini yaz.'); s.innerHTML = '<p>Bakılıyor…</p>'; let m, ok = false;
    try { const p = Kurulum.oku().projectId, r = await fetch(v + 'js/firebase-ayar.js?x=' + Date.now(), { cache: 'no-store' }); if (!r.ok) m = `Dosya bulunamadı (${r.status}). Adresi ve dosyanın js klasöründe olduğunu kontrol et.`; else { ok = Kurulum.coz((await r.text()).replace(/\/\*[\s\S]*?\*\//g, '')).projectId === p; m = ok ? 'GitHub’daki ayar doğru, telefonlar bağlanabilir.' : 'GitHub’daki dosya henüz eski. Yüklediysen birkaç dakika sonra tekrar bak.'; } }
    catch (e) { m = /adım/.test(e.message) ? e.message : 'Adrese ulaşılamadı. Adresi tarayıcıda açıp uygulamanın geldiğini kontrol et.'; }
    s.innerHTML = `<p class="${ok ? 'oldu' : 'olmadi'}">${ikon(ok ? 'tik' : 'carpi')}<span>${esc(m)}</span></p>`;
  }
});
