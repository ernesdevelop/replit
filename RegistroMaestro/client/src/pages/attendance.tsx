import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { AttendanceCard, type AttendanceCardRef } from "@/components/attendance-card";
import { AttendanceOptionsModal } from "@/components/attendance-options-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Save,
  Loader2,
  Users,
  Check,
  X,
  RotateCcw,
} from "lucide-react";
import type { Profesorado, Materia, Curso, Alumno, EstadoAsistencia } from "@shared/schema";
import { cn } from "@/lib/utils";

interface AttendanceRecord {
  alumnoId: number;
  estado: EstadoAsistencia;
  horaEvento?: string;
  observacion?: string;
}

type SelectionStep = "profesorado" | "materia" | "curso" | "attendance";

export default function AttendancePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const [step, setStep] = useState<SelectionStep>("profesorado");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedProfesorado, setSelectedProfesorado] = useState<Profesorado | null>(null);
  const [selectedMateria, setSelectedMateria] = useState<Materia | null>(null);
  const [selectedCurso, setSelectedCurso] = useState<Curso | null>(null);
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [attendanceRecords, setAttendanceRecords] = useState<Map<number, AttendanceRecord>>(new Map());
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAlumno, setSelectedAlumno] = useState<Alumno | null>(null);
  
  const cardRef = useRef<AttendanceCardRef>(null);

  const { data: profesorados, isLoading: loadingProfesorados } = useQuery<Profesorado[]>({
    queryKey: ["/api/profesorados"],
  });

  const { data: materias, isLoading: loadingMaterias } = useQuery<Materia[]>({
    queryKey: ["/api/materias", { profesoradoId: selectedProfesorado?.id }],
    enabled: !!selectedProfesorado,
  });

  const { data: cursos, isLoading: loadingCursos } = useQuery<Curso[]>({
    queryKey: ["/api/cursos"],
    enabled: !!selectedMateria,
  });

  const { data: alumnos, isLoading: loadingAlumnos } = useQuery<Alumno[]>({
    queryKey: ["/api/alumnos", { cursoId: selectedCurso?.id }],
    enabled: !!selectedCurso,
  });

  const { data: existingAttendance } = useQuery<any[]>({
    queryKey: ["/api/asistencias", {
      fecha: format(selectedDate, "yyyy-MM-dd"),
      materiaId: selectedMateria?.id,
      cursoId: selectedCurso?.id,
    }],
    enabled: !!selectedMateria && !!selectedCurso,
  });

  useEffect(() => {
    if (existingAttendance && alumnos) {
      const records = new Map<number, AttendanceRecord>();
      existingAttendance.forEach((a: any) => {
        records.set(a.alumnoId, {
          alumnoId: a.alumnoId,
          estado: a.estado,
          horaEvento: a.horaEvento,
          observacion: a.observacion,
        });
      });
      setAttendanceRecords(records);
    }
  }, [existingAttendance, alumnos]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const asistencias = Array.from(attendanceRecords.values());
      return apiRequest("POST", "/api/asistencias/bulk", {
        fecha: format(selectedDate, "yyyy-MM-dd"),
        materiaId: selectedMateria!.id,
        cursoId: selectedCurso!.id,
        asistencias,
      });
    },
    onSuccess: () => {
      toast({
        title: "Asistencia guardada",
        description: `Se guardaron ${attendanceRecords.size} registros de asistencia`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/asistencias"] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error al guardar",
        description: error.message || "No se pudo guardar la asistencia",
      });
    },
  });

  const handleSwipeRight = (alumno: Alumno) => {
    setAttendanceRecords((prev) => {
      const updated = new Map(prev);
      updated.set(alumno.id, { alumnoId: alumno.id, estado: "presente" });
      return updated;
    });
    goToNextStudent();
  };

  const handleSwipeLeft = (alumno: Alumno) => {
    setAttendanceRecords((prev) => {
      const updated = new Map(prev);
      updated.set(alumno.id, { alumnoId: alumno.id, estado: "ausente" });
      return updated;
    });
    goToNextStudent();
  };

  const handleOpenOptions = (alumno: Alumno) => {
    setSelectedAlumno(alumno);
    setModalOpen(true);
  };

  const handleSaveOptions = (estado: EstadoAsistencia, horaEvento?: string, observacion?: string) => {
    if (selectedAlumno) {
      setAttendanceRecords((prev) => {
        const updated = new Map(prev);
        updated.set(selectedAlumno.id, {
          alumnoId: selectedAlumno.id,
          estado,
          horaEvento,
          observacion,
        });
        return updated;
      });
      goToNextStudent();
    }
  };

  const goToNextStudent = () => {
    if (alumnos && currentIndex < alumnos.length - 1) {
      setTimeout(() => setCurrentIndex((prev) => prev + 1), 300);
    }
  };

  const goToPreviousStudent = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleBack = () => {
    if (step === "materia") {
      setStep("profesorado");
      setSelectedProfesorado(null);
    } else if (step === "curso") {
      setStep("materia");
      setSelectedMateria(null);
    } else if (step === "attendance") {
      setStep("curso");
      setSelectedCurso(null);
      setCurrentIndex(0);
      setAttendanceRecords(new Map());
    }
  };

  const resetAttendance = () => {
    setCurrentIndex(0);
    setAttendanceRecords(new Map());
  };

  const markedCount = attendanceRecords.size;
  const totalCount = alumnos?.length || 0;
  const progress = totalCount > 0 ? (markedCount / totalCount) * 100 : 0;

  const presentCount = Array.from(attendanceRecords.values()).filter((r) => r.estado === "presente").length;
  const absentCount = Array.from(attendanceRecords.values()).filter((r) => r.estado === "ausente").length;
  const otherCount = markedCount - presentCount - absentCount;

  const currentAlumno = alumnos?.[currentIndex];
  const currentRecord = currentAlumno ? attendanceRecords.get(currentAlumno.id) : undefined;

  const renderBreadcrumbs = () => {
    const crumbs = [{ label: "Asistencia", href: "/asistencia" }];
    if (selectedProfesorado) crumbs.push({ label: selectedProfesorado.nombre });
    if (selectedMateria) crumbs.push({ label: selectedMateria.nombre });
    if (selectedCurso) crumbs.push({ label: `${selectedCurso.grado} ${selectedCurso.division}` });
    return crumbs;
  };

  const renderSelectionStep = () => {
    if (step === "profesorado") {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Seleccionar Profesorado</CardTitle>
            <CardDescription>Elija el profesorado para tomar asistencia</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingProfesorados ? (
              <div className="grid gap-3 md:grid-cols-2">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-16 rounded-md" />
                ))}
              </div>
            ) : profesorados?.length === 0 ? (
              <div className="text-center py-8">
                <Users className="mx-auto h-12 w-12 text-muted-foreground/50 mb-3" />
                <p className="text-muted-foreground">No hay profesorados registrados</p>
                <Button variant="outline" className="mt-4" asChild>
                  <a href="/profesorados">Agregar Profesorado</a>
                </Button>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {profesorados?.map((prof) => (
                  <Button
                    key={prof.id}
                    variant="outline"
                    className="h-auto py-4 justify-start"
                    onClick={() => {
                      setSelectedProfesorado(prof);
                      setStep("materia");
                    }}
                    data-testid={`select-profesorado-${prof.id}`}
                  >
                    <div className="text-left">
                      <p className="font-medium">{prof.nombre}</p>
                      {prof.codigo && (
                        <p className="text-xs text-muted-foreground">{prof.codigo}</p>
                      )}
                    </div>
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      );
    }

    if (step === "materia") {
      return (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={handleBack}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div>
                <CardTitle>Seleccionar Materia</CardTitle>
                <CardDescription>{selectedProfesorado?.nombre}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loadingMaterias ? (
              <div className="grid gap-3 md:grid-cols-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 rounded-md" />
                ))}
              </div>
            ) : materias?.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No hay materias en este profesorado</p>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {materias?.map((mat) => (
                  <Button
                    key={mat.id}
                    variant="outline"
                    className="h-auto py-4 justify-start"
                    onClick={() => {
                      setSelectedMateria(mat);
                      setStep("curso");
                    }}
                    data-testid={`select-materia-${mat.id}`}
                  >
                    <div className="text-left">
                      <p className="font-medium">{mat.nombre}</p>
                      {mat.codigo && (
                        <p className="text-xs text-muted-foreground">{mat.codigo}</p>
                      )}
                    </div>
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      );
    }

    if (step === "curso") {
      return (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={handleBack}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div>
                <CardTitle>Seleccionar Curso</CardTitle>
                <CardDescription>
                  {selectedProfesorado?.nombre} - {selectedMateria?.nombre}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <Label>Fecha de Asistencia</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal mt-2",
                      !selectedDate && "text-muted-foreground"
                    )}
                    data-testid="button-select-date"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(selectedDate, "PPP", { locale: es })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    locale={es}
                    data-testid="calendar-date"
                  />
                </PopoverContent>
              </Popover>
            </div>

            {loadingCursos ? (
              <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-20 rounded-md" />
                ))}
              </div>
            ) : cursos?.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No hay cursos registrados</p>
              </div>
            ) : (
              <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
                {cursos?.map((curso) => (
                  <Button
                    key={curso.id}
                    variant="outline"
                    className="h-auto py-4 flex-col"
                    onClick={() => {
                      setSelectedCurso(curso);
                      setStep("attendance");
                    }}
                    data-testid={`select-curso-${curso.id}`}
                  >
                    <p className="font-semibold text-lg">{curso.grado}</p>
                    <p className="text-sm text-muted-foreground">{curso.division}</p>
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      );
    }

    return null;
  };

  if (step !== "attendance") {
    return (
      <Layout title="Tomar Asistencia" breadcrumbs={renderBreadcrumbs()}>
        {renderSelectionStep()}
      </Layout>
    );
  }

  return (
    <Layout breadcrumbs={renderBreadcrumbs()}>
      <div className="max-w-md mx-auto">
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="sm" onClick={handleBack}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Volver
          </Button>
          <Badge variant="outline">
            {format(selectedDate, "dd/MM/yyyy")}
          </Badge>
        </div>

        <Card className="mb-4">
          <CardContent className="py-3">
            <div className="flex items-center justify-between gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-500" />
                <span>{presentCount}</span>
              </div>
              <div className="flex items-center gap-2">
                <X className="h-4 w-4 text-red-500" />
                <span>{absentCount}</span>
              </div>
              <div className="flex-1">
                <Progress value={progress} className="h-2" />
              </div>
              <span className="text-muted-foreground">
                {markedCount}/{totalCount}
              </span>
            </div>
          </CardContent>
        </Card>

        {loadingAlumnos ? (
          <Card className="h-[26rem] flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </Card>
        ) : !alumnos?.length ? (
          <Card className="h-[26rem] flex flex-col items-center justify-center">
            <Users className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <p className="text-lg font-medium text-muted-foreground">No hay alumnos en este curso</p>
            <p className="text-sm text-muted-foreground mt-1">Agregue alumnos para tomar asistencia</p>
          </Card>
        ) : currentIndex >= alumnos.length ? (
          <Card className="h-[26rem] flex flex-col items-center justify-center">
            <Check className="h-16 w-16 text-green-500 mb-4" />
            <p className="text-lg font-medium">Asistencia Completada</p>
            <p className="text-sm text-muted-foreground mt-1">
              {markedCount} de {totalCount} alumnos marcados
            </p>
            <div className="flex gap-2 mt-6">
              <Button variant="outline" onClick={resetAttendance}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Reiniciar
              </Button>
              <Button
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending}
                data-testid="button-save-all"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Guardar Todo
              </Button>
            </div>
          </Card>
        ) : (
          <div className="relative h-[26rem]">
            {alumnos.slice(currentIndex, currentIndex + 3).reverse().map((alumno, idx, arr) => (
              <AttendanceCard
                key={alumno.id}
                ref={idx === arr.length - 1 ? cardRef : undefined}
                alumno={alumno}
                currentStatus={attendanceRecords.get(alumno.id)?.estado}
                isTop={idx === arr.length - 1}
                onSwipeRight={() => handleSwipeRight(alumno)}
                onSwipeLeft={() => handleSwipeLeft(alumno)}
                onOpenOptions={() => handleOpenOptions(alumno)}
              />
            ))}
          </div>
        )}

        <div className="flex items-center justify-between mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={goToPreviousStudent}
            disabled={currentIndex === 0}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Anterior
          </Button>
          
          <span className="text-sm text-muted-foreground">
            {Math.min(currentIndex + 1, totalCount)} de {totalCount}
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={goToNextStudent}
            disabled={!alumnos || currentIndex >= alumnos.length - 1}
          >
            Siguiente
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>

        {markedCount > 0 && currentIndex < (alumnos?.length || 0) && (
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t md:relative md:mt-6 md:border-0 md:p-0 md:bg-transparent">
            <Button
              className="w-full"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
              data-testid="button-save-partial"
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Guardar {markedCount} registros
            </Button>
          </div>
        )}
      </div>

      <AttendanceOptionsModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        alumno={selectedAlumno}
        currentStatus={selectedAlumno ? attendanceRecords.get(selectedAlumno.id)?.estado : undefined}
        currentHora={selectedAlumno ? attendanceRecords.get(selectedAlumno.id)?.horaEvento : undefined}
        currentObservacion={selectedAlumno ? attendanceRecords.get(selectedAlumno.id)?.observacion : undefined}
        onSave={handleSaveOptions}
      />
    </Layout>
  );
}
