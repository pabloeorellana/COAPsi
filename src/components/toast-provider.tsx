"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastVariant = "success" | "error";

interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
}

interface ToastContextValue {
  success: (message: string) => void;
  error: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (variant: ToastVariant, message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, variant, message }]);
      const duration = variant === "success" ? 4000 : 6000;
      setTimeout(() => {
        dismiss(id);
      }, duration);
    },
    [dismiss]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      success: (msg) => pushToast("success", msg),
      error: (msg) => pushToast("error", msg),
    }),
    [pushToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Contenedor global arriba centrado, debajo de la barra fija de COAPsi */}
      <div
        aria-live="polite"
        className="fixed top-[4.5rem] left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-2rem)] max-w-md flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl shadow-lg border bg-white text-sm font-medium transition-all",
              t.variant === "success"
                ? "border-[var(--coapsi-green)] text-emerald-950"
                : "border-[var(--coapsi-red)] text-red-950"
            )}
          >
            {t.variant === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--coapsi-green)] shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-[var(--coapsi-red)] shrink-0 mt-0.5" />
            )}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="p-0.5 rounded text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
              aria-label="Cerrar notificación"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast debe usarse dentro de ToastProvider.");
  }
  return ctx;
}
