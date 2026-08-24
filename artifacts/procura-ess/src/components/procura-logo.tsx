import type { ImgHTMLAttributes } from "react";

type LogoVariant = "primary" | "inverse" | "black";

interface ProcuraLogoProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> {
  variant?: LogoVariant;
  compact?: boolean;
  alt?: string;
}

const assetPath = (path: string) => `${import.meta.env.BASE_URL}brand/${path}`;

const lockups: Record<LogoVariant, string> = {
  primary: "svg/outlined/procuraess-lockup-primary-outlined.svg",
  inverse: "svg/outlined/procuraess-lockup-inverse-outlined.svg",
  black: "svg/outlined/procuraess-lockup-black-outlined.svg",
};

const marks: Record<LogoVariant, string> = {
  primary: "svg/outlined/procuraess-mark-primary-outlined.svg",
  inverse: "svg/outlined/procuraess-mark-white-on-navy-outlined.svg",
  black: "svg/outlined/procuraess-mark-black-outlined.svg",
};

export function ProcuraLogo({
  variant = "primary",
  compact = false,
  alt = "PROCURA-ESS",
  ...props
}: ProcuraLogoProps) {
  return (
    <img
      {...props}
      src={assetPath(compact ? marks[variant] : lockups[variant])}
      alt={alt}
      decoding="async"
    />
  );
}