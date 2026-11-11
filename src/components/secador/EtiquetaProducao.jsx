import React, { useEffect, useRef } from 'react';

const LOGO = 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Uma etiqueta = uma página de 100x150 mm (Elgin L42 Pro Full).
function pagina(dados, indice, total, data, hora) {
  return `
  <div class="etq">
    <div class="topo">
      <img src="${LOGO}" alt="Brasnile" />
      <div class="marca">
        <div class="marca-nome">BRASNILE</div>
        <div class="marca-sub">SECADOR ${esc(dados?.secador || '—')}</div>
      </div>
    </div>

    <div class="produto">
      <div class="rotulo">PRODUTO</div>
      <div class="produto-nome">${esc(dados?.produto || '—')}</div>
    </div>

    ${dados?.qualidade ? `
    <div class="caixa">
      <div class="rotulo">QUALIDADE</div>
      <div class="valor-medio">${esc(dados.qualidade)}</div>
    </div>` : ''}

    <div class="linha-dupla">
      <div class="caixa">
        <div class="rotulo">MEDIDA</div>
        <div class="valor-medio">${esc(dados?.medida || '—')}</div>
      </div>
      <div class="caixa">
        <div class="rotulo">ESPESSURA</div>
        <div class="valor-medio">${dados?.espessura ? `${esc(dados.espessura)} mm` : '—'}</div>
      </div>
    </div>

    <div class="rodape">
      <div>
        <div>TURNO: <strong>${esc(dados?.turno || '—')}</strong></div>
        <div>${data} — ${hora}</div>
      </div>
      <div class="seq">${indice}/${total}</div>
    </div>
  </div>`;
}

function montarDocumento(dados, total) {
  const agora = new Date();
  const data = agora.toLocaleDateString('pt-BR');
  const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const paginas = Array.from({ length: total }).map((_, i) => pagina(dados, i + 1, total, data, hora)).join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Etiquetas</title>
<style>
  @page { size: 100mm 150mm; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { font-family: Arial, Helvetica, sans-serif; color: #000; }
  .etq {
    width: 100mm;
    height: 150mm;
    padding: 5mm;
    display: flex;
    flex-direction: column;
    page-break-after: always;
    break-after: page;
    page-break-inside: avoid;
    break-inside: avoid;
    overflow: hidden;
  }
  .etq:last-child { page-break-after: auto; break-after: auto; }
  .topo { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #000; padding-bottom: 2mm; }
  .topo img { height: 11mm; object-fit: contain; }
  .marca { text-align: right; }
  .marca-nome { font-size: 9pt; font-weight: bold; letter-spacing: 0.5px; }
  .marca-sub { font-size: 7pt; }
  .produto { text-align: center; margin-top: 6mm; }
  .rotulo { font-size: 8pt; letter-spacing: 1px; }
  .produto-nome { font-size: 26pt; font-weight: bold; line-height: 1.05; }
  .caixa { border: 2px solid #000; padding: 2mm 3mm; text-align: center; margin-top: 5mm; }
  .valor-medio { font-size: 15pt; font-weight: bold; }
  .linha-dupla { display: flex; gap: 3mm; }
  .linha-dupla > .caixa:first-child { flex: 1.25; }
  .linha-dupla > .caixa:last-child { flex: 1; }
  .rodape { margin-top: auto; border-top: 2px solid #000; padding-top: 2mm; display: flex; justify-content: space-between; align-items: flex-end; font-size: 8pt; }
  .seq { font-weight: bold; }
</style>
</head>
<body>${paginas}</body>
</html>`;
}

// A impressão acontece em um iframe isolado: só as etiquetas vão para a
// impressora (sem o resto da tela do app), no tamanho exato de 100x150 mm.
export default function EtiquetaProducao({ dados, quantidade, onFim }) {
  const onFimRef = useRef(onFim);
  onFimRef.current = onFim;

  useEffect(() => {
    const total = Math.max(1, Math.floor(Number(quantidade) || 1));
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    document.body.appendChild(iframe);

    const janela = iframe.contentWindow;
    const doc = janela.document;
    doc.open();
    doc.write(montarDocumento(dados, total));
    doc.close();

    let encerrado = false;
    const finalizar = () => {
      if (encerrado) return;
      encerrado = true;
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        if (onFimRef.current) onFimRef.current();
      }, 500);
    };

    let jaImprimiu = false;
    const imprimir = () => {
      if (jaImprimiu || encerrado) return;
      jaImprimiu = true;
      try {
        janela.focus();
        janela.print();
      } catch (e) {
        finalizar();
      }
    };

    const img = doc.querySelector('img');
    const agendar = () => setTimeout(imprimir, 250);
    if (img && !img.complete) {
      img.onload = agendar;
      img.onerror = agendar;
    }
    const espera = setTimeout(agendar, 1500);

    janela.addEventListener('afterprint', finalizar);

    return () => {
      clearTimeout(espera);
      janela.removeEventListener?.('afterprint', finalizar);
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    };
  }, []);

  return null;
}