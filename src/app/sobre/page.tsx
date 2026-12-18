import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Building2, Layers, ListChecks, Users, UsersRound } from "lucide-react";
import { CommercialCta } from "@/components/marketing/CommercialCta";
import { PageIntro } from "@/components/ui/PageIntro";
import { company } from "@/config/company";
import { team } from "@/data/team";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Sobre a Creativity Tecnologia",
  description: "Conheça a consultoria B2B da Creativity em Londrina, Paraná, e sua atuação em infraestrutura, segurança, Microsoft, dados e automação.",
  path: "/sobre",
});

const principles = [
  { title: "Prioridades combinadas com a gestão", text: "O trabalho começa com os riscos, custos e decisões que mais afetam a empresa. O escopo acompanha essas prioridades.", icon: ListChecks },
  { title: "Uma visão do ambiente inteiro", text: "Infraestrutura, licenças, segurança e dados são avaliados em conjunto para aproveitar o ambiente existente e planejar integrações.", icon: Layers },
  { title: "Adoção desde a implantação", text: "Usuários e responsáveis técnicos participam dos testes e recebem orientação para usar e manter o que foi entregue.", icon: Users },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro items={[{ label: "Sobre" }]} title="Creativity Tecnologia" description="Somos uma consultoria brasileira de TI, sediada em Londrina, Paraná. Ajudamos empresas a estruturar o que sustenta a operação e a usar a tecnologia para trabalhar e decidir melhor." />
      <section className="site-band">
        <div className="site-container grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div>
            <h2 className="site-title">O que orienta nosso trabalho</h2>
            <p className="mt-5 max-w-md leading-7 text-neutral-700">Da modernização de infraestrutura ao uso de dados e IA, definimos junto com o cliente o que precisa funcionar melhor e como acompanhar essa evolução.</p>
            <Link className="site-text-link mt-5" href="/metodologia">Conheça nosso método <ArrowRight aria-hidden size={16} /></Link>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {principles.map(({ title, text, icon: ItemIcon }) => (
              <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 py-5" key={title}>
                <ItemIcon aria-hidden className="mt-1 text-blue-700" size={22} />
                <div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-neutral-700">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      {team.length > 0 && (
        <section aria-labelledby="equipe-titulo" className="site-band bg-mist">
          <div className="site-container">
            <h2 className="site-title" id="equipe-titulo">Quem está por trás da Creativity</h2>
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {team.map((member) => (
                <li className="rounded-lg border border-line bg-white p-6" key={member.name}>
                  {member.group ? (
                    <span aria-hidden className="grid size-20 place-items-center rounded-full bg-blue-50 text-blue-700"><UsersRound size={32} /></span>
                  ) : member.photo ? (
                    <Image alt={`Foto de ${member.name}`} className="size-20 rounded-full object-cover" height={80} src={member.photo} width={80} />
                  ) : (
                    <span aria-hidden className="grid size-20 place-items-center rounded-full bg-blue-50 text-2xl font-semibold text-blue-700">{member.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
                  )}
                  <h3 className="mt-4 text-lg font-semibold">{member.name}</h3>
                  <p className="text-sm font-semibold text-blue-700">{member.role}</p>
                  {member.bio && <p className="mt-3 text-sm leading-6 text-neutral-700">{member.bio}</p>}
                  {member.linkedin && <a className="site-text-link mt-3" href={member.linkedin} rel="noopener noreferrer" target="_blank">LinkedIn <ArrowRight aria-hidden size={16} /></a>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <section aria-labelledby="dados-empresa" className={`site-band ${team.length > 0 ? "" : "pt-0"}`}>
        <div className="site-container">
          <div className="flex flex-col gap-4 rounded-lg border border-line p-6 sm:flex-row sm:items-center sm:gap-6">
            <Building2 aria-hidden className="shrink-0 text-blue-700" size={28} />
            <div>
              <h2 className="text-lg font-semibold" id="dados-empresa">Dados da empresa</h2>
              <p className="mt-1 text-sm leading-6 text-neutral-700">
                {company.legalName}{company.cnpj ? ` · CNPJ ${company.cnpj}` : ""} · {company.city}, {company.state}
              </p>
            </div>
          </div>
        </div>
      </section>
      <CommercialCta title="Conte o que sua empresa precisa resolver." description="A primeira conversa ajuda a definir o problema, quem deve participar e quais informações serão úteis para avaliar o projeto." />
    </>
  );
}
