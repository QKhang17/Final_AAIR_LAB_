#!/usr/bin/env node
/**
 * QA-only API E2E harness.
 *
 * Credentials are loaded from the ignored .env.e2e file (or CI environment),
 * never embedded in this source. The script deliberately has no password-change
 * request and cleans only qa_e2e_ data through the QA-profile-only endpoint.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const envFile = resolve(repository, '.env.e2e');
const E2E_PREFIX = 'qa_e2e_';

function loadEnvironment(file) {
  if (!existsSync(file)) return;
  for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const separator = line.indexOf('=');
    if (separator <= 0) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] == null) process.env[key] = value;
  }
}

function required(name) {
  const value = process.env[name]?.trim();
  if (!value || value.includes('REPLACE_WITH_')) {
    throw new Error(`Missing required QA setting: ${name}. Add it to .env.e2e or the CI secret store.`);
  }
  return value;
}

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

function localIsoAfter(days) {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pad = value => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function buildPdf(text) {
  const escaped = text.replace(/([\\()])/g, '\\$1').replace(/[\r\n]+/g, ' ');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  const content = `BT\n/F1 12 Tf\n72 720 Td\n(${escaped}) Tj\nET\n`;
  objects.push(`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}endstream`);

  let output = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(output));
    output += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(output);
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  output += offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  output += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(output, 'utf8');
}

function normalizeLabels(run) {
  const values = Array.isArray(run?.labels) ? run.labels : [];
  expect(values.length > 0, 'AI returned no labels; cannot continue the label/save/submit workflow.');
  return values.map((value, index) => {
    const confidence = Number(value.confidence ?? value.score ?? 0.9);
    return {
      labelName: String(value.labelName ?? value.indicatorName ?? value.indicator_name ?? `QA_FIELD_${index + 1}`),
      labelValue: String(value.rawValue ?? value.labelValue ?? value.indicatorValue ?? value.indicator_value ?? ''),
      sourcePage: Math.max(1, Number(value.sourcePage ?? value.source_page ?? 1) || 1),
      confidence: Number.isFinite(confidence) ? Math.max(0, Math.min(1, confidence)) : 0.9,
    };
  });
}

function assertNoNonFiniteNumbers(value, path = 'response') {
  if (typeof value === 'number') {
    expect(Number.isFinite(value), `${path} contains a non-finite metric.`);
    return;
  }
  if (Array.isArray(value)) value.forEach((entry, index) => assertNoNonFiniteNumbers(entry, `${path}[${index}]`));
  else if (value && typeof value === 'object') {
    Object.entries(value).forEach(([key, entry]) => assertNoNonFiniteNumbers(entry, `${path}.${key}`));
  }
}

loadEnvironment(envFile);

const apiBase = required('E2E_API_BASE_URL').replace(/\/$/, '');
const runAi = String(process.env.E2E_RUN_AI || 'false').toLowerCase() === 'true';
if (runAi) required('GEMINI_API_KEY');

const accounts = {
  admin: { username: required('E2E_ADMIN_USERNAME'), password: required('E2E_ADMIN_PASSWORD'), role: 'ADMIN' },
  manager: { username: required('E2E_MANAGER_USERNAME'), password: required('E2E_MANAGER_PASSWORD'), role: 'MANAGER' },
  manual1: { username: required('E2E_MANUAL_1_USERNAME'), password: required('E2E_MANUAL_1_PASSWORD'), role: 'MANUAL_LABELER' },
  manual2: { username: required('E2E_MANUAL_2_USERNAME'), password: required('E2E_MANUAL_2_PASSWORD'), role: 'MANUAL_LABELER' },
  aiLabeler: { username: required('E2E_AI_LABELER_USERNAME'), password: required('E2E_AI_LABELER_PASSWORD'), role: 'AI_LABELER' },
  reviewer: { username: required('E2E_REVIEWER_USERNAME'), password: required('E2E_REVIEWER_PASSWORD'), role: 'REVIEWER' },
  analyst: { username: required('E2E_ANALYST_USERNAME'), password: required('E2E_ANALYST_PASSWORD'), role: 'RESULT_ANALYST' },
};

async function request(account, path, { method = 'GET', json, form } = {}) {
  const headers = { Accept: 'application/json' };
  const cookies = account.cookies ??= new Map();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    if (!cookies.has('XSRF-TOKEN')) await request(account, '/auth/csrf');
    expect(cookies.has('XSRF-TOKEN'), 'Backend did not supply the CSRF cookie.');
    headers['X-XSRF-TOKEN'] = decodeURIComponent(cookies.get('XSRF-TOKEN'));
  }
  if (cookies.size) headers.Cookie = [...cookies].map(([name, value]) => name + '=' + value).join('; ');
  let body;
  if (form) body = form;
  else if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(json);
  }

  const response = await fetch(`${apiBase}${path}`, { method, headers, body, signal: AbortSignal.timeout(30_000) });
  for (const header of response.headers.getSetCookie()) {
    const pair = header.split(';', 1)[0];
    const split = pair.indexOf('=');
    if (split > 0) cookies.set(pair.slice(0, split), pair.slice(split + 1));
  }
  const text = await response.text();
  let payload = null;
  try { payload = text ? JSON.parse(text) : null; } catch { /* endpoint returned no JSON */ }
  if (!response.ok || payload?.success === false) {
    const message = payload?.message || payload?.error?.message || response.statusText || 'Unexpected API response';
    throw new Error(`${method} ${path} failed with ${response.status}: ${message}`);
  }
  return payload?.data ?? payload;
}

async function login(account) {
  await request(account, '/auth/login', {
    method: 'POST',
    json: { username: account.username, password: account.password },
  });
  const current = await request(account, '/auth/me');
  account.user = current;
  expect(current?.username === account.username, `Authenticated identity mismatch for ${account.role}.`);
  expect(String(current?.role || '').toUpperCase() === account.role, `Role mismatch for ${account.username}.`);
}

async function uploadQaPdf(manager, runId) {
  const title = `${E2E_PREFIX}financial_${runId}`;
  const form = new FormData();
  form.set('metadata', new Blob([JSON.stringify({ title, documentType: 'PDF' })], { type: 'application/json' }), 'metadata.json');
  form.set('file', new Blob([buildPdf('QA financial report. Company name: QA Sample Company. Industry: Testing. Reporting period: Q1. Reporting year: 2025. Revenue: 125000 VND.')], { type: 'application/pdf' }), `${title}.pdf`);
  return request(manager, '/documents', { method: 'POST', form });
}

async function createSession(manager, payload) {
  return request(manager, '/sessions', { method: 'POST', json: payload });
}

async function findAssignedTask(account, sessionId) {
  const tasks = await request(account, `/tasks?sessionId=${encodeURIComponent(sessionId)}`);
  const task = (Array.isArray(tasks) ? tasks : []).find(candidate =>
    Number(candidate.assigned_to ?? candidate.assignedTo) === Number(account.user.id));
  expect(task, `No task assigned to ${account.role} in session ${sessionId}.`);
  return Number(task.task_id ?? task.id);
}

async function runExtraction(account, taskId) {
  let job = await request(account, `/tasks/${taskId}/run-ai`, { method: 'POST', json: { provider: 'Gemini' } });
  const deadline = Date.now() + 10 * 60_000;
  while (['PENDING', 'RUNNING'].includes(job.status) && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 1200));
    job = await request(account, `/tasks/${taskId}/ai-jobs/${job.jobId}`);
  }
  expect(job.status === 'COMPLETED' && job.runId, job.error || 'AI extraction did not complete.');
  const results = await request(account, `/tasks/${taskId}/ai-results`);
  return normalizeLabels({ labels: results.filter(row => row.run_id === job.runId) });
}

async function completeLabelingTask(account, taskId, labels) {
  await request(account, `/tasks/${taskId}/labels`, { method: 'PUT', json: { labels } });
  const persisted = await request(account, `/tasks/${taskId}`);
  expect(Array.isArray(persisted?.labels) && persisted.labels.length >= labels.length, `Labels for task ${taskId} were not persisted.`);
  await request(account, `/tasks/${taskId}/submit`, { method: 'POST' });
}

async function completeReview(reviewer, reviewCaseId) {
  const detail = await request(reviewer, `/review-cases/${reviewCaseId}`);
  const fields = Array.isArray(detail?.fields) ? detail.fields : [];
  expect(fields.length > 0, `Review case ${reviewCaseId} has no comparison fields.`);
  for (const field of fields) {
    const fieldKey = field.fieldKey ?? field.field_key;
    expect(fieldKey, 'Review case returned a field without field_key.');
    const different = String(field.comparisonType ?? field.comparison_type ?? '').toUpperCase() !== 'EXACT';
    if (!different) continue;
    const selectedValue = field.right?.label_value;
    const sourcePage = field.right?.source_page;
    expect(selectedValue != null && Number.isInteger(sourcePage) && sourcePage > 0,
      `Review field ${fieldKey} did not expose the selected source value and page.`);
    const saved = await request(reviewer, `/review-cases/${reviewCaseId}/fields/${encodeURIComponent(fieldKey)}`, {
      method: 'PUT',
      json: {
        selectedSource: 'RIGHT',
        finalValue: String(selectedValue),
        finalSourcePage: sourcePage,
        feedback: 'QA: Manual Labeler 2 value selected.',
      },
    });
  }
  return request(reviewer, `/review-cases/${reviewCaseId}/complete`, { method: 'POST' });
}

async function cleanup(admin, stage) {
  const summary = await request(admin, '/qa/cleanup', { method: 'POST' });
  console.log(`[${stage}] QA cleanup completed: ${JSON.stringify(summary)}`);
}

let cleanupAccount = null;
let failed = false;

try {
  await Promise.all(Object.values(accounts).map(login));
  cleanupAccount = accounts.admin;
  await cleanup(accounts.admin, 'before');

  const runId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const dueAt = localIsoAfter(3);
  const document = await uploadQaPdf(accounts.manager, runId);
  const documentId = Number(document?.id);
  expect(documentId > 0, 'Document upload did not return an id.');

  const manualSession = await createSession(accounts.manager, {
    name: `${E2E_PREFIX}manual_${runId}`,
    description: 'Disposable QA manual workflow session',
    sessionType: 'MANUAL',
    dueAt,
    documents: [documentId],
    manualLabelerIds: [accounts.manual1.user.id, accounts.manual2.user.id],
    aiLabelerId: null,
    reviewerId: accounts.reviewer.user.id,
    analystId: null,
    assistanceMode: 'NONE',
  });
  const aiSession = await createSession(accounts.manager, {
    name: `${E2E_PREFIX}ai_${runId}`,
    description: 'Disposable QA AI-to-Analyst workflow session',
    sessionType: 'AI',
    dueAt,
    documents: [documentId],
    manualLabelerIds: [],
    aiLabelerId: accounts.aiLabeler.user.id,
    reviewerId: null,
    analystId: accounts.analyst.user.id,
    assistanceMode: 'AI_ASSISTED',
  });

  const manualSessionId = Number(manualSession?.id);
  const aiSessionId = Number(aiSession?.id);
  expect(manualSessionId > 0 && aiSessionId > 0, 'Session creation did not return both IDs.');

  const sessions = await request(accounts.manager, '/sessions');
  const manualRoster = sessions.find(session => Number(session.id) === manualSessionId)?.members ?? [];
  const aiRoster = sessions.find(session => Number(session.id) === aiSessionId)?.members ?? [];
  const ids = roster => roster.map(member => Number(member.id)).sort((a, b) => a - b);
  expect(JSON.stringify(ids(manualRoster)) === JSON.stringify([accounts.manual1.user.id, accounts.manual2.user.id, accounts.reviewer.user.id].sort((a, b) => a - b)), 'MANUAL roster must be exactly two Manual Labelers plus Reviewer.');
  expect(JSON.stringify(ids(aiRoster)) === JSON.stringify([accounts.aiLabeler.user.id, accounts.analyst.user.id].sort((a, b) => a - b)), 'AI roster must be exactly AI Labeler plus Result Analyst.');
  expect(!ids(aiRoster).includes(Number(accounts.reviewer.user.id)), 'Reviewer must not be a member of an AI session.');

  console.log(`Assignment contract passed (manual session ${manualSessionId}, AI session ${aiSessionId}).`);

  const documentsPage = await request(accounts.manager, `/documents/page?search=${encodeURIComponent(document.title)}`);
  expect(documentsPage.items.some(item => item.id === documentId), 'Uploaded PDF missing from the paginated search.');
  const sessionsPage = await request(accounts.manager, `/sessions/page?search=${encodeURIComponent(runId)}`);
  expect(sessionsPage.items.length === 2, 'Both sessions should appear in the paginated search.');
  await request(accounts.manager, `/sessions/${manualSessionId}/status`, { method: 'PATCH', json: { status: 'ACTIVE' } });
  await request(accounts.manager, `/sessions/${aiSessionId}/status`, { method: 'PATCH', json: { status: 'ACTIVE' } });

  const labels = Object.entries({
    company_name: 'QA Sample Company', industry: 'Testing', report_period: 'Q1', report_year: '2025', revenue: '125000',
  }).map(([labelName, labelValue]) => ({ labelName, labelValue, sourcePage: 1, confidence: 1 }));
  const otherLabels = labels.map(label => label.labelName === 'revenue' ? { ...label, labelValue: '126000' } : label);
  const manual1Task = await findAssignedTask(accounts.manual1, manualSessionId);
  const manual2Task = await findAssignedTask(accounts.manual2, manualSessionId);
  for (const [account, taskId, taskLabels] of [
    [accounts.manual1, manual1Task, labels], [accounts.manual2, manual2Task, otherLabels],
  ]) {
    await request(account, `/tasks/${taskId}/start`, { method: 'POST' });
    await completeLabelingTask(account, taskId, taskLabels);
  }
  const reviewCase = await request(accounts.manager, '/review-cases', {
    method: 'POST',
    json: { leftTaskId: manual1Task, rightTaskId: manual2Task, assignedTo: accounts.reviewer.user.id, dueAt },
  });
  await completeReview(accounts.reviewer, Number(reviewCase?.id));

  const aiTask = await findAssignedTask(accounts.aiLabeler, aiSessionId);
  const manualResults = await request(accounts.analyst, `/tasks/${aiTask}/manual-results`);
  expect(manualResults.state === 'AVAILABLE' && manualResults.labels.some(label =>
    label.label_value === '126000' && label.source_page === 1), 'Analyst did not receive the reviewed value and source page.');
  const statistics = await request(accounts.analyst, `/statistics?sessionId=${encodeURIComponent(aiSessionId)}`);
  assertNoNonFiniteNumbers(statistics, 'statistics');
  console.log('PDF, paginated lists, manual review and analyst result checks passed.');

  if (runAi) {
    await request(accounts.aiLabeler, `/tasks/${aiTask}/start`, { method: 'POST' });
    const aiLabels = await runExtraction(accounts.aiLabeler, aiTask);
    await completeLabelingTask(accounts.aiLabeler, aiTask, aiLabels);
    const aiResults = await request(accounts.analyst, `/tasks/${aiTask}/ai-results`);
    expect(aiResults.length > 0 && aiLabels.every(label => label.sourcePage > 0),
      'Analyst did not receive the saved AI results and source pages.');
    console.log('External AI extraction passed.');
  } else {
    console.log('External AI extraction skipped because E2E_RUN_AI is not true.');
  }
} catch (error) {
  failed = true;
  console.error(`QA E2E failed: ${error instanceof Error ? error.message : String(error)}`);
} finally {
  if (cleanupAccount) {
    try {
      await cleanup(cleanupAccount, 'after');
    } catch (error) {
      failed = true;
      console.error(`QA E2E cleanup failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

process.exitCode = failed ? 1 : 0;
