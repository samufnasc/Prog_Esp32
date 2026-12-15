# Câmera 2 — LilyGO T-Camera S3

Etapa 2 do projeto, a mais delicada: fazer a T-Camera S3 entregar vídeo no navegador.

## Plano

1. Confirmar o modelo exato impresso na placa: **T-Camera S3** ou **T-Camera Plus S3**. Os pinos da câmera são diferentes entre elas.
2. Configurar a Arduino IDE conforme [`../docs/hardware-e-configuracao.md`](../docs/hardware-e-configuracao.md): ESP32S3 Dev Module, **PSRAM em OPI**, flash de 16 MB e partição de 16M.
3. Partir do `CameraWebServer`, trocando os pinos pelos da T-Camera S3 (tabela no documento de hardware). O exemplo oficial não traz essa placa pronta, então essa adaptação é o coração da etapa.
4. Começar em resolução baixa (QVGA/VGA), sem OLED e sem PIR. Primeiro a câmera, depois os periféricos.
5. Se a inicialização da câmera falhar, revisar nesta ordem: PSRAM, pinos, alimentação e versão da placa. Guardar a mensagem completa do Monitor Serial para análise.
6. Anotar o resultado em [`../docs/roteiro-de-testes.md`](../docs/roteiro-de-testes.md).

## Depois que funcionar sozinha

- Conectar na rede `ESP32-Florestal` do central, com IP fixo `192.168.4.101`.
- Página no layout base do projeto, stream em `:81/stream`.
- Só então avaliar OLED (mostrar IP/estado) e PIR (acordar/detectar movimento), confirmando antes o compartilhamento de pinos.
