import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';
import { jsPDF } from 'npm:jspdf@2.5.2';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    // Data alvo: parametro ou ontem (para rodar diario as 07h pegando dia anterior completo)
    const body = await req.json().catch(() => ({}));
    let targetDate = body.data;

    if (!targetDate) {
      const now = new Date();
      const saoPauloStr = now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' });
      const saoPauloDate = new Date(saoPauloStr);
      saoPauloDate.setDate(saoPauloDate.getDate() - 1);
      targetDate = saoPauloDate.toISOString().split('T')[0];
    }

    // Buscar todas as folhas do dia
    const [laminacao, acabamento, secador, colagem, produtividade] = await Promise.all([
      base44.asServiceRole.entities.FolhaQualidadeLaminacao.filter({ data: targetDate }),
      base44.asServiceRole.entities.FolhaQualidadeAcabamento.filter({ data: targetDate }),
      base44.asServiceRole.entities.FolhaSecador.filter({ data: targetDate }),
      base44.asServiceRole.entities.FolhaColagem.filter({ data: targetDate }),
      base44.asServiceRole.entities.FolhaProdutividade.filter({ data: targetDate }),
    ]);

    const totalFolhas = laminacao.length + acabamento.length + secador.length + colagem.length + produtividade.length;

    if (totalFolhas === 0) {
      return Response.json({ ok: true, message: 'Nenhuma folha encontrada para a data', date: targetDate });
    }

    // Gerar PDF
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;
    let y = 20;

    const checkPage = (extra = 0) => {
      if (y + extra > pageHeight - 20) { doc.addPage(); y = 20; }
    };

    // Cabecalho
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Relatorio Diario de Producao', margin, y);
    y += 8;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Data: ${formatDateBR(targetDate)}`, margin, y);
    y += 6;
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })} | Total de folhas: ${totalFolhas}`, margin, y);
    doc.setTextColor(0);
    y += 10;

    const addSectionTitle = (title, count) => {
      checkPage(12);
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.setFillColor(230, 230, 235);
      doc.rect(margin, y - 5, pageWidth - margin * 2, 8, 'F');
      doc.text(`${title} (${count})`, margin + 2, y);
      y += 9;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
    };

    const addLine = (text, indent = 0) => {
      checkPage(5);
      doc.text(text, margin + indent, y);
      y += 4;
    };

    // === LAMINACAO ===
    if (laminacao.length > 0) {
      addSectionTitle('Laminacao', laminacao.length);
      laminacao.forEach(folha => {
        checkPage(15);
        doc.setFont('helvetica', 'bold');
        addLine(`${folha.torno || '-'} | Turno: ${folha.turno || '-'} | Inspetor: ${folha.nome_inspector || '-'} | Status: ${folha.status || '-'}`);
        doc.setFont('helvetica', 'normal');
        const regs = folha.registros || [];
        addLine(`Registros: ${regs.length} | Conferencias de laminas: ${(folha.conferencia_laminas || []).length}`);
        regs.forEach(reg => {
          addLine(`  ${reg.hora || ''} | Esp: ${reg.esp_freq ?? '-'}/${reg.esp_minima ?? '-'}~${reg.esp_maxima ?? '-'} | Comp: ${reg.comp ?? '-'}/${reg.comp2 ?? '-'} | Resp: ${reg.responsavel || '-'}${reg.obs ? ' | ' + reg.obs : ''}`, 2);
        });
        y += 3;
      });
    }

    // === ACABAMENTO ===
    if (acabamento.length > 0) {
      addSectionTitle('Acabamento', acabamento.length);
      acabamento.forEach(folha => {
        checkPage(15);
        doc.setFont('helvetica', 'bold');
        addLine(`Tipo: ${folha.tipo || '-'} | Turno: ${folha.turno || '-'} | Resp: ${folha.responsavel || '-'} | Status: ${folha.status || '-'}`);
        doc.setFont('helvetica', 'normal');
        const regs = folha.registros_esquadrejadeira || folha.registros_produto_acabado || folha.registros_lixadeira_v2 || folha.registros_formao_v2 || folha.registros_prensa_v2 || [];
        addLine(`Registros: ${Array.isArray(regs) ? regs.length : 0}${folha.obs ? ' | Obs: ' + folha.obs : ''}`);
        y += 3;
      });
    }

    // === SECADOR ===
    if (secador.length > 0) {
      addSectionTitle('Secador', secador.length);
      secador.forEach(folha => {
        checkPage(15);
        doc.setFont('helvetica', 'bold');
        addLine(`${folha.secador || '-'} | Equipe: ${folha.equipe || '-'} | Operador: ${folha.operador || '-'} | Status: ${folha.status || '-'}`);
        doc.setFont('helvetica', 'normal');
        const itens = folha.itens || [];
        addLine(`Itens: ${itens.length}`);
        itens.forEach(item => {
          addLine(`  ${item.hora || ''} | ${item.especie || '-'} | Umidade: ${item.umidade ?? '-'} | Esp: ${item.espessura ?? '-'} | ${item.comprimento ?? '-'}x${item.largura ?? '-'} | M3: ${item.m3 ?? '-'}`, 2);
        });
        y += 3;
      });
    }

    // === COLAGEM ===
    if (colagem.length > 0) {
      addSectionTitle('Colagem', colagem.length);
      colagem.forEach(folha => {
        checkPage(12);
        doc.setFont('helvetica', 'bold');
        addLine(`Turno: ${folha.turno || '-'} | Total M3: ${folha.total_m3 ?? '-'} | Status: ${folha.status || '-'}`);
        doc.setFont('helvetica', 'normal');
        const itens = folha.itens || [];
        addLine(`Itens: ${itens.length}`);
        itens.forEach(item => {
          addLine(`  Pedido: ${item.pedido || '-'} | ${item.espessura ?? '-'}mm | ${item.dimensoes || '-'} | ${item.pcs ?? '-'} pcs | ${item.m3 ?? '-'} M3`, 2);
        });
        y += 3;
      });
    }

    // === PRODUTIVIDADE ===
    if (produtividade.length > 0) {
      addSectionTitle('Produtividade', produtividade.length);
      produtividade.forEach(folha => {
        checkPage(12);
        doc.setFont('helvetica', 'bold');
        addLine(`Folha ${folha.numero_folha ?? '-'} | ${folha.descricao || '-'} | Turno: ${folha.turno || '-'} | Status: ${folha.status || '-'}`);
        doc.setFont('helvetica', 'normal');
        addLine(`Qualidade: ${folha.qualidade || '-'} | Contrato: ${folha.contrato || '-'}`);
        const equipes = folha.equipes || [];
        addLine(`Equipes: ${equipes.length}`);
        equipes.forEach(eq => {
          addLine(`  Equipe ${eq.numero || '-'}: ${eq.dimensao || '-'} | Esp: ${eq.espessura_mm ?? '-'}mm | Qual: ${eq.qualidade || '-'}`, 2);
        });
        const producao = folha.producao || [];
        producao.forEach(prod => {
          const total = prod.total ?? Object.values(prod).filter(v => typeof v === 'number').reduce((a, b) => a + b, 0);
          addLine(`  ${prod.hora || ''} | Total: ${total}`, 2);
        });
        y += 3;
      });
    }

    // Gerar bytes do PDF
    const pdfBytes = doc.output('arraybuffer');

    // Upload para Google Drive
    const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlesheets');

    const metadata = {
      name: `Relatorio_PCP_${targetDate}.pdf`,
      mimeType: 'application/pdf'
    };

    const formData = new FormData();
    formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    formData.append('file', new Blob([pdfBytes], { type: 'application/pdf' }));

    const uploadRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData
      }
    );

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      throw new Error(`Erro ao salvar no Google Drive: ${errText}`);
    }

    const uploadData = await uploadRes.json();

    return Response.json({
      ok: true,
      date: targetDate,
      totalFolhas,
      counts: {
        laminacao: laminacao.length,
        acabamento: acabamento.length,
        secador: secador.length,
        colagem: colagem.length,
        produtividade: produtividade.length,
      },
      fileId: uploadData.id,
      fileName: uploadData.name,
      link: uploadData.webViewLink
    });
  } catch (error) {
    console.error('Erro ao gerar relatorio PDF diario:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});

function formatDateBR(dateStr) {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}