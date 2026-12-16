// packages/ui/src/primitives/section-wrapper.tsx
import type { ComponentProps } from "react";

import { cn } from "@workspace/ui/lib/utils";

type SectionWrapperProps = ComponentProps<"section"> & {
  containerClassName?: string;
  fluid?: boolean;
};

export function SectionWrapper({
  children,
  className,
  containerClassName,
  fluid = false,
  ...props
}: SectionWrapperProps) {
  return (
    <section data-slot="section-wrapper" className={className} {...props}>
      <div
        className={cn(
          "mx-auto w-full px-4 sm:px-6 lg:px-8",
          !fluid && "max-w-7xl",
          containerClassName
        )}
      >
        {children}
      </div>
    </section>
  );
}
