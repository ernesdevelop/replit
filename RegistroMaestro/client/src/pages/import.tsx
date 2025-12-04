import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Download,
  Trash2,
} from "lucide-react";

interface ImportResult {
  totalRows: number;
  created: number;
  updated: number;
  skipped: number;
  errors: { row: number; message: string }[];
}

export default function ImportPage() {
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any[] | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const importMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("No file selected");
      
      const formData = new FormData();
      formData.append("file", file);
      
      const response = await fetch("/api/alumnos/import", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Error al importar");
      }
      
      return response.json();
    },
    onSuccess: (data: ImportResult) => {
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ["/api/alumnos"] });
      queryClient.invalidateQueries({ queryKey: ["/api/profesorados"] });
      queryClient.invalidateQueries({ queryKey: ["/api/materias"] });
      toast({
        title: "Importación completada",
        description: `${data.created} creados, ${data.updated} actualizados`,
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error en la importación",
        description: error.message,
      });
    },
  });

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const processFile = async (selectedFile: File) => {
    setFile(selectedFile);
    setResult(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const XLSX = await import("xlsx");
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as any[][];
        
        if (jsonData.length > 0) {
          setColumns(jsonData[0] as string[]);
          const rows = jsonData.slice(1, 11).map((row) => {
            const obj: Record<string, any> = {};
            (jsonData[0] as string[]).forEach((col, idx) => {
              obj[col] = row[idx];
            });
            return obj;
          });
          setPreview(rows);
        }
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Error al leer archivo",
          description: "El archivo no es un Excel válido",
        });
      }
    };
    reader.readAsArrayBuffer(selectedFile);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (
        droppedFile.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
        droppedFile.type === "application/vnd.ms-excel" ||
        droppedFile.name.endsWith(".csv")
      ) {
        processFile(droppedFile);
      } else {
        toast({
          variant: "destructive",
          title: "Formato no válido",
          description: "Solo se aceptan archivos .xlsx, .xls o .csv",
        });
      }
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleClear = () => {
    setFile(null);
    setPreview(null);
    setColumns([]);
    setResult(null);
  };

  const downloadTemplate = () => {
    const templateData = [
      ["apellido", "nombre", "dni", "materia", "profesorado", "foto_url", "curso", "division", "ano"],
      ["García", "Juan", "12345678", "Matemáticas", "Ciencias Exactas", "", "1ero", "A", "2025"],
      ["López", "María", "23456789", "Física", "Ciencias Exactas", "", "2do", "B", "2025"],
    ];

    import("xlsx").then((XLSX) => {
      const ws = XLSX.utils.aoa_to_sheet(templateData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Alumnos");
      XLSX.writeFile(wb, "plantilla_alumnos.xlsx");
    });
  };

  const requiredColumns = ["apellido", "nombre", "dni", "materia", "profesorado"];
  const hasRequiredColumns = requiredColumns.every((col) =>
    columns.some((c) => c.toLowerCase() === col.toLowerCase())
  );

  return (
    <Layout
      title="Importar desde Excel"
      breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Importar" }]}
    >
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              Importar Alumnos
            </CardTitle>
            <CardDescription>
              Cargue un archivo Excel o CSV con los datos de los alumnos
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button variant="outline" onClick={downloadTemplate} data-testid="button-download-template">
                <Download className="h-4 w-4 mr-2" />
                Descargar Plantilla
              </Button>
            </div>

            <div
              className={`relative border-2 border-dashed rounded-lg p-12 transition-colors ${
                dragActive
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-muted-foreground/50"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileSelect}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                data-testid="input-file"
              />
              <div className="text-center">
                <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium mb-1">
                  Arrastra un archivo aquí o haz clic para seleccionar
                </p>
                <p className="text-sm text-muted-foreground">
                  Formatos aceptados: .xlsx, .xls, .csv
                </p>
              </div>
            </div>

            {file && (
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="h-8 w-8 text-primary" />
                  <div>
                    <p className="font-medium">{file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(file.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={handleClear}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {preview && preview.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Vista Previa</CardTitle>
              <CardDescription>
                Primeras {preview.length} filas del archivo
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!hasRequiredColumns && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Columnas faltantes</AlertTitle>
                  <AlertDescription>
                    El archivo debe contener las columnas: {requiredColumns.join(", ")}
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex flex-wrap gap-2">
                {columns.map((col) => (
                  <Badge
                    key={col}
                    variant={
                      requiredColumns.some((r) => r.toLowerCase() === col.toLowerCase())
                        ? "default"
                        : "secondary"
                    }
                  >
                    {col}
                  </Badge>
                ))}
              </div>

              <ScrollArea className="h-[300px] rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {columns.map((col) => (
                        <TableHead key={col}>{col}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.map((row, idx) => (
                      <TableRow key={idx}>
                        {columns.map((col) => (
                          <TableCell key={col}>{row[col] || "-"}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>

              <Button
                className="w-full"
                onClick={() => importMutation.mutate()}
                disabled={!hasRequiredColumns || importMutation.isPending}
                data-testid="button-import"
              >
                {importMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Importando...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Importar Datos
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {result && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                Resultado de la Importación
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-muted rounded-lg text-center">
                  <p className="text-2xl font-bold">{result.totalRows}</p>
                  <p className="text-sm text-muted-foreground">Total filas</p>
                </div>
                <div className="p-4 bg-green-500/10 rounded-lg text-center">
                  <p className="text-2xl font-bold text-green-600">{result.created}</p>
                  <p className="text-sm text-muted-foreground">Creados</p>
                </div>
                <div className="p-4 bg-blue-500/10 rounded-lg text-center">
                  <p className="text-2xl font-bold text-blue-600">{result.updated}</p>
                  <p className="text-sm text-muted-foreground">Actualizados</p>
                </div>
                <div className="p-4 bg-yellow-500/10 rounded-lg text-center">
                  <p className="text-2xl font-bold text-yellow-600">{result.skipped}</p>
                  <p className="text-sm text-muted-foreground">Omitidos</p>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-destructive" />
                    Errores ({result.errors.length})
                  </h4>
                  <ScrollArea className="h-[200px] rounded-md border p-4">
                    <ul className="space-y-2">
                      {result.errors.map((error, idx) => (
                        <li key={idx} className="text-sm">
                          <span className="font-medium">Fila {error.row}:</span>{" "}
                          <span className="text-muted-foreground">{error.message}</span>
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                </div>
              )}

              <Button variant="outline" onClick={handleClear} className="w-full">
                Importar Otro Archivo
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Instrucciones</CardTitle>
          </CardHeader>
          <CardContent className="prose prose-sm dark:prose-invert max-w-none">
            <h4>Columnas Requeridas</h4>
            <ul>
              <li><strong>apellido</strong> - Apellido del alumno (obligatorio)</li>
              <li><strong>nombre</strong> - Nombre del alumno (obligatorio)</li>
              <li><strong>dni</strong> - Documento de identidad (obligatorio, clave única)</li>
              <li><strong>materia</strong> - Nombre de la materia (obligatorio)</li>
              <li><strong>profesorado</strong> - Nombre del profesorado (obligatorio)</li>
            </ul>

            <h4>Columnas Opcionales</h4>
            <ul>
              <li><strong>foto_url</strong> - URL de la foto del alumno</li>
              <li><strong>curso</strong> - Grado (1ero, 2do, 3ero, 4to)</li>
              <li><strong>division</strong> - División del curso (A, B, C, etc.)</li>
              <li><strong>ano</strong> - Año lectivo</li>
            </ul>

            <h4>Comportamiento</h4>
            <ul>
              <li>Si el DNI ya existe, se actualizan los datos del alumno</li>
              <li>Las materias y profesorados se crean automáticamente si no existen</li>
              <li>Los errores no interrumpen la importación de otras filas</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
