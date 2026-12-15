# Prog_Esp32

Projetos e estudos de programação para ESP32 usando a Arduino IDE.

## Estrutura

```text
Prog_Esp32/
├── Prog_Esp32/
│   ├── Prog_Esp32.ino          # Sketch inicial (LED + Serial)
│   └── config.h                # Configurações do projeto (sem senhas reais)
├── Chat_AP_ESP32S3/
│   └── Chat_AP_ESP32S3.ino     # Chat por rede Wi-Fi AP no ESP32-S3
├── Projeto_ESP32_Cam_Florestal/
│   ├── Central_AP_Portal/      # Portal para escolher a câmera
│   ├── Camera_ESP32CAM/        # Etapa da câmera ESP32-CAM
│   ├── Camera_TCameraS3/       # Etapa da LilyGO T-Camera S3
│   ├── Repetidor/              # Plano dos repetidores de alcance
│   └── docs/                   # Arquitetura, hardware e testes
├── templates/
│   └── layout_esp32.html       # Layout base das páginas web (sem internet)
└── docs/
    ├── layout-base.md   # Identidade visual dos projetos
    ├── pinagem.md       # Mapa de pinos e ligações
    └── testes.md        # Registro de testes
```

## Como abrir na Arduino IDE

1. Instale o suporte a placas ESP32 na Arduino IDE (Gerenciador de Placas > `esp32` da Espressif).
2. Abra o arquivo `Prog_Esp32/Prog_Esp32.ino`.
3. Selecione a placa e a porta serial corretas em **Ferramentas**.
4. Clique em **Carregar** e abra o Monitor Serial em **115200 baud**.

## Sketch inicial

O sketch inicial pisca o LED da placa sem usar `delay()`, usando `millis()`, e imprime mensagens no Monitor Serial. É a base para evoluir sem travar o loop principal.

> Nem toda placa ESP32 tem LED no mesmo pino. Se o LED não piscar, ajuste `LED_PIN` em `Prog_Esp32/config.h` conforme a sua placa (muitas placas de desenvolvimento usam o GPIO 2).

## Chat por rede AP (ESP32-S3)

O sketch `Chat_AP_ESP32S3/Chat_AP_ESP32S3.ino` faz o ESP32-S3 criar a própria rede Wi-Fi e servir uma página de chat. Não precisa de internet nem de roteador.

1. Na Arduino IDE, abra `Chat_AP_ESP32S3/Chat_AP_ESP32S3.ino`.
2. Em **Ferramentas > Placa**, selecione **ESP32S3 Dev Module** (ou o modelo exato da sua placa, se existir).
3. Selecione a porta da placa e clique em **Carregar**.
4. No celular, conecte na rede **`ESP32-Chat`** com a senha **`12345678`**.
5. Abra o navegador em **http://192.168.4.1** e envie uma mensagem.

Observações:

- O celular pode avisar que a rede está "sem internet". Isso é esperado: mantenha a conexão mesmo assim.
- As mensagens ficam só na memória RAM do ESP32 (últimas 50) e somem ao reiniciar.
- Se o Monitor Serial ficar vazio em placas ESP32-S3 com USB nativo, ative **Ferramentas > USB CDC On Boot > Enabled** e carregue de novo.
- A senha `12345678` é só para teste local. Troque `AP_SENHA` no sketch se for usar fora da bancada.

## Segurança

Nunca commite senhas reais de Wi-Fi, tokens ou chaves de API. Use valores de exemplo em `config.h` e mantenha os dados reais fora do repositório.
