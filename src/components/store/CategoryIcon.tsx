import { createElement } from "react";
import { Gamepad2, HardDrive, Headphones, KeyRound, Laptop, LayoutGrid, Monitor, Network, Package, Printer, ShieldCheck, Smartphone, Zap } from "lucide-react";

const categoryIcons: [RegExp, typeof Laptop][] = [
  // Antes de "switch" e "celular": Nintendo Switch não é switch de rede, e a Ingram cadastra headset como acessório de celular.
  [/headset|fone de ouvido|lucidsound/i, Headphones],
  [/nintendo|xbox|playstation|ps5|joy-?con|power ?a\b|acess[oó]rios para games/i, Gamepad2],
  [/notebook|laptop|note /i, Laptop],
  [/tablet|smartphone|celular/i, Smartphone],
  [/monitor|display|tv/i, Monitor],
  [/impressora|printer|toner|cartucho/i, Printer],
  [/switch|roteador|router|rede|wireless|access point/i, Network],
  [/firewall|seguran|antiv/i, ShieldCheck],
  [/nobreak|ups|energia|estabilizador/i, Zap],
  [/ssd|hd |disco|storage|armazen|mem[oó]ria/i, HardDrive],
  [/licen|software|microsoft|assinatura/i, KeyRound],
  [/^todos$/i, LayoutGrid],
];

export function iconForCategory(text: string) {
  return categoryIcons.find(([pattern]) => pattern.test(text))?.[1] ?? Package;
}

export function CategoryIcon({ category, size = 56 }: { category: string; size?: number }) {
  return createElement(iconForCategory(category), { "aria-hidden": true, className: "text-blue-700/50", size, strokeWidth: 1.4 });
}
