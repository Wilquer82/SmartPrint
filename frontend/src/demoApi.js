// Mock 100% local da demonstração pública.
// Nenhuma chamada de rede, nenhum dado real: tudo vive na memória da sessão
// e reseta ao recarregar a página. Cobre todos os endpoints que o front chama.
const makeId = (prefix, sequence) => `${prefix}-${sequence}`;
const daysFromNow = (days) => new Date(Date.now() + days * 86400000).toISOString();
const copy = (value) => JSON.parse(JSON.stringify(value));
const round2 = (value) => Math.round(Number(value || 0) * 100) / 100;
const roundUp = (value) => Math.ceil(round2(Math.max(0, value)));

export const saoPauloDateKey = (date = new Date()) => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(date);

const DEMO_ADMIN = {
  _id: 'demo-user-admin', name: 'Visitante (demonstração)', username: 'visitante',
  email: 'visitante@demonstracao.local', role: 'admin', active: true,
};

const createInitialState = () => {
  const users = [
    { ...DEMO_ADMIN },
    { _id: 'demo-user-2', name: 'Atendente de demonstração', username: 'atendente.demo', email: 'atendente@demonstracao.local', role: 'atendente', active: true },
    { _id: 'demo-user-3', name: 'Produção de demonstração', username: 'producao.demo', email: 'producao@demonstracao.local', role: 'producao', active: true },
  ];
  const clients = [
    { _id: 'demo-client-1', name: 'Cliente de demonstração 01', phone: '', email: '', document: '', address: '', city: '', state: '', notes: '' },
    { _id: 'demo-client-2', name: 'Cliente de demonstração 02', phone: '', email: '', document: '', address: '', city: '', state: '', notes: '' },
    { _id: 'demo-client-3', name: 'Cliente de demonstração 03', phone: '', email: '', document: '', address: '', city: '', state: '', notes: '' },
  ];
  const products = [
    { _id: 'demo-product-1', name: 'Banner demonstrativo', code: 'DEMO-01', saleUnit: 'square_meter', price: 85, costPrice: 38, category: 'grande_formato', active: true, priceTiers: [], imageUrl: '' },
    { _id: 'demo-product-2', name: 'Adesivo demonstrativo', code: 'DEMO-02', saleUnit: 'linear_meter', price: 32, costPrice: 14, category: 'adesivos', active: true, priceTiers: [], imageUrl: '' },
    { _id: 'demo-product-3', name: 'Impressão demonstrativa', code: 'DEMO-03', saleUnit: 'unit', price: 18, costPrice: 7, category: 'xerox_impressao', active: true, priceTiers: [{ minQuantity: 10, price: 15 }], imageUrl: '' },
    { _id: 'demo-product-4', name: 'Cartão demonstrativo (cento)', code: 'DEMO-04', saleUnit: 'unit', price: 65, costPrice: 28, category: 'papelaria', active: true, priceTiers: [], imageUrl: '' },
    { _id: 'demo-product-5', name: 'Placa demonstrativa', code: 'DEMO-05', saleUnit: 'unit', price: 140, costPrice: 70, category: 'fachada', active: false, priceTiers: [], imageUrl: '' },
  ];

  let paymentSeq = 0;
  const createOrder = (cfg) => {
    const items = cfg.items.map((item, index) => ({
      _id: `demo-item-${cfg.sequence}-${index + 1}`,
      quantity: 1, unitPrice: item.total, installationFee: 0, travelFee: 0, ...item,
      total: round2(Number(item.quantity || 1) * Number(item.unitPrice ?? item.total) + Number(item.installationFee || 0) + Number(item.travelFee || 0)),
    }));
    const totalValue = round2(items.reduce((sum, item) => sum + item.total, 0));
    const discount = cfg.discount || 0;
    const finalValue = roundUp(totalValue - discount);
    const payments = (cfg.payments || []).map((payment) => ({
      _id: makeId('demo-payment', ++paymentSeq), method: 'pix', type: 'pagamento', paidAt: daysFromNow(-1), ...payment,
    }));
    const amountPaid = round2(payments.filter((p) => !p.canceledAt).reduce((sum, p) => sum + p.amount, 0));
    return {
      _id: makeId('demo-order', cfg.sequence),
      number: String(cfg.sequence).padStart(5, '0'),
      client: cfg.clientIndex == null ? null : clients[cfg.clientIndex],
      items, totalValue, discount, finalValue,
      downPayment: payments[0]?.amount || 0, amountPaid, payments,
      paymentDiscounts: [], paymentMethod: cfg.paymentMethod || 'pix',
      status: cfg.status, paymentStatus: amountPaid >= finalValue ? 'quitado' : amountPaid > 0 ? 'parcial' : 'aberto',
      production: cfg.production, productionStage: cfg.productionStage || 'arte',
      productionAssignee: cfg.assigneeIndex == null ? null : { _id: users[cfg.assigneeIndex]._id, name: users[cfg.assigneeIndex].name, role: users[cfg.assigneeIndex].role },
      skippedStages: [], priority: cfg.priority || 'normal',
      installments: cfg.installments || [], attachments: [],
      history: cfg.history || [{ action: 'criado', by: 'Visitante (demonstração)', at: daysFromNow(-cfg.sequence), note: '' }],
      deliveryDate: daysFromNow(cfg.deliveryInDays ?? 7),
      observations: cfg.observations || '',
      createdAt: daysFromNow(-cfg.sequence), updatedAt: daysFromNow(-1),
    };
  };

  const orders = [
    createOrder({ sequence: 1, clientIndex: 0, status: 'pendente', production: 'nao_iniciado', productionStage: 'arte', deliveryInDays: 5, items: [{ description: 'Banner demonstrativo 2m × 1m', quantity: 2, unitPrice: 120, productId: 'demo-product-1', category: 'grande_formato', saleUnit: 'square_meter' }] }),
    createOrder({ sequence: 2, clientIndex: 1, status: 'aprovado', production: 'em_producao', productionStage: 'impressao', priority: 'alta', assigneeIndex: 2, deliveryInDays: 0, items: [{ description: 'Adesivo demonstrativo', quantity: 4, unitPrice: 80, productId: 'demo-product-2', category: 'adesivos', saleUnit: 'linear_meter' }], payments: [{ amount: 120, method: 'pix', type: 'entrada', paidAt: daysFromNow(0) }] }),
    createOrder({ sequence: 3, clientIndex: 2, status: 'concluido', production: 'concluido', productionStage: 'entregue', deliveryInDays: -2, items: [{ description: 'Impressão demonstrativa', quantity: 10, unitPrice: 18, productId: 'demo-product-3', category: 'xerox_impressao', saleUnit: 'unit' }], payments: [{ amount: 180, method: 'dinheiro', paidAt: daysFromNow(0) }] }),
    createOrder({ sequence: 4, clientIndex: 0, status: 'aprovado', production: 'pausado', productionStage: 'acabamento', priority: 'urgente', assigneeIndex: 2, deliveryInDays: -1, items: [{ description: 'Placa demonstrativa', quantity: 1, unitPrice: 450, category: 'fachada', saleUnit: 'unit' }], payments: [{ amount: 200, method: 'credito', type: 'entrada', paidAt: daysFromNow(-3) }], installments: [{ _id: 'demo-installment-1', dueDate: daysFromNow(10), amount: 250, paid: false }] }),
    createOrder({ sequence: 5, clientIndex: 1, status: 'aprovado', production: 'nao_iniciado', productionStage: 'arte', assigneeIndex: 1, deliveryInDays: 3, items: [{ description: 'Cartão demonstrativo (cento)', quantity: 2, unitPrice: 65, productId: 'demo-product-4', category: 'papelaria', saleUnit: 'unit' }] }),
    createOrder({ sequence: 6, clientIndex: null, status: 'concluido', production: 'concluido', productionStage: 'entregue', deliveryInDays: -1, items: [{ description: 'Impressão demonstrativa', quantity: 2, unitPrice: 18, productId: 'demo-product-3', category: 'xerox_impressao', saleUnit: 'unit' }], payments: [{ amount: 36, method: 'pix', paidAt: daysFromNow(-1) }] }),
  ];

  const proposals = [
    {
      _id: 'demo-proposal-1', number: '00001', client: clients[0],
      clientSnapshot: { name: clients[0].name, phone: '(00) 90000-0001', email: '' },
      projectTitle: 'Comunicação visual demonstrativa',
      projectDescription: 'Projeto fictício para demonstrar a estrutura da proposta.',
      areasContemplated: 'Fachada e vitrine (demonstração).',
      executionProcess: 'Medição, arte, impressão e instalação (demonstração).',
      specialCourtesy: '', items: [
        { _id: 'demo-proposal-item-1', description: 'Banner demonstrativo', quantity: 2, unit: 'm²', unitPrice: 120, total: 240 },
        { _id: 'demo-proposal-item-2', description: 'Adesivo demonstrativo', quantity: 3, unit: 'm', unitPrice: 80, total: 240 },
      ],
      totalAmount: 480, status: 'enviada', validityDate: daysFromNow(10),
      paymentTerms: '50% de entrada e restante na entrega (demonstração)', deliveryTime: '5 dias úteis (demonstração)',
      observations: '', createdAt: daysFromNow(-2), updatedAt: daysFromNow(-1),
    },
    {
      _id: 'demo-proposal-2', number: '00002', client: clients[1],
      clientSnapshot: { name: clients[1].name, phone: '(00) 90000-0002', email: '' },
      projectTitle: '', projectDescription: '', areasContemplated: '', executionProcess: '', specialCourtesy: '',
      items: [{ _id: 'demo-proposal-item-3', description: 'Cartão demonstrativo (cento)', quantity: 1, unit: 'un', unitPrice: 65, total: 65 }],
      totalAmount: 65, status: 'rascunho', validityDate: daysFromNow(15),
      paymentTerms: '', deliveryTime: '', observations: '', createdAt: daysFromNow(-1), updatedAt: daysFromNow(-1),
    },
    {
      _id: 'demo-proposal-3', number: '00003', client: clients[2],
      clientSnapshot: { name: clients[2].name, phone: '(00) 90000-0003', email: '' },
      projectTitle: '', projectDescription: '', areasContemplated: '', executionProcess: '', specialCourtesy: '',
      items: [{ _id: 'demo-proposal-item-4', description: 'Placa demonstrativa', quantity: 1, unit: 'un', unitPrice: 450, total: 450 }],
      totalAmount: 450, status: 'aceita', validityDate: daysFromNow(7),
      paymentTerms: '', deliveryTime: '', observations: '', createdAt: daysFromNow(-4), updatedAt: daysFromNow(-2),
    },
  ];

  return {
    users, clients, products, orders, proposals,
    payables: [
      { _id: 'demo-payable-1', description: 'Material demonstrativo', category: 'insumo', value: 95, dueDate: daysFromNow(2), paid: false, recurring: false, notes: '', paymentMethod: 'pix' },
      { _id: 'demo-payable-2', description: 'Despesa demonstrativa', category: 'consumo', value: 45, dueDate: daysFromNow(-4), paid: false, recurring: false, notes: '', paymentMethod: 'pix' },
      { _id: 'demo-payable-3', description: 'Conta demonstrativa paga', category: 'outro', value: 60, dueDate: daysFromNow(-8), paid: true, paidAt: daysFromNow(-7), recurring: false, notes: '', paymentMethod: 'pix' },
      { _id: 'demo-payable-4', description: 'Aluguel demonstrativo', category: 'aluguel', value: 300, dueDate: daysFromNow(0), paid: false, recurring: true, notes: '', paymentMethod: 'pix' },
    ],
    todos: [
      { _id: 'demo-todo-1', activity: 'Conferir arte demonstrativa', description: 'Tarefa fictícia da demonstração.', dueDate: daysFromNow(0), assignee: 'demo-user-3', status: 'pending', createdAt: daysFromNow(-1) },
      { _id: 'demo-todo-2', activity: 'Separar material demonstrativo', description: '', dueDate: daysFromNow(1), assignee: 'demo-user-2', status: 'in_progress', createdAt: daysFromNow(-1) },
    ],
    audit: [
      { _id: 'demo-audit-1', data: daysFromNow(0), usuarioSolicitante: { _id: DEMO_ADMIN._id, name: DEMO_ADMIN.name, email: DEMO_ADMIN.email }, usuarioAutorizou: null, acao: 'auth.login', detalhes: { demonstracao: true }, ip: '', sucesso: true },
      { _id: 'demo-audit-2', data: daysFromNow(-1), usuarioSolicitante: { _id: 'demo-user-2', name: users[1].name, email: users[1].email }, usuarioAutorizou: { _id: DEMO_ADMIN._id, name: DEMO_ADMIN.name, email: DEMO_ADMIN.email }, acao: 'caixa.suprimento', detalhes: { demonstracao: true, amount: 50 }, ip: '', sucesso: true },
    ],
    cashSessions: [{
      _id: 'demo-cash-1', dateKey: saoPauloDateKey(), openingAmount: 200, status: 'open',
      withdrawals: [{ _id: 'demo-cash-w1', amount: 30, note: 'Sangria demonstrativa', createdAt: daysFromNow(0) }],
      supplies: [{ _id: 'demo-cash-s1', amount: 50, note: 'Suprimento demonstrativo', createdAt: daysFromNow(0) }],
      counted: null, inflows: null, expected: null, differences: null, createdAt: daysFromNow(0),
    }],
    nextClientId: 4, nextProductId: 6, nextOrderId: 7, nextPayableId: 5,
    nextProposalId: 4, nextUserId: 4, nextTodoId: 3, nextAuditId: 3,
    nextPaymentId: paymentSeq + 1, nextCashId: 2,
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
const publicUser = ({ password, ...user }) => copy(user);

export function createDemoApi() {
  const state = createInitialState();

  const recordAudit = (acao, detalhes = {}) => {
    state.audit.unshift({
      _id: makeId('demo-audit', state.nextAuditId++), data: new Date().toISOString(),
      usuarioSolicitante: { _id: DEMO_ADMIN._id, name: DEMO_ADMIN.name, email: DEMO_ADMIN.email },
      usuarioAutorizou: null, acao, detalhes: { demonstracao: true, ...detalhes }, ip: '', sucesso: true,
    });
  };

  const orderBalance = (order) => Math.max(0, round2(order.finalValue - order.amountPaid
    - (order.paymentDiscounts || []).filter((d) => !d.canceledAt).reduce((s, d) => s + Number(d.amount || 0), 0)));

  const refreshOrderPayment = (order) => {
    order.amountPaid = round2((order.payments || []).filter((p) => !p.canceledAt)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0));
    order.paymentStatus = orderBalance(order) <= 0 ? 'quitado' : order.amountPaid > 0 ? 'parcial' : 'aberto';
  };

  const normalizeItems = (items = []) => items
    .filter((item) => item.description?.trim() || item.productId)
    .map((item, index) => {
      const product = item.productId ? state.products.find((p) => p._id === item.productId) : null;
      const quantity = Number(item.quantity || 0);
      const unitPrice = Number(item.unitPrice ?? product?.price ?? 0);
      return {
        ...item,
        _id: item._id || `demo-item-${Date.now()}-${index}`,
        description: String(item.description || product?.name || 'Item demonstrativo').trim(),
        productName: item.productName || product?.name,
        category: item.category || product?.category,
        saleUnit: item.saleUnit || product?.saleUnit,
        quantity, unitPrice,
        installationFee: Number(item.installationFee || 0),
        travelFee: Number(item.travelFee || 0),
        total: round2(quantity * unitPrice + Number(item.installationFee || 0) + Number(item.travelFee || 0)),
      };
    });

  const applyOrderTotals = (order) => {
    order.totalValue = round2(order.items.reduce((sum, item) => sum + item.total, 0));
    order.discount = Number(order.discount || 0);
    order.finalValue = roundUp(order.totalValue - order.discount);
    refreshOrderPayment(order);
    return order;
  };

  const getDashboard = (params) => {
    const periodDays = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 }[params.get('period')];
    const orders = state.orders.filter((order) => {
      if (params.get('clientId') && params.get('clientId') !== 'all'
        && order.client?._id !== params.get('clientId')) return false;
      if (periodDays && new Date(order.createdAt) < new Date(Date.now() - periodDays * 86400000)) return false;
      return true;
    });
    const confirmed = orders.filter((order) => !['pendente', 'cancelado'].includes(order.status));
    const openPayables = state.payables.filter((payable) => !payable.paid);
    const totalRevenue = confirmed.reduce((sum, order) => sum + order.finalValue, 0);
    const totalDiscounts = confirmed.reduce((sum, order) => sum + Number(order.discount || 0), 0);
    const totalReceived = confirmed.reduce((sum, order) => sum + order.amountPaid, 0);
    const toReceive = confirmed.reduce((sum, order) => sum + orderBalance(order), 0);
    const totalPayables = openPayables.reduce((sum, payable) => sum + payable.value, 0);
    const directCosts = state.payables.filter((p) => ['consumo', 'insumo'].includes(p.category))
      .reduce((sum, p) => sum + p.value, 0);
    const operatingExpenses = state.payables.filter((p) => ['aluguel', 'funcionario', 'imposto', 'outro'].includes(p.category))
      .reduce((sum, p) => sum + p.value, 0);
    const netRevenue = Math.max(0, totalRevenue - totalDiscounts);
    const grossProfit = netRevenue - directCosts;
    const ebitda = grossProfit - operatingExpenses;
    const todayKey = saoPauloDateKey();
    const in3Key = saoPauloDateKey(new Date(Date.now() + 3 * 86400000));
    const dateKeyOf = (value) => saoPauloDateKey(new Date(value));
    const overdue = openPayables.filter((payable) => dateKeyOf(payable.dueDate) < todayKey);
    const dueSoon = openPayables.filter((payable) => {
      const key = dateKeyOf(payable.dueDate);
      return key >= todayKey && key <= in3Key;
    });
    const receivedSince = (days) => confirmed.flatMap((o) => o.payments || [])
      .filter((p) => !p.canceledAt && new Date(p.paidAt) >= new Date(Date.now() - days * 86400000))
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const trend = {
      last7Days: Array.from({ length: 7 }, (_, index) => ({
        label: new Date(Date.now() - (6 - index) * 86400000).toLocaleDateString('pt-BR', { weekday: 'short' }),
        value: index === 6 ? receivedSince(1) : index === 5 ? receivedSince(2) - receivedSince(1) : 0,
      })),
      last6Months: Array.from({ length: 6 }, (_, index) => ({
        label: new Date(new Date().getFullYear(), new Date().getMonth() - (5 - index), 1)
          .toLocaleDateString('pt-BR', { month: 'short' }),
        revenue: index === 5 ? totalRevenue : 0,
        received: index === 5 ? totalReceived : 0,
      })),
    };
    const urgentOrders = orders
      .filter((o) => o.status === 'aprovado' && o.production !== 'concluido' && o.deliveryDate
        && dateKeyOf(o.deliveryDate) <= todayKey)
      .map((o) => ({ ...copy(o), urgency: dateKeyOf(o.deliveryDate) < todayKey ? 'overdue' : 'today' }));
    return copy({
      counts: {
        orders: confirmed.length,
        pending: orders.filter((order) => order.status === 'pendente').length,
        approved: orders.filter((order) => order.status === 'aprovado').length,
        concluded: orders.filter((order) => order.status === 'concluido').length,
        inProduction: orders.filter((order) => order.status === 'aprovado' && order.production === 'em_producao').length,
        paused: orders.filter((order) => order.status === 'aprovado' && order.production === 'pausado').length,
        clients: state.clients.length,
      },
      finance: {
        totalRevenue, totalDiscounts, netRevenue, totalReceived, toReceive,
        liquidity: { receivables: toReceive, payables: totalPayables, netCash: toReceive - totalPayables },
        totalPayables, directCosts, operatingExpenses, grossProfit, ebitda,
        ebitdaMargin: netRevenue ? (ebitda / netRevenue) * 100 : 0,
        receivedToday: receivedSince(1), receivedThisWeek: receivedSince(7), receivedThisMonth: receivedSince(30),
        cashFlowComparison: {
          weekly: { current: receivedSince(7), previous: 0, delta: receivedSince(7), deltaPct: receivedSince(7) ? 100 : 0 },
          monthly: { current: receivedSince(30), previous: 0, delta: receivedSince(30), deltaPct: receivedSince(30) ? 100 : 0 },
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
          label: month.label, revenue: month.revenue, received: month.received, orders: confirmed.length,
        })),
      },
      warnings: {
        payablesOverdue: overdue.length,
        payablesOverdueValue: overdue.reduce((sum, payable) => sum + payable.value, 0),
        payablesDueSoon: dueSoon.length,
        payablesDueSoonValue: dueSoon.reduce((sum, payable) => sum + payable.value, 0),
        overdueList: overdue, dueSoonList: dueSoon,
      },
      dailyUrgencies: {
        orders: urgentOrders,
        payables: openPayables
          .filter((p) => dateKeyOf(p.dueDate) <= todayKey)
          .map((p) => ({ ...copy(p), urgency: dateKeyOf(p.dueDate) < todayKey ? 'overdue' : 'today' })),
      },
      details: {
        orders: confirmed,
        pending: orders.filter((order) => order.status === 'pendente'),
        inProduction: orders.filter((order) => order.status === 'aprovado' && order.production === 'em_producao'),
        paused: orders.filter((order) => order.status === 'aprovado' && order.production === 'pausado'),
        concluded: orders.filter((order) => order.status === 'concluido'),
        toReceive: confirmed.filter((order) => orderBalance(order) > 0),
        payables: openPayables, clients: state.clients,
        approved: orders.filter((order) => order.status === 'aprovado'),
      },
      recentOrders: orders.slice(0, 10),
    });
  };

  const payablesSummary = () => {
    const todayKey = saoPauloDateKey();
    const in3Key = saoPauloDateKey(new Date(Date.now() + 3 * 86400000));
    const open = state.payables.filter((p) => !p.paid);
    const paid = state.payables.filter((p) => p.paid);
    const overdue = open.filter((p) => saoPauloDateKey(new Date(p.dueDate)) < todayKey);
    const dueSoon = open.filter((p) => {
      const key = saoPauloDateKey(new Date(p.dueDate));
      return key >= todayKey && key <= in3Key;
    });
    return {
      totalOpen: open.reduce((s, p) => s + p.value, 0),
      totalPaid: paid.reduce((s, p) => s + p.value, 0),
      totalOverdue: overdue.reduce((s, p) => s + p.value, 0),
      totalDueSoon: dueSoon.reduce((s, p) => s + p.value, 0),
    };
  };

  const cashMethods = ['dinheiro', 'pix', 'debito', 'credito', 'parcelado'];
  const cashReport = (session) => {
    const inflows = Object.fromEntries(cashMethods.map((m) => [m, 0]));
    for (const order of state.orders) {
      for (const payment of order.payments || []) {
        if (payment.canceledAt) continue;
        if (saoPauloDateKey(new Date(payment.paidAt)) !== session.dateKey) continue;
        if (cashMethods.includes(payment.method)) inflows[payment.method] += Number(payment.amount || 0);
      }
    }
    const withdrawals = (session.withdrawals || []).reduce((s, i) => s + Number(i.amount || 0), 0);
    const supplies = (session.supplies || []).reduce((s, i) => s + Number(i.amount || 0), 0);
    const expected = session.status === 'closed' && session.expected ? session.expected
      : { ...inflows, dinheiro: inflows.dinheiro + Number(session.openingAmount || 0) + supplies - withdrawals };
    const counted = session.counted || null;
    return {
      dateKey: session.dateKey, openingAmount: Number(session.openingAmount || 0),
      inflows: session.status === 'closed' && session.inflows ? session.inflows : inflows,
      supplies, supplyDetails: session.supplies || [],
      withdrawals, withdrawalDetails: session.withdrawals || [],
      expected, counted,
      differences: counted ? Object.fromEntries(cashMethods.map((m) => [m, Number(counted[m] || 0) - expected[m]])) : null,
    };
  };
  const cashPayload = (session, dateKey) => copy({
    dateKey, isToday: dateKey === saoPauloDateKey(),
    session: session || null, report: session ? cashReport(session) : null,
  });

  const whatsappPayload = (label, number, total, phone) => {
    const text = `${label} de demonstração #${number} — Total: R$ ${Number(total).toFixed(2)}\nMensagem fictícia gerada na demonstração; nada foi enviado.`;
    return { phone: phone || '', text, link: null, documentLabel: label, demo: true };
  };

  const demoApi = async (path, { method = 'GET', body = {} } = {}) => {
    const url = new URL(path, 'http://demo.local');
    const params = url.searchParams;
    const segments = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const [apiPrefix, resource, id] = segments;
    const action = segments.slice(3).join('/');
    if (apiPrefix !== 'api') throw httpError(404, 'Rota não encontrada.');

    if (resource === 'dashboard' && method === 'GET') return getDashboard(params);

    if (resource === 'auth') {
      if (id === 'me' && method === 'GET') return copy(DEMO_ADMIN);
      // Login/logout reais não existem na demonstração (sem tela de login).
      if (id === 'login' || id === 'logout') throw httpError(404, 'Rota não encontrada.');
      if (id === 'password' && method === 'POST') return { ok: true, demo: true };
      if (id === 'users') {
        const userId = segments[3];
        const userAction = segments[4];
        if (method === 'GET' && !userId) return state.users.map(publicUser);
        if (method === 'POST' && !userId) {
          if (!body.name?.trim() || !body.username?.trim()) throw httpError(400, 'Informe nome e nome de usuário.');
          const user = {
            _id: makeId('demo-user', state.nextUserId++), name: body.name.trim(),
            username: body.username.trim().toLowerCase(), email: body.email || '',
            role: body.role || 'atendente', active: true,
          };
          state.users.push(user);
          return publicUser(user);
        }
        const user = getById(state.users, userId, 'Usuário');
        if (method === 'PATCH' && userAction === 'active') {
          user.active = Boolean(body.active);
          recordAudit('usuario.status_alterado', { usuario: user.username, active: user.active });
          return publicUser(user);
        }
        if (method === 'POST' && userAction === 'password') return { ok: true, demo: true };
        if (method === 'PATCH' && !userAction) {
          const { password, ...rest } = body;
          Object.assign(user, rest);
          recordAudit('usuario.alterado', { usuario: user.username });
          return publicUser(user);
        }
        if (method === 'DELETE' && !userAction) {
          user.active = false;
          user.archivedAt = new Date().toISOString();
          state.users = state.users.filter((entry) => entry._id !== userId);
          recordAudit('usuario.arquivado', { usuario: user.username });
          return { ok: true };
        }
      }
      throw httpError(404, 'Rota não encontrada.');
    }

    if (resource === 'clients') {
      if (method === 'GET' && !id) {
        const clients = state.clients.filter((client) => matchText([client.name, client.phone], params.get('q')));
        return listResponse(clients.map((client) => {
          const orders = state.orders.filter((order) => order.client?._id === client._id);
          return {
            ...client, ordersCount: orders.length,
            openOrders: orders.filter((order) => !['concluido', 'cancelado'].includes(order.status)).length,
            totalSpent: orders.reduce((sum, order) => sum + order.finalValue, 0),
          };
        }), params);
      }
      if (method === 'POST' && !id) {
        const client = {
          _id: makeId('demo-client', state.nextClientId++),
          name: String(body.name || '').trim(), phone: String(body.phone || '').trim(),
          email: String(body.email || ''), document: String(body.document || ''),
          address: String(body.address || ''), addressNumber: body.addressNumber || '',
          addressComplement: body.addressComplement || '', neighborhood: body.neighborhood || '',
          city: body.city || '', state: body.state || '', zipCode: body.zipCode || '',
          stateRegistration: body.stateRegistration || '', contact: body.contact || '', notes: body.notes || '',
        };
        if (!client.name || !client.phone) throw httpError(400, 'Informe nome e telefone.');
        state.clients.unshift(client);
        return copy(client);
      }
      const client = getById(state.clients, id, 'Cliente');
      if (method === 'GET' && !action) {
        return { ...copy(client), orders: copy(state.orders.filter((order) => order.client?._id === id)) };
      }
      if (method === 'PUT' && !action) {
        Object.assign(client, body, { _id: client._id });
        state.orders.forEach((order) => { if (order.client?._id === id) order.client = client; });
        return copy(client);
      }
      if (method === 'DELETE' && !action) {
        state.clients = state.clients.filter((entry) => entry._id !== id);
        return { ok: true };
      }
      if (method === 'POST' && action.startsWith('reorder/')) {
        const original = getById(state.orders, action.split('/')[1], 'Pedido');
        const order = applyOrderTotals({
          ...copy(original), _id: makeId('demo-order', state.nextOrderId),
          number: String(state.nextOrderId++).padStart(5, '0'), client,
          status: 'pendente', production: 'nao_iniciado', productionStage: 'arte',
          payments: [], amountPaid: 0, downPayment: 0, paymentDiscounts: [],
          history: [{ action: 'criado', by: 'Visitante (demonstração)', at: new Date().toISOString(), note: `Repetição do pedido #${original.number}` }],
          createdAt: new Date().toISOString(),
        });
        state.orders.unshift(order);
        return copy(order);
      }
    }

    if (resource === 'products') {
      if (method === 'GET' && !id) {
        const products = state.products.filter((product) => (
          (params.get('includeInactive') === 'true' || product.active)
          && (!params.get('category') || product.category === params.get('category'))
          && matchText([product.name, product.code], params.get('q'))
        ));
        return listResponse(products, params);
      }
      if (method === 'POST' && !id) {
        const product = {
          ...body, _id: makeId('demo-product', state.nextProductId++), active: true,
          price: Number(body.price || 0), costPrice: body.costPrice === '' || body.costPrice == null ? undefined : Number(body.costPrice),
        };
        if (!product.name || product.price < 0) throw httpError(400, 'Informe um nome e preço válido.');
        state.products.unshift(product);
        return copy(product);
      }
      const product = getById(state.products, id, 'Produto');
      if (method === 'GET' && !action) return copy(product);
      if (method === 'PUT' && !action) {
        Object.assign(product, body, { _id: product._id, price: Number(body.price ?? product.price) });
        return copy(product);
      }
      if (method === 'PATCH' && action === 'deactivate') {
        product.active = false;
        return copy(product);
      }
    }

    if (resource === 'payables') {
      if (method === 'GET' && !id) {
        let payables = state.payables;
        if (params.has('paid')) payables = payables.filter((p) => p.paid === (params.get('paid') === 'true'));
        if (params.get('category')) payables = payables.filter((p) => p.category === params.get('category'));
        payables = payables.filter((p) => matchText([p.description], params.get('q')));
        return listResponse(payables, params, payablesSummary());
      }
      if (method === 'POST' && !id) {
        const payable = {
          ...body, _id: makeId('demo-payable', state.nextPayableId++),
          paid: false, value: Number(body.value || 0),
        };
        if (!payable.description || !payable.value || !payable.dueDate) throw httpError(400, 'Informe descrição, valor e vencimento.');
        state.payables.unshift(payable);
        return copy(payable);
      }
      const payable = getById(state.payables, id, 'Conta');
      if (method === 'PUT' && !action) {
        Object.assign(payable, body, { _id: payable._id, value: Number(body.value ?? payable.value) });
        return copy(payable);
      }
      if (method === 'POST' && action === 'pay') {
        payable.paid = true;
        payable.paidAt = new Date().toISOString();
        return copy(payable);
      }
      if (method === 'DELETE' && !action) {
        state.payables = state.payables.filter((entry) => entry._id !== id);
        return { ok: true };
      }
    }

    if (resource === 'todos') {
      if (method === 'GET' && !id) return copy(state.todos);
      if (method === 'POST' && !id) {
        if (!body.activity?.trim()) throw httpError(400, 'Informe a atividade');
        const todo = {
          _id: makeId('demo-todo', state.nextTodoId++), activity: body.activity.trim(),
          description: body.description || '', dueDate: body.dueDate || null,
          assignee: body.assignee || null, status: body.status || 'pending',
          createdAt: new Date().toISOString(),
        };
        state.todos.unshift(todo);
        return copy(todo);
      }
      const todo = getById(state.todos, id, 'Tarefa');
      if (method === 'PUT' && !action) {
        Object.assign(todo, body, { _id: todo._id });
        return copy(todo);
      }
      if (method === 'DELETE' && !action) {
        state.todos = state.todos.filter((entry) => entry._id !== id);
        return { ok: true };
      }
    }

    if (resource === 'audit' && method === 'GET' && !id) {
      let entries = state.audit;
      if (params.get('usuarioSolicitante')) entries = entries.filter((e) => e.usuarioSolicitante?._id === params.get('usuarioSolicitante'));
      if (params.get('acao')) entries = entries.filter((e) => e.acao === params.get('acao'));
      if (params.get('de')) entries = entries.filter((e) => saoPauloDateKey(new Date(e.data)) >= params.get('de'));
      if (params.get('ate')) entries = entries.filter((e) => saoPauloDateKey(new Date(e.data)) <= params.get('ate'));
      return paginate(entries, params);
    }

    if (resource === 'cash') {
      const todayKey = saoPauloDateKey();
      if (method === 'GET' && id === 'current') {
        return cashPayload(state.cashSessions.find((s) => s.dateKey === todayKey), todayKey);
      }
      if (method === 'GET' && id) {
        const session = state.cashSessions.find((s) => s.dateKey === id);
        if (!session) throw httpError(404, 'Não existe fechamento para a data informada');
        return cashPayload(session, id);
      }
      if (method === 'POST' && id === 'open') {
        if (state.cashSessions.some((s) => s.dateKey === todayKey)) throw httpError(409, 'O caixa de hoje já foi aberto ou fechado');
        const openingAmount = Number(body.openingAmount);
        if (!Number.isFinite(openingAmount) || openingAmount < 0) throw httpError(400, 'Informe um valor inicial válido para o caixa');
        const session = {
          _id: makeId('demo-cash', state.nextCashId++), dateKey: todayKey, openingAmount,
          status: 'open', withdrawals: [], supplies: [], counted: null,
        };
        state.cashSessions.push(session);
        return cashPayload(session, todayKey);
      }
      if (method === 'POST' && ['withdrawals', 'supply', 'close'].includes(id)) {
        const session = state.cashSessions.find((s) => s.dateKey === todayKey);
        if (!session || session.status !== 'open') throw httpError(409, 'Abra o caixa antes de continuar');
        if (id === 'close') {
          const counted = body.counted || {};
          if (cashMethods.some((m) => !Number.isFinite(Number(counted[m])) || Number(counted[m]) < 0)) {
            throw httpError(400, 'Informe a conferência de todas as formas de pagamento');
          }
          const report = cashReport(session);
          session.counted = Object.fromEntries(cashMethods.map((m) => [m, Number(counted[m])]));
          session.inflows = report.inflows;
          session.expected = report.expected;
          session.differences = Object.fromEntries(cashMethods.map((m) => [m, session.counted[m] - report.expected[m]]));
          session.status = 'closed';
          session.closedAt = new Date().toISOString();
          recordAudit('caixa.fechamento', { dateKey: todayKey });
        } else {
          const amount = Number(body.amount);
          const note = String(body.note || '').trim();
          if (!Number.isFinite(amount) || amount <= 0 || !note) throw httpError(400, 'Informe valor positivo e motivo');
          const movement = { _id: makeId('demo-cash-movement', Date.now()), amount, note, createdAt: new Date().toISOString() };
          if (id === 'withdrawals') { session.withdrawals.push(movement); recordAudit('caixa.sangria', { amount }); }
          else { session.supplies.push(movement); recordAudit('caixa.suprimento', { amount }); }
        }
        return cashPayload(session, todayKey);
      }
    }

    if (resource === 'orders') {
      if (id === 'settings' && method === 'GET') return { clientRequiredThreshold: 100 };
      if (id === 'production-assignees' && method === 'GET') {
        return state.users.filter((u) => u.active && ['atendente', 'producao'].includes(u.role))
          .map((u) => ({ _id: u._id, name: u.name, role: u.role }));
      }
      if (id === 'production-board' && method === 'GET') {
        let board = state.orders.filter((o) => (
          (o.status === 'aprovado' && o.production !== 'concluido')
          || (o.status === 'concluido' && new Date(o.deliveryDate) >= new Date(Date.now() - 7 * 86400000))
        ));
        if (params.get('priority')) board = board.filter((o) => o.priority === params.get('priority'));
        const todayKey = saoPauloDateKey();
        if (params.get('deadline') === 'overdue') board = board.filter((o) => o.deliveryDate && saoPauloDateKey(new Date(o.deliveryDate)) < todayKey && o.production !== 'concluido');
        if (params.get('deadline') === 'today') board = board.filter((o) => o.deliveryDate && saoPauloDateKey(new Date(o.deliveryDate)) === todayKey);
        if (params.get('deadline') === 'upcoming') board = board.filter((o) => o.deliveryDate && saoPauloDateKey(new Date(o.deliveryDate)) > todayKey);
        return copy(board.map((o) => ({ ...o, productionHistory: o.history })));
      }
      if (id === 'receivables' && method === 'GET') {
        let orders = state.orders.filter((order) => !['pendente', 'cancelado'].includes(order.status));
        if (params.get('filter') === 'open') orders = orders.filter((order) => orderBalance(order) > 0);
        if (params.get('filter') === 'paid') orders = orders.filter((order) => orderBalance(order) <= 0);
        orders = orders.filter((order) => matchText([order.number, order.client?.name], params.get('q')));
        const summary = {
          totalOpen: orders.reduce((sum, order) => sum + orderBalance(order), 0),
          totalReceived: state.orders.reduce((sum, order) => sum + order.amountPaid, 0),
          upcoming: state.orders.flatMap((o) => (o.installments || [])
            .map((i, index) => ({ ...i, parcela: index + 1, order: { _id: o._id, number: o.number, client: o.client } }))
            .filter((i) => !i.paid)),
        };
        return paginate(orders, params, summary);
      }
      if (id === 'merge' && method === 'POST') {
        const selected = (body.orderIds || []).map((orderId) => getById(state.orders, orderId, 'Pedido'));
        if (selected.length < 2) throw httpError(400, 'Selecione pelo menos dois pedidos.');
        const merged = applyOrderTotals({
          ...copy(selected[0]), _id: makeId('demo-order', state.nextOrderId),
          number: String(state.nextOrderId++).padStart(5, '0'),
          items: selected.flatMap((o) => copy(o.items)),
          payments: selected.flatMap((o) => copy(o.payments || [])),
          history: [{ action: 'criado', by: 'Visitante (demonstração)', at: new Date().toISOString(), note: `Agregação demonstrativa de ${selected.length} pedidos` }],
          createdAt: new Date().toISOString(),
        });
        state.orders = state.orders.filter((o) => !body.orderIds.includes(o._id));
        state.orders.unshift(merged);
        return copy(merged);
      }
      if (id === 'quick-sale' && method === 'POST') {
        const existing = body.quickSaleKey
          ? state.orders.find((o) => o.quickSaleKey === body.quickSaleKey) : null;
        if (existing) return copy(existing);
        const items = normalizeItems((body.items || []).map((item) => ({ ...item, description: item.description || '' })));
        if (!items.length) throw httpError(400, 'Informe pelo menos um item.');
        const order = applyOrderTotals({
          _id: makeId('demo-order', state.nextOrderId), number: String(state.nextOrderId++).padStart(5, '0'),
          client: null, items, discount: 0, payments: [], paymentDiscounts: [],
          paymentMethod: body.paymentMethod || 'pix', status: 'concluido',
          production: 'concluido', productionStage: 'entregue', productionAssignee: null,
          skippedStages: [], priority: 'normal', installments: [], attachments: [],
          quickSaleKey: body.quickSaleKey || undefined,
          history: [{ action: 'venda_rapida', by: 'Visitante (demonstração)', at: new Date().toISOString() }],
          deliveryDate: new Date().toISOString(), observations: '',
          createdAt: new Date().toISOString(),
        });
        order.payments = [{
          _id: makeId('demo-payment', state.nextPaymentId++), amount: order.finalValue,
          method: order.paymentMethod, type: 'pagamento', paidAt: new Date().toISOString(),
        }];
        refreshOrderPayment(order);
        state.orders.unshift(order);
        return copy(order);
      }
      if (method === 'GET' && !id) {
        let orders = state.orders;
        if (params.get('status') === 'active') orders = orders.filter((o) => ['pendente', 'aprovado'].includes(o.status));
        else if (params.get('status') === 'closed') orders = orders.filter((o) => ['concluido', 'cancelado'].includes(o.status));
        else if (params.get('status')) orders = orders.filter((o) => o.status === params.get('status'));
        for (const key of ['paymentStatus', 'production', 'priority']) {
          if (params.has(key) && params.get(key)) orders = orders.filter((order) => order[key] === params.get(key));
        }
        if (params.get('clientId')) orders = orders.filter((order) => order.client?._id === params.get('clientId'));
        orders = orders.filter((order) => matchText([order.number, order.client?.name], params.get('q')));
        return listResponse(orders, params);
      }
      if (method === 'POST' && !id) {
        const clientId = typeof body.client === 'string' ? body.client : body.client?._id;
        const client = clientId ? getById(state.clients, clientId, 'Cliente') : null;
        const order = applyOrderTotals({
          ...body, _id: makeId('demo-order', state.nextOrderId),
          number: String(state.nextOrderId++).padStart(5, '0'), client,
          items: normalizeItems(body.items || []),
          payments: [], paymentDiscounts: [], amountPaid: 0,
          downPayment: Number(body.downPayment || 0),
          status: body.status || 'pendente', production: 'nao_iniciado', productionStage: 'arte',
          productionAssignee: null, skippedStages: body.skippedStages || [],
          priority: body.priority || 'normal', installments: body.installments || [],
          attachments: body.attachments || [],
          history: [{ action: 'criado', by: 'Visitante (demonstração)', at: new Date().toISOString(), note: '' }],
          createdAt: new Date().toISOString(),
        });
        if (order.downPayment > 0) {
          order.payments.push({
            _id: makeId('demo-payment', state.nextPaymentId++), amount: order.downPayment,
            method: body.paymentMethod || 'pix', type: 'entrada', paidAt: new Date().toISOString(),
          });
          refreshOrderPayment(order);
        }
        state.orders.unshift(order);
        return copy(order);
      }

      const order = getById(state.orders, id, 'Pedido');
      if (method === 'GET' && !action) return copy({ ...order, productionHistory: order.history });
      if (method === 'PUT' && !action) {
        const clientId = typeof body.client === 'string' ? body.client : body.client?._id;
        const client = clientId ? getById(state.clients, clientId, 'Cliente') : (body.client === null ? null : order.client);
        Object.assign(order, body, {
          _id: order._id, number: order.number, client,
          items: body.items ? normalizeItems(body.items) : order.items,
          payments: order.payments, history: order.history,
        });
        applyOrderTotals(order);
        return copy(order);
      }
      if (method === 'DELETE' && !action) {
        state.orders = state.orders.filter((entry) => entry._id !== id);
        recordAudit('pedido.excluido', { numero: order.number });
        return { ok: true };
      }
      if (method === 'GET' && action === 'whatsapp') {
        const phone = params.get('phone') || order.client?.phone || '';
        return whatsappPayload(order.status === 'pendente' ? 'Orçamento' : 'Pedido', order.number, order.finalValue, phone);
      }
      if (method === 'POST' && action === 'approve') {
        order.status = 'aprovado';
        order.history.push({ action: 'aprovado', by: 'Visitante (demonstração)', at: new Date().toISOString(), note: '' });
        return copy(order);
      }
      if (method === 'POST' && action === 'complete') {
        order.status = 'concluido'; order.production = 'concluido'; order.productionStage = 'entregue';
        return copy(order);
      }
      if (method === 'POST' && action === 'cancel') {
        order.status = 'cancelado';
        order.history.push({ action: 'cancelado', by: 'Visitante (demonstração)', at: new Date().toISOString(), note: body.reason || '' });
        return copy(order);
      }
      if (method === 'POST' && action === 'production/assignment') {
        const assignee = body.assigneeId ? getById(state.users, body.assigneeId, 'Usuário') : null;
        order.productionAssignee = assignee ? { _id: assignee._id, name: assignee.name, role: assignee.role } : null;
        order.history.push({ action: 'producao.alocada', by: 'Visitante (demonstração)', at: new Date().toISOString(), assignedName: assignee?.name || '', note: '' });
        return copy({ ...order, productionHistory: order.history });
      }
      if (method === 'POST' && (action === 'production/task' || action === 'production/advance'
        || action.startsWith('production/'))) {
        const taskAction = action === 'production/advance' ? 'complete'
          : action === 'production/task' ? body.action : action.split('/')[1];
        const stages = ['arte', 'impressao', 'acabamento', 'entregue'];
        const currentStage = order.productionStage || 'arte';
        if (taskAction === 'start') {
          order.production = 'em_producao';
          order.history.push({ action: 'producao_iniciada', by: 'Visitante (demonstração)', at: new Date().toISOString(), note: body.note || '' });
        } else if (taskAction === 'pause') {
          order.production = 'pausado';
          order.history.push({ action: 'pausado', by: 'Visitante (demonstração)', at: new Date().toISOString(), note: body.note || '' });
        } else if (taskAction === 'resume') {
          order.production = 'em_producao';
          order.history.push({ action: 'retomado', by: 'Visitante (demonstração)', at: new Date().toISOString(), note: body.note || '' });
        } else if (taskAction === 'complete') {
          const nextStage = stages[Math.min(stages.length - 1, stages.indexOf(currentStage) + 1)];
          order.productionStage = nextStage;
          order.production = nextStage === 'entregue' ? 'concluido' : 'em_producao';
          if (nextStage === 'entregue') order.status = 'concluido';
          order.history.push({ action: 'etapa_concluida', by: 'Visitante (demonstração)', at: new Date().toISOString(), note: body.note || '', fromStage: currentStage, toStage: nextStage });
        } else {
          throw httpError(400, 'Ação de produção inválida.');
        }
        return copy({ ...order, productionHistory: order.history });
      }
      if (method === 'POST' && action === 'payments') {
        const amount = Number(body.amount || 0);
        const discount = Number(body.discount || 0);
        if (amount <= 0 && discount <= 0) throw httpError(400, 'Informe um valor válido.');
        const payment = {
          _id: makeId('demo-payment', state.nextPaymentId++), amount,
          method: body.paymentMethod || body.method || 'pix', type: 'pagamento',
          paidAt: new Date().toISOString(), receiptUrl: body.receiptUrl || '',
        };
        order.payments.push(payment);
        if (discount > 0) {
          order.paymentDiscounts.push({
            _id: makeId('demo-discount', state.nextPaymentId++), amount: discount,
            reason: body.discountReason || 'Desconto demonstrativo', by: 'Visitante (demonstração)',
            paymentId: payment._id, at: new Date().toISOString(),
          });
        }
        if (body.installmentIndex != null && order.installments?.[body.installmentIndex]) {
          order.installments[body.installmentIndex].paid = true;
          order.installments[body.installmentIndex].paidAt = new Date().toISOString();
        }
        order.history.push({ action: 'pagamento', by: 'Visitante (demonstração)', at: new Date().toISOString(), note: `Recebido R$ ${amount.toFixed(2)}`, paymentMethod: payment.method });
        refreshOrderPayment(order);
        return copy(order);
      }
      if (method === 'POST' && /^payments\/[^/]+\/cancel$/.test(action)) {
        const paymentId = action.split('/')[1];
        const payment = (order.payments || []).find((p) => p._id === paymentId);
        if (!payment) throw httpError(404, 'Pagamento não encontrado.');
        payment.canceledAt = new Date().toISOString();
        payment.cancellationReason = body.reason || '';
        order.paymentDiscounts = (order.paymentDiscounts || []).map((d) => (
          d.paymentId === paymentId ? { ...d, canceledAt: new Date().toISOString() } : d
        ));
        refreshOrderPayment(order);
        return copy(order);
      }
    }

    if (resource === 'proposals') {
      const normalizeProposal = (proposal, body) => {
        const clientId = typeof body.client === 'string' ? body.client : body.client?._id;
        const client = clientId ? getById(state.clients, clientId, 'Cliente') : null;
        proposal.items = (body.items || proposal.items || [])
          .filter((item) => item.description?.trim())
          .map((item, index) => ({
            ...item, _id: item._id || `demo-proposal-item-${Date.now()}-${index}`,
            quantity: Number(item.quantity || 0), unit: item.unit || 'un',
            unitPrice: Number(item.unitPrice || 0),
            total: round2(Number(item.quantity || 0) * Number(item.unitPrice || 0)),
          }));
        proposal.client = client;
        proposal.clientSnapshot = {
          name: client?.name || body.clientSnapshot?.name || proposal.clientSnapshot?.name || '',
          phone: client?.phone || body.clientSnapshot?.phone || proposal.clientSnapshot?.phone || '',
          email: client?.email || body.clientSnapshot?.email || proposal.clientSnapshot?.email || '',
        };
        for (const field of ['projectTitle', 'projectDescription', 'areasContemplated', 'executionProcess',
          'specialCourtesy', 'validityDate', 'paymentTerms', 'deliveryTime', 'observations', 'status']) {
          if (body[field] !== undefined) proposal[field] = body[field];
        }
        proposal.totalAmount = roundUp(proposal.items.reduce((sum, item) => sum + item.total, 0));
        proposal.updatedAt = new Date().toISOString();
        return proposal;
      };
      if (method === 'GET' && !id) {
        let proposals = state.proposals;
        if (params.get('status')) proposals = proposals.filter((p) => p.status === params.get('status'));
        proposals = proposals.filter((p) => matchText(
          [p.number, p.client?.name, p.clientSnapshot?.name, p.projectTitle], params.get('q'),
        ));
        return listResponse(proposals, params);
      }
      if (method === 'POST' && !id) {
        const proposal = normalizeProposal({
          _id: makeId('demo-proposal', state.nextProposalId),
          number: String(state.nextProposalId++).padStart(5, '0'),
          status: 'rascunho', items: [], clientSnapshot: {},
          createdAt: new Date().toISOString(),
        }, body);
        if (!proposal.items.length) throw httpError(400, 'Informe pelo menos um item da proposta');
        state.proposals.unshift(proposal);
        return copy(proposal);
      }
      const proposal = getById(state.proposals, id, 'Proposta');
      if (method === 'GET' && !action) return copy(proposal);
      if (method === 'PUT' && !action) return copy(normalizeProposal(proposal, body));
      if (method === 'PATCH' && action === 'status') {
        if (!['rascunho', 'enviada', 'aceita', 'rejeitada', 'cancelada'].includes(body.status)) {
          throw httpError(400, 'Status inválido.');
        }
        proposal.status = body.status;
        proposal.updatedAt = new Date().toISOString();
        return copy(proposal);
      }
      if (method === 'DELETE' && !action) {
        state.proposals = state.proposals.filter((entry) => entry._id !== id);
        return { ok: true };
      }
      if (method === 'GET' && action === 'whatsapp') {
        const phone = proposal.client?.phone || proposal.clientSnapshot?.phone || '';
        return whatsappPayload('Proposta', proposal.number, proposal.totalAmount, phone);
      }
    }

    throw httpError(404, 'Rota não encontrada.');
  };

  const csvEscape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const demoCsv = async (path) => {
    const url = new URL(path, 'http://demo.local');
    const [, , , type] = url.pathname.split('/');
    const from = url.searchParams.get('from') || saoPauloDateKey();
    const to = url.searchParams.get('to') || from;
    if (type === 'orders') {
      const rows = [['Data de criação', 'Pedido', 'Cliente', 'Itens', 'Total', 'Recebido', 'Saldo', 'Status', 'Produção', 'Prazo']];
      for (const order of state.orders) {
        rows.push([order.createdAt, order.number, order.client?.name || '', order.items.map((i) => i.description).join('; '),
          order.finalValue, order.amountPaid, orderBalance(order), order.status, order.production, order.deliveryDate || '']);
      }
      return { filename: `pedidos-demonstracao-${from}-a-${to}.csv`, content: `\uFEFF${rows.map((r) => r.map(csvEscape).join(';')).join('\n')}` };
    }
    if (type === 'finance') {
      const rows = [['Data', 'Tipo', 'Referência', 'Descrição', 'Forma de pagamento', 'Valor']];
      for (const order of state.orders) {
        for (const payment of order.payments || []) {
          if (!payment.canceledAt) rows.push([payment.paidAt, 'entrada', order.number, 'Recebimento demonstrativo', payment.method, payment.amount]);
        }
      }
      for (const payable of state.payables.filter((p) => p.paid)) {
        rows.push([payable.paidAt || payable.dueDate, 'saida', payable._id, payable.description, payable.paymentMethod || 'pix', -payable.value]);
      }
      return { filename: `movimentacao-financeira-demonstracao-${from}-a-${to}.csv`, content: `\uFEFF${rows.map((r) => r.map(csvEscape).join(';')).join('\n')}` };
    }
    throw httpError(404, 'Exportação não encontrada.');
  };

  demoApi.demoCsv = demoCsv;
  return demoApi;
}

const sharedDemoApi = createDemoApi();
export const demoApi = sharedDemoApi;
export const demoCsv = (path) => sharedDemoApi.demoCsv(path);
