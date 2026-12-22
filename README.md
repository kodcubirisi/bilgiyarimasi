# Bilgi Yarışması

Çavuşoğlu İsmail Yeşilyurt İmam Hatip Ortaokulu için iki yarışma tek uygulamada:

- **Tahta yarışması:** Sınıflar akıllı tahtada yarışır. Her soruda sıra: soru ve süre, doğru cevap, sınıfların cevapları, puan sıralaması, sonraki soru.
- **Telefonla katılım:** İzleyenler karekodla girip aynı soruları cevaplar. Süreyi ve sınıf puanını etkilemez. Doğru sayısı ve süreye göre ayrı sıralanır; sonunda istersen gösterilir. **Telefonları durdur** ile istediğin an yalnız telefonları kapatıp yeniden açabilirsin.
- **Yalnız telefonla yarışma:** Sınıfsız, herkes kendi adına.

## Bilgisayarda internetsiz kullanım

Klasörü bilgisayara çıkar, `index.html` dosyasını Chrome ya da Edge ile çift tıklayarak aç. Tahta yarışması, görseller ve matematik yazımı internet istemez.
Kayıtlar tarayıcıda durur: hep **aynı tarayıcıyı ve aynı klasörü** kullan. Başka bilgisayara geçerken **Ayarlar > Yedek indir**, orada **Yedekten yükle**. Görseller yedeğin içindedir.

## Sınıflar

**Sınıflar** bölümünde kendin eklersin, güncellersin, sıralarsın, silersin. `5-A, 5-B, 5-C` yazıp hepsini tek seferde ekleyebilirsin.

## Soruya görsel ve matematik ifadesi

**Sorular > Soru ekle** penceresinde görseli seç, sürükle ya da Ctrl+V ile yapıştır. Yalnız görselden oluşan soru da olur.
**√x Matematik ifadesi ekle** ile kesir, kök, üs ve diğer işaretleri yazarsın. Eklenen formüle tıklayınca düzenlenir.
Excel'de formül `\( ... \)` arasına yazılır: `\(\frac{1}{2}\)`, `\(\sqrt{16}\)`, `\(2^{3}\)`

## Tahta düzeni

Yarışma açıkken **Düzeni ayarla** ile alanları sürükleyip taşı, kenar ve köşelerinden boyutlandır. **Varsayılan düzen** ilk hâline döndürür (Ayarlar'da da var).
**Puanları gizle** alttaki sınıf puanlarını kapatır.

Her görselin yeri, eni ve boyu soru penceresindeki **Tahtada görünüm** bölümünden ya da yarışma sırasında **Görseli ayarla** ile değişir. **Otomatik** seçiliyken uygulama görselin şekline göre kendisi karar verir.

## Öğretmen girişi

İlk şifre sana ayrıca verildi. **Ayarlar** bölümünden değiştirebilirsin; değişiklik o tarayıcıda geçerli olur.
Şifre meraklı öğrenciyi durdurur ama gerçek bir güvenlik duvarı değildir, çünkü uygulama bütünüyle tarayıcıda çalışır.

**Gerçek yarışmanın sorularını GitHub'a koyma.** `js/sorular.js` herkese açıktır. Soruları panelden Excel ile yükle; onlar yalnız senin tarayıcında kalır.

## Tahtada klavye kısayolları

| Tuş | İş |
|---|---|
| Boşluk | Sıradaki adım (renkli duran düğme) |
| C | Doğru cevabı göster / gizle |
| A | Sınıfların cevaplarını aç / kapat |
| 1 – 9 | Cevaplar açıkken o sınıfa doğru |
| Shift + 1 – 9 | Cevaplar açıkken o sınıfa yanlış |
| P | Puan sıralamasını aç / kapat |
| K | Karekodu aç / kapat |
| T | Yalnız telefonları durdur / aç |
| Z | Son puanı geri al |
| G | Alttaki sınıf puanlarını gizle / göster |
| S | Şıkları göster / gizle |
| ← → | Önceki / sonraki soru |
| + − | Soru yazısını büyüt, küçült |
| F | Tam ekran |

## Excel ile soru yükleme

**Sorular > Boş şablonu indir**, doldur, **Excel'den yükle**. Eski uygulamanın `.json` dosyaları ve `.csv` de yüklenir.
Şıkları boş bırakırsan soru yazmalı olur. Birden çok doğru cevabı noktalı virgülle ayır: `0,8; 4/5`

## Karekodla canlı yarışma: GitHub ve Firebase kurulumu

Aynı adımlar uygulamada **Karekod kurulumu** bölümünde de var; oradaki **Bağlantıyı sına** düğmesi eksik kalan adımı söyler. Menü adları Aralık 2026'ya göredir.

**GitHub**

1. github.com: sağ üstte **+ > New repository**. Ad `bilgi-yarismasi`, **Public**, **Create repository**.
2. **uploading an existing file** (sonradan **Add file > Upload files**). Klasörün **içindeki her şeyi** sürükle, **Commit changes**. `index.html` en üstte olmalı.
3. **Settings > Pages**. Source: **Deploy from a branch**, Branch: **main** ve **/(root)**, **Save**. Birkaç dakika sonra adres: `https://kullanici-adin.github.io/bilgi-yarismasi/`

**Firebase**

4. <https://console.firebase.google.com>: **Create a project**. Gemini ve Analytics kapalı olabilir. Ücretsiz Spark planı yeter. Proje sınırına ulaştıysan kullanmadığın eski bir projeyi kullan; silinen proje 30 gün daha sınırdan sayılır.
5. **Databases & Storage > Realtime Database > Create database**. Konum **Belgium (europe-west1)**, **Locked mode**. Firestore değil.
6. **Rules** sekmesi: her şeyi sil, `firebase-kurallar.json` içeriğini yapıştır, **Publish**.
7. **Security > Authentication > Get started > Sign-in method > Anonymous > Enable > Save**.
8. Dişli çark **> Project settings > General > Your apps > `</>`**. Takma ad yaz, Hosting işaretsiz, **Register app**, **Config**.
9. Çıkan `firebaseConfig` yazısını ve Data sekmesindeki veritabanı adresini uygulamada **Karekod kurulumu**na yapıştır.
10. **Bağlantıyı sına**, geçince **firebase-ayar.js indir**.
11. GitHub'da `js` klasörüne gir, **Add file > Upload files** ile bu dosyayı yükle, **Commit changes**.

Ücretsiz planda aynı anda en fazla 100 cihaz bağlanabilir. **En fazla kişi** ayarı bu yüzden 90 gelir: kalan yerler öğretmen ekranı ve bağlantısı kopanlar içindir. Oda dolunca yeni gelen “Oda dolu” yazısını görür ve bağlantısı kapanır. Firebase kurmadan **Hızlı bağlantı** da denenebilir, ama bazı okul ağları engelleyebilir.
Oda, öğretmen "Odayı kapat" dediğinde Firebase'den silinir. Öğrencilerden soyadı yerine ad ve sınıf istemeni öneririz.

## Telefon sonuçları

Her kişinin her soruda doğru ya da yanlış cevabı ve kaç saniyede verdiği öğretmenin tarayıcısında, **Sonuçlar** bölümünde saklanır ve Excel'e iki ayrı sayfa olarak yazılır. Firebase yalnız yarışma sırasında aracıdır, oda kapanınca silinir. Bu özellik için Firebase kurallarında değişiklik gerekmez.

`js/firebase-ayar.js` bu okulun Firebase ayarını içerir. Başka bir okul kendi ayarını koymalıdır.

## Kayıtlar

Sorular, şubeler, sonuçlar ve yarım kalan yarışma tarayıcıda saklanır ve her işlemde yazılır. Başka bilgisayara geçerken **Ayarlar > Yedek indir** ile taşı.

## Dosyalar

```
index.html
css/        stil.css, temalar.css (10 tema), yazi-tipleri.css
js/         sorular.js (hazır sorular), firebase-ayar.js, tahta.js, telefon.js, gorsel.js, duzen.js, kurulum.js, matematik.js, canli.js,
            katilim.js (telefon), panel.js, depo.js, excel.js, baglanti.js,
            yardimci.js, uygulama.js
kutuphane/  dış kütüphaneler, internet gerekmesin diye klasörde
yazi-tipleri/
firebase-kurallar.json
```

Dış kütüphaneler: KaTeX (MIT), MathLive (MIT), fflate (MIT), qrcode-generator (MIT), PeerJS (MIT), Firebase JS SDK (Apache 2.0). Yazı tipleri: SIL Open Font License.
