# Gestão Gráfica — demonstração

Aplicação de demonstração para acompanhar orçamentos, pedidos, produção, produtos e contas.

## Publicar no Render

O arquivo `render.yaml` define somente um serviço estático:

- **demo-site:** aplicação React/Vite com dados fictícios isolados na memória do navegador e acesso direto sem login.

No Render, crie um Blueprint a partir deste repositório e selecione `render.yaml`. A regra de rewrite já permite abrir as rotas do frontend diretamente.

O frontend não chama API nem banco neste modo. A demonstração abre diretamente no aplicativo, sem tela de login ou credenciais. Os dados fictícios ficam apenas na memória do navegador e reiniciam ao recarregar a página. Não informe dados reais de clientes.

## Executar localmente

O modo demonstração é o padrão do frontend. Inicie-o com:

```powershell
cd frontend
npm ci
npm run dev
```

Para executar uma versão integrada ao backend com autenticação, defina `VITE_DEMO_MODE=false` antes de iniciar ou gerar o build.

## Funcionalidades

- Orçamentos e pedidos com estados de pagamento e produção.
- Cadastro demonstrativo de clientes, produtos e contas.
- Dashboard financeiro e listas com filtros e paginação.
- Ações de fluxo e impressão local de documentos demonstrativos.
