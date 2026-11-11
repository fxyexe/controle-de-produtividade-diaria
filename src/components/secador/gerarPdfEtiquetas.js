import { jsPDF } from 'jspdf';
import desenharEtiquetaPdf from '@/components/secador/desenharEtiquetaPdf';

const LOGO = 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png';

export default async function gerarPdfEtiquetas(dados, quantidade) {
  const total = Math.min(999, Math.max(1, Math.floor(Number(quantidade) || 1)));
  // Mantém a largura física da impressora; o desenho gira o conteúdo em 90°.
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [100, 150], compress: true });
  const resposta = await fetch(LOGO);
  if (!resposta.ok) throw new Error('Não foi possível carregar a marca da etiqueta. Tente novamente.');
  const logo = await window.createImageBitmap(await resposta.blob());
  const agora = new Date();
  pdf.setProperties({ title: 'Etiquetas Secador - 100x150 mm' });
  // Permite ao navegador ajustar a etiqueta à área imprimível do papel selecionado.
  pdf.viewerPreferences({ PrintScaling: 'AppDefault', PickTrayByPDFSize: true, NumCopies: 1 });
  for (let indice = 1; indice <= total; indice += 1) {
    if (indice > 1) pdf.addPage([100, 150], 'portrait');
    desenharEtiquetaPdf(pdf, dados, logo, indice, total, agora);
  }
  logo.close();
  return pdf.output('blob');
}