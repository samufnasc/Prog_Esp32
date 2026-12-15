# Projeto ESP32 Cam Florestal

Projeto em etapas para visualizar, pelo celular e sem internet, as imagens de duas câmeras ESP32, e depois aumentar o alcance do sinal com repetidores.

## Objetivo

1. Um ESP32-S3 central cria a rede Wi-Fi **ESP32-Florestal**.
2. O celular conecta nessa rede e abre o portal em `http://192.168.4.1`.
3. As duas câmeras conectam na mesma rede como clientes (STA), com IP fixo.
4. No portal, a pessoa escolhe qual câmera quer assistir. O vídeo vem direto da câmera escolhida, sem passar pelo ESP32 central, para não desperdiçar banda.
5. Depois que as câmeras estiverem dominadas, repetidores ESP32 entram entre o central e as câmeras para levar a imagem o mais longe possível, medindo distância, sinal e qualidade a cada salto.

## Hardware previsto

| Papel | Placa | IP planejado |
| --- | --- | --- |
| Central / portal | ESP32-S3 (o mesmo do teste do chat AP) | `192.168.4.1` |
| Câmera 1 | ESP32-CAM (confirmar se é AI Thinker) | `192.168.4.100` |
| Câmera 2 | LilyGO T-Camera S3 | `192.168.4.101` |
| Repetidor(es) | ESP32 Dev Module | A definir nos testes de alcance |

## Estrutura

```text
Projeto_ESP32_Cam_Florestal/
├── Central_AP_Portal/
│   └── Central_AP_Portal.ino   # Rede AP + portal para escolher a câmera
├── Camera_ESP32CAM/
│   └── README.md               # Etapa da câmera ESP32-CAM
├── Camera_TCameraS3/
│   └── README.md               # Etapa da LilyGO T-Camera S3
├── Repetidor/
│   └── README.md               # Pesquisa e plano dos repetidores
└── docs/
    ├── arquitetura.md
    ├── hardware-e-configuracao.md
    └── roteiro-de-testes.md
```

## Etapas

- [ ] **Etapa 0 — Conferir o hardware:** modelo e versão exatos das duas câmeras, alimentação e antenas.
- [ ] **Etapa 1 — ESP32-CAM sozinha:** rodar o `CameraWebServer` original e ver o vídeo no navegador.
- [ ] **Etapa 2 — T-Camera S3 sozinha:** acertar pinos, PSRAM e configurações da placa até ver o vídeo. É a etapa mais delicada.
- [ ] **Etapa 3 — Portal central:** ESP32-S3 cria a rede `ESP32-Florestal` e serve a página de escolha das câmeras, já no layout base do projeto.
- [ ] **Etapa 4 — Câmeras na rede do central:** as duas câmeras conectam como clientes, com IP fixo, e o celular alterna entre elas pelo portal.
- [ ] **Etapa 5 — Medir o alcance direto:** distância, RSSI, resolução, FPS e atraso, sem repetidor.
- [ ] **Etapa 6 — Um repetidor:** testar um salto de repetição e medir quanto se ganha em distância e quanto se perde em qualidade.
- [ ] **Etapa 7 — Mais repetidores e campo:** só depois de medir um salto. Inclui alimentação, caixa de proteção e reconexão automática.

## Regras do projeto

- Uma etapa de cada vez: nada de repetidor antes de as duas câmeras funcionarem na bancada.
- Toda página web usa o layout base em [`../templates/layout_esp32.html`](../templates/layout_esp32.html), adaptado e leve, sem depender de internet.
- Resolução de vídeo começa baixa (QVGA/VGA) e só sobe se o alcance permitir. Para ir longe, imagem menor e estável vale mais que imagem grande travando.
- Cada teste de alcance é registrado em [`docs/roteiro-de-testes.md`](docs/roteiro-de-testes.md).
