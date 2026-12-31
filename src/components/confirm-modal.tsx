"use client";

import React, { useEffect } from "react";
import { AlertTriangle, ShieldCheck, X } from "lucide-react";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "navy" | "danger";
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  variant = "navy",
  isPending = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isPending, onCancel]);

  if (!open) return null;

  const isDanger = variant === "danger";

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div
          className={`px-5 py-4 text-white flex items-center justify-between ${
            isDanger ? "bg-[var(--coapsi-red)]" : "bg-[var(--coapsi-navy)]"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {isDanger ? (
              <AlertTriangle className="w-5 h-5 shrink-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 shrink-0" />
            )}
            <h3
              id="confirm-modal-title"
              className="text-base font-bold truncate"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            disabled={isPending}
            onClick={onCancel}
            className="p-1 rounded-lg hover:bg-white/15 disabled:opacity-50 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="text-sm text-slate-700 leading-relaxed">
            {description}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isPending}
              onClick={onCancel}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={onConfirm}
              className={`px-4 py-2 rounded-lg text-white text-sm font-semibold disabled:opacity-60 cursor-pointer ${
                isDanger
                  ? "bg-[var(--coapsi-red)] hover:bg-[#c53324]"
                  : "bg-[var(--coapsi-navy)] hover:bg-[#0e3e60]"
              }`}
            >
              {isPending ? "Procesando..." : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
