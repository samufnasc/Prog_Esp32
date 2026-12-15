# Roteiro de testes

Registrar cada teste com data, distância e resultado. Em projeto de alcance, o número anotado vale mais que a impressão.

## Bancada

| Data | Etapa | Resultado | Observações |
| --- | --- | --- | --- |
| | 1. ESP32-CAM com CameraWebServer original | | Resolução/FPS: |
| | 2. T-Camera S3 com CameraWebServer adaptado | | Resolução/FPS: |
| | 3. Portal central no ar (`ESP32-Florestal`) | | |
| | 4. Duas câmeras na rede do central, alternando pelo celular | | |

## Alcance direto (sem repetidor)

Medir com a câmera fixa e o celular/central se afastando, em linha reta quando possível.

| Data | Local | Distância | RSSI (dBm) | Resolução | FPS aprox. | Atraso percebido | Resultado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | QVGA | | | |
| | | | | VGA | | | |
| | | | | SVGA | | | |

## Alcance com repetidor

Um salto por vez. Anotar a posição de cada nó.

| Data | Saltos | Distância total | Resolução | FPS aprox. | Atraso percebido | Resultado |
| --- | --- | --- | --- | --- | --- | --- |
| | 1 | | VGA | | | |
| | 2 | | VGA | | | |

## Critérios para avançar de etapa

- Etapa 1 e 2: vídeo estável por pelo menos 5 minutos no navegador, sem reiniciar a placa.
- Etapa 4: trocar de câmera pelo portal sem precisar trocar de rede no celular.
- Etapa 6: um salto de repetidor mantém vídeo utilizável (imagem atualizando, mesmo que com poucos FPS) numa distância maior que a do alcance direto medido.
