# Access Control Guide

This document lists UI pages/components and recommended access levels for the Railways AI frontend, plus examples for enforcing role-based access in `App.tsx`.

## Roles (from `frontend/src/types/index.ts`)
- `ADMIN` - Full administrative privileges.
- `SYSTEM_OPERATOR` - Operational control over the system (run sims, change train status, etc.).
- `SECTION_CONTROLLER` - Access scoped to specific sections/regions; can manage local disruptions and view audit logs.
- `VIEWER` - Read-only access to dashboards and status views.

## Page classification and suggested role mappings
- Dashboard (`/dashboard`) — All authenticated users
  - Suggested: `ADMIN`, `SYSTEM_OPERATOR`, `SECTION_CONTROLLER`, `VIEWER`
  - Purpose: Overview and high-level KPIs.

- Real-time Dashboard (embedded `RealtimeDashboard`) — All authenticated users
  - Suggested: `ADMIN`, `SYSTEM_OPERATOR`, `SECTION_CONTROLLER`, `VIEWER`
  - Purpose: Live train positions, alerts, and occupancy.

- Train Timeline (`/train-timeline`) — All authenticated users (read)
  - Suggested: `ADMIN`, `SYSTEM_OPERATOR`, `SECTION_CONTROLLER`, `VIEWER`
  - Purpose: Gantt-style visualization, route/plan review.

- Performance Dashboard (`/analytics`) — All authenticated users (read)
  - Suggested: `ADMIN`, `SYSTEM_OPERATOR`, `SECTION_CONTROLLER`, `VIEWER`
  - Purpose: KPIs and historical analytics.

- Train Management (`/train-management`) — Admin + Operators
  - Suggested: `ADMIN`, `SYSTEM_OPERATOR`
  - Purpose: CRUD operations for trains, schedule edits, priorities.

- Disruption Management (`/disruption-management`) — Admin, Operators, Section Controllers
  - Suggested: `ADMIN`, `SYSTEM_OPERATOR`, `SECTION_CONTROLLER`
  - Purpose: Create/resolve disruptions, assign actions.

- AI Recommendations (`/explainable-ai`) — View: Section Controllers & up; Act: Admin/Operators
  - Suggested (view): `SECTION_CONTROLLER`, `SYSTEM_OPERATOR`, `ADMIN`
  - Suggested (act): `SYSTEM_OPERATOR`, `ADMIN`
  - Purpose: Show explainable AI recommendations; accept/reject decisions.

- What-If Simulator (`/simulator`) — Admin/Operators to run; Controllers can view results
  - Suggested: `ADMIN`, `SYSTEM_OPERATOR` (run scenarios)
  - Suggested: `SECTION_CONTROLLER`, `VIEWER` (view results if allowed)
  - Purpose: Simulate disruption scenarios and optimization effects.

- Audit Logs (`/audit-logs`) — Admins and Section Controllers
  - Suggested: `ADMIN`, `SECTION_CONTROLLER`
  - Purpose: Track user actions, AI decisions and system changes.

- System Health (`/system-health`) — Admins and Operators
  - Suggested: `ADMIN`, `SYSTEM_OPERATOR`
  - Purpose: Monitor uptime, service health, and background processes.

## Enforcement examples
Use the existing `ProtectedRoute` in `frontend/src/App.tsx`. Example:

```tsx
// Allow only ADMIN and SYSTEM_OPERATOR to access Train Management
<Route
  path="/train-management"
  element={
    <ProtectedRoute user={user} allowedRoles={[UserRole.ADMIN, UserRole.SYSTEM_OPERATOR]}>
      <TrainManagementPage />
    </ProtectedRoute>
  }
/>
```

If a page needs view-only vs action-level separation, split components or check `user.role` within the component before enabling action buttons.

Example in-component check for action permissions:

```tsx
const canAct = user?.role === UserRole.ADMIN || user?.role === UserRole.SYSTEM_OPERATOR;

<Button disabled={!canAct} onClick={handleRunSimulation}>Run Simulation</Button>
```

## Navigation visibility
Hide menu items based on role to keep the UI minimal:

```tsx
const menuItems = [
  { path: '/dashboard', label: 'Dashboard', minRole: null },
  { path: '/train-management', label: 'Train Mgmt', minRole: [UserRole.SYSTEM_OPERATOR, UserRole.ADMIN] },
  ...
];

// render
menuItems.filter(item => !item.minRole || item.minRole.includes(user.role))
         .map(...)
```

## Notes and next steps
- The codebase currently enforces `Audit Logs` route to `[UserRole.ADMIN, UserRole.SECTION_CONTROLLER]` in `App.tsx`.
- Consider adding centralized permission helpers (e.g., `hasRole(user, roles)`) and feature flags for staged rollouts.
- If you want, I can update `App.tsx` to apply `allowedRoles` for the pages above and hide menu items from the sidebar.
