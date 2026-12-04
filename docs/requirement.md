# Project Requirements Document (`requirement.md`)

**Project Name:** Full-Stack To-Do List Application

**Tech Stack:** Next.js (Frontend) + NestJS (Backend) + MongoDB Atlas (Database)

**Version:** 1.0.0

---

## 1. Project Overview

### 1.1 Purpose

Build a clean, minimal full-stack To-Do List web application that fetches and displays existing tasks from MongoDB Atlas on startup and immediately persists every create, update, toggle, and delete operation to the database via a NestJS REST API.

### 1.2 Scope

* **In Scope:**
* Automatic fetching and rendering of stored tasks on application load.
* Creating new tasks and storing them in MongoDB Atlas.
* Modifying existing task titles inline.
* Toggling task completion status (`completed: true/false`).
* Permanently deleting tasks from the database.


* **Out of Scope:**
* User authentication / multi-user login.
* Subtasks, categories, due dates, or reminders.
* Offline sync queues or WebSocket real-time broadcasting.



---

## 2. System Architecture

```
┌────────────────────────────────────────┐
│       Next.js Frontend (Port 3000)     │
│  • Fetches tasks on initial page load  │
│  • Sends CRUD requests via Fetch API   │
└───────────────────┬────────────────────┘
                    │ HTTP / JSON (REST API)
                    ▼
┌────────────────────────────────────────┐
│       NestJS Backend (Port 4000)       │
│  • TodoController (HTTP endpoints)     │
│  • TodoService (Mongoose DB queries)   │
└───────────────────┬────────────────────┘
                    │ Mongoose ODM (TLS)
                    ▼
┌────────────────────────────────────────┐
│      MongoDB Atlas (Cloud Database)    │
│  • Database: todoapp                   │
│  • Collection: todos                   │
└────────────────────────────────────────┘

```

---

## 3. Functional Requirements

### 3.1 Fetch Tasks on Startup (`FR-01`)

* **Description:** When the Next.js frontend opens or refreshes, it must automatically request all existing tasks from the NestJS backend and render them.
* **Acceptance Criteria:**
* On initial mount (`useEffect`), the frontend calls `GET http://localhost:4000/todos`.
* Tasks are returned sorted by creation date (newest first) and displayed in the list.
* If the database has zero tasks, an empty list (or clean empty state) is shown without errors.



### 3.2 Create & Store Task (`FR-02`)

* **Description:** Users can enter a task title and submit it to be saved in MongoDB Atlas.
* **Acceptance Criteria:**
* Empty or whitespace-only titles are blocked from submission.
* Submitting a valid title sends `POST /todos` with `{ "title": "<text>" }`.
* NestJS saves the document to MongoDB Atlas with `completed: false` and returns the saved JSON document (including MongoDB `_id`).
* The new task appears immediately at the top of the UI list, and the input field clears.



### 3.3 Modify Task Title (`FR-03`)

* **Description:** Users can edit the text of an existing task and save the updated title to MongoDB Atlas.
* **Acceptance Criteria:**
* Clicking **Edit** turns the task title into an editable input pre-filled with the current title, along with **Save** and **Cancel** buttons.
* Clicking **Save** sends `PATCH /todos/:id` with `{ "title": "<updated_text>" }`.
* NestJS updates the document in MongoDB Atlas and returns the updated record.
* Clicking **Cancel** discards changes without calling the API.



### 3.4 Toggle Task Completion (`FR-04`)

* **Description:** Users can mark a task as completed or incomplete.
* **Acceptance Criteria:**
* Clicking a task's checkbox sends `PATCH /todos/:id` with `{ "completed": <boolean> }`.
* MongoDB Atlas persists the updated `completed` state.
* Completed tasks display with strikethrough styling in the UI and retain their checked state after page reload.



### 3.5 Delete Task (`FR-05`)

* **Description:** Users can permanently remove a task from both the UI and MongoDB Atlas.
* **Acceptance Criteria:**
* Clicking **Delete** sends `DELETE /todos/:id`.
* NestJS deletes the matching document from MongoDB Atlas.
* The task is removed from the UI list and does not reappear upon refreshing the page.



---

## 4. Non-Functional Requirements

| Category | Requirement |
| --- | --- |
| **Persistence** | All data must be stored in MongoDB Atlas via `MONGO_URI` configured in `.env`. |
| **CORS & Security** | NestJS backend must enable CORS explicitly for the Next.js origin (`http://localhost:3000`); database credentials must never be hardcoded or exposed to the frontend. |
| **Input Hygiene** | Task titles must be trimmed (`trim: true`) and validated as non-empty strings before saving. |
| **Error Handling** | Backend must return `404 Not Found` if an invalid or non-existent MongoDB `_id` is targeted by `PATCH` or `DELETE`. |
| **Simplicity** | Zero unnecessary third-party state libraries or complex abstractions; relies strictly on standard Next.js React hooks and NestJS Mongoose modules. |

---

## 5. Database Schema (MongoDB Atlas)

**Database:** `todoapp`

**Collection:** `todos`

| Field | Mongoose Type | Options / Constraints | Description |
| --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated PK | Unique MongoDB document identifier |
| `title` | `String` | `required: true, trim: true` | Task description text |
| `completed` | `Boolean` | `default: false` | Task completion status |
| `createdAt` | `Date` | Auto-generated (`timestamps: true`) | Document creation timestamp |
| `updatedAt` | `Date` | Auto-generated (`timestamps: true`) | Document last update timestamp |

---

## 6. REST API Specification (NestJS)

Base URL: `http://localhost:4000`

Content-Type: `application/json`

### 6.1 Get All Tasks

* **Request:** `GET /todos`
* **Response (`200 OK`):**
```json
[
  {
    "_id": "674c1a2b9f1e2c0012345678",
    "title": "Buy groceries",
    "completed": false,
    "createdAt": "2026-12-01T08:15:00.000Z",
    "updatedAt": "2026-12-01T08:15:00.000Z"
  }
]

```



### 6.2 Create Task

* **Request:** `POST /todos`
```json
{
  "title": "Buy groceries"
}

```


* **Response (`201 Created`):** Returns the created MongoDB document object.

### 6.3 Update / Toggle Task

* **Request:** `PATCH /todos/:id`
```json
{
  "title": "Buy organic groceries",
  "completed": true
}

```


* **Response (`200 OK`):** Returns the updated MongoDB document object.
* **Error (`404 Not Found`):** Returned when `:id` does not exist.

### 6.4 Delete Task

* **Request:** `DELETE /todos/:id`
* **Response (`200 OK` / `204 No Content`):** Confirms deletion.
* **Error (`404 Not Found`):** Returned when `:id` does not exist.

---

## 7. Project Folder Structure

```text
todolist-project/
├── todo-backend/                  # NestJS Application (Port 4000)
│   ├── src/
│   │   ├── todo/
│   │   │   ├── todo.schema.ts     # Mongoose schema definition
│   │   │   ├── todo.service.ts    # MongoDB Atlas CRUD operations
│   │   │   └── todo.controller.ts # REST API endpoints
│   │   ├── app.module.ts          # ConfigModule & MongooseModule setup
│   │   └── main.ts                # Bootstrap & CORS configuration
│   ├── .env                       # MONGO_URI & PORT
│   └── package.json
│
├── todo-frontend/                 # Next.js Application (Port 3000)
│   ├── app/
│   │   ├── layout.tsx             # Root layout
│   │   └── page.tsx               # Startup fetch & CRUD UI
│   └── package.json
│
└── requirement.md                 # Project requirements specification

```

---

## 8. Environment & Setup Checklist

* [ ] MongoDB Atlas cluster created with a database user and Network Access IP whitelisted.
* [ ] `todo-backend/.env` configured with valid `MONGO_URI` and `PORT=4000`.
* [ ] Backend started via `npm run start:dev` and successfully connected to MongoDB Atlas.
* [ ] Frontend started via `npm run dev` on `http://localhost:3000`.
* [ ] Verified end-to-end flow: Add task $\rightarrow$ refresh browser $\rightarrow$ task loads from MongoDB Atlas $\rightarrow$ edit/toggle/delete persists in MongoDB Atlas.