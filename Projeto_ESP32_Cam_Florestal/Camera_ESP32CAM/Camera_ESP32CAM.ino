// Camera_ESP32CAM - Projeto ESP32 Cam Florestal (Camera 1)
//
// Baseado no exemplo CameraWebServer da Espressif (Apache License 2.0),
// adaptado para o projeto:
//   - Placa AI Thinker ESP32-CAM (modelo definido em board_config.h)
//   - Conecta como cliente (STA) na rede do ESP32-S3 central
//   - IP fixo 192.168.4.100, para o portal central encontrar a camera
//   - Resolucao inicial VGA, pensando em alcance e banda
//
// Antes de gravar, na Arduino IDE:
//   Placa: AI Thinker ESP32-CAM
//   Partition Scheme: Huge APP (3MB No OTA/1MB SPIFFS)
//   Monitor Serial: 115200 baud
//
// Ordem de ligacao no teste:
//   1. Ligue o ESP32-S3 central (rede ESP32-Florestal no ar).
//   2. Ligue esta camera. Ela conecta na rede do central.
//   3. No celular, abra o portal http://192.168.4.1 e escolha a Camera 1,
//      ou abra direto http://192.168.4.100

#include <Arduino.h>
#include "esp_camera.h"
#include <WiFi.h>

#include "board_config.h"

// Rede criada pelo ESP32-S3 central (Central_AP_Portal).
const char *ssid = "ESP32-Florestal";
const char *password = "12345678";

// IP fixo desta camera na rede do central.
const IPAddress IP_CAMERA(192, 168, 4, 100);
const IPAddress IP_GATEWAY(192, 168, 4, 1);
const IPAddress MASCARA(255, 255, 255, 0);

void startCameraServer();
void setupLedFlash();

void conectarWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.config(IP_CAMERA, IP_GATEWAY, MASCARA);
  WiFi.setSleep(false);
  WiFi.setAutoReconnect(true);
  WiFi.begin(ssid, password);

  Serial.print("Conectando na rede ");
  Serial.print(ssid);

  // Espera ate 20 segundos. Se o central ainda nao estiver ligado,
  // a camera continua tentando sozinha (auto-reconnect) e o servidor
  // de video ja fica no ar para quando a rede aparecer.
  unsigned long inicio = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - inicio < 20000) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("Wi-Fi conectado. Camera em http://");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("Rede do central ainda nao encontrada.");
    Serial.println("Ligue o ESP32-S3 central; a camera reconecta sozinha.");
  }
}

void setup() {
  Serial.begin(115200);
  Serial.setDebugOutput(true);
  Serial.println();

  camera_config_t config;
  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer = LEDC_TIMER_0;
  config.pin_d0 = Y2_GPIO_NUM;
  config.pin_d1 = Y3_GPIO_NUM;
  config.pin_d2 = Y4_GPIO_NUM;
  config.pin_d3 = Y5_GPIO_NUM;
  config.pin_d4 = Y6_GPIO_NUM;
  config.pin_d5 = Y7_GPIO_NUM;
  config.pin_d6 = Y8_GPIO_NUM;
  config.pin_d7 = Y9_GPIO_NUM;
  config.pin_xclk = XCLK_GPIO_NUM;
  config.pin_pclk = PCLK_GPIO_NUM;
  config.pin_vsync = VSYNC_GPIO_NUM;
  config.pin_href = HREF_GPIO_NUM;
  config.pin_sccb_sda = SIOD_GPIO_NUM;
  config.pin_sccb_scl = SIOC_GPIO_NUM;
  config.pin_pwdn = PWDN_GPIO_NUM;
  config.pin_reset = RESET_GPIO_NUM;
  config.xclk_freq_hz = 20000000;
  config.frame_size = FRAMESIZE_UXGA;
  config.pixel_format = PIXFORMAT_JPEG;
  config.grab_mode = CAMERA_GRAB_WHEN_EMPTY;
  config.fb_location = CAMERA_FB_IN_PSRAM;
  config.jpeg_quality = 12;
  config.fb_count = 1;

  if (psramFound()) {
    config.jpeg_quality = 12;
    config.fb_count = 2;
    config.grab_mode = CAMERA_GRAB_LATEST;
  } else {
    config.frame_size = FRAMESIZE_SVGA;
    config.fb_location = CAMERA_FB_IN_DRAM;
    Serial.println("PSRAM nao encontrada: resolucao e buffers reduzidos.");
  }

  esp_err_t err = esp_camera_init(&config);
  if (err != ESP_OK) {
    Serial.printf("Falha ao iniciar a camera, erro 0x%x\n", err);
    Serial.println("Confira: modelo AI Thinker em board_config.h, flat da camera e alimentacao de 5V firme.");
    return;
  }

  sensor_t *s = esp_camera_sensor_get();
  if (s->id.PID == OV3660_PID) {
    s->set_vflip(s, 1);
    s->set_brightness(s, 1);
    s->set_saturation(s, -2);
  }

  // Resolucao de trabalho do projeto: VGA equilibra imagem e banda.
  // Para testes de alcance, experimente QVGA; para qualidade, SVGA.
  s->set_framesize(s, FRAMESIZE_VGA);

#if defined(LED_GPIO_NUM)
  setupLedFlash();
#endif

  conectarWiFi();
  startCameraServer();

  Serial.println("Servidor da camera no ar.");
  Serial.println("Portal central: http://192.168.4.1");
  Serial.println("Camera direta:  http://192.168.4.100");
  Serial.println("Stream direto:  http://192.168.4.100:81/stream");
}

void loop() {
  static bool estavaConectado = false;
  bool conectado = WiFi.status() == WL_CONNECTED;

  if (conectado && !estavaConectado) {
    Serial.print("Wi-Fi (re)conectado. Camera em http://");
    Serial.println(WiFi.localIP());
  }
  if (!conectado && estavaConectado) {
    Serial.println("Wi-Fi caiu. Tentando reconectar...");
  }
  estavaConectado = conectado;

  delay(1000);
}
