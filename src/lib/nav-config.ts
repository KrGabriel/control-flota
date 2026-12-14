import {
  LayoutDashboard,
  Car,
  Wrench,
  Fuel,
  Zap,
  BellRing,
  ChartColumn,
  Settings,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  title: string
  href: string
  icon: LucideIcon
  soloAdmin?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard, soloAdmin: true },
  { title: "Flota de vehículos", href: "/flota", icon: Car, soloAdmin: true },
  { title: "Mantenimiento", href: "/mantenimiento", icon: Wrench, soloAdmin: true },
  { title: "Combustible", href: "/combustible", icon: Fuel, soloAdmin: true },
  { title: "Generadores", href: "/generadores", icon: Zap, soloAdmin: true },
  { title: "Vencimientos y alertas", href: "/vencimientos", icon: BellRing, soloAdmin: true },
  { title: "Estadísticas e informes", href: "/estadisticas", icon: ChartColumn },
  { title: "Configuración", href: "/configuracion", icon: Settings, soloAdmin: true },
]
