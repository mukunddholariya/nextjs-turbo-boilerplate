import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps, ElementType } from "react";

import { cn } from "@workspace/ui/lib/utils";

const boxVariants = cva("", {
  variants: {
    display: {
      block: "block",
      flex: "flex",
      inlineFlex: "inline-flex",
      grid: "grid",
    },
    direction: { row: "flex-row", col: "flex-col" },
    align: {
      start: "items-start",
      center: "items-center",
      end: "items-end",
      stretch: "items-stretch",
    },
    justify: {
      start: "justify-start",
      center: "justify-center",
      end: "justify-end",
      between: "justify-between",
    },
    gap: {
      none: "gap-0",
      xs: "gap-1",
      sm: "gap-2",
      md: "gap-4",
      lg: "gap-6",
      xl: "gap-8",
    },
    padding: {
      none: "p-0",
      xs: "p-1",
      sm: "p-2",
      md: "p-4",
      lg: "p-6",
      xl: "p-8",
    },
    wrap: { true: "flex-wrap" },
  },
});

type BoxProps = ComponentProps<"div"> &
  VariantProps<typeof boxVariants> & { as?: ElementType };

export function Box({
  as: Component = "div",
  className,
  display,
  direction,
  align,
  justify,
  gap,
  padding,
  wrap,
  ...props
}: BoxProps) {
  return (
    <Component
      data-slot="box"
      className={cn(
        boxVariants({ display, direction, align, justify, gap, padding, wrap }),
        className
      )}
      {...props}
    />
  );
}
