import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

const links = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/productos", label: "Productos" },
  { to: "/stock", label: "Stock" },
  { to: "/entradas", label: "Entradas" },
  { to: "/salidas", label: "Ventas" },
];

function Sidebar() {
  return (
    <nav className="flex w-60 min-h-screen flex-col gap-2 border-r border-border bg-secondary p-4">
      <div className="px-3 pb-4 mb-2 border-b border-border text-xl font-bold text-foreground">
        Inventario VL
      </div>
      <ul className="flex flex-col gap-1 list-none p-0 m-0">
        {links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors no-underline",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )
              }
            >
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default Sidebar;