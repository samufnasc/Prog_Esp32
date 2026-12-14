# Pinagem

Registre aqui cada ligação para não depender da memória depois.

| GPIO | Função | Componente | Observações |
| --- | --- | --- | --- |
| 2 | Saída digital | LED da placa | Confirmar conforme o modelo da placa |
| | | | |

## Cuidados

- Confira a tensão do componente antes de ligar (ESP32 trabalha com 3,3 V nos GPIOs).
- Evite pinos de inicialização (strapping) sem saber o efeito: GPIO 0, 2, 5, 12 e 15 merecem atenção.
- Anote resistores, alimentação externa e terra comum quando houver.
