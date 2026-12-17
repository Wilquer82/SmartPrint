# Gestão Gráfica — demonstração

Aplicação de demonstração para acompanhar propostas, orçamentos, pedidos, produção, pedido rápido, clientes, produtos, caixa, usuários, auditoria e contas. Atualizada em 17/12/2026 com o frontend da branch `feat/printshop-workflow` do sistema completo, reaplicando a camada demo (mock local) por cima.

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

- Propostas comerciais com status, itens, validade e impressão local.
- Orçamentos e pedidos com estados de pagamento e produção, pedido rápido de balcão.
- Dashboard de produção por etapas (arte, impressão, acabamento, entregue) com responsáveis.
- Fechamento de caixa diário com sangria, suprimento e conferência por forma de pagamento.
- Usuários por perfil (admin, atendente, produção) e auditoria de ações.
- Cadastro demonstrativo de clientes, produtos e contas; exportação CSV gerada localmente.
- Dashboard financeiro, painel do dia com prazos/tarefas e listas com filtros e paginação.
- WhatsApp apenas como pré-visualização/cópia da mensagem fictícia — nada é enviado.
