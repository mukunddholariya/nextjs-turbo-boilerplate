import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps, ElementType } from "react";

import { cn } from "@workspace/ui/lib/utils";

const textVariants = cva("", {
  variants: {
    size: {
      sm: "text-sm",
      md: "text-base leading-7",
      lg: "text-lg leading-8",
    },
    tone: {
      default: "text-foreground",
      muted: "text-muted-foreground",
    },
  },
  defaultVariants: { size: "md", tone: "default" },
});

type TextProps = ComponentProps<"p"> &
  VariantProps<typeof textVariants> & { as?: ElementType };

export function Text({
  as: Component = "p",
  size,
  tone,
  className,
  ...props
}: TextProps) {
  return (
    <Component
      data-slot="text"
      className={cn(textVariants({ size, tone }), className)}
      {...props}
    />
  );
}
