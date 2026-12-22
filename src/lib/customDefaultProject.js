export const CUSTOM_DEFAULT_PROJECT_KEY =
    'cattymod:customDefaultProject';

// Seasonal project IDs.
const DECEMBER_DEFAULT_PROJECT_ID = '1446109817';
const OCTOBER_DEFAULT_PROJECT_ID = '1446147113';
const APRIL_FIRST_DEFAULT_PROJECT_ID = '1446159537';
const EASTER_DEFAULT_PROJECT_ID = '1452294725';
const MARIO_DAY_DEFAULT_PROJECT_ID = '1453653451';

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
        // Ignore localStorage errors.
    }

    return 'https://reflect.cattymod.app';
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
        // Ignore localStorage errors.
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
        // Ignore localStorage errors.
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

        return true;
    };

/*
 * Calculate Western Easter Sunday for a given year.
 */
const getEasterSunday = year => {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);

    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;

    return new Date(year, month - 1, day);
};

/*
 * Check if a date falls within the Easter window (Good Friday to Easter Monday).
 */
const isEasterWeekend = date => {
    const today = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    );

    const easter = getEasterSunday(today.getFullYear());

    const start = new Date(easter);
    start.setDate(easter.getDate() - 2); // Good Friday

    const end = new Date(easter);
    end.setDate(easter.getDate() + 1); // Easter Monday

    return today >= start && today <= end;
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
    
    // Mario Day (March 10).
    if (month === 2 && day === 10) {
        return MARIO_DAY_DEFAULT_PROJECT_ID;
    }

    // Easter weekend (Good Friday through Easter Monday).
    if (isEasterWeekend(now)) {
        return EASTER_DEFAULT_PROJECT_ID;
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
