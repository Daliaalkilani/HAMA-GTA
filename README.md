# ✈️ سماء حماة | HAMA SKY

### لعبة طيران ثلاثية الأبعاد فوق مدينة حماة الحقيقية

### A 3D Flight Game Over the Real City of Hama, Syria

\<p align="center">
&#x20; \<img src="1-cover.webp" alt="Hama Sky - Main Cover" width="100%">
\</p>

\<p align="center">
&#x20; \<b>حلّق فوق حماة، اكتشف معالمها، وتحكّم بطائرتك بإمالة حساس Arduino!\</b>
&#x20; \<br>
&#x20; \<b>Fly over Hama, explore its landmarks, and control your aircraft using an Arduino gyroscope!\</b>
\</p>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/3D-Flight%20Simulation-blue](https://img.shields.io/badge/3D-Flight%20Simulation-blue)" alt="3D Flight">
&#x20; \<img src="[https://img.shields.io/badge/Arduino-Uno-00979D](https://img.shields.io/badge/Arduino-Uno-00979D)" alt="Arduino Uno">
&#x20; \<img src="[https://img.shields.io/badge/Sensor-MPU--6050-orange](https://img.shields.io/badge/Sensor-MPU--6050-orange)" alt="MPU6050">
&#x20; \<img src="[https://img.shields.io/badge/Engine-three.js-black](https://img.shields.io/badge/Engine-three.js-black)" alt="Three.js">
&#x20; \<img src="[https://img.shields.io/badge/Platform-Web-green](https://img.shields.io/badge/Platform-Web-green)" alt="Web">
\</p>

---

# 🇸🇾 النسخة العربية

## 🌍 عن المشروع

**سماء حماة** هي لعبة محاكاة طيران ثلاثية الأبعاد تتيح للاعب استكشاف مدينة حماة السورية من منظور جوي، باستخدام خريطة المدينة الحقيقية وتفاصيلها العمرانية.

تجمع اللعبة بين عالم ثلاثي الأبعاد، والتحكم الفيزيائي باستخدام حساس الجايروسكوب MPU-6050 المتصل بلوحة Arduino Uno، بالإضافة إلى إمكانية استكشاف المدينة سيراً على الأقدام.

طيارتك بإيدك حرفياً! بمجرد إمالة الحساس، تستجيب الطائرة لحركتك، لتعيش تجربة طيران تفاعلية فوق مدينتك.

## ✨ مميزات المشروع

- ✈️ **طيران ثلاثي الأبعاد:** استكشف مدينة حماة من الجو بحرية.
- 🎮 **تحكم حقيقي بالحركة:** تحكّم بالطائرة باستخدام MPU-6050 وArduino Uno.
- 🏙️ **مدينة حقيقية:** شوارع ومبانٍ ومعالم مستوحاة من خريطة OpenStreetMap.
- 🌙 **وضع ليلي:** أضواء الشوارع والنوافذ وسماء ليلية.
- 🚶‍♀️ **وضع المشي:** انزل من الطائرة وتجول في شوارع حماة.
- 🌊 **استكشاف نهر العاصي:** اكتشف النواعير والنهر ومحيطهما.
- 🏆 **نظام المهمات:** ست مهمات بتحديات ووقت ونجوم.
- 📍 **التنقل السريع:** انتقل بين المعالم الرئيسية للمدينة.
- 📱 **دعم الموبايل:** التحكم بإمالة الهاتف أو السحب بالإصبع.

## 🖼️ معرض صور المشروع

### 1. واجهة المشروع الرئيسية

\<p align="center">
&#x20; \<img src="1-cover.webp" alt="Hama Sky Main Cover" width="100%">
\</p>

### 2. استكشاف مدينة حماة

\<p align="center">
&#x20; \<img src="2-city.webp" alt="Hama City 3D Environment" width="100%">
\</p>

### 3. النواعير ونهر العاصي

\<p align="center">
&#x20; \<img src="3-noria.webp" alt="Hama Noria and Orontes River" width="100%">
\</p>

### 4. عالم مفتوح والطيران الحر

\<p align="center">
&#x20; \<img src="4-world.webp" alt="Open World Flight" width="100%">
\</p>

### 5. وضع المشي والاستكشاف

\<p align="center">
&#x20; \<img src="5-walk.webp" alt="Walking Mode in Hama" width="100%">
\</p>

### 6. الوضع الليلي

\<p align="center">
&#x20; \<img src="6-night.webp" alt="Hama Night Mode" width="100%">
\</p>

---

## 🎮 طريقة التشغيل

1. افتح الملف `hama-sky.html` باستخدام متصفح Chrome أو Edge.
2. اضغط على **ابدأ الرحلة** لبدء الطيران.
3. أو اضغط على **تمشّى بحماة** للدخول إلى وضع المشي.

> اللعبة مصممة للعمل محلياً دون الحاجة إلى اتصال بالإنترنت وفق إعدادات المشروع.

## 🔌 التحكم باستخدام Arduino وMPU-6050

يمكن التحكم بالطائرة من خلال إمالة حساس الجايروسكوب MPU-6050 المتصل بلوحة Arduino Uno.

### مخطط التوصيل الإلكتروني

\<p align="center">
&#x20; \<img src="7-hw\.webp" alt="MPU6050 Arduino Uno Wiring Diagram" width="100%">
\</p>

### جدول التوصيلات

| MPU-6050 / Component | Arduino Uno |
| -------------------- | ----------- |
| VCC                  | 5V          |
| GND                  | GND         |
| SDA                  | A4          |
| SCL                  | A5          |
| Push Button          | D2 and GND  |

### خطوات الإعداد

1. وصّل الحساس والزر حسب مخطط التوصيل.
2. افتح ملف `HamaSky/HamaSky.ino`.
3. ارفع الكود على Arduino Uno.
4. لا يحتاج كود الأردوينو إلى أي مكتبات إضافية.
5. افتح اللعبة واضغط على **وصّل الأردوينو**.
6. اختر منفذ الاتصال COM.
7. أبقِ الحساس مستوياً لمدة ثانية لمعايرة الاتجاه.

### طريقة التحكم

| حركة الحساس       | استجابة الطائرة |
| ----------------- | --------------- |
| إمالة اليمين      | الالتفاف يميناً |
| إمالة اليسار      | الالتفاف يساراً |
| إمالة للأمام      | النزول          |
| إمالة للخلف       | الصعود          |
| الضغط على الزر D2 | التسريع         |

> **ملاحظة:** الاتصال التسلسلي مع Arduino يعمل على Chrome وEdge وOpera.

يمكن أيضاً استخدام إمالة الهاتف أو السحب بالإصبع للتحكم.

## 🏆 نظام المهمات

تحتوي اللعبة على ست مهمات، لكل منها وقت وتقييم بالنجوم، ويتم فتح المهمة التالية بعد إكمال السابقة.

1. سباق الحلقات.
2. البالونات.
3. مصوّر المهرجان.
4. حلاوة الجبن.
5. سباق العاصي.
6. العاصفة.

- السهم الأصفر يرشد اللاعب إلى الهدف.
- عند الاصطدام يعود اللاعب إلى آخر نقطة وتُخصم 5 ثوانٍ.
- الحصول على ثلاث نجوم يتطلب إنهاء المهمة بسرعة ودون اصطدام.

## 🚶‍♀️ وضع المشي

يمكن مغادرة الطائرة واستكشاف المدينة سيراً على الأقدام باستخدام لوحة المفاتيح والماوس.

- الحركة والركض والقفز.
- السباحة في نهر العاصي.
- تحريك الكاميرا باستخدام الماوس.
- التنقل السريع بين المعالم باستخدام زر الموقع أو حرف `T`.

## ⌨️ اختصارات لوحة المفاتيح

الكيبورد مقفول في وضع الطيران افتراضياً.

لفتحه أو إغلاقه استخدم:

`Ctrl + Shift + K`

### التحكم بالطيران

| المفتاح    | الوظيفة                  |
| ---------- | ------------------------ |
| Arrow Keys | الالتفاف والصعود والنزول |
| Shift      | التسريع                  |
| Enter      | بدء الرحلة               |

### التحكم بالمشي

| المفتاح       | الوظيفة        |
| ------------- | -------------- |
| W / A / S / D | الحركة         |
| Arrow Keys    | الحركة         |
| Shift         | الركض          |
| Space         | القفز          |
| Mouse         | تحريك الكاميرا |
| T             | التنقل السريع  |
| Esc           | الاستراحة      |

---

# 🇬🇧 English Version

## 🌍 About the Project

**HAMA SKY** is a 3D flight simulation game that lets players explore the real city of Hama, Syria, from an aerial perspective.

The project combines a 3D interactive environment, real-world city mapping, and hardware-based motion control using an MPU-6050 gyroscope connected to an Arduino Uno.

Players can fly over the city, discover its landmarks, complete challenges, and even leave the aircraft to explore the streets on foot.

**Your aircraft responds to your movements!** Tilt the physical gyroscope and watch your virtual aircraft follow your motion.

## ✨ Key Features

- ✈️ **3D Flight Simulation:** Freely explore Hama from the sky.
- 🎮 **Gyroscope-Based Control:** Control aircraft movement using MPU-6050 and Arduino Uno.
- 🏙️ **Real City Environment:** Buildings, streets, and landmarks based on OpenStreetMap data.
- 🌙 **Night Mode:** Illuminated buildings, street lights, and a night sky.
- 🚶 **Walking Mode:** Leave the aircraft and explore the city on foot.
- 🌊 **Orontes River Exploration:** Discover the famous Norias and surrounding areas.
- 🏆 **Mission System:** Six timed missions with star-based scoring.
- 📍 **Fast Travel:** Quickly move between important city landmarks.
- 📱 **Mobile Support:** Tilt your phone or use touch controls.

## 🖼️ Project Gallery

The screenshots above showcase the main interface, 3D city environment, Norias, open-world flight, walking mode, and night mode.

## 🚀 How to Run

1. Open `hama-sky.html` using Google Chrome or Microsoft Edge.
2. Click **Start Flight** to begin flying.
3. Or select **Explore Hama on Foot** to enter walking mode.

> The game is designed to run locally without requiring an internet connection, according to the project's configuration.

## 🔌 Arduino Gyroscope Integration

HAMA SKY supports physical motion control through an MPU-6050 gyroscope connected to an Arduino Uno.

### Wiring Diagram

\<p align="center">
&#x20; \<img src="7-hw\.webp" alt="Arduino Uno and MPU6050 Wiring Diagram" width="100%">
\</p>

### Wiring Connections

| MPU-6050 / Component | Arduino Uno |
| -------------------- | ----------- |
| VCC                  | 5V          |
| GND                  | GND         |
| SDA                  | A4          |
| SCL                  | A5          |
| Push Button          | D2 and GND  |

### Setup Instructions

1. Connect the MPU-6050 sensor and push button according to the wiring diagram.
2. Open `HamaSky/HamaSky.ino`.
3. Upload the sketch to your Arduino Uno.
4. No additional Arduino libraries are required.
5. Open the game and click **Connect Arduino**.
6. Select the appropriate COM port.
7. Keep the sensor level for one second to calibrate its orientation.

### Motion Controls

| Sensor Movement | Aircraft Response |
| --------------- | ----------------- |
| Tilt Right      | Turn Right        |
| Tilt Left       | Turn Left         |
| Tilt Forward    | Descend           |
| Tilt Backward   | Ascend            |
| Press D2 Button | Boost             |

> **Note:** Arduino serial communication is supported in Chrome, Edge, and Opera.

Mobile users can also control the game by tilting their phones or dragging their fingers across the screen.

## 🏆 Mission System

The game features six progressive missions, each with a time limit and star-based scoring system.

1. Ring Race
2. Balloon Challenge
3. Festival Photographer
4. Hama Cheese Dessert
5. Orontes River Race
6. The Storm

- A yellow navigation arrow guides players toward their objectives.
- Collisions return the player to the last checkpoint and deduct five seconds.
- Earning three stars requires completing a mission quickly without collisions.

## 🚶 Walking Mode

Players can leave the aircraft and explore Hama on foot using keyboard and mouse controls.

- Walk, run, and jump through the streets.
- Swim in the Orontes River.
- Control the camera using the mouse.
- Fast-travel between landmarks using the location button or `T` key.

## ⌨️ Keyboard Controls

Keyboard controls are locked by default in flight mode.

Press:

`Ctrl + Shift + K`

to unlock or lock keyboard controls.

### Flight Controls

| Key        | Action                    |
| ---------- | ------------------------- |
| Arrow Keys | Turn, ascend, and descend |
| Shift      | Boost                     |
| Enter      | Start Flight              |

### Walking Controls

| Key           | Action      |
| ------------- | ----------- |
| W / A / S / D | Movement    |
| Arrow Keys    | Movement    |
| Shift         | Run         |
| Space         | Jump        |
| Mouse         | Look Around |
| T             | Fast Travel |
| Esc           | Pause       |

---

# 🛠️ Technologies Used

| Technology     | Purpose                          |
| -------------- | -------------------------------- |
| Three.js       | 3D graphics and rendering        |
| JavaScript     | Game logic and interactions      |
| HTML5          | Web application structure        |
| OpenStreetMap  | Real-world geographic data       |
| Arduino Uno    | Hardware controller              |
| MPU-6050       | Gyroscope and motion sensing     |
| Web Serial API | Browser-to-Arduino communication |

---

# 👩‍💻 Project Creator | مصممة ومطورة المشروع

**Eng. Dalia Alkilani | م. داليا الكيلاني**

Computer Engineering Student | صانعة محتوى تقني ومهتمة بالروبوتيك والأنظمة التفاعلية.

- **Instagram:** [@dalia.alkilani](https://www.instagram.com/dalia.alkilani/)
- **LinkedIn:** [Dalia Alkilani](https://www.linkedin.com/in/dalia-al-kilani/)
- **GitHub:** [Daliaalkilani](https://github.com/Daliaalkilani)
- **Email:** [daliaalkelani@gmail.com](mailto\:daliaalkelani@gmail.com)

---

\<p align="center">   \<b>❤️ سماء حماة... مو بس لعبة، رحلة فوق مدينتنا ومن قلبها!\</b>   \<br>   \<i>HAMA SKY... More than a game. A journey above our city, from its heart to the sky!\</i> \</p>

\<p align="center">   ✈️ Made with passion in Hama, Syria. \</p>
