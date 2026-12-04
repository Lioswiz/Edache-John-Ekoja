(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const loginView = $('login-view');
  const dashboardView = $('dashboard-view');
  let profile = null;
  let pictureDirty = false;

  // ---- helpers ----

  async function api(path, options = {}) {
    const res = await fetch(path, {
      headers: options.body && !(options.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : undefined,
      ...options,
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* non-JSON response */
    }
    if (!res.ok) {
      const message = (data && data.detail) || `Request failed (${res.status})`;
      const err = new Error(message);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function setSaveStatus(text, isError = false) {
    const el = $('save-status');
    el.textContent = text;
    el.classList.toggle('text-dark-error', isError);
  }

  // ---- tech stack editor ----

  const STACK_ROW_CLASS =
    'stack-row grid grid-cols-12 gap-2 items-start rounded border border-dark-outline-variant bg-dark-surface-container-lowest/80 p-3';

  function stackRowHtml(item = {}) {
    return `
      <div class="${STACK_ROW_CLASS}">
        <input data-stack="icon" type="text" placeholder="Icon (e.g. Py)" value="${escapeAttr(item.icon || '')}" maxlength="8" class="col-span-3 sm:col-span-2 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-mono text-mono-sm px-2.5 py-2 focus:border-dark-primary focus:outline-none">
        <input data-stack="name" type="text" placeholder="Technology name" value="${escapeAttr(item.name || '')}" maxlength="60" class="col-span-9 sm:col-span-3 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3 py-2 focus:border-dark-primary focus:outline-none">
        <input data-stack="description" type="text" placeholder="Short description" value="${escapeAttr(item.description || '')}" maxlength="300" class="col-span-10 sm:col-span-6 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3 py-2 focus:border-dark-primary focus:outline-none">
        <button type="button" data-remove-row class="col-span-2 sm:col-span-1 inline-flex items-center justify-center rounded border border-dark-outline-variant bg-dark-surface-container-low text-dark-error hover:bg-dark-surface-container transition-colors duration-state-change h-9 sm:h-10 w-full sm:w-10" aria-label="Remove technology">
          <span class="material-symbols-outlined text-label-lg" aria-hidden="true">delete</span>
        </button>
      </div>`;
  }

  function escapeAttr(text) {
    return String(text == null ? '' : text)
      .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  }

  function renderStackEditor(stack) {
    const editor = $('stack-editor');
    editor.innerHTML = stack.map(stackRowHtml).join('') || '<p class="font-body text-body-md text-dark-on-surface-variant">No technologies yet — add one below.</p>';
    editor.querySelectorAll('[data-remove-row]').forEach((btn) => {
      btn.addEventListener('click', () => btn.closest('.stack-row').remove());
    });
  }

  function readStackEditor() {
    return Array.from(document.querySelectorAll('#stack-editor .stack-row')).map((row) => {
      const get = (key) => row.querySelector(`[data-stack="${key}"]`).value.trim();
      return {
        icon: get('icon'),
        name: get('name'),
        description: get('description'),
      };
    }).filter((t) => t.name);
  }

  // ---- form population ----

  function fillForm(p) {
    $('field-name').value = p.name || '';
    $('field-location').value = p.location || '';
    $('field-availability').value = p.availability || '';
    $('field-bio').value = p.bio || '';
    renderStackEditor(Array.isArray(p.tech_stack) ? p.tech_stack : []);
    const preview = $('picture-preview');
    preview.src = `/api/profile/picture?v=${encodeURIComponent(p.updated_at || Date.now())}`;
    pictureDirty = false;
    $('picture-save-btn').disabled = true;
  }

  function collectProfile() {
    return {
      name: $('field-name').value.trim(),
      location: $('field-location').value.trim(),
      availability: $('field-availability').value.trim(),
      bio: $('field-bio').value,
      tech_stack: readStackEditor(),
    };
  }

  // ---- projects management ----

  let projectsCache = [];
  let projectsDirty = false;

  function projectEditorHtml(p, index) {
    return `
      <div class="project-editor rounded border border-dark-outline-variant bg-dark-surface-container-lowest/80 p-4 flex flex-col gap-3" data-index="${index}">
        <div class="flex items-center justify-between gap-2">
          <span class="font-title text-title-md text-dark-on-surface">${escapeAttr(p.title || 'Untitled project')}</span>
          <button type="button" data-delete-project class="inline-flex items-center justify-center rounded border border-dark-outline-variant bg-dark-surface-container-low text-dark-error hover:bg-dark-surface-container transition-colors duration-state-change h-9 px-3" aria-label="Delete project">
            <span class="material-symbols-outlined text-label-lg" aria-hidden="true">delete</span>
          </button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input data-project="title" type="text" placeholder="Project title" value="${escapeAttr(p.title || '')}" maxlength="120" class="rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3 py-2 focus:border-dark-primary focus:outline-none sm:col-span-2">
          <select data-project="category" class="rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3 py-2 focus:border-dark-primary focus:outline-none">
            <option value="solo" ${p.category === 'team' ? '' : 'selected'}>Solo build</option>
            <option value="team" ${p.category === 'team' ? 'selected' : ''}>Team project</option>
          </select>
          <input data-project="badge" type="text" placeholder="Badge (e.g. SOLO BUILD)" value="${escapeAttr(p.badge || '')}" maxlength="60" class="rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-mono text-mono-sm px-3 py-2 focus:border-dark-primary focus:outline-none">
          <input data-project="stack" type="text" placeholder="Stack (e.g. Python · JavaScript)" value="${escapeAttr(p.stack || '')}" maxlength="200" class="rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-mono text-mono-sm px-3 py-2 focus:border-dark-primary focus:outline-none sm:col-span-2">
          <textarea data-project="description" rows="2" placeholder="Short description" maxlength="2000" class="rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3 py-2 focus:border-dark-primary focus:outline-none sm:col-span-2">${escapeAttr(p.description || '')}</textarea>
          <input data-project="image" type="text" placeholder="Image URL (optional)" value="${escapeAttr(p.image || '')}" maxlength="500" class="rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-mono text-mono-sm px-3 py-2 focus:border-dark-primary focus:outline-none">
          <input data-project="image_alt" type="text" placeholder="Image alt text" value="${escapeAttr(p.image_alt || '')}" maxlength="200" class="rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-mono text-mono-sm px-3 py-2 focus:border-dark-primary focus:outline-none">
          <input data-project="link" type="text" placeholder="Project link (https://…)" value="${escapeAttr(p.link || '')}" maxlength="500" class="rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-mono text-mono-sm px-3 py-2 focus:border-dark-primary focus:outline-none">
          <input data-project="link_label" type="text" placeholder="Link label (e.g. Visit Live App)" value="${escapeAttr(p.link_label || '')}" maxlength="60" class="rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-mono text-mono-sm px-3 py-2 focus:border-dark-primary focus:outline-none">
          <textarea data-project="arch_note" rows="2" placeholder="Architecture note (optional)" maxlength="2000" class="rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-3 py-2 focus:border-dark-primary focus:outline-none sm:col-span-2">${escapeAttr(p.arch_note || '')}</textarea>
        </div>
        <div class="flex flex-col gap-2">
          <span class="font-label text-label-lg text-dark-on-surface">Highlight stats (up to 3)</span>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            ${[0, 1, 2].map((i) => {
              const s = (p.stats || [])[i] || {};
              return `
                <div class="rounded border border-dark-outline-variant bg-dark-surface-container-low p-2 flex flex-col gap-1.5">
                  <input data-stat="value" data-stat-index="${i}" type="text" placeholder="Value (e.g. 38%)" value="${escapeAttr(s.value || '')}" maxlength="30" class="rounded bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-mono text-mono-sm px-2.5 py-1.5 focus:border-dark-primary focus:outline-none">
                  <input data-stat="label" data-stat-index="${i}" type="text" placeholder="Label" value="${escapeAttr(s.label || '')}" maxlength="60" class="rounded bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-2.5 py-1.5 focus:border-dark-primary focus:outline-none">
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;
  }

  function readProjectEditor(editor) {
    const get = (key) => editor.querySelector(`[data-project="${key}"]`).value.trim();
    const stats = [];
    for (let i = 0; i < 3; i += 1) {
      const value = editor.querySelector(`[data-stat="value"][data-stat-index="${i}"]`).value.trim();
      const label = editor.querySelector(`[data-stat="label"][data-stat-index="${i}"]`).value.trim();
      if (value && label) stats.push({ value, label });
    }
    const original = projectsCache[Number(editor.dataset.index)] || {};
    return {
      id: original.id,
      title: get('title'),
      category: get('category'),
      badge: get('badge'),
      stack: get('stack'),
      description: get('description'),
      image: get('image'),
      image_alt: get('image_alt'),
      link: get('link'),
      link_label: get('link_label'),
      arch_note: get('arch_note'),
      stats,
      order: original.order,
    };
  }

  function renderProjectsEditor(list) {
    projectsCache = list;
    const container = $('projects-list');
    container.innerHTML = list.map((p, i) => projectEditorHtml(p, i)).join('') ||
      '<p class="font-body text-body-md text-dark-on-surface-variant">No projects yet — add one.</p>';
    container.querySelectorAll('[data-delete-project]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const editor = btn.closest('.project-editor');
        const original = projectsCache[Number(editor.dataset.index)];
        if (!confirm(`Delete "${original.title}"? This cannot be undone.`)) return;
        const id = original.id;
        if (!id) {
          editor.remove();
          projectsDirty = true;
          return;
        }
        api(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' })
          .then(() => loadProjects())
          .catch((err) => setSaveStatus(err.message, true));
      });
    });
  }

  async function loadProjects() {
    try {
      const data = await api('/api/projects');
      renderProjectsEditor(data.projects || []);
      projectsDirty = false;
    } catch {
      $('projects-list').innerHTML = '<p class="font-body text-body-md text-dark-on-surface-variant">Could not load projects.</p>';
    }
  }

  $('add-project-btn').addEventListener('click', () => {
    projectsCache.push({
      title: '', category: 'solo', badge: '', stack: '', description: '',
      stats: [], link: '', link_label: '', image: '', image_alt: '', arch_note: '',
      order: projectsCache.length + 1,
    });
    projectsDirty = true;
    renderProjectsEditor(projectsCache);
    const editors = document.querySelectorAll('#projects-list .project-editor');
    const last = editors[editors.length - 1];
    if (last) last.querySelector('[data-project="title"]').focus();
  });

  $('save-projects-btn').addEventListener('click', async () => {
    const editors = Array.from(document.querySelectorAll('#projects-list .project-editor'));
    setSaveStatus('Saving projects…');
    try {
      for (const editor of editors) {
        const collected = readProjectEditor(editor);
        const original = projectsCache[Number(editor.dataset.index)];
        if (!original || !original.id || !original.title) {
          // new project
          if (collected.title) {
            const created = await api('/api/projects', {
              method: 'POST',
              body: JSON.stringify(collected),
            });
            projectsCache[Number(editor.dataset.index)] = created;
          }
        } else {
          await api(`/api/projects/${encodeURIComponent(original.id)}`, {
            method: 'PUT',
            body: JSON.stringify(collected),
          });
        }
      }
      await loadProjects();
      setSaveStatus('Projects saved ✓ — live on the site');
    } catch (err) {
      setSaveStatus(err.status === 401 ? 'Session expired — please sign in again.' : err.message, true);
    }
  });

  // ---- auth flow ----

  function showDashboard(username) {
    $('admin-username').textContent = username;
    loginView.classList.add('hidden');
    dashboardView.classList.remove('hidden');
    dashboardView.classList.add('flex');
    $('logout-btn').classList.remove('hidden');
    $('logout-btn').classList.add('inline-flex');
  }

  function showLogin() {
    loginView.classList.remove('hidden');
    dashboardView.classList.add('hidden');
    dashboardView.classList.remove('flex');
    $('logout-btn').classList.add('hidden');
    $('logout-btn').classList.remove('inline-flex');
  }

  async function checkSession() {
    try {
      const data = await api('/api/admin/me');
      showDashboard(data.username);
      await loadAllContent();
    } catch {
      showLogin();
    }
  }

  async function loadProfile() {
    profile = await api('/api/profile');
    fillForm(profile);
  }

  async function loadInquiries() {
    try {
      const data = await api('/api/inquiries');
      renderInquiries(data.inquiries || []);
    } catch {
      renderInquiriesError();
    }
  }

  async function loadAllContent() {
    await Promise.all([loadProfile(), loadProjects(), loadInquiries()]);
  }

  function renderInquiries(list) {
    const container = $('inquiries-list');
    if (list.length === 0) {
      container.innerHTML = '<p class="font-body text-body-md text-dark-on-surface-variant">No inquiries yet.</p>';
      return;
    }
    container.innerHTML = list.map((q) => `
      <div class="rounded border border-dark-outline-variant bg-dark-surface-container-lowest/80 p-4 flex flex-col gap-1">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-title text-title-md text-dark-on-surface">${escapeAttr(q.name)}</span>
          <span class="font-mono text-mono-sm text-dark-primary">${escapeAttr(q.scope || '')}</span>
        </div>
        <a href="mailto:${escapeAttr(q.email)}" class="font-mono text-mono-sm text-dark-on-surface-variant hover:text-dark-on-surface">${escapeAttr(q.email)}</a>
        ${q.summary ? `<p class="font-body text-body-md text-dark-on-surface-variant whitespace-pre-line">${escapeAttr(q.summary)}</p>` : ''}
        <p class="font-mono text-mono-sm text-dark-on-surface-variant">${escapeAttr(q.created_at || '')}</p>
      </div>`).join('');
  }

  function renderInquiriesError() {
    $('inquiries-list').innerHTML = '<p class="font-body text-body-md text-dark-on-surface-variant">Could not load inquiries.</p>';
  }

  // ---- events ----

  $('login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const errorEl = $('login-error');
    errorEl.classList.add('hidden');
    const form = event.target;
    try {
      const data = await api('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({
          username: form.username.value.trim(),
          password: form.password.value,
        }),
      });
      form.password.value = '';
      showDashboard(data.username);
      await loadAllContent();
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.classList.remove('hidden');
    }
  });

  $('logout-btn').addEventListener('click', async () => {
    try {
      await api('/api/admin/logout', { method: 'POST' });
    } catch {
      /* signing out regardless */
    }
    showLogin();
  });

  $('picture-input').addEventListener('change', (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const preview = $('picture-preview');
    preview.src = URL.createObjectURL(file);
    pictureDirty = true;
    $('picture-save-btn').disabled = false;
  });

  $('picture-save-btn').addEventListener('click', async () => {
    const input = $('picture-input');
    const file = input.files && input.files[0];
    if (!file || !pictureDirty) return;
    setSaveStatus('Uploading picture…');
    const formData = new FormData();
    formData.append('file', file);
    try {
      await api('/api/profile/picture', { method: 'POST', body: formData });
      setSaveStatus('Picture updated ✓');
      pictureDirty = false;
      $('picture-save-btn').disabled = true;
      input.value = '';
      // refresh with a cache-busting URL
      $('picture-preview').src = `/api/profile/picture?v=${Date.now()}`;
    } catch (err) {
      setSaveStatus(err.message, true);
    }
  });

  $('add-stack-btn').addEventListener('click', () => {
    const editor = $('stack-editor');
    const emptyNotice = editor.querySelector('p');
    if (emptyNotice) emptyNotice.remove();
    editor.insertAdjacentHTML('beforeend', stackRowHtml({}));
    const row = editor.lastElementChild;
    row.querySelector('[data-remove-row]').addEventListener('click', () => row.remove());
    row.querySelector('[data-stack="icon"]').focus();
  });

  $('save-profile-btn').addEventListener('click', async () => {
    const collected = collectProfile();
    if (!collected.name) {
      setSaveStatus('Name cannot be empty.', true);
      return;
    }
    setSaveStatus('Saving…');
    try {
      profile = await api('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(collected),
      });
      fillForm(profile);
      setSaveStatus('Saved ✓ — live on the site');
    } catch (err) {
      setSaveStatus(err.status === 401 ? 'Session expired — please sign in again.' : err.message, true);
    }
  });

  $('revert-btn').addEventListener('click', async () => {
    try {
      profile = await api('/api/profile');
      fillForm(profile);
      setSaveStatus('Reverted to saved version.');
    } catch (err) {
      setSaveStatus(err.message, true);
    }
  });

  $('refresh-inquiries-btn').addEventListener('click', loadInquiries);

  // ---- boot ----

  checkSession();
})();
