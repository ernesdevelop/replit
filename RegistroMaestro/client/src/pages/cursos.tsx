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
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Plus,
  Pencil,
  Trash2,
  School,
  Loader2,
} from "lucide-react";
import type { Curso, Grado } from "@shared/schema";

const cursoFormSchema = z.object({
  grado: z.enum(["1ero", "2do", "3ero", "4to"], { required_error: "Grado requerido" }),
  division: z.string().min(1, "División requerida"),
  ano: z.string().min(1, "Año requerido"),
});

type CursoFormData = z.infer<typeof cursoFormSchema>;

const gradoOptions: { value: Grado; label: string }[] = [
  { value: "1ero", label: "1ero" },
  { value: "2do", label: "2do" },
  { value: "3ero", label: "3ero" },
  { value: "4to", label: "4to" },
];

export default function CursosPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingCurso, setEditingCurso] = useState<Curso | null>(null);
  const [deletingCurso, setDeletingCurso] = useState<Curso | null>(null);

  const currentYear = new Date().getFullYear();

  const form = useForm<CursoFormData>({
    resolver: zodResolver(cursoFormSchema),
    defaultValues: {
      grado: "1ero",
      division: "",
      ano: currentYear.toString(),
    },
  });

  const { data: cursos, isLoading } = useQuery<Curso[]>({
    queryKey: ["/api/cursos"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: CursoFormData) => {
      return apiRequest("POST", "/api/cursos", {
        ...data,
        ano: parseInt(data.ano),
      });
    },
    onSuccess: () => {
      toast({ title: "Curso creado", description: "El curso fue agregado exitosamente" });
      queryClient.invalidateQueries({ queryKey: ["/api/cursos"] });
      setDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: CursoFormData) => {
      return apiRequest("PATCH", `/api/cursos/${editingCurso!.id}`, {
        ...data,
        ano: parseInt(data.ano),
      });
    },
    onSuccess: () => {
      toast({ title: "Curso actualizado", description: "Los datos fueron actualizados" });
      queryClient.invalidateQueries({ queryKey: ["/api/cursos"] });
      setDialogOpen(false);
      setEditingCurso(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/cursos/${deletingCurso!.id}`, undefined);
    },
    onSuccess: () => {
      toast({ title: "Curso eliminado", description: "El curso fue eliminado del sistema" });
      queryClient.invalidateQueries({ queryKey: ["/api/cursos"] });
      setDeleteDialogOpen(false);
      setDeletingCurso(null);
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const handleOpenCreate = () => {
    setEditingCurso(null);
    form.reset({ grado: "1ero", division: "", ano: currentYear.toString() });
    setDialogOpen(true);
  };

  const handleOpenEdit = (curso: Curso) => {
    setEditingCurso(curso);
    form.reset({
      grado: curso.grado as Grado,
      division: curso.division,
      ano: curso.ano.toString(),
    });
    setDialogOpen(true);
  };

  const handleOpenDelete = (curso: Curso) => {
    setDeletingCurso(curso);
    setDeleteDialogOpen(true);
  };

  const onSubmit = (data: CursoFormData) => {
    if (editingCurso) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const groupedCursos = cursos?.reduce((acc, curso) => {
    const year = curso.ano;
    if (!acc[year]) acc[year] = [];
    acc[year].push(curso);
    return acc;
  }, {} as Record<number, Curso[]>);

  const sortedYears = Object.keys(groupedCursos || {})
    .map(Number)
    .sort((a, b) => b - a);

  return (
    <Layout
      title="Gestión de Cursos"
      breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Cursos" }]}
    >
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button onClick={handleOpenCreate} data-testid="button-add-curso">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Curso
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Lista de Cursos</CardTitle>
            <CardDescription>
              {cursos?.length || 0} cursos registrados
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : cursos?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <School className="h-16 w-16 text-muted-foreground/50 mb-4" />
                <p className="text-lg font-medium text-muted-foreground">No hay cursos registrados</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Agregue un curso para comenzar
                </p>
                <Button variant="outline" className="mt-4" onClick={handleOpenCreate}>
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar Curso
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                {sortedYears.map((year) => (
                  <div key={year}>
                    <h3 className="text-lg font-semibold mb-3">Año Lectivo {year}</h3>
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Grado</TableHead>
                            <TableHead>División</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {groupedCursos?.[year]?.map((curso) => (
                            <TableRow key={curso.id} data-testid={`row-curso-${curso.id}`}>
                              <TableCell>
                                <Badge variant="outline">{curso.grado}</Badge>
                              </TableCell>
                              <TableCell className="font-medium">{curso.division}</TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleOpenEdit(curso)}
                                    data-testid={`button-edit-${curso.id}`}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleOpenDelete(curso)}
                                    data-testid={`button-delete-${curso.id}`}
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
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCurso ? "Editar Curso" : "Agregar Curso"}
            </DialogTitle>
            <DialogDescription>
              {editingCurso
                ? "Modifique los datos del curso"
                : "Complete los datos del nuevo curso"}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="grado"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Grado *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-grado">
                          <SelectValue placeholder="Seleccionar grado" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {gradoOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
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
                name="division"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>División *</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej: A, B, C..." {...field} data-testid="input-division" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="ano"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Año Lectivo *</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} data-testid="input-ano" />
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
                  data-testid="button-save"
                >
                  {(createMutation.isPending || updateMutation.isPending) && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  {editingCurso ? "Guardar Cambios" : "Crear"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Curso</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Está seguro que desea eliminar el curso{" "}
              <span className="font-medium">
                {deletingCurso?.grado} {deletingCurso?.division} ({deletingCurso?.ano})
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
