# Gestão Gráfica — demonstração

Aplicação de demonstração para acompanhar orçamentos, pedidos, produção, produtos e contas.

## Publicar no Render

O arquivo `render.yaml` define dois serviços:

- **demo-api:** API Node.js em modo de demonstração, sem conexão com banco e com somente o endpoint de saúde disponível.
- **demo-site:** aplicação React/Vite com dados fictícios isolados na memória do navegador, sem login.

No Render, crie um Blueprint a partir deste repositório e selecione `render.yaml`. A regra de rewrite já permite abrir as rotas do frontend diretamente.

Os dados da interface são fictícios e reiniciam ao recarregar a página. Não informe dados reais de clientes. O serviço de API pode entrar em suspensão no plano gratuito; a demonstração visual continua funcionando sem depender dele.

## Executar localmente

Frontend:

```powershell
cd frontend
npm ci
npm run dev
```

Backend em modo de demonstração, em outro terminal:

```powershell
cd backend
npm ci
$env:DEMO_MODE = "true"
npm start
```

O frontend usa o proxy local do Vite para a API durante o desenvolvimento. Para iniciar a interface diretamente em modo de demonstração, configure `VITE_DEMO_MODE=true` no ambiente do Vite.

## Funcionalidades

- Orçamentos e pedidos com estados de pagamento e produção.
- Cadastro demonstrativo de clientes, produtos e contas.
- Dashboard financeiro e listas com filtros e paginação.
- Ações de fluxo e impressão local de documentos demonstrativos.
