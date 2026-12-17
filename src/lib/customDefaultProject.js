export const CUSTOM_DEFAULT_PROJECT_KEY =
    'cattymod:customDefaultProject';

// Seasonal project IDs.
const DECEMBER_DEFAULT_PROJECT_ID = '1446109817';
const OCTOBER_DEFAULT_PROJECT_ID = '1446147113';
const APRIL_FIRST_DEFAULT_PROJECT_ID = '1446159537';

const SCRATCH_PROJECTS_API =
    'https://projects.scratch.mit.edu/';

const isFileProtocol = () => {
    try {
        return window.location.protocol === 'file:';
    } catch (e) {
        return false;
    }
};

const getServer = () => {
    try {
        const server = window.localStorage.getItem(
            'cattymod:server'
        );

        if (server && server.trim()) {
            return server.trim().replace(/\/+$/, '');
        }
    } catch (e) {
        console.error('[CattyMod] Failed to read server:', e);
    }

    return 'https://trampoline.turbowarp.org';
};

/*
 * Get custom default project ID.
 */
export const getCustomDefaultProject = () => {
    try {
        const value = window.localStorage.getItem(
            CUSTOM_DEFAULT_PROJECT_KEY
        );

        if (!value) return null;

        const projectId = value.trim();

        return /^\d+$/.test(projectId)
            ? projectId
            : null;
    } catch (e) {
        // console.error('[CattyMod] Failed to get custom project:', e);
        return null;
    }
};

/*
 * Set custom default project ID.
 */
export const setCustomDefaultProject = projectId => {
    try {
        const value = String(projectId ?? '').trim();

        if (!value) {
            clearCustomDefaultProject();
            return;
        }

        if (!/^\d+$/.test(value)) return;

        window.localStorage.setItem(
            CUSTOM_DEFAULT_PROJECT_KEY,
            value
        );
    } catch (e) {
        console.error('[CattyMod] Failed to save custom project:', e);
    }
};

/*
 * Clear custom default project.
 */
export const clearCustomDefaultProject = () => {
    try {
        window.localStorage.removeItem(
            CUSTOM_DEFAULT_PROJECT_KEY
        );
    } catch (e) {
        console.error('[CattyMod] Failed to clear custom project:', e);
    }
};

/*
 * Get project metadata.
 */
export const getCustomDefaultProjectData =
    async projectId => {
        const id = String(projectId).trim();

        if (!/^\d+$/.test(id)) {
            throw new Error(
                `Invalid Scratch project ID: ${id}`
            );
        }

        const response = await fetch(
            `${getServer()}/api/projects/${encodeURIComponent(id)}`
        );

        if (!response.ok) {
            throw new Error(
                `Failed to fetch project metadata: ${response.status}`
            );
        }

        const data = await response.json();

        if (
            !data ||
            typeof data.project_token !== 'string' ||
            !data.project_token
        ) {
            throw new Error(
                'Project metadata did not contain a project_token'
            );
        }

        return data;
    };

/*
 * Get project token.
 */
export const getCustomDefaultProjectToken =
    async projectId => {
        const data = await getCustomDefaultProjectData(
            projectId
        );

        return data.project_token;
    };

/*
 * Build Scratch project URL.
 */
export const getCustomDefaultProjectURL =
    async projectId => {
        const id = String(projectId).trim();

        const token = await getCustomDefaultProjectToken(id);

        return (
            `${SCRATCH_PROJECTS_API}` +
            `${encodeURIComponent(id)}` +
            `?token=${encodeURIComponent(token)}`
        );
    };

/*
 * Fetch project as ArrayBuffer.
 */
export const fetchCustomDefaultProject = async (
    projectId = getCustomDefaultProject()
) => {
    if (!projectId) return null;

    const projectURL =
        await getCustomDefaultProjectURL(projectId);

    const response = await fetch(projectURL);

    if (!response.ok) {
        throw new Error(
            `Failed to fetch Scratch project: ${response.status}`
        );
    }

    return response.arrayBuffer();
};

/*
 * Get Scratch VM.
 */
const getVM = () => {
    if (
        window.vm &&
        typeof window.vm.loadProject === 'function'
    ) {
        return window.vm;
    }

    return null;
};

/*
 * Wait for Scratch VM.
 */
const waitForVM = () => {
    return new Promise((resolve, reject) => {
        const existingVM = getVM();

        if (existingVM) {
            resolve(existingVM);
            return;
        }

        let attempts = 0;

        const interval = setInterval(() => {
            const vm = getVM();

            if (vm) {
                clearInterval(interval);
                resolve(vm);
                return;
            }

            attempts++;

            if (attempts >= 100) {
                clearInterval(interval);

                reject(
                    new Error('Scratch VM was not available')
                );
            }
        }, 100);
    });
};

/*
 * Wait for an element matching a class prefix.
 */
const waitForElementByClassPrefix = (
    prefix,
    timeout = 5000
) => {
    return new Promise(resolve => {
        const findElement = () => {
            return Array.from(
                document.querySelectorAll('[class]')
            ).find(element =>
                Array.from(element.classList).some(
                    className => className.startsWith(prefix)
                )
            );
        };

        const existing = findElement();

        if (existing) {
            resolve(existing);
            return;
        }

        let observer;

        const timeoutId = setTimeout(() => {
            observer?.disconnect();

            console.warn(
                `[CattyMod] Element not found: ${prefix}`
            );

            resolve(null);
        }, timeout);

        observer = new MutationObserver(() => {
            const element = findElement();

            if (element) {
                clearTimeout(timeoutId);
                observer.disconnect();
                resolve(element);
            }
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class']
        });
    });
};

/*
 * Click an element using its class prefix.
 */
const clickElementByClassPrefix = async prefix => {
    try {
        const element = await waitForElementByClassPrefix(
            prefix
        );

        if (!element) return false;

        element.click();

        console.log(
            `[CattyMod] Clicked element: ${prefix}`
        );

        return true;
    } catch (e) {
        console.error(
            `[CattyMod] Failed to click ${prefix}:`,
            e
        );

        return false;
    }
};

/*
 * Click the center of an element.
 */
const clickElementCenter = element => {
    try {
        const rect = element.getBoundingClientRect();

        if (!rect.width || !rect.height) {
            console.warn(
                '[CattyMod] Cannot click center: element has no size'
            );
            return false;
        }

        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;

        const target = document.elementFromPoint(x, y);

        if (!target) {
            console.warn(
                '[CattyMod] No clickable target at element center'
            );
            return false;
        }

        target.click();

        console.log(
            '[CattyMod] Clicked center of studioview wrapper'
        );

        return true;
    } catch (e) {
        console.error(
            '[CattyMod] Failed to click element center:',
            e
        );

        return false;
    }
};

/*
 * Perform UI clicks after loading a default project.
 */
const handleDefaultProjectUI = async () => {
    try {
        await clickElementByClassPrefix(
            'stage-header_stage-size-row'
        );

        await clickElementByClassPrefix(
            'stage-header_fullscreen-buttons-row'
        );

        const studioWrapper =
            await waitForElementByClassPrefix(
                'studioview_wrapper_'
            );

        if (studioWrapper) {
            clickElementCenter(studioWrapper);
        }
    } catch (e) {
        console.error(
            '[CattyMod] Default project UI handling failed:',
            e
        );
    }
};

/*
 * Load project into Scratch VM.
 */
export const loadCustomDefaultProject =
    async (vm, projectId = getCustomDefaultProject()) => {
        if (!projectId) return false;

        if (
            !vm ||
            typeof vm.loadProject !== 'function'
        ) {
            throw new Error(
                'A valid Scratch VM is required'
            );
        }

        const projectData =
            await fetchCustomDefaultProject(projectId);

        if (!projectData) return false;

        await vm.loadProject(projectData);

        console.log(
            `[CattyMod] Default project ${projectId} loaded`
        );

        // Handle Scratch UI after the project loads.
        await handleDefaultProjectUI();

        return true;
    };

/*
 * Get seasonal default project.
 */
export const getSeasonalDefaultProject = () => {
    if (isFileProtocol()) {
        return null;
    }

    const now = new Date();
    const month = now.getMonth();
    const day = now.getDate();

    // December.
    if (month === 11) {
        return DECEMBER_DEFAULT_PROJECT_ID;
    }

    // October.
    if (month === 9) {
        return OCTOBER_DEFAULT_PROJECT_ID;
    }

    // April Fools' Day.
    if (month === 3 && day === 1) {
        return APRIL_FIRST_DEFAULT_PROJECT_ID;
    }

    return null;
};

/*
 * Choose default project for startup.
 *
 * Custom project always takes priority.
 */
export const getDefaultProjectToLoad = () => {
    return (
        getCustomDefaultProject() ||
        getSeasonalDefaultProject()
    );
};

/*
 * Choose default project when clicking New.
 *
 * Custom project takes priority over seasonal projects.
 * URL restrictions do not apply here.
 */
export const getNewDefaultProjectToLoad = () => {
    if (isFileProtocol()) {
        return null;
    }

    return (
        getCustomDefaultProject() ||
        getSeasonalDefaultProject()
    );
};

/*
 * Shared default project loading queue.
 *
 * Prevents overlapping loads from being silently discarded.
 */
let defaultProjectLoadQueue = Promise.resolve();

const loadDefaultProject = (
    projectId = getDefaultProjectToLoad()
) => {
    if (!projectId) {
        return Promise.resolve(false);
    }

    const load = defaultProjectLoadQueue
        .catch(() => {})
        .then(async () => {
            try {
                const vm = await waitForVM();

                return await loadCustomDefaultProject(
                    vm,
                    projectId
                );
            } catch (e) {
                console.error(
                    '[CattyMod] Failed to load default project:',
                    e
                );

                return false;
            }
        });

    defaultProjectLoadQueue = load;

    return load;
};

/*
 * Load default project when New is clicked.
 *
 * Waits 500ms so TurboWarp's original New function
 * can finish creating its blank project first.
 */
export const onNewClick = async () => {
    const projectId = getNewDefaultProjectToLoad();

    if (!projectId) {
        return false;
    }

    await new Promise(resolve => {
        setTimeout(resolve, 500);
    });

    return await loadDefaultProject(projectId);
};

/*
 * Initialize default project.
 *
 * Preserve projects specified in the URL.
 */
export const initializeCustomDefaultProject =
    async () => {
        const url = new URL(window.location.href);

        if (
            isFileProtocol() ||
            url.hash ||
            url.searchParams.has('project_url')
        ) {
            return false;
        }

        return await loadDefaultProject(
            getDefaultProjectToLoad()
        );
    };
