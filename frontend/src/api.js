import { formatCivilDate, formatInstantDate } from './dateUtils.js';
import { demoApi, demoCsv } from './demoApi.js';

const BASE = import.meta.env.VITE_API_URL || '';
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';
const token = () => localStorage.getItem('sp_token');

export const apiUrl = (path) => `${BASE}${path}`;
export const isDemoMode = DEMO_MODE;

export async function api(path, { method = 'GET', body } = {}) {
  if (DEMO_MODE) return demoApi(path, { method, body });
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Verifique se o backend está ativo no Render.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || `Erro ${res.status}`), { status: res.status });
  return data;
}

export async function downloadCsv(path) {
  if (DEMO_MODE) {
    const { filename, content } = await demoCsv(path);
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  let res;
  const authToken = token();
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Verifique se o backend está ativo no Render.');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || `Erro ${res.status} ao exportar.`);
  }
  const blob = await res.blob();
  const filename = res.headers.get('Content-Disposition')?.match(/filename="?([^";]+)"?/i)?.[1] || 'export.csv';
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fmt = (v) =>
  Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const fmtDate = (d) => (d ? formatInstantDate(d) : '—');
export const fmtCivilDate = formatCivilDate;
export const onlyDigits = (s) => (s || '').replace(/\D/g, '');

// ---- Módulo de Propostas (wrappers do helper genérico api()) ----
export const getProposals = (params = '') => api(`/api/proposals${params ? `?${params}` : ''}`);
export const getProposal = (id) => api(`/api/proposals/${id}`);
export const createProposal = (data) => api('/api/proposals', { method: 'POST', body: data });
export const updateProposal = (id, data) => api(`/api/proposals/${id}`, { method: 'PUT', body: data });
export const deleteProposal = (id) => api(`/api/proposals/${id}`, { method: 'DELETE' });
export const updateProposalStatus = (id, status) => api(`/api/proposals/${id}/status`, { method: 'PATCH', body: { status } });
export const getProposalWhatsApp = (id) => api(`/api/proposals/${id}/whatsapp`);
