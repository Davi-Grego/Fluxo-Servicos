import { useEffect, useState } from "react";
import { useCacheAdmin } from "./ContextoAdmin";

export function useDadosAdmin<T>(url: string) {
  const cache = useCacheAdmin();
  const [resultado, setResultado] = useState<{ url: string; dados?: T; erro?: string }>();
  useEffect(() => {
    const controle = new AbortController();
    cache.ler<T>(url, controle.signal)
      .then(dados => { if (!controle.signal.aborted) setResultado({ url, dados }); })
      .catch(erro => { if (!controle.signal.aborted) setResultado({ url, erro: erro.message }); });
    return () => controle.abort();
  }, [cache, url]);
  return resultado?.url === url ? resultado : undefined;
}
