"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  Users,
  Menu,
  X,
  UserCog,
  UserCheck,
  LogOut,
} from "lucide-react";
import { CoapsiLogo } from "@/components/coapsi-logo";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/modules/auth/actions";

export interface ShellUser {
  fullName: string;
  licenseNumber: string | null;
  role: "PSYCHOLOGIST" | "ADMIN";
}

interface AppShellProps {
  user: ShellUser;
  children: React.ReactNode;
}

const navItems = [
  {
    href: "/",
    label: "Historia Clínica",
    icon: FileText,
    badge: "HC",
  },
  {
    href: "/pacientes",
    label: "Pacientes",
    icon: Users,
    badge: "ABM",
  },
  {
    href: "/cuenta",
    label: "Mi Cuenta",
    icon: UserCog,
    badge: "Seguridad",
  },
];

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Franja superior institucional COAPsi */}
      <div className="h-1.5 w-full grid grid-cols-4 shrink-0">
        <span className="bg-[var(--coapsi-purple)]" />
        <span className="bg-[var(--coapsi-green)]" />
        <span className="bg-[var(--coapsi-orange)]" />
        <span className="bg-[var(--coapsi-red)]" />
      </div>

      {/* Header móvil / tablet */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <CoapsiLogo size={34} />
          <div>
            <span className="font-bold text-lg tracking-tight text-[var(--coapsi-navy)]">
              COAPsi
            </span>
            <span className="block text-[11px] text-slate-500 leading-none">
              Historias Clínicas
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
          aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      <div className="flex-1 flex relative">
        {/* Overlay móvil */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Sidebar desktop + drawer móvil */}
        <aside
          className={cn(
            "fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ease-out",
            mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          )}
        >
          <div>
            {/* Marca en desktop */}
            <div className="hidden lg:flex items-center gap-3 px-5 py-5 border-b border-slate-100">
              <CoapsiLogo size={40} />
              <div>
                <div className="font-bold text-xl tracking-tight text-[var(--coapsi-navy)] leading-tight">
                  COAPsi
                </div>
                <div className="text-xs text-slate-500">Gestión Clínica</div>
              </div>
            </div>

            {/* Navegación */}
            <nav className="p-3 space-y-1 mt-2 lg:mt-0">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors",
                      isActive
                        ? "bg-[var(--coapsi-navy)] text-white shadow-xs"
                        : "text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] px-2 py-0.5 rounded-full font-semibold",
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {item.badge}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Usuario autenticado + Cerrar sesión */}
          <div className="p-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center gap-3 px-1">
              <div className="w-9 h-9 rounded-full bg-[var(--coapsi-navy)] text-white flex items-center justify-center text-xs font-bold shrink-0">
                {getInitials(user.fullName)}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-800 truncate flex items-center gap-1">
                  {user.fullName}
                  <UserCheck className="w-3.5 h-3.5 text-[var(--coapsi-green)] shrink-0" />
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {user.licenseNumber ?? "Sin matrícula"} ·{" "}
                  {user.role === "ADMIN" ? "Admin" : "Psicólogo"}
                </div>
              </div>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Cerrar sesión
              </button>
            </form>
          </div>
        </aside>

        {/* Contenido principal */}
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
