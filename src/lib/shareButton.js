(() => {
    // Prevent duplicate installations
    if (window.__cattyShareInstalled) return;
    window.__cattyShareInstalled = true;

    const SHARE_OPTIONS = [
        {
            name: 'Scratch',
            description: 'A huge creative community where you can share projects, meet creators, and discover new ideas.',
            icon: 'https://cattymod.app/assets/scratch.svg',
            url: 'https://scratch.mit.edu'
        },
        {
            name: 'CattyMod',
            description: 'Share anything you create with CattyMod! Your home for CattyMod projects and creations.',
            icon: 'https://cattymod.app/assets/dango/publish.svg',
            url: 'https://cattymod.app/explore'
        },
        {
            name: 'TurboWarp',
            description: 'Create temporary project URLs to quickly share previews and show your projects to others.',
            icon: 'https://cattymod.app/assets/turbowarp.svg',
            url: 'https://share.turbowarp.org'
        }
    ];

    const BLUE = '#4C97FF';
    const ORANGE = '#FF8C1A';

    let button;
    let overlay;
    let observer;
    let selected = null;

    const style = document.createElement('style');
    style.textContent = `
        .catty-share-card {
            display: flex;
            align-items: center;
            gap: 14px;
            padding: 14px;
            border: 2px solid #ddd;
            border-radius: 12px;
            cursor: pointer;
            transition: transform .18s, border-color .18s, background .18s;
            text-align: left;
            background: white;
            color: #333;
            width: 100%;
            box-sizing: border-box;
        }

        .catty-share-card:hover {
            transform: translateY(-2px);
            border-color: ${BLUE};
        }

        .catty-share-card.selected {
            border-color: ${BLUE};
            background: #edf5ff;
        }

        .catty-share-card img {
            width: 42px;
            height: 42px;
            object-fit: contain;
            flex-shrink: 0;
        }

        .catty-share-card strong {
            display: block;
            margin-bottom: 4px;
        }

        .catty-share-card small {
            display: block;
            color: #666;
            line-height: 1.4;
        }

        .catty-share-action {
            border: 0;
            border-radius: 8px;
            padding: 10px 20px;
            font-weight: bold;
            cursor: pointer;
        }

        .catty-share-action:disabled {
            opacity: .45;
            cursor: not-allowed;
        }

        @media (prefers-reduced-motion: reduce) {
            .catty-share-card {
                transition: none;
            }
        }
    `;

    document.head.appendChild(style);

    function closeModal() {
        if (!overlay) return;

        overlay.remove();
        overlay = null;
        selected = null;
    }

    function openModal() {
        if (overlay) return;

        selected = null;

        overlay = document.createElement('div');

        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            zIndex: '999999',
            background: 'rgba(0,0,0,.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
        });

        const modal = document.createElement('div');

        Object.assign(modal.style, {
            width: 'min(500px, 100%)',
            maxHeight: '90vh',
            overflowY: 'auto',
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxSizing: 'border-box',
            fontFamily: 'Arial, sans-serif',
            boxShadow: '0 12px 50px rgba(0,0,0,.25)'
        });

        const header = document.createElement('div');

        header.style.cssText =
            'display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;';

        const title = document.createElement('h2');
        title.textContent = 'Share your project';
        title.style.cssText = 'margin:0;font-size:22px;color:#222;';

        const close = document.createElement('button');
        close.textContent = '×';
        close.setAttribute('aria-label', 'Close');

        close.style.cssText =
            'border:0;background:transparent;font-size:28px;cursor:pointer;color:#555;';

        close.onclick = closeModal;

        header.append(title, close);

        const description = document.createElement('p');
        description.textContent = 'Choose where you want to share:';
        description.style.cssText = 'color:#666;margin:0 0 16px;';

        const cards = document.createElement('div');
        cards.style.cssText = 'display:grid;gap:10px;';

        const ok = document.createElement('button');
        ok.className = 'catty-share-action';
        ok.textContent = 'OK';
        ok.disabled = true;
        ok.style.cssText = `background:${BLUE};color:white;`;

        SHARE_OPTIONS.forEach(option => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'catty-share-card';

            const img = document.createElement('img');
            img.src = option.icon;
            img.alt = '';

            const text = document.createElement('div');

            const name = document.createElement('strong');
            name.textContent = option.name;

            const detail = document.createElement('small');
            detail.textContent = option.description;

            text.append(name, detail);
            card.append(img, text);

            card.onclick = () => {
                if (selected === option) {
                    selected = null;
                } else {
                    selected = option;
                }

                cards.querySelectorAll('.catty-share-card').forEach(item => {
                    item.classList.toggle(
                        'selected',
                        item === card && selected === option
                    );
                });

                ok.disabled = !selected;
            };

            cards.appendChild(card);
        });

        const actions = document.createElement('div');

        actions.style.cssText =
            'display:flex;justify-content:flex-end;gap:10px;margin-top:22px;';

        const cancel = document.createElement('button');
        cancel.className = 'catty-share-action';
        cancel.textContent = 'Cancel';
        cancel.style.cssText = 'background:#eee;color:#333;';
        cancel.onclick = closeModal;

        ok.onclick = () => {
            if (!selected) return;

            window.open(selected.url, '_blank', 'noopener,noreferrer');
            closeModal();
        };

        actions.append(cancel, ok);
        modal.append(header, description, cards, actions);
        overlay.appendChild(modal);

        overlay.addEventListener('click', event => {
            if (event.target === overlay) closeModal();
        });

        overlay.addEventListener('keydown', event => {
            if (event.key === 'Escape') closeModal();
        });

        document.body.appendChild(overlay);
        close.focus();
    }

    function removeButton() {
        button?.remove();
        button = null;
    }

    function checkEditor() {
        const isEditor =
            location.pathname === '/editor' ||
            location.pathname === '/editor/';

        const communityEnabled =
            localStorage.getItem('cattymod:communityEnabled') !== 'false';

        if (!isEditor || !communityEnabled) {
            removeButton();
            closeModal();
            return;
        }

        if (button?.isConnected) return;

        const target = document.querySelector(
            '.menu-bar_menu-bar-item_oLDa-:has(span.community-button_community-button_2Lo_g)'
        );

        if (!target) return;

        button = document.createElement('button');
        button.textContent = 'Share';

        Object.assign(button.style, {
            background: ORANGE,
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            padding: '7px 12px',
            marginRight: '6px',
            fontWeight: 'bold',
            cursor: 'pointer',
            fontSize: '13px'
        });

        button.addEventListener('click', openModal);

        target.parentElement.insertBefore(button, target);
    }

    // Watch for editor changes
    observer = new MutationObserver(checkEditor);

    observer.observe(document.documentElement, {
        childList: true,
        subtree: true
    });

    // Detect navigation changes
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = function (...args) {
        const result = originalPushState.apply(this, args);
        checkEditor();
        return result;
    };

    history.replaceState = function (...args) {
        const result = originalReplaceState.apply(this, args);
        checkEditor();
        return result;
    };

    window.addEventListener('popstate', checkEditor);

    // Initial check
    checkEditor();

    // Optional cleanup function
    window.cattyShareCleanup = () => {
        observer.disconnect();
        removeButton();
        closeModal();
        style.remove();

        history.pushState = originalPushState;
        history.replaceState = originalReplaceState;

        window.removeEventListener('popstate', checkEditor);

        delete window.__cattyShareInstalled;
        delete window.cattyShareCleanup;
    };
})();
