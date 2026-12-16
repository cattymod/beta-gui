(() => {
    const customName = localStorage.getItem("cattymod:customName");

    // Don't run unless a custom name is configured.
    if (!customName) return;

    const skip = [
        'input',
        'textarea',
        'select',
        '[contenteditable=true]',
        '.blocklyEditableText',
        '.stage_stage-wrapper_eRRuk',
        '.scratch-modal-overlay',
        'script',
        'style',
        '[class^="sprite-selector-item_sprite-name"]',
        '[class*=" sprite-selector-item_sprite-name"]'
    ].join(',');

    const replace = root => {
        if (root.nodeType === 3) {
            const p = root.parentElement;

            if (!p || p.closest(skip) || p.closest('svg')) return;

            root.nodeValue = root.nodeValue.replace(
                /CattyMod/gi,
                customName
            );

            return;
        }

        if (root.nodeType !== 1 && root.nodeType !== 9) return;
        if (root.nodeType === 1 && root.matches(skip)) return;

        const walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_TEXT
        );

        const nodes = [];

        while (walker.nextNode()) {
            nodes.push(walker.currentNode);
        }

        for (const node of nodes) {
            const p = node.parentElement;

            if (p && !p.closest(skip) && !p.closest('svg')) {
                node.nodeValue = node.nodeValue.replace(
                    /CattyMod/gi,
                    customName
                );
            }
        }
    };

    replace(document.body);

    new MutationObserver(mutations => {
        mutations.forEach(mutation => {
            mutation.addedNodes.forEach(replace);
        });
    }).observe(document.body, {
        childList: true,
        subtree: true
    });
})();
