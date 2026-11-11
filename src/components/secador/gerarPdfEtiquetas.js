import { jsPDF } from 'jspdf';
import desenharEtiquetaPdf from '@/components/secador/desenharEtiquetaPdf';

const LOGO = 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png';

export default async function gerarPdfEtiquetas(dados, quantidade) {
  const total = Math.min(999, Math.max(1, Math.floor(Number(quantidade) || 1)));
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [100, 150], compress: true });
  const resposta = await fetch(LOGO);
  if (!resposta.ok) throw new Error('Não foi possível carregar a marca da etiqueta. Tente novamente.');
  const bytes = new Uint8Array(await resposta.arrayBuffer());
  const imagem = pdf.getImageProperties(bytes);
  const logo = { bytes, width: imagem.width, height: imagem.height };
  const agora = new Date();
  pdf.setProperties({ title: 'Etiquetas Secador - 100x150 mm' });
  pdf.viewerPreferences({ PrintScaling: 'None', PickTrayByPDFSize: true, NumCopies: 1 });
  for (let indice = 1; indice <= total; indice += 1) {
    if (indice > 1) pdf.addPage([100, 150], 'portrait');
    pdf.advancedAPI((pagina) => {
      // A mídia continua com 100 mm de largura na cabeça da Elgin.
      // Gira o conteúdo vetorial de 150x100 mm, não o papel nem uma captura de tela.
      // Coordenadas: (x, y) -> (100 - y, x), com margem interna de 5 mm.
      pagina.setCurrentTransformationMatrix(new pagina.Matrix(0, 1, -1, 0, 100, 0));
      desenharEtiquetaPdf(pagina, dados, logo, indice, total, agora);
    });
  }
  return pdf.output('blob');
}