const SET_CUSTOM_STAGE_SIZE = 'tw/custom-stage-size/SET';

const defaultStageSize = {
    width: 640,
    height: 360
};

const parseDimensions = (widthText, heightText) => {
    const width = Math.max(0, Math.min(4096, Number(widthText)));
    const height = Math.max(0, Math.min(4096, Number(heightText)));

    if (!Number.isFinite(width) || !Number.isFinite(height)) {
        return null;
    }

    return {
        width,
        height
    };
};

const getDimensions = () => {
    // Running in node.js
    if (typeof URLSearchParams === 'undefined') {
        return null;
    }

    const urlParameters = new URLSearchParams(location.search);
    const dimensionsQuery = urlParameters.get('size');

    if (dimensionsQuery === null) {
        return null;
    }

    const match = dimensionsQuery.match(/^(\d+)[^\d]+(\d+)$/);

    if (!match) {
        // eslint-disable-next-line no-alert
        alert('Could not parse custom stage size');
        return null;
    }

    const [, widthText, heightText] = match;

    if (!widthText || !heightText) {
        return null;
    }

    return parseDimensions(widthText, heightText);
};

const getStoredStageSize = () => {
    if (typeof localStorage === 'undefined') {
        return defaultStageSize;
    }

    const storedSize = localStorage.getItem('cattymod:stageSize');

    if (!storedSize) {
        return defaultStageSize;
    }

    const match = storedSize.match(/^(\d+)x(\d+)$/);

    if (!match) {
        return defaultStageSize;
    }

    const [, widthText, heightText] = match;

    return parseDimensions(widthText, heightText) || defaultStageSize;
};

// The stored stage size becomes the default if valid.
const defaultStageSizeWithStorage = getStoredStageSize();

// URL dimensions override the stored default.
const initialState = getDimensions() || defaultStageSizeWithStorage;

// Check whether dimensions match the default stage size.
const isDefaultStageSize = (width, height) => (
    width === defaultStageSizeWithStorage.width &&
    height === defaultStageSizeWithStorage.height
);

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;

    switch (action.type) {
    case SET_CUSTOM_STAGE_SIZE:
        return Object.assign({}, state, {
            width: action.width,
            height: action.height
        });
    default:
        return state;
    }
};

const setCustomStageSize = function (width, height) {
    return {
        type: SET_CUSTOM_STAGE_SIZE,
        width,
        height
    };
};

export {
    reducer as default,
    initialState as customStageSizeInitialState,
    defaultStageSize,
    defaultStageSizeWithStorage,
    setCustomStageSize,
    isDefaultStageSize
};
