import * as pdfjsLib from './pdf.min.mjs';
import { normalizeBbox, findTextBbox } from './source-geometry.mjs';
import { findOcrBbox } from './source-ocr.mjs';

// The bundled viewer components use this library instance. All assets stay on this origin.
globalThis.pdfjsLib = pdfjsLib;
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.min.mjs', import.meta.url).href;
const { EventBus, PDFLinkService, PDFFindController, PDFViewer } = await import('./pdf_viewer.mjs');
const applications = new WeakMap();
const wasmUrl = new URL('./wasm/', import.meta.url).href.replace(/\/?$/, '/');
const loadingTask = data => pdfjsLib.getDocument({ data, isEvalSupported: false, wasmUrl });
let ocrWorkerPromise;
async function ocrWorker() {
    if (!ocrWorkerPromise) ocrWorkerPromise = (async () => {
        if (!globalThis.Tesseract) {
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = '/resource/ocr/tesseract.min.js';
                script.onload = resolve;
                script.onerror = () => reject(new Error('OCR assets could not be loaded'));
                document.head.append(script);
            });
        }
        return globalThis.Tesseract.createWorker(['eng', 'vie'], 1, {
            workerPath: '/resource/ocr/worker.min.js',
            corePath: '/resource/ocr/core',
            langPath: '/resource/ocr/lang',
            workerBlobURL: false,
        });
    })().catch(error => { ocrWorkerPromise = null; throw error; });
    return ocrWorkerPromise;
}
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
    const sourceStatus = element('p', 'pdf-source-status'); sourceStatus.setAttribute('role', 'status'); sourceStatus.hidden = true;
    root.append(toolbar, findRow, container, message, sourceStatus);
    await stylesReady;

    const eventBus = new EventBus();
    const linkService = new PDFLinkService({ eventBus, externalLinkTarget: 2, externalLinkRel: 'noopener noreferrer nofollow' });
    const findController = new PDFFindController({ eventBus, linkService });
    const pdfViewer = new PDFViewer({ container, viewer: pages, eventBus, linkService, findController, textLayerMode: 1, removePageBorders: true });
    linkService.setViewer(pdfViewer);
    let activeTask = null, pdfDocument = null, generation = 0, requestedPage = 1, fit = 'page-width', highlightRequest = 0, highlighted = null, activeHighlight = null, selectionCleanup = null;
    const ocrPages = new Map();
    const textContentPages = new Map();
    const sourceMatchCache = new Map();
    const localText = (en, vi) => document.documentElement.lang === 'vi' ? vi : en;
    const showSourceStatus = value => { sourceStatus.textContent = value; sourceStatus.hidden = !value; };
    const pageNodeFor = page => pages.querySelector(`.page[data-page-number="${page}"]`);
    async function waitForPage(page, version) {
        for (let attempt = 0; attempt < 80; attempt++) {
            if (version !== highlightRequest || !pdfDocument) return null;
            const node = pageNodeFor(page);
            if (node?.clientWidth && node?.clientHeight) return node;
            await new Promise(resolve => requestAnimationFrame(resolve));
        }
        return null;
    }
    function clearSourceHighlight() {
        highlightRequest++;
        activeHighlight = null;
        highlighted?.remove(); highlighted = null;
        selectionCleanup?.(); selectionCleanup = null;
        showSourceStatus('');
    }
    function mountSourceBox(pageNode, box) {
        highlighted?.remove();
        highlighted = element('div', 'pdf-source-highlight');
        const x = Math.max(0, box.x - .004), y = Math.max(0, box.y - .006);
        highlighted.style.left = `${x * 100}%`;
        highlighted.style.top = `${y * 100}%`;
        highlighted.style.width = `${(Math.min(1, box.x + box.w + .004) - x) * 100}%`;
        highlighted.style.height = `${(Math.min(1, box.y + box.h + .006) - y) * 100}%`;
        pageNode.append(highlighted);
    }
    function drawSourceBox(pageNode, box) {
        const page = Number(pageNode.dataset.pageNumber) || requestedPage;
        activeHighlight = { page, box };
        mountSourceBox(pageNode, box);
        container.scrollTop = Math.max(0, pageNode.offsetTop + (box.y + box.h / 2) * pageNode.clientHeight - container.clientHeight / 2);
    }
    async function textContentForPage(pdfPage, pageNumber) {
        if (!textContentPages.has(pageNumber)) textContentPages.set(pageNumber, pdfPage.getTextContent().catch(error => { textContentPages.delete(pageNumber); throw error; }));
        return textContentPages.get(pageNumber);
    }
    async function scanPage(pdfPage, pageNumber, { scale = 2 } = {}) {
        const rotation = (pdfPage.rotate + pdfViewer.pagesRotation) % 360;
        const cacheKey = `${pageNumber}:${rotation}:${scale}`;
        if (!ocrPages.has(cacheKey)) ocrPages.set(cacheKey, (async () => {
            const viewport = pdfPage.getViewport({ scale, rotation });
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
            try {
                await pdfPage.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
                const worker = await ocrWorker();
                const result = await worker.recognize(canvas, {}, { text: true, tsv: true });
                return { tsv: result.data.tsv, width: canvas.width, height: canvas.height };
            } finally { canvas.width = 0; canvas.height = 0; }
        })().catch(error => { ocrPages.delete(cacheKey); throw error; }));
        return ocrPages.get(cacheKey);
    }
    async function locateSourceBox(pageNumber, { bbox = null, value = '', sourceLabel = '', version } = {}) {
        const pdfPage = await pdfDocument.getPage(pageNumber);
        if (version !== highlightRequest) return { cancelled: true, box: null };
        const rotation = (pdfPage.rotate + pdfViewer.pagesRotation) % 360;
        const viewport = pdfPage.getViewport({ scale: 1, rotation });
        const searchKey = JSON.stringify([pageNumber, rotation, String(value || '').trim(), String(sourceLabel || '').trim()]);
        let box = normalizeBbox(bbox, { width: viewport.width, height: viewport.height });
        const savedBox = Boolean(box);
        if (!box) box = sourceMatchCache.get(searchKey) || null;
        if (!box) {
            const text = await textContentForPage(pdfPage, pageNumber);
            if (version !== highlightRequest) return { cancelled: true, box: null };
            for (const query of [value, sourceLabel]) {
                box = findTextBbox(text.items, query, viewport, pdfjsLib.Util.transform);
                if (box) break;
            }
        }
        if (!box && (value || sourceLabel)) {
            const numericQuery = String(value || '').replace(/\D/g, '').length >= 5;
            if (numericQuery) {
                showSourceStatus(localText('Quickly scanning for the number…', 'Đang quét nhanh giá trị số…'));
                const quickScan = await scanPage(pdfPage, pageNumber, { scale: 1.35 });
                if (version !== highlightRequest) return { cancelled: true, box: null };
                box = findOcrBbox(quickScan.tsv, value, quickScan);
            }
            if (!box) {
                showSourceStatus(localText('Scanning this PDF page for the value…', 'Đang nhận dạng giá trị trên trang PDF…'));
                const scanned = await scanPage(pdfPage, pageNumber);
                if (version !== highlightRequest) return { cancelled: true, box: null };
                for (const query of [value, sourceLabel]) {
                    box = findOcrBbox(scanned.tsv, query, scanned);
                    if (box) break;
                }
            }
        }
        if (box && !savedBox) sourceMatchCache.set(searchKey, box);
        return { cancelled: false, box };
    }
    async function highlightSource({ page, bbox, value, sourceLabel } = {}) {
        clearSourceHighlight();
        if (!pdfDocument || !Number.isInteger(Number(page)) || Number(page) < 1 || Number(page) > pdfDocument.numPages) return false;
        const version = highlightRequest;
        const pageNumber = Number(page);
        goToPage(pageNumber);
        let box = null;
        try {
            const located = await locateSourceBox(pageNumber, { bbox, value, sourceLabel, version });
            if (located.cancelled) return false;
            box = located.box;
        } catch (error) {
            if (version !== highlightRequest) return false;
            console.error('PDF source OCR failed', error);
            showSourceStatus(localText('Could not scan this PDF page. Try again or mark the source area.', 'Không thể nhận dạng trang PDF. Hãy thử lại hoặc đánh dấu vùng nguồn.'));
            return false;
        }
        const pageNode = await waitForPage(Number(page), version);
        if (!pageNode || version !== highlightRequest) return false;
        if (!box) {
            showSourceStatus(localText('No exact source area is recorded or searchable on this page.', 'Trang này chưa có tọa độ vùng nguồn và không tìm được chữ trong PDF.'));
            return false;
        }
        drawSourceBox(pageNode, box);
        showSourceStatus(localText('Source location highlighted', 'Đã khoanh vùng nguồn dữ liệu'));
        return true;
    }
    async function selectSourceArea(page, onSelect, { value = '', sourceLabel = '', autoDetect = false } = {}) {
        clearSourceHighlight();
        if (!pdfDocument) return false;
        const targetPage = Number.isInteger(Number(page)) && Number(page) >= 1 && Number(page) <= pdfDocument.numPages
            ? Number(page)
            : (pdfViewer.currentPageNumber || 1);
        const version = highlightRequest;
        goToPage(targetPage);
        const initialPageNode = await waitForPage(targetPage, version);
        if (!initialPageNode || version !== highlightRequest) return false;
        let autoBox = null;
        if (autoDetect && (String(value || '').trim() || String(sourceLabel || '').trim())) {
            try {
                const located = await locateSourceBox(targetPage, { value, sourceLabel, version });
                if (located.cancelled || version !== highlightRequest) return false;
                autoBox = located.box;
            } catch (error) {
                if (version !== highlightRequest) return false;
                console.error('PDF source auto-mark failed', error);
            }
        }
        const pageNode = pageNodeFor(targetPage) || initialPageNode;
        if (autoBox) {
            const markedBox = { ...autoBox, unit: 'normalized', origin: 'top-left' };
            drawSourceBox(pageNode, autoBox);
            onSelect?.(markedBox, targetPage);
            showSourceStatus(localText(
                'Source area auto-marked. Save to keep it, or drag on the PDF to adjust.',
                'Đã tự động khoanh vùng nguồn. Hãy lưu lại hoặc kéo chuột trên PDF để chỉnh sửa.',
            ));
        } else if (autoDetect && (String(value || '').trim() || String(sourceLabel || '').trim())) {
            showSourceStatus(localText(
                'Could not auto-locate the value on this page. Drag a rectangle on the PDF to mark it manually.',
                'Không tự tìm thấy giá trị trên trang này. Hãy kéo chuột khoanh vùng thủ công trên PDF.',
            ));
        } else {
            showSourceStatus(localText('Drag a rectangle around the source value in the PDF.', 'Kéo chuột khoanh vùng giá trị nguồn trong PDF.'));
        }
        pages.classList.add('pdf-source-selecting');
        let activePageNode = null, start = null, draft = null;
        const coords = (node, event) => {
            const rect = node.getBoundingClientRect();
            return {
                x: Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width))),
                y: Math.max(0, Math.min(1, (event.clientY - rect.top) / Math.max(1, rect.height))),
            };
        };
        const pageAtEvent = event => {
            const path = typeof event.composedPath === 'function' ? event.composedPath() : [event.target];
            for (const node of path) {
                if (node?.classList?.contains?.('page') && node.dataset?.pageNumber) return node;
            }
            return event.target?.closest?.('.page[data-page-number]') || null;
        };
        const cancel = () => {
            activePageNode = null; start = null; draft?.remove(); draft = null;
        };
        const down = event => {
            if (event.button !== 0) return;
            const node = pageAtEvent(event);
            if (!node || !pages.contains(node)) return;
            event.preventDefault();
            cancel();
            activePageNode = node;
            start = coords(node, event);
            draft = element('div', 'pdf-source-highlight pdf-source-highlight--draft');
            Object.assign(draft.style, { left: `${start.x * 100}%`, top: `${start.y * 100}%`, width: '0%', height: '0%' });
            node.append(draft);
        };
        const move = event => {
            if (!start || !draft || !activePageNode) return;
            const end = coords(activePageNode, event), x = Math.min(start.x, end.x), y = Math.min(start.y, end.y);
            if (!draft.isConnected) activePageNode.append(draft);
            Object.assign(draft.style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${Math.abs(end.x - start.x) * 100}%`, height: `${Math.abs(end.y - start.y) * 100}%` });
        };
        const up = event => {
            if (!start || !activePageNode) return;
            const node = activePageNode;
            const selectedPage = Number(node.dataset.pageNumber) || targetPage;
            const end = coords(node, event), box = { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), w: Math.abs(end.x - start.x), h: Math.abs(end.y - start.y), unit: 'normalized', origin: 'top-left' };
            cancel();
            if (box.w < .005 || box.h < .005) return;
            selectionCleanup?.(); selectionCleanup = null;
            drawSourceBox(node, box);
            showSourceStatus(localText('Source area selected. Save the field to keep it.', 'Đã chọn vùng nguồn. Hãy lưu giá trị để giữ lại.'));
            onSelect?.(box, selectedPage);
        };
        const keydown = event => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            clearSourceHighlight();
        };
        pages.addEventListener('pointerdown', down);
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', cancel);
        window.addEventListener('keydown', keydown);
        selectionCleanup = () => {
            pages.classList.remove('pdf-source-selecting');
            pages.removeEventListener('pointerdown', down);
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('pointercancel', cancel);
            window.removeEventListener('keydown', keydown);
            cancel();
        };
        return true;
    }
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
    eventBus.on('pagerendered', ({ pageNumber: renderedPage }) => {
        message.hidden = true;
        if (activeHighlight && activeHighlight.page === renderedPage && (!highlighted || !highlighted.isConnected)) {
            const node = pageNodeFor(renderedPage);
            if (node) mountSourceBox(node, activeHighlight.box);
        }
    });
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
        clearSourceHighlight();
        ocrPages.clear();
        textContentPages.clear();sourceMatchCache.clear();
        const oldTask = activeTask; activeTask = null; pdfDocument = null;
        pdfViewer.setDocument(null); linkService.setDocument(null);
        pageCount.textContent = '/ 0'; message.textContent = 'Loading PDF…'; message.hidden = false;
        if (oldTask) await oldTask.destroy();
    }
    async function load(data, { title = 'PDF document', page = 1, scale = 'page-width' } = {}) {
        clearSourceHighlight();
        ocrPages.clear();
        textContentPages.clear();sourceMatchCache.clear();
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
    return { load, clear, pdfViewer, get pdfDocument() { return pdfDocument; }, goToPage, highlightSource, selectSourceArea, clearSourceHighlight, openFind, fitWidth() { fit = 'page-width'; applyFit(); }, fitPage() { fit = 'page-fit'; applyFit(); }, rotate() { clearSourceHighlight(); ocrPages.clear(); sourceMatchCache.clear(); pdfViewer.pagesRotation = (pdfViewer.pagesRotation + 90) % 360; applyFit(); } };
}
