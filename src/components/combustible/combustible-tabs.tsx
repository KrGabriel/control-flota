"use client";

import { CombustibleView } from "@/components/combustible/combustible-view";
import { GeneradoresCombustibleView } from "@/components/generadores/generadores-combustible-view";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function CombustibleTabs() {
  return (
    <Tabs defaultValue="vehiculos" className="gap-4">
      <TabsList>
        <TabsTrigger value="vehiculos">Vehículos</TabsTrigger>
        <TabsTrigger value="generadores">Generadores</TabsTrigger>
      </TabsList>
      <TabsContent value="vehiculos">
        <CombustibleView />
      </TabsContent>
      <TabsContent value="generadores">
        <GeneradoresCombustibleView />
      </TabsContent>
    </Tabs>
  );
}
