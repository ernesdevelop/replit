import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import bcrypt from "bcryptjs";
import multer from "multer";
import * as XLSX from "xlsx";
import { storage } from "./storage";
import {
  loginSchema,
  changePasswordSchema,
  insertProfesoradoSchema,
  insertMateriaSchema,
  insertCursoSchema,
  insertAlumnoSchema,
  bulkAsistenciaSchema,
  insertUserSchema,
} from "@shared/schema";
import { z } from "zod";

declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

const upload = multer({ storage: multer.memoryStorage() });

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "No autorizado" });
  }
  next();
}

function requireRole(...roles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "No autorizado" });
    }
    const user = await storage.getUserById(req.session.userId);
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ error: "Acceso denegado" });
    }
    next();
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Session middleware
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "asistencia-secret-key-2024",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      },
    })
  );

  // Initialize default admin user
  const existingAdmin = await storage.getUserByUsername("admin");
  if (!existingAdmin) {
    await storage.createUser({
      username: "admin",
      passwordHash: "1004",
      fullName: "Administrador",
      role: "superadmin",
      forcePasswordChange: true,
    });
    console.log("Default admin user created (admin/1004)");
  }

  // ============================================
  // AUTH ROUTES
  // ============================================

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = loginSchema.parse(req.body);
      const user = await storage.getUserByUsername(username);

      if (!user) {
        return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
      }

      const validPassword = await bcrypt.compare(password, user.passwordHash);
      if (!validPassword) {
        return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
      }

      req.session.userId = user.id;
      await storage.updateLastLogin(user.id);

      const { passwordHash, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Error del servidor" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    const user = await storage.getUserById(req.session.userId!);
    if (!user) {
      return res.status(401).json({ error: "Usuario no encontrado" });
    }
    const { passwordHash, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword });
  });

  app.post("/api/auth/change-password", requireAuth, async (req, res) => {
    try {
      const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
      const user = await storage.getUserById(req.session.userId!);

      if (!user) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      const validPassword = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!validPassword) {
        return res.status(400).json({ error: "Contraseña actual incorrecta" });
      }

      await storage.updateUserPassword(user.id, newPassword, false);
      res.json({ success: true });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Error del servidor" });
    }
  });

  app.patch("/api/auth/profile", requireAuth, async (req, res) => {
    try {
      const { fullName, email } = req.body;
      const updated = await storage.updateUser(req.session.userId!, { fullName, email });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Error al actualizar perfil" });
    }
  });

  // ============================================
  // USERS ROUTES (superadmin only)
  // ============================================

  app.get("/api/users", requireRole("superadmin"), async (req, res) => {
    const users = await storage.getAllUsers();
    res.json(users.map(u => {
      const { passwordHash, ...rest } = u;
      return rest;
    }));
  });

  app.post("/api/users", requireRole("superadmin"), async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      const existing = await storage.getUserByUsername(data.username);
      if (existing) {
        return res.status(400).json({ error: "El nombre de usuario ya existe" });
      }
      const user = await storage.createUser({
        ...data,
        passwordHash: data.passwordHash || "1004",
        forcePasswordChange: true,
      });
      const { passwordHash, ...userWithoutPassword } = user;
      res.status(201).json(userWithoutPassword);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Error al crear usuario" });
    }
  });

  app.patch("/api/users/:id", requireRole("superadmin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { password, ...data } = req.body;
      
      if (password) {
        await storage.updateUserPassword(id, password, false);
      }
      
      const updated = await storage.updateUser(id, data);
      if (!updated) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }
      const { passwordHash, ...userWithoutPassword } = updated;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ error: "Error al actualizar usuario" });
    }
  });

  app.delete("/api/users/:id", requireRole("superadmin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const user = await storage.getUserById(id);
      if (user?.username === "admin") {
        return res.status(400).json({ error: "No se puede eliminar el usuario admin" });
      }
      await storage.deleteUser(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Error al eliminar usuario" });
    }
  });

  app.post("/api/users/:id/reset-password", requireRole("superadmin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.updateUserPassword(id, "1004", true);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Error al restablecer contraseña" });
    }
  });

  // ============================================
  // PROFESORADOS ROUTES
  // ============================================

  app.get("/api/profesorados", requireAuth, async (req, res) => {
    const profesorados = await storage.getAllProfesorados();
    res.json(profesorados);
  });

  app.post("/api/profesorados", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const data = insertProfesoradoSchema.parse(req.body);
      const profesorado = await storage.createProfesorado(data);
      res.status(201).json(profesorado);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Error al crear profesorado" });
    }
  });

  app.patch("/api/profesorados/:id", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateProfesorado(id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Profesorado no encontrado" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Error al actualizar profesorado" });
    }
  });

  app.delete("/api/profesorados/:id", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteProfesorado(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Error al eliminar profesorado" });
    }
  });

  // ============================================
  // MATERIAS ROUTES
  // ============================================

  app.get("/api/materias", requireAuth, async (req, res) => {
    const profesoradoId = req.query.profesoradoId ? parseInt(req.query.profesoradoId as string) : undefined;
    const materias = await storage.getAllMaterias(profesoradoId);
    res.json(materias);
  });

  app.post("/api/materias", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const data = insertMateriaSchema.parse(req.body);
      const materia = await storage.createMateria(data);
      res.status(201).json(materia);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Error al crear materia" });
    }
  });

  app.patch("/api/materias/:id", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateMateria(id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Materia no encontrada" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Error al actualizar materia" });
    }
  });

  app.delete("/api/materias/:id", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteMateria(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Error al eliminar materia" });
    }
  });

  // ============================================
  // CURSOS ROUTES
  // ============================================

  app.get("/api/cursos", requireAuth, async (req, res) => {
    const cursos = await storage.getAllCursos();
    res.json(cursos);
  });

  app.post("/api/cursos", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const data = insertCursoSchema.parse(req.body);
      const existing = await storage.getCursoByGradoDivisionAno(data.grado, data.division, data.ano);
      if (existing) {
        return res.status(400).json({ error: "El curso ya existe" });
      }
      const curso = await storage.createCurso(data);
      res.status(201).json(curso);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Error al crear curso" });
    }
  });

  app.patch("/api/cursos/:id", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateCurso(id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Curso no encontrado" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Error al actualizar curso" });
    }
  });

  app.delete("/api/cursos/:id", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCurso(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Error al eliminar curso" });
    }
  });

  // ============================================
  // ALUMNOS ROUTES
  // ============================================

  app.get("/api/alumnos", requireAuth, async (req, res) => {
    const search = req.query.search as string | undefined;
    const cursoId = req.query.cursoId ? parseInt(req.query.cursoId as string) : undefined;
    
    if (cursoId) {
      const alumnos = await storage.getAlumnosByCurso(cursoId);
      return res.json(alumnos);
    }
    
    const alumnos = await storage.getAllAlumnos({ search, cursoId });
    res.json(alumnos);
  });

  app.post("/api/alumnos", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const { cursoId, ...alumnoData } = req.body;
      const data = insertAlumnoSchema.parse(alumnoData);
      
      if (data.dni) {
        const existing = await storage.getAlumnoByDni(data.dni);
        if (existing) {
          return res.status(400).json({ error: "El DNI ya está registrado" });
        }
      }
      
      const alumno = await storage.createAlumno(data);
      
      if (cursoId) {
        await storage.assignAlumnoToCurso({ cursoId, alumnoId: alumno.id });
      }
      
      res.status(201).json(alumno);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Error al crear alumno" });
    }
  });

  app.patch("/api/alumnos/:id", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { cursoId, ...alumnoData } = req.body;
      
      const updated = await storage.updateAlumno(id, alumnoData);
      if (!updated) {
        return res.status(404).json({ error: "Alumno no encontrado" });
      }
      
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Error al actualizar alumno" });
    }
  });

  app.delete("/api/alumnos/:id", requireRole("superadmin", "admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteAlumno(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Error al eliminar alumno" });
    }
  });

  // ============================================
  // ASISTENCIAS ROUTES
  // ============================================

  app.get("/api/asistencias", requireAuth, async (req, res) => {
    const fecha = req.query.fecha as string | undefined;
    const materiaId = req.query.materiaId ? parseInt(req.query.materiaId as string) : undefined;
    const cursoId = req.query.cursoId ? parseInt(req.query.cursoId as string) : undefined;
    const alumnoId = req.query.alumnoId ? parseInt(req.query.alumnoId as string) : undefined;

    const asistencias = await storage.getAsistencias({ fecha, materiaId, cursoId, alumnoId });
    res.json(asistencias);
  });

  app.post("/api/asistencias/bulk", requireAuth, async (req, res) => {
    try {
      const data = bulkAsistenciaSchema.parse(req.body);
      const userId = req.session.userId!;

      const asistenciasToInsert = data.asistencias.map(a => ({
        alumnoId: a.alumnoId,
        materiaId: data.materiaId,
        cursoId: data.cursoId,
        fecha: data.fecha,
        estado: a.estado,
        horaEvento: a.horaEvento,
        observacion: a.observacion,
        tomadoPor: userId,
      }));

      await storage.bulkUpsertAsistencias(asistenciasToInsert);
      res.json({ success: true, count: asistenciasToInsert.length });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Error al guardar asistencias" });
    }
  });

  // ============================================
  // IMPORT ROUTES
  // ============================================

  app.post("/api/alumnos/import", requireRole("superadmin", "admin"), upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No se proporcionó archivo" });
      }

      const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(firstSheet) as any[];

      let created = 0;
      let updated = 0;
      let skipped = 0;
      const errors: { row: number; message: string }[] = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowNum = i + 2; // Excel row number (1-indexed + header)

        try {
          const apellido = String(row.apellido || "").trim();
          const nombre = String(row.nombre || "").trim();
          const dni = String(row.dni || "").trim();
          const materiaName = String(row.materia || "").trim();
          const profesoradoName = String(row.profesorado || "").trim();
          const fotoUrl = String(row.foto_url || "").trim();
          const grado = String(row.curso || "").trim();
          const division = String(row.division || "").trim();
          const ano = parseInt(String(row.ano || new Date().getFullYear()));

          if (!apellido || !nombre || !dni || !materiaName || !profesoradoName) {
            errors.push({ row: rowNum, message: "Campos obligatorios faltantes" });
            skipped++;
            continue;
          }

          // Get or create profesorado
          let profesorado = await storage.getProfesoradoByNombre(profesoradoName);
          if (!profesorado) {
            profesorado = await storage.createProfesorado({ nombre: profesoradoName });
          }

          // Get or create materia
          let materia = await storage.getMateriaByNombreAndProfesorado(materiaName, profesorado.id);
          if (!materia) {
            materia = await storage.createMateria({ nombre: materiaName, profesoradoId: profesorado.id });
          }

          // Get or create curso if provided
          let curso = null;
          if (grado && division) {
            curso = await storage.getCursoByGradoDivisionAno(grado, division, ano);
            if (!curso) {
              curso = await storage.createCurso({ grado: grado as any, division, ano });
            }
          }

          // Get or create alumno
          let alumno = await storage.getAlumnoByDni(dni);
          if (alumno) {
            await storage.updateAlumno(alumno.id, { apellido, nombre, fotoUrl: fotoUrl || undefined });
            updated++;
          } else {
            alumno = await storage.createAlumno({ apellido, nombre, dni, fotoUrl: fotoUrl || undefined });
            created++;
          }

          // Assign to curso if provided
          if (curso && alumno) {
            await storage.assignAlumnoToCurso({ cursoId: curso.id, alumnoId: alumno.id });
          }
        } catch (err: any) {
          errors.push({ row: rowNum, message: err.message || "Error desconocido" });
          skipped++;
        }
      }

      res.json({
        totalRows: rows.length,
        created,
        updated,
        skipped,
        errors,
      });
    } catch (error) {
      res.status(500).json({ error: "Error al procesar archivo" });
    }
  });

  // ============================================
  // REPORTS ROUTES
  // ============================================

  app.get("/api/reportes/:type", requireAuth, async (req, res) => {
    try {
      const { type } = req.params;
      const { desde, hasta, profesoradoId, materiaId, cursoId, alumnoId, format } = req.query;

      if (!desde || !hasta) {
        return res.status(400).json({ error: "Fechas requeridas" });
      }

      const report = await storage.getAsistenciasReport({
        desde: desde as string,
        hasta: hasta as string,
        profesoradoId: profesoradoId ? parseInt(profesoradoId as string) : undefined,
        materiaId: materiaId ? parseInt(materiaId as string) : undefined,
        cursoId: cursoId ? parseInt(cursoId as string) : undefined,
        alumnoId: alumnoId ? parseInt(alumnoId as string) : undefined,
      });

      if (format === "csv") {
        const csvRows = [
          ["Fecha", "Alumno", "DNI", "Estado", "Observacion"].join(","),
          ...report.details.map((d: any) =>
            [d.fecha, d.alumno, d.dni, d.estado, d.observacion].join(",")
          ),
        ];
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", `attachment; filename=reporte_${type}.csv`);
        return res.send(csvRows.join("\n"));
      }

      if (format === "pdf") {
        const { jsPDF } = await import("jspdf");
        const doc = new jsPDF();

        doc.setFontSize(18);
        doc.text("Reporte de Asistencia", 14, 22);

        doc.setFontSize(11);
        doc.text(`Período: ${desde} - ${hasta}`, 14, 32);
        doc.text(`Total registros: ${report.summary.totalClases}`, 14, 40);
        doc.text(`Presentes: ${report.summary.totalPresentes}`, 14, 48);
        doc.text(`Ausentes: ${report.summary.totalAusentes}`, 14, 56);
        doc.text(`Porcentaje: ${report.summary.porcentajeAsistencia.toFixed(1)}%`, 14, 64);

        let y = 80;
        doc.setFontSize(10);
        doc.text("Fecha", 14, y);
        doc.text("Alumno", 40, y);
        doc.text("Estado", 120, y);
        y += 8;

        for (const detail of report.details.slice(0, 30)) {
          doc.text(detail.fecha, 14, y);
          doc.text(detail.alumno.substring(0, 30), 40, y);
          doc.text(detail.estado, 120, y);
          y += 6;
          if (y > 280) break;
        }

        const pdfBuffer = doc.output("arraybuffer");
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename=reporte_${type}.pdf`);
        return res.send(Buffer.from(pdfBuffer));
      }

      res.json(report);
    } catch (error) {
      res.status(500).json({ error: "Error al generar reporte" });
    }
  });

  // ============================================
  // DASHBOARD ROUTES
  // ============================================

  app.get("/api/dashboard/stats", requireAuth, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Error al obtener estadísticas" });
    }
  });

  return httpServer;
}
