"use client";

import { MantenimientosView } from "@/components/mantenimiento/mantenimientos-view";
import { GeneradoresMantenimientoView } from "@/components/generadores/generadores-mantenimiento-view";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function MantenimientoTabs() {
  return (
    <Tabs defaultValue="vehiculos" className="gap-4">
      <TabsList>
        <TabsTrigger value="vehiculos">Vehículos</TabsTrigger>
        <TabsTrigger value="generadores">Generadores</TabsTrigger>
      </TabsList>
      <TabsContent value="vehiculos">
        <MantenimientosView />
      </TabsContent>
      <TabsContent value="generadores">
        <GeneradoresMantenimientoView />
      </TabsContent>
    </Tabs>
  );
}
