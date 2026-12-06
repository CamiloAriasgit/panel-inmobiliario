import Image from "next/image";
import type { PropertyLeadCount } from "@/lib/utils/lead-stats";

export function TopPropertiesCard({ properties }: { properties: PropertyLeadCount[] }) {
  return (
    <div className="rounded-3xl md:bg-gray-200 md:p-5">
      <h2 className="mb-3 text-neutral-900">Más leads en total</h2>

      {properties.length === 0 ? (
        <p className="text-sm text-neutral-500">Aún no hay suficientes datos.</p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {properties.map((property, index) => (
            <div
              key={property.propertyId}
              className="flex items-center gap-3 rounded-xl bg-white p-2"
            >
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                <Image
                  src={property.image}
                  alt=""
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              </div>

              <div className="min-w-0">
                <p className="line-clamp-1 text-sm text-neutral-900" title={property.title}>
                  <span className="mr-1.5 text-neutral-400">{index + 1}</span>
                  {property.title}
                </p>
                <p className="text-xs text-neutral-500">
                  {property.count} {property.count === 1 ? "lead" : "leads"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}