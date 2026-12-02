import { demoApi } from './demoApi.js';

const BASE = import.meta.env.VITE_API_URL || '';
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

export const apiUrl = (path) => `${BASE}${path}`;
const token = () => localStorage.getItem('sp_token');

export async function api(path, { method = 'GET', body } = {}) {
  if (DEMO_MODE) return demoApi(path, { method, body });

  let res;
  try {
    res = await fetch(apiUrl(path), {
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
  if (!res.ok) throw new Error(data.message || `Erro ${res.status}`);
  return data;
}

export const fmt = (v) =>
  Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('pt-BR') : '—';

export const onlyDigits = (s) => (s || '').replace(/\D/g, '');
