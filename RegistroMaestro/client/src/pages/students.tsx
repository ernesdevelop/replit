import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  Loader2,
  UserPlus,
} from "lucide-react";
import type { Alumno, Curso } from "@shared/schema";

const alumnoFormSchema = z.object({
  apellido: z.string().min(1, "Apellido requerido"),
  nombre: z.string().min(1, "Nombre requerido"),
  dni: z.string().optional(),
  fotoUrl: z.string().optional(),
  cursoId: z.string().optional(),
});

type AlumnoFormData = z.infer<typeof alumnoFormSchema>;

export default function StudentsPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedCursoFilter, setSelectedCursoFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingAlumno, setEditingAlumno] = useState<Alumno | null>(null);
  const [deletingAlumno, setDeletingAlumno] = useState<Alumno | null>(null);

  const form = useForm<AlumnoFormData>({
    resolver: zodResolver(alumnoFormSchema),
    defaultValues: {
      apellido: "",
      nombre: "",
      dni: "",
      fotoUrl: "",
      cursoId: "",
    },
  });

  const { data: alumnos, isLoading } = useQuery<Alumno[]>({
    queryKey: ["/api/alumnos", { search, cursoId: selectedCursoFilter !== "all" ? selectedCursoFilter : undefined }],
  });

  const { data: cursos } = useQuery<Curso[]>({
    queryKey: ["/api/cursos"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: AlumnoFormData) => {
      return apiRequest("POST", "/api/alumnos", {
        ...data,
        cursoId: data.cursoId ? parseInt(data.cursoId) : undefined,
      });
    },
    onSuccess: () => {
      toast({ title: "Alumno creado", description: "El alumno fue agregado exitosamente" });
      queryClient.invalidateQueries({ queryKey: ["/api/alumnos"] });
      setDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: AlumnoFormData) => {
      return apiRequest("PATCH", `/api/alumnos/${editingAlumno!.id}`, {
        ...data,
        cursoId: data.cursoId ? parseInt(data.cursoId) : undefined,
      });
    },
    onSuccess: () => {
      toast({ title: "Alumno actualizado", description: "Los datos fueron actualizados" });
      queryClient.invalidateQueries({ queryKey: ["/api/alumnos"] });
      setDialogOpen(false);
      setEditingAlumno(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/alumnos/${deletingAlumno!.id}`, undefined);
    },
    onSuccess: () => {
      toast({ title: "Alumno eliminado", description: "El alumno fue eliminado del sistema" });
      queryClient.invalidateQueries({ queryKey: ["/api/alumnos"] });
      setDeleteDialogOpen(false);
      setDeletingAlumno(null);
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const handleOpenCreate = () => {
    setEditingAlumno(null);
    form.reset({
      apellido: "",
      nombre: "",
      dni: "",
      fotoUrl: "",
      cursoId: "",
    });
    setDialogOpen(true);
  };

  const handleOpenEdit = (alumno: Alumno) => {
    setEditingAlumno(alumno);
    form.reset({
      apellido: alumno.apellido,
      nombre: alumno.nombre,
      dni: alumno.dni || "",
      fotoUrl: alumno.fotoUrl || "",
      cursoId: "",
    });
    setDialogOpen(true);
  };

  const handleOpenDelete = (alumno: Alumno) => {
    setDeletingAlumno(alumno);
    setDeleteDialogOpen(true);
  };

  const onSubmit = (data: AlumnoFormData) => {
    if (editingAlumno) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const getInitials = (alumno: Alumno) => {
    return `${alumno.apellido?.[0] || ""}${alumno.nombre?.[0] || ""}`.toUpperCase();
  };

  return (
    <Layout
      title="Gestión de Alumnos"
      breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Alumnos" }]}
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre o DNI..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search-students"
              />
            </div>
            <Select value={selectedCursoFilter} onValueChange={setSelectedCursoFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-filter-curso">
                <SelectValue placeholder="Filtrar por curso" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los cursos</SelectItem>
                {cursos?.map((curso) => (
                  <SelectItem key={curso.id} value={curso.id.toString()}>
                    {curso.grado} {curso.division}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleOpenCreate} data-testid="button-add-student">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Alumno
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Lista de Alumnos</CardTitle>
            <CardDescription>
              {alumnos?.length || 0} alumnos registrados
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : alumnos?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Users className="h-16 w-16 text-muted-foreground/50 mb-4" />
                <p className="text-lg font-medium text-muted-foreground">No hay alumnos registrados</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Agregue alumnos manualmente o importe desde Excel
                </p>
                <Button variant="outline" className="mt-4" onClick={handleOpenCreate}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Agregar Primer Alumno
                </Button>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[80px]">Foto</TableHead>
                      <TableHead>Apellido</TableHead>
                      <TableHead>Nombre</TableHead>
                      <TableHead>DNI</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {alumnos?.map((alumno) => (
                      <TableRow key={alumno.id} data-testid={`row-student-${alumno.id}`}>
                        <TableCell>
                          <Avatar className="h-10 w-10">
                            {alumno.fotoUrl && <AvatarImage src={alumno.fotoUrl} alt={alumno.nombre} />}
                            <AvatarFallback className="bg-primary/10 text-primary text-sm">
                              {getInitials(alumno)}
                            </AvatarFallback>
                          </Avatar>
                        </TableCell>
                        <TableCell className="font-medium">{alumno.apellido}</TableCell>
                        <TableCell>{alumno.nombre}</TableCell>
                        <TableCell>{alumno.dni || "-"}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenEdit(alumno)}
                              data-testid={`button-edit-${alumno.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenDelete(alumno)}
                              data-testid={`button-delete-${alumno.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingAlumno ? "Editar Alumno" : "Agregar Alumno"}
            </DialogTitle>
            <DialogDescription>
              {editingAlumno
                ? "Modifique los datos del alumno"
                : "Complete los datos del nuevo alumno"}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="apellido"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Apellido *</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-apellido" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="nombre"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre *</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-nombre" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dni"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>DNI</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-dni" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cursoId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Curso</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-curso">
                          <SelectValue placeholder="Seleccionar curso" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {cursos?.map((curso) => (
                          <SelectItem key={curso.id} value={curso.id.toString()}>
                            {curso.grado} {curso.division} ({curso.ano})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="fotoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL de Foto</FormLabel>
                    <FormControl>
                      <Input placeholder="https://..." {...field} data-testid="input-foto" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-student"
                >
                  {(createMutation.isPending || updateMutation.isPending) && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  {editingAlumno ? "Guardar Cambios" : "Crear Alumno"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Alumno</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Está seguro que desea eliminar a{" "}
              <span className="font-medium">
                {deletingAlumno?.apellido}, {deletingAlumno?.nombre}
              </span>
              ? Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate()}
              className="bg-destructive text-destructive-foreground"
            >
              {deleteMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
