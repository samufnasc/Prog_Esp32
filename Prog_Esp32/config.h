#pragma once

// Configurações do projeto.
// Não coloque senhas reais aqui: este arquivo vai para o GitHub.

// Pino do LED. Muitas placas ESP32 de desenvolvimento usam o GPIO 2.
// Ajuste conforme a sua placa.
#ifndef LED_BUILTIN
#define LED_PIN 2
#else
#define LED_PIN LED_BUILTIN
#endif

// Intervalo para piscar o LED, em milissegundos.
const unsigned long INTERVALO_PISCAR_MS = 500;

// Exemplo para uso futuro com Wi-Fi (valores fictícios):
// const char* WIFI_SSID = "nome-da-rede";
// const char* WIFI_SENHA = "senha-da-rede";
