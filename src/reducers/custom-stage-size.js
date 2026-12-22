const SET_CUSTOM_STAGE_SIZE = 'tw/custom-stage-size/SET';

const getStoredStageSize = () => {
    if (typeof localStorage === 'undefined') {
        return null;
    }

    const storedSize = localStorage.getItem('cattymod:stageSize');

    if (!storedSize) {
        return null;
    }

    const match = storedSize.match(/^(\d+)x(\d+)$/);

    if (!match) {
        return null;
    }

    const [, widthText, heightText] = match;

    const width = Math.max(0, Math.min(4096, Number(widthText)));
    const height = Math.max(0, Math.min(4096, Number(heightText)));

    if (!Number.isFinite(width) || !Number.isFinite(height)) {
        return null;
    }

    return {width, height};
};

const defaultStageSize = getStoredStageSize() || {
    width: 640,
    height: 360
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

    const width = Math.max(0, Math.min(4096, Number(widthText)));
    const height = Math.max(0, Math.min(4096, Number(heightText)));

    return {width, height};
};

const initialState = getDimensions() || defaultStageSize;

const isDefaultStageSize = (width, height) => (
    width === defaultStageSize.width &&
    height === defaultStageSize.height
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
    setCustomStageSize,
    isDefaultStageSize
};
