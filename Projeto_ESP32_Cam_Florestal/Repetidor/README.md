# Repetidor de sinal

Etapas 6 e 7 do projeto. Só entra em cena depois que as duas câmeras e o portal funcionarem na bancada e o alcance direto estiver medido.

## O que já sabemos

- ESP32 tem um único rádio 2,4 GHz. Como repetidor (AP + STA ao mesmo tempo), ele recebe e retransmite no mesmo canal: a banda cai e o atraso sobe a cada salto.
- Firmware de roteador NAT para ESP32 entrega, em boas condições, algo entre 5 e 15 Mbps. Dá para um stream de vídeo leve (QVGA/VGA com FPS moderado), não para vários streams pesados.
- Com NAT, as câmeras atrás do repetidor ficam em outra faixa de IP e o celular não as enxerga direto. É preciso redirecionamento de portas ou um relay que busque o vídeo na câmera e entregue ao central/portal.
- Repetidor de camada 2 (bridge, mesma rede) existe de forma experimental e pode simplificar os IPs, mas precisa ser validado na bancada.

## Experimento planejado (um salto)

1. Central e câmera na maior distância em que o vídeo ainda funciona direto. Anotar distância, RSSI e FPS.
2. Colocar um ESP32 Dev Module como repetidor no meio do caminho.
3. Repetir a medição afastando a câmera até o vídeo degradar. Anotar o ganho real de distância e a perda de FPS/atraso.
4. Só com esse número na mão, decidir: mais repetidores, antenas melhores, vídeo mais leve ou outra topologia.

## Referências

- ESP32 NAT Router: https://github.com/martin-ger/esp32_nat_router
- Arquitetura e justificativas: [`../docs/arquitetura.md`](../docs/arquitetura.md)
