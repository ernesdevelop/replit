import { useState, useRef, forwardRef, useImperativeHandle } from "react";
import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Check,
  X,
  MoreHorizontal,
  Clock,
  LogOut,
  User,
} from "lucide-react";
import type { Alumno, EstadoAsistencia } from "@shared/schema";

interface AttendanceCardProps {
  alumno: Alumno;
  currentStatus?: EstadoAsistencia;
  onSwipeRight: () => void;
  onSwipeLeft: () => void;
  onOpenOptions: () => void;
  isTop?: boolean;
}

export interface AttendanceCardRef {
  swipeRight: () => void;
  swipeLeft: () => void;
}

const SWIPE_THRESHOLD = 100;
const ROTATION_FACTOR = 15;

const statusConfig: Record<EstadoAsistencia, { label: string; className: string; icon: typeof Check }> = {
  presente: { label: "Presente", className: "bg-green-500/10 text-green-600 dark:text-green-400", icon: Check },
  ausente: { label: "Ausente", className: "bg-red-500/10 text-red-600 dark:text-red-400", icon: X },
  media_falta: { label: "Media Falta", className: "bg-orange-500/10 text-orange-600 dark:text-orange-400", icon: Clock },
  un_cuarto: { label: "1/4 Falta", className: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400", icon: Clock },
  tarde: { label: "Tarde", className: "bg-blue-500/10 text-blue-600 dark:text-blue-400", icon: Clock },
  retiro_anticipado: { label: "Retiro", className: "bg-purple-500/10 text-purple-600 dark:text-purple-400", icon: LogOut },
};

export const AttendanceCard = forwardRef<AttendanceCardRef, AttendanceCardProps>(
  ({ alumno, currentStatus, onSwipeRight, onSwipeLeft, onOpenOptions, isTop = false }, ref) => {
    const [exitDirection, setExitDirection] = useState<"left" | "right" | null>(null);
    const x = useMotionValue(0);
    const rotate = useTransform(x, [-200, 0, 200], [-ROTATION_FACTOR, 0, ROTATION_FACTOR]);
    const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0.5, 1, 1, 1, 0.5]);

    const presentOpacity = useTransform(x, [0, SWIPE_THRESHOLD], [0, 1]);
    const absentOpacity = useTransform(x, [-SWIPE_THRESHOLD, 0], [1, 0]);

    const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (info.offset.x > SWIPE_THRESHOLD) {
        setExitDirection("right");
        onSwipeRight();
      } else if (info.offset.x < -SWIPE_THRESHOLD) {
        setExitDirection("left");
        onSwipeLeft();
      }
    };

    useImperativeHandle(ref, () => ({
      swipeRight: () => {
        setExitDirection("right");
        onSwipeRight();
      },
      swipeLeft: () => {
        setExitDirection("left");
        onSwipeLeft();
      },
    }));

    const getInitials = () => {
      return `${alumno.apellido?.[0] || ""}${alumno.nombre?.[0] || ""}`.toUpperCase();
    };

    const statusInfo = currentStatus ? statusConfig[currentStatus] : null;

    return (
      <motion.div
        className="absolute w-full"
        style={{ x, rotate, opacity }}
        drag={isTop ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.7}
        onDragEnd={handleDragEnd}
        animate={
          exitDirection
            ? { x: exitDirection === "right" ? 400 : -400, opacity: 0 }
            : { x: 0 }
        }
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <Card 
          className="w-80 h-[26rem] mx-auto cursor-grab active:cursor-grabbing relative overflow-visible"
          data-testid={`card-student-${alumno.id}`}
        >
          <motion.div
            className="absolute -top-4 -right-4 z-10 flex items-center gap-2 px-4 py-2 rounded-full bg-green-500 text-white font-semibold shadow-lg"
            style={{ opacity: presentOpacity }}
          >
            <Check className="w-5 h-5" />
            <span>Presente</span>
          </motion.div>

          <motion.div
            className="absolute -top-4 -left-4 z-10 flex items-center gap-2 px-4 py-2 rounded-full bg-red-500 text-white font-semibold shadow-lg"
            style={{ opacity: absentOpacity }}
          >
            <X className="w-5 h-5" />
            <span>Ausente</span>
          </motion.div>

          {statusInfo && (
            <div className="absolute top-3 right-3 z-10">
              <Badge className={statusInfo.className}>
                <statusInfo.icon className="w-3 h-3 mr-1" />
                {statusInfo.label}
              </Badge>
            </div>
          )}

          <div className="flex flex-col items-center justify-center h-full p-6 pt-8">
            <Avatar className="w-40 h-40 border-4 border-muted mb-6">
              {alumno.fotoUrl ? (
                <AvatarImage src={alumno.fotoUrl} alt={`${alumno.nombre} ${alumno.apellido}`} />
              ) : null}
              <AvatarFallback className="text-4xl font-semibold bg-primary/10 text-primary">
                {getInitials()}
              </AvatarFallback>
            </Avatar>

            <div className="text-center space-y-2">
              <h3 className="text-xl font-semibold">
                {alumno.apellido}, {alumno.nombre}
              </h3>
              <p className="text-sm text-muted-foreground">
                DNI: {alumno.dni || "Sin DNI"}
              </p>
            </div>

            <div className="flex items-center gap-4 mt-auto pt-6">
              <Button
                variant="outline"
                size="lg"
                className="w-14 h-14 rounded-full border-2 border-red-500/50 text-red-500"
                onClick={(e) => {
                  e.stopPropagation();
                  setExitDirection("left");
                  onSwipeLeft();
                }}
                data-testid="button-mark-absent"
                aria-label="Marcar ausente"
              >
                <X className="w-6 h-6" />
              </Button>

              <Button
                variant="outline"
                size="icon"
                className="w-12 h-12 rounded-full"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenOptions();
                }}
                data-testid="button-more-options"
                aria-label="Más opciones"
              >
                <MoreHorizontal className="w-5 h-5" />
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="w-14 h-14 rounded-full border-2 border-green-500/50 text-green-500"
                onClick={(e) => {
                  e.stopPropagation();
                  setExitDirection("right");
                  onSwipeRight();
                }}
                data-testid="button-mark-present"
                aria-label="Marcar presente"
              >
                <Check className="w-6 h-6" />
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>
    );
  }
);

AttendanceCard.displayName = "AttendanceCard";
