export function criarCacheLeitura(carregar: (url: string) => Promise<unknown>, validade = 30_000) {
  const valores = new Map<string, { dados: unknown; expira: number }>();
  const pendentes = new Map<string, Promise<unknown>>();
  let versao = 0;
  return {
    async ler<T>(url: string, signal: AbortSignal): Promise<T> {
      signal.throwIfAborted();
      const anterior = valores.get(url);
      if (anterior && anterior.expira > Date.now()) return anterior.dados as T;
      let pedido = pendentes.get(url);
      if (!pedido) {
        const inicio = versao;
        pedido = carregar(url).then(dados => {
          if (inicio === versao) {
            valores.delete(url);
            valores.set(url, { dados, expira: Date.now() + validade });
            if (valores.size > 18) valores.delete(valores.keys().next().value!);
          }
          return dados;
        }).finally(() => {
          if (pendentes.get(url) === pedido) pendentes.delete(url);
        });
        pendentes.set(url, pedido);
      }
      const dados = await pedido;
      signal.throwIfAborted();
      return dados as T;
    },
    invalidar(prefixos: string[]) {
      versao++;
      const corresponde = (url: string) => prefixos.some(p => url === p || url.startsWith(p + "?"));
      for (const url of valores.keys()) if (corresponde(url)) valores.delete(url);
      for (const url of pendentes.keys()) if (corresponde(url)) pendentes.delete(url);
    },
  };
}
