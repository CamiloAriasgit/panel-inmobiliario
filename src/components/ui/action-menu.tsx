"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Check, EllipsisVertical, type LucideIcon } from "lucide-react";

export type ActionMenuItem = {
  key: string;
  label: string;
  icon: LucideIcon;
  // Con href la fila es un enlace; sin href es un botón que ejecuta onSelect.
  href?: string;
  external?: boolean;
  onSelect?: () => void | Promise<unknown>;
  // Si se indica, después de ejecutar onSelect la hoja se queda abierta un
  // instante mostrando este texto (ej. "Copiado") y luego se cierra.
  feedbackLabel?: string;
  variant?: "default" | "danger";
};

const DEFAULT_TRIGGER_STYLE = "bg-gray-300/70 text-neutral-700 hover:bg-gray-300";

const ROW_BASE =
  "flex w-full items-center gap-3 rounded-xl bg-white px-4 py-3.5 text-left text-sm transition active:bg-gray-100";

export function ActionMenu({
  title,
  description,
  items,
  triggerLabel = "Más acciones",
  triggerClassName = DEFAULT_TRIGGER_STYLE,
}: {
  title: string;
  description?: React.ReactNode;
  items: ActionMenuItem[];
  triggerLabel?: string;
  // Colores y visibilidad del botón (ej. "lg:hidden bg-..."). Reemplaza el
  // valor por defecto completo.
  triggerClassName?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [doneKey, setDoneKey] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const close = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setIsOpen(false);
    setDoneKey(null);
    triggerRef.current?.focus();
  }, []);

  // Limpia el temporizador si el componente se desmonta con la hoja abierta.
  useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  // Con la hoja abierta: Esc la cierra, el scroll de la página se bloquea y
  // el foco pasa a la hoja.
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    sheetRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, close]);

  async function handleSelect(item: ActionMenuItem) {
    try {
      await item.onSelect?.();

      if (item.feedbackLabel) {
        setDoneKey(item.key);
        closeTimer.current = setTimeout(close, 800);
        return;
      }
    } catch {
      // Si la acción falla no se muestra confirmación.
    }

    close();
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={triggerLabel}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${triggerClassName}`}
      >
        <EllipsisVertical size={16} />
      </button>

      {isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40"
            onClick={close}
          >
            <div
              ref={sheetRef}
              role="dialog"
              aria-modal="true"
              aria-label={title}
              tabIndex={-1}
              onClick={(event) => event.stopPropagation()}
              className="animate-sheet-up w-full max-w-md rounded-t-3xl bg-gray-200 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] outline-none sm:mb-4 sm:rounded-3xl"
            >
              <div
                aria-hidden="true"
                className="mx-auto mb-3 mt-1.5 h-1 w-9 rounded-full bg-gray-400/70 sm:hidden"
              />

              <div className="px-3 pb-3">
                <p className="truncate text-neutral-900">{title}</p>
                {description && (
                  <div className="mt-0.5 text-sm text-neutral-500">{description}</div>
                )}
              </div>

              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isDone = doneKey === item.key;
                  const isDanger = item.variant === "danger";
                  const className = `${ROW_BASE} ${
                    isDanger ? "mt-3 text-red-600" : "text-neutral-800"
                  }`;

                  const content = isDone ? (
                    <>
                      <Check size={18} className="text-green-600" />
                      {item.feedbackLabel}
                    </>
                  ) : (
                    <>
                      <Icon size={18} />
                      {item.label}
                    </>
                  );

                  if (item.href && item.external) {
                    return (
                      <a
                        key={item.key}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={close}
                        className={className}
                      >
                        {content}
                      </a>
                    );
                  }

                  if (item.href) {
                    return (
                      <Link key={item.key} href={item.href} onClick={close} className={className}>
                        {content}
                      </Link>
                    );
                  }

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleSelect(item)}
                      className={className}
                    >
                      {content}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}