import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, date, time, pgEnum, serial, bigserial, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const roleEnum = pgEnum("role", ["superadmin", "admin", "preceptor"]);
export const gradoEnum = pgEnum("grado", ["1ero", "2do", "3ero", "4to"]);
export const estadoAsistenciaEnum = pgEnum("estado_asistencia", [
  "presente", "ausente", "media_falta", "un_cuarto", "tarde", "retiro_anticipado"
]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  fullName: varchar("full_name", { length: 255 }),
  role: roleEnum("role").notNull().default("preceptor"),
  email: varchar("email", { length: 255 }),
  forcePasswordChange: boolean("force_password_change").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  lastLogin: timestamp("last_login"),
});

export const usersRelations = relations(users, ({ many }) => ({
  asistencias: many(asistencias),
}));

export const profesorados = pgTable("profesorados", {
  id: serial("id").primaryKey(),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  codigo: varchar("codigo", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const profesoradosRelations = relations(profesorados, ({ many }) => ({
  materias: many(materias),
}));

export const materias = pgTable("materias", {
  id: serial("id").primaryKey(),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  profesoradoId: integer("profesorado_id").notNull().references(() => profesorados.id, { onDelete: "cascade" }),
  codigo: varchar("codigo", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const materiasRelations = relations(materias, ({ one, many }) => ({
  profesorado: one(profesorados, {
    fields: [materias.profesoradoId],
    references: [profesorados.id],
  }),
  asistencias: many(asistencias),
}));

export const cursos = pgTable("cursos", {
  id: serial("id").primaryKey(),
  grado: gradoEnum("grado").notNull(),
  division: varchar("division", { length: 10 }).notNull(),
  ano: integer("ano").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueGradoDivisionAno: unique().on(table.grado, table.division, table.ano),
}));

export const cursosRelations = relations(cursos, ({ many }) => ({
  cursoAlumnos: many(cursoAlumnos),
  asistencias: many(asistencias),
}));

export const alumnos = pgTable("alumnos", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  apellido: varchar("apellido", { length: 255 }).notNull(),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  dni: varchar("dni", { length: 30 }).unique(),
  fotoUrl: varchar("foto_url", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const alumnosRelations = relations(alumnos, ({ many }) => ({
  cursoAlumnos: many(cursoAlumnos),
  asistencias: many(asistencias),
}));

export const cursoAlumnos = pgTable("curso_alumnos", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  cursoId: integer("curso_id").notNull().references(() => cursos.id, { onDelete: "cascade" }),
  alumnoId: integer("alumno_id").notNull().references(() => alumnos.id, { onDelete: "cascade" }),
  fechaInscripcion: date("fecha_inscripcion"),
}, (table) => ({
  uniqueCursoAlumno: unique().on(table.cursoId, table.alumnoId),
}));

export const cursoAlumnosRelations = relations(cursoAlumnos, ({ one }) => ({
  curso: one(cursos, {
    fields: [cursoAlumnos.cursoId],
    references: [cursos.id],
  }),
  alumno: one(alumnos, {
    fields: [cursoAlumnos.alumnoId],
    references: [alumnos.id],
  }),
}));

export const asistencias = pgTable("asistencias", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  alumnoId: integer("alumno_id").notNull().references(() => alumnos.id, { onDelete: "cascade" }),
  materiaId: integer("materia_id").notNull().references(() => materias.id, { onDelete: "cascade" }),
  cursoId: integer("curso_id").notNull().references(() => cursos.id, { onDelete: "cascade" }),
  fecha: date("fecha").notNull(),
  estado: estadoAsistenciaEnum("estado").notNull(),
  horaEvento: time("hora_evento"),
  observacion: text("observacion"),
  tomadoPor: integer("tomado_por").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueAsistencia: unique().on(table.alumnoId, table.materiaId, table.cursoId, table.fecha),
}));

export const asistenciasRelations = relations(asistencias, ({ one }) => ({
  alumno: one(alumnos, {
    fields: [asistencias.alumnoId],
    references: [alumnos.id],
  }),
  materia: one(materias, {
    fields: [asistencias.materiaId],
    references: [materias.id],
  }),
  curso: one(cursos, {
    fields: [asistencias.cursoId],
    references: [cursos.id],
  }),
  tomadoPorUser: one(users, {
    fields: [asistencias.tomadoPor],
    references: [users.id],
  }),
}));

export const asistenciaAudit = pgTable("asistencia_audit", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  asistenciaId: integer("asistencia_id"),
  alumnoId: integer("alumno_id"),
  materiaId: integer("materia_id"),
  cursoId: integer("curso_id"),
  fecha: date("fecha"),
  estadoOld: varchar("estado_old", { length: 50 }),
  estadoNew: varchar("estado_new", { length: 50 }),
  observacionOld: text("observacion_old"),
  observacionNew: text("observacion_new"),
  cambiadoPor: integer("cambiado_por"),
  cambiadoEn: timestamp("cambiado_en").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  lastLogin: true,
});

export const insertProfesoradoSchema = createInsertSchema(profesorados).omit({
  id: true,
  createdAt: true,
});

export const insertMateriaSchema = createInsertSchema(materias).omit({
  id: true,
  createdAt: true,
});

export const insertCursoSchema = createInsertSchema(cursos).omit({
  id: true,
  createdAt: true,
});

export const insertAlumnoSchema = createInsertSchema(alumnos).omit({
  id: true,
  createdAt: true,
});

export const insertCursoAlumnoSchema = createInsertSchema(cursoAlumnos).omit({
  id: true,
});

export const insertAsistenciaSchema = createInsertSchema(asistencias).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAsistenciaAuditSchema = createInsertSchema(asistenciaAudit).omit({
  id: true,
  cambiadoEn: true,
});

// Login schema
export const loginSchema = z.object({
  username: z.string().min(1, "Usuario requerido"),
  password: z.string().min(1, "Contraseña requerida"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Contraseña actual requerida"),
  newPassword: z.string().min(4, "Mínimo 4 caracteres"),
  confirmPassword: z.string().min(1, "Confirmar contraseña requerida"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"],
});

// Bulk attendance schema
export const bulkAsistenciaSchema = z.object({
  fecha: z.string(),
  materiaId: z.number(),
  cursoId: z.number(),
  asistencias: z.array(z.object({
    alumnoId: z.number(),
    estado: z.enum(["presente", "ausente", "media_falta", "un_cuarto", "tarde", "retiro_anticipado"]),
    horaEvento: z.string().optional(),
    observacion: z.string().optional(),
  })),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Profesorado = typeof profesorados.$inferSelect;
export type InsertProfesorado = z.infer<typeof insertProfesoradoSchema>;
export type Materia = typeof materias.$inferSelect;
export type InsertMateria = z.infer<typeof insertMateriaSchema>;
export type Curso = typeof cursos.$inferSelect;
export type InsertCurso = z.infer<typeof insertCursoSchema>;
export type Alumno = typeof alumnos.$inferSelect;
export type InsertAlumno = z.infer<typeof insertAlumnoSchema>;
export type CursoAlumno = typeof cursoAlumnos.$inferSelect;
export type InsertCursoAlumno = z.infer<typeof insertCursoAlumnoSchema>;
export type Asistencia = typeof asistencias.$inferSelect;
export type InsertAsistencia = z.infer<typeof insertAsistenciaSchema>;
export type AsistenciaAudit = typeof asistenciaAudit.$inferSelect;
export type InsertAsistenciaAudit = z.infer<typeof insertAsistenciaAuditSchema>;

export type EstadoAsistencia = "presente" | "ausente" | "media_falta" | "un_cuarto" | "tarde" | "retiro_anticipado";
export type Grado = "1ero" | "2do" | "3ero" | "4to";
export type Role = "superadmin" | "admin" | "preceptor";
