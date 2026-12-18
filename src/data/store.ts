import type { StoreProduct } from "@/lib/store/catalog";

/** Atalhos de busca exibidos na loja. O termo é enviado como palavra-chave para o catálogo da Ingram. */
export const storeShortcuts = [
  { label: "Todos", query: "" },
  { label: "Notebooks", query: "notebook" },
  { label: "Monitores", query: "monitor" },
  { label: "Microsoft 365", query: "microsoft 365" },
  { label: "Switches", query: "switch" },
  { label: "Firewalls", query: "firewall" },
  { label: "Nobreaks", query: "nobreak" },
  { label: "Armazenamento", query: "ssd" },
  { label: "Impressoras", query: "impressora" },
];

/** Termo usado quando o visitante abre a loja sem buscar nada. Vazio = catálogo completo da Ingram. */
export const defaultStoreQuery = "";

/**
 * Produtos de demonstração, usados só em desenvolvimento ou com STORE_DEMO=true
 * enquanto as credenciais da Ingram não estão configuradas. Preços ilustrativos.
 */
export const demoProducts: StoreProduct[] = [
  { sku: "DEMO-001", name: "Notebook corporativo 14\" Core i5, 16 GB, SSD 512 GB", brand: "Marca exemplo", category: "Notebooks", price: 5899.9, stock: { status: "disponivel", label: "Em estoque" } },
  { sku: "DEMO-002", name: "Notebook 15,6\" Ryzen 7, 32 GB, SSD 1 TB", brand: "Marca exemplo", category: "Notebooks", price: 7499, stock: { status: "consulta", label: "Sob encomenda" } },
  { sku: "DEMO-003", name: "Monitor 24\" Full HD IPS com ajuste de altura", brand: "Marca exemplo", category: "Monitores", price: 1189.9, stock: { status: "disponivel", label: "Em estoque" } },
  { sku: "DEMO-004", name: "Monitor 27\" QHD USB-C", brand: "Marca exemplo", category: "Monitores", price: 2390, stock: { status: "disponivel", label: "Últimas 4 unidades" } },
  { sku: "DEMO-005", name: "Microsoft 365 Business Standard, assinatura anual por usuário", brand: "Microsoft", category: "Licenças", price: null, stock: { status: "consulta", label: "Licença digital" } },
  { sku: "DEMO-006", name: "Switch gerenciável 24 portas Gigabit PoE+", brand: "Marca exemplo", category: "Redes", price: 3650, stock: { status: "disponivel", label: "Em estoque" } },
  { sku: "DEMO-007", name: "Firewall UTM para até 50 usuários", brand: "Marca exemplo", category: "Segurança", price: null, stock: { status: "consulta", label: "Sob encomenda" } },
  { sku: "DEMO-008", name: "Nobreak 3 kVA senoidal para rack", brand: "Marca exemplo", category: "Energia", price: 4890, stock: { status: "disponivel", label: "Em estoque" } },
  { sku: "DEMO-009", name: "SSD NVMe 1 TB", brand: "Marca exemplo", category: "Armazenamento", price: 549.9, stock: { status: "disponivel", label: "Em estoque" } },
  { sku: "DEMO-010", name: "Impressora multifuncional laser monocromática", brand: "Marca exemplo", category: "Impressão", price: 1990, stock: { status: "consulta", label: "Sob encomenda" } },
];
