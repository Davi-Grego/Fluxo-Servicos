export function urlAcompanhamento(servicoId: string, contratacaoId: string) {
  return `/servicos/${encodeURIComponent(servicoId)}/contratacoes/${encodeURIComponent(contratacaoId)}`;
}
