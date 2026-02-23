# TaskFlow: Progress & Planning

## ✅ Completed Features
*   **Authentication & User System:** Registration, Login, Session Management (NextAuth).
*   **Core Project Management:** Create, Read, Update, Delete (CRUD) operations for projects.
*   **Kanban Boards:** Fully functional drag-and-drop boards with customizable columns and tasks.
*   **Task Details:** Modal for task details with rich-text descriptions (`@tiptap/react`).
*   **Checklists:** Sub-task checklists on individual tasks with progress bars.
*   **Project Categorization:** Categories with custom colors and default seeding.
*   **Project Statuses:** Track projects as Planning, In Progress, On Hold, or Completed.
*   **Notion-Style Comments:** Rich-text comment section on tasks with `@mention` functionality.
*   **Notification System:** 
    *   In-app bell notifications.
    *   Settings page to configure Email (SMTP) and Webhook notifications.
*   **Favorites (Stars):** Replaced "Bookmarks" with a standard "Favorites" system (starred projects).
*   **Dashboard Redesign:** High-level statistics, project summaries, and status filtering.
*   **Dark Modern UI/UX:** Built with Tailwind CSS, `shadcn/ui`, and Lucide icons.

## 🚧 Currently In Progress (High Impact Features)
We are currently rolling out 6 "High Impact" features. The database schema has been updated, and the backend routes for several of these are built. We are now wiring up the frontend components.

1.  🔍 **Global Search (⌘K Command Palette)**
    *   *Status:* **Complete**. Backend API (`/api/search`) and frontend component (`CommandPalette`) are built and active on `⌘K`.
2.  📊 **Task Analytics Dashboard**
    *   *Status:* **Complete**. Backend API (`/api/analytics`) and frontend page (`/dashboard/analytics`) using `recharts` are built and added to the sidebar.
3.  📅 **Calendar View**
    *   *Status:* **Complete**. Frontend page (`/dashboard/calendar`) showing project deadlines and task due dates mapped to a monthly grid is built and added to the sidebar.
4.  📎 **File Attachments**
    *   *Status:* Backend API (`/api/attachments`) built (local file storage). **Frontend needed.**
5.  🏷️ **Task Labels/Tags**
    *   *Status:* Backend API (`/api/labels`) built. **Frontend needed.**
6.  🔄 **Task Dependencies** ("Blocked by" / "Blocks")
    *   *Status:* Backend API (`/api/dependencies`) built. **Frontend needed.**

## 🎯 Next Steps / Pending Work

### 1. Finish High-Impact UI Wiring
*   **Labels UI:** Add a label manager to the Project settings/board, and a way to apply labels inside the Task Dialog. Update task cards to display labels.
*   **Attachments UI:** Add a file upload dropzone in the Task Dialog. Render a list of attached files with icons and download links.
*   **Dependencies UI:** Add a section in the Task Dialog to link tasks together (e.g., "This task is blocked by..."). Search and select existing tasks in the project to link them.

### 2. Move to Medium Impact (Quality of Life) Features
Once the High Impact features are polished, we can move down your priority list:
*   📋 **Task Templates:** Save and reuse common task structures.
*   ⏱️ **Time Tracking:** Start/stop timers, log hours.
*   🔀 **Multiple Board Views:** List, Table, and Kanban toggles.
*   📌 **Pinned Tasks:** Pin critical tasks to the top of a column.
*   🔔 **Real-time Updates:** Sockets/SSE for live board syncing.

### 3. Stability & Polish
*   Ensure the local file upload directory (`public/uploads`) is tracked/ignored properly in `git`.
*   Mobile responsiveness tweaks for the new Calendar and Analytics views.
*   Refactor/Clean up stale IDE TypeScript errors if they persist after build.
