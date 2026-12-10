# Sesli Satranç Botu (chess.com)

**Ctrl+Space** tuşlarını basılı tutup hamleni söylersin ("e4", "at alır c4", "kısa rok"), bot hamleyi chess.com tahtasında oynar.
Opera GX ve Google Chrome ile çalışır. Windows içindir.

## Kurulum
[Python 3](https://www.python.org/downloads/) kurulu olmalı. Sonra:
```
pip install -r requirements.txt
```

## Çalıştırma
| Tarayıcı | Çift tıkla | ya da terminalde |
|---|---|---|
| Opera GX | `Opera GX ile baslat.bat` | `python bot.py` |
| Google Chrome | `Chrome ile baslat.bat` | `python bot.py chrome` |

- **Opera GX:** Önce Opera GX'i tamamen kapat (sistem tepsisindeki simge dahil). Bot onu senin profilinle açar, chess.com girişin hazır olur.
- **Chrome:** Bot Chrome'u ayrı bir profille açar (Chrome, uzaktan kontrole varsayılan profilde izin vermiyor). İlk seferde chess.com'a bir kez giriş yap; giriş `chrome-profil` klasöründe kalır.

Oyuna gir, **Ctrl+Space basılı tut → hamleni söyle → bırak.** Durdurmak için terminalde Ctrl+C.

## Ayarlar
Tahtanın sol altındaki kutuda **⚙** simgesine tıkla. Buradan dil seçebilirsin: **Türkçe, English, Deutsch, Español**.
Seçilen dil hem ses tanımayı hem kutudaki mesajları değiştirir ve tarayıcıda hatırlanır.

## Ne söyleyebilirsin
| Söyle | Oynar |
|---|---|
| "e4", "e dört" | piyon e4 |
| "at f3", "atla f3'e", "Nf3" | at f3 |
| "fil c4", "kale d1", "vezir h5", "şah e2" | o taş o kareye |
| "at alır c4", "atla c4'ü al", "Nxc4" | at c4'teki taşı alır |
| "e alır d5", "e piyonu d5'i alır", "exd5" | exd5 |
| "kale a d1" | iki kale de gidebiliyorsa a'daki |
| "e2 e4" | iki kareyi doğrudan söyle |
| "kısa rok", "uzun rok" | rok |
| "e8 at" | terfi (söylemezsen vezir) |

Sadece kare söylersen ("f3") ve piyon gidemiyorsa, oraya giden tek taşı oynar.

Diğer dillerde örnekler: "knight takes c4", "Springer f drei", "kurze Rochade", "caballo a f3", "enroque corto".

**Oyun komutları**
| Söyle | Ne yapar |
|---|---|
| "beraberlik", "draw", "Remis", "tablas" | beraberlik teklif eder |
| "terk et", "resign", "aufgeben", "abandono" | onay ister → 5 saniye içinde "evet" / "yes" / "ja" / "sí" de, oyunu terk eder |

## Notlar
- Ses tanıma Google'ın ücretsiz servisini kullanır, internet gerekir.
- Bot motor kullanmaz, sadece senin söylediğin hamleyi oynar. Yine de chess.com tahtayı otomatik süren yazılımları adil oyun kurallarına aykırı sayabilir; dereceli oyunda kullanmadan önce kurallarına bak.

Test: `node test.js`
