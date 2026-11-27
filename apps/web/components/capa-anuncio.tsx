import { Apple, Grape, Leaf, Recycle, Scissors, Sprout, Wheat, type LucideIcon, type LucideProps } from "lucide-react";
import { cx } from "@/lib/cx";

const ICONES: Record<string, LucideIcon> = {
  cascas: Leaf,
  bagacos: Grape,
  "sementes-e-carocos": Sprout,
  "restos-de-poda": Scissors,
  "frutas-fora-do-padrao": Apple,
  "engacos-e-talos": Wheat,
  "palhadas-e-folhas": Wheat,
};

/** Ícone do tipo de resíduo (com um genérico para tipos sem ícone próprio). */
export function IconeDaCategoria({ slug, ...props }: { slug: string } & LucideProps) {
  const Icone = ICONES[slug] ?? Recycle;
  return <Icone aria-hidden {...props} />;
}

/** Culturas com foto ilustrativa em /public/culturas (fotos do Wikimedia Commons). */
const FOTOS_DE_CULTURA = new Set([
  "uva", "manga", "goiaba", "banana", "coco", "acerola",
  "melao", "melancia", "maracuja", "cebola", "cana-de-acucar",
]);

interface Props {
  foto?: { url: string } | null;
  categoria: { nome: string; slug: string };
  cultura?: { nome: string; slug: string };
  titulo: string;
  className?: string;
}

/** Foto principal do anúncio; sem foto, usa uma foto da cultura ou, em último caso, o ícone do tipo de resíduo. */
export function CapaAnuncio({ foto, categoria, cultura, titulo, className }: Props) {
  if (foto) {
    return (
      // As fotos vêm da API (pasta de uploads), por isso <img> simples em vez de next/image.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={foto.url} alt={`Foto de ${titulo}`} loading="lazy" className={cx("bg-areia-100 object-cover", className)} />
    );
  }
  if (cultura && FOTOS_DE_CULTURA.has(cultura.slug)) {
    return (
      <div className={cx("relative overflow-hidden bg-areia-100", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/culturas/${cultura.slug}.jpg`}
          alt={`${cultura.nome} — foto ilustrativa`}
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
        <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white">
          {categoria.nome}
        </span>
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={`${categoria.nome} — anúncio sem foto`}
      className={cx("flex flex-col items-center justify-center gap-2 bg-brand-50 text-brand-600", className)}
    >
      <IconeDaCategoria slug={categoria.slug} className="size-1/4 max-h-14 min-h-6" strokeWidth={1.5} />
      <span aria-hidden className="text-xs font-semibold text-brand-700">{categoria.nome}</span>
    </div>
  );
}
