export type TeamMember = {
  name: string;
  role: string;
  /** Uma ou duas frases sobre experiência, certificações ou áreas de atuação. */
  bio: string;
  /** Caminho de uma foto em /public, por exemplo "/equipe/nome.webp". Opcional. */
  photo?: string;
  linkedin?: string;
};

/**
 * Pessoas exibidas na página Sobre, na seção "Quem está por trás da Creativity".
 * A seção só aparece quando houver pelo menos uma pessoa nesta lista.
 */
export const team: TeamMember[] = [];
