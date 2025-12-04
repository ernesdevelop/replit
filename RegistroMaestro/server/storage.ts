import { db } from "./db";
import { eq, and, like, or, desc, sql, gte, lte, inArray } from "drizzle-orm";
import {
  users,
  profesorados,
  materias,
  cursos,
  alumnos,
  cursoAlumnos,
  asistencias,
  asistenciaAudit,
  type User,
  type InsertUser,
  type Profesorado,
  type InsertProfesorado,
  type Materia,
  type InsertMateria,
  type Curso,
  type InsertCurso,
  type Alumno,
  type InsertAlumno,
  type CursoAlumno,
  type InsertCursoAlumno,
  type Asistencia,
  type InsertAsistencia,
  type InsertAsistenciaAudit,
} from "@shared/schema";
import bcrypt from "bcryptjs";

export interface IStorage {
  // Users
  getUserById(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(data: InsertUser): Promise<User>;
  updateUser(id: number, data: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: number): Promise<void>;
  getAllUsers(): Promise<User[]>;
  updateUserPassword(id: number, passwordHash: string, forceChange?: boolean): Promise<void>;
  updateLastLogin(id: number): Promise<void>;

  // Profesorados
  getAllProfesorados(): Promise<Profesorado[]>;
  getProfesoradoById(id: number): Promise<Profesorado | undefined>;
  createProfesorado(data: InsertProfesorado): Promise<Profesorado>;
  updateProfesorado(id: number, data: Partial<InsertProfesorado>): Promise<Profesorado | undefined>;
  deleteProfesorado(id: number): Promise<void>;
  getProfesoradoByNombre(nombre: string): Promise<Profesorado | undefined>;

  // Materias
  getAllMaterias(profesoradoId?: number): Promise<Materia[]>;
  getMateriaById(id: number): Promise<Materia | undefined>;
  createMateria(data: InsertMateria): Promise<Materia>;
  updateMateria(id: number, data: Partial<InsertMateria>): Promise<Materia | undefined>;
  deleteMateria(id: number): Promise<void>;
  getMateriaByNombreAndProfesorado(nombre: string, profesoradoId: number): Promise<Materia | undefined>;

  // Cursos
  getAllCursos(): Promise<Curso[]>;
  getCursoById(id: number): Promise<Curso | undefined>;
  createCurso(data: InsertCurso): Promise<Curso>;
  updateCurso(id: number, data: Partial<InsertCurso>): Promise<Curso | undefined>;
  deleteCurso(id: number): Promise<void>;
  getCursoByGradoDivisionAno(grado: string, division: string, ano: number): Promise<Curso | undefined>;

  // Alumnos
  getAllAlumnos(filters?: { search?: string; cursoId?: number }): Promise<Alumno[]>;
  getAlumnoById(id: number): Promise<Alumno | undefined>;
  getAlumnoByDni(dni: string): Promise<Alumno | undefined>;
  createAlumno(data: InsertAlumno): Promise<Alumno>;
  updateAlumno(id: number, data: Partial<InsertAlumno>): Promise<Alumno | undefined>;
  deleteAlumno(id: number): Promise<void>;
  getAlumnosByCurso(cursoId: number): Promise<Alumno[]>;

  // Curso-Alumnos
  assignAlumnoToCurso(data: InsertCursoAlumno): Promise<CursoAlumno>;
  removeAlumnoFromCurso(cursoId: number, alumnoId: number): Promise<void>;

  // Asistencias
  getAsistencias(filters: { fecha?: string; materiaId?: number; cursoId?: number; alumnoId?: number }): Promise<Asistencia[]>;
  createOrUpdateAsistencia(data: InsertAsistencia): Promise<Asistencia>;
  bulkUpsertAsistencias(asistencias: InsertAsistencia[]): Promise<void>;
  getAsistenciasReport(filters: {
    desde: string;
    hasta: string;
    profesoradoId?: number;
    materiaId?: number;
    cursoId?: number;
    alumnoId?: number;
  }): Promise<any>;

  // Audit
  createAuditLog(data: InsertAsistenciaAudit): Promise<void>;

  // Dashboard
  getDashboardStats(): Promise<{
    totalAlumnos: number;
    totalMaterias: number;
    totalCursos: number;
    totalProfesorados: number;
    asistenciasHoy: number;
    porcentajeAsistenciaHoy: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUserById(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(data: InsertUser): Promise<User> {
    const passwordHash = await bcrypt.hash(data.passwordHash, 10);
    const [user] = await db.insert(users).values({ ...data, passwordHash }).returning();
    return user;
  }

  async updateUser(id: number, data: Partial<InsertUser>): Promise<User | undefined> {
    if (data.passwordHash) {
      data.passwordHash = await bcrypt.hash(data.passwordHash, 10);
    }
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(users.username);
  }

  async updateUserPassword(id: number, password: string, forceChange: boolean = false): Promise<void> {
    const passwordHash = await bcrypt.hash(password, 10);
    await db.update(users).set({ passwordHash, forcePasswordChange: forceChange }).where(eq(users.id, id));
  }

  async updateLastLogin(id: number): Promise<void> {
    await db.update(users).set({ lastLogin: new Date() }).where(eq(users.id, id));
  }

  // Profesorados
  async getAllProfesorados(): Promise<Profesorado[]> {
    return db.select().from(profesorados).orderBy(profesorados.nombre);
  }

  async getProfesoradoById(id: number): Promise<Profesorado | undefined> {
    const [profesorado] = await db.select().from(profesorados).where(eq(profesorados.id, id));
    return profesorado;
  }

  async createProfesorado(data: InsertProfesorado): Promise<Profesorado> {
    const [profesorado] = await db.insert(profesorados).values(data).returning();
    return profesorado;
  }

  async updateProfesorado(id: number, data: Partial<InsertProfesorado>): Promise<Profesorado | undefined> {
    const [profesorado] = await db.update(profesorados).set(data).where(eq(profesorados.id, id)).returning();
    return profesorado;
  }

  async deleteProfesorado(id: number): Promise<void> {
    await db.delete(profesorados).where(eq(profesorados.id, id));
  }

  async getProfesoradoByNombre(nombre: string): Promise<Profesorado | undefined> {
    const [profesorado] = await db.select().from(profesorados).where(eq(profesorados.nombre, nombre));
    return profesorado;
  }

  // Materias
  async getAllMaterias(profesoradoId?: number): Promise<Materia[]> {
    if (profesoradoId) {
      return db.select().from(materias).where(eq(materias.profesoradoId, profesoradoId)).orderBy(materias.nombre);
    }
    return db.select().from(materias).orderBy(materias.nombre);
  }

  async getMateriaById(id: number): Promise<Materia | undefined> {
    const [materia] = await db.select().from(materias).where(eq(materias.id, id));
    return materia;
  }

  async createMateria(data: InsertMateria): Promise<Materia> {
    const [materia] = await db.insert(materias).values(data).returning();
    return materia;
  }

  async updateMateria(id: number, data: Partial<InsertMateria>): Promise<Materia | undefined> {
    const [materia] = await db.update(materias).set(data).where(eq(materias.id, id)).returning();
    return materia;
  }

  async deleteMateria(id: number): Promise<void> {
    await db.delete(materias).where(eq(materias.id, id));
  }

  async getMateriaByNombreAndProfesorado(nombre: string, profesoradoId: number): Promise<Materia | undefined> {
    const [materia] = await db.select().from(materias).where(
      and(eq(materias.nombre, nombre), eq(materias.profesoradoId, profesoradoId))
    );
    return materia;
  }

  // Cursos
  async getAllCursos(): Promise<Curso[]> {
    return db.select().from(cursos).orderBy(desc(cursos.ano), cursos.grado, cursos.division);
  }

  async getCursoById(id: number): Promise<Curso | undefined> {
    const [curso] = await db.select().from(cursos).where(eq(cursos.id, id));
    return curso;
  }

  async createCurso(data: InsertCurso): Promise<Curso> {
    const [curso] = await db.insert(cursos).values(data).returning();
    return curso;
  }

  async updateCurso(id: number, data: Partial<InsertCurso>): Promise<Curso | undefined> {
    const [curso] = await db.update(cursos).set(data).where(eq(cursos.id, id)).returning();
    return curso;
  }

  async deleteCurso(id: number): Promise<void> {
    await db.delete(cursos).where(eq(cursos.id, id));
  }

  async getCursoByGradoDivisionAno(grado: string, division: string, ano: number): Promise<Curso | undefined> {
    const [curso] = await db.select().from(cursos).where(
      and(eq(cursos.grado, grado as any), eq(cursos.division, division), eq(cursos.ano, ano))
    );
    return curso;
  }

  // Alumnos
  async getAllAlumnos(filters?: { search?: string; cursoId?: number }): Promise<Alumno[]> {
    let query = db.select().from(alumnos);
    
    if (filters?.search) {
      const searchTerm = `%${filters.search}%`;
      query = query.where(
        or(
          like(alumnos.apellido, searchTerm),
          like(alumnos.nombre, searchTerm),
          like(alumnos.dni, searchTerm)
        )
      ) as any;
    }

    if (filters?.cursoId) {
      const alumnoIds = await db
        .select({ alumnoId: cursoAlumnos.alumnoId })
        .from(cursoAlumnos)
        .where(eq(cursoAlumnos.cursoId, filters.cursoId));
      
      if (alumnoIds.length > 0) {
        const ids = alumnoIds.map(a => a.alumnoId);
        query = query.where(inArray(alumnos.id, ids)) as any;
      } else {
        return [];
      }
    }

    return query.orderBy(alumnos.apellido, alumnos.nombre);
  }

  async getAlumnoById(id: number): Promise<Alumno | undefined> {
    const [alumno] = await db.select().from(alumnos).where(eq(alumnos.id, id));
    return alumno;
  }

  async getAlumnoByDni(dni: string): Promise<Alumno | undefined> {
    const [alumno] = await db.select().from(alumnos).where(eq(alumnos.dni, dni));
    return alumno;
  }

  async createAlumno(data: InsertAlumno): Promise<Alumno> {
    const [alumno] = await db.insert(alumnos).values(data).returning();
    return alumno;
  }

  async updateAlumno(id: number, data: Partial<InsertAlumno>): Promise<Alumno | undefined> {
    const [alumno] = await db.update(alumnos).set(data).where(eq(alumnos.id, id)).returning();
    return alumno;
  }

  async deleteAlumno(id: number): Promise<void> {
    await db.delete(alumnos).where(eq(alumnos.id, id));
  }

  async getAlumnosByCurso(cursoId: number): Promise<Alumno[]> {
    const result = await db
      .select({ alumno: alumnos })
      .from(cursoAlumnos)
      .innerJoin(alumnos, eq(cursoAlumnos.alumnoId, alumnos.id))
      .where(eq(cursoAlumnos.cursoId, cursoId))
      .orderBy(alumnos.apellido, alumnos.nombre);
    
    return result.map(r => r.alumno);
  }

  // Curso-Alumnos
  async assignAlumnoToCurso(data: InsertCursoAlumno): Promise<CursoAlumno> {
    const [relation] = await db
      .insert(cursoAlumnos)
      .values(data)
      .onConflictDoNothing()
      .returning();
    return relation;
  }

  async removeAlumnoFromCurso(cursoId: number, alumnoId: number): Promise<void> {
    await db.delete(cursoAlumnos).where(
      and(eq(cursoAlumnos.cursoId, cursoId), eq(cursoAlumnos.alumnoId, alumnoId))
    );
  }

  // Asistencias
  async getAsistencias(filters: { fecha?: string; materiaId?: number; cursoId?: number; alumnoId?: number }): Promise<Asistencia[]> {
    const conditions = [];
    
    if (filters.fecha) {
      conditions.push(eq(asistencias.fecha, filters.fecha));
    }
    if (filters.materiaId) {
      conditions.push(eq(asistencias.materiaId, filters.materiaId));
    }
    if (filters.cursoId) {
      conditions.push(eq(asistencias.cursoId, filters.cursoId));
    }
    if (filters.alumnoId) {
      conditions.push(eq(asistencias.alumnoId, filters.alumnoId));
    }

    if (conditions.length === 0) {
      return db.select().from(asistencias).orderBy(desc(asistencias.fecha));
    }

    return db.select().from(asistencias).where(and(...conditions)).orderBy(desc(asistencias.fecha));
  }

  async createOrUpdateAsistencia(data: InsertAsistencia): Promise<Asistencia> {
    const existing = await db
      .select()
      .from(asistencias)
      .where(
        and(
          eq(asistencias.alumnoId, data.alumnoId),
          eq(asistencias.materiaId, data.materiaId),
          eq(asistencias.cursoId, data.cursoId),
          eq(asistencias.fecha, data.fecha)
        )
      );

    if (existing.length > 0) {
      const [updated] = await db
        .update(asistencias)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(asistencias.id, existing[0].id))
        .returning();
      return updated;
    }

    const [created] = await db.insert(asistencias).values(data).returning();
    return created;
  }

  async bulkUpsertAsistencias(asistenciasData: InsertAsistencia[]): Promise<void> {
    for (const data of asistenciasData) {
      await this.createOrUpdateAsistencia(data);
    }
  }

  async getAsistenciasReport(filters: {
    desde: string;
    hasta: string;
    profesoradoId?: number;
    materiaId?: number;
    cursoId?: number;
    alumnoId?: number;
  }): Promise<any> {
    const conditions = [
      gte(asistencias.fecha, filters.desde),
      lte(asistencias.fecha, filters.hasta),
    ];

    if (filters.materiaId) {
      conditions.push(eq(asistencias.materiaId, filters.materiaId));
    }
    if (filters.cursoId) {
      conditions.push(eq(asistencias.cursoId, filters.cursoId));
    }
    if (filters.alumnoId) {
      conditions.push(eq(asistencias.alumnoId, filters.alumnoId));
    }

    const results = await db
      .select({
        asistencia: asistencias,
        alumno: alumnos,
      })
      .from(asistencias)
      .innerJoin(alumnos, eq(asistencias.alumnoId, alumnos.id))
      .where(and(...conditions))
      .orderBy(desc(asistencias.fecha));

    const totalClases = results.length;
    const totalPresentes = results.filter(r => r.asistencia.estado === "presente").length;
    const totalAusentes = results.filter(r => r.asistencia.estado === "ausente").length;

    return {
      summary: {
        totalClases,
        totalPresentes,
        totalAusentes,
        porcentajeAsistencia: totalClases > 0 ? (totalPresentes / totalClases) * 100 : 0,
      },
      details: results.map(r => ({
        fecha: r.asistencia.fecha,
        alumno: `${r.alumno.apellido}, ${r.alumno.nombre}`,
        dni: r.alumno.dni || "",
        estado: r.asistencia.estado,
        observacion: r.asistencia.observacion || "",
      })),
    };
  }

  // Audit
  async createAuditLog(data: InsertAsistenciaAudit): Promise<void> {
    await db.insert(asistenciaAudit).values(data);
  }

  // Dashboard
  async getDashboardStats(): Promise<{
    totalAlumnos: number;
    totalMaterias: number;
    totalCursos: number;
    totalProfesorados: number;
    asistenciasHoy: number;
    porcentajeAsistenciaHoy: number;
  }> {
    const today = new Date().toISOString().split("T")[0];

    const [alumnosCount] = await db.select({ count: sql<number>`count(*)` }).from(alumnos);
    const [materiasCount] = await db.select({ count: sql<number>`count(*)` }).from(materias);
    const [cursosCount] = await db.select({ count: sql<number>`count(*)` }).from(cursos);
    const [profesoradosCount] = await db.select({ count: sql<number>`count(*)` }).from(profesorados);

    const asistenciasHoy = await db
      .select()
      .from(asistencias)
      .where(eq(asistencias.fecha, today));

    const presentesHoy = asistenciasHoy.filter(a => a.estado === "presente").length;
    const porcentaje = asistenciasHoy.length > 0 ? (presentesHoy / asistenciasHoy.length) * 100 : 0;

    return {
      totalAlumnos: Number(alumnosCount.count),
      totalMaterias: Number(materiasCount.count),
      totalCursos: Number(cursosCount.count),
      totalProfesorados: Number(profesoradosCount.count),
      asistenciasHoy: asistenciasHoy.length,
      porcentajeAsistenciaHoy: porcentaje,
    };
  }
}

export const storage = new DatabaseStorage();
