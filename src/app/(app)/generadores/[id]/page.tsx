import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { FichaGeneradorContent } from "@/components/generadores/ficha-generador-content";
import { obtenerGeneradorServidor } from "@/services/generadores-server";

async function GeneradorContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    notFound();
  }

  const generador = await obtenerGeneradorServidor(id);
  if (!generador) {
    notFound();
  }

  return <FichaGeneradorContent generador={generador} />;
}

export default function GeneradorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<FichaSkeleton />}>
      <GeneradorContent params={params} />
    </Suspense>
  );
}

function FichaSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-60 w-full" />
    </div>
  );
}
