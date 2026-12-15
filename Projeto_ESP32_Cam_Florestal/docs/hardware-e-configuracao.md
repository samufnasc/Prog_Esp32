# Hardware e configuração

> Conferir modelo e versão exatos das placas antes de gravar qualquer firmware. T-Camera S3 e T-Camera **Plus** S3 são placas diferentes, com pinos de câmera diferentes.

## ESP32-CAM (câmera 1)

Pressuposto inicial: placa **AI Thinker ESP32-CAM** com OV2640. Confirmar na placa.

Configuração na Arduino IDE:

| Item | Valor |
| --- | --- |
| Placa | AI Thinker ESP32-CAM |
| Partition Scheme | Huge APP (3MB No OTA/1MB SPIFFS) |
| PSRAM | Habilitada (já vem na definição da placa) |
| Monitor Serial | 115200 baud |

No exemplo `CameraWebServer`, o modelo é escolhido em `board_config.h`:

```cpp
#define CAMERA_MODEL_AI_THINKER
```

Cuidados:

- Alimentação de 5 V firme. Fonte fraca causa reinício, imagem quebrada e erro de inicialização da câmera.
- Sem placa programadora MB, a gravação usa adaptador USB-serial com GPIO0 ligado ao GND durante o upload.
- Conferir o flat da câmera bem encaixado e a trava fechada.
- Se for usar antena externa, conferir o jumper/resistor de seleção de antena da placa.

## LilyGO T-Camera S3 (câmera 2)

Placa com ESP32-S3FN16R8 (16 MB de flash, 8 MB de PSRAM), câmera OV2640, OLED SSD1306, sensor de presença PIR e microfone.

Configuração na Arduino IDE, conforme a documentação da LilyGO:

| Item | Valor |
| --- | --- |
| Placa | ESP32S3 Dev Module |
| USB CDC On Boot | Enable |
| CPU Frequency | 240 MHz (WiFi) |
| Flash Mode | QIO 80 MHz |
| Flash Size | 16MB (128Mb) |
| PSRAM | OPI PSRAM |
| Partition Scheme | 16M Flash (3MB APP/9.9MB FATFS) |
| Upload Mode | UART0/Hardware CDC |
| Upload Speed | 921600 |

Pinos da câmera OV2640 na T-Camera S3:

| Sinal | GPIO |
| --- | --- |
| XCLK | 38 |
| SIOD (SDA) | 5 |
| SIOC (SCL) | 4 |
| VSYNC | 8 |
| HREF | 18 |
| PCLK | 12 |
| D0 | 9 |
| D1 | 10 |
| D2 | 11 |
| D3 | 13 |
| D4 | 21 |
| D5 | 47 |
| D6 | 48 |
| D7 | 14 |
| PWDN / RESET | -1 (não usados) |

Observações:

- O OLED usa os mesmos GPIO 5 e 4 do barramento de controle da câmera (I2C/SCCB compartilhado).
- A documentação lista o PIR também no GPIO 21, que é o D4 da câmera. Antes de usar o PIR junto com a câmera, confirmar no esquema/exemplo oficial como isso é tratado. Na primeira etapa, PIR e OLED ficam de fora: só câmera e Wi-Fi.
- Se a câmera não inicializar, os suspeitos de sempre são: PSRAM fora de OPI, pinos de outra versão da placa e alimentação.

Referências:

- Documentação LilyGO T-Camera-S3: https://wiki.lilygo.cc/products/t-camera-series/t-camera-s3/
- Guia rápido LilyGO: https://wiki.lilygo.cc/products/t-camera-series/t-camera-s3/quick-start.html

## ESP32-S3 central

O mesmo das etapas anteriores. Configuração igual à do sketch do chat AP: placa ESP32S3 Dev Module, Monitor Serial em 115200. Ele cria a rede `ESP32-Florestal` e serve o portal em `192.168.4.1`.

## Rede planejada

| Dispositivo | Papel | IP |
| --- | --- | --- |
| ESP32-S3 central | AP + portal | 192.168.4.1 |
| Celular | Cliente | DHCP |
| ESP32-CAM | Cliente (STA) + stream | 192.168.4.100 |
| T-Camera S3 | Cliente (STA) + stream | 192.168.4.101 |

Senha inicial da rede, só para bancada: `12345678`. Trocar antes de qualquer uso em campo.
