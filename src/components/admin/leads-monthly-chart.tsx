"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { formatPrice } from "@/lib/utils/format";
import type { LeadSegment, MonthlyBreakdown } from "@/lib/utils/lead-stats";

// Tonos del color primario por posición: el más fuerte abajo (la propiedad
// con más leads del mes) y cada vez más claro hacia arriba.
const SEGMENT_TONES = [
  "bg-[var(--color-primary)]",
  "bg-[var(--color-primary)]/75",
  "bg-[var(--color-primary)]/55",
  "bg-[var(--color-primary)]/40",
  "bg-[var(--color-primary)]/30",
];
const OTHERS_TONE = "bg-[var(--color-primary)]/20";

type ActiveSegment = { monthKey: string; segmentId: string };

function leadsLabel(count: number) {
  return `${count} ${count === 1 ? "lead" : "leads"}`;
}

function SegmentDetail({
  segment,
  longLabel,
}: {
  segment: LeadSegment;
  longLabel: string;
}) {
  return (
    <div className="flex items-center gap-3">
      {segment.kind !== "others" && (
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-100">
          <Image
            src={segment.image ?? "/placeholder-property.jpg"}
            alt=""
            fill
            sizes="48px"
            className="object-cover"
          />
        </div>
      )}

      <div className="min-w-0">
        <p className="line-clamp-1 text-sm text-neutral-900">{segment.title}</p>
        <p className="text-xs text-neutral-500">
          {leadsLabel(segment.monthCount)} en {longLabel}
          {segment.kind === "property" && segment.totalCount !== null
            ? ` · ${segment.totalCount} en total`
            : ""}
        </p>
        {segment.kind === "property" && segment.price !== null && (
          <p className="text-xs text-neutral-500">
            {formatPrice(segment.price)}
            {segment.listingType === "renta" ? "/mes" : ""} ·{" "}
            {segment.listingType === "venta" ? "Venta" : "Renta"}
          </p>
        )}
        {segment.kind === "deleted" && (
          <p className="text-xs text-neutral-400">Sus leads se conservan.</p>
        )}
      </div>
    </div>
  );
}

export function LeadsMonthlyChart({
  months,
  fill = false,
}: {
  months: MonthlyBreakdown[];
  fill?: boolean;
}) {
  const [active, setActive] = useState<ActiveSegment | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // En móvil el detalle se cierra al tocar fuera de la gráfica.
  useEffect(() => {
    if (!active) return;

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setActive(null);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [active]);

  const maxCount = Math.max(...months.map((month) => month.count), 1);
  const totalLeads = months.reduce((sum, month) => sum + month.count, 0);

  const activeMonth = months.find((month) => month.key === active?.monthKey);
  const activeSegment = activeMonth?.segments.find(
    (segment) => segment.id === active?.segmentId
  );

  return (
    <div
      ref={containerRef}
      className={`rounded-3xl lg:bg-gray-200 lg:p-5 ${fill ? "flex min-h-100 flex-1 flex-col" : ""}`}
    >
      <h2 className="mb-4 text-neutral-900">Leads por mes</h2>

      <div className={`flex min-h-100 items-stretch gap-3 ${fill ? "flex-1" : ""}`}>
        {months.map((month, monthIndex) => {
          const isCurrent = monthIndex === months.length - 1;
          const heightPercent = Math.max((month.count / maxCount) * 100, 6);
          // El globo se abre hacia el centro de la gráfica para no salirse.
          const tooltipOnRight = monthIndex < months.length / 2;

          return (
            <div key={month.key} className="flex min-h-0 flex-1 flex-col items-center gap-1.5">
              <span className="text-xs text-neutral-500">{month.count}</span>

              <div
                className={`flex w-full items-end ${
                  fill ? "h-full min-h-[220px] md:min-h-[64px]" : "h-50 md:h-24"
                }`}
              >
                {month.count === 0 ? (
                  <div className="h-0.5 w-full rounded-full bg-[var(--color-primary)]/20" />
                ) : (
                  // La primera propiedad del arreglo (la de más leads) queda
                  // abajo gracias a flex-col-reverse.
                  <div
                    className="flex w-full flex-col-reverse gap-0.5"
                    style={{ height: `${heightPercent}%` }}
                  >
                    {month.segments.map((segment, segmentIndex) => {
                      const isActive =
                        active?.monthKey === month.key && active?.segmentId === segment.id;
                      const tone =
                        segment.kind === "others"
                          ? OTHERS_TONE
                          : SEGMENT_TONES[Math.min(segmentIndex, SEGMENT_TONES.length - 1)];
                      const select = () =>
                        setActive({ monthKey: month.key, segmentId: segment.id });

                      return (
                        // El alto sale del número de leads; minHeight evita que
                        // un segmento pequeño sea imposible de tocar. El resto
                        // reparte el espacio sobrante, así que la barra no
                        // cambia de alto total.
                        <div
                          key={segment.id}
                          className="relative"
                          style={{ flex: `${segment.monthCount} 1 0%`, minHeight: 10 }}
                        >
                          <button
                            type="button"
                            aria-label={`${segment.title}, ${leadsLabel(segment.monthCount)} en ${month.longLabel}`}
                            onPointerEnter={(event) => {
                              if (event.pointerType === "mouse") select();
                            }}
                            onPointerLeave={(event) => {
                              if (event.pointerType === "mouse") setActive(null);
                            }}
                            onClick={select}
                            onFocus={select}
                            onBlur={() => setActive(null)}
                            className={`absolute inset-0 rounded-md transition focus:outline-none ${tone} ${
                              isActive ? "ring-2 ring-white" : "hover:opacity-80"
                            }`}
                          />

                          {/* Desktop: globo de solo lectura. Un enlace dentro de
                              un globo de hover se cerraría antes del clic. */}
                          {isActive && (
                            <div
                              aria-hidden="true"
                              className={`pointer-events-none absolute top-1/2 z-20 hidden w-60 -translate-y-1/2 rounded-xl bg-white p-3 shadow-lg ring-1 ring-black/5 md:block ${
                                tooltipOnRight ? "left-full ml-3" : "right-full mr-3"
                              }`}
                            >
                              <SegmentDetail segment={segment} longLabel={month.longLabel} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <span
                className={`rounded-full px-2 py-0.5 text-xs capitalize ${
                  isCurrent ? "bg-white text-neutral-900" : "text-neutral-400"
                }`}
              >
                {month.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Móvil: panel de altura fija bajo la gráfica, para que el detalle
          no se corte en los bordes ni mueva el resto de la página. */}
      {totalLeads > 0 && (
        <div className="mt-3 flex h-[84px] items-center justify-center rounded-2xl bg-white p-3 md:hidden">
          {activeSegment && activeMonth ? (
            <SegmentDetail segment={activeSegment} longLabel={activeMonth.longLabel} />
          ) : (
            <p className="text-xs text-neutral-500">
              Toca una sección de una barra para ver la propiedad.
            </p>
          )}
        </div>
      )}
    </div>
  );
}