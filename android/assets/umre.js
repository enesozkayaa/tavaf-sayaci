'use strict';
// =============================================================
// UMRE REHBERİ - adımlar, ihram yasakları, sık sorulanlar (Hanefî)
// Hükümler Diyanet'in "Hac İlmihali" ile "Hac ve Umre ile İlgili Fetvalar" kitaplarından, bizim cümlelerimizle özetlenmiştir.
// =============================================================
const UMRE = {
  adimlar: [
    { ad: 'İhrama gir', kisa: 'Mîkat sınırına gelmeden', yazi: ['Tırnaklarını kes, mümkünse gusül al, olmazsa abdest al.', 'Erkekler iki parça dikişsiz örtüye bürünür; başları açık kalır, terlik giyerler. Kadınlar normal tesettürlü kıyafetiyle ihrama girer, yalnız yüzünü örtmez.', 'Kerahat vakti değilse iki rekât namaz kıl. Sonra umreye niyet edip telbiye getir. Bununla ihrama girmiş olursun ve ihram yasakları başlar.'], dua: ['niyetUmre', 'telbiye'], git: 'yasaklar' },
    { ad: 'Tavaf et', kisa: '7 şavt, Kâbe solunda', yazi: ['Abdestli ol. Hacerülesved hizasında niyet et, eller açık selamla, Kâbe\'yi soluna alıp yürü. Hizaya her dönüşün bir şavttır.', 'Hatîm\'in (altınoluğun önündeki yarım daire duvarın) dışından dön.', 'Erkekler bu tavafta sağ omzunu açar (ıztıbâ) ve ilk üç şavtta kısa, canlı adımlarla yürür (remel). İkisi de sünnettir; kalabalıkta remel yapılmaz. Kadınlar ikisini de yapmaz.'], dua: ['niyetTavaf'], git: 'dualar' },
    { ad: 'Tavaf namazı kıl', kisa: '2 rekât, sonra zemzem', yazi: ['Omzunu ört. Mümkünse Makâm-ı İbrâhîm\'in arkasında, kalabalıksa uygun bir yerde iki rekât kıl. Hanefî\'de vâciptir.', 'Kerahat vaktiyse bekle, vakit çıkınca kıl. Sonra zemzem iç ve dua et.'], dua: ['makam', 'zemzem'] },
    { ad: 'Sa\'y yap', kisa: '7 şavt, Safâ\'dan Merve\'ye', yazi: ['Safâ\'da Kâbe\'ye dönüp niyet et, dua et. Safâ\'dan Merve\'ye gidiş 1, Merve\'den Safâ\'ya dönüş 2 sayılır; 7. şavt Merve\'de biter.', 'Yeşil ışıkların arasında erkekler her şavtta hızlı ve canlı yürür (hervele). Kadınlar normal yürür.', 'Gücü yetenin yürüyerek yapması vâciptir.'], dua: ['niyetSay'], git: 'dualar' },
    { ad: 'Saçını kes, ihramdan çık', kisa: 'Tıraş ya da kısaltma', yazi: ['Harem bölgesinden çıkmadan saçını tıraş et ya da kısalt. Kısaltırken en az başın dörtte birinden, parmak ucu kadar kesilir; dipten tıraş daha faziletlidir. Saçı olmayan usturayı başında gezdirir.', 'Kadınlar saçlarının ucundan parmak ucu kadar keser.', 'Bunu yapana kadar ihram yasakları sürer. Unutursan hatırladığın an kes. Sakal tıraşıyla ihramdan çıkılmaz.'], dua: [] }
  ],
  yasaklar: {
    giris: 'Yasaklar niyet ve telbiyeyle başlar, saçını kesince biter. Hanefî\'de yasağı bilmeden ya da unutarak çiğneyene de ceza gerekir; bilerek yapmak ayrıca günahtır.',
    gruplar: [
      { ad: 'Giyim', simge: 'giyim', yasak: ['Erkek: dikişli elbise, çorap, kapalı ayakkabı giymek, başı ve yüzü örtmek', 'Kadın: yüzünü örtmek'], serbest: ['Kemer, omuz çantası, saat, yüzük, gözlük, şemsiye', 'Ceketi giymeden omza almak', 'Kadının elbisesi, başörtüsü, çorabı ve ayakkabısı'], ceza: ['Bir gündüz ya da bir gece boyunca: dem', 'Daha kısa: sadaka', 'Hastalık gibi bir mazeretle: dem, 3 gün oruç ya da 6 fakire birer fitre; biri seçilir'] },
      { ad: 'Koku', simge: 'koku', yasak: ['Parfüm, kolonya, kokulu yağ ve krem sürmek', 'Saça ya da sakala kına yakmak, boya sürmek'], serbest: ['Kokusuz krem ve merhem', 'Bir kokuyu sürmeden koklamak', 'Kokulu sabun, koku sürme amacı yoksa ceza gerektirmez; kokusuzunu kullan'], ceza: ['Bir uzvun tamamına (baş, kol gibi): dem', 'Daha azına: sadaka'] },
      { ad: 'Saç ve tüyler', simge: 'sac', yasak: ['Saç, sakal, bıyık ya da vücuttaki tüyleri kesmek, yolmak'], serbest: ['Gusül almak, yıkanmak', 'Kendiliğinden dökülen saç ve tüyler için bir şey gerekmez'], ceza: ['Başın ya da sakalın dörtte biri veya fazlası: dem', 'Daha azı: sadaka'] },
      { ad: 'Tırnak', simge: 'tirnak', yasak: ['El ve ayak tırnaklarını kesmek'], serbest: ['Kırılmış, sallanan tırnağı koparmak'], ceza: ['Bir seferde hepsi ya da bir elin veya ayağın tamamı: dem', 'Dört ve daha azı: her tırnak için bir sadaka'] },
      { ad: 'Eşler arası yakınlık', simge: 'es', yasak: ['Cinsel ilişki, şehvetle öpmek ve dokunmak', 'Bu konularda konuşmak'], serbest: [], ceza: ['Umre tavafının ilk dört şavtından önce ilişki: umre bozulur; tamamlanır, sonra kazâ edilir ve dem gerekir', 'Şehvetle öpmek, dokunmak: dem'] },
      { ad: 'Av ve bitkiler', simge: 'yaprak', yasak: ['Kara hayvanı avlamak', 'Harem bölgesinin kendiliğinden biten ağacını, otunu koparmak (ihramda olmayana da yasaktır)'], serbest: ['Zarar veren hayvanı öldürmek'], ceza: ['Avlanmanın cezası vardır; ayrıntısını din görevlisine sor'] },
      { ad: 'Söz ve davranış', simge: 'soz', yasak: ['Kavga etmek, tartışmak, kırıcı ve çirkin söz söylemek (Bakara 197)'], serbest: [], ceza: ['Maddî cezası yoktur; günahtır, tövbe edilir'] }
    ],
    terimler: [['Dem', 'Harem bölgesinde kesilen koyun ya da keçi.'], ['Sadaka', 'Bir fakire bir fitre (sadaka-i fıtır) miktarı vermek.']]
  },
  sorular: [
    { s: 'Kaç şavt yaptığımı şaşırdım', c: ['Umre ya da hac tavafı sürerken tereddüt edersen, Hanefî\'de tavaf yeniden yapılır. Sık sık şüpheye düşen kişi ise emin olduğu en az sayıyı esas alıp tamamlar.', 'Sa\'yde ve diğer tavaflarda az olan sayıyı esas alıp tamamla.', 'Bitirdikten sonra gelen şüpheye bakılmaz. Telefonun sayısı yardımcıdır; emin olduğun sayı esastır.'] },
    { s: 'Şavt eksik kalırsa', c: ['Umre tavafının ilk dört şavtı farz, kalan üçü vâciptir. Üç ya da daha az şavt eksik kalırsa dem gerekir; dört şavttan azı tavaf sayılmaz.', 'Sa\'yde eksik kalan son üç şavtın her biri için sadaka gerekir.', 'Tavafta eksik şavtlar sonradan usulüne uygun tamamlanırsa ceza düşer.'] },
    { s: 'Abdestim bozulursa', c: ['Tavaf abdestli yapılır. Tavafta abdestin bozulursa abdest alıp kaldığın yerden ya da baştan tamamla.', 'Sa\'yde abdestli olmak sünnettir. Tavafı abdestli yaptıysan, sa\'yde bozulsa da sa\'yin geçerlidir.'] },
    { s: 'Grubumdan ayrılırsam', c: ['Tavafa başlamadan Arkadaş bölümünden grup kurun. Herkes ötekileri görüntüde ve haritada kendi rengi, adı ve okuyla görür.', 'Yine de bir buluşma yeri konuşun; telefonun şarjı ya da interneti bitebilir.'] },
    { s: 'Âdet hâlindeyken', c: ['Âdetliyken tavaf yapılmaz, bitmesi beklenir. Tavafını yaptıktan sonra âdet olan kadın sa\'yini yapabilir, ceza gerekmez.'] },
    { s: 'Tavaf ederken ezan okunursa', c: ['Ara verip namazı kılabilir, sonra tavafına kaldığın yerden devam edebilirsin. Namaz için verilen ara, şavtların peş peşe olmasını bozmaz; sa\'yde de böyledir.', 'Cenaze namazı ya da nafile namaz için tavafa ara vermek mekruhtur.', 'Sayım ekranının üstünde Mekke\'nin sıradaki ezanına kaç dakika kaldığı yazar. O satıra dokununca günün bütün vakitleri açılır.'] },
    { s: 'Tavaf namazı ne zaman kılınmaz?', c: ['Tavaf günün her saatinde yapılır. Tavaf namazı ise Hanefî\'de kerahat vakitlerinde kılınmaz, vakit çıkınca kılınır.', 'Bu vakitler: sabah namazından sonra güneş doğup yükselene kadar (doğuşundan 40-50 dakika sonrası), öğleye yaklaşık 10 dakika kalmasından öğle girene kadar, ikindi namazından sonra akşam namazı kılınana kadar.', 'Diğer mezheplere göre her vakit kılınabilir. Diyanet, Hanefîlerin bu konuda diğer mezheplerin görüşüyle amel edebileceğini belirtir.'] },
    { s: 'Şavtlar arasında dinlensem', c: ['Yaşlılık, hastalık, kalabalık gibi bir sebeple ara verebilirsin. Sebepsiz uzun ara vermek mekruhtur ama tavaf ve sa\'y geçerlidir.'] },
    { s: 'Hangi duayı okumalıyım?', c: ['Tavafta ve sa\'yde belirli bir dua şart değildir. Kendi dilinde, içinden geldiği gibi dua edebilir, Kur\'an okuyabilirsin. Peygamberimizin okuduklarını okumak daha faziletlidir.'] }
  ],
  kaynaklar: [
    ['Kutsal İklimde Dua', 'Diyanet İşleri Başkanlığı', 'https://dijital.diyanet.gov.tr/File/Download?path=365_1.pdf&id=365'],
    ['Hac İlmihali', 'Diyanet İşleri Başkanlığı', 'https://hacumreegitim.hac.gov.tr/uploads/materials/mat_69c64640790e2.pdf'],
    ['Hac ve Umre ile İlgili Fetvalar', 'Diyanet İşleri Başkanlığı', 'https://hacumreegitim.hac.gov.tr/uploads/materials/mat_69c160f1a149b.pdf'],
    ['Mekruh vakitler', 'Din İşleri Yüksek Kurulu', 'https://kurul.diyanet.gov.tr/tr/fetva/mekruh-vakitler-hangileridir-hangi-vakitlerde-kaza-ve-hangi/0193c42d-52b7-7186-d5b4-f1d3c950ad73']
  ]
};
if (typeof module === 'object' && module && module.exports) module.exports = UMRE;
