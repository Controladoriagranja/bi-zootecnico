# Calendário de Produtividade compartilhado

A entrada `calendario-produtividade.html` mantém o menu do Zootécnico e incorpora
`../BI-PCP/index.html?relatorio=g8&somente=produtividade&incorporado=zootecnico`.
O calendário, acumulado mensal, consultas, metas, fórmulas e filtros continuam
implementados **uma única vez no BI-PCP**. Não há cópia dos cálculos no Zootécnico.

## Publicação quando autorizada

1. Publicar as alterações de frontend preparadas no BI-PCP:
   - `index.html`;
   - `assets/js/pcp-cirurgico.js`;
   - `assets/js/pcp-report.js`;
   - `assets/js/sidebar.js`;
   - `assets/css/pcp-productivity-mode.css`.
2. Publicar o frontend atualizado do Zootécnico com a nova página, seus dois
   arquivos `assets/{css,js}/calendario-produtividade.*`, menu e versões dos scripts.
   `tools/preparar_pages.py` já inclui a página no pacote estático.
3. Testar pelo Portal, com a sessão do usuário. Não há SQL, carga ou alteração de API.

Os dois projetos precisam continuar na mesma origem (atualmente
`https://controladoriagranja.github.io`), nos caminhos `bi-zootecnico` e `BI-PCP`.
A sessão existente em `sessionStorage` é compartilhada nessa origem/aba. Não se
transmite token pela URL nem se altera autenticação ou permissões. Acesso aos
endpoints PCP continua exigido: um usuário sem permissão receberá o erro da API.

Publicar somente o Zootécnico antes do modo novo do PCP mostra uma mensagem
explicando a dependência, sem exibir a aba Rendimento inadvertidamente.

## Manutenção

Alterar a implementação do calendário no BI-PCP e publicar esse projeto atualiza
os dois acessos. Pedidos feitos pelo Zootécnico também devem ser implementados
nesses mesmos arquivos do PCP. Não existe sincronização automática de arquivos,
commits ou publicação entre repositórios.

O PCP convencional mantém Rendimento e Produtividade. No modo compartilhado só
Produtividade aparece; clicar no dia abre seu detalhe no próprio calendário.
Os links existentes de eficiência continuam disponíveis, com retorno ao calendário.
Menus e sessão do Zootécnico são preservados.

## Conferência local

`tests/productivity-shared-browser.cjs` usa Chrome headless, arquivos locais dos dois
projetos e fixtures sintéticas do PCP. Intercepta toda chamada externa; não consulta
banco/API real. Cobre calendário, acumulado, detalhe diário, navegação, acesso
negado, temas e larguras 1440/768/390. Para servir manualmente, a raiz HTTP deve ser
a pasta pai dos dois projetos (GitHub), mantendo os mesmos caminhos relativos.

Backups anteriores às alterações:

- Zootécnico: `_backup_antes_restaurar/20261207_calendario_produtividade/`;
- PCP: `_backup_antes_restaurar/20261207_produtividade_compartilhada/`.

Para desfazer, restaurar esses arquivos e retirar as novas entradas/arquivos
adicionados. Não é necessário alterar dados nem permissões.
