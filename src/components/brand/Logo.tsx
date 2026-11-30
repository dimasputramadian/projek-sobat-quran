import type { SVGProps } from "react";

export function SobatQuranLogo({
  className = "h-8 w-8",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo Sobat Quran"
      {...props}
    >
      <rect width="64" height="64" rx="16" fill="#047857" />
      <path
        d="M16 22C16 19.7909 17.7909 18 20 18H29C30.6569 18 32 19.3431 32 21V46C32 44.3431 30.6569 43 29 43H20C17.7909 43 16 41.2091 16 39V22Z"
        fill="#A7F3D0"
      />
      <path
        d="M48 22C48 19.7909 46.2091 18 44 18H35C33.3431 18 32 19.3431 32 21V46C32 44.3431 33.3431 43 35 43H44C46.2091 43 48 41.2091 48 39V22Z"
        fill="#ECFDF5"
      />
      <circle cx="45" cy="17" r="6" fill="#F59E0B" />
      <path
        d="M46.5 13.5C44.5 13.5 43 15.1 43 17C43 18.9 44.5 20.5 46.5 20.5C45.2 20.5 44.2 19 44.2 17C44.2 15 45.2 13.5 46.5 13.5Z"
        fill="#047857"
      />
    </svg>
  );
}
