function promessa(pedido) {
  return new Promise((resolve, reject) => {
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

function abrirBanco() {
  const pedido = indexedDB.open("geekmoments-db", 1);
  pedido.onupgradeneeded = () => {
    const db = pedido.result;
    if (!db.objectStoreNames.contains("memorias")) {
      db.createObjectStore("memorias", { keyPath: "id", autoIncrement: true });
    }
    if (!db.objectStoreNames.contains("fila")) {
      db.createObjectStore("fila", { keyPath: "id", autoIncrement: true });
    }
  };
  return promessa(pedido);
}

async function listar(nome) {
  const db = await abrirBanco();
  const resultado = await promessa(db.transaction(nome, "readonly").objectStore(nome).getAll());
  db.close();
  return resultado;
}

async function salvar(nome, objeto) {
  const db = await abrirBanco();
  const resultado = await promessa(db.transaction(nome, "readwrite").objectStore(nome).put(objeto));
  db.close();
  return resultado;
}

async function excluir(nome, id) {
  const db = await abrirBanco();
  await promessa(db.transaction(nome, "readwrite").objectStore(nome).delete(id));
  db.close();
}

async function limpar(nome) {
  const db = await abrirBanco();
  await promessa(db.transaction(nome, "readwrite").objectStore(nome).clear());
  db.close();
}
