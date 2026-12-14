// Prog_Esp32 - sketch inicial para ESP32 (Arduino IDE)
//
// Pisca o LED da placa sem travar o loop (sem delay) e
// imprime o estado no Monitor Serial (115200 baud).

#include "config.h"

unsigned long ultimoAlternar = 0;
bool ledLigado = false;

void setup() {
  Serial.begin(115200);
  delay(100);  // pequena espera só na inicialização

  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  Serial.println();
  Serial.println("Prog_Esp32 iniciado");
  Serial.print("LED no GPIO ");
  Serial.println(LED_PIN);
}

void loop() {
  unsigned long agora = millis();

  if (agora - ultimoAlternar >= INTERVALO_PISCAR_MS) {
    ultimoAlternar = agora;
    ledLigado = !ledLigado;
    digitalWrite(LED_PIN, ledLigado ? HIGH : LOW);

    Serial.print("LED ");
    Serial.println(ledLigado ? "ligado" : "desligado");
  }

  // Coloque aqui o restante do programa.
  // Evite delay() longos para não travar sensores, Wi-Fi e botões.
}
