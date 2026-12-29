const whatsappMessage =
  "Olá, conheci a Creativity e gostaria de conversar sobre o cenário de tecnologia da minha empresa.";

export const company = {
  legalName: "CREATIVITY TECNOLOGIA LTDA",
  /** CNPJ no formato 00.000.000/0000-00. Aparece no rodapé e na página Sobre quando preenchido. */
  cnpj: "23.078.241/0001-59",
  brandName: "Creativity",
  domain: "creativity.eti.br",
  /** ID da propriedade GA4. A variável NEXT_PUBLIC_GA_ID, se definida, tem prioridade. */
  googleAnalyticsId: "G-50E57P0W6W",
  /** Token da metatag de verificação do Google Search Console. */
  googleSiteVerification: "ppqnGFVlV_FboTDGQsX8IuD-9Pxge791ela_IGkfvbQ",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://creativity.eti.br",
  phoneDisplay: "(43) 99686-9225",
  whatsappNumber: "5543996869225",
  whatsappMessage,
  email: "contato@creativity.eti.br",
  city: "Londrina",
  state: "Paraná",
  country: "Brasil",
  address: "",
  linkedin: "https://www.linkedin.com/company/creativityti/",
  instagram: "https://www.instagram.com/creativitytecnologiabr/",
  tagline: "Da infraestrutura à inteligência.",
  description:
    "Cloud, segurança, dados, BI, inteligência artificial, software e infraestrutura conectados para transformar operação em resultado.",
} as const;

export function createWhatsappUrl(message = whatsappMessage) {
  return `https://wa.me/${company.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export const whatsappUrl = createWhatsappUrl();

export const pendingCompanyInfo = [
  "Validar endereço oficial antes de publicar localização completa.",
  "Confirmar certificações, níveis de parceria e autorização para uso de selos.",
  "Inserir cases, clientes, resultados e depoimentos somente após autorização.",
  "Validar políticas jurídicas com assessoria responsável.",
  "Confirmar o endpoint definitivo do formulário ou a integração com CRM.",
];
