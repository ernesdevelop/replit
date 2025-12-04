import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import {
  Users,
  ClipboardCheck,
  BookOpen,
  School,
  Building2,
  ArrowRight,
  CalendarCheck,
  TrendingUp,
  Clock,
} from "lucide-react";

interface DashboardStats {
  totalAlumnos: number;
  totalMaterias: number;
  totalCursos: number;
  totalProfesorados: number;
  asistenciasHoy: number;
  porcentajeAsistenciaHoy: number;
}

export default function DashboardPage() {
  const { user } = useAuth();

  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const isAdmin = user?.role === "superadmin" || user?.role === "admin";

  const quickActions = [
    {
      title: "Tomar Asistencia",
      description: "Registrar asistencia del día",
      icon: ClipboardCheck,
      href: "/asistencia",
      variant: "default" as const,
    },
    {
      title: "Ver Reportes",
      description: "Estadísticas y exportaciones",
      icon: TrendingUp,
      href: "/reportes",
      variant: "outline" as const,
    },
  ];

  if (isAdmin) {
    quickActions.push(
      {
        title: "Gestionar Alumnos",
        description: "Agregar o editar estudiantes",
        icon: Users,
        href: "/alumnos",
        variant: "outline" as const,
      },
      {
        title: "Importar Excel",
        description: "Carga masiva de datos",
        icon: CalendarCheck,
        href: "/importar",
        variant: "outline" as const,
      }
    );
  }

  return (
    <Layout
      title="Panel Principal"
      breadcrumbs={[{ label: "Inicio" }]}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-lg font-medium text-muted-foreground">
              Bienvenido, {user?.fullName || user?.username}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {new Date().toLocaleDateString("es-AR", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <Button asChild data-testid="button-take-attendance">
            <Link href="/asistencia">
              <ClipboardCheck className="mr-2 h-4 w-4" />
              Tomar Asistencia
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium">Alumnos</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold" data-testid="stat-alumnos">
                  {stats?.totalAlumnos || 0}
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                Estudiantes registrados
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium">Materias</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold" data-testid="stat-materias">
                  {stats?.totalMaterias || 0}
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                Materias activas
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium">Cursos</CardTitle>
              <School className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold" data-testid="stat-cursos">
                  {stats?.totalCursos || 0}
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                Cursos registrados
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium">Asistencia Hoy</CardTitle>
              <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold" data-testid="stat-asistencia-hoy">
                  {stats?.porcentajeAsistenciaHoy?.toFixed(0) || 0}%
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                {stats?.asistenciasHoy || 0} registros tomados
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Acciones Rápidas</CardTitle>
              <CardDescription>
                Accede rápidamente a las funciones principales
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              {quickActions.map((action) => (
                <Button
                  key={action.href}
                  variant={action.variant}
                  className="w-full justify-start h-auto py-3"
                  asChild
                  data-testid={`quick-action-${action.href.replace("/", "")}`}
                >
                  <Link href={action.href}>
                    <action.icon className="mr-3 h-5 w-5" />
                    <div className="flex flex-col items-start">
                      <span className="font-medium">{action.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {action.description}
                      </span>
                    </div>
                    <ArrowRight className="ml-auto h-4 w-4" />
                  </Link>
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Actividad Reciente</CardTitle>
              <CardDescription>
                Últimas acciones realizadas en el sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Clock className="h-12 w-12 text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground">
                  La actividad reciente aparecerá aquí
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Comienza tomando asistencia
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {isAdmin && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Resumen del Sistema</CardTitle>
              <CardDescription>
                Estado general de la plataforma
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50">
                  <Building2 className="h-8 w-8 text-primary" />
                  <div>
                    <p className="text-sm font-medium">Profesorados</p>
                    {isLoading ? (
                      <Skeleton className="h-6 w-12" />
                    ) : (
                      <p className="text-xl font-bold">{stats?.totalProfesorados || 0}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50">
                  <BookOpen className="h-8 w-8 text-primary" />
                  <div>
                    <p className="text-sm font-medium">Materias</p>
                    {isLoading ? (
                      <Skeleton className="h-6 w-12" />
                    ) : (
                      <p className="text-xl font-bold">{stats?.totalMaterias || 0}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50">
                  <Users className="h-8 w-8 text-primary" />
                  <div>
                    <p className="text-sm font-medium">Estudiantes</p>
                    {isLoading ? (
                      <Skeleton className="h-6 w-12" />
                    ) : (
                      <p className="text-xl font-bold">{stats?.totalAlumnos || 0}</p>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
