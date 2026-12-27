# سماء حماة · Hama Sky

لعبة طيران ثلاثية الأبعاد فوق مدينة حماة الحقيقية، بتنلعب بحساس جايروسكوب (MPU-6050) موصول على Arduino Uno.
بتطير فوق العاصي والنواعير والقلعة وساحة العاصي والساعة والشريعة، وآلاف البيوت والشوارع من خريطة OpenStreetMap،
وفيك تنزل من الطيارة وتتمشى بالمدينة.

A 3D flight game over the real city of Hama, Syria, built with three.js and controlled by tilting an MPU-6050 gyroscope wired to an Arduino Uno (Web Serial). Runs fully offline in the browser.

![wiring](docs/wiring.png)

## التشغيل · Run

1. نزّل المشروع (Code ← Download ZIP) وفك الضغط.
2. افتح `index.html` بمتصفح Chrome أو Edge (بتشتغل بدون إنترنت وبدون سيرفر).

Open `index.html` in Chrome or Edge. No build step, no server, no internet needed.

## يد التحكم · Controller (Arduino)

| MPU-6050 | Arduino Uno |
|---|---|
| VCC | 5V |
| GND | GND |
| SDA | A4 |
| SCL | A5 |
| زر التسريع · boost button | D2 ↔ GND |

1. ارفع `arduino/HamaSky/HamaSky.ino` على الأونو (ما بيحتاج مكتبات).
2. بالصفحة اضغط «وصّل الأردوينو» واختار المنفذ، وامسك الحساس مستوي ثانية.
3. ميّل يمين ويسار لتلف، وقدّام وورا لتنزل وتطلع، والزر = تسريع.

Web Serial works in Chrome, Edge and Opera.

## المهمات · Missions

طيران حر + 6 مهمات بوقت ونجوم: سباق الحلقات، البالونات، مصوّر المهرجان، حلاوة الجبن، سباق العاصي، العاصفة.

## بنية المشروع · Project structure

```
index.html              الصفحة (HTML فقط)
css/                    التنسيق والخطوط
assets/fonts/           خط Cairo
js/viewport.js          ضبط الشاشة على الموبايل
js/icons.js             أيقونات القوائم
js/lib/three.js         three.js r170
js/data/hama-data.js    بيانات المدينة من OpenStreetMap
js/data/terrain.js      تضاريس الأرض
js/game/01 … 09         كود اللعبة بالترتيب (بتشتغل ورا بعض بنفس النطاق)
arduino/HamaSky/        كود الأردوينو
docs/                   صور التوصيل
```

The game files in `js/game/` are loaded in numeric order and share one page scope, so keep the order in `index.html` if you add or rename files.

## الحقوق · Credits

- تصميم وبرمجة: م. داليا الكيلاني · Design & code: Eng. Dalia Alkilani @ Techno Enjaz
  [Instagram](https://www.instagram.com/dalia.alkilani/) · [LinkedIn](https://www.linkedin.com/in/dalia-al-kilani/) · [GitHub](https://github.com/Daliaalkilani)
- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL)
- [three.js](https://threejs.org) (MIT) · [Cairo font](https://fonts.google.com/specimen/Cairo) (OFL)
