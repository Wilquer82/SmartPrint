import { Printer } from 'lucide-react';
import { api, apiUrl, fmt, fmtDate } from '../api.js';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

// Impressão de proposta. Na demonstração, gera documento local a partir do mock.
export default function ProposalPrintButton({ proposalId, className = '' }) {
  const printProposal = async () => {
    try {
      if (import.meta.env.VITE_DEMO_MODE === 'true') {
        const proposal = await api(`/api/proposals/${proposalId}`);
        const printWindow = window.open('', '_blank', 'width=980,height=760');
        if (!printWindow) {
          alert('Seu navegador bloqueou a janela de impressão. Permita pop-ups e tente novamente.');
          return;
        }
        const items = (proposal.items || []).map((item) => (
          `<li>${escapeHtml(item.description)} — ${escapeHtml(item.quantity)} ${escapeHtml(item.unit || 'un')} × ${escapeHtml(fmt(item.unitPrice))} = ${escapeHtml(fmt(item.total))}</li>`
        )).join('');
        printWindow.document.write(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Proposta de demonstração</title><body style="font-family:Arial,sans-serif;padding:24px"><h1>Proposta de demonstração #${escapeHtml(proposal.number)}</h1><p>Cliente: ${escapeHtml(proposal.client?.name || proposal.clientSnapshot?.name || 'Cliente de demonstração')}</p><p>Validade: ${escapeHtml(fmtDate(proposal.validityDate))}</p><ul>${items}</ul><p><strong>Total: ${escapeHtml(fmt(proposal.totalAmount))}</strong></p></body></html>`);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        return;
      }
      const tokenValue = localStorage.getItem('sp_token');
      const response = await fetch(apiUrl(`/api/proposals/${proposalId}/pdf`), {
        headers: {
          'Content-Type': 'application/pdf',
          ...(tokenValue ? { Authorization: `Bearer ${tokenValue}` } : {}),
        },
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'Não foi possível gerar o PDF da proposta.');
      }
      const blob = await response.blob();
      const pdfUrl = URL.createObjectURL(blob);
      const printWindow = window.open(pdfUrl, '_blank', 'width=980,height=760');
      if (!printWindow) {
        alert('Seu navegador bloqueou a janela de impressão. Permita pop-ups e tente novamente.');
        return;
      }
      setTimeout(() => { printWindow.focus(); printWindow.print(); }, 500);
    } catch (e) {
      alert(e.message);
    }
  };
  return (
    <button type="button" onClick={printProposal} className={`inline-flex items-center gap-2 rounded-lg border text-sm hover:bg-slate-50 ${className}`}>
      <Printer size={16} /> Imprimir
    </button>
  );
}
