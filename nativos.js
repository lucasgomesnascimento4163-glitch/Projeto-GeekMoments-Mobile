function aviso(texto) {
  const elemento = document.querySelector("#aviso");
  if (!elemento) return;
  elemento.textContent = texto;
  elemento.classList.add("visivel");
  clearTimeout(window.tempoAviso);
  window.tempoAviso = setTimeout(() => elemento.classList.remove("visivel"), 2800);
}

function pegarLocalizacao() {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("Sem suporte à localização."));
    navigator.geolocation.getCurrentPosition(
      posicao => resolve({
        lat: posicao.coords.latitude,
        lon: posicao.coords.longitude
      }),
      reject,
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

function linkMapa(local) {
  return `https://www.openstreetmap.org/?mlat=${local.lat}&mlon=${local.lon}#map=17/${local.lat}/${local.lon}`;
}

function compartilhar(texto) {
  if (navigator.share) {
    navigator.share({ title: "GeekMoments", text: texto }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(texto).then(() => aviso("Texto copiado."));
  }
}

function pedirPermissao() {
  if (!("Notification" in window)) return Promise.resolve("indisponível");
  return Notification.requestPermission();
}

function notificar(titulo, corpo) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready.then(registro =>
      registro.showNotification(titulo, {
        body: corpo,
        icon: "./icons/icon-192.png",
        tag: "geekmoments-lembrete"
      })
    );
  }
}
