(() => {
  const $ = (selector, root = document) => selector === '#historyToggle' ? { addEventListener() {} } : root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const routeParams = new URLSearchParams(location.search);
  const loadingOverlay = document.querySelector('.workspace-api-loading');
  const request = (path, options) => window.AAIR.request(path, options);
  const classify = window.AAIR.reviewComparison.classify;
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
  const parseBbox = value => { if (!value) return null; if (typeof value === 'object') return value; try { return JSON.parse(value); } catch { return null; } };
  const statusClass = value => ({ EXACT: 'exact', FORMAT_ONLY: 'format', VALUE_DIFFERENT: 'value', MISSING: 'missing' }[value] || 'value');
  const statusText = value => ({ EXACT: 'Match', FORMAT_ONLY: 'Format mismatch', VALUE_DIFFERENT: 'Value mismatch', MISSING: 'Missing result' }[value] || value);
  const caseStatusText = value => ({ PENDING: 'Pending', IN_PROGRESS: 'In progress', SUBMITTED: 'Submitted', APPROVED: 'Approved', COMPLETED: 'Completed', WAITING: 'Awaiting submissions' }[String(value || '').toUpperCase()] || value || 'Pending');
  const friendlyFieldName = field => ({ assets: 'Assets', profit: 'Profit', revenue: 'Revenue', company_name: 'Company name', report_period: 'Report period', report_year: 'Report year' }[String(field.fieldKey || '').toLowerCase()] || String(field.fieldName || field.fieldKey || '').replace(/[_-]+/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()));
  const clampSidebarWidth = value => Math.min(320, Math.max(80, Number(value) || 176));
  const savedWidth = Number(localStorage.getItem('aair.review.sidebarWidth'));
  const state = { cases: [], current: null, fields: [], selected: 0, selectedSide: 'A', page: 1, differencesOnly: false, history: [], completionGuard: null, sidebarCollapsed: localStorage.getItem('aair.review.sidebarCollapsed') === 'true' || savedWidth === 0, sidebarWidth: localStorage.getItem('aair.review.sidebarCollapsed') === 'true' || savedWidth === 0 ? 0 : clampSidebarWidth(savedWidth || 176), sidebarExpandedWidth: clampSidebarWidth(Number(localStorage.getItem('aair.review.sidebarExpandedWidth')) || savedWidth || 176), pdf: { document: null, scale: 1, url: '' }, timer: null };
  const value = (field, side) => side === 'A' ? field.left?.label_value : field.right?.label_value;
  const sourcePage = (field, side) => Number(side === 'A' ? field.left?.source_page : field.right?.source_page) || 1;
  const bbox = (field, side) => parseBbox(side === 'A' ? field.left?.source_bbox : field.right?.source_bbox);
  const comparisonType = field => field.comparisonType || classify(value(field, 'A'), value(field, 'B'));
  const isDifferent = field => comparisonType(field) !== 'EXACT';
  const hasFinalValue = field => Boolean(String(field.finalValue ?? '').trim());
  const isSaved = field => hasFinalValue(field) && !field.unsaved;
  const pendingDecisionSaves = new Set();
  let savingReview = false;
  function paintSaveStatus(message, error = false) {
    const button = $('#saveReviewButton'), status = $('#reviewSaveStatus');
    if (button) { button.disabled = savingReview || !state.current || state.current.previewOnly || state.current.status === 'COMPLETED'; button.setAttribute('aria-busy', String(savingReview)); }
    if (status) { status.textContent = message || (state.current?.previewOnly ? 'Waiting for submissions' : state.fields.some(field => field.unsaved) ? 'Unsaved changes' : state.current?.id < 0 ? 'Comparison only · not saved' : 'No unsaved changes'); status.classList.toggle('is-error', error); }
  }
  const formatDuration = seconds => { const s = Math.max(0, Number(seconds) || 0); return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), Math.floor(s % 60)].map(v => String(v).padStart(2, '0')).join(':'); };
  const diffText = (left, right) => { const a = String(left ?? ''), b = String(right ?? ''); let start = 0; while (start < a.length && start < b.length && a[start] === b[start]) start++; let endA = a.length - 1, endB = b.length - 1; while (endA >= start && endB >= start && a[endA] === b[endB]) { endA--; endB--; } const mark = (text, from, to) => from > to ? escapeHtml(text) : `${escapeHtml(text.slice(0, from))}<mark>${escapeHtml(text.slice(from, to + 1))}</mark>${escapeHtml(text.slice(to + 1))}`; return { left: mark(a, start, endA), right: mark(b, start, endB) }; };
  const renderValue = (field, side) => { const own = value(field, side); if (own == null) return '<span class="missing-value">No result</span>'; return comparisonType(field) === 'VALUE_DIFFERENT' ? diffText(value(field, 'A'), value(field, 'B'))[side === 'A' ? 'left' : 'right'] : escapeHtml(own); };
  function renderCases() { $('#fileList').innerHTML = state.cases.length ? state.cases.map(item => { const status = String(item.status || '').toUpperCase(); return `<button type="button" class="file-button ${state.current?.id === item.id ? 'is-active' : ''}" data-case-id="${item.id}" title="${escapeHtml(item.document_title)}"><span class="material-symbols-outlined">picture_as_pdf</span><span>${escapeHtml(item.document_title)}<small class="file-status ${status === 'COMPLETED' ? 'is-done' : ''} file-status--${status.toLowerCase()}">${escapeHtml(caseStatusText(status))}</small></span></button>`; }).join('') : '<div class="table-state">No review cases assigned.</div>'; state.completionGuard?.paint(state.completionGuard.status); }
  function renderRows() { const visible = state.fields.filter(field => !state.differencesOnly || isDifferent(field)); $('#comparisonRows').innerHTML = visible.length ? visible.map(field => { const index = state.fields.indexOf(field), type = comparisonType(field), css = statusClass(type), resolved = isSaved(field), editing = Number($('#comparisonRows').dataset.editing) === index, name = friendlyFieldName(field); const finalCell = editing ? `<div class="inline-final-editor"><input data-final-input value="${escapeHtml(field.finalValue || '')}" aria-label="Final value for ${escapeHtml(name)}" /><button type="button" data-inline-save title="Save"><span class="material-symbols-outlined">check</span></button><button type="button" data-inline-cancel title="Cancel"><span class="material-symbols-outlined">close</span></button><small data-inline-error></small></div>` : `<span class="material-symbols-outlined">${resolved ? 'check_circle' : 'radio_button_unchecked'}</span><span class="resolved-value">${hasFinalValue(field) ? escapeHtml(field.finalValue) : 'Not resolved'}</span>${field.unsaved ? '<small class="review-value-unsaved">Unsaved</small>' : ''}<button type="button" class="edit-final" data-edit-final title="Edit final result" aria-label="Edit final result"><span class="material-symbols-outlined">edit</span></button>`; return `<div class="comparison-row comparison-row--body comparison-status--${css} ${index === state.selected ? 'is-selected' : ''}" data-index="${index}" role="row"><div class="field-name" title="${escapeHtml(field.fieldKey)}"><strong>${escapeHtml(name)}</strong><em>${statusText(type)}</em></div><div class="value-cell value-cell--a" data-source="A" data-index="${index}"><input type="radio" ${field.selectedSource === 'LEFT' ? 'checked' : ''} aria-label="Choose result A"><button type="button">${renderValue(field, 'A')}</button><small>Page ${sourcePage(field, 'A')}</small></div><div class="value-cell value-cell--b" data-source="B" data-index="${index}"><input type="radio" ${field.selectedSource === 'RIGHT' ? 'checked' : ''} aria-label="Choose result B"><button type="button">${renderValue(field, 'B')}</button><small>Page ${sourcePage(field, 'B')}</small></div><div class="resolved-cell ${resolved ? 'is-resolved' : ''}">${finalCell}</div></div>`; }).join('') : '<div class="table-state">No sections to compare.</div>'; const resolved = state.fields.filter(isSaved).length; $('#rowCount').textContent = `${visible.length} ${visible.length === 1 ? 'section' : 'sections'}${state.differencesOnly ? ' with differences' : ''}`; $('#progressCopy').textContent = `${resolved}/${state.fields.length} sections resolved · ${state.fields.length - resolved} pending`; $('#progressBar').style.width = `${state.fields.length ? resolved / state.fields.length * 100 : 0}%`; $('#approveButton').disabled = state.current?.status === 'COMPLETED' || resolved < state.fields.length; paintSaveStatus(); if ($('#comparisonRows').dataset.editing !== undefined) $('#comparisonRows').querySelector('[data-final-input]')?.focus(); }
  function renderHistory() { if (!$('#historyLabel')) return; $('#historyLabel').textContent = `Review History (${state.history.length})`; $('#historyBody').innerHTML = state.history.length ? state.history.map(item => `<div class="history-entry"><b>${escapeHtml(item.reviewer || 'Reviewer')}</b><span>${escapeHtml(item.field_name)}: <strong>${escapeHtml(item.final_value)}</strong></span><span>${item.reviewed_at ? new Date(item.reviewed_at).toLocaleString('en-US') : '—'}</span></div>`).join('') : '<div class="history-entry"><span>No saved decisions.</span></div>'; }
  function normalizedBbox(box, pageSize) { if (!box) return null; const x = Number(box.x ?? box.left), y0 = Number(box.y ?? box.top), rw = Number(box.w ?? box.width), rh = Number(box.h ?? box.height); if (!Number.isFinite(x) || !Number.isFinite(y0)) return null; const unit = box.unit || ([x, y0].every(v => Math.abs(v) <= 1) ? 'normalized' : ([x, y0].every(v => Math.abs(v) <= 100) ? 'percent' : 'points')); let y = y0, w = Number.isFinite(rw) && rw > 0 ? rw : .025, h = Number.isFinite(rh) && rh > 0 ? rh : .015, xx = x; if (unit === 'percent') { xx /= 100; y /= 100; w /= 100; h /= 100; } else if (['points', 'pixel', 'pixels'].includes(unit)) { xx /= Number(box.pageWidth || pageSize.width); y /= Number(box.pageHeight || pageSize.height); w /= Number(box.pageWidth || pageSize.width); h /= Number(box.pageHeight || pageSize.height); } if (box.origin === 'bottom-left' || box.origin === 'pdf') y = 1 - y - h; return { x: xx, y, w, h }; }
  function addHighlight(pageNode, field, side) { const box = normalizedBbox(bbox(field, side), { width: Number(pageNode.dataset.pdfWidth), height: Number(pageNode.dataset.pdfHeight) }); if (!box) return; const el = document.createElement('div'); el.className = `pdf-highlight pdf-highlight--${side.toLowerCase()} ${state.selectedSide === side ? 'is-primary' : ''}`; el.style.cssText = `left:${box.x * pageNode.clientWidth}px;top:${box.y * pageNode.clientHeight}px;width:${box.w * pageNode.clientWidth}px;height:${box.h * pageNode.clientHeight}px`; el.innerHTML = `<span>Source ${side}</span>`; pageNode.append(el); }
  async function renderPdfPage(pageNumber) {
    const pdfDocument = state.pdf.document, sequence = pdfLoadSequence;
    if (!pdfDocument) return;
    const pdfPage = await pdfDocument.getPage(pageNumber);
    if (sequence !== pdfLoadSequence || pdfDocument !== state.pdf.document) return;
    const base = pdfPage.getViewport({ scale: 1 }), available = Math.max(320, $('#pdfCanvas').clientWidth - 26), viewport = pdfPage.getViewport({ scale: available / base.width * state.pdf.scale }), viewer = $('#pdfViewer');
    viewer.replaceChildren();
    const page = document.createElement('div'); page.className = 'pdf-page'; page.dataset.pdfWidth = base.width; page.dataset.pdfHeight = base.height; page.style.width = `${viewport.width}px`; page.style.height = `${viewport.height}px`;
    const canvas = document.createElement('canvas'); canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height); canvas.className = 'pdf-page__canvas'; page.append(canvas); viewer.append(page);
    await pdfPage.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    if (sequence !== pdfLoadSequence || pdfDocument !== state.pdf.document) return;
    const field = state.fields[state.selected];
    if (field) { if (sourcePage(field, 'A') === pageNumber) addHighlight(page, field, 'A'); if (sourcePage(field, 'B') === pageNumber) addHighlight(page, field, 'B'); }
  }
  let pdfLoadSequence = 0, selectionSequence = 0;
  async function loadPdf() {
    const sequence = ++pdfLoadSequence, current = state.current;
    const previous = state.pdf.document; state.pdf.document = null;
    const title = current.document_title;
    $('#pdfTitle').textContent = title; $('.pdf-toolbar b')?.replaceChildren(document.createTextNode(title));
    try {
      await previous?.destroy?.();
      const blob = await request(`/documents/${current.document_id}/file`, { blob: true });
      if (sequence !== pdfLoadSequence) return;
      const pdfDocument = await window.AAIRPdfViewer.openDocument(blob);
      if (sequence !== pdfLoadSequence) { await pdfDocument.destroy(); return; }
      state.pdf.document = pdfDocument;
      $('#pdfEmpty').hidden = true; $('#pdfToolbarPageCount').textContent = pdfDocument.numPages;
      $('#pageNumber').textContent = state.page;
      await renderPdfPage(state.page);
      if (sequence !== pdfLoadSequence) return;
      $('#pageLabel').textContent = `Page ${state.page} / ${pdfDocument.numPages}`;
      $('#sourceNote').textContent = 'Select a value to jump to its source page.';
    } catch (error) {
      if (sequence !== pdfLoadSequence) return;
      $('#pdfEmpty').hidden = false; $('#sourceNote').textContent = 'Unable to load PDF. Please try again.';
      console.error('Unable to display review PDF', error);
    }
  }
  async function saveDecision(index, selectedSource, rawFinalValue, rawFinalSourcePage = null) {
    if (state.current?.previewOnly) throw new Error('Both manual labelers must submit before reviewing this document.');
    const finalValue = String(rawFinalValue ?? '').trim();
    if (!finalValue) throw new Error('The final value cannot be empty.');
    const finalSourcePage = rawFinalSourcePage == null || String(rawFinalSourcePage).trim() === '' ? null : Number(rawFinalSourcePage);
    if (finalSourcePage !== null && (!Number.isInteger(finalSourcePage) || finalSourcePage < 1 || finalSourcePage > 10000)) throw new Error('Source page must be a whole number from 1 to 10000.');
    const field = state.fields[index], caseId = state.current.id;
    const choice = ['LEFT', 'RIGHT', 'CUSTOM'].includes(selectedSource) ? selectedSource : 'CUSTOM';
    field.finalValue = finalValue; field.finalSourcePage = finalSourcePage; field.selectedSource = choice; field.unsaved = true;
    if (caseId < 0) {
      delete $('#comparisonRows').dataset.editing; renderRows();
      paintSaveStatus('Unsaved changes');
      return;
    }
    paintSaveStatus('Saving…');
    const pending = request(`/review-cases/${state.current.id}/fields/${encodeURIComponent(field.fieldKey)}`, { method: 'PUT', json: { selectedSource:choice,finalValue,finalSourcePage,feedback:null } });
    pendingDecisionSaves.add(pending);
    try {
      const saved = await pending;
      field.finalValue = saved.final_value; field.finalSourcePage = saved.final_source_page ?? null; field.selectedSource = saved.selected_source; field.unsaved = false;
      if (state.current.id !== caseId) return;
      state.history.unshift({ ...saved, reviewer: $('#reviewerName').textContent });
      delete $('#comparisonRows').dataset.editing; renderRows(); renderHistory();
      await state.completionGuard?.refresh().catch(error => { $('#sourceNote').textContent = error.message; });
    } catch (error) { if (state.current.id === caseId) paintSaveStatus('Not saved', true); throw error; }
    finally { pendingDecisionSaves.delete(pending); }
  }
  function matchesPair(a, b) {
    return [a.left_task_id, a.right_task_id].every(id => Number(id) > 0)
      && [a.left_task_id, a.right_task_id].map(String).sort().join(':') === [b.left_task_id, b.right_task_id].map(String).sort().join(':');
  }
  async function saveReview() {
    if (savingReview || !state.current || state.current.previewOnly || state.current.status === 'COMPLETED') return false;
    savingReview = true; paintSaveStatus('Saving…');
    try {
      await Promise.all([...pendingDecisionSaves]);
      const input = $('#comparisonRows').querySelector('[data-final-input]');
      if (input) {
        const index = Number(input.closest('[data-index]').dataset.index);
        const page = $('#comparisonRows').querySelector('[data-final-source-page]')?.value;
        await saveDecision(index, state.fields[index].selectedSource || 'CUSTOM', input.value, page);
      }
      if (state.current.id < 0) {
        const cases = await window.AAIR.request('/review-cases');
        let assigned = (cases || []).find(item => Number(item.id) > 0 && matchesPair(state.current, item));
        if (!assigned) {
          const seed = state.fields.find(field => field.unsaved && hasFinalValue(field)) || state.fields.find(hasFinalValue);
          if (!seed) throw new Error('Choose or enter a final result before saving this review.');
          const selectedSource = seed.selectedSource === 'AUTO' ? 'LEFT' : ['LEFT', 'RIGHT', 'CUSTOM'].includes(seed.selectedSource) ? seed.selectedSource : 'CUSTOM';
          const saved = await request(`/review-cases/${state.current.id}/fields/${encodeURIComponent(seed.fieldKey)}`, { method: 'PUT', json: { selectedSource, finalValue: String(seed.finalValue).trim(), finalSourcePage: seed.finalSourcePage ?? null, feedback: null } });
          const caseId = Number(saved.review_case_id);
          if (!Number.isSafeInteger(caseId) || caseId <= 0) throw new Error('The server did not confirm the review assignment. Your changes are kept; try Save Review again.');
          assigned = { id: caseId };
        }
        const detail = await request(`/review-cases/${assigned.id}`);
        if (!matchesPair(state.current, detail)) throw new Error('The review assignment changed. Your changes are kept; reload the review before saving.');
        const reversed = String(state.current.left_task_id) !== String(detail.left_task_id);
        const drafts = state.fields.filter(field => field.unsaved).map(field => ({ key: field.fieldKey, value: field.finalValue, source: reversed ? ({ LEFT: 'RIGHT', RIGHT: 'LEFT' }[field.selectedSource] || field.selectedSource) : field.selectedSource, sourcePage: field.finalSourcePage ?? null }));
        if (drafts.some(draft => !(detail.fields || []).some(field => field.fieldKey === draft.key))) throw new Error('The review fields changed. Your drafts are kept; check the assignment before saving.');
        state.current = detail; state.fields = detail.fields || []; state.history = detail.history || [];
        state.cases = [detail, ...(cases || []).filter(item => Number(item.id) !== Number(detail.id) && !(Number(item.id) < 0 && matchesPair(item, detail)))];
        drafts.forEach(draft => {
          const field = state.fields.find(field => field.fieldKey === draft.key);
          const unsaved = String(field.finalValue ?? '').trim() !== draft.value || field.selectedSource !== draft.source;
          Object.assign(field, { finalValue: draft.value, finalSourcePage: draft.sourcePage, selectedSource: draft.source, unsaved });
        });
        history.replaceState(null, '', `?caseId=${detail.id}`); renderCases(); renderRows();
        $('#reviewerAName').textContent = detail.left_assignee || `Task #${detail.left_task_id}`;
        $('#reviewerBName').textContent = detail.right_assignee || `Task #${detail.right_task_id}`;
        if (detail.status !== 'COMPLETED' && AAIR.createWorkTimer) state.timer = AAIR.createWorkTimer({ reviewCaseId: detail.id }, seconds => { $('#timeSpent').textContent = formatDuration(seconds); });
      }
      const expected = state.fields.filter(hasFinalValue).map(field => ({ key: field.fieldKey, value: String(field.finalValue).trim(), source: field.selectedSource, sourcePage: field.finalSourcePage ?? null }));
      for (const draft of expected) {
        const index = state.fields.findIndex(field => field.fieldKey === draft.key);
        if (state.fields[index].unsaved) await saveDecision(index, draft.source, draft.value, draft.sourcePage);
      }
      const verified = await request(`/review-cases/${state.current.id}`);
      for (const draft of expected) {
        if (!(verified.fields || []).some(field => field.fieldKey === draft.key && String(field.finalValue ?? '').trim() === draft.value && field.selectedSource === draft.source && (field.finalSourcePage ?? null) === draft.sourcePage)) {
          const field = state.fields.find(field => field.fieldKey === draft.key); if (field) field.unsaved = true;
          throw new Error('The saved result could not be verified. Your changes are kept; try Save Review again.');
        }
      }
      state.current = verified; state.fields = verified.fields || []; state.history = verified.history || [];
      state.cases = state.cases.map(item => Number(item.id) === Number(verified.id) ? verified : item);
      $('#taskTitle').textContent = `Review #${verified.id} · ${verified.document_title}`;
      $('.status-pill').textContent = caseStatusText(verified.status); $('.status-pill').dataset.status = String(verified.status || '').toUpperCase();
      renderCases(); renderRows(); renderHistory();
      await state.completionGuard?.refresh().catch(error => console.warn('Unable to refresh review progress', error));
      $('#sourceNote').textContent = 'Review saved to server.';
      paintSaveStatus('Saved to server');
      return true;
    } catch (error) {
      paintSaveStatus('Not saved', true); $('#sourceNote').textContent = error.message;
      return false;
    } finally { savingReview = false; const button = $('#saveReviewButton'); if (button) { button.disabled = state.current?.status === 'COMPLETED'; button.setAttribute('aria-busy', 'false'); } }
  }
  function beginInlineEdit(index) { if (savingReview) return; $('#comparisonRows').dataset.editing = String(index); state.selected = index; renderRows(); const editor = $('.inline-final-editor'); if (editor && !editor.querySelector('[data-final-source-page]')) { const page = document.createElement('input'); page.type = 'number'; page.min = '1'; page.max = '10000'; page.step = '1'; page.placeholder = 'Source page'; page.setAttribute('aria-label', 'Source page for final value'); page.dataset.finalSourcePage = ''; page.value = state.fields[index]?.finalSourcePage ?? ''; editor.insertBefore(page, editor.querySelector('[data-inline-save]')); } }
  function cancelInlineEdit() { delete $('#comparisonRows').dataset.editing; renderRows(); }
  async function commitInlineEdit(index) { const input = $('#comparisonRows').querySelector('[data-final-input]'), page = $('#comparisonRows').querySelector('[data-final-source-page]'), error = $('#comparisonRows').querySelector('[data-inline-error]'); try { await saveDecision(index, state.fields[index].selectedSource || 'CUSTOM', input?.value, page?.value); } catch (failure) { if (error) error.textContent = failure.message; } }
  async function quickPick(index, side) { if (savingReview) return; const field = state.fields[index], picked = value(field, side); if (picked == null || !String(picked).trim()) { await focusSource(index, side); return; } try { await saveDecision(index, side === 'A' ? 'LEFT' : 'RIGHT', picked); } catch (error) { $('#sourceNote').textContent = error.message; } await focusSource(index, side); }
  window.addEventListener('beforeunload', event => {
    if (!state.fields.some(field => field.unsaved) && !pendingDecisionSaves.size && !$('#comparisonRows').querySelector('[data-final-input]')) return;
    event.preventDefault(); event.returnValue = '';
  });
  function clearReviewDisplay() {
    const previous = state.pdf.document; state.pdf.document = null; ++pdfLoadSequence;
    Promise.resolve(previous?.destroy?.()).catch(error => console.warn('Unable to close the previous PDF', error));
    $('#pdfViewer').replaceChildren(); $('#pdfEmpty').hidden = true;
    $('#pdfTitle').textContent = '—'; $('.pdf-toolbar b').textContent = '—';
    $('#pageNumber').textContent = '—'; $('#pageLabel').textContent = '—'; $('#pdfToolbarPageCount').textContent = '—';
    $('#timeSpent').textContent = '00:00:00'; $('#progressCopy').textContent = 'Loading…'; $('#progressBar').style.width = '0%'; $('#rowCount').textContent = '';
    $('#reviewerAName').textContent = '—'; $('#reviewerBName').textContent = '—'; $('#differencesOnly').disabled = true; $('.keyboard-help').hidden = true;
    state.current = null; state.fields = []; state.history = []; state.selected = 0; state.page = 1;
    delete $('#comparisonRows').dataset.editing;
    $('#approveButton').disabled = true; paintSaveStatus();
  }
  function comparisonMessage(message, retry = false) {
    const panel = document.createElement('div'); panel.className = 'table-state';
    const copy = document.createElement('p'); copy.textContent = message; panel.append(copy);
    if (retry) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Retry';
      button.addEventListener('click', () => location.reload()); panel.append(button);
    }
    $('#comparisonRows').replaceChildren(panel);
  }
  function renderPreviewState() {
    if (!state.current?.previewOnly) return;
    const message = 'Both manual labelers must submit their results before review. You can preview this PDF while waiting.';
    comparisonMessage(message); $('#progressCopy').textContent = 'Waiting for both submissions'; $('#progressBar').style.width = '0%';
    $('#rowCount').textContent = 'PDF preview'; $('#differencesOnly').disabled = true; $('.keyboard-help').hidden = true;
    $('#approveButton').disabled = true; $('#approveButton').setAttribute('aria-disabled', 'true'); $('#approveButton').title = message;
    const helper = $('[data-session-completion-help]', $('#approveButton').parentElement);
    if (helper) { helper.textContent = 'Waiting for both submissions'; helper.hidden = false; }
    paintSaveStatus();
  }
  async function selectCase(id, route, targetTaskId) {
    if (savingReview || pendingDecisionSaves.size) return;
    if (state.current && state.fields.some(field => field.unsaved) && !window.confirm('You have unsaved review changes. Discard them and open another document?')) return;
    const sequence = ++selectionSequence, previousTimer = state.timer; state.timer = null;
    clearReviewDisplay(); comparisonMessage('Loading the selected review…');
    $('#taskTitle').textContent = 'Loading review…'; $('.status-pill').textContent = 'Loading'; $('.status-pill').dataset.status = 'LOADING';
    history.replaceState(null, '', route || (id < 0 ? `?taskId=${Math.abs(id)}` : `?caseId=${id}`));
    if (previousTimer) await previousTimer.stop('MANUAL');
    if (sequence !== selectionSequence) return;
    let detail;
    try { detail = await request(`/review-cases/${id}`); }
    catch (error) {
      if (sequence !== selectionSequence) return;
      if (targetTaskId && (error.status === 404 || error.status === 409)) return previewTask(targetTaskId, sequence);
      throw error;
    }
    if (sequence !== selectionSequence) return;
    if ((id > 0 && Number(detail.id) !== Number(id)) || (targetTaskId && ![detail.left_task_id, detail.right_task_id].some(taskId => Number(taskId) === targetTaskId)))
      throw new Error('The review does not match the selected document. Reopen it from Review Queue.');
    state.current = detail; state.fields = detail.fields || []; state.history = detail.history || [];
    state.cases = state.cases.filter(item => !(item.previewOnly && Number(item.left_task_id) === targetTaskId));
    if (state.cases.some(item => Number(item.id) === Number(detail.id))) state.cases = state.cases.map(item => Number(item.id) === Number(detail.id) ? detail : item);
    else state.cases.unshift(detail);
    $('#taskTitle').textContent = `Review #${detail.id < 0 ? detail.document_title : `${detail.id} · ${detail.document_title}`}`;
    $('.status-pill').textContent = caseStatusText(detail.status); $('.status-pill').dataset.status = String(detail.status || '').toUpperCase();
    $('#reviewerAName').textContent = detail.left_assignee || `Task #${detail.left_task_id}`; $('#reviewerBName').textContent = detail.right_assignee || `Task #${detail.right_task_id}`;
    $('#differencesOnly').disabled = false; $('.keyboard-help').hidden = false;
    renderCases(); renderRows(); renderHistory(); await loadPdf();
    if (sequence !== selectionSequence) return;
    if (detail.status !== 'COMPLETED' && detail.id > 0 && AAIR.createWorkTimer) state.timer = AAIR.createWorkTimer({ reviewCaseId: detail.id }, seconds => { $('#timeSpent').textContent = formatDuration(seconds); });
    history.replaceState(null, '', route || (detail.id < 0 ? `?taskId=${Math.abs(detail.id)}` : `?caseId=${detail.id}`));
  }
  async function previewTask(taskId, sequence) {
    let task;
    try { task = await request(`/tasks/${taskId}`); }
    catch (error) { if (sequence !== selectionSequence) return; throw error; }
    if (sequence !== selectionSequence) return;
    if (Number(task.id) !== taskId || String(task.task_type).toUpperCase() !== 'MANUAL' || !(Number(task.document_id) > 0))
      throw new Error('The selected document is unavailable. Reopen it from Review Queue.');
    const preview = { id: -taskId, left_task_id: taskId, document_id: task.document_id, document_title: task.document_title, status: 'WAITING', previewOnly: true };
    state.current = preview; state.fields = []; state.history = [];
    state.cases = [preview, ...state.cases.filter(item => Number(item.id) !== preview.id)];
    $('#taskTitle').textContent = task.document_title; $('.status-pill').textContent = caseStatusText(preview.status); $('.status-pill').dataset.status = 'WAITING';
    $('#reviewerAName').textContent = '—'; $('#reviewerBName').textContent = '—';
    renderCases(); renderPreviewState(); await loadPdf();
    if (sequence !== selectionSequence) return;
    if (state.pdf.document) $('#sourceNote').textContent = 'PDF preview only. Waiting for both manual labelers to submit their results.';
    history.replaceState(null, '', `?taskId=${taskId}`);
  }
  async function openTaskReview(taskId) {
    const candidates = state.cases.filter(item => Number(item.id) > 0 && [item.left_task_id, item.right_task_id].some(id => Number(id) === taskId));
    const assigned = candidates.find(item => item.status !== 'COMPLETED') || candidates[0];
    return selectCase(assigned ? Number(assigned.id) : -taskId, undefined, taskId);
  }
  async function openInitialReview() {
    const validId = value => Number.isSafeInteger(Number(value)) && Number(value) > 0;
    if (routeParams.has('caseId')) {
      const caseId = routeParams.get('caseId');
      if (!validId(caseId)) throw new Error('Invalid review link. Open the document from Review Queue.');
      return selectCase(Number(caseId));
    }
    if (routeParams.has('taskId')) {
      const taskId = routeParams.get('taskId');
      if (!validId(taskId)) throw new Error('Invalid task link. Open the document from Review Queue.');
      return openTaskReview(Number(taskId));
    }
    if (routeParams.has('id')) {
      const id = Number(routeParams.get('id'));
      if (!Number.isSafeInteger(id) || !id) throw new Error('Invalid review link. Open the document from Review Queue.');
      const legacyCase = state.cases.find(item => Number(item.id) > 0 && Number(item.id) === id);
      return legacyCase ? selectCase(id) : openTaskReview(Math.abs(id));
    }
    const initial = state.cases.find(item => item.status !== 'COMPLETED') || state.cases[0];
    if (initial) await selectCase(Number(initial.id)); else { renderRows(); $('#approveButton').disabled = true; }
  }
  async function focusSource(index, side) { state.selected = index; state.selectedSide = side; state.page = Math.min(state.pdf.document?.numPages || 1, Math.max(1, sourcePage(state.fields[index], side))); $('#pageNumber').textContent = state.page; $('#pageLabel').textContent = `Page ${state.page} / ${state.pdf.document?.numPages || 1}`; $('#sourceNote').textContent = `Showing source page ${state.page}.`; await renderPdfPage(state.page); renderRows(); }
  function setSidebarWidth(value, persist = true) { const width = value <= 40 ? 0 : clampSidebarWidth(value); state.sidebarWidth = width; state.sidebarCollapsed = width === 0; if (width > 0) state.sidebarExpandedWidth = width; document.body.style.setProperty('--review-sidebar-width', `${width}px`); document.body.classList.toggle('review-sidebar-collapsed', state.sidebarCollapsed); const toggle = $('#sidebarToggle'); toggle.innerHTML = `<span class="material-symbols-outlined">${state.sidebarCollapsed ? 'chevron_right' : 'chevron_left'}</span>`; toggle.setAttribute('aria-expanded', String(!state.sidebarCollapsed)); const handle = $('.review-sidebar-resize-handle'); if (handle) { handle.setAttribute('aria-valuenow', String(width)); handle.firstElementChild.textContent = width ? 'chevron_left' : 'chevron_right'; } if (persist) { localStorage.setItem('aair.review.sidebarWidth', String(width)); localStorage.setItem('aair.review.sidebarCollapsed', String(state.sidebarCollapsed)); if (width) localStorage.setItem('aair.review.sidebarExpandedWidth', String(state.sidebarExpandedWidth)); } window.dispatchEvent(new Event('resize')); }
  function setupSidebarResize() { let moved = false; const handle = document.createElement('button'); handle.type = 'button'; handle.className = 'review-sidebar-resize-handle'; handle.setAttribute('role', 'separator'); handle.setAttribute('aria-label', 'Resize task document list'); handle.setAttribute('aria-valuemin', '0'); handle.setAttribute('aria-valuemax', '320'); handle.innerHTML = '<span class="material-symbols-outlined"></span>'; document.body.append(handle); const stop = event => { if (handle.hasPointerCapture?.(event.pointerId)) handle.releasePointerCapture(event.pointerId); document.body.classList.remove('review-sidebar-resizing'); setSidebarWidth(state.sidebarWidth); if (state.pdf.document) renderPdfPage(state.page); }; handle.addEventListener('pointerdown', event => { if (event.button !== 0) return; moved = false; handle.setPointerCapture?.(event.pointerId); document.body.classList.add('review-sidebar-resizing'); }); handle.addEventListener('pointermove', event => { if (!handle.hasPointerCapture?.(event.pointerId)) return; moved = true; setSidebarWidth(event.clientX - (document.body.classList.contains('aair-workspace') ? parseFloat(getComputedStyle(document.body).getPropertyValue('--ws-nav-width')) || 0 : 0), false); }); handle.addEventListener('pointerup', event => { stop(event); if (!moved) setSidebarWidth(state.sidebarCollapsed ? state.sidebarExpandedWidth : 0); }); handle.addEventListener('pointercancel', stop); handle.addEventListener('keydown', event => { if (['Enter', ' '].includes(event.key)) { event.preventDefault(); setSidebarWidth(state.sidebarCollapsed ? state.sidebarExpandedWidth : 0); return; } if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return; event.preventDefault(); setSidebarWidth(event.key === 'Home' ? 0 : event.key === 'End' ? 320 : state.sidebarWidth + (event.key === 'ArrowLeft' ? -12 : 12)); }); $('#sidebarToggle').addEventListener('click', () => setSidebarWidth(state.sidebarCollapsed ? state.sidebarExpandedWidth : 0)); setSidebarWidth(state.sidebarWidth, false); }
  function showError(error) { comparisonMessage(error.message || 'Unable to load the selected review.', true); $('#approveButton').disabled = true; $('#saveReviewButton').disabled = true; $('#reviewSaveStatus').textContent = 'Review unavailable'; $('.status-pill').textContent = 'Unavailable'; }
  function setupKeyboardShortcuts() { if (setupKeyboardShortcuts.bound) return; setupKeyboardShortcuts.bound = true; document.addEventListener('keydown', event => { if (event.target.closest('button,a,input,textarea,select,[contenteditable="true"]')) return; if (!state.fields.length) return; if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); const step = event.key === 'ArrowDown' ? 1 : -1; state.selected = (state.selected + step + state.fields.length) % state.fields.length; renderRows(); return; } if (event.key.toLowerCase() === 'a' || event.key.toLowerCase() === 'b') { event.preventDefault(); quickPick(state.selected, event.key.toUpperCase()).catch(showError); return; } if (event.key === 'Enter') { event.preventDefault(); beginInlineEdit(state.selected); return; } if (event.key.toLowerCase() === 'n') { event.preventDefault(); const start = state.selected + 1, next = state.fields.findIndex((field, index) => index >= start && isDifferent(field)); state.selected = next >= 0 ? next : state.fields.findIndex(isDifferent); renderRows(); } }); }
  setupKeyboardShortcuts();
  async function init() {
    try {
      const user = await AAIR.guard(); if (!user) return;
      window.AAIRWorkspaceShell?.mount(user); $('#reviewerName').textContent = user.username;
      const avatar = $('.review-avatar'); if (avatar) avatar.textContent = user.username.slice(0, 2).toUpperCase();
      setupSidebarResize(); state.cases = await request('/review-cases'); renderCases();
      state.completionGuard = AAIR.SessionCompletion?.create({ button: $('#approveButton'), loadStatus: () => request(state.current && !state.current.previewOnly ? `/session-completion?reviewCaseId=${state.current.id}` : '/session-completion'), findItem: item => $(`[data-case-id="${item.id}"]`), blockedTitle: 'Resolve all sections before approving the review', onStatus: renderPreviewState });
      $('#fileList').addEventListener('click', event => {
        const button = event.target.closest('[data-case-id]'); if (!button) return;
        const item = state.cases.find(item => Number(item.id) === Number(button.dataset.caseId));
        (item?.previewOnly ? openTaskReview(Number(item.left_task_id)) : selectCase(Number(button.dataset.caseId))).catch(showError);
      });
      $('#comparisonRows').addEventListener('click', event => {
        const target = event.target.closest('[data-index]'); if (!target) return;
        const index = Number(target.dataset.index);
        if (event.target.closest('[data-inline-save]')) return commitInlineEdit(index);
        if (event.target.closest('[data-inline-cancel]')) return cancelInlineEdit();
        if (event.target.closest('[data-edit-final]')) return beginInlineEdit(index);
        if (target.dataset.source) return quickPick(index, target.dataset.source);
      });
      $('#comparisonRows').addEventListener('keydown', event => {
        const input = event.target.closest('[data-final-input],[data-final-source-page]'); if (!input) return;
        const index = Number(event.target.closest('[data-index]').dataset.index);
        if (event.key === 'Enter') { event.preventDefault(); commitInlineEdit(index); }
        if (event.key === 'Escape') cancelInlineEdit();
      });
      $('#differencesOnly').addEventListener('change', event => { state.differencesOnly = event.target.checked; renderRows(); });
      $('#historyToggle').addEventListener('click', () => $('.history-panel').classList.toggle('is-open'));
      $('#saveReviewButton').addEventListener('click', saveReview);
      $('#approveButton').addEventListener('click', async () => {
        const button = $('#approveButton');
        if (button.dataset.approving) return;
        button.dataset.approving = 'true';
        button.setAttribute('aria-busy', 'true');
        try {
          if (!await saveReview()) return;
          const caseId = state.current.id;
          if (state.completionGuard && !await state.completionGuard.ensure('Review cannot be approved yet')) return;
          if (state.current?.id !== caseId) return;
          await request(`/review-cases/${caseId}/complete`, { method: 'POST' });
          if (state.current?.id !== caseId) return;
          if (state.timer) await state.timer.stop('COMPLETE');
          state.timer = null;
          state.cases = await request('/review-cases');
          await selectCase(caseId);
        } catch (error) {
          $('#sourceNote').textContent = error.message || 'Unable to approve this review.';
        } finally {
          delete button.dataset.approving;
          button.removeAttribute('aria-busy');
        }
      });
      $('#logoutButton').addEventListener('click', () => AAIR.logout());
      $$('[data-pdf-action]').forEach(button => button.addEventListener('click', async () => {
        const total = state.pdf.document?.numPages || 1, action = button.dataset.pdfAction;
        if (action === 'next') state.page = Math.min(total, state.page + 1);
        if (action === 'prev') state.page = Math.max(1, state.page - 1);
        if (action === 'zoom-in') state.pdf.scale = Math.min(1.5, state.pdf.scale + .1);
        if (action === 'zoom-out') state.pdf.scale = Math.max(.5, state.pdf.scale - .1);
        $('#zoomLabel').textContent = `${Math.round(state.pdf.scale * 100)}%`; $('#pageNumber').textContent = state.page; $('#pageLabel').textContent = `Page ${state.page} / ${total}`;
        await renderPdfPage(state.page);
      }));
      window.addEventListener('pagehide', () => { if (state.pdf.url) URL.revokeObjectURL(state.pdf.url); });
      await openInitialReview();
      if (state.current && !state.current.previewOnly) {
        try { await state.completionGuard?.refresh(); }
        catch (error) { $('#sourceNote').textContent = error.message || 'Unable to check review progress.'; }
      }
    } finally {
      if (loadingOverlay) { loadingOverlay.classList.add('is-hiding'); window.setTimeout(() => loadingOverlay.remove(), 200); }
    }
  }
  init().catch(showError);
})();
