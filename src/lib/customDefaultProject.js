export const CUSTOM_DEFAULT_PROJECT_KEY =
    'cattymod:customDefaultProject';

// Christmas-themed December default project.
const DECEMBER_DEFAULT_PROJECT_ID = '1446109817';

// October default project.
const OCTOBER_DEFAULT_PROJECT_ID = '1446147113';

// April Fools' Day default project.
const APRIL_FIRST_DEFAULT_PROJECT_ID = '1446159537';

const getServer = () => {
    try {
        const server = window.localStorage.getItem('cattymod:server');

        if (server && server.trim()) {
            return server.trim().replace(/\/+$/, '');
        }
    } catch (e) {
        // Ignore localStorage errors.
    }

    return 'https://trampoline.turbowarp.org';
};

const SCRATCH_PROJECTS_API =
    'https://projects.scratch.mit.edu/';

/*
 * Get the custom default project ID.
 */
export const getCustomDefaultProject = () => {
    try {
        const value =
            window.localStorage.getItem(
                CUSTOM_DEFAULT_PROJECT_KEY
            );

        if (!value) {
            return null;
        }

        const projectId = value.trim();

        if (!/^\d+$/.test(projectId)) {
            return null;
        }

        return projectId;
    } catch (e) {
        return null;
    }
};

/*
 * Set the custom default project ID.
 */
export const setCustomDefaultProject = projectId => {
    try {
        const value =
            String(projectId ?? '').trim();

        if (!value) {
            window.localStorage.removeItem(
                CUSTOM_DEFAULT_PROJECT_KEY
            );
            return;
        }

        if (!/^\d+$/.test(value)) {
            return;
        }

        window.localStorage.setItem(
            CUSTOM_DEFAULT_PROJECT_KEY,
            value
        );
    } catch (e) {
        // Ignore localStorage errors.
    }
};

/*
 * Remove the custom default project.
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
 * Get project metadata from the configured server.
 */
export const getCustomDefaultProjectData =
    async projectId => {
        const id =
            String(projectId).trim();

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

        const data =
            await response.json();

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
 * Get the project token.
 */
export const getCustomDefaultProjectToken =
    async projectId => {
        const data =
            await getCustomDefaultProjectData(
                projectId
            );

        return data.project_token;
    };

/*
 * Build the Scratch project URL.
 */
export const getCustomDefaultProjectURL =
    async projectId => {
        const id =
            String(projectId).trim();

        const token =
            await getCustomDefaultProjectToken(
                id
            );

        return (
            `${SCRATCH_PROJECTS_API}` +
            `${encodeURIComponent(id)}` +
            `?token=${encodeURIComponent(token)}`
        );
    };

/*
 * Download the SB3 project as an ArrayBuffer.
 */
export const fetchCustomDefaultProject =
    async () => {
        const projectId =
            getCustomDefaultProject();

        if (!projectId) {
            return null;
        }

        const projectURL =
            await getCustomDefaultProjectURL(
                projectId
            );

        const response =
            await fetch(projectURL);

        if (!response.ok) {
            throw new Error(
                `Failed to fetch Scratch project: ${response.status}`
            );
        }

        return response.arrayBuffer();
    };

/*
 * Get the actual Scratch VM.
 *
 * CattyMod exposes the VM as window.vm.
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
 * Wait for window.vm to exist.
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

            /*
             * Stop waiting after 10 seconds.
             */
            if (attempts >= 100) {
                clearInterval(interval);
                reject(
                    new Error(
                        'Scratch VM was not available'
                    )
                );
            }
        }, 100);
    });
};

/*
 * Load a project into the Scratch VM.
 */
export const loadCustomDefaultProject =
    async (vm, projectId = getCustomDefaultProject()) => {
        if (!projectId) {
            return false;
        }

        if (
            !vm ||
            typeof vm.loadProject !== 'function'
        ) {
            throw new Error(
                'A valid Scratch VM is required'
            );
        }

        const projectURL =
            await getCustomDefaultProjectURL(
                projectId
            );

        const response =
            await fetch(projectURL);

        if (!response.ok) {
            throw new Error(
                `Failed to fetch Scratch project: ${response.status}`
            );
        }

        const projectData =
            await response.arrayBuffer();

        /*
         * Wait a short time immediately before loading.
         */
        await new Promise(resolve => {
            setTimeout(resolve, 500);
        });

        await vm.loadProject(projectData);

        console.log(
            `✅ Default project ${projectId} loaded`
        );

        return true;
    };

/*
 * Get the seasonal default project ID.
 *
 * Returns null when:
 * - Running on file://.
 * - No seasonal date matches.
 */
const getSeasonalDefaultProject = () => {
    if (window.location.protocol === 'file:') {
        return null;
    }

    const date = new Date();
    const month = date.getMonth();
    const day = date.getDate();

    // December
    if (month === 11) {
        return DECEMBER_DEFAULT_PROJECT_ID;
    }

    // October
    if (month === 9) {
        return OCTOBER_DEFAULT_PROJECT_ID;
    }

    // April 1st
    if (month === 3 && day === 1) {
        return APRIL_FIRST_DEFAULT_PROJECT_ID;
    }

    return null;
};

/*
 * Get the project that should be loaded.
 *
 * Custom default projects always take priority
 * over seasonal defaults.
 */
const getDefaultProjectToLoad = () => {
    const customProject =
        getCustomDefaultProject();

    if (customProject) {
        return customProject;
    }

    return getSeasonalDefaultProject();
};

/*
 * Run when the New button is clicked.
 */
export const onNewClick =
    async () => {
        const projectId =
            getDefaultProjectToLoad();

        /*
         * No custom project or seasonal fallback.
         *
         * Allow the normal CattyMod default project
         * to load.
         */
        if (!projectId) {
            return false;
        }

        try {
            const vm =
                await waitForVM();

            return await loadCustomDefaultProject(
                vm,
                projectId
            );
        } catch (e) {
            console.error(
                '❌ Failed to load default project:',
                e
            );

            return false;
        }
    };

/*
 * Automatically load the default project.
 *
 * Do not automatically load when a real project
 * should be present.
 */
export const initializeCustomDefaultProject =
    async () => {
        const url =
            window.location.href;

        /*
         * If the URL contains either:
         *
         *     #
         *
         * or:
         *
         *     ?project_url
         *
         * preserve the project specified by the URL.
         */
        if (
            url.includes('#') ||
            url.includes('?project_url')
        ) {
            return false;
        }

        /*
         * Uses the same custom and seasonal default
         * selection as the New button.
         */
        return await onNewClick();
    };
