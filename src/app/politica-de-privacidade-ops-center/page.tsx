import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { company } from "@/config/company";
import { createMetadata } from "@/lib/seo";

const title = "Política de Privacidade do Creativity Ops Center";

export const metadata: Metadata = createMetadata({
  title,
  description: "Saiba quais dados o aplicativo Creativity Ops Center trata, onde eles ficam e quem tem acesso.",
  path: "/politica-de-privacidade-ops-center",
});

const sections = [
  ["1. A quem se aplica", `Esta política trata do aplicativo Creativity Ops Center, oferecido pela ${company.legalName}, CNPJ ${company.cnpj}, no Microsoft Marketplace. Os dados enviados pelos canais deste site seguem a Política de Privacidade geral.`],
  ["2. Papéis", "A empresa que contrata o aplicativo é a controladora dos dados das notas fiscais. A Creativity atua como operadora quando acessa esses dados para operar e dar suporte ao aplicativo."],
  ["3. Dados tratados", "O aplicativo lê os XMLs de NF-e e NFC-e que o cliente envia. Eles contêm dados de emitentes e destinatários, como nome, CPF ou CNPJ, endereço, telefone e e-mail, além de produtos, valores, impostos e parcelas."],
  ["4. Onde os dados ficam", "Os arquivos e as informações extraídas deles ficam na conta de armazenamento criada na assinatura do Azure do próprio cliente, na região escolhida na instalação. O aplicativo não envia as notas para servidores da Creativity."],
  ["5. Acesso da Creativity", "Para prestar a gestão contratada, a Creativity tem acesso aos recursos instalados na assinatura do cliente, inclusive aos dados das notas guardados neles. Esse acesso é usado somente para atualizar, monitorar e dar suporte ao aplicativo."],
  ["6. Compartilhamento", "A Creativity não vende os dados das notas nem os usa para publicidade. A Microsoft fornece a infraestrutura do Azure e processa a contratação pelo Marketplace, de acordo com os termos e a política de privacidade dela. A Microsoft pode informar à Creativity os dados de contato de quem contrata."],
  ["7. Cookies", "O aplicativo usa somente um cookie de sessão, necessário para manter o acesso depois que a senha é informada. Ele não usa ferramentas de medição ou publicidade."],
  ["8. Retenção e exclusão", "Os dados permanecem na assinatura do cliente enquanto o aplicativo estiver instalado. O armazenamento mantém arquivos excluídos por 14 dias para recuperação. Quando o aplicativo é removido do Azure, os recursos criados na instalação também são removidos. Exporte o que precisar guardar antes disso."],
  ["9. Direitos do titular", `Quem tem dados em uma nota fiscal deve procurar primeiro a empresa que a emitiu ou recebeu. Dúvidas e solicitações sobre a atuação da Creativity podem ser enviadas para ${company.email}.`],
  ["10. Alterações", "Mudanças nesta política são publicadas nesta página. Última atualização: 23 de dezembro de 2026."],
];

export default function OpsCenterPrivacyPage() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <Breadcrumbs items={[{ label: title }]} />
        <p className="mt-8 text-sm font-semibold uppercase text-blue-600">LGPD e privacidade</p>
        <h1 className="mt-4 text-4xl font-semibold text-neutral-950">{title}</h1>
        <div className="mt-10 grid gap-9">
          {sections.map(([heading, content]) => (
            <section key={heading}>
              <h2 className="text-2xl font-semibold text-neutral-950">{heading}</h2>
              <p className="mt-3 text-base leading-8 text-neutral-700">{content}</p>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
