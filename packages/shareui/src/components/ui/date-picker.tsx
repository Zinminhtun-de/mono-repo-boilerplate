"use client";

import * as React from "react";
import { format } from "date-fns";

import { cn } from "../../lib/utils";
import { Input } from "./input";

export interface DatePickerProps {
  value?: Date;
  defaultValue?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  formatStr?: string;
}

function toInputValue(d?: Date): string {
  return d ? format(d, "yyyy-MM-dd") : "";
}

function fromInputValue(s: string): Date | undefined {
  if (!s) return undefined;
  return new Date(`${s}T00:00:00`);
}

export function DatePicker({
  value,
  defaultValue,
  onChange,
  className,
  disabled,
}: DatePickerProps) {
  const [internal, setInternal] = React.useState<Date | undefined>(defaultValue);
  const isControlled = value !== undefined;
  const date = isControlled ? value : internal;

  const handleChange = (next: Date | undefined) => {
    if (!isControlled) setInternal(next);
    onChange?.(next);
  };

  return (
    <Input
      type="date"
      value={toInputValue(date)}
      disabled={disabled}
      onChange={(e) => handleChange(fromInputValue(e.target.value))}
      className={cn(className)}
    />
  );
}
