// سماء حماة - يد تحكم الطيارة (نسخة مصلّحة 2026-12-06)
// MPU-6050:  VCC -> 5V   GND -> GND   SDA -> A4   SCL -> A5
// الزر: رجل على D2، والرجل التانية على GND (ما بدو مقاومة: INPUT_PULLUP)
// كل 20 مللي ثانية بيبعت سطر:  الميلان يمين/يسار , الميلان قدام/ورا , الزر     مثال: -12.4,5.1,0
// إذا الحساس ما رد بيبعت:  ERR,MPU   (يعني في سلك SDA/SCL/VCC/GND مو مزبوط) وبيضل يحاول لحالو
#include <Wire.h>

const int BTN = 2;
byte MPU = 0x68;                    // بيجرب 0x68 وبعدين 0x69 لحالو
bool ok = false;
float roll = 0, pitch = 0, gxOff = 0, gyOff = 0;
unsigned long lastT;

bool wr(byte reg, byte val) { Wire.beginTransmission(MPU); Wire.write(reg); Wire.write(val); return Wire.endTransmission() == 0; }

bool readMPU(int16_t &ax, int16_t &ay, int16_t &az, int16_t &gx, int16_t &gy) {
  Wire.beginTransmission(MPU); Wire.write(0x3B);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom(MPU, (byte)14) != 14) return false;
  ax = Wire.read() << 8 | Wire.read();
  ay = Wire.read() << 8 | Wire.read();
  az = Wire.read() << 8 | Wire.read();
  Wire.read(); Wire.read();
  gx = Wire.read() << 8 | Wire.read();
  gy = Wire.read() << 8 | Wire.read();
  Wire.read(); Wire.read();
  return true;
}

bool initMPU() {
  for (byte a = 0x68; a <= 0x69; a++) {
    MPU = a;
    if (wr(0x6B, 0) && wr(0x1A, 3)) {             // صحّي الحساس + فلتر ضد الرجفة
      delay(50);
      long sx = 0, sy = 0; int16_t ax, ay, az, gx, gy; int n = 0;
      for (int i = 0; i < 100; i++) { if (readMPU(ax, ay, az, gx, gy)) { sx += gx; sy += gy; n++; } delay(5); }
      if (n < 50) continue;
      gxOff = sx / (float)n; gyOff = sy / (float)n;
      readMPU(ax, ay, az, gx, gy);
      roll  = atan2(ay, az) * 57.2958;
      pitch = atan2(-ax, sqrt((float)ay * ay + (float)az * az)) * 57.2958;
      lastT = micros();
      return true;
    }
  }
  return false;
}

void setup() {
  Serial.begin(115200);
  pinMode(BTN, INPUT_PULLUP);
  Wire.begin();
  Wire.setClock(100000);
  Wire.setWireTimeout(3000, true);    // إذا سلك فلتان ما بيعلق الأردوينو
  Serial.println("HAMASKY");
  ok = initMPU();
}

void loop() {
  int btn = digitalRead(BTN) == LOW ? 1 : 0;
  int16_t ax, ay, az, gx, gy;
  if (!ok || !readMPU(ax, ay, az, gx, gy)) {
    ok = false;
    Serial.print("ERR,MPU,"); Serial.println(btn);
    Wire.clearWireTimeoutFlag();
    delay(300);
    ok = initMPU();
    return;
  }
  unsigned long now = micros();
  float dt = (now - lastT) / 1000000.0; lastT = now;
  if (dt > 0.2) dt = 0.2;
  float accRoll  = atan2(ay, az) * 57.2958;
  float accPitch = atan2(-ax, sqrt((float)ay * ay + (float)az * az)) * 57.2958;
  roll  = 0.96 * (roll  + (gx - gxOff) / 131.0 * dt) + 0.04 * accRoll;
  pitch = 0.96 * (pitch + (gy - gyOff) / 131.0 * dt) + 0.04 * accPitch;
  Serial.print(roll, 1); Serial.print(',');
  Serial.print(pitch, 1); Serial.print(',');
  Serial.println(btn);
  delay(20);
}
