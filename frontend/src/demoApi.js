const makeId = (prefix, sequence) => `${prefix}-${sequence}`;
const daysFromNow = (days) => new Date(Date.now() + days * 86400000).toISOString();
const copy = (value) => JSON.parse(JSON.stringify(value));

const createInitialState = () => {
  const clients = [
    { _id: 'demo-client-1', name: 'Cliente de demonstração 01', phone: '', email: '', document: '', address: '' },
    { _id: 'demo-client-2', name: 'Cliente de demonstração 02', phone: '', email: '', document: '', address: '' },
    { _id: 'demo-client-3', name: 'Cliente de demonstração 03', phone: '', email: '', document: '', address: '' },
  ];
  const products = [
    { _id: 'demo-product-1', name: 'Banner demonstrativo', code: 'DEMO-01', saleUnit: 'square_meter', price: 85, active: true },
    { _id: 'demo-product-2', name: 'Adesivo demonstrativo', code: 'DEMO-02', saleUnit: 'linear_meter', price: 32, active: true },
    { _id: 'demo-product-3', name: 'Impressão demonstrativa', code: 'DEMO-03', saleUnit: 'unit', price: 18, active: true },
  ];
  const createOrder = (sequence, clientIndex, status, production, finalValue, amountPaid, description) => ({
    _id: makeId('demo-order', sequence),
    number: String(sequence).padStart(5, '0'),
    client: clients[clientIndex],
    items: [{ description, quantity: 1, unitPrice: finalValue, total: finalValue }],
    totalValue: finalValue,
    discount: 0,
    finalValue,
    downPayment: amountPaid,
    amountPaid,
    payments: amountPaid ? [{ amount: amountPaid, method: 'pix', type: 'entrada', paidAt: daysFromNow(-2) }] : [],
    paymentMethod: 'pix',
    status,
    paymentStatus: amountPaid >= finalValue ? 'pago' : amountPaid > 0 ? 'parcial' : 'aberto',
    production,
    installments: [],
    history: [],
    deliveryDate: daysFromNow(7),
    observations: '',
    createdAt: daysFromNow(-sequence),
  });

  return {
    clients,
    products,
    orders: [
      createOrder(1, 0, 'pendente', 'nao_iniciado', 240, 0, 'Banner demonstrativo'),
      createOrder(2, 1, 'aprovado', 'em_producao', 320, 120, 'Adesivo demonstrativo'),
      createOrder(3, 2, 'concluido', 'concluido', 180, 180, 'Impressão demonstrativa'),
    ],
    payables: [
      { _id: 'demo-payable-1', description: 'Material demonstrativo', category: 'insumo', value: 95, dueDate: daysFromNow(2), paid: false, recurring: false, notes: '' },
      { _id: 'demo-payable-2', description: 'Despesa demonstrativa', category: 'consumo', value: 45, dueDate: daysFromNow(-4), paid: false, recurring: false, notes: '' },
      { _id: 'demo-payable-3', description: 'Conta demonstrativa paga', category: 'outro', value: 60, dueDate: daysFromNow(-8), paid: true, recurring: false, notes: '' },
    ],
    nextClientId: 4,
    nextProductId: 4,
    nextOrderId: 4,
    nextPayableId: 4,
  };
};

const httpError = (status, message) => Object.assign(new Error(message), { status });
const getById = (items, id, type) => {
  const item = items.find((entry) => entry._id === id);
  if (!item) throw httpError(404, `${type} não encontrado.`);
  return item;
};

const paginate = (items, params, summary) => {
  const page = Math.max(1, Number.parseInt(params.get('page') || '1', 10));
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(params.get('pageSize') || '20', 10)));
  const start = (page - 1) * pageSize;
  return { items: copy(items.slice(start, start + pageSize)), page, pageSize, total: items.length, ...(summary ? { summary } : {}) };
};

const listResponse = (items, params, summary) => (
  params.has('page') || params.has('pageSize') ? paginate(items, params, summary) : copy(items)
);

const matchText = (values, query) => !query
  || values.some((value) => String(value || '').toLocaleLowerCase().includes(query.toLocaleLowerCase()));

export function createDemoApi() {
  const state = createInitialState();

  const getDashboard = (params) => {
    const orders = state.orders.filter((order) => {
      if (params.get('clientId') && params.get('clientId') !== 'all'
        && order.client?._id !== params.get('clientId')) return false;
      return true;
    });
    const confirmed = orders.filter((order) => order.status !== 'pendente');
    const openPayables = state.payables.filter((payable) => !payable.paid);
    const totalRevenue = confirmed.reduce((sum, order) => sum + order.finalValue, 0);
    const totalReceived = confirmed.reduce((sum, order) => sum + order.amountPaid, 0);
    const toReceive = Math.max(0, totalRevenue - totalReceived);
    const totalPayables = openPayables.reduce((sum, payable) => sum + payable.value, 0);
    const today = new Date();
    const overdue = openPayables.filter((payable) => new Date(payable.dueDate) < today);
    const dueSoon = openPayables.filter((payable) => {
      const dueDate = new Date(payable.dueDate);
      return dueDate >= today && dueDate <= new Date(Date.now() + 3 * 86400000);
    });
    const trend = {
      last7Days: Array.from({ length: 7 }, (_, index) => ({
        label: new Date(Date.now() - (6 - index) * 86400000).toLocaleDateString('pt-BR', { weekday: 'short' }),
        value: index === 6 ? totalReceived : 0,
      })),
      last6Months: Array.from({ length: 6 }, (_, index) => ({
        label: new Date(new Date().getFullYear(), new Date().getMonth() - (5 - index), 1)
          .toLocaleDateString('pt-BR', { month: 'short' }),
        revenue: index === 5 ? totalRevenue : 0,
        received: index === 5 ? totalReceived : 0,
      })),
    };

    return {
      counts: {
        orders: confirmed.length,
        pending: orders.filter((order) => order.status === 'pendente').length,
        approved: orders.filter((order) => order.status === 'aprovado').length,
        concluded: orders.filter((order) => order.status === 'concluido').length,
        inProduction: orders.filter((order) => order.production === 'em_producao').length,
        paused: orders.filter((order) => order.production === 'pausado').length,
        clients: state.clients.length,
      },
      finance: {
        totalRevenue,
        totalDiscounts: 0,
        netRevenue: totalRevenue,
        totalReceived,
        toReceive,
        liquidity: { receivables: toReceive, payables: totalPayables, netCash: toReceive - totalPayables },
        totalPayables,
        directCosts: totalPayables,
        operatingExpenses: 0,
        grossProfit: totalRevenue - totalPayables,
        ebitda: totalRevenue - totalPayables,
        ebitdaMargin: totalRevenue ? ((totalRevenue - totalPayables) / totalRevenue) * 100 : 0,
        receivedToday: 0,
        receivedThisWeek: totalReceived,
        receivedThisMonth: totalReceived,
        cashFlowComparison: {
          weekly: { current: totalReceived, previous: 0, delta: totalReceived, deltaPct: totalReceived ? 100 : 0 },
          monthly: { current: totalReceived, previous: 0, delta: totalReceived, deltaPct: totalReceived ? 100 : 0 },
        },
        trend,
      },
      analytics: {
        clients: state.clients.map((client) => ({
          name: client.name,
          revenue: confirmed.filter((order) => order.client?._id === client._id)
            .reduce((sum, order) => sum + order.finalValue, 0),
        })),
        services: [{ name: 'Serviços gráficos', revenue: totalRevenue, orders: confirmed.length }],
        monthlyComparison: trend.last6Months.map((month) => ({
          label: month.label,
          revenue: month.revenue,
          received: month.received,
          orders: confirmed.length,
        })),
      },
      warnings: {
        payablesOverdue: overdue.length,
        payablesOverdueValue: overdue.reduce((sum, payable) => sum + payable.value, 0),
        payablesDueSoon: dueSoon.length,
        payablesDueSoonValue: dueSoon.reduce((sum, payable) => sum + payable.value, 0),
        overdueList: overdue,
        dueSoonList: dueSoon,
      },
      details: {
        orders: confirmed,
        pending: orders.filter((order) => order.status === 'pendente'),
        inProduction: orders.filter((order) => order.production === 'em_producao'),
        paused: orders.filter((order) => order.production === 'pausado'),
        concluded: orders.filter((order) => order.status === 'concluido'),
        toReceive: confirmed.filter((order) => order.finalValue > order.amountPaid),
        payables: openPayables,
        clients: state.clients,
        approved: orders.filter((order) => order.status === 'aprovado'),
      },
      recentOrders: orders.slice(0, 10),
    };
  };

  const getPayablesSummary = () => {
    const today = new Date();
    const open = state.payables.filter((payable) => !payable.paid);
    const paid = state.payables.filter((payable) => payable.paid);
    const overdue = open.filter((payable) => new Date(payable.dueDate) < today);
    const dueSoon = open.filter((payable) => {
      const dueDate = new Date(payable.dueDate);
      return dueDate >= today && dueDate <= new Date(Date.now() + 3 * 86400000);
    });
    return {
      totalOpen: open.reduce((sum, payable) => sum + payable.value, 0),
      totalPaid: paid.reduce((sum, payable) => sum + payable.value, 0),
      totalOverdue: overdue.reduce((sum, payable) => sum + payable.value, 0),
      totalDueSoon: dueSoon.reduce((sum, payable) => sum + payable.value, 0),
    };
  };

  return async function demoApi(path, { method = 'GET', body = {} } = {}) {
    const url = new URL(path, 'http://demo.local');
    const params = url.searchParams;
    const segments = url.pathname.split('/').filter(Boolean);
    const [apiPrefix, resource, id] = segments;
    const action = segments.slice(3).join('/');
    if (apiPrefix !== 'api' || method !== method.toUpperCase()) throw httpError(404, 'Rota não encontrada.');

    if (resource === 'dashboard' && method === 'GET') return getDashboard(params);

    if (resource === 'clients') {
      if (method === 'GET' && !id) {
        const clients = state.clients.filter((client) => matchText([client.name], params.get('q')));
        return listResponse(clients.map((client) => {
          const orders = state.orders.filter((order) => order.client?._id === client._id);
          return {
            ...client,
            ordersCount: orders.length,
            openOrders: orders.filter((order) => order.status !== 'concluido').length,
            totalSpent: orders.reduce((sum, order) => sum + order.finalValue, 0),
          };
        }), params);
      }
      if (method === 'POST' && !id) {
        const client = {
          _id: makeId('demo-client', state.nextClientId++),
          name: String(body.name || '').trim(),
          phone: String(body.phone || '').trim(),
          email: String(body.email || ''),
          document: String(body.document || ''),
          address: String(body.address || ''),
        };
        if (!client.name || !client.phone) throw httpError(400, 'Informe nome e telefone.');
        state.clients.unshift(client);
        return copy(client);
      }
      if (method === 'GET' && id) {
        const client = getById(state.clients, id, 'Cliente');
        return { ...copy(client), orders: copy(state.orders.filter((order) => order.client?._id === id)) };
      }
    }

    if (resource === 'products') {
      if (method === 'GET' && !id) {
        const products = state.products.filter((product) => (
          (params.get('includeInactive') === 'true' || product.active)
          && matchText([product.name, product.code], params.get('q'))
        ));
        return listResponse(products, params);
      }
      if (method === 'POST' && !id) {
        const product = { ...body, _id: makeId('demo-product', state.nextProductId++), active: true, price: Number(body.price || 0) };
        if (!product.name || product.price < 0) throw httpError(400, 'Informe um nome e preço válido.');
        state.products.unshift(product);
        return copy(product);
      }
      if (id && method === 'PUT') {
        const product = getById(state.products, id, 'Produto');
        Object.assign(product, body, { price: Number(body.price || 0) });
        return copy(product);
      }
      if (id && action === 'deactivate' && method === 'PATCH') {
        const product = getById(state.products, id, 'Produto');
        product.active = false;
        return copy(product);
      }
    }

    if (resource === 'payables') {
      if (method === 'GET' && !id) {
        let payables = state.payables;
        if (params.has('paid')) payables = payables.filter((payable) => payable.paid === (params.get('paid') === 'true'));
        return listResponse(payables, params, getPayablesSummary());
      }
      if (method === 'POST' && !id) {
        const payable = { ...body, _id: makeId('demo-payable', state.nextPayableId++), paid: false, value: Number(body.value || 0) };
        if (!payable.description || !payable.value || !payable.dueDate) throw httpError(400, 'Informe descrição, valor e vencimento.');
        state.payables.unshift(payable);
        return copy(payable);
      }
      if (id && action === 'pay' && method === 'POST') {
        const payable = getById(state.payables, id, 'Conta');
        payable.paid = true;
        return copy(payable);
      }
      if (id && method === 'DELETE') {
        state.payables = state.payables.filter((payable) => payable._id !== id);
        return { ok: true };
      }
    }

    if (resource === 'orders') {
      if (id === 'receivables' && method === 'GET') {
        let orders = state.orders.filter((order) => order.status !== 'pendente');
        if (params.get('filter') === 'open') orders = orders.filter((order) => order.amountPaid < order.finalValue);
        if (params.get('filter') === 'paid') orders = orders.filter((order) => order.amountPaid >= order.finalValue);
        const summary = {
          totalOpen: orders.reduce((sum, order) => sum + Math.max(0, order.finalValue - order.amountPaid), 0),
          totalReceived: state.orders.reduce((sum, order) => sum + order.amountPaid, 0),
          upcoming: [],
        };
        return paginate(orders, params, summary);
      }
      if (id === 'merge' && method === 'POST') {
        throw httpError(400, 'A agregação não está disponível na demonstração.');
      }
      if (method === 'GET' && !id) {
        let orders = state.orders;
        for (const key of ['status', 'paymentStatus', 'production']) {
          if (params.has(key)) orders = orders.filter((order) => order[key] === params.get(key));
        }
        orders = orders.filter((order) => matchText([order.number, order.client?.name], params.get('q')));
        return listResponse(orders, params);
      }
      if (method === 'POST' && !id) {
        const clientId = typeof body.client === 'string' ? body.client : body.client?._id;
        const client = clientId ? getById(state.clients, clientId, 'Cliente') : null;
        const items = (body.items || []).filter((item) => item.description?.trim()).map((item) => ({
          ...item,
          quantity: Number(item.quantity || 0),
          unitPrice: Number(item.unitPrice || 0),
          total: Number(item.quantity || 0) * Number(item.unitPrice || 0),
        }));
        const totalValue = items.reduce((sum, item) => sum + item.total, 0);
        const discount = Number(body.discount || 0);
        const finalValue = Math.max(0, totalValue - discount);
        const order = {
          ...body,
          _id: makeId('demo-order', state.nextOrderId++),
          number: String(state.nextOrderId - 1).padStart(5, '0'),
          client,
          items,
          totalValue,
          discount,
          finalValue,
          amountPaid: Number(body.downPayment || 0),
          payments: [],
          status: 'pendente',
          paymentStatus: 'aberto',
          production: 'nao_iniciado',
          installments: body.installments || [],
          createdAt: new Date().toISOString(),
        };
        state.orders.unshift(order);
        return copy(order);
      }
      if (id && method === 'GET' && !action) return copy(getById(state.orders, id, 'Pedido'));
      if (id && method === 'PUT' && !action) {
        const order = getById(state.orders, id, 'Pedido');
        const clientId = typeof body.client === 'string' ? body.client : body.client?._id;
        const client = clientId ? getById(state.clients, clientId, 'Cliente') : order.client;
        const items = body.items?.map((item) => ({
          ...item,
          quantity: Number(item.quantity || 0),
          unitPrice: Number(item.unitPrice || 0),
          total: Number(item.quantity || 0) * Number(item.unitPrice || 0),
        })) || order.items;
        const totalValue = items.reduce((sum, item) => sum + item.total, 0);
        const discount = Number(body.discount ?? order.discount);
        Object.assign(order, body, { client, items, totalValue, discount, finalValue: Math.max(0, totalValue - discount) });
        return copy(order);
      }
      if (id && method === 'DELETE' && !action) {
        state.orders = state.orders.filter((order) => order._id !== id);
        return { ok: true };
      }
      if (id && action === 'whatsapp' && method === 'GET') {
        const order = getById(state.orders, id, 'Pedido');
        if (!order.client?.phone) throw httpError(400, 'Este cliente não possui telefone cadastrado.');
        const text = `Documento de demonstração #${order.number} — Total: R$ ${order.finalValue.toFixed(2)}`;
        return {
          phone: order.client.phone,
          text,
          link: `https://wa.me/${order.client.phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`,
          documentLabel: order.status === 'pendente' ? 'Orçamento' : 'Pedido',
        };
      }
      if (id && action === 'approve' && method === 'POST') {
        const order = getById(state.orders, id, 'Pedido');
        order.status = 'aprovado';
        return copy(order);
      }
      if (id && action === 'complete' && method === 'POST') {
        const order = getById(state.orders, id, 'Pedido');
        order.status = 'concluido';
        order.production = 'concluido';
        return copy(order);
      }
      if (id && action === 'production/start' && method === 'POST') {
        const order = getById(state.orders, id, 'Pedido');
        order.production = 'em_producao';
        return copy(order);
      }
      if (id && action === 'production/pause' && method === 'POST') {
        const order = getById(state.orders, id, 'Pedido');
        order.production = 'pausado';
        return copy(order);
      }
      if (id && action === 'production/resume' && method === 'POST') {
        const order = getById(state.orders, id, 'Pedido');
        order.production = 'em_producao';
        return copy(order);
      }
      if (id && action === 'payments' && method === 'POST') {
        const order = getById(state.orders, id, 'Pedido');
        const amount = Number(body.amount || 0);
        if (amount <= 0) throw httpError(400, 'Informe um valor válido.');
        order.amountPaid = Math.min(order.finalValue, order.amountPaid + amount);
        order.payments.push({ amount, method: body.paymentMethod || 'pix', type: 'pagamento', paidAt: new Date().toISOString() });
        order.paymentStatus = order.amountPaid >= order.finalValue ? 'pago' : 'parcial';
        return copy(order);
      }
    }

    throw httpError(404, 'Rota não encontrada.');
  };
}

export const demoApi = createDemoApi();
