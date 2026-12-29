import { texto } from "./condicoes";
import { participante } from "./contratacaoService";
import { inserir, marcarLidas, registros } from "@/lib/repositories/registroRepository";
import { RegraDeNegocioError } from "@/lib/errors";

function cursor(valor: string | number) {
  const n = Number(valor);
  if (!/^\d+$/.test(String(valor)) || !Number.isSafeInteger(n) || n > 2147483647)
    throw new RegraDeNegocioError("Cursor inválido.");
  return n;
}

export async function listarRegistros(usuario: string, id: string, canal: string, busca: URLSearchParams) {
  await participante(usuario, id);
  if (canal !== "chat" && canal !== "notas" && canal !== "historico") throw new RegraDeNegocioError("Canal inválido.");
  const antes = cursor(busca.get("antes") ?? "0");
  const depois = busca.has("depois") ? cursor(busca.get("depois")!) : null;
  if (antes && depois !== null) throw new RegraDeNegocioError("Use uma direção de paginação.");
  const linhas = await registros(id, canal, antes, depois);
  const pagina = linhas.slice(0, 30);
  return { registros: depois === null ? pagina.reverse() : pagina, temMais: linhas.length > 30 };
}

export async function publicar(usuario: string, id: string, canal: string, conteudo: unknown) {
  await participante(usuario, id);
  if (canal !== "chat" && canal !== "notas") throw new RegraDeNegocioError("Canal somente para leitura.");
  return inserir(id, usuario, canal, texto(conteudo, canal === "chat" ? "Mensagem" : "Nota", 4000));
}

export async function confirmarLeitura(usuario: string, id: string, canal: string, ate: number) {
  await participante(usuario, id);
  if (canal !== "chat") throw new RegraDeNegocioError("Canal inválido.");
  await marcarLidas(id, usuario, cursor(ate));
}
