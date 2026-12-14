# Prog_Esp32

Projetos e estudos de programação para ESP32 usando a Arduino IDE.

## Estrutura

```text
Prog_Esp32/
├── Prog_Esp32/
│   ├── Prog_Esp32.ino   # Sketch principal
│   └── config.h         # Configurações do projeto (sem senhas reais)
└── docs/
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

## Segurança

Nunca commite senhas reais de Wi-Fi, tokens ou chaves de API. Use valores de exemplo em `config.h` e mantenha os dados reais fora do repositório.
