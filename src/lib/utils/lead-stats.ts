const TIME_ZONE = "America/Bogota";

const monthKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
});

function getLeadMonthKey(dateString: string): string {
  // Se calcula en la hora de Colombia, no en la del servidor — así un
  // lead de las 11 p. m. no queda clasificado en el mes siguiente.
  return monthKeyFormatter.format(new Date(dateString));
}

// Inicio del mes actual en hora de Colombia, en formato ISO (UTC) para
// filtrar en la base de datos. Colombia no tiene horario de verano, así que
// la medianoche de Bogotá siempre es 05:00 UTC.
export function getCurrentMonthStartISO(): string {
  const [year, month] = monthKeyFormatter.format(new Date()).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1, 5)).toISOString();
}

function shiftMonthKey(year: number, month: number, delta: number) {
  const totalMonths = month - 1 + delta;
  const newYear = year + Math.floor(totalMonths / 12);
  const newMonth = ((totalMonths % 12) + 12) % 12;
  return { year: newYear, month: newMonth + 1 };
}

function formatMonthLabel(year: number, month: number, includeYear: boolean) {
  // Ancla al día 15 al mediodía UTC para evitar cualquier corrimiento
  // de día al formatear — aquí solo interesa el nombre del mes.
  const anchor = new Date(Date.UTC(year, month - 1, 15, 12));
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "UTC",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
  }).format(anchor);
}

export type MonthlyLeadCount = { key: string; label: string; count: number };

export function getMonthlyLeadCounts(
  leads: { created_at: string }[],
  monthsBack = 6
): MonthlyLeadCount[] {
  const nowKey = monthKeyFormatter.format(new Date());
  const [nowYear, nowMonth] = nowKey.split("-").map(Number);

  const buckets: MonthlyLeadCount[] = [];
  for (let i = monthsBack - 1; i >= 0; i--) {
    const { year, month } = shiftMonthKey(nowYear, nowMonth, -i);
    const key = `${year}-${String(month).padStart(2, "0")}`;
    buckets.push({
      key,
      label: formatMonthLabel(year, month, year !== nowYear),
      count: 0,
    });
  }

  const bucketByKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  for (const lead of leads) {
    const bucket = bucketByKey.get(getLeadMonthKey(lead.created_at));
    if (bucket) bucket.count += 1;
  }

  return buckets;
}

export type PropertyLeadCount = {
  propertyId: string;
  title: string;
  image: string;
  count: number;
};

export function getTopProperties(
  leads: {
    property_id: string | null;
    properties: { title: string; images: string[] | null } | null;
  }[],
  limit = 3
): PropertyLeadCount[] {
  const counts = new Map<string, PropertyLeadCount>();

  for (const lead of leads) {
    if (!lead.property_id || !lead.properties) continue;

    const existing = counts.get(lead.property_id);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(lead.property_id, {
        propertyId: lead.property_id,
        title: lead.properties.title,
        image: lead.properties.images?.[0] ?? "/placeholder-property.jpg",
        count: 1,
      });
    }
  }

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

// ---------------------------------------------------------------
// Desglose mensual por propiedad (gráfica de leads por mes)
// ---------------------------------------------------------------

export type BreakdownLead = {
  created_at: string;
  property_id: string | null;
  property_title: string;
  properties: {
    title: string;
    images: string[] | null;
    price: number;
    listing_type: "venta" | "renta";
  } | null;
};

export type LeadSegment = {
  id: string; // id de la propiedad, "deleted" u "others-AAAA-MM"
  kind: "property" | "deleted" | "others";
  title: string;
  image: string | null;
  price: number | null;
  listingType: "venta" | "renta" | null;
  monthCount: number; // leads de este mes
  totalCount: number | null; // leads en toda su historia
  mergedCount: number; // cuántas propiedades agrupa "others"; 0 en el resto
};

export type MonthlyBreakdown = {
  key: string;
  label: string;
  longLabel: string;
  count: number;
  segments: LeadSegment[]; // de mayor a menor número de leads
};

type PropertyInfo = {
  title: string;
  image: string | null;
  price: number | null;
  listingType: "venta" | "renta" | null;
};

const DELETED_ID = "deleted";

const longMonthFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: "UTC",
  month: "long",
});

function getLongMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  // Ancla al día 15 al mediodía UTC: solo interesa el nombre del mes.
  return longMonthFormatter.format(new Date(Date.UTC(year, month - 1, 15, 12)));
}

export function getMonthlyLeadBreakdown(
  leads: BreakdownLead[],
  monthsBack = 6,
  topPerMonth = 4
): MonthlyBreakdown[] {
  const months = getMonthlyLeadCounts(leads, monthsBack);

  const infoById = new Map<string, PropertyInfo>();
  const totalById = new Map<string, number>();
  const countsByMonth = new Map<string, Map<string, number>>();

  for (const lead of leads) {
    const id = lead.property_id ?? DELETED_ID;

    totalById.set(id, (totalById.get(id) ?? 0) + 1);

    if (!infoById.has(id)) {
      infoById.set(
        id,
        lead.properties
          ? {
              title: lead.properties.title,
              image: lead.properties.images?.[0] ?? null,
              price: lead.properties.price,
              listingType: lead.properties.listing_type,
            }
          : {
              title: lead.property_id ? lead.property_title : "Propiedades eliminadas",
              image: null,
              price: null,
              listingType: null,
            }
      );
    }

    const monthKey = getLeadMonthKey(lead.created_at);
    const monthCounts = countsByMonth.get(monthKey) ?? new Map<string, number>();
    monthCounts.set(id, (monthCounts.get(id) ?? 0) + 1);
    countsByMonth.set(monthKey, monthCounts);
  }

  return months.map((month) => {
    const entries = Array.from(countsByMonth.get(month.key)?.entries() ?? []).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    );

    // "Otras" solo agrupa desde 2 propiedades: si sobra una sola, se muestra
    // completa en vez de convertirla en "Otras 1".
    const visibleCount =
      entries.length === topPerMonth + 1
        ? entries.length
        : Math.min(entries.length, topPerMonth);
    const visible = entries.slice(0, visibleCount);
    const rest = entries.slice(visibleCount);

    const segments = visible.map(([id, monthCount]): LeadSegment => {
      const info = infoById.get(id)!;
      return {
        id,
        kind: id === DELETED_ID ? "deleted" : "property",
        title: info.title,
        image: info.image,
        price: info.price,
        listingType: info.listingType,
        monthCount,
        totalCount: totalById.get(id) ?? monthCount,
        mergedCount: 0,
      };
    });

    if (rest.length > 0) {
      segments.push({
        id: `others-${month.key}`,
        kind: "others",
        title: `Otras ${rest.length} propiedades`,
        image: null,
        price: null,
        listingType: null,
        monthCount: rest.reduce((sum, [, count]) => sum + count, 0),
        totalCount: null,
        mergedCount: rest.length,
      });
    }

    return {
      key: month.key,
      label: month.label,
      longLabel: getLongMonthLabel(month.key),
      count: month.count,
      segments,
    };
  });
}