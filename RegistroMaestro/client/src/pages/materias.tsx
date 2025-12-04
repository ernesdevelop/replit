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
  BookOpen,
  Loader2,
} from "lucide-react";
import type { Materia, Profesorado } from "@shared/schema";

const materiaFormSchema = z.object({
  nombre: z.string().min(1, "Nombre requerido"),
  profesoradoId: z.string().min(1, "Profesorado requerido"),
  codigo: z.string().optional(),
});

type MateriaFormData = z.infer<typeof materiaFormSchema>;

interface MateriaWithProfesorado extends Materia {
  profesorado?: Profesorado;
}

export default function MateriasPage() {
  const { toast } = useToast();
  const [selectedProfesoradoFilter, setSelectedProfesoradoFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingMateria, setEditingMateria] = useState<Materia | null>(null);
  const [deletingMateria, setDeletingMateria] = useState<Materia | null>(null);

  const form = useForm<MateriaFormData>({
    resolver: zodResolver(materiaFormSchema),
    defaultValues: {
      nombre: "",
      profesoradoId: "",
      codigo: "",
    },
  });

  const { data: materias, isLoading } = useQuery<MateriaWithProfesorado[]>({
    queryKey: ["/api/materias", { profesoradoId: selectedProfesoradoFilter !== "all" ? selectedProfesoradoFilter : undefined }],
  });

  const { data: profesorados } = useQuery<Profesorado[]>({
    queryKey: ["/api/profesorados"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: MateriaFormData) => {
      return apiRequest("POST", "/api/materias", {
        ...data,
        profesoradoId: parseInt(data.profesoradoId),
      });
    },
    onSuccess: () => {
      toast({ title: "Materia creada", description: "La materia fue agregada exitosamente" });
      queryClient.invalidateQueries({ queryKey: ["/api/materias"] });
      setDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: MateriaFormData) => {
      return apiRequest("PATCH", `/api/materias/${editingMateria!.id}`, {
        ...data,
        profesoradoId: parseInt(data.profesoradoId),
      });
    },
    onSuccess: () => {
      toast({ title: "Materia actualizada", description: "Los datos fueron actualizados" });
      queryClient.invalidateQueries({ queryKey: ["/api/materias"] });
      setDialogOpen(false);
      setEditingMateria(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/materias/${deletingMateria!.id}`, undefined);
    },
    onSuccess: () => {
      toast({ title: "Materia eliminada", description: "La materia fue eliminada del sistema" });
      queryClient.invalidateQueries({ queryKey: ["/api/materias"] });
      setDeleteDialogOpen(false);
      setDeletingMateria(null);
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const handleOpenCreate = () => {
    setEditingMateria(null);
    form.reset({ nombre: "", profesoradoId: "", codigo: "" });
    setDialogOpen(true);
  };

  const handleOpenEdit = (materia: Materia) => {
    setEditingMateria(materia);
    form.reset({
      nombre: materia.nombre,
      profesoradoId: materia.profesoradoId.toString(),
      codigo: materia.codigo || "",
    });
    setDialogOpen(true);
  };

  const handleOpenDelete = (materia: Materia) => {
    setDeletingMateria(materia);
    setDeleteDialogOpen(true);
  };

  const onSubmit = (data: MateriaFormData) => {
    if (editingMateria) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const getProfesoradoNombre = (profesoradoId: number) => {
    const prof = profesorados?.find((p) => p.id === profesoradoId);
    return prof?.nombre || "Desconocido";
  };

  return (
    <Layout
      title="Gestión de Materias"
      breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Materias" }]}
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Select value={selectedProfesoradoFilter} onValueChange={setSelectedProfesoradoFilter}>
            <SelectTrigger className="w-[250px]" data-testid="select-filter-profesorado">
              <SelectValue placeholder="Filtrar por profesorado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los profesorados</SelectItem>
              {profesorados?.map((prof) => (
                <SelectItem key={prof.id} value={prof.id.toString()}>
                  {prof.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={handleOpenCreate} data-testid="button-add-materia">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Materia
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Lista de Materias</CardTitle>
            <CardDescription>
              {materias?.length || 0} materias registradas
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : materias?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <BookOpen className="h-16 w-16 text-muted-foreground/50 mb-4" />
                <p className="text-lg font-medium text-muted-foreground">No hay materias registradas</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Agregue una materia para comenzar
                </p>
                <Button variant="outline" className="mt-4" onClick={handleOpenCreate}>
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar Materia
                </Button>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Profesorado</TableHead>
                      <TableHead>Código</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {materias?.map((materia) => (
                      <TableRow key={materia.id} data-testid={`row-materia-${materia.id}`}>
                        <TableCell className="font-medium">{materia.nombre}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {getProfesoradoNombre(materia.profesoradoId)}
                          </Badge>
                        </TableCell>
                        <TableCell>{materia.codigo || "-"}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenEdit(materia)}
                              data-testid={`button-edit-${materia.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenDelete(materia)}
                              data-testid={`button-delete-${materia.id}`}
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
              {editingMateria ? "Editar Materia" : "Agregar Materia"}
            </DialogTitle>
            <DialogDescription>
              {editingMateria
                ? "Modifique los datos de la materia"
                : "Complete los datos de la nueva materia"}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                name="profesoradoId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Profesorado *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-profesorado">
                          <SelectValue placeholder="Seleccionar profesorado" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {profesorados?.map((prof) => (
                          <SelectItem key={prof.id} value={prof.id.toString()}>
                            {prof.nombre}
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
                name="codigo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Código</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-codigo" />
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
                  {editingMateria ? "Guardar Cambios" : "Crear"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Materia</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Está seguro que desea eliminar la materia{" "}
              <span className="font-medium">{deletingMateria?.nombre}</span>?
              Esta acción no se puede deshacer.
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
