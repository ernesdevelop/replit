# School Attendance Registration System

## Overview

This is a comprehensive web application for managing school attendance records. The system enables preceptors (attendance takers) to efficiently record student attendance using an intuitive card-based interface with swipe gestures, while administrators can manage students, courses, subjects, and generate detailed attendance reports.

The application is designed for educational institutions to streamline attendance tracking across multiple profesorados (teaching programs), materias (subjects), cursos (grade levels), and divisiones (class sections).

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build Tools:**
- React 18+ with TypeScript for type safety
- Vite as the build tool and development server
- Wouter for lightweight client-side routing
- TanStack Query (React Query) for server state management and caching

**UI Component System:**
- Shadcn/ui component library built on Radix UI primitives
- Material Design principles adapted for educational/administrative context
- Tailwind CSS for utility-first styling with custom theme configuration
- Dark/light theme support via ThemeProvider context
- Framer Motion for swipe gesture animations on attendance cards

**State Management:**
- React Context API for authentication (AuthProvider) and theming (ThemeProvider)
- TanStack Query for API data fetching, caching, and synchronization
- React Hook Form with Zod for form validation

**Key UI Patterns:**
- Card-based "Tinder-style" swipe interface for attendance taking
- Responsive sidebar navigation for desktop, drawer for mobile
- Multi-step selection flow: profesorado → materia → curso → attendance
- Toast notifications for user feedback

### Backend Architecture

**Server Framework:**
- Express.js with TypeScript for API routes
- Session-based authentication using express-session
- Role-based access control (superadmin, admin, preceptor)
- Bcrypt for password hashing

**Database Layer:**
- Drizzle ORM for type-safe database operations
- PostgreSQL as the primary database (configurable via DATABASE_URL)
- Schema-first design with generated TypeScript types
- Shared schema definitions between client and server

**File Upload & Storage:**
- Multer for handling multipart/form-data
- Configurable storage backend (local filesystem or S3-compatible)
- Support for student photo uploads with various formats

**Data Import:**
- XLSX library for parsing Excel files (.xlsx, .xls, .csv)
- Bulk import functionality for students with photos
- Support for multiple photo input methods: URLs, base64, or ZIP archives

**API Architecture:**
- RESTful endpoints organized by resource
- Middleware chain: logging → session → auth → role-based guards
- Centralized error handling
- Request/response validation using Zod schemas

### Database Schema Design

**Core Entities:**
- `users`: Authentication and role management (superadmin, admin, preceptor)
- `profesorados`: Teaching programs/departments
- `materias`: Subjects linked to profesorados
- `cursos`: Grade levels (1ero-4to) with divisions
- `alumnos`: Student records with DNI and photo URLs
- `curso_alumnos`: Many-to-many relationship between students and courses
- `asistencias`: Attendance records with estado (status) and optional hora/observacion
- `asistencia_audit`: Audit trail for attendance modifications

**Attendance States:**
- presente, ausente, media_falta (½), un_cuarto (¼), tarde (with optional time), retiro_anticipado (early dismissal)

**Referential Integrity:**
- Cascade deletes configured for profesorados → materias → cursos
- Foreign key constraints enforced at database level
- Unique constraints on DNI and username fields

### Authentication & Authorization

**Authentication Flow:**
- Session-based authentication with HttpOnly cookies
- Password hashing with bcrypt (10 salt rounds)
- Force password change flag for new users
- Last login timestamp tracking

**Role-Based Access Control:**
- Superadmin: Full system access including user management
- Admin: Access to all resources except user management
- Preceptor: Limited to attendance taking and viewing reports

**Security Measures:**
- Protected routes with requireAuth and requireRole middleware
- Session validation on each API request
- CSRF protection via session cookies

### Build & Deployment

**Development:**
- Vite dev server with HMR for client
- TSX for running TypeScript server in development
- Replit-specific plugins for enhanced development experience

**Production Build:**
- ESBuild bundles server code with selective dependencies
- Vite builds optimized client bundle
- Static file serving from Express
- Single-process deployment model

**Environment Configuration:**
- DATABASE_URL required for PostgreSQL connection
- NODE_ENV determines dev vs production behavior
- Session secret managed via environment

## External Dependencies

### Third-Party UI Libraries
- **Radix UI**: Accessible, unstyled UI primitives (dialogs, dropdowns, popovers, etc.)
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library
- **Framer Motion**: Animation library for swipe gestures

### Backend Services & Libraries
- **PostgreSQL**: Primary relational database
- **Drizzle ORM**: TypeScript ORM with type-safe queries
- **Express Session**: Session management middleware
- **Bcrypt**: Password hashing
- **Multer**: File upload handling
- **XLSX**: Excel file parsing
- **ADM-ZIP**: ZIP file extraction for bulk photo uploads
- **Zod**: Runtime schema validation

### Development Tools
- **TypeScript**: Type safety across full stack
- **Vite**: Frontend build tool and dev server
- **ESBuild**: Server-side bundling
- **React Hook Form**: Form state management
- **TanStack Query**: Server state management
- **date-fns**: Date manipulation and formatting

### Optional Integrations
- **S3-compatible storage**: For photo uploads (configurable alternative to local storage)
- **PDF generation**: For printable attendance reports (implementation pending)

### Font & Asset Hosting
- **Google Fonts CDN**: Inter font family for typography
- **Local assets**: Student photos stored in configurable location