import * as pdfjsLib from './pdf.min.mjs';

// The bundled viewer components use this library instance. All assets stay on this origin.
globalThis.pdfjsLib = pdfjsLib;
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.min.mjs', import.meta.url).href;
const { EventBus, PDFLinkService, PDFFindController, PDFViewer } = await import('./pdf_viewer.mjs');
const applications = new WeakMap();
const loadingTask = data => pdfjsLib.getDocument({ data, isEvalSupported: false, useWasm: false });
export const openDocument = data => loadingTask(data).promise;

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}
function button(label, text = label) {
    const node = element('button', '', text);
    node.type = 'button'; node.title = label; node.setAttribute('aria-label', label);
    return node;
}
function stylesheet(root, filename) {
    const link = element('link'); link.rel = 'stylesheet'; link.href = new URL(filename, import.meta.url).href;
    const ready = new Promise((resolve, reject) => { link.onload = resolve; link.onerror = () => reject(new Error('Unable to load the PDF viewer.')); });
    root.append(link);
    return ready;
}

export async function mount(host) {
    if (applications.has(host)) return applications.get(host);
    const creating = createApplication(host).catch(error => { applications.delete(host); throw error; });
    applications.set(host, creating);
    return creating;
}

async function createApplication(host) {
    // Isolate the PDF text layer from workspace typography so embedded PDF fonts remain intact.
    const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
    root.replaceChildren();
    const stylesReady = Promise.all([stylesheet(root, './pdf_viewer.css'), stylesheet(root, './workspace-viewer.css')]);
    const toolbar = element('div', 'pdf-toolbar'); toolbar.setAttribute('role', 'toolbar'); toolbar.setAttribute('aria-label', 'Document navigation');
    const previous = button('Previous PDF page', '‹'), next = button('Next PDF page', '›');
    const pageNumber = element('input'); pageNumber.type = 'number'; pageNumber.min = '1'; pageNumber.value = '1'; pageNumber.setAttribute('aria-label', 'PDF page number');
    const pageCount = element('span', 'pdf-page-count', '/ 0');
    const zoomOut = button('Zoom out', '−'), zoomIn = button('Zoom in', '+'), findButton = button('Find in PDF', 'Find');
    const zoomValue = element('output', 'pdf-zoom', '100%'); zoomValue.setAttribute('aria-label', 'PDF zoom');
    toolbar.append(previous, pageNumber, pageCount, next, element('span', 'pdf-toolbar-spacer'), zoomOut, zoomValue, zoomIn, findButton);
    const findRow = element('div', 'pdf-find'); findRow.hidden = true;
    const findInput = element('input'); findInput.type = 'search'; findInput.placeholder = 'Find in document…'; findInput.setAttribute('aria-label', 'Find text in PDF');
    const findStatus = element('span', 'pdf-find-status'); findStatus.setAttribute('aria-live', 'polite');
    const findNext = button('Next match', 'Next'), closeFind = button('Close PDF search', '×');
    findRow.append(findInput, findStatus, findNext, closeFind);
    const container = element('div', 'pdf-viewport'); container.tabIndex = 0; container.setAttribute('role', 'region'); container.setAttribute('aria-label', 'PDF pages');
    const pages = element('div', 'pdfViewer'); container.append(pages);
    const message = element('p', 'pdf-message', 'Loading PDF…'); message.setAttribute('role', 'status');
    root.append(toolbar, findRow, container, message);
    await stylesReady;

    const eventBus = new EventBus();
    const linkService = new PDFLinkService({ eventBus, externalLinkTarget: 2, externalLinkRel: 'noopener noreferrer nofollow' });
    const findController = new PDFFindController({ eventBus, linkService });
    const pdfViewer = new PDFViewer({ container, viewer: pages, eventBus, linkService, findController, textLayerMode: 1, removePageBorders: true });
    linkService.setViewer(pdfViewer);
    let activeTask = null, pdfDocument = null, generation = 0, requestedPage = 1, fit = 'page-width';
    const goToPage = value => {
        requestedPage = Math.min(pdfDocument?.numPages || 9999, Math.max(1, Math.trunc(Number(value)) || 1));
        if (pdfViewer.pagesCount) pdfViewer.currentPageNumber = requestedPage;
    };
    const applyFit = () => {
        if (!pdfDocument || !container.clientWidth || !container.clientHeight) return;
        if (fit) pdfViewer.currentScaleValue = fit;
        pdfViewer.update();
    };
    eventBus.on('pagesinit', () => { applyFit(); goToPage(requestedPage); });
    eventBus.on('pagerendered', () => { message.hidden = true; });
    eventBus.on('pagechanging', ({ pageNumber: page }) => {
        pageNumber.value = String(page);
        host.dispatchEvent(new CustomEvent('aair:pdf-pagechange', { detail: { page, pagesCount: pdfDocument?.numPages || 0 } }));
    });
    eventBus.on('scalechanging', ({ scale }) => { zoomValue.textContent = `${Math.round(scale * 100)}%`; });
    eventBus.on('updatefindmatchescount', ({ matchesCount }) => { findStatus.textContent = matchesCount.total ? `${matchesCount.current}/${matchesCount.total}` : 'No matches'; });
    eventBus.on('updatefindcontrolstate', ({ state }) => { if (state === 1) findStatus.textContent = 'No matches'; });
    pageNumber.addEventListener('change', () => goToPage(pageNumber.value));
    previous.addEventListener('click', () => goToPage((pdfViewer.currentPageNumber || 1) - 1));
    next.addEventListener('click', () => goToPage((pdfViewer.currentPageNumber || 1) + 1));
    zoomOut.addEventListener('click', () => { fit = null; pdfViewer.currentScale = Math.max(.25, pdfViewer.currentScale / 1.1); });
    zoomIn.addEventListener('click', () => { fit = null; pdfViewer.currentScale = Math.min(4, pdfViewer.currentScale * 1.1); });
    const search = (again = false, backwards = false) => eventBus.dispatch('find', { source: findInput, type: again ? 'again' : '', query: findInput.value, phraseSearch: true, caseSensitive: false, entireWord: false, highlightAll: true, findPrevious: backwards });
    const openFind = () => { findRow.hidden = false; findInput.focus(); applyFit(); };
    const closeSearch = () => { findRow.hidden = true; eventBus.dispatch('findbarclose', { source: findInput }); findButton.focus(); applyFit(); };
    findButton.addEventListener('click', openFind); closeFind.addEventListener('click', closeSearch);
    findInput.addEventListener('input', () => search()); findNext.addEventListener('click', () => search(true));
    findInput.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); search(true, event.shiftKey); } if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeSearch(); } });
    const observer = new ResizeObserver(applyFit); observer.observe(host);

    async function clear() {
        generation++;
        const oldTask = activeTask; activeTask = null; pdfDocument = null;
        pdfViewer.setDocument(null); linkService.setDocument(null);
        pageCount.textContent = '/ 0'; message.textContent = 'Loading PDF…'; message.hidden = false;
        if (oldTask) await oldTask.destroy();
    }
    async function load(data, { title = 'PDF document', page = 1, scale = 'page-width' } = {}) {
        const oldTask = activeTask, version = ++generation;
        activeTask = null; pdfDocument = null; pdfViewer.setDocument(null); linkService.setDocument(null);
        message.hidden = false; message.textContent = 'Loading PDF…';
        if (oldTask) await oldTask.destroy();
        if (version !== generation) return null;
        requestedPage = page; fit = scale; findInput.value = ''; findStatus.textContent = '';
        host.setAttribute('aria-label', title);
        const task = activeTask = loadingTask(data);
        try {
            const document = await task.promise;
            if (version !== generation) { await task.destroy(); return null; }
            pdfDocument = document; pageCount.textContent = `/ ${document.numPages}`; pageNumber.max = String(document.numPages); pageNumber.value = String(page);
            pdfViewer.setDocument(document); linkService.setDocument(document, null);
            return document;
        } catch (error) {
            if (version !== generation) return null;
            message.textContent = 'PDF unavailable. Please try again.';
            throw error;
        }
    }
    return { load, clear, pdfViewer, get pdfDocument() { return pdfDocument; }, goToPage, openFind, fitWidth() { fit = 'page-width'; applyFit(); }, fitPage() { fit = 'page-fit'; applyFit(); }, rotate() { pdfViewer.pagesRotation = (pdfViewer.pagesRotation + 90) % 360; applyFit(); } };
}
