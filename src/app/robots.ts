import type { MetadataRoute } from "next";
import { company } from "@/config/company";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/loja/admin", "/loja/proposta/", "/api/"],
    },
    sitemap: `${company.siteUrl}/sitemap.xml`,
  };
}
