# Pendências antes da publicação definitiva

- Validar o endereço completo que poderá aparecer no site e nos dados estruturados.
- Confirmar perfis oficiais de LinkedIn e Instagram.
- Comprovar e autorizar selos, certificações e parcerias antes de exibi-los.
- Obter autorização escrita para nomes, logos, números, resultados e depoimentos de clientes.
- Revisar juridicamente Política de Privacidade, Política de Cookies e Termos de Uso.
- Definir o endpoint de formulário ou confirmar o WhatsApp como canal definitivo.
- Informar IDs reais de Google Tag Manager ou Google Analytics, caso sejam usados.
- Fazer revisão editorial dos artigos marcados como "Rascunho editorial".
- Confirmar se as marcas técnicas citadas devem permanecer na faixa institucional.


## Itens que só dependem de dados (o código já está pronto)

- **Artigos:** ficam fora do site enquanto `status` for "Rascunho editorial" em `src/data/articles.ts`. Depois da revisão, troque para "Publicado" e o artigo volta para a lista, o menu e o sitemap. O tempo de leitura é calculado pelo texto.
- **Equipe:** já publicada em `src/data/team.ts`. Faltam, se quiserem, um resumo (`bio`), foto (`photo`) e LinkedIn de cada pessoa.
- **Formulário por e-mail ou CRM:** defina `NEXT_PUBLIC_CONTACT_FORM_ENDPOINT` na Hostinger (ex.: Formspree). Sem ele, os contatos ficam gravados no painel (`/loja/admin/contatos`) e o visitante também pode continuar pelo WhatsApp.
- **Analytics:** defina `NEXT_PUBLIC_GA_ID` ou `NEXT_PUBLIC_GTM_ID` na Hostinger. O banner de cookies aparece automaticamente e o analytics só carrega após o consentimento.
- **Casos reais:** substituir os cenários demonstrativos em `src/data/case-studies.ts` assim que houver autorização dos clientes.
