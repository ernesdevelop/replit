import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";

import LoginPage from "@/pages/login";
import ChangePasswordPage from "@/pages/change-password";
import DashboardPage from "@/pages/dashboard";
import AttendancePage from "@/pages/attendance";
import StudentsPage from "@/pages/students";
import ProfesoradosPage from "@/pages/profesorados";
import MateriasPage from "@/pages/materias";
import CursosPage from "@/pages/cursos";
import ImportPage from "@/pages/import";
import ReportsPage from "@/pages/reports";
import UsersPage from "@/pages/users";
import SettingsPage from "@/pages/settings";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component, requiredRoles }: { 
  component: React.ComponentType; 
  requiredRoles?: string[];
}) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Cargando...</div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (user.forcePasswordChange) {
    return <Redirect to="/cambiar-contrasena" />;
  }

  if (requiredRoles && !requiredRoles.includes(user.role)) {
    return <Redirect to="/" />;
  }

  return <Component />;
}

function AuthRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Cargando...</div>
      </div>
    );
  }

  if (user && !user.forcePasswordChange) {
    return <Redirect to="/" />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login">
        <AuthRoute component={LoginPage} />
      </Route>
      <Route path="/cambiar-contrasena">
        <ChangePasswordPage />
      </Route>
      <Route path="/">
        <ProtectedRoute component={DashboardPage} />
      </Route>
      <Route path="/asistencia">
        <ProtectedRoute component={AttendancePage} />
      </Route>
      <Route path="/alumnos">
        <ProtectedRoute component={StudentsPage} requiredRoles={["superadmin", "admin"]} />
      </Route>
      <Route path="/profesorados">
        <ProtectedRoute component={ProfesoradosPage} requiredRoles={["superadmin", "admin"]} />
      </Route>
      <Route path="/materias">
        <ProtectedRoute component={MateriasPage} requiredRoles={["superadmin", "admin"]} />
      </Route>
      <Route path="/cursos">
        <ProtectedRoute component={CursosPage} requiredRoles={["superadmin", "admin"]} />
      </Route>
      <Route path="/importar">
        <ProtectedRoute component={ImportPage} requiredRoles={["superadmin", "admin"]} />
      </Route>
      <Route path="/reportes">
        <ProtectedRoute component={ReportsPage} />
      </Route>
      <Route path="/usuarios">
        <ProtectedRoute component={UsersPage} requiredRoles={["superadmin"]} />
      </Route>
      <Route path="/configuracion">
        <ProtectedRoute component={SettingsPage} />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
