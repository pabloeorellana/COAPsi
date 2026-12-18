import React from "react";

interface CoapsiLogoProps {
  className?: string;
  size?: number;
}

/**
 * Isotipo vectorial de COAPsi basado en su imagen institucional:
 * cuatro cintas entrelazadas (púrpura, verde, naranja, rojo) dentro de un anillo violeta.
 */
export function CoapsiLogo({ className = "", size = 40 }: CoapsiLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo COAPsi"
    >
      {/* Anillo exterior violeta */}
      <circle
        cx="50"
        cy="50"
        r="44"
        stroke="#732089"
        strokeWidth="4.5"
        strokeOpacity="0.92"
      />
      {/* Cinta superior-izquierda (Púrpura / Magenta) */}
      <path
        d="M45 22 L56 22 L38 50 L27 42 Z"
        fill="#8E2D73"
      />
      {/* Cinta superior-derecha (Verde) */}
      <path
        d="M54 22 L76 42 L68 51 L46 31 Z"
        fill="#78A642"
      />
      {/* Cinta inferior-izquierda (Naranja) */}
      <path
        d="M27 42 L54 67 L46 76 L24 54 Z"
        fill="#E8924F"
      />
      {/* Cinta inferior-derecha (Rojo Coral) */}
      <path
        d="M68 51 L76 58 L54 78 L45 76 L62 47 Z"
        fill="#DC3D2D"
      />
    </svg>
  );
}
