import { versaoTermos } from "./documentos";

export function termosAtivos() {
  return process.env.TCC_LEGAL_VERSION === versaoTermos;
}

export function dataVigencia() {
  return termosAtivos() ? process.env.TCC_LEGAL_EFFECTIVE_DATE : undefined;
}
