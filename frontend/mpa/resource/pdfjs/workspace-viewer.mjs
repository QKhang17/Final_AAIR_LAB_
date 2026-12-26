import * as pdfjsLib from './pdf.min.mjs';
import { normalizeBbox, findTextBbox } from './source-geometry.mjs';
import { findOcrBbox } from './source-ocr.mjs';
import { rotateBox, detectFinancialUnit, financialNumber, malformedAmount, amountInVnd, compareFinancialValues } from './source-evidence.mjs';
import { textWords, ocrWords, readAmountTable, findAmount, amountInRegion, brokenTotals } from './source-amounts.mjs';
import { prepareOcrPixels, flattenOcrPage, detectSkew, removeTableLines, pageBoxFromDeskewed } from './ocr-image.mjs';
import { selectedTextWords, suspiciousWords, ocrWordsInRegion, ocrRows, repairOcrAmount } from './source-text.mjs';

// The bundled viewer components use this library instance. All assets stay on this origin.
globalThis.pdfjsLib = pdfjsLib;
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.min.mjs', import.meta.url).href;
const { EventBus, PDFLinkService, PDFFindController, PDFViewer } = await import('./pdf_viewer.mjs');
const applications = new WeakMap();
const wasmUrl = new URL('./wasm/', import.meta.url).href.replace(/\/?$/, '/');
const loadingTask = data => pdfjsLib.getDocument({ data, isEvalSupported: false, wasmUrl });
const OCR_TIMEOUT = 120000;
let ocrWorkerPromise, ocrQueue = Promise.resolve();
function withOcrTimeout(promise) {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('OCR timed out')), OCR_TIMEOUT); })])
        .finally(() => clearTimeout(timer));
}
// Drop a worker that crashed or hangs, so the next request starts a fresh one.
function resetOcrWorker() {
    const broken = ocrWorkerPromise; ocrWorkerPromise = null;
    broken?.then(worker => worker.terminate()).catch(() => {});
}
async function ocrWorker() {
    if (!ocrWorkerPromise) ocrWorkerPromise = (async () => {
        if (!globalThis.Tesseract) {
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = '/resource/ocr/tesseract.min.js';
                script.onload = resolve;
                script.onerror = () => { script.remove(); reject(new Error('OCR assets could not be loaded')); };
                document.head.append(script);
            });
        }
        return globalThis.Tesseract.createWorker(['vie', 'eng'], 1, {
            workerPath: '/resource/ocr/worker.min.js',
            corePath: '/resource/ocr/core',
            langPath: '/resource/ocr/lang',
            workerBlobURL: false,
        });
    })().catch(error => { ocrWorkerPromise = null; throw error; });
    return ocrWorkerPromise;
}
// Tesseract parameters are shared by the worker. Serialize jobs so a page scan
// cannot change the segmentation mode while a selected line is being read.
function recognizeCanvas(canvas, mode = '3', tsv = false, isCurrent = () => true) {
    const job = ocrQueue.catch(() => {}).then(async () => {
        if (!isCurrent()) throw new Error('OCR cancelled');
        try {
            return await withOcrTimeout((async () => {
                const worker = await ocrWorker();
                await worker.setParameters({ tessedit_pageseg_mode: mode });
                return (await worker.recognize(canvas, {}, { text: true, tsv })).data;
            })());
        } catch (error) { resetOcrWorker(); throw error; }
    });
    ocrQueue = job;
    return job;
}
function putGray(context, gray, width, height, x = 0, y = 0) {
    const image = context.createImageData(width, height);
    for (let i = 0; i < gray.length; i++) { image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = gray[i]; image.data[i * 4 + 3] = 255; }
    context.putImageData(image, x, y);
}
const redChannel = pixels => { const gray = new Uint8Array(pixels.length / 4); for (let i = 0; i < gray.length; i++) gray[i] = pixels[i * 4]; return gray; };
// Clean a full scanned page in place: lighting, tilt, then table borders.
// Returns the corrected tilt, needed to map OCR boxes back onto the scan.
function prepareScannedPage(canvas, dpi) {
    const { width, height } = canvas, context = canvas.getContext('2d', { willReadFrequently: true });
    let gray = flattenOcrPage(context.getImageData(0, 0, width, height).data, width, height);
    const angle = detectSkew(gray, width, height);
    if (Math.abs(angle) >= .2) {
        const tilted = document.createElement('canvas'); tilted.width = width; tilted.height = height;
        putGray(tilted.getContext('2d'), gray, width, height);
        context.save(); context.setTransform(1, 0, 0, 1, 0, 0); context.fillStyle = '#fff'; context.fillRect(0, 0, width, height);
        context.translate(width / 2, height / 2); context.rotate(-angle * Math.PI / 180); context.drawImage(tilted, -width / 2, -height / 2);
        context.restore(); tilted.width = tilted.height = 0;
        gray = redChannel(context.getImageData(0, 0, width, height).data);
    }
    removeTableLines(gray, width, height, dpi);
    putGray(context, gray, width, height);
    return Math.abs(angle) >= .2 ? angle : 0;
}
async function recognizeSelectedRegion(canvas) {
    const context=canvas.getContext('2d'), pixels=context.getImageData(0,0,canvas.width,canvas.height);
    const bounds=canvas.sourceSelection||{x:0,y:0,w:canvas.width,h:canvas.height};
    const mode=canvas.sourceSelection?'6':canvas.width/Math.max(1,canvas.height)>=3?'7':'6';
    const candidates=[];
    for(const binary of [false,true]) {
        const prepared=document.createElement('canvas'),pad=12;
        prepared.width=canvas.width+pad*2;prepared.height=canvas.height+pad*2;
        try {
            const ctx=prepared.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,prepared.width,prepared.height);
            const gray=redChannel(prepareOcrPixels(pixels.data,canvas.width,canvas.height,binary));
            removeTableLines(gray,canvas.width,canvas.height,canvas.sourceDpi||300);
            putGray(ctx,gray,canvas.width,canvas.height,pad,pad);
            const result=await recognizeCanvas(prepared,mode,true);
            const words=ocrWordsInRegion(result.tsv,{...bounds,x:bounds.x+pad,y:bounds.y+pad}).map(word=>{
                const repaired=repairOcrAmount(word.text);
                return repaired===word.text?word:{...word,text:repaired,repaired:true};
            });
            const text=words.map(word=>word.text).join(' ');
            const accents=(text.normalize('NFD').match(/[\u0300-\u036f]/g)||[]).length;
            const confidence=words.length?words.reduce((sum,word)=>sum+word.confidence,0)/words.length:0;
            if(text)candidates.push({text,confidence,words,score:confidence+Math.min(6,accents*.5)});
        } finally {prepared.width=0;prepared.height=0;}
    }
    return candidates.sort((a,b)=>b.score-a.score)[0]||{text:'',confidence:0,words:[]};
}
const overlaps = (cell, box) => {
    const w = Math.min(cell.x + cell.w, box.x + box.w) - Math.max(cell.x, box.x), h = Math.min(cell.y + cell.h, box.y + box.h) - Math.max(cell.y, box.y);
    return w > cell.w * .5 && h > cell.h * .5;
};
const isAmount = value => Boolean(financialNumber(value)) || malformedAmount(value);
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
    const zoomOut = button('Zoom out', '−'), zoomIn = button('Zoom in', '+'), findButton = button('Find in PDF', 'Find'), textButton = button('Read page text (OCR)', 'OCR');
    const zoomValue = element('output', 'pdf-zoom', '100%'); zoomValue.setAttribute('aria-label', 'PDF zoom');
    toolbar.append(previous, pageNumber, pageCount, next, element('span', 'pdf-toolbar-spacer'), zoomOut, zoomValue, zoomIn, textButton, findButton);
    const findRow = element('div', 'pdf-find'); findRow.hidden = true;
    const findInput = element('input'); findInput.type = 'search'; findInput.placeholder = 'Find in document…'; findInput.setAttribute('aria-label', 'Find text in PDF');
    const findStatus = element('span', 'pdf-find-status'); findStatus.setAttribute('aria-live', 'polite');
    const findNext = button('Next match', 'Next'), closeFind = button('Close PDF search', '×');
    findRow.append(findInput, findStatus, findNext, closeFind);
    const container = element('div', 'pdf-viewport'); container.tabIndex = 0; container.setAttribute('role', 'region'); container.setAttribute('aria-label', 'PDF pages');
    const pages = element('div', 'pdfViewer'); container.append(pages);
    const message = element('p', 'pdf-message', 'Loading PDF…'); message.setAttribute('role', 'status');
    const sourceStatus = element('p', 'pdf-source-status'); sourceStatus.setAttribute('role', 'status'); sourceStatus.hidden = true;
    const textPanel = element('section', 'pdf-text-panel'); textPanel.hidden = true; textPanel.setAttribute('aria-label', 'Page text');
    const textHeader = element('header'), textStatus = element('p'), textCopy = button('Copy'), textClose = button('Close', '×');
    textStatus.setAttribute('role', 'status'); textHeader.append(textStatus, textCopy, textClose);
    const textBody = element('div', 'pdf-text-body'); textBody.tabIndex = 0; textPanel.append(textHeader, textBody);
    root.append(toolbar, findRow, container, message, sourceStatus, textPanel);
    await stylesReady;

    const eventBus = new EventBus();
    const linkService = new PDFLinkService({ eventBus, externalLinkTarget: 2, externalLinkRel: 'noopener noreferrer nofollow' });
    const findController = new PDFFindController({ eventBus, linkService });
    const pdfViewer = new PDFViewer({ container, viewer: pages, eventBus, linkService, findController, textLayerMode: 1, removePageBorders: true });
    linkService.setViewer(pdfViewer);
    let activeTask = null, pdfDocument = null, generation = 0, requestedPage = 1, fit = 'page-width', highlightRequest = 0, highlighted = null, activeHighlight = null, selectionCleanup = null, resizeCleanup = null, evidenceSearch = 0;
    const toView = box => rotateBox(box, pdfViewer.pagesRotation);
    const toStored = box => ({ ...rotateBox(box, -pdfViewer.pagesRotation), unit: 'normalized', origin: 'top-left' });
    let textSelectionHandler = null;
    root.addEventListener('pointerup', () => {
        if (!textSelectionHandler) return;
        // The text layer lives in this shadow root; wait for the browser to finish its selection.
        setTimeout(() => {
            const selection = root.getSelection?.() || document.getSelection();
            const value = selection?.toString().trim();
            if (!value || !selection.rangeCount || value.length > 20000) return;
            const anchor = selection.anchorNode?.nodeType === Node.TEXT_NODE
                ? selection.anchorNode.parentElement : selection.anchorNode;
            if (!anchor?.closest?.('.textLayer')) return;
            const pageNode = anchor.closest('.page[data-page-number]');
            const focus = selection.focusNode?.nodeType === Node.TEXT_NODE ? selection.focusNode.parentElement : selection.focusNode;
            if(focus?.closest?.('.page[data-page-number]')!==pageNode){showSourceStatus(localText('Select text on one page at a time.','Hãy chọn chữ trên từng trang.'));return;}
            const page = Number(pageNode?.dataset.pageNumber);
            const bounds = selection.getRangeAt(0).getBoundingClientRect();
            const parent = pageNode?.getBoundingClientRect();
            if (!Number.isInteger(page) || !parent || !bounds.width || !bounds.height) return;
            const bbox = {
                x: Math.max(0, Math.min(1, (bounds.left - parent.left) / parent.width)),
                y: Math.max(0, Math.min(1, (bounds.top - parent.top) / parent.height)),
                width: Math.max(0, Math.min(1, bounds.width / parent.width)),
                height: Math.max(0, Math.min(1, bounds.height / parent.height)),
                unit: 'normalized', origin: 'top-left',
            };
            textSelectionHandler({ value, page, bbox: toStored({x:bbox.x,y:bbox.y,w:bbox.width,h:bbox.height}) });
        }, 0);
    });
    const ocrPages = new Map();
    const textContentPages = new Map(), amountTables = new Map();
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
        evidenceSearch++;
        resizeCleanup?.(); resizeCleanup = null;
        activeHighlight = null;
        highlighted?.remove(); highlighted = null;
        selectionCleanup?.(); selectionCleanup = null;
        showSourceStatus('');
    }
    function mountSourceBox(pageNode, box, state) {
        highlighted?.remove();
        highlighted = element('div', 'pdf-source-highlight');
        // Green: the cell holds the value. Red: the cell shows another value.
        if (state) highlighted.dataset.state = state;
        const x = Math.max(0, box.x - .004), y = Math.max(0, box.y - .006);
        highlighted.style.left = `${x * 100}%`;
        highlighted.style.top = `${y * 100}%`;
        highlighted.style.width = `${(Math.min(1, box.x + box.w + .004) - x) * 100}%`;
        highlighted.style.height = `${(Math.min(1, box.y + box.h + .006) - y) * 100}%`;
        pageNode.append(highlighted);
    }
    function drawSourceBox(pageNode, box, state) {
        const page = Number(pageNode.dataset.pageNumber) || requestedPage;
        activeHighlight = { page, box, state };
        mountSourceBox(pageNode, box, state);
        container.scrollTop = Math.max(0, pageNode.offsetTop + (box.y + box.h / 2) * pageNode.clientHeight - container.clientHeight / 2);
    }
    function enableResize(pageNode, initial, onSelect) {
        resizeCleanup?.();
        if (!highlighted) return;
        let box = { ...initial }, drag = null;
        const overlay = highlighted;
        overlay.classList.add('pdf-source-highlight--editable');
        for (const corner of ['nw','ne','sw','se']) {
            const handle = element('span', `pdf-source-handle pdf-source-handle--${corner}`);
            handle.dataset.corner = corner; overlay.append(handle);
        }
        const paint = () => Object.assign(overlay.style, {left:`${box.x*100}%`,top:`${box.y*100}%`,width:`${box.w*100}%`,height:`${box.h*100}%`});
        const down = event => {
            if (event.button !== 0) return;
            event.preventDefault(); event.stopPropagation();
            drag = { x:event.clientX, y:event.clientY, box:{...box}, corner:event.target.dataset.corner || 'move' };
        };
        const move = event => {
            if (!drag) return;
            const rect = pageNode.getBoundingClientRect(), dx=(event.clientX-drag.x)/Math.max(1,rect.width), dy=(event.clientY-drag.y)/Math.max(1,rect.height);
            const b=drag.box, clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
            if (drag.corner==='move') box={...b,x:clamp(b.x+dx,0,1-b.w),y:clamp(b.y+dy,0,1-b.h)};
            else {
                let l=b.x,r=b.x+b.w,t=b.y,bottom=b.y+b.h;
                if(drag.corner.includes('w'))l=clamp(l+dx,0,r-.005); else r=clamp(r+dx,l+.005,1);
                if(drag.corner.includes('n'))t=clamp(t+dy,0,bottom-.005); else bottom=clamp(bottom+dy,t+.005,1);
                box={x:l,y:t,w:r-l,h:bottom-t};
            }
            paint();
        };
        const up = () => { if(!drag)return; drag=null; activeHighlight={page:Number(pageNode.dataset.pageNumber),box}; onSelect?.(toStored(box),Number(pageNode.dataset.pageNumber)); };
        overlay.addEventListener('pointerdown',down); window.addEventListener('pointermove',move); window.addEventListener('pointerup',up);
        resizeCleanup=()=>{overlay.removeEventListener('pointerdown',down);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);drag=null;};
    }
    async function textContentForPage(pdfPage, pageNumber) {
        if (!textContentPages.has(pageNumber)) textContentPages.set(pageNumber, pdfPage.getTextContent().catch(error => { textContentPages.delete(pageNumber); throw error; }));
        return textContentPages.get(pageNumber);
    }
    async function scanPage(pdfPage, pageNumber) {
        const rotation = (pdfPage.rotate + pdfViewer.pagesRotation) % 360, version = generation;
        const cacheKey = `${pageNumber}:${rotation}`;
        if (!ocrPages.has(cacheKey)) ocrPages.set(cacheKey, (async () => {
            // Vietnamese marks need about 300 DPI; cap very large pages.
            const size = pdfPage.getViewport({ scale: 1, rotation });
            const scale = Math.min(300 / 72, 6000 / Math.max(size.width, size.height), Math.sqrt(12000000 / (size.width * size.height)));
            const viewport = pdfPage.getViewport({ scale, rotation });
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
            try {
                await pdfPage.render({ canvasContext: canvas.getContext('2d', { willReadFrequently: true }), viewport }).promise;
                const width = canvas.width, height = canvas.height, angle = prepareScannedPage(canvas, scale * 72);
                const result = await recognizeCanvas(canvas, '3', true, () => version === generation);
                return { tsv: result.tsv, width, height, toPage: box => pageBoxFromDeskewed(box, angle, width, height) };
            } finally { canvas.width = 0; canvas.height = 0; }
        })().catch(error => { ocrPages.delete(cacheKey); throw error; }));
        return ocrPages.get(cacheKey);
    }
    async function locateSourceBox(pageNumber, { bbox = null, value = '', sourceLabel = '', labels = [], version } = {}) {
        const pdfPage = await pdfDocument.getPage(pageNumber);
        if (version !== highlightRequest) return { cancelled: true, box: null };
        const rotation = (pdfPage.rotate + pdfViewer.pagesRotation) % 360;
        const viewport = pdfPage.getViewport({ scale: 1, rotation });
        const searchKey = JSON.stringify([pageNumber, rotation, String(value || '').trim(), String(sourceLabel || '').trim()]);
        let box = normalizeBbox(bbox, { width: viewport.width, height: viewport.height });
        if(box) box=toView(box);
        const savedBox = Boolean(box);
        if (!box) box = sourceMatchCache.get(searchKey) || null;
        if (savedBox && isAmount(value)) {
            // A saved box can be on the wrong cell, so compare it with the page.
            showSourceStatus(localText('Checking the marked cell…', 'Đang kiểm tra ô đã khoanh…'));
            const found = await locateAmount({ page: pageNumber, value, labels: [sourceLabel, ...labels], otherPages: false });
            if (version !== highlightRequest) return { cancelled: true, box: null };
            const inBox = item => { const cell = item.bbox && toView(item.bbox); return cell && overlaps(cell, box); };
            if (found.status === 'match' || found.status === 'ambiguous') {
                if (found.matches.some(item => inBox(item) && item.period !== 'prior')) return { cancelled: false, box, state: 'match', message: localText('Value matches the PDF.', 'Giá trị khớp với PDF.') };
                if (found.status === 'match') return { cancelled: false, box: toView(found.bbox), state: 'match', message: found.message };
            }
            const target = found.expected || (found.bbox && found.status !== 'ambiguous' ? found : null);
            if (target?.bbox) return { cancelled: false, box: toView(target.bbox), state: 'warning', message: found.message };
            return { cancelled: false, box, message: localText('Saved area. The value could not be checked automatically; compare it with the image.', 'Vùng đã lưu. Không tự kiểm tra được giá trị, hãy đối chiếu với ảnh.') };
        }
        if (!box && isAmount(value)) {
            showSourceStatus(localText('Looking for the value on this page…', 'Đang tìm giá trị trên trang…'));
            const found = await locateAmount({ page: pageNumber, value, labels: [sourceLabel, ...labels] });
            if (version !== highlightRequest) return { cancelled: true, box: null };
            if (!found.bbox || found.status === 'ambiguous') return { cancelled: false, box: null, message: found.message };
            const target = found.expected?.bbox ? found.expected : found;
            return { cancelled: false, box: toView(target.bbox), page: found.page, message: found.message, state: found.status === 'match' ? 'match' : 'warning' };
        }
        if (!box) {
            const text = await textContentForPage(pdfPage, pageNumber);
            if (version !== highlightRequest) return { cancelled: true, box: null };
            for (const query of [value, sourceLabel]) {
                box = findTextBbox(text.items, query, viewport, pdfjsLib.Util.transform);
                if (box) break;
            }
        }
        if (!box && (value || sourceLabel)) {
            showSourceStatus(localText('Scanning this PDF page for the value…', 'Đang nhận dạng giá trị trên trang PDF…'));
            const scanned = await scanPage(pdfPage, pageNumber);
            if (version !== highlightRequest) return { cancelled: true, box: null };
            for (const query of [value, sourceLabel]) {
                box = scanned.toPage(findOcrBbox(scanned.tsv, query, scanned));
                if (box) break;
            }
        }
        if (box && !savedBox) sourceMatchCache.set(searchKey, box);
        return { cancelled: false, box };
    }
    async function highlightSource({ page, bbox, value, sourceLabel, labels } = {}) {
        clearSourceHighlight();
        if (!pdfDocument || !Number.isInteger(Number(page)) || Number(page) < 1 || Number(page) > pdfDocument.numPages) return false;
        const version = highlightRequest;
        let pageNumber = Number(page), foundMessage = '', state;
        goToPage(pageNumber);
        let box = null;
        try {
            const located = await locateSourceBox(pageNumber, { bbox, value, sourceLabel, labels, version });
            if (located.cancelled) return false;
            foundMessage = located.message || '';
            box = located.box; state = located.state;
            if (located.page && located.page !== pageNumber) { pageNumber = located.page; goToPage(pageNumber); }
        } catch (error) {
            if (version !== highlightRequest) return false;
            console.error('PDF source OCR failed', error);
            showSourceStatus(localText('Could not scan this PDF page. Try again or mark the source area.', 'Không thể nhận dạng trang PDF. Hãy thử lại hoặc đánh dấu vùng nguồn.'));
            return false;
        }
        const pageNode = await waitForPage(pageNumber, version);
        if (!pageNode || version !== highlightRequest) return false;
        if (!box) {
            showSourceStatus(foundMessage || localText('No exact source area is recorded or searchable on this page.', 'Trang này chưa có tọa độ vùng nguồn và không tìm được chữ trong PDF.'));
            return false;
        }
        drawSourceBox(pageNode, box, state);
        showSourceStatus(foundMessage || localText('Source location highlighted', 'Đã khoanh vùng nguồn dữ liệu'));
        return true;
    }
    async function selectSourceArea(page, onSelect, { value = '', sourceLabel = '', labels = [], autoDetect = false, onCandidates } = {}) {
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
                const found = isAmount(value) ? await locateAmount({ page: targetPage, value, labels: [sourceLabel, ...labels], otherPages: false }) : null;
                const matches = !found ? await findSourceCandidates({ page: targetPage, value, sourceLabel })
                    : found.status === 'match' ? [found] : [...(found.expected ? [found.expected] : []), ...found.matches].map(match => ({ ...match, page: targetPage }));
                if (version !== highlightRequest) return false;
                // Never auto-mark a cell that disagrees with the value.
                if (matches.length > 1 || (found && found.status !== 'match' && matches.length)) {
                    showSourceStatus(found?.message || localText('Multiple matching values. Choose the correct location in the editor.', 'Có nhiều giá trị trùng. Hãy chọn vị trí đúng trong cửa sổ chỉnh sửa.'));
                    onCandidates?.(matches);
                    return false;
                }
                if (matches.length === 1) {
                    const pdfPage = await pdfDocument.getPage(targetPage);
                    const viewport = pdfPage.getViewport({ scale: 1, rotation: (pdfPage.rotate + pdfViewer.pagesRotation) % 360 });
                    autoBox = toView(normalizeBbox(matches[0].bbox, viewport));
                }
            } catch (error) {
                if (version !== highlightRequest) return false;
                console.error('PDF source auto-mark failed', error);
            }
        }
        const pageNode = pageNodeFor(targetPage) || initialPageNode;
        if (autoBox) {
            drawSourceBox(pageNode, autoBox);
            onSelect?.(toStored(autoBox), targetPage);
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
            onSelect?.(toStored(box), selectedPage);
            enableResize(node,box,onSelect);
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
        if(autoBox) enableResize(pageNode,autoBox,onSelect);
        return true;
    }
    async function adjustSourceArea(page, bbox, onSelect) {
        clearSourceHighlight();
        if(!pdfDocument)return false;
        const version=highlightRequest, pdfPage=await pdfDocument.getPage(page);
        const viewport=pdfPage.getViewport({scale:1,rotation:(pdfPage.rotate+pdfViewer.pagesRotation)%360});
        const box=toView(normalizeBbox(bbox,viewport));
        if(!box||version!==highlightRequest)return false;
        goToPage(page);
        const node=await waitForPage(page,version);
        if(!node||version!==highlightRequest)return false;
        drawSourceBox(node,box);enableResize(node,box,onSelect);return true;
    }
    async function renderSourceRegion(page, bbox, dpi = 300, contextPoints = 0) {
        if (!pdfDocument) return null;
        const version=generation, pdfPage=await pdfDocument.getPage(page);
        const rotation=(pdfPage.rotate+pdfViewer.pagesRotation)%360;
        const viewport=pdfPage.getViewport({scale:1,rotation});
        const normalized=normalizeBbox(bbox,viewport), box=normalized&&toView(normalized);
        if (!box) return null;
        const width=box.w*viewport.width,height=box.h*viewport.height;
        const scale=Math.min(dpi/72, 6000/Math.max(width,height,1), Math.sqrt(12000000/Math.max(1,width*height)));
        const large=pdfPage.getViewport({scale,rotation});
        const padding=contextPoints*scale;
        const left=Math.max(0,Math.floor(box.x*large.width-padding)),top=Math.max(0,Math.floor(box.y*large.height-padding));
        const right=Math.min(large.width,Math.ceil((box.x+box.w)*large.width+padding));
        const bottom=Math.min(large.height,Math.ceil((box.y+box.h)*large.height+padding));
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.ceil(right-left));canvas.height=Math.max(1,Math.ceil(bottom-top));
        canvas.sourceDpi=scale*72;
        if(contextPoints)canvas.sourceSelection={x:box.x*large.width-left,y:box.y*large.height-top,w:box.w*large.width,h:box.h*large.height};
        try {
            await pdfPage.render({canvasContext:canvas.getContext('2d'),viewport:large,transform:[1,0,0,1,-left,-top]}).promise;
            if(version!==generation){canvas.width=canvas.height=0;return null;}
            return canvas;
        } catch(error) {canvas.width=canvas.height=0;throw error;}
    }
    async function readSourceEvidence(page, bbox, { forceOcr = false } = {}) {
        if(!pdfDocument)return {text:'',method:'unavailable',words:[]};
        const version=generation,pdfPage=await pdfDocument.getPage(page);
        const viewport=pdfPage.getViewport({scale:1,rotation:(pdfPage.rotate+pdfViewer.pagesRotation)%360});
        const normalized=normalizeBbox(bbox,viewport),box=normalized&&toView(normalized);
        if(!box)return {text:'',method:'unavailable',words:[]};
        let words=[];
        try {
            const content=await textContentForPage(pdfPage,page);
            words=selectedTextWords(content.items,viewport,box,pdfjsLib.Util.transform);
        } catch { /* Image-only PDFs can still be read with OCR. */ }
        const text=words.join(' ').trim(), assessed=suspiciousWords(text);
        if(text&&!forceOcr&&!assessed.some(word=>word.suspicious))
            return {text,method:'text',words:assessed};
        // Read a small context around the selection so partially clipped adjacent
        // lines can be excluded using the OCR word centers.
        const canvas=await renderSourceRegion(page,bbox,300,8);
        if(!canvas)return {text:'',method:'unavailable',words:[]};
        try {
            const result=await recognizeSelectedRegion(canvas);
            if(version!==generation)return {text:'',method:'unavailable',words:[]};
            const flags=suspiciousWords(result.text);
            const ocrWords=result.words.map((word,index)=>({...word,suspicious:word.repaired||word.confidence<80||flags[index]?.suspicious||suspiciousWords(word.text).some(w=>w.suspicious)}));
            return {text:result.text,method:'ocr',confidence:result.confidence,words:ocrWords.length?ocrWords:flags};
        } catch(error) {
            if(text)return {text,method:'text',words:assessed,lowConfidence:true,ocrFailed:true};
            throw error;
        } finally {canvas.width=canvas.height=0;}
    }
    async function readSourceArea(page, bbox, options = {}) {
        return (await readSourceEvidence(page,bbox,options)).text;
    }
    async function textTable(page) {
        const key=`text:${page}:${pdfViewer.pagesRotation}`;
        if(!amountTables.has(key))amountTables.set(key,(async()=>{
            const pdfPage=await pdfDocument.getPage(page), viewport=pdfPage.getViewport({scale:1,rotation:(pdfPage.rotate+pdfViewer.pagesRotation)%360});
            const content=await textContentForPage(pdfPage,page).catch(()=>({items:[]}));
            return readAmountTable(textWords(content.items,viewport,pdfjsLib.Util.transform),viewport);
        })());
        return amountTables.get(key);
    }
    async function ocrTable(page) {
        const scanned=await scanPage(await pdfDocument.getPage(page),page);
        return {table:scanned.table||=readAmountTable(ocrWords(scanned.tsv),scanned),toPage:scanned.toPage};
    }
    // The amount in a marked region, read with its row and column.
    async function amountAt(page, bbox) {
        const documentVersion=generation, pdfPage=await pdfDocument.getPage(page);
        const region=toView(normalizeBbox(bbox,pdfPage.getViewport({scale:1,rotation:(pdfPage.rotate+pdfViewer.pagesRotation)%360})));
        if(!region)return null;
        let found=amountInRegion(await textTable(page),region);
        if(!found){const {table,toPage}=await ocrTable(page);found=amountInRegion(table,region,toPage);}
        if(!found||documentVersion!==generation)return null;
        const place=item=>({...item,page,bbox:toStored(item.bbox)});
        return {...place(found),...(found.expected&&{expected:place(found.expected),message:describeAmount({...found,status:'prior',page},page)})};
    }
    // OCR can misread one digit on a full page. Read the cell again, enlarged,
    // before reporting that the saved value is wrong.
    async function confirmOcrCell(result, page, options, table, toPage) {
        const cell=result.expected&&toPage(result.expected.bbox);
        if(!cell||!['digits','differs','prior'].includes(result.status))return result;
        const again=(await readSourceEvidence(page,toStored(cell),{forceOcr:true})).text.replace(/\s+(?=[.,)]|\d{3}\b)/g,'')
            .replace(/^[^\d(\-−]+|[^\d)]+$/g,'');
        // Offer the cell as a correction only when two readings agree.
        if(!financialNumber(again))return {...result,unconfirmed:true};
        const read=text=>text.replace(/[^\d(]/g,'');
        const amounts=table.amounts.map(amount=>amount.text===result.expected.text&&amount.row.text===result.expected.context?{...amount,text:again}:amount);
        if(read(again)===read(result.expected.text))return result;
        const second=findAmount({...table,amounts},options);
        return second.status==='match'?second:{...result,secondReading:again,unconfirmed:true};
    }
    // Locate one amount: PDF text, then OCR, then the pages around it, because
    // the model sometimes returns the printed page number.
    async function locateAmount({page,value,labels=[],unit=null,otherPages=true}={}) {
        const documentVersion=generation, options={value,labels:labels.filter(Boolean),unit}, count=pdfDocument.numPages;
        const stale=()=>documentVersion!==generation;
        const finish=(result,foundPage,toPage=box=>box)=>{
            const place=item=>item&&({...item,page:foundPage,bbox:item.bbox&&toPage(item.bbox)?toStored(toPage(item.bbox)):null});
            const located={...place(result),expected:place(result.expected),matches:result.matches.map(place)};
            return {...located,requestedPage:page,message:describeAmount(located,page)};
        };
        const fromText=findAmount(await textTable(page),options);
        if(stale()||fromText.status==='match')return finish(fromText,page);
        let best=fromText,bestMap,scanned=null;
        if(!['prior','sign','ambiguous'].includes(fromText.status)){
            scanned=await ocrTable(page);
            let fromOcr=findAmount(scanned.table,options);
            fromOcr=await confirmOcrCell(fromOcr,page,options,scanned.table,scanned.toPage);
            if(stale())return finish({status:'missing',matches:[]},page);
            if(fromOcr.status==='match'||fromText.status==='missing'){best=fromOcr;bestMap=scanned.toPage;}
        }
        if(best.status!=='missing'||!otherPages||!financialNumber(value))return finish(best,page,bestMap);
        const near=Array.from({length:count},(_,i)=>i+1).filter(p=>p!==page).sort((a,b)=>Math.abs(a-page)-Math.abs(b-page));
        const accept=result=>['match','sign'].includes(result.status)&&result.score>=.6;
        for(const p of near){const result=findAmount(await textTable(p),options);if(stale())break;if(accept(result))return finish(result,p);}
        for(const p of near.filter(p=>Math.abs(p-page)<=2)){
            if(stale())break;
            if((await textTable(p)).amounts.length>=3)continue;
            const {table,toPage}=await ocrTable(p),result=findAmount(table,options);
            if(accept(result))return finish(result,p,toPage);
        }
        return finish(best,page,bestMap);
    }
    function describeAmount(result,page) {
        const seen=result.expected?.text, moved=result.page!==page?localText(` Found on page ${result.page}, not ${page}.`,` Tìm thấy ở trang ${result.page}, không phải trang ${page}.`):'';
        const units={VND:'VND',THOUSAND:localText('thousand VND','nghìn đồng'),MILLION:localText('million VND','triệu đồng'),BILLION:localText('billion VND','tỷ đồng')};
        const messages={
            match:localText('Value matches the PDF.','Giá trị khớp với PDF.'),
            prior:localText(`This value is in the previous period column. The current period shows ${seen}.`,`Số này nằm ở cột kỳ trước. Cột kỳ này ghi ${seen}.`),
            unit:localText(`Not converted to VND. The PDF uses ${units[result.expected?.unit]}.`,`Chưa quy đổi về VND. PDF ghi theo ${units[result.expected?.unit]}.`),
            sign:localText(`The sign differs. The PDF shows ${result.text}.`,`Khác dấu âm/dương. PDF ghi ${result.text}.`),
            digits:localText(`The Definition does not match: wrong, missing or extra digits. The PDF shows ${seen} (${units[result.unit]}).`,`Definition không khớp: sai, thiếu hoặc thừa chữ số. PDF ghi ${seen} (${units[result.unit]}).`),
            differs:localText(`The Definition does not match this row. The PDF shows ${seen} (${units[result.unit]}).`,`Definition không khớp dòng này. PDF ghi ${seen} (${units[result.unit]}).`),
            ambiguous:localText('Several cells hold this value. Choose the correct one in the editor.','Nhiều ô có cùng giá trị này. Hãy chọn đúng ô trong cửa sổ chỉnh sửa.'),
            missing:localText('This value was not found in the PDF.','Không tìm thấy giá trị này trong PDF.'),
        };
        const doubt=result.secondReading?localText(` A second reading gave ${result.secondReading}. Check the image.`,` Đọc lại lần hai ra ${result.secondReading}. Hãy đối chiếu với ảnh.`):'';
        return messages[result.status]+doubt+moved;
    }
    async function findSourceCandidates({page=1,value='',sourceLabel='',labels=[],unit=null,allPages=false,onProgress}={}) {
        if(!pdfDocument)return [];
        const version=++evidenceSearch, documentVersion=generation, results=[], failedPages=[];
        let hint='';
        const first=Math.max(1,Math.min(pdfDocument.numPages,Number(page)||1));
        const pageList=allPages?[first,...Array.from({length:pdfDocument.numPages},(_,i)=>i+1).filter(p=>p!==first)]:[first];
        for(const p of pageList){
            if(version!==evidenceSearch||documentVersion!==generation)return [];
            onProgress?.(p,results.length);
            let found=[];
            try {
            const pdfPage=await pdfDocument.getPage(p), viewport=pdfPage.getViewport({scale:1,rotation:(pdfPage.rotate+pdfViewer.pagesRotation)%360});
            if(isAmount(value)){
                const options={value,labels:[sourceLabel,...labels],unit};
                found=findAmount(await textTable(p),options).matches;
                if(!found.length){const {table,toPage}=await ocrTable(p);const result=findAmount(table,options);
                    // A broken number equals no cell, so offer the cell its row points to.
                    found=(malformedAmount(value)&&result.expected?[result.expected]:result.matches).map(item=>({...item,bbox:toPage(item.bbox)})).filter(item=>item.bbox);
                    if(malformedAmount(value)&&found.length)hint=describeAmount({...result,page:p},p);
                }
            }else{
                const content=await textContentForPage(pdfPage,p).catch(()=>({items:[]}));
                let phraseBox=findTextBbox(content.items,value,viewport,pdfjsLib.Util.transform);
                if(!phraseBox){const scanned=await scanPage(pdfPage,p);phraseBox=scanned.toPage(findOcrBbox(scanned.tsv,value,scanned));}
                if(phraseBox)found=[{text:value,context:value,bbox:phraseBox,score:0,unit:unit||'VND'}];
            }
            } catch(error) {
                // One unreadable page must not hide matches on the others.
                if(version!==evidenceSearch||documentVersion!==generation)return [];
                if(pageList.length===1)throw error;
                failedPages.push(p);
                if(failedPages.length===pageList.length)throw error;
            }
            if(version!==evidenceSearch||documentVersion!==generation)return [];
            results.push(...found.map(item=>({...item,page:p,bbox:toStored(item.bbox)})));
            if(results.length>=30)break;
        }
        const ranked=results.slice(0,30).sort((a,b)=>b.score-a.score||Number(b.page===first)-Number(a.page===first)||a.page-b.page||a.bbox.y-b.bbox.y);
        ranked.failedPages=failedPages;ranked.message=hint;
        return ranked;
    }
    // All text on a page, as rows of words. Uses the PDF text when it is sound.
    async function readPageText(page) {
        const pdfPage=await pdfDocument.getPage(page);
        const content=await textContentForPage(pdfPage,page).catch(()=>({items:[]}));
        const lines=content.items.map(item=>(item.str||'')+(item.hasEOL?'\n':' ')).join('').split('\n').map(line=>line.replace(/\s+/g,' ').trim()).filter(Boolean);
        const words=lines.flatMap(line=>suspiciousWords(line)).filter(word=>/\p{L}/u.test(word.text));
        const corrupt=words.filter(word=>word.suspicious).length;
        if(lines.join('').length>=100&&corrupt<=words.length*.1)
            return {method:'text',rows:lines.map(line=>line.split(' ').map(text=>({text,gap:false,suspicious:false})))};
        const scanned=await scanPage(pdfPage,page);
        const rows=ocrRows(scanned.tsv).map(row=>{
            const flags=suspiciousWords(row.map(word=>word.text).join(' '));
            return row.map((word,index)=>{
                const text=repairOcrAmount(word.text);
                return {...word,text,suspicious:text!==word.text||word.confidence<80||(/\p{L}/u.test(text)&&Boolean(flags[index]?.suspicious))};
            });
        });
        return {method:'ocr',rows};
    }
    let pageTextRequest=0;
    async function showPageText() {
        if(!pdfDocument)return;
        const version=++pageTextRequest, documentVersion=generation, page=pdfViewer.currentPageNumber||1;
        textPanel.hidden=false;textBody.replaceChildren();textCopy.disabled=true;textCopy.textContent=localText('Copy','Sao chép');
        textCopy.setAttribute('aria-label',textCopy.textContent);textClose.setAttribute('aria-label',localText('Close','Đóng'));
        textStatus.textContent=localText(`Reading page ${page}…`,`Đang đọc trang ${page}…`);
        try {
            const {method,rows}=await readPageText(page);
            if(version!==pageTextRequest||documentVersion!==generation)return;
            const flagged=rows.flat().filter(word=>word.suspicious).length;
            textStatus.textContent=!rows.length?localText(`No text recognized on page ${page}.`,`Không nhận dạng được chữ trên trang ${page}.`)
                :method==='text'?localText(`Page ${page}: text from the PDF`,`Trang ${page}: chữ có sẵn trong PDF`)
                :localText(`Page ${page}: OCR, ${flagged} words to verify`,`Trang ${page}: OCR, ${flagged} từ cần đối chiếu`);
            for(const row of rows){
                const line=element('div','pdf-text-row');
                row.forEach((word,index)=>{
                    if(index)line.append(word.gap?'\t':' ');
                    if(!word.suspicious){line.append(word.text);return;}
                    const mark=element('mark','',word.text);
                    if(Number.isFinite(word.confidence))mark.title=localText('OCR confidence','Độ tin cậy OCR')+`: ${Math.round(word.confidence)}%`;
                    line.append(mark);
                });
                textBody.append(line);
            }
            textCopy.disabled=!rows.length;
        } catch(error) {
            if(version!==pageTextRequest||documentVersion!==generation)return;
            console.error(error);
            textStatus.textContent=localText('Could not read this page. Try again.','Không đọc được trang này. Hãy thử lại.');
        }
    }
    const closePageText=()=>{pageTextRequest++;textPanel.hidden=true;textBody.replaceChildren();};
    textButton.addEventListener('click',()=>{if(textPanel.hidden)showPageText();else closePageText();});
    textClose.addEventListener('click',()=>{closePageText();textButton.focus();});
    textCopy.addEventListener('click',async()=>{
        const text=[...textBody.children].map(line=>line.textContent).join('\n');
        try{await navigator.clipboard.writeText(text);textCopy.textContent=localText('Copied','Đã chép');}
        catch{textStatus.textContent=localText('Copy was blocked. Select the text and press Ctrl+C.','Trình duyệt chặn sao chép. Hãy bôi chọn chữ rồi nhấn Ctrl+C.');}
    });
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
            if (node) mountSourceBox(node, activeHighlight.box, activeHighlight.state);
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
        closePageText();
        clearSourceHighlight();
        ocrPages.clear();
        textContentPages.clear();amountTables.clear();sourceMatchCache.clear();
        const oldTask = activeTask; activeTask = null; pdfDocument = null;
        pdfViewer.setDocument(null); linkService.setDocument(null);
        pageCount.textContent = '/ 0'; message.textContent = 'Loading PDF…'; message.hidden = false;
        if (oldTask) await oldTask.destroy();
    }
    async function load(data, { title = 'PDF document', page = 1, scale = 'page-width' } = {}) {
        closePageText();
        clearSourceHighlight();
        ocrPages.clear();
        textContentPages.clear();amountTables.clear();sourceMatchCache.clear();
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
    return { load, clear, pdfViewer, get pdfDocument() { return pdfDocument; }, goToPage, highlightSource, selectSourceArea, adjustSourceArea, readSourceArea, readSourceEvidence, renderSourceRegion, readPageText, findSourceCandidates, locateAmount, amountAt, isAmount, malformedAmount, amountInVnd, brokenTotals, cancelEvidenceSearch() { evidenceSearch++; }, cancelSourceSelection() { if(!selectionCleanup&&!resizeCleanup)return false;clearSourceHighlight();return true; }, compareFinancialValues, clearSourceHighlight, openFind,
        setTextSelectionHandler(handler) { textSelectionHandler = typeof handler === 'function' ? handler : null; },
        fitWidth() { fit = 'page-width'; applyFit(); }, fitPage() { fit = 'page-fit'; applyFit(); }, rotate() { const saved=activeHighlight?{page:activeHighlight.page,bbox:toStored(activeHighlight.box)}:null;clearSourceHighlight();ocrPages.clear();sourceMatchCache.clear();pdfViewer.pagesRotation=(pdfViewer.pagesRotation+90)%360;applyFit();if(saved)highlightSource(saved).catch(console.error); } };
}
