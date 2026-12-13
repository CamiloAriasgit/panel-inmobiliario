"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { brandConfig } from "@/lib/config/brand.config";
import Link from "next/link";
import { User, ArrowUpRight, Headset } from "lucide-react";
import { getSupportWhatsappUrl } from "@/lib/config/support";

function FloatingInput({
  id,
  label,
  type,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        type={type}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        placeholder=" "
        className="peer w-full rounded-xl border border-white/40 bg-white/40 px-3.5 pb-1.5 pt-5 text-sm text-gray-900 backdrop-blur-md transition focus:border-white/70 focus:bg-white/60 focus:outline-none"
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute left-3.5 top-1.5 text-[11px] text-gray-600 transition-all duration-150
          peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm
          peer-focus:top-1.5 peer-focus:text-[11px]
          peer-autofill:top-1.5 peer-autofill:text-[11px]"
      >
        {label}
      </label>
    </div>
  );
}

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const supabase = createClient();

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError("Correo o contraseña incorrectos.");
        return;
      }

      router.push("/admin");
      router.refresh();
    });
  }

  return (
    <main className="flex h-svh w-full overflow-hidden bg-gray-200 p-4 md:justify-center">
      <div className="relative h-full w-full overflow-hidden rounded-3xl bg-gradient-to-br from-[#3a8eba] via-[#65aece] to-[#9cd1e3]">
        <div className="absolute inset-x-3 top-3 z-10 flex justify-end">
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-full border border-white/40 bg-white/30 py-2 pl-3.5 pr-3 text-xs font-medium text-gray-900 shadow-sm backdrop-blur-md transition hover:bg-white/50"
          >
            Ver mi portal
            <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl border border-white/40 bg-white/30 p-6 shadow-lg backdrop-blur-xl sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[var(--color-primary)]/30 via-[var(--color-primary)]/60 to-[var(--color-primary)] text-white shadow-inner shadow-[var(--color-primary)]">
                <User size={16} />
              </div>
              <div className="min-w-0">
                <h1 className="truncate font-semibold leading-tight text-gray-900">
                  {brandConfig.name}
                </h1>
                <span className="mt-0.5 inline-block rounded-full border border-white/40 bg-white/40 px-2 py-0.5 text-[11px] font-medium text-[var(--color-primary)] backdrop-blur-sm">
                  Admin
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <FloatingInput
                id="email"
                label="Correo"
                type="email"
                value={email}
                onChange={setEmail}
                autoComplete="email"
              />
              <FloatingInput
                id="password"
                label="Contraseña"
                type="password"
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
              />

              {error && <p className="text-sm text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={isPending}
                className="w-full rounded-xl bg-neutral-800 py-2.5 text-sm font-medium text-white transition-opacity disabled:opacity-60"
              >
                {isPending ? "Ingresando..." : "Ingresar"}
              </button>
            </form>
          </div>
        </div>

        <a
          href={getSupportWhatsappUrl(
            `Hola, no puedo ingresar al panel de ${brandConfig.name}.`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute inset-x-3 bottom-3 z-10 flex items-center gap-3 rounded-2xl border border-white/40 bg-white/30 p-3 text-gray-900 shadow-sm backdrop-blur-md transition hover:bg-white/50"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/40 text-gray-900">
            <Headset size={16} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">¿Problemas para ingresar?</span>
            <span className="block text-xs text-gray-700">Escríbenos por WhatsApp</span>
          </span>
          <ArrowUpRight size={16} className="shrink-0 text-gray-700" />
        </a>
      </div>
    </main>
  );
}