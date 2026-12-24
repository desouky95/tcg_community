"use client";

import * as Primitive from "@radix-ui/react-toggle-group";
import type { ComponentPropsWithoutRef, ElementRef } from "react";
import { forwardRef } from "react";
import { cn } from "../../../lib/cn";

// Selected is a solid inverse fill (navy on light, paper on dark), well past 3:1 against any group surface.
const Item = forwardRef<ElementRef<typeof Primitive.Item>, ComponentPropsWithoutRef<typeof Primitive.Item>>(({ className, ...props }, ref) => (
  <Primitive.Item ref={ref} className={cn("focus-ring inline-flex min-h-9 items-center justify-center rounded-sm px-3 text-sm font-bold text-wax-muted data-[state=on]:bg-primary-500 data-[state=on]:text-background dark:data-[state=on]:bg-foreground disabled:pointer-events-none disabled:opacity-50", className)} {...props} />
));
Item.displayName = "ToggleGroupItem";
export const ToggleGroup = { Root: Primitive.Root, Item };
