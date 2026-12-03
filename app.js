const pagina = document.body.dataset.page;

function escapar(valor = "") {
  return String(valor).replace(/[&<>"']/g, caractere => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[caractere]);
}

function dataLegivel(valor) {
  if (!valor) return "";
  const partes = valor.split("-");
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : valor;
}

function atualizarStatus() {
  const elemento = document.querySelector("#status");
  if (!elemento) return;
  elemento.textContent = navigator.onLine ? "Online" : "Offline";
  elemento.className = navigator.onLine ? "status online" : "status offline";
}
window.addEventListener("online", atualizarStatus);
window.addEventListener("offline", atualizarStatus);
atualizarStatus();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(registro => console.log("Service Worker registrado:", registro.scope))
      .catch(erro => console.error("Falha ao registrar Service Worker:", erro));
  });
}

function cartaoMemoria(memoria, compacto = false) {
  const foto = memoria.fotoUrl
    ? `<img src="${memoria.fotoUrl}" alt="Foto de ${escapar(memoria.titulo)}">`
    : `<div class="sem-foto" aria-label="Sem fotografia"></div>`;
  const local = memoria.local
    ? `<a href="${linkMapa(memoria.local)}" target="_blank" rel="noopener">Ver localização</a>`
    : "";
  return `<article class="memoria">
    ${foto}
    <div class="memoria-conteudo">
      <h3>${escapar(memoria.titulo)}</h3>
      <span class="memoria-meta">${escapar(memoria.categoria)} · ${dataLegivel(memoria.data)}</span>
      ${memoria.descricao ? `<p>${escapar(memoria.descricao)}</p>` : ""}
      <span class="tag">${escapar(memoria.categoria)}</span>
      ${!compacto ? `<div class="memoria-acoes">
        <button type="button" class="botao-secundario" onclick="compartilhar('${escapar(memoria.titulo).replace(/'/g, "\\'")}')">Compartilhar</button>
        <button type="button" class="botao-secundario" onclick="removerMemoria(${memoria.id})">Excluir</button>
      </div>` : ""}
      ${local ? `<p>${local}</p>` : ""}
    </div>
  </article>`;
}

async function obterMemoriasComFotos() {
  const memorias = await listar("memorias");
  return memorias.sort((a, b) => (b.criadaEm || "").localeCompare(a.criadaEm || ""))
    .map(memoria => ({
      ...memoria,
      fotoUrl: memoria.foto ? URL.createObjectURL(memoria.foto) : null
    }));
}

async function mostrarInicio() {
  const alvo = document.querySelector("#memorias-recentes");
  const memorias = (await obterMemoriasComFotos()).slice(0, 4);
  alvo.innerHTML = memorias.length
    ? memorias.map(m => cartaoMemoria(m, true)).join("")
    : '<p class="vazio">Você ainda não registrou memórias. Clique em “Registrar um momento” para começar.</p>';
}

async function mostrarDiario() {
  const alvo = document.querySelector("#lista-diario");
  const busca = document.querySelector("#busca");
  const filtro = document.querySelector("#filtro-categoria");

  async function renderizar() {
    const memorias = await obterMemoriasComFotos();
    const termo = busca.value.trim().toLocaleLowerCase("pt-BR");
    const categoria = filtro.value;
    const filtradas = memorias.filter(m =>
      (!categoria || m.categoria === categoria) &&
      (!termo || `${m.titulo} ${m.descricao} ${m.categoria}`.toLocaleLowerCase("pt-BR").includes(termo))
    );
    alvo.innerHTML = filtradas.length
      ? filtradas.map(m => cartaoMemoria(m)).join("")
      : '<p class="vazio">Nenhuma memória encontrada.</p>';
  }
  busca.addEventListener("input", renderizar);
  filtro.addEventListener("change", renderizar);
  await renderizar();
}

async function iniciarRegistro() {
  const form = document.querySelector("#form-memoria");
  const fotoInput = document.querySelector("#foto");
  const preview = document.querySelector("#preview");
  const campoData = document.querySelector("#data");
  const botaoLocal = document.querySelector("#btn-local");
  let localAtual = null;
  let fotoAtual = null;

  campoData.value = new Date().toISOString().slice(0, 10);

  fotoInput.addEventListener("change", () => {
    const arquivo = fotoInput.files[0];
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) {
      aviso("Escolha um arquivo de imagem.");
      fotoInput.value = "";
      return;
    }
    fotoAtual = arquivo;
    preview.src = URL.createObjectURL(arquivo);
    preview.hidden = false;
  });

  botaoLocal.addEventListener("click", async () => {
    try {
      localAtual = await pegarLocalizacao();
      document.querySelector("#aviso-local").textContent = "Localização adicionada.";
    } catch {
      document.querySelector("#aviso-local").textContent = "Não foi possível obter a localização.";
    }
  });

  const idEdicao = new URLSearchParams(location.search).get("id");
  if (idEdicao) {
    const existente = (await listar("memorias")).find(m => m.id === Number(idEdicao));
    if (existente) {
      form.titulo.value = existente.titulo || "";
      form.descricao.value = existente.descricao || "";
      form.categoria.value = existente.categoria || "";
      form.data.value = existente.data || campoData.value;
      localAtual = existente.local || null;
      fotoAtual = existente.foto || null;
      if (fotoAtual) {
        preview.src = URL.createObjectURL(fotoAtual);
        preview.hidden = false;
      }
      document.querySelector("#titulo-formulario").textContent = "Editar memória";
    }
  }

  form.addEventListener("submit", async evento => {
    evento.preventDefault();
    const memoria = {
      titulo: form.titulo.value.trim(),
      descricao: form.descricao.value.trim(),
      categoria: form.categoria.value,
      data: form.data.value,
      foto: fotoAtual,
      local: localAtual,
      criadaEm: new Date().toISOString()
    };
    if (!memoria.titulo || !memoria.categoria || !memoria.data) {
      aviso("Preencha título, categoria e data.");
      return;
    }
    if (idEdicao) memoria.id = Number(idEdicao);
    await salvar("memorias", memoria);
    await sincronizar();
    aviso("Memória salva com sucesso!");
    location.href = "./diario.html";
  });
}

async function removerMemoria(id) {
  if (!confirm("Deseja excluir esta memória?")) return;
  await excluir("memorias", Number(id));
  await mostrarDiario();
  aviso("Memória excluída.");
}
window.removerMemoria = removerMemoria;

async function iniciarPerfil() {
  const memorias = await listar("memorias");
  document.querySelector("#total-memorias").textContent = memorias.length;
  document.querySelector("#total-categorias").textContent = new Set(memorias.map(m => m.categoria)).size;

  const estado = document.querySelector("#estado-notificacao");
  estado.textContent = "Permissão atual: " + (("Notification" in window) ? Notification.permission : "não disponível");

  document.querySelector("#btn-notificar").addEventListener("click", async () => {
    const permissao = await pedirPermissao();
    estado.textContent = "Permissão atual: " + permissao;
    if (permissao === "granted") {
      notificar("GeekMoments", "Que tal registrar um momento geek de hoje?");
      aviso("Notificações ativadas.");
    } else {
      aviso("Não foi possível ativar as notificações.");
    }
  });

  document.querySelector("#btn-exportar").addEventListener("click", async () => {
    const dados = await listar("memorias");
    const exportacao = dados.map(({ foto, ...memoria }) => ({
      ...memoria,
      foto: foto ? "Imagem armazenada localmente (não incluída no arquivo)" : null
    }));
    const blob = new Blob([JSON.stringify(exportacao, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "geekmoments-memorias.json";
    link.click();
    URL.revokeObjectURL(url);
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  try {
    if (pagina === "inicio") await mostrarInicio();
    if (pagina === "diario") await mostrarDiario();
    if (pagina === "registrar") await iniciarRegistro();
    if (pagina === "perfil") await iniciarPerfil();
  } catch (erro) {
    console.error(erro);
    aviso("Não foi possível carregar os dados.");
  }
});
