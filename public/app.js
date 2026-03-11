const SNIPPET_LANGUAGE_OPTIONS = [
  '',
  'bash',
  'javascript',
  'typescript',
  'json',
  'html',
  'css',
  'markdown',
  'python',
  'sql',
  'yaml',
  'xml',
];

const BASE_PATH = String(window.__APP_CONFIG__?.basePath || '').replace(/\/+$/, '');
const appPath = (pathname = '/') => {
  const normalized = String(pathname || '/').startsWith('/') ? String(pathname || '/') : `/${String(pathname || '/')}`;
  return BASE_PATH ? `${BASE_PATH}${normalized}` : normalized;
};
const apiPath = (pathname = '/') => appPath(`/api${pathname === '/' ? '' : pathname.startsWith('/') ? pathname : `/${pathname}`}`);

const state = {
  activeTab: 'notes',
  searchQuery: '',
  searchResults: { notes: [], snippets: [], files: [] },
  notes: { items: [], selectedId: null, loading: false, saving: false, deleting: false },
  snippets: { items: [], selectedId: null, loading: false, saving: false, deleting: false },
  files: { items: [], loading: false, uploading: false, deletingId: null, selectedNames: [] },
};

const $ = (id) => document.getElementById(id);
const els = {
  loginView: $('login-view'),
  dashboardView: $('dashboard-view'),
  loginForm: $('login-form'),
  loginButton: $('login-button'),
  loginError: $('login-error'),
  password: $('password'),
  logoutButton: $('logout-button'),
  currentTabLabel: $('current-tab-label'),
  primaryActionButton: $('primary-action-button'),
  globalSearch: $('global-search'),
  globalResults: $('global-results'),
  tabButtons: [...document.querySelectorAll('[data-tab]')],
  tabPanels: {
    notes: $('notes-tab'),
    snippets: $('snippets-tab'),
    files: $('files-tab'),
  },
  notesCount: $('notes-count'),
  notesSelectionLabel: $('notes-selection-label'),
  notesList: $('notes-list'),
  notesListState: $('notes-list-state'),
  notesEmpty: $('notes-empty'),
  noteForm: $('note-form'),
  noteTitle: $('note-title'),
  noteContent: $('note-content'),
  notePreview: $('note-preview'),
  noteEditorTitle: $('note-editor-title'),
  noteEditorMeta: $('note-editor-meta'),
  noteSaveState: $('note-save-state'),
  newNoteButton: $('new-note-button'),
  deleteNoteButton: $('delete-note-button'),
  snippetsCount: $('snippets-count'),
  snippetsSelectionLabel: $('snippets-selection-label'),
  snippetsList: $('snippets-list'),
  snippetsListState: $('snippets-list-state'),
  snippetsEmpty: $('snippets-empty'),
  snippetForm: $('snippet-form'),
  snippetTitle: $('snippet-title'),
  snippetLanguage: $('snippet-language'),
  snippetLanguageCustomField: $('snippet-language-custom-field'),
  snippetLanguageCustom: $('snippet-language-custom'),
  snippetContent: $('snippet-content'),
  snippetPreview: $('snippet-preview'),
  snippetEditorTitle: $('snippet-editor-title'),
  snippetEditorMeta: $('snippet-editor-meta'),
  snippetSaveState: $('snippet-save-state'),
  newSnippetButton: $('new-snippet-button'),
  copySnippetButton: $('copy-snippet-button'),
  deleteSnippetButton: $('delete-snippet-button'),
  fileForm: $('file-form'),
  fileInput: $('file-input'),
  dropzone: $('dropzone'),
  uploadButton: $('upload-button'),
  fileSaveState: $('file-save-state'),
  fileStatus: $('file-status'),
  fileSelection: $('file-selection'),
  filesCount: $('files-count'),
  filesSelectionLabel: $('files-selection-label'),
  filesEmpty: $('files-empty'),
  filesList: $('files-list'),
};

async function api(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  const isFormData = options.body instanceof FormData;
  if (!isFormData && !headers['Content-Type']) headers['Content-Type'] = 'application/json';

  const response = await fetch(url, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message = payload?.error?.message || 'Request failed';
    const error = new Error(message);
    error.payload = payload;
    error.status = response.status;
    throw error;
  }

  return payload;
}

function setAuth(authenticated) {
  els.loginView.classList.toggle('hidden', authenticated);
  els.dashboardView.classList.toggle('hidden', !authenticated);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function formatRelative(value) {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const ranges = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  for (const [unit, amount] of ranges) {
    if (Math.abs(seconds) >= amount || unit === 'minute') {
      return rtf.format(Math.round(seconds / amount), unit);
    }
  }
  return 'just now';
}

function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function setStatus(el, text, tone = 'neutral') {
  el.textContent = text;
  el.dataset.tone = tone;
}

function selectedNote() {
  return state.notes.items.find((item) => item.id === state.notes.selectedId) || null;
}

function selectedSnippet() {
  return state.snippets.items.find((item) => item.id === state.snippets.selectedId) || null;
}

function getSnippetLanguageValue() {
  const selected = els.snippetLanguage.value;
  if (selected === 'other') return els.snippetLanguageCustom.value.trim();
  return selected.trim();
}

function syncSnippetLanguageControls(language = '') {
  const normalized = String(language || '').trim().toLowerCase();
  const useCustom = normalized && !SNIPPET_LANGUAGE_OPTIONS.includes(normalized);
  els.snippetLanguage.value = useCustom ? 'other' : normalized;
  els.snippetLanguageCustomField.classList.toggle('hidden', !useCustom && els.snippetLanguage.value !== 'other');
  els.snippetLanguageCustom.value = useCustom ? normalized : '';
}

function updateSnippetLanguageMeta() {
  const label = getSnippetLanguageValue() || 'plain text';
  const prefix = state.snippets.selectedId ? 'Editing' : 'New snippet';
  els.snippetEditorMeta.textContent = `${prefix} · ${label}`;
}

function resetNoteForm() {
  state.notes.selectedId = null;
  els.noteTitle.value = '';
  els.noteContent.value = '';
  els.deleteNoteButton.classList.add('hidden');
  els.noteEditorTitle.textContent = 'New note';
  els.noteEditorMeta.textContent = 'Start with a title, then write in markdown or plain text.';
  setStatus(els.noteSaveState, 'Ready');
  renderNotePreview();
  renderNotes();
}

function resetSnippetForm() {
  state.snippets.selectedId = null;
  els.snippetTitle.value = '';
  syncSnippetLanguageControls('');
  els.snippetContent.value = '';
  els.deleteSnippetButton.classList.add('hidden');
  els.snippetEditorTitle.textContent = 'New snippet';
  els.snippetEditorMeta.textContent = 'Useful for bash commands, JSON payloads, config blocks, and quick copy-paste flows.';
  setStatus(els.snippetSaveState, 'Ready');
  renderSnippetPreview();
  renderSnippets();
}

function renderNotePreview() {
  const content = els.noteContent.value.trim();
  els.notePreview.innerHTML = content ? marked.parse(content) : 'Your note preview will appear here.';
}

function renderSnippetPreview() {
  const content = els.snippetContent.value;
  const language = getSnippetLanguageValue();
  const highlighter = window.hljs;

  if (!content) {
    els.snippetPreview.textContent = 'Paste code or text to preview highlighting.';
    return;
  }

  if (!highlighter) {
    els.snippetPreview.textContent = content;
    return;
  }

  els.snippetPreview.innerHTML = language && highlighter.getLanguage(language)
    ? highlighter.highlight(content, { language }).value
    : highlighter.highlightAuto(content).value;
}

function noteLineCount(note) {
  const text = String(note.content || '').trim();
  if (!text) return 'Empty note';
  const count = text.split(/\n+/).length;
  return `${count} line${count === 1 ? '' : 's'}`;
}

function snippetLineCount(snippet) {
  const text = String(snippet.content || '').trim();
  if (!text) return 'Empty snippet';
  const count = text.split(/\n+/).length;
  return `${count} line${count === 1 ? '' : 's'}`;
}

function renderNotes() {
  const items = state.notes.items;
  const selected = selectedNote();
  els.notesCount.textContent = String(items.length);
  els.notesSelectionLabel.textContent = selected ? selected.title : 'Fresh draft';
  els.notesListState.classList.toggle('hidden', !state.notes.loading);
  els.notesListState.textContent = state.notes.loading ? 'Loading notes…' : '';

  els.notesEmpty.classList.toggle('hidden', items.length > 0);
  if (!items.length) {
    els.notesEmpty.innerHTML = `
      <h3>No notes yet</h3>
      <p>Notes are for drafts, meeting notes, quick ideas, and anything you want to revisit later.</p>
      <button type="button" data-empty-action="note">Create your first note</button>
      <p class="muted">Examples: standup notes, research scraps, rough drafts.</p>
    `;
  }

  els.notesList.innerHTML = items.map((note) => `
      <button class="item-card item-card--list item-card--index ${note.id === state.notes.selectedId ? 'active' : ''}" type="button" data-note-open="${note.id}">
        <div class="item-card__title-row">
          <strong class="item-title item-title--list">${escapeHtml(note.title)}</strong>
        </div>
        <div class="item-card__footer item-card__footer--index">
          <span class="item-card__kind">Note</span>
          <div class="item-card__meta-cluster item-card__meta-cluster--end">
            <span class="item-meta item-meta--single">${escapeHtml(noteLineCount(note))}</span>
            <span class="item-meta item-meta--single item-meta--timestamp">${escapeHtml(formatRelative(note.updatedAt))}</span>
          </div>
        </div>
      </button>
    `).join('');
}

function renderSnippets() {
  const items = state.snippets.items;
  const selected = selectedSnippet();
  els.snippetsCount.textContent = String(items.length);
  els.snippetsSelectionLabel.textContent = selected ? selected.title : 'Ready to write';
  els.snippetsListState.classList.toggle('hidden', !state.snippets.loading);
  els.snippetsListState.textContent = state.snippets.loading ? 'Loading snippets…' : '';

  els.snippetsEmpty.classList.toggle('hidden', items.length > 0);
  if (!items.length) {
    els.snippetsEmpty.innerHTML = `
      <h3>No snippets yet</h3>
      <p>Snippets are for code, commands, config blocks, and temporary transfer text.</p>
      <button type="button" data-empty-action="snippet">Create your first snippet</button>
      <p class="muted">Examples: bash command, JSON payload, nginx config block.</p>
    `;
  }

  els.snippetsList.innerHTML = items.map((snippet) => `
      <button class="item-card item-card--list item-card--index ${snippet.id === state.snippets.selectedId ? 'active' : ''}" type="button" data-snippet-open="${snippet.id}">
        <div class="item-card__title-row">
          <strong class="item-title item-title--list">${escapeHtml(snippet.title)}</strong>
        </div>
        <div class="item-card__footer item-card__footer--index">
          <span class="item-card__kind">Snippet</span>
          <div class="item-card__meta-cluster item-card__meta-cluster--end">
            <span class="item-meta item-meta--single">${escapeHtml(snippet.language || 'plain text')}</span>
            <span class="item-meta item-meta--single">${escapeHtml(snippetLineCount(snippet))}</span>
            <span class="item-meta item-meta--single item-meta--timestamp">${escapeHtml(formatRelative(snippet.updatedAt))}</span>
          </div>
        </div>
      </button>
    `).join('');
}

function renderFiles() {
  const items = state.files.items;
  const selectedCount = state.files.selectedNames.length;
  els.filesCount.textContent = String(items.length);
  els.filesSelectionLabel.textContent = selectedCount ? `${selectedCount} queued` : 'Nothing queued';
  els.filesEmpty.classList.toggle('hidden', items.length > 0);
  if (!items.length) {
    els.filesEmpty.innerHTML = `
      <h3>No files yet</h3>
      <p>Files stay stored locally in the locker, ready for download whenever you need them.</p>
      <button type="button" data-empty-action="file">Upload files</button>
      <p class="muted">Useful for PDFs, screenshots, archives, and working docs.</p>
    `;
  }

  els.fileSelection.classList.toggle('hidden', selectedCount === 0);
  els.dropzone.classList.toggle('dropzone--pending', selectedCount > 0);
  els.uploadButton.disabled = selectedCount === 0 || state.files.uploading;
  els.uploadButton.textContent = state.files.uploading
    ? 'Uploading…'
    : selectedCount > 0
      ? `Upload ${selectedCount} file${selectedCount === 1 ? '' : 's'}`
      : 'Upload files';

  els.fileSelection.innerHTML = selectedCount
    ? `
      <div class="selection-strip__header">
        <strong>${selectedCount} file${selectedCount === 1 ? '' : 's'} ready to upload</strong>
        <span class="item-badge item-badge--pending">Pending upload</span>
      </div>
      <div class="selection-strip__names">${state.files.selectedNames.map((name) => `<span class="selection-pill">${escapeHtml(name)}</span>`).join('')}</div>
    `
    : '';

  els.filesList.innerHTML = items.map((file) => `
    <article class="file-row">
      <div class="file-row__main">
        <div class="file-row__headline">
          <strong class="item-title item-title--list">${escapeHtml(file.originalName)}</strong>
          <span class="item-badge">${escapeHtml(file.extension || 'file')}</span>
        </div>
        <div class="file-row__meta">
          <span class="item-meta item-meta--single">${escapeHtml(file.mimeType || 'unknown type')}</span>
          <span class="item-meta item-meta--single">${escapeHtml(formatBytes(file.sizeBytes))}</span>
          <span class="item-meta item-meta--single">Added ${escapeHtml(formatRelative(file.createdAt))}</span>
        </div>
      </div>
      <div class="file-actions">
        <a class="button-link" href="${appPath(`/api/files/${file.id}/download`)}">Download</a>
        <button data-file-delete="${file.id}" type="button" class="danger ghost">Delete</button>
      </div>
    </article>
  `).join('');
}

function renderGlobalResults() {
  const q = state.searchQuery.trim();
  const total = state.searchResults.notes.length + state.searchResults.snippets.length + state.searchResults.files.length;
  els.globalResults.classList.toggle('hidden', !q);
  if (!q) return;

  if (!total) {
    els.globalResults.innerHTML = `
      <div class="section-heading"><div><h2>Search results</h2><p class="muted">Nothing matched “${escapeHtml(q)}”.</p></div></div>
      <div class="empty-state compact">
        <h3>No results yet</h3>
        <p>Try a shorter search, switch tabs, or create a new note, snippet, or upload.</p>
      </div>
    `;
    return;
  }

  const renderSection = (title, items, type) => `
    <section class="search-group">
      <div class="search-group__header">
        <h3>${title}</h3>
        <span class="muted">${items.length}</span>
      </div>
      <div class="search-group__list">
        ${items.map((item) => `
          <button class="search-result" type="button" data-search-open="${type}:${item.id}">
            <strong>${escapeHtml(item.title || item.originalName)}</strong>
            <span class="item-meta">${escapeHtml(item.excerpt || item.language || item.mimeType || formatDate(item.createdAt || item.updatedAt))}</span>
          </button>
        `).join('')}
      </div>
    </section>
  `;

  els.globalResults.innerHTML = `
    <div class="section-heading"><div><h2>Search results</h2><p class="muted">Showing matches across notes, snippets, and files.</p></div></div>
    <div class="search-grid">
      ${renderSection('Notes', state.searchResults.notes, 'notes')}
      ${renderSection('Snippets', state.searchResults.snippets, 'snippets')}
      ${renderSection('Files', state.searchResults.files, 'files')}
    </div>
  `;
}

async function loadNotes() {
  state.notes.loading = true;
  renderNotes();
  try {
    const data = await api(apiPath(`/notes${state.searchQuery ? `?q=${encodeURIComponent(state.searchQuery)}` : ''}`));
    state.notes.items = data.data;
    if (state.notes.selectedId && !state.notes.items.some((item) => item.id === state.notes.selectedId)) {
      resetNoteForm();
    }
  } finally {
    state.notes.loading = false;
    renderNotes();
  }
}

async function loadSnippets() {
  state.snippets.loading = true;
  renderSnippets();
  try {
    const data = await api(apiPath(`/snippets${state.searchQuery ? `?q=${encodeURIComponent(state.searchQuery)}` : ''}`));
    state.snippets.items = data.data;
    if (state.snippets.selectedId && !state.snippets.items.some((item) => item.id === state.snippets.selectedId)) {
      resetSnippetForm();
    }
  } finally {
    state.snippets.loading = false;
    renderSnippets();
  }
}

async function loadFiles() {
  state.files.loading = true;
  try {
    const data = await api(apiPath('/files'));
    state.files.items = state.searchQuery
      ? data.data.filter((file) => file.originalName.toLowerCase().includes(state.searchQuery.toLowerCase()))
      : data.data;
  } finally {
    state.files.loading = false;
    renderFiles();
  }
}

async function loadGlobalResults() {
  if (!state.searchQuery.trim()) {
    state.searchResults = { notes: [], snippets: [], files: [] };
    renderGlobalResults();
    return;
  }
  const data = await api(apiPath(`/search?q=${encodeURIComponent(state.searchQuery.trim())}`));
  state.searchResults = data.data;
  renderGlobalResults();
}

function openNote(id) {
  const note = state.notes.items.find((item) => item.id === id);
  if (!note) return;
  state.notes.selectedId = id;
  els.noteTitle.value = note.title;
  els.noteContent.value = note.content;
  els.deleteNoteButton.classList.remove('hidden');
  els.noteEditorTitle.textContent = note.title;
  els.noteEditorMeta.textContent = `Created ${formatDate(note.createdAt)} · Updated ${formatDate(note.updatedAt)}`;
  setStatus(els.noteSaveState, 'Editing');
  renderNotes();
  renderNotePreview();
}

function openSnippet(id) {
  const snippet = state.snippets.items.find((item) => item.id === id);
  if (!snippet) return;
  state.snippets.selectedId = id;
  els.snippetTitle.value = snippet.title;
  syncSnippetLanguageControls(snippet.language || '');
  els.snippetContent.value = snippet.content;
  els.deleteSnippetButton.classList.remove('hidden');
  els.snippetEditorTitle.textContent = snippet.title;
  els.snippetEditorMeta.textContent = `Updated ${formatDate(snippet.updatedAt)} · ${snippet.language || 'plain text'}`;
  setStatus(els.snippetSaveState, 'Editing');
  renderSnippets();
  renderSnippetPreview();
}

async function refreshAll() {
  await Promise.all([loadNotes(), loadSnippets(), loadFiles(), loadGlobalResults()]);
}

let searchTimer = null;
function queueSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    refreshAll().catch(handleUiError);
  }, 180);
}

function handleUiError(error) {
  console.error(error);
  if (!els.dashboardView.classList.contains('hidden')) {
    if (error.status === 401) {
      setAuth(false);
      els.loginError.textContent = 'Your session ended. Unlock the workspace again.';
      return;
    }
    els.fileStatus.textContent = error.message;
  }
}

els.loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  els.loginButton.disabled = true;
  els.loginError.textContent = '';
  try {
    await api(apiPath('/auth/login'), { method: 'POST', body: JSON.stringify({ password: els.password.value }) });
    setAuth(true);
    await refreshAll();
  } catch (error) {
    els.loginError.textContent = error.message;
  } finally {
    els.loginButton.disabled = false;
  }
});

els.logoutButton.addEventListener('click', async () => {
  await api(apiPath('/auth/logout'), { method: 'POST' });
  setAuth(false);
  els.password.value = '';
});

els.globalSearch.addEventListener('input', () => {
  state.searchQuery = els.globalSearch.value;
  queueSearch();
});

for (const button of els.tabButtons) {
  button.addEventListener('click', () => setActiveTab(button.dataset.tab));
}

function setActiveTab(tab) {
  state.activeTab = tab;
  els.currentTabLabel.textContent = tab.charAt(0).toUpperCase() + tab.slice(1);
  for (const button of els.tabButtons) button.classList.toggle('active', button.dataset.tab === tab);
  for (const [name, panel] of Object.entries(els.tabPanels)) panel.classList.toggle('active', name === tab);

  const actions = {
    notes: { label: 'New note', onClick: () => { resetNoteForm(); els.noteTitle.focus(); } },
    snippets: { label: 'New snippet', onClick: () => { resetSnippetForm(); els.snippetTitle.focus(); } },
    files: { label: 'Upload files', onClick: () => els.fileInput.click() },
  };
  const action = actions[tab];
  els.primaryActionButton.textContent = action.label;
  els.primaryActionButton.onclick = action.onClick;
}

els.newNoteButton.addEventListener('click', () => {
  resetNoteForm();
  els.noteTitle.focus();
});
els.newSnippetButton.addEventListener('click', () => {
  resetSnippetForm();
  els.snippetTitle.focus();
});
els.noteContent.addEventListener('input', () => {
  setStatus(els.noteSaveState, 'Unsaved changes', 'warn');
  renderNotePreview();
});
els.noteTitle.addEventListener('input', () => setStatus(els.noteSaveState, 'Unsaved changes', 'warn'));
els.snippetContent.addEventListener('input', () => {
  setStatus(els.snippetSaveState, 'Unsaved changes', 'warn');
  updateSnippetLanguageMeta();
  renderSnippetPreview();
});
els.snippetTitle.addEventListener('input', () => {
  setStatus(els.snippetSaveState, 'Unsaved changes', 'warn');
  updateSnippetLanguageMeta();
});
els.snippetLanguage.addEventListener('change', () => {
  const isOther = els.snippetLanguage.value === 'other';
  els.snippetLanguageCustomField.classList.toggle('hidden', !isOther);
  if (!isOther) els.snippetLanguageCustom.value = '';
  setStatus(els.snippetSaveState, 'Unsaved changes', 'warn');
  updateSnippetLanguageMeta();
  renderSnippetPreview();
  if (isOther) els.snippetLanguageCustom.focus();
});
els.snippetLanguageCustom.addEventListener('input', () => {
  setStatus(els.snippetSaveState, 'Unsaved changes', 'warn');
  updateSnippetLanguageMeta();
  renderSnippetPreview();
});
window.addEventListener('hljs-ready', () => {
  renderSnippetPreview();
});

els.noteForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setStatus(els.noteSaveState, 'Saving…');
  try {
    const payload = { title: els.noteTitle.value, content: els.noteContent.value };
    const method = state.notes.selectedId ? 'PUT' : 'POST';
    const url = state.notes.selectedId ? apiPath(`/notes/${state.notes.selectedId}`) : apiPath('/notes');
    const result = await api(url, { method, body: JSON.stringify(payload) });
    state.notes.selectedId = result.data.id;
    await loadNotes();
    openNote(result.data.id);
    setStatus(els.noteSaveState, 'Saved', 'success');
  } catch (error) {
    setStatus(els.noteSaveState, error.message, 'danger');
  }
});

els.snippetForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setStatus(els.snippetSaveState, 'Saving…');
  try {
    const payload = { title: els.snippetTitle.value, content: els.snippetContent.value, language: getSnippetLanguageValue() };
    const method = state.snippets.selectedId ? 'PUT' : 'POST';
    const url = state.snippets.selectedId ? apiPath(`/snippets/${state.snippets.selectedId}`) : apiPath('/snippets');
    const result = await api(url, { method, body: JSON.stringify(payload) });
    state.snippets.selectedId = result.data.id;
    await loadSnippets();
    openSnippet(result.data.id);
    setStatus(els.snippetSaveState, 'Saved', 'success');
  } catch (error) {
    setStatus(els.snippetSaveState, error.message, 'danger');
  }
});

els.deleteNoteButton.addEventListener('click', async () => {
  if (!state.notes.selectedId) return;
  if (!window.confirm('Delete this note? This cannot be undone.')) return;
  setStatus(els.noteSaveState, 'Deleting…');
  try {
    await api(apiPath(`/notes/${state.notes.selectedId}`), { method: 'DELETE' });
    await loadNotes();
    resetNoteForm();
    setStatus(els.noteSaveState, 'Deleted', 'success');
  } catch (error) {
    setStatus(els.noteSaveState, error.message, 'danger');
  }
});

els.deleteSnippetButton.addEventListener('click', async () => {
  if (!state.snippets.selectedId) return;
  if (!window.confirm('Delete this snippet? This cannot be undone.')) return;
  setStatus(els.snippetSaveState, 'Deleting…');
  try {
    await api(apiPath(`/snippets/${state.snippets.selectedId}`), { method: 'DELETE' });
    await loadSnippets();
    resetSnippetForm();
    setStatus(els.snippetSaveState, 'Deleted', 'success');
  } catch (error) {
    setStatus(els.snippetSaveState, error.message, 'danger');
  }
});

els.copySnippetButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(els.snippetContent.value || '');
    setStatus(els.snippetSaveState, 'Copied to clipboard', 'success');
  } catch (_error) {
    setStatus(els.snippetSaveState, 'Clipboard access was not available.', 'danger');
  }
});

els.notesList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-note-open]');
  if (button) openNote(button.dataset.noteOpen);
});
els.snippetsList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-snippet-open]');
  if (button) openSnippet(button.dataset.snippetOpen);
});
els.globalResults.addEventListener('click', (event) => {
  const button = event.target.closest('[data-search-open]');
  if (!button) return;
  const [type, id] = button.dataset.searchOpen.split(':');
  if (type === 'notes') {
    setActiveTab('notes');
    openNote(id);
  } else if (type === 'snippets') {
    setActiveTab('snippets');
    openSnippet(id);
  } else {
    setActiveTab('files');
  }
});

document.body.addEventListener('click', (event) => {
  const button = event.target.closest('[data-empty-action]');
  if (!button) return;
  if (button.dataset.emptyAction === 'note') {
    setActiveTab('notes');
    resetNoteForm();
    els.noteTitle.focus();
  } else if (button.dataset.emptyAction === 'snippet') {
    setActiveTab('snippets');
    resetSnippetForm();
    els.snippetTitle.focus();
  } else {
    setActiveTab('files');
    els.fileInput.click();
  }
});

els.filesList.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-file-delete]');
  if (!button) return;
  if (!window.confirm('Delete this file from local storage?')) return;
  setStatus(els.fileSaveState, 'Deleting…');
  try {
    await api(apiPath(`/files/${button.dataset.fileDelete}`), { method: 'DELETE' });
    await loadFiles();
    await loadGlobalResults();
    setStatus(els.fileSaveState, 'Deleted', 'success');
  } catch (error) {
    setStatus(els.fileSaveState, error.message, 'danger');
  }
});

els.fileInput.addEventListener('change', () => {
  state.files.selectedNames = [...els.fileInput.files].map((file) => file.name);
  els.fileStatus.textContent = state.files.selectedNames.length
    ? `${state.files.selectedNames.length} file${state.files.selectedNames.length === 1 ? '' : 's'} selected and waiting to upload.`
    : 'No upload in progress.';
  setStatus(els.fileSaveState, state.files.selectedNames.length ? 'Pending upload' : 'Ready', state.files.selectedNames.length ? 'warn' : 'neutral');
  renderFiles();
});

els.fileForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!els.fileInput.files.length) {
    els.fileStatus.textContent = 'Choose at least one file first.';
    setStatus(els.fileSaveState, 'Waiting for files', 'warn');
    renderFiles();
    return;
  }
  const formData = new FormData();
  for (const file of els.fileInput.files) formData.append('files', file);
  state.files.uploading = true;
  els.fileStatus.textContent = `Uploading ${els.fileInput.files.length} file${els.fileInput.files.length === 1 ? '' : 's'}…`;
  setStatus(els.fileSaveState, 'Uploading…');
  renderFiles();
  try {
    const response = await api(apiPath('/files'), { method: 'POST', body: formData });
    const count = response.data.length;
    els.fileStatus.textContent = `Uploaded ${count} file${count === 1 ? '' : 's'}.`;
    els.fileInput.value = '';
    state.files.selectedNames = [];
    await loadFiles();
    await loadGlobalResults();
    setStatus(els.fileSaveState, 'Uploaded', 'success');
  } catch (error) {
    els.fileStatus.textContent = error.message;
    setStatus(els.fileSaveState, error.message, 'danger');
  } finally {
    state.files.uploading = false;
    renderFiles();
  }
});

async function init() {
  renderNotePreview();
  renderSnippetPreview();
  renderNotes();
  renderSnippets();
  renderFiles();
  setActiveTab('notes');
  try {
    const status = await api(apiPath('/auth/status'));
    const authenticated = status.data.authenticated;
    setAuth(authenticated);
    if (authenticated) await refreshAll();
  } catch (error) {
    console.error(error);
    setAuth(false);
  }
}

init();
