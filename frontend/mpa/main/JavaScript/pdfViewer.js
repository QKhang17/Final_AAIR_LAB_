/* Render authenticated PDF bytes in the workspace; document requests stay in the page controllers. */
(() => {
    'use strict';
    if (window.AAIRPdfViewer) return;
    const hosts = new WeakMap();
    let modulePromise;
    const getModule = () => modulePromise ||= import('/resource/pdfjs/workspace-viewer.mjs').catch(error => { modulePromise = null; throw error; });
    const recordFor = host => {
        if (!host) throw new Error('PDF viewer is unavailable.');
        let record = hosts.get(host);
        if (!record) { record = { sequence: 0, application: null }; hosts.set(host, record); }
        return record;
    };
    async function bytesFrom(blob) {
        if (typeof blob?.arrayBuffer === 'function') return new Uint8Array(await blob.arrayBuffer());
        return new Uint8Array(await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('Unable to read PDF data.'));
            reader.readAsArrayBuffer(blob);
        }));
    }
    async function load(host, blob, options = {}) {
        const record = recordFor(host), sequence = ++record.sequence;
        host.setAttribute('aria-busy', 'true');
        try {
            const [module, data] = await Promise.all([getModule(), bytesFrom(blob)]);
            if (record.sequence !== sequence) return null;
            record.application = await module.mount(host);
            if (record.sequence !== sequence) return null;
            const document = await record.application.load(data, options);
            return record.sequence === sequence ? document : null;
        } finally {
            if (record.sequence === sequence) host.setAttribute('aria-busy', 'false');
        }
    }
    function clear(host) {
        if (!host) return;
        const record = recordFor(host);
        record.sequence++;
        host.setAttribute('aria-busy', 'false');
        record.application?.clear().catch(() => {});
    }
    window.AAIRPdfViewer = {
        load,
        clear,
        get: host => hosts.get(host)?.application || null,
        async openDocument(blob) {
            const [module, data] = await Promise.all([getModule(), bytesFrom(blob)]);
            return module.openDocument(data);
        },
    };
})();
