import React from 'react';
import { Download } from 'lucide-react';

export const PDFViewer = ({ src }) => {
  return (
    <div className="w-full h-full bg-[#525659] flex flex-col">
       <div className="flex items-center justify-between px-3 py-1.5 bg-[#3c4043] text-white text-xs flex-shrink-0">
          <span className="font-medium">Currículo — Paulo Cardoso</span>
          <a
            href={src}
            download="Curriculo_Paulo_Cardoso.pdf"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#8ab4f8] text-[#1b1b1b] font-bold hover:bg-white transition-colors"
          >
            <Download size={13} /> Baixar PDF
          </a>
       </div>
       <iframe
          src={src}
          className="w-full flex-1 border-none"
          title="Leitor de PDF"
       >
          {/* Fallback caso o navegador seja muito antigo */}
          <div className="flex flex-col items-center justify-center h-full text-white">
             <p>Seu navegador não consegue exibir este PDF.</p>
             <a href={src} download className="text-blue-300 underline mt-2 cursor-pointer">
                 Clique aqui para baixar
             </a>
          </div>
       </iframe>
    </div>
  );
};
