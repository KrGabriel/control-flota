import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { rolDesdeUsuario } from "@/lib/auth/roles";

const PUBLIC_PATHS = ["/login", "/recuperar-contrasena", "/restablecer", "/auth"];

const RUTAS_CONSULTA = ["/estadisticas"];

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Los endpoints Cron gestionan su propia autenticación mediante CRON_SECRET.
  if (
    pathname === "/api/cron/alertas" ||
    pathname === "/api/cron/alertas-generadores"
  ) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (user && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = rolDesdeUsuario(user) === "consulta" ? "/estadisticas" : "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // El rol de consulta solo puede acceder a estadísticas e informes.
  if (user && !isPublic) {
    const rol = rolDesdeUsuario(user);
    if (rol === "consulta") {
      const permitido = RUTAS_CONSULTA.some(
        (p) => pathname === p || pathname.startsWith(`${p}/`)
      );
      if (!permitido) {
        const url = request.nextUrl.clone();
        url.pathname = "/estadisticas";
        url.search = "";
        return NextResponse.redirect(url);
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
