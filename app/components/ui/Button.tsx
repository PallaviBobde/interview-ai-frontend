"use client";

import Link from "next/link";
import clsx from "clsx";
import { ReactNode, ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "danger" | "link";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  href?: string;
  target?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  isLoading?: boolean;
  className?: string;
}

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-[#39b7fb] text-white hover:bg-[#1e9fe6] focus:ring-[#39b7fb]/40",

  secondary:
    "bg-[#39b7fb]/10 text-[#39b7fb] hover:bg-[#39b7fb]/20 focus:ring-[#39b7fb]/20",

  outline:
    "border border-[#39b7fb] text-[#39b7fb] hover:bg-gray-50 focus:ring-gray-200",
  
  link:
    "text-[#39b7fb] hover:bg-gray-50 focus:ring-gray-200",

  danger:
    "bg-red-600 text-white hover:bg-red-700 focus:ring-red-400",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2 text-sm",
  lg: "px-5 py-3 text-base",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  href,
  target,
  leftIcon,
  rightIcon,
  isLoading = false,
  disabled,
  className,
  ...props
}: ButtonProps) {
  const classes = clsx(
    baseStyles,
    variantStyles[variant],
    sizeStyles[size],
    className
  );

  const spinnerColor =
    variant === "primary" || variant === "danger"
      ? "border-white border-t-transparent"
      : "border-gray-400 border-t-transparent";

  const content = (
    <>
      {isLoading && (
        <span
          className={clsx(
            "h-4 w-4 animate-spin rounded-full border-2",
            spinnerColor
          )}
        />
      )}

      {!isLoading && leftIcon}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </>
  );

  if (href) {
    return (
      <Link href={href} target={target} className={classes}>
        {content}
      </Link>
    );
  }

  return (
    <button
      className={classes}
      disabled={disabled || isLoading}
      {...props}
    >
      {content}
    </button>
  );
}
