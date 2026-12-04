# System Architecture (`architecture.md`)

**Project Name:** Full-Stack To-Do List Application

**Stack:** Next.js (Frontend) + NestJS (Backend) + MongoDB Atlas (Database)

**Version:** 1.0.0

---

## 1. Architectural Style

The system uses a **three-tier client-server architecture** designed for simplicity and direct persistence:

1. **Presentation Tier (Next.js):** Renders the task interface, loads stored tasks on startup, and sends HTTP requests for create, edit, toggle, and delete actions.
2. **Application Tier (NestJS):** Exposes REST endpoints under `/todos`, validates inputs, enforces CORS, and delegates database work to Mongoose.
3. **Data Tier (MongoDB Atlas):** Stores task documents in the `todos` collection inside the `todoapp` database over TLS.

---

## 2. System Topology

```text
┌─────────────────────────────────────────────┐
│        Next.js Frontend (localhost:3000)    │
│  app/page.tsx (Client Component)            │
│   ├─ Mount (useEffect) ──► GET /todos        │
│   ├─ Add task          ──► POST /todos       │
│   ├─ Edit / Toggle     ──► PATCH /todos/:id  │
│   └─ Delete task       ──► DELETE /todos/:id │
└──────────────────────┬──────────────────────┘
                       │ HTTP / JSON (CORS enabled)
                       ▼
┌─────────────────────────────────────────────┐
│        NestJS Backend (localhost:4000)      │
│  AppModule (ConfigModule + MongooseModule)  │
│   └─ TodoController ──► TodoService         │
└──────────────────────┬──────────────────────┘
                       │ Mongoose ODM (MONGO_URI)
                       ▼
┌─────────────────────────────────────────────┐
│        MongoDB Atlas (Cloud Cluster)        │
│  Database: todoapp                          │
│  Collection: todos                          │
└─────────────────────────────────────────────┘

```

---

## 3. Component Breakdown

### 3.1 Frontend (`todo-frontend`)

* **`app/page.tsx`:** Single client component managing local UI state (`todos`, `newTitle`, `editingId`, `editTitle`) synchronized with backend responses.
* **Startup Fetch:** Runs once on mount via `useEffect` to call `GET http://localhost:4000/todos` and populate the list from MongoDB Atlas.
* **Persistence Flow:** Mutations (`POST`, `PATCH`, `DELETE`) wait for or apply the backend response so UI state matches stored database records.

### 3.2 Backend (`todo-backend`)

* **`main.ts`:** Creates the NestJS app, enables CORS for `http://localhost:3000`, and listens on `PORT` (default `4000`).
* **`app.module.ts`:** Loads `.env` via `ConfigModule.forRoot({ isGlobal: true })`, connects to MongoDB Atlas via `MongooseModule.forRootAsync`, and registers the `Todo` model.
* **`todo/todo.controller.ts`:** Maps HTTP routes (`GET /todos`, `POST /todos`, `PATCH /todos/:id`, `DELETE /todos/:id`) to `TodoService` methods.
* **`todo/todo.service.ts`:** Executes Mongoose queries (`find`, `save`, `findByIdAndUpdate`, `findByIdAndDelete`) and raises `NotFoundException` when a target document is missing.
* **`todo/todo.schema.ts`:** Defines the `Todo` document structure (`title`, `completed`, `createdAt`, `updatedAt`).

### 3.3 Database (`MongoDB Atlas`)

* **Cluster & Connection:** Accessed via `mongodb+srv://` URI in `MONGO_URI` with network IP allowlisting and database user credentials configured in Atlas.
* **Storage Model:** Single `todos` collection holding task documents keyed by `_id`.

---

## 4. Request & Data Flows

### 4.1 Startup Read Flow

1. Browser loads `http://localhost:3000`.
2. `TodoPage` triggers `GET http://localhost:4000/todos`.
3. `TodoController.findAll()` calls `TodoService.findAll()`.
4. Mongoose queries `todos.find().sort({ createdAt: -1 })` from MongoDB Atlas and returns the JSON array.
5. `TodoPage` stores the array in `todos` state and renders the list.

### 4.2 Write / Update / Delete Flow

1. User adds, edits, toggles, or deletes a task in `app/page.tsx`.
2. Frontend sends `POST`, `PATCH`, or `DELETE` with JSON payload to `http://localhost:4000/todos...`.
3. `TodoController` passes parameters/body to `TodoService`.
4. `TodoService` performs the corresponding write in MongoDB Atlas and returns the updated document (or completion status).
5. Frontend updates `todos` state so subsequent refreshes reflect the same state from the database.

---

## 5. Configuration & Boundaries

* **Environment Variables:** `MONGO_URI` and `PORT` live in `todo-backend/.env` and are read via `ConfigService`; never commit `.env` to version control.
* **Boundary Rules:** Keep database queries inside `TodoService` (no direct Mongoose calls in `TodoController` or `app/page.tsx`), and keep auth, real-time sockets, and multi-list features out of scope unless requirements change.