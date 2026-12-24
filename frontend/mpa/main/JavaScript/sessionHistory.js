/* Dashboard for manual labelers. All names from the API are rendered as text. */
(() => {
    'use strict';
    const actionable = new Set(['PENDING', 'IN_PROGRESS', 'REJECTED']);
    const statuses = ['PENDING', 'IN_PROGRESS', 'REJECTED', 'SUBMITTED', 'APPROVED'];
    const labels = {
        PENDING: 'Pending', IN_PROGRESS: 'In progress', REJECTED: 'Rejected',
        SUBMITTED: 'Submitted', APPROVED: 'Approved', ACTIVE: 'Active',
        CLOSED: 'Closed', DRAFT: 'Draft',
    };
    const tones = { PENDING:'pending', IN_PROGRESS:'progress', REJECTED:'rejected',
        SUBMITTED:'submitted', APPROVED:'approved', ACTIVE:'progress', CLOSED:'approved', DRAFT:'pending' };
    const statusOf = task => {
        const status = String(task?.status || 'PENDING').toUpperCase();
        return status === 'PENDING' && task?.has_saved_work === true ? 'IN_PROGRESS' : status;
    };
    const sessionStatus = task => String(task?.session_status || '').toUpperCase();
    const isActionable = task => actionable.has(statusOf(task)) && sessionStatus(task) !== 'CLOSED';
    const timestamp = value => {
        if (!value) return null;
        const time = new Date(value).getTime();
        return Number.isFinite(time) ? time : null;
    };
    const activity = task => {
        const value = task.last_activity_at || task.updated_at;
        if (timestamp(value) !== null) return { value, created: false };
        return { value: task.created_at || null, created: true };
    };
    const activityTime = task => timestamp(activity(task).value) ?? -Infinity;
    function buildModel(input, type = 'MANUAL') {
        const tasks = (Array.isArray(input) ? input : [])
            .filter(task => String(task.task_type || '').toUpperCase() === String(type).toUpperCase());
        const sessions = new Map();
        for (const task of tasks) {
            if (task.session_id == null) continue;
            const key = String(task.session_id);
            if (!sessions.has(key)) sessions.set(key, {
                id: key, name: task.session_name || 'Unassigned session',
                status: sessionStatus(task), started: task.session_started_at,
                created: task.session_created_at, due: task.due_at, assignee: task.assignee, documents: new Map(),
            });
            const documents = sessions.get(key).documents;
            const documentKey = String(task.document_id ?? task.id);
            const previous = documents.get(documentKey);
            if (!previous || activityTime(task) > activityTime(previous) ||
                (activityTime(task) === activityTime(previous) && Number(task.id) > Number(previous.id))) {
                documents.set(documentKey, task);
            }
        }
        const history = [...sessions.values()].map(session => {
            const documents = [...session.documents.values()].sort((a,b) => activityTime(b)-activityTime(a));
            const counts = Object.fromEntries(statuses.map(status => [status, 0]));
            documents.forEach(task => { const status = statusOf(task); counts[status] = (counts[status] || 0) + 1; });
            const latest = documents.reduce((best, task) => !best || activityTime(task) > activityTime(best) ? task : best, null);
            return { ...session, documents, counts, done: counts.SUBMITTED + counts.APPROVED,
                latest: latest ? activity(latest) : null };
        }).sort((a,b) => (timestamp(b.started || b.created) ?? -Infinity) -
            (timestamp(a.started || a.created) ?? -Infinity) || Number(b.id)-Number(a.id));
        const priority = { PENDING:0, IN_PROGRESS:1, REJECTED:2 };
        const work = tasks.filter(isActionable).sort((a,b) =>
            priority[statusOf(a)]-priority[statusOf(b)] || activityTime(b)-activityTime(a));
        const count = status => tasks.filter(task => statusOf(task) === status).length;
        return { tasks, work, history, pending: tasks.filter(task => actionable.has(statusOf(task))).length,
            submitted: count('SUBMITTED'), approved: count('APPROVED') };
    }
    function filterDocuments(documents, filter) {
        return documents.filter(task => filter === 'all' || statusOf(task) === filter);
    }
    const t = value => globalThis.AAIRLanguage?.t(value) || value;
    function element(tag, className = '', content = null) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (content != null) node.textContent = String(content);
        return node;
    }
    function nameText(value) {
        const node = element('span', '', value);
        node.dataset.noTranslate = '';
        return node;
    }
    function dateText(value, includeTime = false) {
        const time = timestamp(value);
        if (time === null) return '—';
        const locale = document.documentElement.lang === 'vi' ? 'vi-VN' : 'en-GB';
        return new Intl.DateTimeFormat(locale, { day:'2-digit', month:'short', year:'numeric',
            ...(includeTime ? { hour:'2-digit', minute:'2-digit' } : {}) }).format(time);
    }
    function activityText(last) {
        if (!last?.value || last.created) return t('Not edited yet');
        const date = dateText(last.value, true);
        return date;
    }
    function dueText(value) {
        const time = timestamp(value);
        if (time === null) return '—';
        const day = date => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
        const days = Math.round((day(new Date(time)) - day(new Date())) / 86400000);
        const remaining = days === 0 ? t('Due today') : days > 0
            ? `${days} ${t('days remaining')}` : `${-days} ${t('days overdue')}`;
        return `${dateText(value, true)} · ${remaining}`;
    }
    function actionLabel(task) {
        if (sessionStatus(task) === 'CLOSED') return 'View';
        return ({ PENDING:'Start', IN_PROGRESS:'Continue', REJECTED:'Revise' })[statusOf(task)] || 'View';
    }
    function badge(status) {
        const badge = element('span', `manual-status manual-status--${tones[status] || 'pending'}`,
            t(labels[status] || status || 'Unknown'));
        return badge;
    }
    function taskLink(task, label) {
        if (!/^\d+$/.test(String(task.id))) return element('span', '', '—');
        const link = element('a', 'manual-history-action', t(label));
        link.href = `Task.html?id=${encodeURIComponent(task.id)}`;
        return link;
    }
    function table(headers, rows, emptyMessage) {
        if (!rows.length) return element('p', 'manual-empty', t(emptyMessage));
        const wrap = element('div', 'manual-table-wrap');
        const table = element('table', 'manual-history-table');
        const head = element('thead'), header = element('tr');
        headers.forEach(label => { const cell = element('th', '', t(label)); cell.scope = 'col'; header.append(cell); });
        head.append(header);
        const body = element('tbody');
        for (const values of rows) {
            const row = element('tr');
            values.forEach((value, index) => {
                const cell = element('td');
                cell.dataset.label = t(headers[index]);
                if (value instanceof Node) cell.append(value); else cell.textContent = String(value ?? '—');
                row.append(cell);
            });
            body.append(row);
        }
        table.append(head, body); wrap.append(table); return wrap;
    }
    function render(input, type = 'MANUAL') {
        const model = buildModel(input, type);
        const set = (id, value) => { const node = document.getElementById(id); if (node) node.textContent = String(value); };
        set('assignedSessionsValue', model.history.length);
        set('pendingTasksValue', model.pending);
        set('submittedTasksValue', model.submitted);
        set('completedTasksValue', model.approved);
        const percent = model.tasks.length ? Math.round(model.approved / model.tasks.length * 100) : 0;
        set('overallProgressValue', `${percent}%`);
        set('overallProgressSub', `${model.approved} ${t('Approved')} · ${model.submitted} ${t('Submitted')}`);
        const bar = document.getElementById('overallProgressBar');
        if (bar) bar.style.width = `${percent}%`;
        const work = document.getElementById('manualWorkList');
        if (work) work.replaceChildren(table(['Document','Session','Status','Due','Action'],
            model.work.map(task => [task.document_title ? nameText(task.document_title) : t('Untitled document'),
                task.session_name ? nameText(task.session_name) : t('Unassigned session'), badge(statusOf(task)), dateText(task.due_at),
                taskLink(task, actionLabel(task))]),
            'No work needs your attention.'));
        const dialog = document.getElementById('manualSessionDialog');
        const history = document.getElementById('manualSessionList');
        if (!dialog || !history) return model;
        let opener = null, selected = null, filter = 'all';
        const summary = dialog.querySelector('[data-history-summary]');
        const documents = dialog.querySelector('[data-history-documents]');
        const filters = dialog.querySelector('[data-history-filters]');
        const title = dialog.querySelector('#manualSessionTitle');
        const paintDocuments = () => {
            if (!selected) return;
            documents.replaceChildren(table(['Document','Status','Updated','Action'],
                filterDocuments(selected.documents, filter).map(task => {
                    const state = element('div', 'manual-document-state');
                    state.append(badge(statusOf(task)));
                    if (statusOf(task) === 'REJECTED' && task.rejection_reason) {
                        state.append(element('p', 'manual-rejection-reason', `${t('Reason')}: ${task.rejection_reason}`));
                    }
                    return [task.document_title ? nameText(task.document_title) : t('Untitled document'), state,
                        activityText(activity(task)), taskLink(task, actionLabel(task))];
                }), 'No documents match this filter.'));
            filters.querySelectorAll('button').forEach(button =>
                button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
        };
        const open = (session, button) => {
            selected = session; opener = button; filter = 'all';
            title.replaceChildren(document.createTextNode(`${t('Session')}: `), nameText(session.name));
            const progress = element('div', 'manual-dialog-progress');
            const progressLabel = element('span', 'manual-dialog-count', `${session.done}/${session.documents.length} ${t('Documents completed')}`);
            const meter = element('progress', 'manual-dialog-meter');
            meter.max = Math.max(session.documents.length, 1); meter.value = session.done;
            meter.setAttribute('aria-label', t('Documents completed'));
            progress.append(progressLabel, meter);
            const statusLine = element('div', 'manual-dialog-status-line');
            statusLine.append(element('span', 'manual-dialog-status', t('Session status')), badge(session.status));
            const details = element('div', 'manual-dialog-details');
            for (const [label, value] of [['Started',dateText(session.started || session.created, true)],
                ['Due',dueText(session.due)], ['Assignee',session.assignee || '—']]) {
                const item = element('div', 'manual-dialog-detail');
                item.append(element('strong', '', t(label)), nameText(value)); details.append(item);
            }
            summary.replaceChildren(statusLine, progress, details);
            const counts = element('div', 'manual-status-counts');
            [['all','All',session.documents.length], ...statuses.map(status => [status,labels[status],session.counts[status]])].forEach(([key,label,count]) => {
                const item = element('button', 'manual-status-count', `${t(label)} ${count}`);
                item.type = 'button'; item.dataset.filter = key;
                if (!count) item.classList.add('is-zero');
                item.setAttribute('aria-pressed', String(filter === key));
                item.addEventListener('click', () => { filter = key; paintDocuments(); });
                counts.append(item);
            });
            filters.replaceChildren(counts);
            paintDocuments();
            if (!dialog.open) dialog.showModal();
        };
        // Replace handlers when the dashboard is rendered again.
        const close = dialog.querySelector('[data-close-history]');
        close.onclick = () => dialog.close();
        dialog.onclose = () => { if (opener?.isConnected) opener.focus(); selected = null; };
        history.replaceChildren(table(['Session','Status','Started','Documents completed','Updated','Action'],
            model.history.map(session => {
                const button = element('button', 'manual-history-action', t('View session'));
                button.type = 'button'; button.addEventListener('click', () => open(session, button));
                return [nameText(session.name), badge(session.status), session.started ? dateText(session.started) : t('Not started'),
                    `${session.done}/${session.documents.length}`, activityText(session.latest), button];
            }), 'No sessions assigned.'));
        return model;
    }
    globalThis.AAIRSessionHistory = { buildModel, filterDocuments, isActionable, render };
})();
