"use client";

import * as React from "react";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";

import { cn } from "../../lib/utils";
import { Input } from "./input";
import { Label } from "./label";

export type { DateRange };

export interface DateRangePickerProps {
  value?: DateRange;
  defaultValue?: DateRange;
  onChange?: (range: DateRange | undefined) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  numberOfMonths?: number;
  formatStr?: string;
}

function toInputValue(d?: Date): string {
  return d ? format(d, "yyyy-MM-dd") : "";
}

function fromInputValue(s: string): Date | undefined {
  if (!s) return undefined;
  return new Date(`${s}T00:00:00`);
}

export function DateRangePicker({
  value,
  defaultValue,
  onChange,
  className,
  disabled,
}: DateRangePickerProps) {
  const [internal, setInternal] = React.useState<DateRange | undefined>(defaultValue);
  const isControlled = value !== undefined;
  const range = isControlled ? value : internal;

  const id = React.useId();
  const fromId = `${id}-from`;
  const toId = `${id}-to`;

  const handleChange = (next: DateRange) => {
    const normalized: DateRange | undefined =
      next.from === undefined && next.to === undefined ? undefined : next;
    if (!isControlled) setInternal(normalized);
    onChange?.(normalized);
  };

  return (
    <div className={cn("grid grid-cols-2 gap-2", className)}>
      <div className="space-y-1">
        <Label htmlFor={fromId} className="text-xs text-muted-foreground">
          From
        </Label>
        <Input
          id={fromId}
          type="date"
          value={toInputValue(range?.from)}
          disabled={disabled}
          onChange={(e) =>
            handleChange({ from: fromInputValue(e.target.value), to: range?.to })
          }
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={toId} className="text-xs text-muted-foreground">
          To
        </Label>
        <Input
          id={toId}
          type="date"
          value={toInputValue(range?.to)}
          disabled={disabled}
          onChange={(e) =>
            handleChange({ from: range?.from, to: fromInputValue(e.target.value) })
          }
        />
      </div>
    </div>
  );
}
