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
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Plus,
  Pencil,
  Trash2,
  Building2,
  Loader2,
} from "lucide-react";
import type { Profesorado } from "@shared/schema";

const profesoradoFormSchema = z.object({
  nombre: z.string().min(1, "Nombre requerido"),
  codigo: z.string().optional(),
});

type ProfesoradoFormData = z.infer<typeof profesoradoFormSchema>;

export default function ProfesoradosPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingProfesorado, setEditingProfesorado] = useState<Profesorado | null>(null);
  const [deletingProfesorado, setDeletingProfesorado] = useState<Profesorado | null>(null);

  const form = useForm<ProfesoradoFormData>({
    resolver: zodResolver(profesoradoFormSchema),
    defaultValues: {
      nombre: "",
      codigo: "",
    },
  });

  const { data: profesorados, isLoading } = useQuery<Profesorado[]>({
    queryKey: ["/api/profesorados"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: ProfesoradoFormData) => {
      return apiRequest("POST", "/api/profesorados", data);
    },
    onSuccess: () => {
      toast({ title: "Profesorado creado", description: "El profesorado fue agregado exitosamente" });
      queryClient.invalidateQueries({ queryKey: ["/api/profesorados"] });
      setDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: ProfesoradoFormData) => {
      return apiRequest("PATCH", `/api/profesorados/${editingProfesorado!.id}`, data);
    },
    onSuccess: () => {
      toast({ title: "Profesorado actualizado", description: "Los datos fueron actualizados" });
      queryClient.invalidateQueries({ queryKey: ["/api/profesorados"] });
      setDialogOpen(false);
      setEditingProfesorado(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/profesorados/${deletingProfesorado!.id}`, undefined);
    },
    onSuccess: () => {
      toast({ title: "Profesorado eliminado", description: "El profesorado fue eliminado del sistema" });
      queryClient.invalidateQueries({ queryKey: ["/api/profesorados"] });
      setDeleteDialogOpen(false);
      setDeletingProfesorado(null);
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const handleOpenCreate = () => {
    setEditingProfesorado(null);
    form.reset({ nombre: "", codigo: "" });
    setDialogOpen(true);
  };

  const handleOpenEdit = (profesorado: Profesorado) => {
    setEditingProfesorado(profesorado);
    form.reset({
      nombre: profesorado.nombre,
      codigo: profesorado.codigo || "",
    });
    setDialogOpen(true);
  };

  const handleOpenDelete = (profesorado: Profesorado) => {
    setDeletingProfesorado(profesorado);
    setDeleteDialogOpen(true);
  };

  const onSubmit = (data: ProfesoradoFormData) => {
    if (editingProfesorado) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <Layout
      title="Gestión de Profesorados"
      breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Profesorados" }]}
    >
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button onClick={handleOpenCreate} data-testid="button-add-profesorado">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Profesorado
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Lista de Profesorados</CardTitle>
            <CardDescription>
              {profesorados?.length || 0} profesorados registrados
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : profesorados?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Building2 className="h-16 w-16 text-muted-foreground/50 mb-4" />
                <p className="text-lg font-medium text-muted-foreground">No hay profesorados registrados</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Agregue un profesorado para comenzar
                </p>
                <Button variant="outline" className="mt-4" onClick={handleOpenCreate}>
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar Profesorado
                </Button>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Código</TableHead>
                      <TableHead>Creado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profesorados?.map((profesorado) => (
                      <TableRow key={profesorado.id} data-testid={`row-profesorado-${profesorado.id}`}>
                        <TableCell className="font-medium">{profesorado.nombre}</TableCell>
                        <TableCell>{profesorado.codigo || "-"}</TableCell>
                        <TableCell>
                          {profesorado.createdAt
                            ? format(new Date(profesorado.createdAt), "dd/MM/yyyy", { locale: es })
                            : "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenEdit(profesorado)}
                              data-testid={`button-edit-${profesorado.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenDelete(profesorado)}
                              data-testid={`button-delete-${profesorado.id}`}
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
              {editingProfesorado ? "Editar Profesorado" : "Agregar Profesorado"}
            </DialogTitle>
            <DialogDescription>
              {editingProfesorado
                ? "Modifique los datos del profesorado"
                : "Complete los datos del nuevo profesorado"}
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
                  {editingProfesorado ? "Guardar Cambios" : "Crear"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Profesorado</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Está seguro que desea eliminar el profesorado{" "}
              <span className="font-medium">{deletingProfesorado?.nombre}</span>?
              Esta acción eliminará también todas las materias asociadas.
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
