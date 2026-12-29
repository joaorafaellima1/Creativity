import type { Metadata } from "next";
import { CookieSettingsButton } from "@/components/layout/CookieConsent";
import { PageIntro } from "@/components/ui/PageIntro";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Política de Cookies",
  description: "Entenda o armazenamento de preferências e como controlar a medição de visitas no site da Creativity.",
  path: "/politica-de-cookies",
});

export default function CookiesPage() {
  return (
    <>
      <PageIntro items={[{ label: "Política de Cookies" }]} title="Política de Cookies" description="Veja quais preferências o site armazena e como controlar a medição de visitas." />
      <div className="site-container site-band grid max-w-[820px] gap-8">
        <section>
          <h2 className="text-2xl font-semibold">Preferência de privacidade</h2>
          <p className="mt-3 leading-7 text-neutral-700">O navegador pode registrar localmente a sua escolha sobre medição de visitas para aplicá-la nas próximas navegações.</p>
        </section>
        <section>
          <h2 className="text-2xl font-semibold">Medição de visitas</h2>
          <p className="mt-3 leading-7 text-neutral-700">Quando configurada e autorizada, a medição pode usar Google Analytics ou Google Tag Manager para registrar informações de navegação e interações com o site. O conteúdo dos formulários e os resultados das ferramentas ficam fora dos eventos de medição.</p>
          <p className="mt-3 leading-7 text-neutral-700">O próprio site também conta o total de visitas e de páginas abertas por dia. Essa contagem não usa cookies e não guarda dados que identifiquem o visitante.</p>
        </section>
        <section>
          <h2 className="text-2xl font-semibold">Alteração da preferência</h2>
          <p className="mt-3 leading-7 text-neutral-700">Abra as preferências no rodapé para consultar ou alterar sua escolha. Você também pode apagar cookies e armazenamento local pelas configurações do navegador.</p>
          <div className="mt-3 text-sm font-semibold text-blue-700 underline [&_button:hover]:text-blue-900"><CookieSettingsButton /></div>
        </section>
      </div>
    </>
  );
}

