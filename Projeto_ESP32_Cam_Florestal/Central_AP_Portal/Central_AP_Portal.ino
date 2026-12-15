// Central_AP_Portal - Projeto ESP32 Cam Florestal
//
// O ESP32-S3 central cria a rede Wi-Fi ESP32-Florestal e serve
// o portal onde o celular escolhe qual camera assistir.
//
// As cameras conectam nesta rede como clientes (STA), com IP fixo:
//   Camera 1 (ESP32-CAM):   192.168.4.100
//   Camera 2 (T-Camera S3): 192.168.4.101
//
// O video vem direto da camera escolhida (porta 81, /stream),
// sem passar pelo central. Layout visual: layout base do projeto
// (templates/layout_esp32.html), adaptado e leve, sem internet.
//
// Rede criada:
//   Nome (SSID): ESP32-Florestal
//   Senha:       12345678 (trocar antes de usar em campo)
//   Portal:      http://192.168.4.1

#include <WiFi.h>
#include <WebServer.h>
#include <DNSServer.h>

const char *AP_SSID = "ESP32-Florestal";
const char *AP_SENHA = "12345678";
const IPAddress AP_IP(192, 168, 4, 1);
const IPAddress AP_GATEWAY(192, 168, 4, 1);
const IPAddress AP_MASCARA(255, 255, 255, 0);
const byte DNS_PORTA = 53;

WebServer server(80);
DNSServer dns;

const char PAGINA_HTML[] PROGMEM = R"HTML(
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ESP32 Cam Florestal</title>
<style>
  :root{--azul:#1A4B9F;--marinho:#0E2D63;--laranja:#EF5E31;--laranja-escuro:#D84E22;
        --nevoa:#DCE6F7;--fundo:#F4F7FB;--texto:#0F172A;--suave:#475569;--borda:#E2E8F0}
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:flex;flex-direction:column;background:var(--fundo);
       color:var(--texto);font-family:"Plus Jakarta Sans","Segoe UI",system-ui,sans-serif}
  .largura{width:100%;max-width:1440px;margin:0 auto;padding-left:16px;padding-right:16px}
  @media(min-width:640px){.largura{padding-left:32px;padding-right:32px}}
  header{position:sticky;top:0;z-index:30;background:var(--marinho);color:#fff;
         border-bottom:1px solid rgba(61,123,224,.35)}
  header .largura{display:flex;align-items:center;justify-content:space-between;gap:16px;
                  padding-top:12px;padding-bottom:12px}
  .marca{font-family:"Chakra Petch","Segoe UI",system-ui,sans-serif;font-weight:700;
         font-style:italic;font-size:17px;color:#fff;white-space:nowrap}
  @media(min-width:640px){.marca{font-size:20px}}
  .destaque{color:#fff;background:
    radial-gradient(rgba(220,230,247,.20) 1.4px,transparent 1.5px) 0 0/28px 28px,
    linear-gradient(135deg,var(--azul) 0%,var(--azul) 55%,var(--marinho) 100%)}
  .destaque .largura{padding-top:28px;padding-bottom:28px}
  .risco{width:80px;height:6px;background:var(--laranja);margin-bottom:14px}
  h1{margin:0 0 10px;font-family:"Chakra Petch","Segoe UI",system-ui,sans-serif;
     font-weight:700;font-style:italic;font-size:28px;line-height:1.08}
  @media(min-width:640px){h1{font-size:36px}}
  .apoio{margin:0;max-width:640px;color:var(--nevoa);font-size:15px;line-height:1.6}
  main{flex:1;width:100%}
  main .largura{padding-top:24px;padding-bottom:24px;display:grid;gap:20px}
  .cartao{background:#fff;border:1px solid var(--borda);border-radius:12px;padding:20px;
          box-shadow:0 1px 2px rgba(15,23,42,.05)}
  .cartao h2{margin:0 0 6px;font-size:17px;
             font-family:"Chakra Petch","Segoe UI",system-ui,sans-serif;
             font-weight:700;font-style:italic}
  .cartao p{margin:0 0 14px;color:var(--suave);font-size:14px;line-height:1.55}
  .cameras{display:grid;grid-template-columns:1fr;gap:12px}
  @media(min-width:640px){.cameras{grid-template-columns:1fr 1fr}}
  .botao{display:inline-flex;align-items:center;justify-content:center;gap:8px;
         padding:12px 18px;border:0;border-radius:8px;font:inherit;font-size:15px;
         font-weight:700;cursor:pointer;text-decoration:none;white-space:nowrap}
  .botao-camera{background:#fff;color:var(--azul);border:1px solid rgba(26,75,159,.45);
                flex-direction:column;gap:2px;padding:16px}
  .botao-camera small{font-weight:500;color:var(--suave);font-size:12px;
                      font-family:ui-monospace,Consolas,monospace}
  .botao-camera.ativa{background:var(--laranja);color:#fff;border-color:var(--laranja)}
  .botao-camera.ativa small{color:#FFE3D9}
  .botao-principal{background:var(--laranja);color:#fff}
  .botao-principal:hover{background:var(--laranja-escuro)}
  .botao-secundario{background:#fff;color:var(--azul);border:1px solid rgba(26,75,159,.45)}
  #video-caixa{display:none;background:#020617;border-radius:12px;overflow:hidden}
  #video{display:block;width:100%;height:auto}
  #estado{margin:12px 2px 0;font-size:13px;color:var(--suave);min-height:18px}
  .acoes{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
  footer{background:#fff;border-top:1px solid var(--borda);padding:20px 0;
         text-align:center;font-size:12px;color:var(--suave)}
</style>
</head>
<body>
<header>
  <div class="largura">
    <span class="marca">SENAI · Cam Florestal</span>
    <span style="font-size:13px;color:var(--nevoa)">Rede ESP32-Florestal</span>
  </div>
</header>

<section class="destaque">
  <div class="largura">
    <div class="risco"></div>
    <h1>Câmeras da área florestal</h1>
    <p class="apoio">Escolha qual câmera quer assistir. O vídeo vem direto dela, pela rede do ESP32 central, sem internet.</p>
  </div>
</section>

<main>
  <div class="largura">
    <section class="cartao">
      <h2>Escolha a câmera</h2>
      <p>Toque em uma câmera para abrir o vídeo. Toque em parar antes de trocar, para liberar a banda da rede.</p>
      <div class="cameras">
        <button class="botao botao-camera" id="btn-cam1" type="button">
          Câmera 1 · ESP32-CAM
          <small>192.168.4.100</small>
        </button>
        <button class="botao botao-camera" id="btn-cam2" type="button">
          Câmera 2 · T-Camera S3
          <small>192.168.4.101</small>
        </button>
      </div>

      <div id="video-caixa" style="margin-top:16px">
        <img id="video" alt="Vídeo da câmera escolhida">
      </div>
      <p id="estado">Nenhuma câmera selecionada.</p>

      <div class="acoes">
        <button class="botao botao-secundario" id="btn-parar" type="button">Parar vídeo</button>
        <a class="botao botao-secundario" id="link-foto" href="#" target="_blank" rel="noopener" style="display:none">Abrir foto atual</a>
      </div>
    </section>
  </div>
</main>

<footer>
  <div class="largura">Projeto ESP32 Cam Florestal · Página servida pelo ESP32 central, sem internet</div>
</footer>

<script>
  var cameras = {
    cam1: { nome: 'Câmera 1 (ESP32-CAM)', ip: '192.168.4.100', botao: 'btn-cam1' },
    cam2: { nome: 'Câmera 2 (T-Camera S3)', ip: '192.168.4.101', botao: 'btn-cam2' }
  };
  var caixa = document.getElementById('video-caixa');
  var video = document.getElementById('video');
  var estado = document.getElementById('estado');
  var linkFoto = document.getElementById('link-foto');

  function limparBotoes() {
    for (var chave in cameras) {
      document.getElementById(cameras[chave].botao).classList.remove('ativa');
    }
  }

  function assistir(chave) {
    var camera = cameras[chave];
    limparBotoes();
    document.getElementById(camera.botao).classList.add('ativa');
    caixa.style.display = 'block';
    estado.textContent = 'Conectando em ' + camera.nome + ' (' + camera.ip + ')...';
    video.onload = function () {
      estado.textContent = 'Assistindo: ' + camera.nome + '.';
    };
    video.onerror = function () {
      estado.textContent = 'Não foi possível abrir o vídeo de ' + camera.nome +
        '. Confira se ela está ligada e conectada na rede ESP32-Florestal.';
    };
    // O parametro t evita o navegador reutilizar um stream antigo.
    video.src = 'http://' + camera.ip + ':81/stream?t=' + Date.now();
    linkFoto.href = 'http://' + camera.ip + '/capture?t=' + Date.now();
    linkFoto.style.display = 'inline-flex';
  }

  function parar() {
    limparBotoes();
    video.removeAttribute('src');
    caixa.style.display = 'none';
    linkFoto.style.display = 'none';
    estado.textContent = 'Vídeo parado. Escolha uma câmera para assistir.';
  }

  document.getElementById('btn-cam1').addEventListener('click', function () { assistir('cam1'); });
  document.getElementById('btn-cam2').addEventListener('click', function () { assistir('cam2'); });
  document.getElementById('btn-parar').addEventListener('click', parar);
</script>
</body>
</html>
)HTML";

void tratarPaginaInicial() {
  server.send_P(200, "text/html; charset=utf-8", PAGINA_HTML);
}

void tratarNaoEncontrado() {
  // Portal cativo simples: qualquer endereco cai no portal.
  server.sendHeader("Location", "http://192.168.4.1/", true);
  server.send(302, "text/plain; charset=utf-8", "");
}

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
  server.onNotFound(tratarNaoEncontrado);
  server.begin();

  Serial.println();
  Serial.println("Central Cam Florestal no ar.");
  Serial.print("SSID: ");
  Serial.println(AP_SSID);
  Serial.print("Senha: ");
  Serial.println(AP_SENHA);
  Serial.print("Portal: http://");
  Serial.println(WiFi.softAPIP());
  Serial.println("Camera 1 esperada em 192.168.4.100");
  Serial.println("Camera 2 esperada em 192.168.4.101");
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
