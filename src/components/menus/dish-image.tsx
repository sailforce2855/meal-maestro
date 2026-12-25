import { cn } from "@/lib/utils";

const PLACEHOLDER = "/placeholder-image.webp";

interface DishImageProps {
  src?: string | null;
  className?: string;
}

/** Decorative: the title of the dish is always shown next to it. */
export function DishImage({ src, className }: DishImageProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src || PLACEHOLDER}
      alt=""
      loading="lazy"
      className={cn("shrink-0 rounded-md bg-muted object-cover", className)}
      onError={(event) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = PLACEHOLDER;
      }}
    />
  );
}
