// Chat_AP_ESP32S3
//
// O ESP32-S3 cria a propria rede Wi-Fi (Access Point).
// O celular conecta nessa rede, abre http://192.168.4.1
// e usa a pagina como um chat. As mensagens ficam na RAM
// do ESP32 e somem quando ele reinicia.
//
// Rede criada:
//   Nome (SSID): ESP32-Chat
//   Senha:       12345678
//   Endereco:    http://192.168.4.1

#include <WiFi.h>
#include <WebServer.h>
#include <DNSServer.h>

// ---------- Configuracao da rede AP ----------
const char *AP_SSID = "ESP32-Chat";
const char *AP_SENHA = "12345678";  // minimo de 8 caracteres
const IPAddress AP_IP(192, 168, 4, 1);
const IPAddress AP_GATEWAY(192, 168, 4, 1);
const IPAddress AP_MASCARA(255, 255, 255, 0);
const byte DNS_PORTA = 53;

WebServer server(80);
DNSServer dns;

// ---------- Mensagens do chat (somente na RAM) ----------
struct Mensagem {
  uint32_t id;
  String nome;
  String texto;
};

const int MAX_MENSAGENS = 50;
Mensagem mensagens[MAX_MENSAGENS];
int totalMensagens = 0;
uint32_t proximoId = 1;

void adicionarMensagem(const String &nome, const String &texto) {
  if (totalMensagens == MAX_MENSAGENS) {
    // Descarta a mensagem mais antiga.
    for (int i = 1; i < MAX_MENSAGENS; i++) {
      mensagens[i - 1] = mensagens[i];
    }
    totalMensagens--;
  }

  mensagens[totalMensagens].id = proximoId++;
  mensagens[totalMensagens].nome = nome;
  mensagens[totalMensagens].texto = texto;
  totalMensagens++;
}

// Remove caracteres de controle e limita o tamanho.
String limparTexto(String valor, unsigned int tamanhoMaximo) {
  valor.trim();
  String resultado;
  for (unsigned int i = 0; i < valor.length() && resultado.length() < tamanhoMaximo; i++) {
    char c = valor[i];
    if (c >= 32 && c != 127) {
      resultado += c;
    }
  }
  resultado.trim();
  return resultado;
}

String escaparJson(const String &valor) {
  String resultado;
  for (unsigned int i = 0; i < valor.length(); i++) {
    char c = valor[i];
    switch (c) {
      case '"': resultado += "\\\""; break;
      case '\\': resultado += "\\\\"; break;
      case '\n': resultado += "\\n"; break;
      case '\r': resultado += "\\r"; break;
      case '\t': resultado += "\\t"; break;
      case '<': resultado += "\\u003c"; break;
      case '>': resultado += "\\u003e"; break;
      case '&': resultado += "\\u0026"; break;
      default:
        if ((uint8_t)c < 32) {
          char buffer[8];
          snprintf(buffer, sizeof(buffer), "\\u%04x", (uint8_t)c);
          resultado += buffer;
        } else {
          resultado += c;
        }
        break;
    }
  }
  return resultado;
}

// ---------- Pagina do chat ----------
const char PAGINA_HTML[] PROGMEM = R"HTML(
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Chat ESP32</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: Arial, sans-serif; background:#eceff1; color:#263238; }
  header { background:#1565c0; color:white; padding:14px 16px; }
  header h1 { margin:0; font-size:20px; }
  header p { margin:4px 0 0; font-size:13px; opacity:.9; }
  main { max-width:720px; margin:0 auto; padding:12px; }
  #nome { width:100%; padding:11px; margin-bottom:10px; border:1px solid #b0bec5; border-radius:8px; font-size:16px; }
  #mensagens { height:58vh; overflow-y:auto; background:white; border:1px solid #cfd8dc; border-radius:10px; padding:12px; }
  .mensagem { margin:0 0 10px; line-height:1.35; overflow-wrap:anywhere; }
  .autor { font-weight:bold; color:#1565c0; }
  #formulario { display:flex; gap:8px; margin-top:10px; }
  #texto { flex:1; min-width:0; padding:12px; border:1px solid #b0bec5; border-radius:8px; font-size:16px; }
  button { padding:12px 18px; border:0; border-radius:8px; background:#1565c0; color:white; font-size:16px; }
  #status { min-height:18px; margin:8px 2px 0; font-size:13px; color:#607d8b; }
</style>
</head>
<body>
<header>
  <h1>Chat ESP32</h1>
  <p>Voce esta conectado direto no ESP32-S3, sem internet.</p>
</header>
<main>
  <input id="nome" maxlength="24" placeholder="Seu nome" autocomplete="name">
  <div id="mensagens" aria-live="polite"></div>
  <form id="formulario">
    <input id="texto" maxlength="240" placeholder="Digite uma mensagem" autocomplete="off">
    <button type="submit">Enviar</button>
  </form>
  <p id="status">Conectando...</p>
</main>
<script>
  const caixa = document.getElementById('mensagens');
  const nome = document.getElementById('nome');
  const texto = document.getElementById('texto');
  const status = document.getElementById('status');
  let ultimoId = 0;

  nome.value = localStorage.getItem('chat-esp32-nome') || '';
  nome.addEventListener('change', () => {
    localStorage.setItem('chat-esp32-nome', nome.value.trim());
  });

  function mostrarMensagem(mensagem) {
    const linha = document.createElement('p');
    linha.className = 'mensagem';
    const autor = document.createElement('span');
    autor.className = 'autor';
    autor.textContent = mensagem.nome + ': ';
    linha.appendChild(autor);
    linha.appendChild(document.createTextNode(mensagem.texto));
    caixa.appendChild(linha);
    caixa.scrollTop = caixa.scrollHeight;
  }

  async function carregarMensagens() {
    try {
      const resposta = await fetch('/mensagens?desde=' + ultimoId, { cache: 'no-store' });
      if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
      const dados = await resposta.json();
      for (const mensagem of dados.mensagens) {
        if (mensagem.id > ultimoId) {
          mostrarMensagem(mensagem);
          ultimoId = mensagem.id;
        }
      }
      status.textContent = 'Conectado ao ESP32.';
    } catch (erro) {
      status.textContent = 'Sem resposta do ESP32. Confira se voce continua na rede ESP32-Chat.';
    }
  }

  document.getElementById('formulario').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const conteudo = texto.value.trim();
    if (!conteudo) return;

    const dados = new URLSearchParams();
    dados.set('nome', nome.value.trim() || 'Visitante');
    dados.set('texto', conteudo);

    try {
      const resposta = await fetch('/enviar', { method: 'POST', body: dados });
      if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
      texto.value = '';
      await carregarMensagens();
    } catch (erro) {
      status.textContent = 'Nao foi possivel enviar. Tente novamente.';
    }
    texto.focus();
  });

  carregarMensagens();
  setInterval(carregarMensagens, 1000);
</script>
</body>
</html>
)HTML";

// ---------- Rotas HTTP ----------
void tratarPaginaInicial() {
  server.send_P(200, "text/html; charset=utf-8", PAGINA_HTML);
}

void tratarMensagens() {
  uint32_t desde = (uint32_t)server.arg("desde").toInt();
  String json = "{\"mensagens\":[";
  bool primeira = true;

  for (int i = 0; i < totalMensagens; i++) {
    if (mensagens[i].id <= desde) continue;
    if (!primeira) json += ",";
    primeira = false;
    json += "{\"id\":";
    json += String(mensagens[i].id);
    json += ",\"nome\":\"";
    json += escaparJson(mensagens[i].nome);
    json += "\",\"texto\":\"";
    json += escaparJson(mensagens[i].texto);
    json += "\"}";
  }

  json += "]}";
  server.sendHeader("Cache-Control", "no-store");
  server.send(200, "application/json; charset=utf-8", json);
}

void tratarEnvio() {
  if (!server.hasArg("texto")) {
    server.send(400, "application/json; charset=utf-8", "{\"ok\":false,\"erro\":\"texto ausente\"}");
    return;
  }

  String nome = limparTexto(server.arg("nome"), 24);
  String texto = limparTexto(server.arg("texto"), 240);

  if (nome.length() == 0) nome = "Visitante";
  if (texto.length() == 0) {
    server.send(400, "application/json; charset=utf-8", "{\"ok\":false,\"erro\":\"texto vazio\"}");
    return;
  }

  adicionarMensagem(nome, texto);
  Serial.print("[chat] ");
  Serial.print(nome);
  Serial.print(": ");
  Serial.println(texto);

  String json = "{\"ok\":true,\"id\":";
  json += String(proximoId - 1);
  json += "}";
  server.send(200, "application/json; charset=utf-8", json);
}

void tratarNaoEncontrado() {
  // Ajuda o celular a abrir a pagina do chat (portal cativo simples).
  server.sendHeader("Location", "http://192.168.4.1/", true);
  server.send(302, "text/plain; charset=utf-8", "");
}

// ---------- Inicializacao ----------
void setup() {
  Serial.begin(115200);
  delay(500);

  WiFi.mode(WIFI_AP);
  WiFi.softAPConfig(AP_IP, AP_GATEWAY, AP_MASCARA);

  bool redeCriada = WiFi.softAP(AP_SSID, AP_SENHA, 1, false, 8);
  if (!redeCriada) {
    Serial.println("Falha ao criar a rede Wi-Fi AP.");
    return;
  }

  dns.start(DNS_PORTA, "*", AP_IP);

  server.on("/", HTTP_GET, tratarPaginaInicial);
  server.on("/mensagens", HTTP_GET, tratarMensagens);
  server.on("/enviar", HTTP_POST, tratarEnvio);
  server.onNotFound(tratarNaoEncontrado);
  server.begin();

  adicionarMensagem("Sistema", "Chat iniciado no ESP32-S3. Seja bem-vindo!");

  Serial.println();
  Serial.println("Rede AP criada com sucesso.");
  Serial.print("SSID: ");
  Serial.println(AP_SSID);
  Serial.print("Senha: ");
  Serial.println(AP_SENHA);
  Serial.print("Abra no celular: http://");
  Serial.println(WiFi.softAPIP());
}

void loop() {
  dns.processNextRequest();
  server.handleClient();

  static int clientesAnteriores = -1;
  int clientes = WiFi.softAPgetStationNum();
  if (clientes != clientesAnteriores) {
    clientesAnteriores = clientes;
    Serial.print("Aparelhos conectados na rede: ");
    Serial.println(clientes);
  }
}
