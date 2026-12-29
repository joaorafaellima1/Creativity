# Publicação na Hostinger

O projeto deve ser publicado como **Node.js Web App**, não como site estático em `public_html`.

## Configuração recomendada

```txt
Framework: Next.js
Node.js: 22.x
Install: pnpm install --frozen-lockfile
Build: pnpm build
Start: pnpm hostinger:start -- -p $PORT
Output: .next
```

Se o painel não aceitar pnpm diretamente:

```txt
Install: corepack enable && pnpm install --frozen-lockfile
```

O script `build` usa Webpack para compilar o Next.js 16.4 na Hostinger. [Orientação da Hostinger sobre Turbopack](https://www.hostinger.com/support/how-to-fix-next-js-16-turbopack-build-errors-on-hostinger/)

## Deploy pelo GitHub

1. No hPanel, abra **Websites > Adicionar site > Node.js App**.
2. Escolha **Importar repositório Git**.
3. Autorize o GitHub e selecione `joaorafaellima1/Creativity`.
4. Confirme a raiz do projeto como `./`.
5. Configure os comandos acima e as variáveis de ambiente.
6. Publique e associe `creativity.eti.br`.

## Variáveis

```txt
NEXT_PUBLIC_SITE_URL=https://creativity.eti.br
NEXT_PUBLIC_CONTACT_FORM_ENDPOINT=
NEXT_PUBLIC_GA_ID=
NEXT_PUBLIC_GTM_ID=

# Loja integrada à Ingram Micro (ver seção abaixo)
NEXT_PUBLIC_STORE_ENABLED=
INGRAM_CLIENT_ID=
INGRAM_CLIENT_SECRET=
INGRAM_CUSTOMER_NUMBER=
INGRAM_COUNTRY_CODE=BR
INGRAM_ENVIRONMENT=sandbox
INGRAM_SENDER_ID=Creativity-Loja
STORE_MARKUP_PERCENT=20
STORE_DEMO=
STORE_STATUS_TOKEN=
ICECAT_USERNAME=
ICECAT_API_TOKEN=
STORE_ADMIN_PASSWORD=
STORE_DATA_DIR=
STORE_DAILY_SUMMARY=
INGRAM_WEBHOOK_SECRET=
INGRAM_CUSTOMER_CONTACT=

# Aviso por e-mail de contatos e orçamentos (ver seção abaixo)
NOTIFY_TENANT_ID=
NOTIFY_CLIENT_ID=
NOTIFY_CLIENT_SECRET=
NOTIFY_FROM=
NOTIFY_TO=

# Vendedora automática no WhatsApp (ver seção abaixo)
WHATSAPP_SELLER=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_APP_SECRET=
WHATSAPP_VERIFY_TOKEN=
WHATSAPP_NOTIFY_TO=
ANTHROPIC_API_KEY=
WHATSAPP_MODEL=
WHATSAPP_CHAT_LIMIT=
WHATSAPP_DAILY_LIMIT=

# Publicação automática no Instagram (ver seção abaixo)
INSTAGRAM_ACCESS_TOKEN=
INSTAGRAM_PUBLISHER=

# Assinaturas de nuvem (Ingram Cloud Marketplace API)
INGRAM_CLOUD_API_URL=
INGRAM_CLOUD_USERNAME=
INGRAM_CLOUD_PASSWORD=
INGRAM_CLOUD_SUBSCRIPTION_KEY=
INGRAM_CLOUD_MARKETPLACE=br
INGRAM_CLOUD_CLIENT_ID=
STORE_FX_SPREAD_PERCENT=
STORE_CLOUD_ORDERS=
STORE_USD_BRL=
```

Os contatos do formulário ficam gravados em `STORE_DATA_DIR/contatos.json` e aparecem em `/loja/admin/contatos` (exige `STORE_ADMIN_PASSWORD`). Se `NEXT_PUBLIC_CONTACT_FORM_ENDPOINT` estiver definida, o envio também vai para esse endereço. Analytics é opcional e depende do consentimento do visitante.

## Aviso por e-mail (Microsoft Graph)

A cada contato ou orçamento novo, o site pode enviar um e-mail para a equipe. O aviso só liga com as cinco variáveis preenchidas; sem elas, tudo continua sendo gravado no painel, sem e-mail.

- `NOTIFY_TENANT_ID`, `NOTIFY_CLIENT_ID` e `NOTIFY_CLIENT_SECRET`: dados do aplicativo registrado no Microsoft Entra da Creativity. Cadastre só no painel da Hostinger, nunca no repositório.
- `NOTIFY_FROM`: caixa do Microsoft 365 que envia o aviso.
- `NOTIFY_TO`: quem recebe. Separe vários endereços com vírgula.

O aplicativo precisa da permissão de aplicativo `Mail.Send` ([sendMail](https://learn.microsoft.com/en-us/graph/api/user-sendmail?view=graph-rest-1.0)). Concedida no Entra, ela permite enviar como qualquer caixa da empresa. Para limitar à caixa de `NOTIFY_FROM`, conceda a função `Application Mail.Send` com escopo no Exchange Online e não dê o consentimento de `Mail.Send` no Entra, porque as duas permissões se somam ([RBAC para aplicativos](https://learn.microsoft.com/en-us/exchange/permissions-exo/application-rbac)). A mudança pode levar de 30 minutos a 2 horas para valer.

O segredo do aplicativo tem validade: anote a data e troque antes de vencer. Se o aviso falhar, o contato continua gravado e os registros do servidor mostram uma linha que começa com `[aviso]`, só com o código do erro.

## Vendedora automática no WhatsApp

A assistente responde pela API oficial do WhatsApp (Cloud API da Meta), com inteligência artificial da Anthropic. Ela busca produtos, registra a oportunidade, cria orçamento da loja, anota pedido de reunião e chama uma pessoa. As conversas ficam em `STORE_DATA_DIR/conversas-whatsapp.json` e aparecem em `/loja/admin/whatsapp`, onde dá para assumir a conversa e responder. O nome dela e o da pessoa de contato ficam em `src/lib/whatsapp/seller.ts`.

- `WHATSAPP_SELLER`: `on` liga as respostas. Com qualquer outro valor, as mensagens são só gravadas.
- `WHATSAPP_ACCESS_TOKEN` e `WHATSAPP_PHONE_NUMBER_ID`: token permanente (usuário do sistema, permissão `whatsapp_business_messaging`) e identificador do número, no painel da Meta.
- `WHATSAPP_APP_SECRET`: chave secreta do aplicativo da Meta. Confere a assinatura de cada aviso; sem ela, a rota responde 404.
- `WHATSAPP_VERIFY_TOKEN`: texto livre, igual ao cadastrado no webhook da Meta.
- `ANTHROPIC_API_KEY`: chave da conta em platform.claude.com. O uso é cobrado à parte do plano do Claude; defina um limite mensal lá.
- `WHATSAPP_NOTIFY_TO` (opcional): celular com DDD que recebe os avisos da equipe pelo próprio WhatsApp da empresa. Até 24 horas depois da última mensagem desse celular o aviso vai como texto; fora disso, usa o modelo `aviso_equipe`, que precisa estar aprovado na Meta e ter forma de pagamento cadastrada.
- `WHATSAPP_MODEL` (opcional): modelo da IA. O padrão é `claude-opus-5-6`, que exige retenção de dados de 30 dias na Anthropic.
- `WHATSAPP_CHAT_LIMIT` e `WHATSAPP_DAILY_LIMIT` (opcionais): respostas automáticas em 24 horas por conversa (40) e no total (300).

Antes de ligar e a cada mudança nas instruções, rode a prova de vendas em `/loja/admin/whatsapp/prova` (só precisa de `ANTHROPIC_API_KEY`) ou com `ANTHROPIC_API_KEY=... node scripts/prova-de-vendas.mjs`. Ela simula 10 clientes, confere preços e ferramentas e dá nota. Só ligue com todos os cenários aprovados.

Na Meta, cadastre o webhook `https://creativity.eti.br/api/whatsapp/webhook` e assine o campo `messages`. Um número ligado só à API deixa de funcionar no aplicativo do celular: as respostas passam a ser pelo painel. O WhatsApp permite texto livre até 24 horas depois da última mensagem do cliente; depois disso, só com modelo aprovado, o que esta versão não envia. Quem usa nome de usuário no WhatsApp pode esconder o telefone: a conversa funciona pelo identificador da Meta, e o painel mostra "Telefone oculto" até a pessoa informar o número.

## Loja (Ingram Micro)

A rota `/loja` busca catálogo, preço e estoque na [Reseller API v6 da Ingram Micro](https://developer.ingrammicro.com/reseller). O visitante monta um orçamento e envia por e-mail, WhatsApp ou pelo endpoint do formulário. Não há pagamento online nesta fase.

- `INGRAM_CLIENT_ID` e `INGRAM_CLIENT_SECRET`: chaves do app no portal developer.ingrammicro.com. Cadastre só no painel da Hostinger, nunca no repositório.
- `INGRAM_CUSTOMER_NUMBER`: número de cliente da Creativity na Ingram.
- `INGRAM_ENVIRONMENT`: `sandbox` para testes, `production` depois que a Ingram aprovar o app.
- `STORE_MARKUP_PERCENT`: margem aplicada sobre o custo da Ingram. O preço nunca fica abaixo do MAP do fabricante. O custo não é enviado ao navegador.
- `NEXT_PUBLIC_STORE_ENABLED=true`: mostra "Loja" no menu e no sitemap. Como é uma variável pública, exige novo build.
- `ICECAT_USERNAME` e `ICECAT_API_TOKEN`: conta gratuita do Open Icecat (icecat.biz), usada para buscar as fotos dos produtos pelo código de barras ou pela marca + código do fabricante. Sem foto, aparece o ícone da categoria.
- A loja vende só para CNPJ (validado no orçamento), e o preço da Ingram é consultado com a UF de entrega (`shiptostatebrazil`). A UF padrão é PR, e o visitante pode trocar no seletor "Entrega em".
- Nuvem (`/loja/nuvem`): a Reseller API só traz licenças em chave (ESD). As assinaturas CSP (Microsoft 365, Azure etc.) vêm da Cloud Marketplace API, configurada no menu SimpleAPI do painel do Cloud Marketplace (endereço, usuário e subscription key). A senha é a do usuário da API, e o marketplace é o código do país no endereço do painel. A margem usada é a de "Assinaturas recorrentes" em `src/data/store-margins.ts`. A Ingram Cloud devolve os preços em dólar: o site converte pela cotação PTAX de venda mais recente do Banco Central (atualizada a cada 6 horas) e depois aplica a margem. `STORE_FX_SPREAD_PERCENT` (opcional) soma uma folga ao câmbio, por exemplo 2. `STORE_USD_BRL` (opcional) é a cotação de reserva, usada só se o Banco Central não responder.
- Pedido de nuvem: quando o orçamento tem assinaturas, o cliente informa o endereço, a conta Microsoft (nova ou atual) e aceita o Contrato de Cliente da Microsoft. No painel, a página do orçamento monta o pedido da Ingram Cloud. "Conferir na Ingram" só consulta (cliente pelo CNPJ e estimativa). "Enviar pedido à Ingram" cria o cliente, se faltar, e o pedido. O botão só funciona com `STORE_CLOUD_ORDERS=on`; sem essa variável, nada é enviado.
- `STORE_STATUS_TOKEN`: senha livre para abrir `/api/loja/status?token=...`, que mostra em qual etapa a conexão com a Ingram falha. Sem ela, a rota responde 404.
- `STORE_ADMIN_PASSWORD`: senha do painel interno em `/loja/admin` (mínimo de 10 caracteres). Sem ela, o painel fica desativado. Trocar a senha desconecta todo mundo.
- `INSTAGRAM_ACCESS_TOKEN` (opcional): acesso do perfil @creativitytecnologiabr, gerado no aplicativo da Meta em Instagram > Configuração da API com login do Instagram, com permissão de publicar conteúdo. Liga a publicação diária. Cadastre só na Hostinger, nunca no repositório. O site renova sozinho toda semana e guarda o novo em `STORE_DATA_DIR/instagram-acesso.json`. `INSTAGRAM_PUBLISHER=off` desliga tudo.
- Fila do Instagram: `src/data/social-queue.ts` (artes em `public/social`, só JPEG; Reels em MP4, com capa em JPEG). A tarefa agendada chama `curl -s -X POST https://creativity.eti.br/api/social/publicar` das 12h às 18h de Brasília; cada item sai uma vez, só no próprio dia e só no perfil certo. Antes de uma oferta, o site relê preço e estoque na loja: se mudou, segura a publicação e avisa a equipe. `GET` no mesmo endereço mostra a situação.
- `STORE_DAILY_SUMMARY` (opcional): `off` desliga o resumo diário no WhatsApp de `WHATSAPP_NOTIFY_TO`. O envio é feito por `POST /api/loja/resumo`, chamado pela tarefa agendada da Hostinger entre 8h e 11h de Brasília: `curl -s -X POST https://creativity.eti.br/api/loja/resumo`. Sai no máximo um por dia, com até 3 tentativas. Fora das 24 horas depois da última mensagem desse celular, usa o modelo `resumo_diario`, que precisa estar aprovado na Meta.
- Início do painel (`/loja/admin`): junta pendências, vendas, orçamentos, contatos, conversas e visitas. As visitas são contadas pelo próprio site em `STORE_DATA_DIR/visitas.json`, só em totais por dia, sem cookie nem dado do visitante.
- `STORE_DATA_DIR` (opcional): pasta onde ficam os contatos, os orçamentos, as propostas e os avisos da Ingram, em arquivos JSON. O padrão é `~/creativity-loja-dados`, fora da pasta do app, para não ser apagada nos deploys. Faça backup dessa pasta de vez em quando.
- `INGRAM_CUSTOMER_CONTACT`: e-mail do seu usuário no portal da Ingram. A Ingram exige esse e-mail para listar as cotações no painel.
- `INGRAM_WEBHOOK_SECRET` (opcional): chave secreta dos avisos automáticos da Ingram (estoque e status de pedido). Cadastre no portal de desenvolvedor da Ingram o endereço `https://creativity.eti.br/api/loja/webhooks/ingram` com a mesma chave. Sem ela, a rota responde 404.
- A Ingram Brasil devolve preços com moeda `BRR` (real) e não aceita o filtro `type=Any` na busca.
- `STORE_DEMO=true`: mostra produtos de demonstração quando as credenciais ainda não existem. Sem credenciais e sem essa variável, a loja exibe "Catálogo em implantação".

### Velocidade da loja

A Hostinger desliga o processo do Node depois de 5 minutos sem visitas, e o que estava em memória se perde. Por isso, a loja guarda em `STORE_DATA_DIR/cache` os catálogos, os filtros, a cotação do dólar e as fotos do Icecat. Preço e estoque da Ingram Micro não vão para o disco. A pasta `cache` pode ser apagada sem perda: a loja monta tudo de novo, e a primeira visita fica mais lenta.

## Erro EACCES

Se aparecer `EACCES: permission denied, scandir`, remova a implantação com permissões incorretas e reimporte pelo GitHub. Em upload manual, diretórios devem usar `755` e arquivos `644`. Não inclua `.next` nem `node_modules` no pacote.

## Checklist após publicar

- Abrir home, soluções, segmentos, diagnóstico, calculadora, conteúdo e contato.
- Confirmar logo, menu desktop e menu móvel.
- Testar WhatsApp e formulário no domínio final.
- Abrir `/sitemap.xml`, `/robots.txt` e `/manifest.webmanifest`.
- Validar política de privacidade, cookies e termos com assessoria jurídica.
- Testar consentimento antes de ativar analytics.

