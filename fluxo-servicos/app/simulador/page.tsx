"use client";

import { useEffect, useState } from "react";

export default function SimuladorSwitcherPage() {
  const [usuarios, setUsuarios] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/dev/usuarios")
      .then((res) => res.json())
      .then((data) => setUsuarios(data));
  }, []);

  const simularLogin = (usuario: any) => {
    // Salva o usuário no navegador para "enganar" o Frontend e o client.ts
    localStorage.setItem("simulador_id", usuario.id);
    localStorage.setItem("simulador_usuario", JSON.stringify(usuario));
    
    // Força o reload da página indo para o Discover para aplicar a falsa sessão
    window.location.href = "/discover"; 
  };

  const desligarSimulador = () => {
    localStorage.removeItem("simulador_id");
    localStorage.removeItem("simulador_usuario");
    window.location.href = "/login";
  };

  return (
    <div className="min-h-screen bg-[#f7f8fc] font-mono p-8 text-[#010300]">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black tracking-tighter text-[#010300]">Escolha uma Conta</h1>
            <p className="text-sm text-[#314c53] mt-1">Clique em um usuário para navegar pela plataforma como ele.</p>
          </div>
          <button 
            onClick={desligarSimulador}
            className="px-4 py-2 border-2 border-red-500 text-red-500 font-bold text-xs uppercase tracking-widest hover:bg-red-50 rounded-sm"
          >
            Desligar Simulador
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {usuarios.map((u) => (
            <div 
              key={u.id} 
              onClick={() => simularLogin(u)}
              className="bg-white border border-[#314c53]/20 rounded-lg p-6 cursor-pointer hover:border-[#5a7f78] hover:shadow-md transition-all group"
            >
              <div className="w-12 h-12 bg-[#bbdec6] rounded-full flex items-center justify-center font-black text-xl mb-4 group-hover:bg-[#5a7f78] group-hover:text-white transition-colors">
                {u.nome[0].toUpperCase()}
              </div>
              <h3 className="font-bold text-lg text-[#010300] truncate">{u.nome}</h3>
              <p className="text-xs text-[#314c53]/70 truncate mb-4">{u.email}</p>
              <span className="inline-block px-2 py-1 bg-[#f7f8fc] text-[#314c53] text-[10px] font-bold uppercase tracking-wider rounded border border-[#314c53]/10">
                {u.papel}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}