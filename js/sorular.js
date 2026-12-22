/* Hazır sorular. Bu dosya GitHub'da herkese açıktır:
   gerçek yarışmanın sorularını buraya yazma, panelden Excel ile yükle.
   Düzen: [ders, soru, kabul edilen cevaplar, şıklar (ilk şık doğru), süre, yedek mi] */
window.HAZIR_SORULAR = {
  5: [
    ['Türkçe', 'Hangi kelime fiil köküdür?', ['Ek'], ['Ek', 'Oyun', 'Ekmekler', 'Televizyon'], 60],
    ['Türkçe', 'Hangi kelimenin eş seslisi yoktur?', ['Göl'], ['Göl', 'Yüz', 'Kır'], 60],
    ['Türkçe', '“Her sabah aynı şeyleri görmekten iştahım kapandı.” cümlesine hâkim olan duygu nedir?', ['Bıkkınlık'], ['Bıkkınlık', 'Özlem', 'Şaşkınlık', 'Merak'], 60],
    ['Matematik', '80 – (7 × 6) : 2 işleminin sonucu kaçtır?', ['59'], ['59', '19', '38', '61'], 120],
    ['Matematik', 'Buket’in hangi derste soruları doğru cevaplama oranı en fazladır? Türkçede 17/20, Fen Bilimlerinde %76, İngilizcede 0,8', ['Türkçe'], ['Türkçe', 'Fen Bilimleri', 'İngilizce'], 120],
    ['Matematik', '2023 yılında Kastamonu’dan 19 673, Balıkesir’den 67 385 kişi kan bağışı yapmıştır. Toplam kaç kişi kan bağışı yapmıştır?', ['87058', '87 058', '87.058'], ['87 058', '86 958', '87 158', '86 058'], 120],
    ['Fen Bilimleri', 'Dünya’nın Güneş ile Ay arasında olduğu, Ay’ın Dünya’ya bakan yüzünün tamamen aydınlık göründüğü evre nedir?', ['Dolunay'], ['Dolunay', 'Yeni ay', 'İlk dördün', 'Son dördün'], 60],
    ['Fen Bilimleri', 'Dünya’daki ağırlığı 30 N olan cismin Ay’daki kütlesi yaklaşık kaç kilogramdır?', ['3 kg', '3', '3 kilogram'], ['3 kg', '5 kg', '30 kg', '0,5 kg'], 60],
    ['Fen Bilimleri', 'Hayvan hücrelerinde hücre içi sindirimde görevli organel nedir?', ['Lizozom'], ['Lizozom', 'Mitokondri', 'Ribozom', 'Koful'], 60],
    ['Sosyal Bilgiler', 'Çivi yazısını bulup tarihî çağları başlatan uygarlık hangisidir?', ['Sümerler', 'Sümerliler'], ['Sümerler', 'Hititler', 'Lidyalılar', 'Urartular'], 60],
    ['Sosyal Bilgiler', 'Haritalardaki küçültme oranına ne denir?', ['Ölçek'], ['Ölçek', 'Lejant', 'Kroki', 'Plan'], 60],
    ['Sosyal Bilgiler', 'Bir bölgenin veya ülkenin yeryüzü şekillerini gösteren harita çeşidi hangisidir?', ['Fiziki harita', 'Fiziki'], ['Fiziki harita', 'Siyasi harita', 'Nüfus haritası', 'İklim haritası'], 60],
    ['İngilizce', 'What is the name of our school?', ['Çavuşoğlu İsmail Yeşilyurt İmam Hatip Middle School', 'Çavuşoğlu İsmail Yeşilyurt İHO', 'Çavuşoğlu İsmail Yeşilyurt'], [], 60],
    ['İngilizce', 'What colour is the sea?', ['Blue', 'Mavi'], ['Blue', 'Red', 'Orange', 'Brown'], 60],
    ['İngilizce', 'How many days are there in a week?', ['Seven', '7', 'Seven (7)'], ['Seven', 'Five', 'Six', 'Twelve'], 60],
    ['Din Kültürü', '“Allah’a inanmakla birlikte başka varlıkları da tanrı kabul etmek, Allah’a ortak koşmak” hangi kavramla ifade edilir?', ['Şirk'], ['Şirk', 'Tevhit', 'İhlas', 'Takva'], 60],
    ['Din Kültürü', 'Kur’an-ı Kerim’de övülen beş büyük peygambere verilen isim nedir?', ['Ülü’l-azm peygamberler', 'Ülül azm peygamberler', 'Ülül azm', 'Ulul azm', 'Ülülazm', 'Ülü’l-azm'], ['Ülü’l-azm peygamberler', 'Aşere-i mübeşşere', 'Sahabe', 'Tabiin'], 60],
    ['Müzik', 'Sol anahtarı hangi notadan başlayarak çizilir?', ['Sol', 'Sol notası', 'Sol notasından başlar'], ['Sol', 'Do', 'Mi', 'Fa'], 60],
    ['Görsel Sanatlar', 'Mor, hangi renklerin karışımından oluşur?', ['Kırmızı ve mavi', 'Kırmızı mavi', 'Mavi kırmızı', 'Mavi ve kırmızı'], ['Kırmızı ve mavi', 'Sarı ve mavi', 'Kırmızı ve sarı', 'Yeşil ve mavi'], 60],
    ['Bilişim Teknolojileri', 'Bilgisayarın beyni olarak adlandırılan ve tüm işlemleri yapan parçasına ne ad verilir?', ['İşlemci', 'CPU', 'İşlemci (CPU)'], ['İşlemci', 'Ekran kartı', 'RAM', 'Güç kaynağı'], 60],
    ['Türkçe', 'Hangisi diğerlerinden farklıdır?', ['Heykel'], ['Heykel', 'Tezhip', 'Ebru', 'Çini'], 60, 1],
    ['Matematik', 'Ölçüsü 30° olan açının bütünler açısı kaç derecedir?', ['150', '150 derece', '150°'], ['150', '60', '90', '330'], 60, 1],
    ['Fen Bilimleri', 'Elektrik enerjisi üretimi, kitle iletişimi, ses kaydı ve sinema gibi birçok alanda cihazlar geliştiren, 1879’da elektrik ampulünü tanıtan mucit kimdir?', ['Thomas Alva Edison', 'Edison', 'Thomas Edison'], ['Thomas Edison', 'Nikola Tesla', 'Isaac Newton', 'Graham Bell'], 60, 1],
    ['Sosyal Bilgiler', 'Mahalle ve köyleri yöneten, halk tarafından seçilen yönetici kimdir?', ['Muhtar'], ['Muhtar', 'Kaymakam', 'Vali', 'Belediye başkanı'], 60, 1],
    ['İngilizce', 'What is the English name of “Yunanistan”?', ['Greece'], ['Greece', 'Germany', 'Egypt', 'Georgia'], 60, 1],
    ['Genel Kültür', '“Alfabe” kelimesi kaç harften oluşur?', ['6', 'Altı'], ['6', '5', '7', '8'], 30, 1],
    ['Genel Kültür', 'Türkiye’nin başkenti neresidir?', ['Ankara'], ['Ankara', 'İstanbul', 'İzmir', 'Bursa'], 30, 1],
    ['Genel Kültür', 'Bir yılda kaç mevsim vardır?', ['4', 'Dört'], ['4', '3', '6', '12'], 30, 1],
    ['Fen Bilimleri', 'Güneş sistemindeki en büyük gezegen hangisidir?', ['Jüpiter'], ['Jüpiter', 'Satürn', 'Dünya', 'Mars'], 30, 1],
    ['İngilizce', '“Kırmızı” renginin İngilizcesi nedir?', ['Red'], ['Red', 'Blue', 'Green', 'Yellow'], 30, 1]
  ],
  6: [], 7: [], 8: []
};
