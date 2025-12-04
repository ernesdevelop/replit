import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import {
  CalendarIcon,
  Download,
  FileText,
  FileSpreadsheet,
  BarChart3,
  Users,
  BookOpen,
  TrendingUp,
  Check,
  X,
  Clock,
  Loader2,
} from "lucide-react";
import type { Profesorado, Materia, Curso, Alumno } from "@shared/schema";

interface ReportData {
  summary: {
    totalClases: number;
    totalPresentes: number;
    totalAusentes: number;
    porcentajeAsistencia: number;
  };
  details: {
    fecha: string;
    alumno: string;
    dni: string;
    estado: string;
    observacion: string;
  }[];
}

export default function ReportsPage() {
  const { toast } = useToast();
  const [reportType, setReportType] = useState<"materia" | "curso" | "alumno">("materia");
  const [selectedProfesorado, setSelectedProfesorado] = useState<string>("");
  const [selectedMateria, setSelectedMateria] = useState<string>("");
  const [selectedCurso, setSelectedCurso] = useState<string>("");
  const [selectedAlumno, setSelectedAlumno] = useState<string>("");
  const [dateFrom, setDateFrom] = useState<Date>();
  const [dateTo, setDateTo] = useState<Date>();
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: profesorados } = useQuery<Profesorado[]>({
    queryKey: ["/api/profesorados"],
  });

  const { data: materias } = useQuery<Materia[]>({
    queryKey: ["/api/materias", { profesoradoId: selectedProfesorado || undefined }],
    enabled: !!selectedProfesorado || reportType !== "materia",
  });

  const { data: cursos } = useQuery<Curso[]>({
    queryKey: ["/api/cursos"],
  });

  const { data: alumnos } = useQuery<Alumno[]>({
    queryKey: ["/api/alumnos", { cursoId: selectedCurso || undefined }],
    enabled: reportType === "alumno",
  });

  const { data: reportData, isLoading: loadingReport, refetch: fetchReport } = useQuery<ReportData>({
    queryKey: ["/api/reportes", reportType, {
      profesoradoId: selectedProfesorado,
      materiaId: selectedMateria,
      cursoId: selectedCurso,
      alumnoId: selectedAlumno,
      desde: dateFrom ? format(dateFrom, "yyyy-MM-dd") : undefined,
      hasta: dateTo ? format(dateTo, "yyyy-MM-dd") : undefined,
    }],
    enabled: false,
  });

  const handleGenerateReport = async () => {
    if (!dateFrom || !dateTo) {
      toast({
        variant: "destructive",
        title: "Fechas requeridas",
        description: "Seleccione un rango de fechas para el reporte",
      });
      return;
    }

    setIsGenerating(true);
    await fetchReport();
    setIsGenerating(false);
  };

  const handleExport = async (format: "csv" | "pdf") => {
    if (!dateFrom || !dateTo) {
      toast({
        variant: "destructive",
        title: "Fechas requeridas",
        description: "Seleccione un rango de fechas para exportar",
      });
      return;
    }

    const params = new URLSearchParams({
      format,
      desde: format === "csv" || format === "pdf" ? dateFrom.toISOString().split("T")[0] : "",
      hasta: format === "csv" || format === "pdf" ? dateTo.toISOString().split("T")[0] : "",
    });

    if (selectedProfesorado) params.append("profesoradoId", selectedProfesorado);
    if (selectedMateria) params.append("materiaId", selectedMateria);
    if (selectedCurso) params.append("cursoId", selectedCurso);
    if (selectedAlumno) params.append("alumnoId", selectedAlumno);

    const url = `/api/reportes/${reportType}?${params.toString()}`;
    
    try {
      const response = await fetch(url, { credentials: "include" });
      if (!response.ok) throw new Error("Error al generar reporte");
      
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `reporte_${reportType}_${format === "pdf" ? "pdf" : "csv"}.${format === "pdf" ? "pdf" : "csv"}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);

      toast({
        title: "Reporte descargado",
        description: `El reporte se ha descargado en formato ${format.toUpperCase()}`,
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo generar el reporte",
      });
    }
  };

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case "presente":
        return <Badge className="bg-green-500/10 text-green-600"><Check className="w-3 h-3 mr-1" />Presente</Badge>;
      case "ausente":
        return <Badge className="bg-red-500/10 text-red-600"><X className="w-3 h-3 mr-1" />Ausente</Badge>;
      case "tarde":
        return <Badge className="bg-blue-500/10 text-blue-600"><Clock className="w-3 h-3 mr-1" />Tarde</Badge>;
      case "media_falta":
        return <Badge className="bg-orange-500/10 text-orange-600">Media Falta</Badge>;
      case "un_cuarto":
        return <Badge className="bg-yellow-500/10 text-yellow-600">1/4 Falta</Badge>;
      case "retiro_anticipado":
        return <Badge className="bg-purple-500/10 text-purple-600">Retiro</Badge>;
      default:
        return <Badge variant="secondary">{estado}</Badge>;
    }
  };

  return (
    <Layout
      title="Reportes y Estadísticas"
      breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Reportes" }]}
    >
      <div className="space-y-6">
        <Tabs value={reportType} onValueChange={(v) => setReportType(v as typeof reportType)}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="materia" data-testid="tab-materia">
              <BookOpen className="h-4 w-4 mr-2" />
              Por Materia
            </TabsTrigger>
            <TabsTrigger value="curso" data-testid="tab-curso">
              <Users className="h-4 w-4 mr-2" />
              Por Curso
            </TabsTrigger>
            <TabsTrigger value="alumno" data-testid="tab-alumno">
              <TrendingUp className="h-4 w-4 mr-2" />
              Por Alumno
            </TabsTrigger>
          </TabsList>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Filtros del Reporte</CardTitle>
              <CardDescription>
                Seleccione los criterios para generar el reporte
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-2">
                  <Label>Fecha Desde</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !dateFrom && "text-muted-foreground"
                        )}
                        data-testid="button-date-from"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateFrom ? format(dateFrom, "dd/MM/yyyy") : "Seleccionar"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dateFrom}
                        onSelect={setDateFrom}
                        locale={es}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>Fecha Hasta</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !dateTo && "text-muted-foreground"
                        )}
                        data-testid="button-date-to"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateTo ? format(dateTo, "dd/MM/yyyy") : "Seleccionar"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dateTo}
                        onSelect={setDateTo}
                        locale={es}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <TabsContent value="materia" className="mt-0 space-y-4 md:col-span-2">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Profesorado</Label>
                      <Select value={selectedProfesorado} onValueChange={setSelectedProfesorado}>
                        <SelectTrigger data-testid="select-profesorado">
                          <SelectValue placeholder="Seleccionar profesorado" />
                        </SelectTrigger>
                        <SelectContent>
                          {profesorados?.map((p) => (
                            <SelectItem key={p.id} value={p.id.toString()}>{p.nombre}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Materia</Label>
                      <Select value={selectedMateria} onValueChange={setSelectedMateria} disabled={!selectedProfesorado}>
                        <SelectTrigger data-testid="select-materia">
                          <SelectValue placeholder="Seleccionar materia" />
                        </SelectTrigger>
                        <SelectContent>
                          {materias?.map((m) => (
                            <SelectItem key={m.id} value={m.id.toString()}>{m.nombre}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="curso" className="mt-0 space-y-4 md:col-span-2">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Curso</Label>
                      <Select value={selectedCurso} onValueChange={setSelectedCurso}>
                        <SelectTrigger data-testid="select-curso">
                          <SelectValue placeholder="Seleccionar curso" />
                        </SelectTrigger>
                        <SelectContent>
                          {cursos?.map((c) => (
                            <SelectItem key={c.id} value={c.id.toString()}>
                              {c.grado} {c.division} ({c.ano})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Materia (opcional)</Label>
                      <Select value={selectedMateria} onValueChange={setSelectedMateria}>
                        <SelectTrigger data-testid="select-materia-curso">
                          <SelectValue placeholder="Todas las materias" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Todas las materias</SelectItem>
                          {materias?.map((m) => (
                            <SelectItem key={m.id} value={m.id.toString()}>{m.nombre}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="alumno" className="mt-0 space-y-4 md:col-span-2">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Curso</Label>
                      <Select value={selectedCurso} onValueChange={setSelectedCurso}>
                        <SelectTrigger data-testid="select-curso-alumno">
                          <SelectValue placeholder="Seleccionar curso" />
                        </SelectTrigger>
                        <SelectContent>
                          {cursos?.map((c) => (
                            <SelectItem key={c.id} value={c.id.toString()}>
                              {c.grado} {c.division} ({c.ano})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Alumno</Label>
                      <Select value={selectedAlumno} onValueChange={setSelectedAlumno} disabled={!selectedCurso}>
                        <SelectTrigger data-testid="select-alumno">
                          <SelectValue placeholder="Seleccionar alumno" />
                        </SelectTrigger>
                        <SelectContent>
                          {alumnos?.map((a) => (
                            <SelectItem key={a.id} value={a.id.toString()}>
                              {a.apellido}, {a.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </TabsContent>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button
                  variant="outline"
                  onClick={() => handleExport("csv")}
                  disabled={!dateFrom || !dateTo}
                  data-testid="button-export-csv"
                >
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Exportar CSV
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleExport("pdf")}
                  disabled={!dateFrom || !dateTo}
                  data-testid="button-export-pdf"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Exportar PDF
                </Button>
                <Button
                  onClick={handleGenerateReport}
                  disabled={!dateFrom || !dateTo || isGenerating}
                  data-testid="button-generate-report"
                >
                  {isGenerating ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <BarChart3 className="h-4 w-4 mr-2" />
                  )}
                  Generar Reporte
                </Button>
              </div>
            </CardContent>
          </Card>
        </Tabs>

        {loadingReport && (
          <Card>
            <CardContent className="py-6">
              <div className="space-y-4">
                <Skeleton className="h-8 w-1/3" />
                <div className="grid gap-4 md:grid-cols-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-24" />
                  ))}
                </div>
                <Skeleton className="h-[300px]" />
              </div>
            </CardContent>
          </Card>
        )}

        {reportData && (
          <Card>
            <CardHeader>
              <CardTitle>Resultados</CardTitle>
              <CardDescription>
                Período: {dateFrom && format(dateFrom, "dd/MM/yyyy")} - {dateTo && format(dateTo, "dd/MM/yyyy")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-4">
                <div className="p-4 bg-muted rounded-lg text-center">
                  <p className="text-3xl font-bold">{reportData.summary.totalClases}</p>
                  <p className="text-sm text-muted-foreground">Total Clases</p>
                </div>
                <div className="p-4 bg-green-500/10 rounded-lg text-center">
                  <p className="text-3xl font-bold text-green-600">{reportData.summary.totalPresentes}</p>
                  <p className="text-sm text-muted-foreground">Presentes</p>
                </div>
                <div className="p-4 bg-red-500/10 rounded-lg text-center">
                  <p className="text-3xl font-bold text-red-600">{reportData.summary.totalAusentes}</p>
                  <p className="text-sm text-muted-foreground">Ausentes</p>
                </div>
                <div className="p-4 bg-primary/10 rounded-lg text-center">
                  <p className="text-3xl font-bold text-primary">{reportData.summary.porcentajeAsistencia.toFixed(1)}%</p>
                  <p className="text-sm text-muted-foreground">Asistencia</p>
                </div>
              </div>

              {reportData.details.length > 0 && (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Alumno</TableHead>
                        <TableHead>DNI</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Observación</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.details.slice(0, 20).map((row, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{row.fecha}</TableCell>
                          <TableCell className="font-medium">{row.alumno}</TableCell>
                          <TableCell>{row.dni}</TableCell>
                          <TableCell>{getEstadoBadge(row.estado)}</TableCell>
                          <TableCell className="text-muted-foreground">{row.observacion || "-"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {!reportData && !loadingReport && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <BarChart3 className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <p className="text-lg font-medium text-muted-foreground">
                Seleccione los filtros y genere un reporte
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Los resultados aparecerán aquí
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
