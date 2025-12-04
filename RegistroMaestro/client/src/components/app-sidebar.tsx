import { useLocation, Link } from "wouter";
import { useAuth } from "@/lib/auth";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  GraduationCap,
  LayoutDashboard,
  ClipboardCheck,
  Users,
  BookOpen,
  Building2,
  School,
  FileSpreadsheet,
  BarChart3,
  Settings,
  LogOut,
  ChevronUp,
  UserCog,
} from "lucide-react";

const preceptorNavItems = [
  { title: "Panel Principal", url: "/", icon: LayoutDashboard },
  { title: "Tomar Asistencia", url: "/asistencia", icon: ClipboardCheck },
  { title: "Reportes", url: "/reportes", icon: BarChart3 },
];

const adminNavItems = [
  { title: "Panel Principal", url: "/", icon: LayoutDashboard },
  { title: "Tomar Asistencia", url: "/asistencia", icon: ClipboardCheck },
  { title: "Alumnos", url: "/alumnos", icon: Users },
  { title: "Profesorados", url: "/profesorados", icon: Building2 },
  { title: "Materias", url: "/materias", icon: BookOpen },
  { title: "Cursos", url: "/cursos", icon: School },
  { title: "Importar Excel", url: "/importar", icon: FileSpreadsheet },
  { title: "Reportes", url: "/reportes", icon: BarChart3 },
];

const superadminNavItems = [
  ...adminNavItems,
  { title: "Usuarios", url: "/usuarios", icon: UserCog },
];

const getRoleLabel = (role: string) => {
  switch (role) {
    case "superadmin":
      return "Super Admin";
    case "admin":
      return "Administrador";
    case "preceptor":
      return "Preceptor";
    default:
      return role;
  }
};

const getRoleBadgeVariant = (role: string) => {
  switch (role) {
    case "superadmin":
      return "default";
    case "admin":
      return "secondary";
    default:
      return "outline";
  }
};

export function AppSidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const navItems = user?.role === "superadmin"
    ? superadminNavItems
    : user?.role === "admin"
    ? adminNavItems
    : preceptorNavItems;

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center">
            <GraduationCap className="w-6 h-6 text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sm">AsistenciaApp</span>
            <span className="text-xs text-muted-foreground">Sistema Escolar</span>
          </div>
        </div>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navegación</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    data-testid={`nav-${item.url.replace("/", "") || "home"}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  className="w-full"
                  data-testid="button-user-menu"
                >
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {getInitials(user?.fullName || user?.username)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col items-start flex-1 min-w-0">
                    <span className="text-sm font-medium truncate w-full">
                      {user?.fullName || user?.username}
                    </span>
                    <Badge
                      variant={getRoleBadgeVariant(user?.role || "")}
                      className="text-[10px] px-1.5 py-0"
                    >
                      {getRoleLabel(user?.role || "")}
                    </Badge>
                  </div>
                  <ChevronUp className="ml-auto h-4 w-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                className="w-[--radix-popper-anchor-width]"
              >
                <DropdownMenuItem asChild>
                  <Link href="/configuracion" className="cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" />
                    Configuración
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logout}
                  className="text-destructive cursor-pointer"
                  data-testid="button-logout"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Cerrar Sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
