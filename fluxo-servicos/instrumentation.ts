export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { verificarRestauracao } = await import("./lib/privacy/ledger");
    await verificarRestauracao();
  }
}
