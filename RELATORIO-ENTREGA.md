# Reformulação do site da Creativity

## Diagnóstico e posicionamento

A comunicação anterior repetia a proposta comercial em várias seções da home e dava o mesmo peso a caminhos diferentes. O fluxo do formulário também podia sinalizar bloqueio do WhatsApp quando a janela havia sido aberta com isolamento de segurança. Durante a auditoria, o domínio público respondeu HTTP 500 na home. A análise do conteúdo usou o código local e as páginas indexadas. [Site público](https://creativity.eti.br/)

A Creativity passa a apresentar as soluções pelos problemas que o decisor precisa resolver, como paradas, riscos de segurança, licenças ociosas e relatórios manuais. A pesquisa observou a estrutura de serviços da CI&T, a navegação por setores da Avanade e a integração entre consultoria e conteúdo na Thoughtworks. [CI&T](https://ciandt.com/br/pt-br/servicos/) · [Avanade Brasil](https://www.avanade.com/pt-br) · [Thoughtworks](https://www.thoughtworks.com/)

## Implementação

- Nova identidade digital com logotipo oficial, azul-marinho, azul vivo e turquesa extraídos da marca, e fotografia editorial de uma operação de TI. A imagem foi gerada com ImageGen a partir de um corredor de servidores com um profissional inspecionando o equipamento e foi otimizada para WebP em `public/creativity-infraestrutura.webp`.
- 13 soluções reestruturadas, quatro páginas de setor, metodologia Creativity 360, sobre, conteúdo, páginas legais e exemplos de aplicação. A loja informada pela Creativity aparece nas páginas de licenciamento Microsoft. [Loja de licenciamento](https://www.2bc.com.br/CREATIVITY)
- Formulário comercial com campos reduzidos, consentimento, estados de envio e alternativa pelo WhatsApp. Diagnóstico, calculadora e demonstrações de BI revisados.
- Metadados, canonical, sitemap, dados estruturados e cabeçalhos de proteção revisados. Artigos em revisão editorial ficam acessíveis pelo site e fora do sitemap e da indexação.
- Medição opcional mediante consentimento. As preferências ficam acessíveis pelo rodapé. O guia da ANPD serviu de referência para os controles de consentimento. [Guia de cookies e proteção de dados pessoais](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes)

## Validação local

- Lint, TypeScript, cinco testes automatizados e build de produção passaram. A auditoria de dependências retornou zero vulnerabilidades conhecidas.
- 40 rotas e recursos responderam HTTP 200. Três URLs legadas responderam HTTP 308. Uma rota inexistente respondeu HTTP 404.
- Navegação e interação verificadas em Chromium. Testes incluíram teclado, FAQ, formulário e rascunho de WhatsApp com dados fictícios, diagnóstico e calculadora entre 320 e 1.440 px.
- Lighthouse na home. Acessibilidade, boas práticas e SEO ficaram em 100/100. O desempenho marcou 81 no desktop e variou de 60 a 80 entre as duas medições móveis finais. Na repetição móvel, o LCP foi de 2,7 s e o CLS ficou em 0. São medições locais de laboratório.

## Pendências de produção

- Autorizar a implantação e investigar o HTTP 500 no ambiente atual da Hostinger.
- Confirmar o destino do formulário externo caso ele seja usado e validar a entrega no domínio final. O fluxo padrão usa WhatsApp.
- Revisar os textos legais, aprovar os artigos e fornecer casos reais e materiais de credibilidade com autorização.
- Medir Core Web Vitals com tráfego real após publicação e conferir Safari e Firefox.
