# Design Guidelines: School Attendance Registration System

## Design Approach
**System Selected:** Material Design (adapted for educational/administrative context)
**Rationale:** This is a utility-focused, data-intensive application requiring efficiency, clarity, and consistency. Material Design provides established patterns for complex forms, tables, multi-step processes, and touch interactions—ideal for both mobile preceptors and desktop administrators.

## Typography
- **Primary Font:** Inter or Roboto via Google Fonts CDN
- **Hierarchy:**
  - Page titles: text-3xl font-bold
  - Section headers: text-xl font-semibold
  - Card titles (student names): text-lg font-medium
  - Body/forms: text-base font-normal
  - Metadata (DNI, timestamps): text-sm font-normal
  - Micro-labels: text-xs font-medium uppercase tracking-wide

## Layout System
**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, 16 consistently
- Component padding: p-4 to p-6
- Section spacing: space-y-8 to space-y-12
- Card gaps: gap-4 to gap-6
- Form field spacing: space-y-4

**Grid Structure:**
- Desktop admin panel: 240px fixed sidebar + flex-1 main content
- Content max-width: max-w-7xl mx-auto
- Form containers: max-w-2xl
- Multi-column grids: grid-cols-1 md:grid-cols-2 lg:grid-cols-3

## Component Library

### Navigation
**Desktop Admin Sidebar:**
- Fixed left sidebar (w-60) with logo at top
- Vertical nav links with icons (Heroicons)
- Active state: subtle background treatment
- User profile section at bottom with role badge

**Mobile Navigation:**
- Top app bar with hamburger menu
- Slide-out drawer for navigation
- Prominent back button when in nested views

### Student Attendance Cards (Core Interface)
**Card Structure:**
- Dimensions: w-80 h-96 (centered, stackable)
- Photo: Circular avatar 160px diameter, centered top with 6-unit margin below
- Name: Centered, text-xl font-semibold, 4-unit margin below
- DNI label: Centered, text-sm with "DNI: " prefix
- Status badge: Absolute positioned top-right corner (if previously marked)

**Swipe Interaction:**
- Use react-swipeable or react-tinder-card
- Visual feedback: Card tilts 10deg on drag, fades opacity
- Swipe threshold: 100px horizontal movement
- Success animation: Slide off screen + scale down
- Fallback buttons below card: Two large buttons (min-h-12) with icons

**Modal for Advanced Options:**
- Full-screen on mobile, centered card on desktop (max-w-md)
- Radio button group for attendance states
- Time picker for late/early departure (when applicable)
- Textarea for observations (max 500 chars with counter)
- Action buttons: Cancel (ghost) + Save (filled)

### Multi-Step Filtering Flow
**Visual Pattern:**
- Breadcrumb indicator showing: Profesorado → Subject → Grade → Division
- Each step as full-screen selection on mobile
- Large touch-friendly cards/buttons (min-h-16) for each option
- Forward navigation only, with clear back button
- Progress indicator: "Step 2 of 4" centered at top

### Forms & Inputs
**All Form Fields:**
- Label above input (text-sm font-medium, mb-2)
- Input height: h-12 with px-4 padding
- Border treatment: 1px solid with focus state enhancement
- Error messages: text-sm, mt-1 below field
- Required asterisk: Inline with label

**Excel Import Interface:**
- Drag-and-drop zone: min-h-48 dashed border, centered icon + text
- File preview table: Sticky header, max-h-96 overflow-y-auto
- Column mapping: Dropdown selectors above each preview column
- Upload progress: Linear progress bar with percentage

### Data Tables (Admin Panel)
- Sticky header row
- Alternating row backgrounds for readability
- Row actions: Icon buttons right-aligned (edit, delete)
- Pagination: Bottom-aligned, showing "Showing X-Y of Z"
- Search/filter bar: Top-aligned, full-width with icon
- Responsive: Stack to cards on mobile (< md breakpoint)

### Reporting Interface
**Filter Panel:**
- Collapsible section with filter chips showing active filters
- Date range picker (from/to inputs)
- Dropdown selectors for profesorado, subject, course
- Export format toggle buttons: CSV | PDF
- Generate button: Prominent, full-width on mobile

### Status Indicators
**Visual System:**
- Present: Checkmark icon, semantic success treatment
- Absent: X icon, semantic error treatment  
- Half/Quarter: Fraction icons with neutral treatment
- Late: Clock icon with warning treatment
- Early Departure: Exit icon with warning treatment
- Use icon + text label pattern consistently

### Buttons
**Hierarchy:**
- Primary actions: Filled buttons, font-medium
- Secondary actions: Outlined buttons
- Tertiary: Ghost/text buttons
- Minimum height: h-10 for small, h-12 for default, h-14 for large (mobile)
- Icon + text pattern: Icon left-aligned, gap-2

### Floating Action Elements
**Save Button (Attendance Flow):**
- Fixed bottom-right on desktop (bottom-8 right-8)
- Fixed bottom full-width on mobile with p-4 safe area
- Elevated shadow treatment
- Disabled state when no changes
- Show save count indicator: "12 changes to save"

## Accessibility & Touch Optimization
- Minimum touch target: 44x44px (WCAG AAA)
- Swipe cards include keyboard navigation alternative
- Focus indicators: 2px offset with high contrast
- Screen reader labels on all icon-only buttons
- Skip navigation links for keyboard users

## Responsive Breakpoints
- Mobile: < 768px (base styles)
- Tablet: 768px (md:)
- Desktop: 1024px (lg:)
- Wide: 1280px (xl:)

## Icons
**Library:** Heroicons (Outline for nav, Solid for status indicators)
**Usage:**
- Navigation: Home, Users, Book, Calendar, ChartBar, Cog
- Actions: Plus, Pencil, Trash, Download, Upload
- Status: Check, X, Clock, ArrowRight, ArrowLeft
- General: Search, Filter, Menu, ChevronRight

## Images
**Student Photos:**
- Circular crop, object-cover fit
- Loading placeholder: Generic avatar icon with initials
- Error state: Camera-off icon placeholder
- Lazy load images in large lists

## Animations
**Minimal, Purposeful Only:**
- Card swipe: Smooth spring physics (react-spring)
- Modal open/close: Fade + scale from 95% to 100%
- Success toast: Slide in from top
- Loading states: Subtle skeleton shimmer
- **No hover animations, no scroll-triggered effects**

## Dashboard/Admin Specific
**Statistics Cards:**
- Grid of metric cards: grid-cols-1 md:grid-cols-3
- Each card: p-6, large number (text-3xl font-bold), label below
- Icon decoration: Top-left corner, muted

**Date Picker Integration:**
- Calendar dropdown (react-datepicker or similar)
- Default to today, quick select buttons: Today | This Week | This Month

## Critical UX Patterns
- Always show current selection context (which profesorado/subject/course selected)
- Confirm destructive actions (delete user, bulk delete)
- Auto-save draft indicators for long forms
- Empty states with helpful CTAs ("No students yet. Import from Excel →")
- Error states with retry actions
- Success confirmation after batch operations ("45 attendance records saved")