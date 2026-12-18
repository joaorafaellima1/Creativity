import Image from "next/image";
import Link from "next/link";

type LogoProps = {
  className?: string;
  priority?: boolean;
  tone?: "dark" | "light";
};

const logos = {
  dark: { src: "/brand/creativity-logo-sem-tagline.png", width: 520, height: 145 },
  light: { src: "/brand/creativity-logo-official-sem-tagline.png", width: 629, height: 165 },
} as const;

export function Logo({ className = "", priority = false, tone = "dark" }: LogoProps) {
  const logo = logos[tone];
  return (
    <Link
      className={`inline-flex shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${className}`}
      href="/"
      aria-label="Página inicial da Creativity"
    >
      <Image
        src={logo.src}
        alt="Creativity Tecnologia"
        width={logo.width}
        height={logo.height}
        loading={priority ? "eager" : "lazy"}
        sizes="(min-width: 640px) 153px, 137px"
        className="h-9 w-auto object-contain sm:h-10"
      />
    </Link>
  );
}
