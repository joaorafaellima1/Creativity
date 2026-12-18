export type TeamMember = {
  name: string;
  role: string;
  /** Uma ou duas frases sobre experiência, certificações ou áreas de atuação. */
  bio?: string;
  /** Caminho de uma foto em /public, por exemplo "/equipe/nome.webp". Opcional. */
  photo?: string;
  linkedin?: string;
};

/**
 * Pessoas exibidas na página Sobre, na seção "Quem está por trás da Creativity".
 * A seção só aparece quando houver pelo menos uma pessoa nesta lista.
 */
export const team: TeamMember[] = [
  { name: "Eliara Caroline", role: "Administração e Financeiro", bio: "Cuida de contratos, faturamento e da rotina administrativa, para que cada projeto tenha escopo, prazos e pagamentos claros desde o início." },
  { name: "Eliezer Almeida", role: "Comercial", bio: "É o primeiro contato das empresas com a Creativity. Entende o cenário de cada cliente e organiza a proposta junto com a equipe técnica." },
  { name: "Benjamim Almeida", role: "Analista de Sistemas", bio: "Levanta requisitos, mapeia processos e desenha as soluções de dados, integrações e sistemas que a equipe implanta." },
  { name: "Ana Laura", role: "Assistente técnica", bio: "Apoia o atendimento e a implantação, acompanhando chamados, configurações e a documentação entregue aos clientes." },
  { name: "Theo", role: "Desenvolvimento", bio: "Desenvolve as automações, integrações e painéis que conectam as ferramentas do cliente." },
];
