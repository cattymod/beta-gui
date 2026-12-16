let observer = null;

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
    '[class*=" sprite-selector-item_sprite-name"]',
    '[class^="description_description_"]',
    '[class*=" description_description_"]'
].join(',');

export const startCustomName = () => {
    const customName = localStorage.getItem('cattymod:customName');

    // Don't run if no custom name is configured.
    if (!customName) return () => {};

    const replace = root => {
        if (root.nodeType === 3) {
            const parent = root.parentElement;

            if (!parent || parent.closest(skip) || parent.closest('svg')) return;

            root.nodeValue = root.nodeValue.replace(/CattyMod/gi, customName);
            return;
        }

        if (root.nodeType !== 1 && root.nodeType !== 9) return;
        if (root.nodeType === 1 && root.matches(skip)) return;

        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const nodes = [];

        while (walker.nextNode()) {
            nodes.push(walker.currentNode);
        }

        for (const node of nodes) {
            const parent = node.parentElement;

            if (parent && !parent.closest(skip) && !parent.closest('svg')) {
                node.nodeValue = node.nodeValue.replace(/CattyMod/gi, customName);
            }
        }
    };

    replace(document.body);

    observer = new MutationObserver(mutations => {
        mutations.forEach(mutation => {
            mutation.addedNodes.forEach(replace);
        });
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    return () => {
        if (observer) {
            observer.disconnect();
            observer = null;
        }
    };
};
