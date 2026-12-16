/**
 * Copyright (C) 2021 Thomas Weber
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3 as
 * published by the Free Software Foundation.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';
import {compose} from 'redux';
import {FormattedMessage, defineMessages, injectIntl, intlShape} from 'react-intl';
import {getIsLoading} from '../reducers/project-state.js';
import AppStateHOC from '../lib/app-state-hoc.jsx';
import ErrorBoundaryHOC from '../lib/error-boundary-hoc.jsx';
import TWProjectMetaFetcherHOC from '../lib/tw-project-meta-fetcher-hoc.jsx';
import TWStateManagerHOC from '../lib/tw-state-manager-hoc.jsx';
import SBFileUploaderHOC from '../lib/sb-file-uploader-hoc.jsx';
import TWPackagerIntegrationHOC from '../lib/tw-packager-integration-hoc.jsx';
import SettingsStore from '../addons/settings-store-singleton';
import '../lib/tw-fix-history-api';
import GUI from './render-gui.jsx';
import MobileControls from '../components/mobile-controls/mobile-controls.jsx';
import MenuBar from '../components/menu-bar/menu-bar.jsx';
import ProjectInput from '../components/tw-project-input/project-input.jsx';
import FeaturedProjects from '../components/tw-featured-projects/featured-projects.jsx';
import Description from '../components/tw-description/description.jsx';
import BrowserModal from '../components/browser-modal/browser-modal.jsx';
import CloudVariableBadge from '../containers/tw-cloud-variable-badge.jsx';
import TWWindchimeSubmitter from '../containers/tw-windchime-submitter.jsx';
import {isBrowserSupported} from '../lib/tw-environment-support-prober';
import AddonChannels from '../addons/channels';
import {loadServiceWorker} from './load-service-worker';
import runAddons from '../addons/entry';
import InvalidEmbed from '../components/tw-invalid-embed/invalid-embed.jsx';
import {APP_NAME} from '../lib/brand.js';
import {initMenuAnimations} from '../lib/menuAnimations.js';
import {removeScratch} from '../lib/removeScratch.js';
import {startTour} from '../lib/tour.js';
import {startAllMods} from '../lib/modRuntime.js';
import {initCodeModeSwitch, destroyCodeModeSwitch} from '../lib/codeModeSwitch.js';
import {startCustomName} from '../lib/customName.js';

import styles from './interface.css';

const isEmbedded = window.parent !== window;
const isEditor = window.location.pathname.includes('editor');

const isInvalidEmbed = false;

const handleClickAddonSettings = addonId => {
    // addonId might be a string of the addon to focus on, undefined, or an event (treat like undefined)
    const path = process.env.ROUTING_STYLE === 'wildcard' ? 'addons' : 'addons';
    const url = `${process.env.ROOT}${path}${typeof addonId === 'string' ? `#${addonId}` : ''}`;
    window.open(url);
};

const messages = defineMessages({
    defaultTitle: {
        defaultMessage: 'Scratch, Supercharged',
        description: 'Title of homepage',
        id: 'tw.guiDefaultTitle'
    }
});

const WrappedMenuBar = compose(
    SBFileUploaderHOC,
    TWPackagerIntegrationHOC
)(MenuBar);

if (AddonChannels.reloadChannel) {
    AddonChannels.reloadChannel.addEventListener('message', () => {
        location.reload();
    });
}

if (AddonChannels.changeChannel) {
    AddonChannels.changeChannel.addEventListener('message', e => {
        SettingsStore.setStoreWithVersionCheck(e.data);
    });
}

// Initialize CattyMod settings before loading the GUI
if (localStorage.getItem('cattymod:advancedShow') === null) {
    localStorage.setItem('cattymod:advancedShow', 'false');
}

if (localStorage.getItem('cattymod:addonsShow') === null) {
    localStorage.setItem('cattymod:addonsShow', 'false');
}

runAddons();
const Footer = () => (
    <footer className={styles.footer}>
        <div className={styles.footerContent}>
            <div className={styles.footerText}>
                <FormattedMessage
                    // eslint-disable-next-line max-len
                    defaultMessage="{APP_NAME} is not affiliated with Scratch, the Scratch Team, or the Scratch Foundation."
                    description="Disclaimer that CattyMod is not connected to Scratch"
                    id="tw.footer.disclaimer"
                    values={{
                        APP_NAME
                    }}
                />
            </div>

            <div className={styles.footerText}>
                <FormattedMessage
                    // eslint-disable-next-line max-len
                    defaultMessage="Scratch is a project of the Scratch Foundation. It is available for free at {scratchDotOrg}."
                    description="A disclaimer that Scratch requires when referring to Scratch. {scratchDotOrg} is a link with text 'https://scratch.org/'"
                    id="tw.footer.scratchDisclaimer"
                    values={{
                        scratchDotOrg: (
                            <a
                                href="https://scratch.org/"
                                target="_blank"
                                rel="noreferrer"
                            >
                                {'https://scratch.org/'}
                            </a>
                        )
                    }}
                />
            </div>

            <div className={styles.footerColumns}>
                <div className={styles.footerSection}>
                    <a
                        href="credits.html"
                        target={isEmbedded ? '_blank' : undefined}
                        rel={isEmbedded ? 'noopener noreferrer' : undefined}
                    >
                        <FormattedMessage
                            defaultMessage="Credits"
                            description="Credits link in footer"
                            id="tw.footer.credits"
                        />
                    </a>
                                        <a
                        href="readme"
                        target={isEmbedded ? '_blank' : undefined}
                        rel={isEmbedded ? 'noopener noreferrer' : undefined}
                    >
                        <FormattedMessage
                            defaultMessage="Open README"
                            description="README link in footer"
                            id="tw.footer.readme"
                        />
                    </a>
                </div>

                <div className={styles.footerSection}>
                    <a
                        href="https://studio.cattymod.app/#1334179304"
                        target={isEmbedded ? '_blank' : undefined}
                        rel={isEmbedded ? 'noopener noreferrer' : undefined}
                    >
                        {'Idea Generator'}
                    </a>

                    <a
                        href="https://cattymod.app/docs"
                        target={isEmbedded ? '_blank' : undefined}
                        rel={isEmbedded ? 'noopener noreferrer' : undefined}
                    >
                        {'CattyMod Docs'}
                    </a>

                    <a
                        href="https://cattymod.app"
                        target={isEmbedded ? '_blank' : undefined}
                        rel={isEmbedded ? 'noopener noreferrer' : undefined}
                    >
                        <FormattedMessage
                            defaultMessage="Homepage"
                            description="Go to the homepage"
                            id="tw.footer.embed"
                        />
                    </a>

                    <a
                        href="https://scratch2.cattymod.app"
                        target={isEmbedded ? '_blank' : undefined}
                        rel={isEmbedded ? 'noopener noreferrer' : undefined}
                    >
                        <FormattedMessage
                            defaultMessage="Scratch 2 Legacy"
                            description="Run Scratch 2 anytime, anywhere!"
                            id="tw.footer.parameters"
                        />
                    </a>

                    <a
                        href="https://cattymod.app/desktop"
                        target={isEmbedded ? '_blank' : undefined}
                        rel={isEmbedded ? 'noopener noreferrer' : undefined}
                    >
                        <FormattedMessage
                            defaultMessage="Desktop"
                            description="Run CattyMod Offline"
                            id="tw.footer.documentation"
                        />
                    </a>
                </div>

                <div className={styles.footerSection}>
                    <a
                        href="https://cattymod.app/feedback/"
                        target={isEmbedded ? '_blank' : undefined}
                        rel={isEmbedded ? 'noopener noreferrer' : undefined}
                    >
                        <FormattedMessage
                            defaultMessage="Feedback & Bugs"
                            description="Link to feedback/bugs page"
                            id="tw.feedback"
                        />
                    </a>

                    <a
                        href="https://github.com/cattymod/"
                        target={isEmbedded ? '_blank' : undefined}
                        rel={isEmbedded ? 'noopener noreferrer' : undefined}
                    >
                        <FormattedMessage
                            defaultMessage="Source Code"
                            description="Link to source code"
                            id="tw.code"
                        />
                    </a>

                    <a
                        href="privacy.html"
                        target={isEmbedded ? '_blank' : undefined}
                        rel={isEmbedded ? 'noopener noreferrer' : undefined}
                    >
                        <FormattedMessage
                            defaultMessage="Privacy Policy"
                            description="Link to privacy policy"
                            id="tw.privacy"
                        />
                    </a>
                </div>
            </div>
        </div>
    </footer>
);

class Interface extends React.Component {
    constructor (props) {
        super(props);
        this.handleUpdateProjectTitle = this.handleUpdateProjectTitle.bind(this);
    }
componentDidMount () {
    this.cleanupMenuAnimations = initMenuAnimations();
    this.cleanupCustomName = startCustomName();
    // Initialize the code mode switcher.
    initCodeModeSwitch();

    // Automatically start custom mods outside embeds.
    if (
        !isEmbedded &&
        !window.location.pathname.includes('/embed')
    ) {
        startAllMods().catch(error => {
            console.error('[CattyMod] Failed to start custom mods:', error);
        });
    }

    if (localStorage.getItem('cattymod:removeScratch') === 'true') {
        this.cleanupScratchRemoval = removeScratch();
    }

    this.showTourIfNeeded();
}
    componentDidUpdate (prevProps) {
    if (prevProps.isLoading && !this.props.isLoading) {
        loadServiceWorker();
    }

    // Player -> Editor transition
    if (prevProps.isPlayerOnly && !this.props.isPlayerOnly) {
        this.showTourIfNeeded();
    }
}

showTourIfNeeded () {
    if (
        !this.props.isPlayerOnly &&
        window.location.pathname.includes('editor') &&
        localStorage.getItem('cattymod:tourCompleted') !== 'true'
    ) {
        startTour();
    }
}
    
componentWillUnmount () {
    if (this.cleanupMenuAnimations) {
        this.cleanupMenuAnimations();
    }

    if (this.cleanupScratchRemoval) {
        this.cleanupScratchRemoval();
    }

    if (this.cleanupCustomName) {
        this.cleanupCustomName();
    }

    // Remove the code mode switcher and its observers.
    destroyCodeModeSwitch();
}
    handleUpdateProjectTitle (title, isDefault) {
        if (isDefault || !title) {
            document.title = `${APP_NAME} - ${this.props.intl.formatMessage(messages.defaultTitle)}`;
        } else {
            document.title = `${title} - ${APP_NAME}`;
        }
    }
    render () {
        if (isInvalidEmbed) {
            return <InvalidEmbed />;
        }

        const {
            /* eslint-disable no-unused-vars */
            intl,
            hasCloudVariables,
            description,
            isFullScreen,
            isLoading,
            isPlayerOnly,
            isRtl,
            projectId,
            /* eslint-enable no-unused-vars */
            ...props
        } = this.props;
        const isHomepage = isPlayerOnly && !isFullScreen;
        const isEditor = !isPlayerOnly;
        return (
            <div
                className={classNames(styles.container, {
                    [styles.playerOnly]: isHomepage,
                    [styles.editor]: isEditor
                })}
                dir={isRtl ? 'rtl' : 'ltr'}
            >
                <TWWindchimeSubmitter />
                {isHomepage ? (
                    <div className={styles.menu}>
                        <WrappedMenuBar
                            canChangeLanguage
                            canManageFiles
                            canChangeTheme
                            enableSeeInside
                            onClickAddonSettings={handleClickAddonSettings}
                        />
                    </div>
                ) : null}
                <div
                    className={styles.center}
                    style={isPlayerOnly ? ({
                        // + 2 accounts for 1px border on each side of the stage
                        width: `${Math.max(480, props.customStageSize.width) + 2}px`
                    }) : null}
                >
                   <GUI
    onClickAddonSettings={handleClickAddonSettings}
    onUpdateProjectTitle={this.handleUpdateProjectTitle}
    backpackVisible
    backpackHost="_local_"
    {...props}
/>

{isFullScreen &&
    props.vm &&
    !isLoading &&
    (localStorage.getItem('cattymod:mobileTouchControls') === null ||
     localStorage.getItem('cattymod:mobileTouchControls') === 'true') && (
        <MobileControls vm={props.vm} />
    )} {isHomepage ? (
                        <React.Fragment>
                            {isBrowserSupported() ? null : (
                                <BrowserModal isRtl={isRtl} />
                            )}
                            <div className={styles.section}>
                                <ProjectInput />
                            </div>
                            {hasCloudVariables && projectId !== '0' && (
                                <div className={styles.section}>
                                    <CloudVariableBadge />
                                </div>
                            )}
                            {description.instructions || description.credits ? (
                                <div className={styles.section}>
                                    <Description
                                        instructions={description.instructions}
                                        credits={description.credits}
                                        projectId={projectId}
                                    />
                                </div>
                            ) : null}
<div className={styles.section}>
    <p>
        <a
            href="https://cattymod.app"
            target={window.self !== window.top ? '_blank' : undefined}
            rel={window.self !== window.top ? 'noopener noreferrer' : undefined}
            style={{
                color: '#4C97FF',
                cursor: 'pointer'
            }}
        >
            CattyMod
        </a>
        {' is a Scratch mod that supercharges projects with powerful features to make them run faster and better.'}

        {localStorage.getItem('cattymod:removeScratch') !== 'true' &&
            ' Try it out by inputting a project ID or URL above or choosing a featured project below.'}
    </p>
</div><div className={styles.section}>
<FeaturedProjects studio={localStorage.getItem("cattymod:studioview") || "51500179"} />
</div>
                        </React.Fragment>
                    ) : null}
                </div>
                {isHomepage && <Footer />}
            </div>
        );
    }
}

Interface.propTypes = {
    intl: intlShape,
    hasCloudVariables: PropTypes.bool,
    customStageSize: PropTypes.shape({
        width: PropTypes.number,
        height: PropTypes.number
    }),
    description: PropTypes.shape({
        credits: PropTypes.string,
        instructions: PropTypes.string
    }),
    isFullScreen: PropTypes.bool,
    isLoading: PropTypes.bool,
    isPlayerOnly: PropTypes.bool,
    isRtl: PropTypes.bool,
    projectId: PropTypes.string
};

const mapStateToProps = state => ({
    hasCloudVariables: state.scratchGui.tw.hasCloudVariables,
    customStageSize: state.scratchGui.customStageSize,
    description: state.scratchGui.tw.description,
    isFullScreen: state.scratchGui.mode.isFullScreen,
    isLoading: getIsLoading(state.scratchGui.projectState.loadingState),
    isPlayerOnly: state.scratchGui.mode.isPlayerOnly,
    isRtl: state.locales.isRtl,
    projectId: state.scratchGui.projectState.projectId
});

const mapDispatchToProps = () => ({});

const ConnectedInterface = injectIntl(connect(
    mapStateToProps,
    mapDispatchToProps
)(Interface));

const WrappedInterface = compose(
    AppStateHOC,
    ErrorBoundaryHOC('TW Interface'),
    TWProjectMetaFetcherHOC,
    TWStateManagerHOC,
    TWPackagerIntegrationHOC
)(ConnectedInterface);

export default WrappedInterface;
