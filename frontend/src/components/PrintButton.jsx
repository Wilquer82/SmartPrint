import { Printer } from 'lucide-react';
import { api, apiUrl } from '../api.js';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[character]));

export default function PrintButton({ orderId, className = '' }) {
  const printOrder = async () => {
    try {
      const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';
      if (demoMode) {
        const order = await api(`/api/orders/${orderId}`);
        const printWindow = window.open('', '_blank', 'width=980,height=760');
        if (!printWindow) throw new Error('Permita pop-ups para imprimir este documento.');

        const items = (order.items || []).map((item) => (
          `<li>${escapeHtml(item.description)} — ${escapeHtml(item.quantity)} × ${escapeHtml(item.unitPrice)}</li>`
        )).join('');
        printWindow.document.write(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Documento de demonstração</title><body><h1>Documento de demonstração</h1><p>Pedido #${escapeHtml(order.number)}</p><p>Cliente: ${escapeHtml(order.client?.name || 'Cliente de demonstração')}</p><ul>${items}</ul><p>Total: ${escapeHtml(order.finalValue)}</p></body></html>`);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        return;
      }

      const response = await fetch(apiUrl(`/api/orders/${orderId}/pdf`), {
        headers: {
          'Content-Type': 'application/pdf',
          ...(localStorage.getItem('sp_token')
            ? { Authorization: `Bearer ${localStorage.getItem('sp_token')}` }
            : {}),
        },
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'Não foi possível gerar o PDF do documento.');
      }

      const blob = await response.blob();
      const pdfUrl = URL.createObjectURL(blob);
      const printWindow = window.open(pdfUrl, '_blank', 'width=980,height=760');
      if (!printWindow) {
        alert('Seu navegador bloqueou a janela de impressão. Permita pop-ups e tente novamente.');
        return;
      }

      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
      }, 500);
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <button
      type="button"
      onClick={printOrder}
      className={`inline-flex items-center gap-2 rounded-lg border text-sm hover:bg-slate-50 ${className}`}
    >
      <Printer size={16} /> Imprimir
    </button>
  );
}
