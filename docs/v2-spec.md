# File Locker Memo V2 Spec

## Product goal
File Locker Memo V2 should turn the current three-column MVP into a calmer, more productized workspace for trusted personal or small-group use. The goal is to make notes, snippets, and files feel like parts of one coherent locker instead of three adjacent forms.

V2 should optimize for:
- faster daily capture and retrieval
- clearer information hierarchy across Notes, Snippets, and Files
- stronger metadata and searchability
- predictable backend behavior and maintainable server code
- a more deliberate, less template-like UI guided by impeccable-openclaw principles

The product should still stay local-first, simple to deploy, and intentionally narrow in scope.

---

## Current-state assessment
The current MVP is functional and already covers the core use cases:
- shared-password auth
- notes CRUD with markdown preview
- snippets CRUD with syntax highlighting
- file upload/list/download/delete
- SQLite + local disk persistence
- single dashboard search

However, the current implementation has product gaps that V2 should address:
- the UI is form-first rather than browse-first, so it feels like three editors placed side by side
- the information architecture is weak on mobile and only passable on desktop
- item lists are shallow, with limited metadata and weak empty states
- search is technically global but not visually integrated as a product-level control
- backend routes are consistent only at a basic level; data shaping and response structure should be normalized before more features are added
- render helpers are mixed into the API layer even though the frontend already renders markdown/highlight previews
- file handling lacks richer metadata and lifecycle structure

V2 should keep the app small while making it feel intentional.

---

## Scoped feature upgrade plan

### V2 priorities
1. **Notes tab first**
   - make notes the strongest daily-use surface
   - improve note creation, scanning, and metadata visibility
2. **Snippets tab second**
   - preserve quick paste/copy workflows
   - make language and update metadata easier to scan
3. **Files tab third**
   - strengthen upload clarity and file metadata presentation
   - keep file flows dead simple
4. **Shared search / command area**
   - provide one obvious global retrieval/control surface
5. **Backend consistency and maintainability**
   - normalize route shapes, validation, and data contracts

### In scope for V2
- tab-based app shell replacing the current simultaneous three-panel dashboard
- global search bar or compact command area in the top app chrome
- stronger list/detail workflow for notes, snippets, and files
- improved empty states and first-run guidance in every tab
- richer metadata display across all item types
- consistent create/edit/delete patterns across notes and snippets
- clearer upload state and feedback for files
- backend refactor for modular route handling and normalized API responses
- migration-safe schema expansion for metadata and sorting needs
- test coverage for key CRUD and auth paths
- UI polish pass focused on clarity, spacing, and action hierarchy

### Explicitly out of scope for V2
- multi-user accounts and roles
- public sharing system
- real-time collaboration
- version history / revision browsing
- object storage migration
- full-text search engine beyond SQLite-safe scoped search
- AI features

---

## Tab-based information architecture

### App shell
Replace the current 3-column always-open layout with a tabbed workspace.

### Top chrome
The top chrome should contain:
- app title and small product descriptor
- global search input or command field
- current tab indicator
- primary action button that changes by tab when helpful
- secondary account action (logout)

This should become the product’s anchor, not just a toolbar.

### Primary tabs

#### 1. Notes tab
**Priority:** highest

**Purpose:** daily capture, revisit, and editing of markdown/plain notes.

**Structure:**
- left/list region: notes index
- right/detail region: active note editor + preview, or stacked sections on mobile

**Notes list content:**
- title
- short content excerpt
- updated timestamp
- optional created timestamp in detail view
- future-safe slot for tags/pin state without needing to implement them in V2

**Notes interactions:**
- create new note
- open note from list
- save with clear dirty/saved state
- delete with explicit confirmation pattern
- search should filter notes when the Notes tab is active, while still allowing global results mode if implemented

**Notes empty state requirements:**
- explain what notes are for in one sentence
- show one primary CTA: Create your first note
- include 1-2 example note types such as meeting notes, quick ideas, drafts

#### 2. Snippets tab
**Priority:** second

**Purpose:** fast cross-device code/text transfer with readable formatting.

**Structure:**
- left/list region: snippet index
- right/detail region: snippet editor + rendered preview

**Snippet list content:**
- title
- language badge or plain-text label
- updated timestamp
- short excerpt or first line if useful

**Snippet interactions:**
- create new snippet
- edit title/language/content
- copy content quickly
- save and delete with the same interaction logic as notes

**Snippet empty state requirements:**
- explain that snippets are for code, commands, config, or temporary transfer text
- primary CTA: Create your first snippet
- helper examples: bash command, JSON payload, config block

#### 3. Files tab
**Priority:** third

**Purpose:** lightweight personal locker and drop zone.

**Structure:**
- top action zone: upload/drop area
- main list region: files index
- optional side/detail pane for metadata and quick actions on larger screens

**File list content:**
- original filename
- file type / mime summary
- size
- upload date/time
- optional relative freshness treatment such as “2 hours ago”, with exact timestamp in detail or tooltip

**File interactions:**
- upload one or more files
- see upload success/failure clearly
- download
- delete with confirmation

**Files empty state requirements:**
- explain that files stay stored locally in the locker
- primary CTA: Upload files
- mention supported general use cases: PDFs, screenshots, archives, docs

### Shared/global search or command area
V2 should include one shared control near the top of the app.

Recommended approach:
- default state: a global search box with placeholder like `Search notes, snippets, and files`
- optional enhancement: slash-like command affordance for `new note`, `new snippet`, or `upload files`

Search behavior should support:
- global results mode across all tabs
- scoped filtering within the active tab
- empty-results state with clear next actions

If command behavior is added, it should stay deliberately small and not become a pseudo-IDE.

---

## Content model and metadata upgrades

### Notes
Keep the core fields:
- id
- title
- content
- createdAt
- updatedAt

Add or prepare for:
- excerpt or derived preview text at read time
- optional archivedAt or isArchived later, but not required to ship V2

### Snippets
Keep:
- id
- title
- content
- language
- createdAt
- updatedAt

Add or prepare for:
- derived preview text
- normalized empty language handling (`null` or empty string, pick one and keep it consistent)

### Files
Keep:
- id
- originalName
- storedName
- mimeType
- sizeBytes
- storagePath
- createdAt

Add in V2 if cheap and useful:
- extension
- checksum or content hash for future maintainability and duplicate detection groundwork
- deletedAt only if soft-delete is needed later; otherwise stay hard-delete in V2

### Cross-entity metadata display rules
Across all tabs, metadata should be shown consistently:
- primary line = title/name
- secondary line = type/language + timestamps + size where relevant
- tertiary content = excerpt or supportive context only when it helps scan speed

---

## Backend and data-flow upgrade requirements

## Architectural goals
The backend should remain simple, but the next iteration should stop accumulating one-file coupling.

### 1. Modularize the server
Refactor `server.js` into clear modules such as:
- auth
- notes routes/service
- snippets routes/service
- files routes/service
- database/bootstrap
- validation/helpers

The goal is maintainability, not framework churn. Express can stay.

### 2. Normalize API contracts
All CRUD endpoints should follow a consistent response shape.

Recommended envelope:
- success responses: `{ data, meta? }`
- error responses: `{ error: { code, message, details? } }`

At minimum, Notes, Snippets, and Files should align on:
- list response shapes
- create/update payload validation
- not-found behavior
- delete success behavior

### 3. Separate storage models from presentation transforms
The current dashboard route returns rendered HTML for notes/snippets even though the frontend already performs rendering. V2 should:
- return canonical raw data from the API
- keep markdown rendering and syntax highlighting in the frontend presentation layer
- optionally return derived plain-text excerpts only when useful for list scanning

This reduces duplication and makes the data layer easier to evolve.

### 4. Improve query structure
Instead of one dashboard route acting as the main read layer, move toward:
- `GET /api/notes`
- `GET /api/snippets`
- `GET /api/files`
- optional `GET /api/search?q=...`

Benefits:
- clearer ownership per resource
- easier testing
- easier tab-by-tab loading
- smaller payloads
- cleaner caching/reload behavior

### 5. Add validation discipline
V2 should add request validation for all write paths:
- title required rules
- content length ceilings
- language normalization
- file upload count/size/type constraints
- sanitized string trimming behavior

Validation can be done with a light library or hand-rolled helpers, but it must be centralized.

### 6. Improve file lifecycle consistency
File upload and delete flows should be transactionally safer.

Requirements:
- insert metadata only when file persistence succeeds
- if metadata insert fails after upload, remove the orphaned file
- if delete removes DB row but disk deletion fails, log and surface a recoverable error strategy
- keep filenames opaque on disk and human-readable in metadata

### 7. Define frontend data flow by tab
Each tab should own its own loader and local state:
- Notes tab loads notes list and active note data
- Snippets tab loads snippets list and active snippet data
- Files tab loads files list and upload status
- global search can hit a shared endpoint or fan out across resources

Avoid a single giant `state` object that becomes harder to reason about as the product grows.

### 8. Migration and schema requirements
V2 must preserve existing user data.

Requirements:
- startup-safe schema migration strategy for SQLite
- additive schema changes only unless a migration step is explicitly implemented
- backfill logic for any new file metadata fields if introduced
- documented upgrade path in docs if DB changes are made

### 9. Performance and reliability guardrails
- keep list queries ordered and indexed by the main timestamp fields if query cost grows
- keep auth/session logic simple but isolated
- preserve WAL mode
- maintain local disk storage by default
- avoid adding heavy framework complexity unless clearly justified

---

## UI polish requirements guided by impeccable-openclaw principles

V2 should not chase “more design.” It should become calmer, clearer, and more confident.

### 1. Stronger hierarchy
- there must be one obvious primary action per view
- list, editor, preview, and metadata should have distinct visual roles
- headings, descriptions, and meta text must not compete equally for attention
- destructive actions should never visually compete with save/create actions

### 2. Better spacing and layout rhythm
- replace cramped stacked controls with a consistent spacing system
- reduce the feeling of many similar cards nested inside each other
- let lists breathe; make edit/detail areas feel anchored
- on desktop, use split panes or strong columns; on mobile, use stacked sections with preserved action priority

### 3. More intentional surfaces and color use
- keep the dark look only if it remains readable and restrained
- use accent color primarily for active state, focus, and primary action
- avoid overdecorated gradients and low-contrast secondary text
- ensure metadata remains readable without overpowering content

### 4. Better typography and metadata treatment
- sharpen the type scale between page title, tab title, item title, and metadata
- use calm secondary labels instead of filler copy
- keep file types, languages, timestamps, and sizes consistently formatted
- excerpts should help scanning, not create noise

### 5. Interaction quality and system states
Every major action needs clear states:
- default
- hover
- focus-visible
- loading
- success
- empty
- error
- destructive confirmation

Specific V2 expectations:
- save actions should show saved/saving feedback
- uploads should show progress or at least a clear in-flight state
- delete should require explicit confirmation for files and preferably for notes/snippets
- search empty results should suggest what to do next

### 6. Better empty states
Each tab should ship with empty states that include:
- a crisp explanation of the tab’s purpose
- one clear action
- one or two grounded examples

Avoid generic “Nothing here yet.” copy with no direction.

### 7. Mobile responsiveness with preserved intent
- tabs should remain obvious on smaller screens
- primary actions should stay reachable without hunting
- metadata should collapse gracefully instead of wrapping into visual mush
- previews should remain useful without overwhelming editing surfaces

### 8. Reduce AI-template smell
Actively avoid:
- too many identical rounded cards
- decorative gradients with no structural purpose
- vague button labels like “Submit” where “Save note” or “Upload files” is clearer
- weak active states in tab navigation
- indiscriminate muted text that harms readability

---

## Testing requirements

### Functional testing
V2 should include coverage for the most important workflows.

#### Auth
- valid password login succeeds
- invalid password login fails with clear error
- protected routes reject unauthenticated requests
- logout clears access

#### Notes
- create note
- edit note
- delete note
- list ordering uses updated timestamp
- search/filter returns expected notes

#### Snippets
- create snippet
- edit snippet
- copy affordance works in UI test where practical
- delete snippet
- language field normalization behaves consistently

#### Files
- upload one file
- upload multiple files within limits
- download file
- delete file removes both metadata and stored asset
- oversized upload is rejected cleanly

### API testing
At minimum, add automated tests for:
- success and error response formats
- validation failures
- not-found resource handling
- file route edge cases

### UI testing
Add lightweight UI/integration coverage for:
- tab switching
- active item selection
- empty states rendering
- search behavior
- primary action visibility per tab

### Regression testing
Before shipping V2, verify that existing MVP data still appears correctly after any schema or route refactor.

### Manual QA checklist
Maintain a concise QA checklist for:
- desktop Chromium
- mobile-width viewport
- login/logout
- note/snippet save flows
- file upload/download/delete
- empty state quality
- keyboard focus visibility

---

## Implementation guidance and rollout order

### Recommended build order
1. Refactor backend into modular resource routes and normalized response shapes
2. Add resource-specific read endpoints and optional shared search endpoint
3. Introduce new tabbed app shell with top-level global search/action area
4. Rebuild Notes tab as the flagship workflow
5. Rebuild Snippets tab to mirror the improved pattern
6. Rebuild Files tab with stronger upload and metadata UX
7. Add empty/error/loading states and confirmations
8. Add automated tests and refresh QA docs

### Acceptance criteria for V2
V2 is successful when:
- the app feels like one coherent product instead of three neighboring tools
- Notes, Snippets, and Files each have a clear tab with stronger scanning and editing flow
- search is more visible and useful
- metadata is consistently displayed across entities
- backend code is easier to extend without editing one large file
- CRUD behavior remains reliable and existing data survives the upgrade
- the interface feels calmer, clearer, and more deliberate under impeccable-openclaw standards

---

## Summary
V2 should not become a bigger app. It should become a better-shaped app: tabbed, clearer, more maintainable, and more trustworthy in daily use. Notes lead, snippets support quick transfer, files stay practical, and the backend becomes disciplined enough to carry future iterations without turning brittle.
