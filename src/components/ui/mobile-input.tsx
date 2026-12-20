"use client";

import { forwardRef } from "react";
import { sanitizeMobileInput } from "@/lib/phone";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: string;
  onValueChange: (digits: string) => void;
  invalid?: boolean;
};

/**
 * A 10-digit Indian mobile field with a fixed "+91". Letters, symbols and an
 * 11th digit can't be typed; a pasted "+91 98765 43210" becomes 9876543210.
 */
export const MobileInput = forwardRef<HTMLInputElement, Props>(function MobileInput(
  { value, onValueChange, invalid, className, ...rest },
  ref,
) {
  return (
    <span className={`mobile-input${invalid ? " is-invalid" : ""}`}>
      <span className="mobile-prefix" aria-hidden="true">+91</span>
      <input
        {...rest}
        ref={ref}
        className={`input${className ? ` ${className}` : ""}`}
        type="tel"
        inputMode="numeric"
        value={value}
        onChange={(e) => onValueChange(sanitizeMobileInput(e.target.value))}
        aria-invalid={invalid || undefined}
      />
    </span>
  );
});
