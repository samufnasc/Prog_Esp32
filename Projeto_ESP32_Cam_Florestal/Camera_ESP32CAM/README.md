# Câmera 1 — ESP32-CAM

Etapa 1 do projeto: fazer esta câmera funcionar sozinha, antes de qualquer integração.

## Plano

1. Confirmar se a placa é **AI Thinker ESP32-CAM** (foto da frente e do verso ajuda).
2. Abrir o exemplo oficial `CameraWebServer` da Arduino IDE (o arquivo enviado pelo Samuel é a base).
3. Em `board_config.h`, deixar ativo apenas `#define CAMERA_MODEL_AI_THINKER`.
4. Configurar a placa conforme [`../docs/hardware-e-configuracao.md`](../docs/hardware-e-configuracao.md), com Partition Scheme **Huge APP**.
5. Primeiro teste do jeito mais simples: câmera conectando no Wi-Fi de casa (STA), abrir o IP dela no navegador e ver o vídeo.
6. Anotar resolução, FPS percebido e qualquer erro no Monitor Serial em [`../docs/roteiro-de-testes.md`](../docs/roteiro-de-testes.md).

## Depois que funcionar sozinha

- Trocar o Wi-Fi de casa pela rede `ESP32-Florestal` do central, com IP fixo `192.168.4.100`.
- Reduzir a resolução inicial para VGA (ou QVGA nos testes de alcance) e ajustar a qualidade JPEG.
- Página da câmera no layout base do projeto, mantendo o stream em `:81/stream` para o portal central continuar simples.
