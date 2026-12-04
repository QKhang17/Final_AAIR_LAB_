(() => {
    const emptyState = document.getElementById('researchEmptyState');
    const library = document.getElementById('publicationLibrary');
    const publicationList = document.getElementById('publicationList');
    const yearFilter = document.getElementById('publicationYearFilter');
    const benchmarkGrid = document.getElementById('benchmarkGrid');

    if (!emptyState || !library || !publicationList || !yearFilter || !benchmarkGrid) return;

    // Verified entries can be provided by a future build step without changing the markup.
    const publications = Array.isArray(window.AAIR_PUBLICATIONS) ? window.AAIR_PUBLICATIONS : [];
    const benchmarks = [
        {
            name: 'VN-CorpBench',
            description: 'An empirical corpus for evaluating document AI robustness and evidence-grounded workflows.',
            meta: 'Empirical corpus'
        },
        {
            name: 'FinIE-LLM',
            description: 'A financial information extraction benchmark for testing model quality on corporate disclosures.',
            meta: 'Financial IE benchmark'
        }
    ];

    const createText = (tagName, className, text) => {
        const element = document.createElement(tagName);
        element.className = className;
        element.textContent = text;
        return element;
    };

    const createLink = (label, url, title) => {
        if (!url) return null;
        const link = document.createElement('a');
        link.className = 'publication-action';
        link.href = url;
        link.textContent = label;
        link.target = '_blank';
        link.rel = 'noreferrer noopener';
        link.setAttribute('aria-label', `${title} — ${label}`);
        return link;
    };

    const createPublicationCard = publication => {
        const card = document.createElement('article');
        card.className = 'publication-card';
        card.dataset.year = String(publication.year || '');

        card.appendChild(createText('div', 'publication-year', String(publication.year || '—')));

        const body = document.createElement('div');
        body.appendChild(createText('h3', '', publication.title || 'Untitled publication'));
        body.appendChild(createText('p', 'publication-authors', publication.authors || 'AAIR Lab'));
        body.appendChild(createText('p', 'publication-venue', publication.venue || 'Verified research record'));
        card.appendChild(body);

        const actions = document.createElement('div');
        actions.className = 'publication-actions';
        [['PDF', publication.pdf], ['DOI', publication.doi], ['Code', publication.code]].forEach(([label, url]) => {
            const link = createLink(label, url, publication.title || 'Publication');
            if (link) actions.appendChild(link);
        });
        if (actions.childElementCount) card.appendChild(actions);

        return card;
    };

    const renderPublications = selectedYear => {
        publicationList.replaceChildren();
        publications
            .filter(publication => selectedYear === 'all' || String(publication.year) === selectedYear)
            .forEach(publication => publicationList.appendChild(createPublicationCard(publication)));
    };

    const setupPublicationLibrary = () => {
        emptyState.hidden = publications.length > 0;
        library.hidden = publications.length === 0;
        if (!publications.length) return;

        const years = [...new Set(publications.map(publication => String(publication.year)).filter(Boolean))]
            .sort((a, b) => Number(b) - Number(a));
        yearFilter.replaceChildren();
        const allYears = document.createElement('option');
        allYears.value = 'all';
        allYears.textContent = 'All years';
        yearFilter.appendChild(allYears);
        years.forEach(year => {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            yearFilter.appendChild(option);
        });
        yearFilter.addEventListener('change', () => renderPublications(yearFilter.value));
        renderPublications('all');
    };

    const renderBenchmarks = () => {
        benchmarkGrid.replaceChildren();
        benchmarks.forEach(benchmark => {
            const card = document.createElement('article');
            card.className = 'research-benchmark-card';
            card.appendChild(createText('h3', '', benchmark.name));
            card.appendChild(createText('p', '', benchmark.description));
            card.appendChild(createText('span', 'research-benchmark-card__meta', benchmark.meta));
            benchmarkGrid.appendChild(card);
        });
    };

    setupPublicationLibrary();
    renderBenchmarks();
})();
