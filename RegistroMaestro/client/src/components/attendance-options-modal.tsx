import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Check, X, Clock, LogOut, Minus } from "lucide-react";
import type { Alumno, EstadoAsistencia } from "@shared/schema";

interface AttendanceOptionsModalProps {
  open: boolean;
  onClose: () => void;
  alumno: Alumno | null;
  currentStatus?: EstadoAsistencia;
  currentHora?: string;
  currentObservacion?: string;
  onSave: (status: EstadoAsistencia, hora?: string, observacion?: string) => void;
}

const statusOptions: { value: EstadoAsistencia; label: string; icon: typeof Check; description: string }[] = [
  { value: "presente", label: "Presente", icon: Check, description: "Asistió normalmente" },
  { value: "ausente", label: "Ausente", icon: X, description: "No asistió" },
  { value: "media_falta", label: "Media Falta", icon: Minus, description: "Cuenta como 1/2 ausencia" },
  { value: "un_cuarto", label: "1/4 Falta", icon: Minus, description: "Cuenta como 1/4 ausencia" },
  { value: "tarde", label: "Llegada Tarde", icon: Clock, description: "Llegó después de horario" },
  { value: "retiro_anticipado", label: "Retiro Anticipado", icon: LogOut, description: "Se retiró antes" },
];

export function AttendanceOptionsModal({
  open,
  onClose,
  alumno,
  currentStatus,
  currentHora,
  currentObservacion,
  onSave,
}: AttendanceOptionsModalProps) {
  const [status, setStatus] = useState<EstadoAsistencia>(currentStatus || "presente");
  const [hora, setHora] = useState(currentHora || "");
  const [observacion, setObservacion] = useState(currentObservacion || "");

  const handleStatusChange = (value: string) => {
    setStatus(value as EstadoAsistencia);
    if (value !== "tarde" && value !== "retiro_anticipado") {
      setHora("");
    }
  };

  const handleSave = () => {
    onSave(status, hora || undefined, observacion || undefined);
    onClose();
  };

  const getInitials = () => {
    if (!alumno) return "";
    return `${alumno.apellido?.[0] || ""}${alumno.nombre?.[0] || ""}`.toUpperCase();
  };

  const needsTime = status === "tarde" || status === "retiro_anticipado";

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Opciones de Asistencia</DialogTitle>
          <DialogDescription>
            Configure el estado de asistencia del alumno
          </DialogDescription>
        </DialogHeader>

        {alumno && (
          <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
            <Avatar className="w-12 h-12">
              {alumno.fotoUrl ? (
                <AvatarImage src={alumno.fotoUrl} alt={`${alumno.nombre} ${alumno.apellido}`} />
              ) : null}
              <AvatarFallback className="bg-primary/10 text-primary">
                {getInitials()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{alumno.apellido}, {alumno.nombre}</p>
              <p className="text-sm text-muted-foreground">DNI: {alumno.dni || "Sin DNI"}</p>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div className="space-y-3">
            <Label>Estado de Asistencia</Label>
            <RadioGroup value={status} onValueChange={handleStatusChange} className="grid grid-cols-2 gap-2">
              {statusOptions.map((option) => (
                <Label
                  key={option.value}
                  htmlFor={option.value}
                  className={`flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-colors ${
                    status === option.value
                      ? "border-primary bg-primary/5"
                      : "border-muted hover:bg-muted/50"
                  }`}
                >
                  <RadioGroupItem value={option.value} id={option.value} className="sr-only" />
                  <option.icon className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-sm">{option.label}</p>
                  </div>
                </Label>
              ))}
            </RadioGroup>
          </div>

          {needsTime && (
            <div className="space-y-2">
              <Label htmlFor="hora">
                {status === "tarde" ? "Hora de llegada" : "Hora de retiro"}
              </Label>
              <Input
                id="hora"
                type="time"
                value={hora}
                onChange={(e) => setHora(e.target.value)}
                data-testid="input-hora"
              />
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="observacion">Observación</Label>
              <span className="text-xs text-muted-foreground">{observacion.length}/500</span>
            </div>
            <Textarea
              id="observacion"
              placeholder="Agregar una observación (opcional)"
              value={observacion}
              onChange={(e) => setObservacion(e.target.value.slice(0, 500))}
              rows={3}
              data-testid="input-observacion"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={onClose} data-testid="button-cancel">
            Cancelar
          </Button>
          <Button onClick={handleSave} data-testid="button-save-attendance">
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
