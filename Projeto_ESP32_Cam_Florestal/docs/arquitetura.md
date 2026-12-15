# Arquitetura

## Desenho inicial (bancada)

```text
                         rede Wi-Fi ESP32-Florestal
                    (criada pelo ESP32-S3 central, AP)

   Celular  ─────────────┐
                         │
   ESP32-S3 central ─────┤  192.168.4.1   portal de escolha
                         │
   ESP32-CAM ────────────┤  192.168.4.100 vídeo em :81/stream
                         │
   T-Camera S3 ──────────┘  192.168.4.101 vídeo em :81/stream
```

- O central só cria a rede e serve o portal. Ele **não** retransmite o vídeo.
- Ao escolher uma câmera, o navegador do celular abre o stream MJPEG direto no IP da câmera. Isso evita gastar a banda do central duas vezes com o mesmo vídeo.
- As câmeras usam IP fixo para o portal sempre saber onde elas estão.
- Uma câmera por vez na tela. Assistir às duas ao mesmo tempo dobra o consumo de banda e fica para depois, se fizer sentido.

## Por que as câmeras não criam a rede?

Se cada câmera criasse sua própria rede AP, o celular teria que trocar de rede para trocar de câmera, e o central, com um único rádio, não conseguiria conectar nas duas redes ao mesmo tempo. Com o central criando a rede e as câmeras como clientes, todo mundo fica na mesma rede e o celular escolhe a câmera na página.

## O problema do alcance

Wi-Fi de ESP32 é 2,4 GHz, com um único rádio por placa. Em área florestal, árvores, umidade e relevo derrubam o sinal rápido. As alavancas, em ordem de custo-benefício:

1. **Posição e antena:** altura, linha de visada e orientação da antena costumam ganhar mais que qualquer código. Placas com antena externa e antena direcional são candidatas naturais.
2. **Vídeo mais leve:** QVGA/VGA, qualidade JPEG mais comprimida e FPS limitado reduzem muito a banda necessária. Para monitoramento florestal, poucos FPS estáveis servem.
3. **Canal limpo:** fixar canal 1, 6 ou 11, o menos congestionado do local.
4. **Repetidores:** cada salto estende a distância, mas o mesmo rádio recebe e retransmite no mesmo canal, então a banda cai e o atraso sobe a cada salto. Um repetidor ESP32 típico entrega algo na faixa de 5 a 15 Mbps em boas condições, suficiente para um stream leve, não para vários streams pesados.

## Repetidor: o que vamos testar

Existem dois caminhos conhecidos para ESP32 como repetidor:

- **Roteador NAT (AP + STA):** o repetidor conecta na rede do central como cliente e cria outra rede para as câmeras, com outra faixa de IP. Funciona, mas o celular, que está na rede do central, não enxerga direto os IPs das câmeras atrás do NAT. Precisa de redirecionamento de portas ou de um relay de vídeo no repetidor.
- **Repetidor de camada 2 (bridge):** tenta manter todo mundo na mesma rede, sem NAT. É mais transparente para os IPs, mas o suporte no ESP32 ainda é experimental.

Plano: na Etapa 6, testar um único salto com a solução mais simples que funcionar na bancada, medir distância/FPS/atraso e só então decidir a topologia para vários saltos. Nada de montar a cadeia inteira no escuro.

Topologia de campo imaginada:

```text
Celular ── Central ── Repetidor 1 ── Repetidor 2 ── Câmeras
              (cada salto medido antes de adicionar o próximo)
```

## Energia e campo (etapas finais)

- ESP32-CAM é sensível a queda de tensão: fonte de 5 V firme, com corrente de sobra, evita reinícios e falha de câmera.
- Em campo: bateria dimensionada pelo consumo medido, caixa vedada, proteção contra umidade e insetos, e firmware que reconecta sozinho se a rede cair.
- Verificar permissão de instalação no local e cuidado com bateria em área florestal.
