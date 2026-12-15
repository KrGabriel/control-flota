import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { MantenimientoTabs } from "@/components/mantenimiento/mantenimiento-tabs";

function MantenimientoFallback() {
  return (
    <div className="space-y-4">
      <div className="h-9 w-64 animate-pulse rounded-md bg-muted" />
      <div className="space-y-2 rounded-xl border p-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
    </div>
  );
}

export default function MantenimientoPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Mantenimiento"
        description="Registros de trabajos realizados y mantenimientos programados de vehículos y generadores."
      />
      <Suspense fallback={<MantenimientoFallback />}>
        <MantenimientoTabs />
      </Suspense>
    </div>
  );
}
