"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { Archive, ExternalLink, Eye, Globe, Pencil, Trash2 } from "lucide-react";
import { formatPrice } from "@/lib/utils/format";
import { deleteProperty, setPropertyStatus } from "@/lib/actions/properties";
import { ActionMenu, type ActionMenuItem } from "@/components/ui/action-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PropertyStatusBadge } from "./property-status-badge";
import type { Tables } from "@/types/database.types";

type PropertyListItem = Pick<
  Tables<"properties">,
  "id" | "title" | "slug" | "price" | "listing_type" | "status" | "click_count" | "images"
>;

// Botón de ícono de la barra de desktop: son los mismos ítems del menú.
function IconAction({ action }: { action: ActionMenuItem }) {
  const Icon = action.icon;
  const className = `flex h-8 w-8 items-center justify-center rounded-full text-white transition ${
    action.variant === "danger" ? "hover:bg-red-500/80" : "hover:bg-white/15"
  }`;

  if (action.href && action.external) {
    return (
      <a
        href={action.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={action.label}
        title={action.label}
        className={className}
      >
        <Icon size={16} />
      </a>
    );
  }

  if (action.href) {
    return (
      <Link href={action.href} aria-label={action.label} title={action.label} className={className}>
        <Icon size={16} />
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => action.onSelect?.()}
      aria-label={action.label}
      title={action.label}
      className={className}
    >
      <Icon size={16} />
    </button>
  );
}

export function AdminPropertyItem({ property }: { property: PropertyListItem }) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const coverImage = property.images?.[0] ?? "/placeholder-property.jpg";
  const isPublished = property.status === "published";
  const editHref = `/admin/propiedades/${property.id}`;

  function toggleStatus() {
    setError(null);
    startTransition(async () => {
      const result = await setPropertyStatus(
        property.id,
        isPublished ? "archived" : "published"
      );
      if (!result.success) setError(result.error ?? "No se pudo cambiar el estado.");
    });
  }

  function confirmDelete() {
    setError(null);
    startTransition(async () => {
      const result = await deleteProperty(property.id);
      if (!result.success) {
        setError(result.error ?? "No se pudo eliminar la propiedad.");
        return;
      }
      setIsConfirmOpen(false);
    });
  }

  // Una sola lista de acciones: en móvil/tablet va al menú, en desktop a la barra.
  const actions: ActionMenuItem[] = [
    { key: "edit", label: "Editar", icon: Pencil, href: editHref },
  ];

  if (isPublished) {
    actions.push({
      key: "view",
      label: "Ver en mi portal",
      icon: ExternalLink,
      href: `/propiedades/${property.slug}`,
      external: true,
    });
  }

  actions.push(
    isPublished
      ? { key: "status", label: "Archivar", icon: Archive, onSelect: toggleStatus }
      : { key: "status", label: "Publicar", icon: Globe, onSelect: toggleStatus },
    {
      key: "delete",
      label: "Eliminar",
      icon: Trash2,
      variant: "danger",
      onSelect: () => setIsConfirmOpen(true),
    }
  );

  return (
    <>
      <article
        className={`group relative aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-200 lg:aspect-[16/10] ${
          isPending ? "pointer-events-none opacity-60" : ""
        }`}
      >
        <Image
          src={coverImage}
          alt=""
          fill
          sizes="(min-width: 1536px) 25vw, (min-width: 1024px) 40vw, 50vw"
          className="object-cover transition duration-300 group-hover:scale-[1.03]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-neutral-700/75 via-black/15 to-transparent"
        />

        {/* Toda la card abre la edición. Va por debajo (z-10) de todo lo que
            es interactivo o decorativo encima (z-20). */}
        <Link
          href={editHref}
          aria-label={`Editar ${property.title}`}
          className="absolute inset-0 z-10"
        />

        <div className="pointer-events-none absolute left-2 top-2 z-20">
          <PropertyStatusBadge status={property.status} />
        </div>

        <div className="absolute right-2 top-2 z-20">
          <ActionMenu
            title={property.title}
            description={formatPrice(property.price)}
            items={actions}
            triggerLabel={`Más acciones de ${property.title}`}
            triggerClassName="lg:hidden bg-neutral-950/50 text-white backdrop-blur-md hover:bg-neutral-950/65"
          />

          <div className="hidden items-center gap-0.5 rounded-full bg-neutral-950/50 p-1 backdrop-blur-md lg:flex">
            {actions.map((action) => (
              <IconAction key={action.key} action={action} />
            ))}
          </div>
        </div>

        {error && !isConfirmOpen && (
          <button
            type="button"
            role="alert"
            onClick={() => setError(null)}
            className="absolute inset-x-2 top-12 z-30 rounded-lg bg-red-600 px-2.5 py-1.5 text-left text-xs text-white"
          >
            {error}
          </button>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-3 text-white">
          <p className="line-clamp-2 text-sm font-medium lg:line-clamp-1 lg:text-base">
            {property.title}
          </p>
          <p className="text-base font-semibold lg:text-lg">{formatPrice(property.price)}</p>
          <div className="mt-1 flex items-center gap-2 text-xs text-white/75">
            <span className="capitalize">{property.listing_type}</span>
            <span className="flex items-center gap-1">
              <Eye size={12} />
              {property.click_count}
            </span>
          </div>
        </div>
      </article>

      <ConfirmDialog
        open={isConfirmOpen}
        title={`¿Eliminar «${property.title}»?`}
        description="Se quita del portal y no se puede deshacer. Los contactos que ya recibió se conservan. Si solo quieres sacarla del portal, archívala."
        confirmLabel="Eliminar"
        pendingLabel="Eliminando..."
        danger
        pending={isPending}
        error={error}
        onConfirm={confirmDelete}
        onCancel={() => {
          setIsConfirmOpen(false);
          setError(null);
        }}
      />
    </>
  );
}