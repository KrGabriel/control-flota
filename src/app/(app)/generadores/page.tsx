import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { GeneradoresView } from "@/components/generadores/generadores-view";

function GeneradoresFallback() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <div className="space-y-2 rounded-xl border p-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
    </div>
  );
}

export default function GeneradoresPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Generadores"
        description="Gestión de generadores: combustible, mantenimiento, recordatorios, archivos y costos."
      />
      <Suspense fallback={<GeneradoresFallback />}>
        <GeneradoresView />
      </Suspense>
    </div>
  );
}
