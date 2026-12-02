"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"
import { NAV_ITEMS } from "@/lib/nav-config"
import type { Rol } from "@/lib/auth/roles"

export function SidebarNav({
  className,
  onNavigate,
  rol = "admin",
}: {
  className?: string
  onNavigate?: () => void
  rol?: Rol
}) {
  const pathname = usePathname()
  const items = NAV_ITEMS.filter((item) => rol === "admin" || !item.soloAdmin)

  return (
    <nav className={cn("flex flex-col gap-1", className)}>
      {items.map((item) => {
        const active =
          item.href === "/flota"
            ? pathname === "/flota" || pathname.startsWith("/flota/")
            : pathname === item.href

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors outline-none",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            )}
          >
            <item.icon className="size-4 shrink-0" />
            <span className="truncate">{item.title}</span>
          </Link>
        )
      })}
    </nav>
  )
}
