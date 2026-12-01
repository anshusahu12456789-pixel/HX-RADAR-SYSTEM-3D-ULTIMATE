
#include <Servo.h>
#include <SoftwareSerial.h>

// HC-05 communication
// Arduino D7 receives HC-05 TX
// Arduino D8 transmits to HC-05 RX through a voltage divider
SoftwareSerial bluetooth(7, 8);

// Hardware pins
const byte SERVO_PIN = 6;
const byte TRIG_PIN = 9;
const byte ECHO_PIN = 10;

const byte GREEN_LED = 2;
const byte RED_LED = 3;
const byte YELLOW_LED = 4;
const byte BUZZER_PIN = 5;

Servo radarServo;

int currentAngle = 90;
int scanDirection = 1;

bool automaticScan = true;
bool buzzerEnabled = false;

unsigned long lastScanTime = 0;
unsigned long lastReadingTime = 0;

const unsigned long scanInterval = 50;
const unsigned long readingInterval = 150;

const int minimumAngle = 10;
const int maximumAngle = 170;

void setup() {
  Serial.begin(9600);
  bluetooth.begin(9600);

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

  pinMode(GREEN_LED, OUTPUT);
  pinMode(RED_LED, OUTPUT);
  pinMode(YELLOW_LED, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  radarServo.attach(SERVO_PIN);
  radarServo.write(currentAngle);

  digitalWrite(GREEN_LED, LOW);
  digitalWrite(RED_LED, LOW);
  digitalWrite(YELLOW_LED, HIGH);
  digitalWrite(BUZZER_PIN, LOW);

  bluetooth.println("HX_RADAR_READY");
  Serial.println("HX_RADAR_READY");
}

void loop() {
  readBluetoothCommands();

  if (automaticScan) {
    updateAutomaticScan();
  }

  if (millis() - lastReadingTime >= readingInterval) {
    lastReadingTime = millis();
    measureDistance();
  }
}

void readBluetoothCommands() {
  while (bluetooth.available()) {
    String command = bluetooth.readStringUntil('\n');
    command.trim();
    handleCommand(command);
  }
}

void handleCommand(String command) {
  if (command == "STATUS") {
    bluetooth.println("HX_RADAR_READY");
  }

  else if (command == "RED_ON") {
    digitalWrite(RED_LED, HIGH);
  }
  else if (command == "RED_OFF") {
    digitalWrite(RED_LED, LOW);
  }

  else if (command == "GREEN_ON") {
    digitalWrite(GREEN_LED, HIGH);
  }
  else if (command == "GREEN_OFF") {
    digitalWrite(GREEN_LED, LOW);
  }

  else if (command == "YELLOW_ON") {
    digitalWrite(YELLOW_LED, HIGH);
  }
  else if (command == "YELLOW_OFF") {
    digitalWrite(YELLOW_LED, LOW);
  }

  else if (command == "BUZZER_ON") {
    buzzerEnabled = true;
    digitalWrite(BUZZER_PIN, HIGH);
  }
  else if (command == "BUZZER_OFF") {
    buzzerEnabled = false;
    digitalWrite(BUZZER_PIN, LOW);
  }

  else if (command == "RADAR_AUTO") {
    automaticScan = true;
  }
  else if (command == "RADAR_MANUAL") {
    automaticScan = false;
  }
  else if (command == "RADAR_LEFT") {
    automaticScan = false;
    moveServo(10);
  }
  else if (command == "RADAR_RIGHT") {
    automaticScan = false;
    moveServo(170);
  }
  else if (command == "RADAR_CENTER") {
    automaticScan = false;
    moveServo(90);
  }
  else if (command == "RADAR_STOP") {
    automaticScan = false;
    digitalWrite(YELLOW_LED, LOW);
  }

  bluetooth.print("COMMAND_RECEIVED:");
  bluetooth.println(command);
}

void moveServo(int angle) {
  currentAngle = constrain(angle, 0, 180);
  radarServo.write(currentAngle);
}

void updateAutomaticScan() {
  if (millis() - lastScanTime < scanInterval) {
    return;
  }

  lastScanTime = millis();

  currentAngle += scanDirection * 2;

  if (currentAngle >= maximumAngle) {
    currentAngle = maximumAngle;
    scanDirection = -1;
  }

  if (currentAngle <= minimumAngle) {
    currentAngle = minimumAngle;
    scanDirection = 1;
  }

  radarServo.write(currentAngle);

  digitalWrite(YELLOW_LED, HIGH);
}

void measureDistance() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(3);

  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);

  digitalWrite(TRIG_PIN, LOW);

  unsigned long duration = pulseIn(ECHO_PIN, HIGH, 25000UL);

  if (duration == 0) {
    return;
  }

  float distance = duration * 0.0343 / 2.0;

  if (distance <= 0 || distance > 400) {
    return;
  }

  bluetooth.print("DISTANCE:");
  bluetooth.print(distance, 1);

  bluetooth.print(",ANGLE:");
  bluetooth.print(currentAngle);

  bluetooth.print(",DETECTION:1");

  bluetooth.println();

  if (distance <= 20) {
    digitalWrite(RED_LED, HIGH);
    digitalWrite(GREEN_LED, LOW);
  } else {
    digitalWrite(RED_LED, LOW);
    digitalWrite(GREEN_LED, HIGH);
  }
}
