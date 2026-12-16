// packages/ui/src/primitives/heading.tsx
import type { ComponentProps } from "react";

import { cn } from "@workspace/ui/lib/utils";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

const headingStyles = {
  1: "text-4xl font-bold tracking-tight md:text-5xl",
  2: "text-3xl font-bold tracking-tight",
  3: "text-2xl font-semibold",
  4: "text-xl font-semibold",
  5: "text-lg font-medium",
  6: "text-base font-medium",
} as const satisfies Record<Level, string>;

type HeadingProps = ComponentProps<"h1"> & {
  level?: Level;
  size?: Level;
};

export function Heading({
  level = 2,
  size,
  className,
  ...props
}: HeadingProps) {
  const Tag = `h${level}` as const;

  return (
    <Tag
      data-slot="heading"
      className={cn(headingStyles[size ?? level], className)}
      {...props}
    />
  );
}
