import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // bodySizeLimit: upload de fotos dos produtos pelo painel da loja (até 3 MB por foto).
  experimental: { cpus: 2, serverActions: { bodySizeLimit: "4mb" } },
  async headers() {
    return [{
      // Logos e imagens fixas: o navegador reaproveita por 7 dias em vez de perguntar a cada página.
      source: "/:file((?:brand/)?[^/]+\\.(?:png|webp|jpg|svg|ico))",
      headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
    }, {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
  async redirects() {
    return [
      { source: "/tecnologia", destination: "/solucoes", permanent: true },
      { source: "/como-funciona", destination: "/metodologia", permanent: true },
      { source: "/segmentos/distribuidoras", destination: "/segmentos/distribuidores", permanent: true },
      { source: "/segmentos/servicos", destination: "/segmentos/empresas-servicos", permanent: true },
      { source: "/solucoes/bi-executivo", destination: "/solucoes/business-intelligence", permanent: true },
      { source: "/solucoes/bi-comercial", destination: "/solucoes/business-intelligence", permanent: true },
      { source: "/solucoes/bi-financeiro", destination: "/solucoes/business-intelligence", permanent: true },
      { source: "/solucoes/bi-estoque", destination: "/solucoes/business-intelligence", permanent: true },
      { source: "/solucoes/bi-compras", destination: "/solucoes/business-intelligence", permanent: true },
      { source: "/solucoes/bi-logistica", destination: "/solucoes/business-intelligence", permanent: true },
      { source: "/solucoes/bi-margem-rentabilidade", destination: "/solucoes/business-intelligence", permanent: true },
      { source: "/solucoes/bi-clientes-crm", destination: "/solucoes/business-intelligence", permanent: true },
      { source: "/solucoes/bi-operacoes", destination: "/solucoes/business-intelligence", permanent: true },
      { source: "/solucoes/bi-recursos-humanos", destination: "/solucoes/business-intelligence", permanent: true },
      { source: "/solucoes/bi-agronegocio", destination: "/segmentos/agronegocio", permanent: true },
      { source: "/solucoes/automacao-relatorios", destination: "/solucoes/automacao-integracoes", permanent: true },
    ];
  },
};

export default nextConfig;
