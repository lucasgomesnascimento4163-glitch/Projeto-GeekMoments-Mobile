async function sincronizar() {
  try {
    const fila = await listar("fila");
    return { estado: "local", pendentes: fila.length };
  } catch (erro) {
    console.log("Sincronização local indisponível:", erro);
    return { estado: "indisponível" };
  }
}
