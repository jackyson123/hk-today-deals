import { categoryMeta } from '@/lib/categories';

export function ProductThumb({
  category,
  size = 42,
  className = '',
}: {
  category: string;
  size?: number;
  className?: string;
}) {
  const meta = categoryMeta(category);
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-xl ring-1 ring-black/[0.04] ${className}`}
      style={{
        width: size,
        height: size,
        backgroundImage: `linear-gradient(145deg, ${meta.from}, ${meta.to})`,
        fontSize: Math.round(size * 0.46),
      }}
    >
      {meta.emoji}
    </span>
  );
}
