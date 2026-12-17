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
        console.error(
            '[CattyMod] Failed to read server:',
            e
        );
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
        console.error(
            '[CattyMod] Failed to get custom project:',
            e
        );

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
        console.error(
            '[CattyMod] Failed to save custom project:',
            e
        );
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
        console.error(
            '[CattyMod] Failed to clear custom project:',
            e
        );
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
 * Find an element whose class starts with a prefix.
 */
const findElementByClassPrefix = prefix => {
    return Array.from(
        document.querySelectorAll('[class]')
    ).find(element =>
        Array.from(element.classList).some(
            className => className.startsWith(prefix)
        )
    ) || null;
};

/*
 * Handle Scratch UI after loading a default project.
 *
 * 1. Click the last button in stage-menu-wrapper.
 * 2. Click Enter Fullscreen in stage-size-row.
 * 3. Click Exit Fullscreen in unselect-wrapper.
 * 4. Click the center of studioview_wrapper, if available.
 *
 * All elements are searched for together.
 */
const handleDefaultProjectUI = async () => {
    try {
        const prefixes = {
            stageMenu: 'stage-header_stage-menu-wrapper',
            stageSize: 'stage-header_stage-size-row',
            unselect: 'stage-header_unselect-wrapper',
            studio: 'studioview_wrapper_'
        };

        const findElements = () => ({
            stageMenu: findElementByClassPrefix(
                prefixes.stageMenu
            ),
            stageSize: findElementByClassPrefix(
                prefixes.stageSize
            ),
            unselect: findElementByClassPrefix(
                prefixes.unselect
            ),
            studio: findElementByClassPrefix(
                prefixes.studio
            )
        });

        let elements = findElements();

        // Wait for the three required elements together.
        if (
            !elements.stageMenu ||
            !elements.stageSize ||
            !elements.unselect
        ) {
            await new Promise(resolve => {
                let finished = false;
                let timeout;

                const finish = () => {
                    if (finished) return;

                    finished = true;
                    observer.disconnect();
                    clearTimeout(timeout);
                    resolve();
                };

                const observer = new MutationObserver(() => {
                    elements = findElements();

                    if (
                        elements.stageMenu &&
                        elements.stageSize &&
                        elements.unselect
                    ) {
                        finish();
                    }
                });

                observer.observe(document.documentElement, {
                    childList: true,
                    subtree: true,
                    attributes: true,
                    attributeFilter: ['class']
                });

                timeout = setTimeout(finish, 10000);
            });
        }

        // Refresh references before clicking.
        elements = findElements();

        /*
         * 1. Click the last button in stage-menu-wrapper.
         */
        if (elements.stageMenu) {
            const buttons =
                elements.stageMenu.querySelectorAll(
                    'button, [role="button"]'
                );

            if (buttons.length > 0) {
                buttons[buttons.length - 1].click();

                console.log(
                    '[CattyMod] Clicked last stage menu button'
                );
            } else {
                console.warn(
                    '[CattyMod] No buttons found in stage menu'
                );
            }
        } else {
            console.warn(
                '[CattyMod] Stage menu not found'
            );
        }

        /*
         * 2. Click Enter Fullscreen.
         */
        if (elements.stageSize) {
            const fullscreenButton =
                elements.stageSize.querySelector(
                    '[aria-label="Enter full screen mode"]'
                );

            if (fullscreenButton) {
                fullscreenButton.click();

                console.log(
                    '[CattyMod] Clicked enter fullscreen'
                );
            } else {
                console.warn(
                    '[CattyMod] Enter fullscreen button not found'
                );
            }
        } else {
            console.warn(
                '[CattyMod] Stage size row not found'
            );
        }

        /*
         * 3. Click Exit Fullscreen.
         */
        if (elements.unselect) {
            const exitFullscreenButton =
                elements.unselect.querySelector(
                    '[aria-label="Exit full screen mode"]'
                );

            if (exitFullscreenButton) {
                exitFullscreenButton.click();

                console.log(
                    '[CattyMod] Clicked exit fullscreen'
                );
            } else {
                console.warn(
                    '[CattyMod] Exit fullscreen button not found'
                );
            }
        } else {
            console.warn(
                '[CattyMod] Unselect wrapper not found'
            );
        }

        /*
         * 4. Click center of studio wrapper once.
         */
        if (elements.studio) {
            const rect =
                elements.studio.getBoundingClientRect();

            if (rect.width > 0 && rect.height > 0) {
                const target = document.elementFromPoint(
                    rect.left + rect.width / 2,
                    rect.top + rect.height / 2
                );

                if (target) {
                    target.click();

                    console.log(
                        '[CattyMod] Clicked studio wrapper center'
                    );
                } else {
                    console.warn(
                        '[CattyMod] No target at studio wrapper center'
                    );
                }
            } else {
                console.warn(
                    '[CattyMod] Studio wrapper has no dimensions'
                );
            }
        } else {
            console.log(
                '[CattyMod] Studio wrapper not found, skipping'
            );
        }

        console.log(
            '[CattyMod] Default project UI handling completed'
        );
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
