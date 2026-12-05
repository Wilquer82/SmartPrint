# Gestão Gráfica — demonstração

Aplicação de demonstração para acompanhar orçamentos, pedidos, produção, produtos e contas.

## Publicar no Render

O arquivo `render.yaml` define somente um serviço estático:

- **demo-site:** aplicação React/Vite com dados fictícios isolados na memória do navegador e login simulado.

No Render, crie um Blueprint a partir deste repositório e selecione `render.yaml`. A regra de rewrite já permite abrir as rotas do frontend diretamente.

O frontend não chama API nem banco neste modo. Na tela de login, qualquer e-mail válido e senha preenchida são aceitos; nenhum dado de autenticação é enviado ou armazenado. Os dados fictícios ficam apenas na memória do navegador e reiniciam ao recarregar a página. Não informe dados reais de clientes.

## Executar localmente

Configure o modo demonstração e inicie o frontend:

```powershell
cd frontend
npm ci
$env:VITE_DEMO_MODE = "true"
npm run dev
```

## Funcionalidades

- Orçamentos e pedidos com estados de pagamento e produção.
- Cadastro demonstrativo de clientes, produtos e contas.
- Dashboard financeiro e listas com filtros e paginação.
- Ações de fluxo e impressão local de documentos demonstrativos.
