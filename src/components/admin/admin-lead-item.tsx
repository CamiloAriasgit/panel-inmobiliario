"use client";

import Image from "next/image";
import { Copy, MoveUpRight } from "lucide-react";
import { ActionMenu, type ActionMenuItem } from "@/components/ui/action-menu";
import { CopyPhoneButton } from "./copy-phone-button";
import { CountryFlag } from "../ui/country-flag";

type LeadListItem = {
  id: string;
  name: string;
  phone: string;
  country_code: string;
  property_title: string;
  properties: { title: string; images: string[] | null } | null;
};

export function AdminLeadItem({ lead }: { lead: LeadListItem }) {
  const isPropertyDeleted = !lead.properties;
  // Si la propiedad sigue existiendo se muestra su título actual (puede
  // haberlo editado después); si no, el que tenía cuando llegó el contacto.
  const propertyTitle = lead.properties?.title ?? lead.property_title;
  const coverImage = lead.properties?.images?.[0] ?? "/placeholder-property.jpg";
  const message = `Hola ${lead.name}, te escribo por tu interés en la propiedad "${propertyTitle}".`;
  const whatsappHref = `https://wa.me/${lead.phone}?text=${encodeURIComponent(message)}`;

  const menuItems: ActionMenuItem[] = [
    {
      key: "copy",
      label: "Copiar teléfono",
      feedbackLabel: "Teléfono copiado",
      icon: Copy,
      onSelect: () => navigator.clipboard.writeText(lead.phone),
    },
  ];

  return (
    <div className="flex items-center gap-3 rounded-xl bg-gray-200/70 p-2 lg:bg-gray-200 lg:hover:bg-gray-100">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md bg-gray-100">
          <Image src={coverImage} alt="" fill className="object-cover" />
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium text-neutral-900">{lead.name}</p>
          <p className="line-clamp-1 text-sm text-neutral-500 sm:max-w-[220px]">
            {isPropertyDeleted ? `Eliminada · ${propertyTitle}` : propertyTitle}
          </p>
        </div>
      </div>

      {/* Desde sm: teléfono y copiar siempre visibles */}
      <div className="hidden gap-1 sm:flex">
        <div className="flex items-center gap-1.5 rounded-md bg-gray-300 px-2 lg:bg-gray-300/70">
          <CountryFlag iso={lead.country_code} />
          <p className="text-sm text-neutral-500">{lead.phone}</p>
        </div>
        <CopyPhoneButton phone={lead.phone} />
      </div>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contactar por WhatsApp"
        className="rounded-full bg-neutral-700 p-2 text-white hover:bg-neutral-800"
      >
        <MoveUpRight size={16} />
      </a>

      {/* Móvil: el resto de acciones va en el menú */}
      <ActionMenu
        title={lead.name}
        description={
          <span className="flex items-center gap-1.5">
            <CountryFlag iso={lead.country_code} />
            {lead.phone}
          </span>
        }
        items={menuItems}
        triggerLabel={`Más acciones de ${lead.name}`}
        triggerClassName="sm:hidden bg-gray-300/70 text-neutral-600 hover:bg-gray-300"
      />
    </div>
  );
}