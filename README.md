<div align="center">

# ✈️ سماء حماة | HAMA SKY

**لعبة طيران ثلاثية الأبعاد فوق مدينة حماة الحقيقية**  
*A 3D Flight Simulation Game Over the Real City of Hama, Syria*

<img src="1-cover.jpg" alt="Hama Sky - Main Cover" width="100%">

<br>

**حلّق فوق حماة، اكتشف معالمها، وتحكّم بطائرتك بإمالة حساس Arduino!**  
*Fly over Hama, explore its landmarks, and control your aircraft using an Arduino gyroscope!*

<br>

[![3D Flight](https://img.shields.io/badge/3D-Flight%20Simulation-007ec6?style=for-the-badge)](https://github.com/Daliaalkilani/HAMA-GTA)
[![Arduino Uno](https://img.shields.io/badge/Arduino-Uno-00979D?style=for-the-badge&logo=arduino&logoColor=white)](https://www.arduino.cc/)
[![Sensor MPU-6050](https://img.shields.io/badge/Sensor-MPU--6050-orange?style=for-the-badge)](#النسخة-العربية)
[![Three.js](https://img.shields.io/badge/Engine-three.js%20r170-black?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Platform Web](https://img.shields.io/badge/Platform-Web%20(Offline)-2ea44f?style=for-the-badge)](#النسخة-العربية)

[🇸🇾 النسخة العربية](#-النسخة-العربية) • [🇬🇧 English Version](#-english-version) • [🖼️ معرض الصور](#️-معرض-صور-المشروع--project-gallery) • [🔌 التوصيل](#-التحكم-باستخدام-arduino-وmpu-6050)

</div>

---

<div dir="rtl">

## 🇸🇾 النسخة العربية

### 🌍 عن المشروع

**سماء حماة (Hama Sky)** هي لعبة محاكاة طيران ثلاثية الأبعاد تتيح للاعب استكشاف مدينة **حماة السورية** من منظور جوي واقعي، اعتماداً على خريطة المدينة الحقيقية وتفاصيلها العمرانية ومعالمها الشهيرة.

تجمع اللعبة بين عالم ثلاثي الأبعاد تفاعلي يعمل مباشرة في المتصفح دون الحاجة لإنترنت أو سيرفر، والتحكم الفيزيائي عبر حساس الجايروسكوب **MPU-6050** المتصل بلوحة **Arduino Uno** عبر **Web Serial API**، مع إمكانية النزول من الطائرة والتجول في شوارع المدينة سيراً على الأقدام.

> **طيارتك بإيدك حرفياً!** بمجرد إمالة الحساس، تستجيب الطائرة لحركتك فوراً لتعيش تجربة طيران تفاعلية فوق مدينتك.

---

### ✨ مميزات المشروع

- ✈️ **طيران ثلاثي الأبعاد:** استكشف مدينة حماة من الجو بحرية كاملة.
- 🎮 **تحكم فيزيائي بالجايروسكوب:** تحكّم بالطائرة بإمالة حساس `MPU-6050` الموصول على `Arduino Uno`.
- 🏙️ **مدينة حقيقية:** شوارع وآلاف المباني والمعالم مستوحاة من بيانات **OpenStreetMap** الحقيقية.
- 🌙 **وضع ليلي:** إضاءة للشوارع والنوافذ وأجواء سماء ليلية.
- 🚶‍♀️ **وضع المشي:** انزل من الطائرة وتجوّل في شوارع حماة واسبح في نهر العاصي.
- 🌊 **نهر العاصي والنواعير:** تحليق واستكشاف لأشهر معالم حماة (العاصي، النواعير، القلعة، ساحة العاصي، الساعة، الشريعة).
- 🏆 **نظام المهمات:** 6 مهمات متدرجة بتوقيت وتقييم بالنجوم.
- 📍 **التنقل السريع:** انتقل فوراً بين المعالم الرئيسية للمدينة.
- 📱 **دعم الهواتف:** التحكم بإمالة الهاتف أو السحب بالإصبع.

---

### 🎮 طريقة التشغيل

1. حمّل المشروع (`Code` ← `Download ZIP`) وفك الضغط، أو استنسخ المستودع.
2. افتح الملف `index.html` باستخدام متصفح **Google Chrome** أو **Microsoft Edge**.
3. اضغط على **«ابدأ الرحلة»** لبدء الطيران، أو **«تمشّى بحماة»** للدخول مباشرة إلى وضع المشي.

> تعمل اللعبة محلياً بالكامل دون الحاجة إلى اتصال بالإنترنت أو تثبيت أي سيرفر.

---

### 🔌 التحكم باستخدام Arduino وMPU-6050

يمكن التحكم بالطائرة عبر إمالة حساس الجايروسكوب **MPU-6050** المتصل بلوحة **Arduino Uno** باستخدام بروتوكول **Web Serial**.

#### مخطط التوصيل الإلكتروني

<p align="center">
  <img src="7-hw.jpg" alt="MPU-6050 Arduino Uno Hardware" width="85%">
</p>

<p align="center">
  <img src="docs/wiring.png" alt="MPU-6050 Arduino Uno Wiring Diagram" width="85%">
</p>

#### جدول التوصيلات

| المكوّن / MPU-6050 | Arduino Uno |
| :--- | :--- |
| `VCC` | `5V` |
| `GND` | `GND` |
| `SDA` | `A4` |
| `SCL` | `A5` |
| زر التسريع (Push Button) | `D2` ↔ `GND` *(يستخدم `INPUT_PULLUP` داخلياً)* |

#### خطوات الإعداد

1. وصّل الحساس والزر حسب جدول ومخطط التوصيل أعلاه.
2. افتح الملف `arduino/HamaSky/HamaSky.ino` في **Arduino IDE**.
3. ارفع الكود على لوحة **Arduino Uno** *(لا يحتاج إلى أي مكتبات خارجية)*.
4. افتح اللعبة في المتصفح واضغط على **«وصّل الأردوينو»**.
5. اختر منفذ الاتصال (`COM Port`) الخاص باللوحة.
6. أبقِ الحساس مستوياً لمدة ثانية واحدة لمعايرة نقطة الصفر.

#### حركة التحكم

| حركة الحساس | استجابة الطائرة |
| :--- | :--- |
| إمالة لليمين | الالتفاف يميناً |
| إمالة لليسار | الالتفاف يساراً |
| إمالة للأمام | النزول (غوص) |
| إمالة للخلف | الصعود (ارتفاع) |
| الضغط على الزر `D2` | تسريع (Boost) |

> **ملاحظة:** ميزة **Web Serial** مدعومة على متصفحات **Chrome** و**Edge** و**Opera** على الحاسوب. كما يمكن اللعب على الموبايل عبر إمالة الهاتف أو السحب بالإصبع.

---

### 🏆 نظام المهمات

تحتوي اللعبة على **6 مهمات** متتابعة، لكل منها مؤقت وتقييم من 3 نجوم، وتُفتح كل مهمة بعد إكمال السابقة:

1. **سباق الحلقات**
2. **البالونات**
3. **مصوّر المهرجان**
4. **حلاوة الجبن**
5. **سباق العاصي**
6. **العاصفة**

- يرشدك **السهم الأصفر** نحو الهدف التالي.
- عند الاصطدام يعود اللاعب إلى آخر نقطة مع خصم **5 ثوانٍ**.
- الحصول على **3 نجوم** يتطلب إنهاء المهمة بسرعة ودون أي اصطدام.

---

### 🚶‍♀️ وضع المشي والاستكشاف

يمكنك مغادرة الطائرة واستكشاف مدينة حماة سيراً على الأقدام باستخدام لوحة المفاتيح والماوس:

- المشي والركض والقفز في الشوارع.
- السباحة في نهر العاصي.
- تحريك الكاميرا بحرية باستخدام الماوس.
- التنقل السريع بين المعالم عبر زر الموقع 📍 أو المفتاح `T`.

---

### ⌨️ اختصارات لوحة المفاتيح

> لوحة المفاتيح مقفولة افتراضياً في وضع الطيران للتركيز على اللعب بالحساس.  
> لفتحها أو قفلها استخدم الاختصار: **`Ctrl + Shift + K`**

#### التحكم بالطيران (بعد فك القفل)

| المفتاح | الوظيفة |
| :--- | :--- |
| `Arrow Keys` | الالتفاف والصعود والنزول |
| `Shift` | التسريع (Boost) |
| `Enter` | بدء الرحلة |

#### التحكم بالمشي

| المفتاح | الوظيفة |
| :--- | :--- |
| `W / A / S / D` أو `Arrow Keys` | الحركة |
| `Shift` | الركض |
| `Space` | القفز |
| `Mouse` | تحريك الكاميرا |
| `T` | التنقل السريع بين المعالم |
| `Esc` | إيقاف مؤقت (استراحة) |

</div>

---

## 🖼️ معرض صور المشروع · Project Gallery

| استكشاف مدينة حماة · 3D City | النواعير ونهر العاصي · Norias & Orontes |
| :---: | :---: |
| <img src="2-city.jpg" alt="Hama City 3D Environment" width="100%"> | <img src="3-noria.jpg" alt="Hama Noria and Orontes River" width="100%"> |

| الطيران الحر · Open World Flight | وضع المشي · Walking Mode |
| :---: | :---: |
| <img src="4-world.jpg" alt="Open World Flight" width="100%"> | <img src="5-walk.jpg" alt="Walking Mode in Hama" width="100%"> |

| الوضع الليلي · Night Mode |
| :---: |
| <img src="6-night.jpg" alt="Hama Night Mode" width="75%"> |

---

## 🇬🇧 English Version

### 🌍 About the Project

**HAMA SKY** is a 3D flight simulation game that lets players explore the real city of **Hama, Syria**, from an aerial perspective. Built with **three.js** and real-world **OpenStreetMap** urban data, it runs completely offline in the browser with zero build steps or backend servers.

The game pairs a rich 3D city environment with physical motion control using an **MPU-6050** gyroscope wired to an **Arduino Uno** via the **Web Serial API**—and lets you step out of the aircraft to explore the streets on foot.

> **Your aircraft is literally in your hands!** Tilt the physical gyroscope and watch your plane respond in real time over the city.

---

### ✨ Key Features

- ✈️ **3D Flight Simulation:** Freely fly over Hama and discover its landmarks.
- 🎮 **Gyroscope Motion Control:** Steer the aircraft by tilting an `MPU-6050` sensor connected to an `Arduino Uno`.
- 🏙️ **Real City Environment:** Thousands of buildings, streets, and landmarks generated from **OpenStreetMap** data.
- 🌙 **Night Mode:** Illuminated windows, street lights, and a dynamic night sky.
- 🚶‍♀️ **Walking Mode:** Leave the aircraft, walk through the streets of Hama, and swim in the Orontes River.
- 🌊 **Orontes & Norias:** Fly around Hama's iconic waterwheels, citadel, clock tower, and riverbanks.
- 🏆 **Mission System:** 6 progressive timed missions with a 3-star rating system.
- 📍 **Fast Travel:** Instantly jump between key city landmarks.
- 📱 **Mobile Support:** Tilt your phone or use touch drag controls.

---

### 🚀 How to Run

1. Download the repository (`Code` → `Download ZIP`) and extract it, or clone it locally.
2. Open `index.html` in **Google Chrome** or **Microsoft Edge**.
3. Click **Start Flight** (`ابدأ الرحلة`) to fly, or **Walk in Hama** (`تمشّى بحماة`) to enter walking mode.

> No build step, no local server, and no internet connection required.

---

### 🔌 Arduino & MPU-6050 Integration

#### Wiring Connections

| MPU-6050 / Component | Arduino Uno |
| :--- | :--- |
| `VCC` | `5V` |
| `GND` | `GND` |
| `SDA` | `A4` |
| `SCL` | `A5` |
| Push Button (Boost) | `D2` ↔ `GND` *(uses internal `INPUT_PULLUP`)* |

#### Setup Instructions

1. Wire the MPU-6050 sensor and push button according to the table and diagrams above.
2. Open `arduino/HamaSky/HamaSky.ino` in the **Arduino IDE**.
3. Upload the sketch to your **Arduino Uno** *(no external libraries required)*.
4. Open the game in Chrome/Edge/Opera and click **Connect Arduino** (`وصّل الأردوينو`).
5. Select your board's **COM port**.
6. Keep the sensor level for 1 second to calibrate.

#### Motion Controls

| Sensor Movement | Aircraft Response |
| :--- | :--- |
| Tilt Right | Turn Right |
| Tilt Left | Turn Left |
| Tilt Forward | Descend |
| Tilt Backward | Ascend |
| Press `D2` Button | Boost |

---

### 🏆 Mission System

Six progressive missions with timers and 3-star scoring (completing a mission unlocks the next):

1. **Ring Race** (`سباق الحلقات`)
2. **Balloon Challenge** (`البالونات`)
3. **Festival Photographer** (`مصوّر المهرجان`)
4. **Hama Cheese Dessert** (`حلاوة الجبن`)
5. **Orontes River Race** (`سباق العاصي`)
6. **The Storm** (`العاصفة`)

- A yellow navigation arrow guides you toward each objective.
- Collisions return you to the last checkpoint with a **5-second** penalty.
- Earning **3 stars** requires finishing fast with zero collisions.

---

### ⌨️ Keyboard Controls

> Keyboard flight controls are locked by default to prioritize gyroscope play.  
> Press **`Ctrl + Shift + K`** to unlock or re-lock them.

| Mode | Key | Action |
| :--- | :--- | :--- |
| **Flight** | `Arrow Keys` | Turn, ascend, and descend |
| **Flight** | `Shift` | Boost |
| **Flight** | `Enter` | Start Flight |
| **Walking** | `W / A / S / D` or `Arrow Keys` | Move |
| **Walking** | `Shift` | Run |
| **Walking** | `Space` | Jump |
| **Walking** | `Mouse` | Look around |
| **Walking** | `T` | Fast travel |
| **General** | `Esc` | Pause |

---

### 📁 Project Structure · بنية المشروع

```text
hama-sky/
├── index.html              # Main entry page (offline-ready)
├── css/                    # Stylesheets and font definitions
├── assets/fonts/           # Local Cairo font files
├── js/
│   ├── viewport.js         # Mobile viewport handling
│   ├── icons.js            # UI menu icons
│   ├── lib/three.js        # three.js r170
│   ├── data/
│   │   ├── hama-data.js    # Hama city data from OpenStreetMap
│   │   └── terrain.js      # Ground terrain data
│   └── game/
│       └── 01 … 09         # Modular game scripts (loaded sequentially in shared scope)
├── arduino/HamaSky/        # Arduino Uno sketch (HamaSky.ino)
└── docs/                   # Wiring diagrams
```

> **Note:** Scripts inside `js/game/` are loaded in numeric order and share a single page scope—preserve their order in `index.html` when modifying or adding files.

---

### 🛠️ Technologies & Credits

| Technology | Purpose |
| :--- | :--- |
| **[three.js](https://threejs.org)** (MIT) | 3D graphics and rendering |
| **JavaScript / HTML5** | Game engine, missions, and UI |
| **[OpenStreetMap](https://www.openstreetmap.org/copyright)** (ODbL) | Real-world Hama geographic & building data |
| **Arduino Uno & MPU-6050** | Physical gyroscope controller |
| **Web Serial API** | Browser-to-Arduino serial communication |
| **[Cairo Font](https://fonts.google.com/specimen/Cairo)** (OFL) | Arabic & Latin typography |

---

<div align="center">

### 👩‍💻 Project Creator | مصممة ومطورة المشروع

**Eng. Dalia Alkilani · م. داليا الكيلاني**  
*Computer Engineering Student · Robotics & Interactive Systems*

[![Instagram](https://img.shields.io/badge/Instagram-@dalia.alkilani-E4405F?style=flat-square&logo=instagram&logoColor=white)](https://www.instagram.com/dalia.alkilani/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Dalia%20Alkilani-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/dalia-al-kilani/)
[![GitHub](https://img.shields.io/badge/GitHub-Daliaalkilani-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/Daliaalkilani)
[![Email](https://img.shields.io/badge/Email-daliaalkelani@gmail.com-EA4335?style=flat-square&logo=gmail&logoColor=white)](mailto:daliaalkelani@gmail.com)

<br>

**❤️ سماء حماة... مو بس لعبة، رحلة فوق مدينتنا ومن قلبها!**  
*HAMA SKY... More than a game. A journey above our city, from its heart to the sky!*

✈️ Made with passion in **Hama, Syria**.

</div>
