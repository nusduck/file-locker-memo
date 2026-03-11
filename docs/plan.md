# File Locker Memo MVP Plan

## Product goal
Build a small self-hosted web app that combines three lightweight use cases in one place:
- online memo writing
- file locker / file drop
- code and text sync/sharing

The product should be fast to deploy locally, easy to understand, and practical for personal or small-team use. The MVP should optimize for reliability and low maintenance over feature breadth.

## Core scenarios

### 1. Online memo
A user opens the web app in a browser and creates short or medium-length notes.
- Write plain text or markdown notes
- Re-open and continue editing later
- Organize notes with simple titles and updated timestamps
- Quickly copy note content or share a link inside the local environment

### 2. File locker / file drop
A user uploads files into a personal locker from desktop or phone.
- Drag-and-drop upload or file picker upload
- Store common files such as PDFs, images, archives, and documents
- Browse uploaded files in a simple list
- Download files later from another device on the same local network or deployment target

### 3. Code/text sync and sharing
A user pastes code snippets, config text, commands, or temporary text blocks for transfer between devices.
- Create a text/code entry quickly
- Preserve formatting and syntax highlighting for common languages
- Copy content easily
- Optionally use short share links for lightweight internal sharing

## MVP scope
The MVP should focus on one authenticated workspace with a clean, low-friction flow.

Included in MVP:
- Single-user or very small trusted-group usage model
- Basic login or a single shared password gate
- Create, edit, list, and delete memo entries
- Upload, list, download, and delete files
- Create and view text/code snippets
- Markdown rendering for memo preview
- Syntax highlighting for code/text snippets
- Search by title or filename at a basic level
- Local filesystem-backed file storage
- SQLite-backed metadata storage
- Simple responsive UI for desktop and mobile browsers

Nice but still MVP-safe if time allows:
- Expiring share links for snippets/files
- Pin/favorite important notes
- Tags for notes/snippets/files

## Suggested tech stack
Prefer mature, boring, well-supported tools.

### App framework
- **Next.js** with App Router
  - Mature full-stack React framework
  - Good for local deployment and quick admin-style UI work
  - Supports server actions / route handlers for simple CRUD flows

Alternative if wanting even simpler backend boundaries:
- **Express + React/Vite**

Recommendation: use **Next.js** unless there is a strong reason to keep frontend/backend fully separated.

### UI
- **Tailwind CSS** for fast UI assembly
- **shadcn/ui** component patterns for forms, dialogs, tables, buttons
- **Lucide** icons

### Editor / content rendering
Do not build a custom editor from scratch.
- **react-markdown** for markdown rendering
- **CodeMirror 6** or **Monaco Editor** for text/code editing
  - Prefer **CodeMirror 6** for lighter MVP footprint
  - Use simple language packages only as needed
- **highlight.js** or **Prism** for read-only code display
  - If CodeMirror already handles read views well enough, keep one stack and avoid duplication

### File upload
Do not reinvent upload handling.
- Native multipart upload via Next.js route handlers
- **react-dropzone** for drag-and-drop UX
- Store files on local disk under an app-managed uploads directory

### Data / ORM
- **SQLite** for MVP database
- **Prisma** or **Drizzle ORM**
  - Prefer **Prisma** if developer speed is the priority
  - Prefer **Drizzle** if wanting lighter runtime and more SQL control

Recommendation: **SQLite + Prisma** for the first version.

### Auth
Keep auth minimal.
- Single shared password gate stored in environment config, or
- **NextAuth/Auth.js** credentials provider if session handling is desired

Recommendation: start with a simple password/session layer, then upgrade only if needed.

## Data model
Use one database for metadata and local disk for file binaries.

### Note
- `id`
- `title`
- `content` (markdown/plain text)
- `createdAt`
- `updatedAt`
- `isPinned` (optional, default false)

### Snippet
- `id`
- `title`
- `content`
- `language` (optional)
- `createdAt`
- `updatedAt`
- `shareToken` (optional)
- `expiresAt` (optional)

### FileItem
- `id`
- `originalName`
- `storedName`
- `mimeType`
- `sizeBytes`
- `storagePath`
- `createdAt`
- `shareToken` (optional)
- `expiresAt` (optional)

### Optional shared abstraction later
If the app starts feeling fragmented, a later version can unify notes, snippets, and files under a generic `Item` model with typed sub-records. This is not needed for MVP.

## Local deploy path
Keep deployment simple and reproducible.

### Recommended local structure
- App code: `/root/.openclaw/workspace/projects/file-locker-memo`
- Runtime uploads dir: `/root/.openclaw/workspace/projects/file-locker-memo/data/uploads`
- SQLite DB file: `/root/.openclaw/workspace/projects/file-locker-memo/data/app.db`
- Environment config: `/root/.openclaw/workspace/projects/file-locker-memo/.env.local`

### Local run approach
- Install dependencies with the project package manager
- Run development server locally for iteration
- For a simple local production deploy, run the built Next.js app behind a local reverse proxy only if needed

### Practical MVP deployment options
1. **Single-process local app**
   - Best for initial development and personal use
   - Start app directly on a local port

2. **Docker Compose**
   - Useful if consistent local deployment matters
   - Mount `data/` as a persistent volume

Recommendation: start with **single-process local app**, add Docker only after the product shape stabilizes.

## What is intentionally out of scope
To keep the MVP focused, do not include these in the first version:
- Real-time collaborative editing
- Multi-tenant team workspaces
- Rich document editor with block-based editing
- Full version history / diff timeline
- Object storage integration (S3, OSS, MinIO) unless local disk becomes limiting
- Large-media streaming pipeline
- End-to-end encryption scheme
- Public internet hardening for untrusted anonymous uploads
- Advanced permissions / roles
- Desktop or mobile native apps
- AI summarization, OCR, or semantic search

## Recommended build order
1. Scaffold app shell, auth gate, and layout
2. Implement notes CRUD
3. Implement snippet CRUD with syntax highlighting
4. Implement file upload/list/download/delete
5. Add basic search and share-token support if still within MVP budget

## MVP success criteria
The MVP is successful if a user can:
- open the app from browser on two devices
- write and retrieve notes reliably
- upload a file on one device and download it on another
- paste code/text and view it with readable formatting
- run the whole stack locally with minimal setup and persistent storage
