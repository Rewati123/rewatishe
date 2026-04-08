"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

/* =======================
   Variants
======================= */
const selectTriggerVariants = cva(
  "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm " +
    "ring-offset-background placeholder:text-muted-foreground " +
    "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 " +
    "disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      size: {
        default: "h-10",
        sm: "h-9",
        lg: "h-11",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
);

/* =======================
   Root
======================= */
const SelectField = SelectPrimitive.Root;

/* =======================
   Trigger
======================= */
const SelectFieldTrigger = React.forwardRef(
  ({ className, size, children, ...props }, ref) => (
    <SelectPrimitive.Trigger
      ref={ref}
      className={cn(selectTriggerVariants({ size, className }))}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon>
        <ChevronDown className="h-4 w-4 opacity-50" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
);

SelectFieldTrigger.displayName = "SelectFieldTrigger";

/* =======================
   Content
======================= */
const SelectFieldContent = React.forwardRef(
  ({ className, children, ...props }, ref) => (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={ref}
        className={cn(
          "relative z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md",
          className
        )}
        {...props}
      >
        <SelectPrimitive.Viewport className="p-1">
          {children}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
);

SelectFieldContent.displayName = "SelectFieldContent";

/* =======================
   Item (NO EMPTY STRING)
======================= */
const SelectFieldItem = React.forwardRef(
  ({ className, children, value, ...props }, ref) => {
    if (value === "") {
      throw new Error(
        "<SelectFieldItem /> value must not be an empty string."
      );
    }

    return (
      <SelectPrimitive.Item
        ref={ref}
        value={value}
        className={cn(
          "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none " +
            "focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
          className
        )}
        {...props}
      >
        <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
          <SelectPrimitive.ItemIndicator>
            <Check className="h-4 w-4" />
          </SelectPrimitive.ItemIndicator>
        </span>
        <SelectPrimitive.ItemText>
          {children}
        </SelectPrimitive.ItemText>
      </SelectPrimitive.Item>
    );
  }
);

SelectFieldItem.displayName = "SelectFieldItem";

/* =======================
   Value
======================= */
const SelectFieldValue = SelectPrimitive.Value;

/* =======================
   Exports
======================= */
export {
  SelectField,
  SelectFieldTrigger,
  SelectFieldContent,
  SelectFieldItem,
  SelectFieldValue,
};
