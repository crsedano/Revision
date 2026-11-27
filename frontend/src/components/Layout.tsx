import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard, Car, FileText, Users, Tag, Settings,
  LogOut, Menu, BarChart2,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../store/auth";
import { cn } from "../lib/utils";

const NAV = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/vehicles", icon: Car, label: "Vehículos" },
  { to: "/certificates", icon: FileText, label: "Certificados" },
];
const ADMIN_NAV = [
  { to: "/users", icon: Users, label: "Usuarios" },
  { to: "/reports", icon: BarChart2, label: "Reportes" },
  { to: "/catalog", icon: Tag, label: "Catálogo" },
  { to: "/settings", icon: Settings, label: "Configuración" },
];

export function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);

  const links = [...NAV, ...(isAdmin() ? ADMIN_NAV : [])];

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 bg-brand-800 text-white flex flex-col transition-transform duration-300",
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="p-6 border-b border-brand-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-400 flex items-center justify-center font-bold text-lg">
              R
            </div>
            <div>
              <p className="font-bold text-sm leading-tight">RTV Centro</p>
              <p className="text-brand-300 text-xs">Certificados GLP</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                  isActive
                    ? "bg-brand-600 text-white shadow-sm"
                    : "text-brand-200 hover:bg-brand-700 hover:text-white"
                )
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="p-4 border-t border-brand-700">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center text-xs font-bold">
              {user?.username?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.full_name || user?.username}</p>
              <p className="text-xs text-brand-300 capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-sm text-brand-300 hover:bg-brand-700 hover:text-white transition-all"
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Overlay mobile */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden animate-in fade-in duration-200"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3 shadow-sm">
          <button
            onClick={() => setOpen(true)}
            className="lg:hidden btn-ghost p-1.5 rounded-lg"
          >
            <Menu size={20} />
          </button>
          <div className="flex-1" />
        </header>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
