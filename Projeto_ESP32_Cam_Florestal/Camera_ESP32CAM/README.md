# Câmera 1 — ESP32-CAM (AI Thinker)

Confirmado pelo Samuel em 2026-12-15: a placa é **AI Thinker** e já funcionou em testes anteriores com `CAMERA_MODEL_AI_THINKER`.

Sketch pronto para teste nesta pasta: `Camera_ESP32CAM.ino`, baseado no exemplo `CameraWebServer` da Espressif (Apache License 2.0, avisos de copyright mantidos nos arquivos originais).

## O que foi adaptado

- `board_config.h` com **CAMERA_MODEL_AI_THINKER** ativo (o arquivo original vinha com ESP_EYE).
- Wi-Fi como cliente da rede **ESP32-Florestal** do central, senha `12345678`.
- IP fixo **192.168.4.100**, para o portal central encontrar a câmera.
- Resolução inicial **VGA**, pensando em banda e alcance.
- Se o central estiver desligado, a câmera não trava: ela continua tentando reconectar sozinha e avisa no Monitor Serial.

## Como testar

1. Grave primeiro o `Central_AP_Portal` no ESP32-S3 e deixe ele ligado, criando a rede `ESP32-Florestal`.
2. Na Arduino IDE, abra `Camera_ESP32CAM.ino` desta pasta. As abas `app_httpd.cpp`, `board_config.h`, `camera_index.h`, `camera_pins.h` e `partitions.csv` fazem parte do sketch.
3. Configure: placa **AI Thinker ESP32-CAM**, Partition Scheme **Huge APP (3MB No OTA/1MB SPIFFS)**, porta correta.
4. Grave na ESP32-CAM e abra o Monitor Serial em **115200**. Deve aparecer a conexão na rede e o endereço `http://192.168.4.100`.
5. No celular, conecte na rede **ESP32-Florestal** (senha `12345678`), abra o portal **http://192.168.4.1** e toque em **Câmera 1**.
6. Se quiser testar a câmera isolada do portal, abra direto **http://192.168.4.100** no navegador do celular.

## Se der problema

- **Erro ao iniciar a câmera:** conferir flat da câmera, alimentação de 5 V firme e modelo AI Thinker ativo.
- **Não conecta no Wi-Fi:** conferir se o central está ligado e criando a rede `ESP32-Florestal`.
- **Portal abre, mas o vídeo não:** abrir `http://192.168.4.100` direto. Se abrir, o problema está no portal; se não abrir, está na câmera ou na rede.
- **Imagem travando:** baixar a resolução para QVGA na página da câmera ou no sketch (`FRAMESIZE_QVGA`).

Anotar o resultado em [`../docs/roteiro-de-testes.md`](../docs/roteiro-de-testes.md).
