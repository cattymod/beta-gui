import classNames from 'classnames';
import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import {defineMessages, injectIntl, intlShape} from 'react-intl';

import LibraryItem from '../../containers/library-item.jsx';
import Modal from '../../containers/modal.jsx';
import Divider from '../divider/divider.jsx';
import Filter from '../filter/filter.jsx';
import TagButton from '../../containers/tag-button.jsx';
import Spinner from '../spinner/spinner.jsx';
import Separator from '../tw-extension-separator/separator.jsx';
import RemovedTrademarks from '../tw-removed-trademarks/removed-trademarks.jsx';
import {APP_NAME} from '../../lib/brand.js';

import styles from './library.css';

const messages = defineMessages({
    filterPlaceholder: {
        id: 'gui.library.filterPlaceholder',
        defaultMessage: 'Search',
        description: 'Placeholder text for library search field'
    },
    allTag: {
        id: 'gui.library.allTag',
        defaultMessage: 'All',
        description: 'Label for library tag to revert to all items after filtering by tag.'
    }
});

const ALL_TAG = {tag: 'all', intlLabel: messages.allTag};
const tagListPrefix = [ALL_TAG];

class LibraryComponent extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleClose',
            'handleFilterChange',
            'handleFilterClear',
            'handleMouseEnter',
            'handleMouseLeave',
            'handlePlayingEnd',
            'handleSelect',
            'handleFavorite',
            'handleTagClick',
            'setFilteredDataRef'
        ]);

        const favorites = this.readFavoritesFromStorage();

        this.state = {
            playingItem: null,
            filterQuery: '',
            selectedTag: ALL_TAG.tag,
            canDisplay: false,
            favorites,
            initialFavorites: favorites,
            showAddedToast: false,
            toastKey: 0,
            isClosing: false,
            isOpening: true,
            isToastClosing: false
        };

        this.toastTimeout = null;
        this.closeTimeout = null;
    }

    componentDidMount () {
        setTimeout(() => {
            this.setState({
                canDisplay: true
            });
        });

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                this.setState({
                    isOpening: false
                });
            });
        });

        if (this.props.setStopHandler) {
            this.props.setStopHandler(this.handlePlayingEnd);
        }
    }

    componentDidUpdate (prevProps, prevState) {
        if (
            prevState.filterQuery !== this.state.filterQuery ||
            prevState.selectedTag !== this.state.selectedTag
        ) {
            this.scrollToTop();
        }

        if (this.state.favorites !== prevState.favorites) {
            try {
                localStorage.setItem(
                    this.getFavoriteStorageKey(),
                    JSON.stringify(this.state.favorites)
                );
            } catch (error) {
                // ignore
            }
        }
    }

    componentWillUnmount () {
        if (this.toastTimeout) {
            clearTimeout(this.toastTimeout);
        }

        if (this.closeTimeout) {
            clearTimeout(this.closeTimeout);
        }
    }


handleSelect (id) {
    const bulkEnabled = localStorage.getItem('cattymod:bulkCostumes') !== 'false';
    const selectedItem = this.getFilteredData()[id];

    this.props.onItemSelected(selectedItem);

    // Never show "Added!" for custom_extension
    if (selectedItem.extensionId === 'custom_extension') {
        return;
    }

    if (!bulkEnabled) {
        this.handleClose();
        return;
    }

    if (this.toastTimeout) {
        clearTimeout(this.toastTimeout);
    }

    this.setState(oldState => ({
        showAddedToast: true,
        isToastClosing: false,
        toastKey: oldState.toastKey + 1
    }));

    this.toastTimeout = setTimeout(() => {
        this.setState({
            isToastClosing: true
        });

        this.toastTimeout = setTimeout(() => {
            this.setState({
                showAddedToast: false,
                isToastClosing: false
            });

            this.toastTimeout = null;
        }, 250);
    }, 2500);
}

    readFavoritesFromStorage () {
        let data;

        try {
            data = JSON.parse(localStorage.getItem(this.getFavoriteStorageKey()));
        } catch (error) {
            // ignore
        }

        if (!Array.isArray(data)) {
            data = [];
        }

        return data;
    }

    getFavoriteStorageKey () {
        return `tw:library-favorites:${this.props.id}`;
    }

    handleFavorite (id) {
        const data = this.getFilteredData()[id];
        const key = data[this.props.persistableKey];

        this.setState(oldState => ({
            favorites: oldState.favorites.includes(key) ? (
                oldState.favorites.filter(i => i !== key)
            ) : (
                [...oldState.favorites, key]
            )
        }));
    }

    handleClose () {
        if (this.state.isClosing) return;

        this.setState({
            isClosing: true
        });

        this.closeTimeout = setTimeout(() => {
            this.props.onRequestClose();
        }, 250);
    }

    handleTagClick (tag) {
        if (this.state.playingItem === null) {
            this.setState({
                filterQuery: '',
                selectedTag: tag.toLowerCase()
            });
        } else {
            this.props.onItemMouseLeave(
                this.getFilteredData()[[this.state.playingItem]]
            );

            this.setState({
                filterQuery: '',
                playingItem: null,
                selectedTag: tag.toLowerCase()
            });
        }
    }

    handleMouseEnter (id) {
        if (this.props.onItemMouseEnter && this.state.playingItem !== id) {
            this.props.onItemMouseEnter(this.getFilteredData()[id]);

            this.setState({
                playingItem: id
            });
        }
    }

    handleMouseLeave (id) {
        if (this.props.onItemMouseLeave) {
            this.props.onItemMouseLeave(this.getFilteredData()[id]);

            this.setState({
                playingItem: null
            });
        }
    }

    handlePlayingEnd () {
        if (this.state.playingItem !== null) {
            this.setState({
                playingItem: null
            });
        }
    }

    handleFilterChange (event) {
        if (this.state.playingItem === null) {
            this.setState({
                filterQuery: event.target.value,
                selectedTag: ALL_TAG.tag
            });
        } else {
            this.props.onItemMouseLeave(
                this.getFilteredData()[[this.state.playingItem]]
            );

            this.setState({
                filterQuery: event.target.value,
                playingItem: null,
                selectedTag: ALL_TAG.tag
            });
        }
    }

    handleFilterClear () {
        this.setState({
            filterQuery: ''
        });
    }

    getFilteredData () {
        if (this.state.selectedTag === 'all' && !this.state.filterQuery) {
            const favoriteItems = this.props.data
                .filter(dataItem => (
                    this.state.initialFavorites.includes(
                        dataItem[this.props.persistableKey]
                    )
                ))
                .map(dataItem => ({
                    ...dataItem,
                    key: `favorite-${dataItem[this.props.persistableKey]}`
                }));

            if (favoriteItems.length) {
                favoriteItems.push('---');
            }

            return [
                ...favoriteItems,
                ...this.props.data
            ];
        }

        const favoriteItems = [];
        const nonFavoriteItems = [];

        for (const dataItem of this.props.data) {
            if (dataItem === '---') {
                // ignore
            } else if (
                this.state.initialFavorites.includes(
                    dataItem[this.props.persistableKey]
                )
            ) {
                favoriteItems.push(dataItem);
            } else {
                nonFavoriteItems.push(dataItem);
            }
        }

        let filteredItems = favoriteItems.concat(nonFavoriteItems);

        if (this.state.selectedTag !== 'all') {
            filteredItems = filteredItems.filter(dataItem => (
                dataItem.tags &&
                dataItem.tags.map(i => i.toLowerCase()).includes(
                    this.state.selectedTag
                )
            ));
        }

        if (this.state.filterQuery) {
            filteredItems = filteredItems.filter(dataItem => {
                const search = [...dataItem.tags];

                if (dataItem.name) {
                    if (typeof dataItem.name === 'string') {
                        search.push(dataItem.name);
                    } else {
                        search.push(
                            this.props.intl.formatMessage(dataItem.name.props, {
                                APP_NAME
                            })
                        );
                    }
                }

                if (dataItem.description) {
                    if (typeof dataItem.description === 'string') {
                        search.push(dataItem.description);
                    } else {
                        search.push(
                            this.props.intl.formatMessage(
                                dataItem.description.props,
                                {APP_NAME}
                            )
                        );
                    }
                }

                return search
                    .join('\n')
                    .toLowerCase()
                    .includes(this.state.filterQuery.toLowerCase());
            });
        }

        return filteredItems;
    }

    scrollToTop () {
        if (this.filteredDataRef) {
            this.filteredDataRef.scrollTop = 0;
        }
    }

    setFilteredDataRef (ref) {
        this.filteredDataRef = ref;
    }

    render () {
        const filteredData = this.state.canDisplay &&
            this.props.data &&
            this.getFilteredData();

        return (
            <Modal
                fullScreen
                contentLabel={this.props.title}
                id={this.props.id}
                onRequestClose={this.handleClose}
                className={classNames({
                    [styles.libraryOpening]: this.state.isOpening,
                    [styles.libraryClosing]: this.state.isClosing
                })}
            >
                {(this.props.filterable || this.props.tags) && (
                    <div className={styles.filterBar}>
                        {this.props.filterable && (
                            <Filter
                                className={classNames(
                                    styles.filterBarItem,
                                    styles.filter
                                )}
                                filterQuery={this.state.filterQuery}
                                inputClassName={styles.filterInput}
                                placeholderText={this.props.intl.formatMessage(
                                    messages.filterPlaceholder
                                )}
                                onChange={this.handleFilterChange}
                                onClear={this.handleFilterClear}
                            />
                        )}

                        {this.props.filterable && this.props.tags && (
                            <Divider
                                className={classNames(
                                    styles.filterBarItem,
                                    styles.divider
                                )}
                            />
                        )}

                        {this.props.tags && (
                            <div className={styles.tagWrapper}>
                                {tagListPrefix.concat(this.props.tags).map(
                                    (tagProps, id) => (
                                        <TagButton
                                            active={
                                                this.state.selectedTag ===
                                                tagProps.tag.toLowerCase()
                                            }
                                            className={classNames(
                                                styles.filterBarItem,
                                                styles.tagButton,
                                                tagProps.className
                                            )}
                                            key={`tag-button-${id}`}
                                            onClick={this.handleTagClick}
                                            {...tagProps}
                                        />
                                    )
                                )}
                            </div>
                        )}
                    </div>
                )}

                <div
                    className={classNames(styles.libraryScrollGrid, {
                        [styles.withFilterBar]:
                            this.props.filterable || this.props.tags
                    })}
                    ref={this.setFilteredDataRef}
                >
                    {filteredData && this.getFilteredData().map(
                        (dataItem, index) => (
                            dataItem === '---' ? (
                                <Separator key={index} />
                            ) : (
                                <LibraryItem
                                    bluetoothRequired={dataItem.bluetoothRequired}
                                    collaborator={dataItem.collaborator}
                                    description={dataItem.description}
                                    disabled={dataItem.disabled}
                                    extensionId={dataItem.extensionId}
                                    href={dataItem.href}
                                    featured={dataItem.featured}
                                    hidden={dataItem.hidden}
                                    iconMd5={
                                        dataItem.costumes ?
                                            dataItem.costumes[0].md5ext :
                                            dataItem.md5ext
                                    }
                                    iconRawURL={dataItem.rawURL}
                                    icons={dataItem.costumes}
                                    id={index}
                                    incompatibleWithScratch={
                                        dataItem.incompatibleWithScratch
                                    }
                                    favorite={this.state.favorites.includes(
                                        dataItem[this.props.persistableKey]
                                    )}
                                    onFavorite={this.handleFavorite}
                                    insetIconURL={dataItem.insetIconURL}
                                    internetConnectionRequired={
                                        dataItem.internetConnectionRequired
                                    }
                                    isPlaying={
                                        this.state.playingItem === index
                                    }
                                    key={
                                        dataItem.key ||
                                        (
                                            typeof dataItem.name === 'string' ?
                                                dataItem.name :
                                                dataItem.rawURL
                                        )
                                    }
                                    name={dataItem.name}
                                    credits={dataItem.credits}
                                    samples={dataItem.samples}
                                    docsURI={dataItem.docsURI}
                                    showPlayButton={this.props.showPlayButton}
                                    onMouseEnter={this.handleMouseEnter}
                                    onMouseLeave={this.handleMouseLeave}
                                    onSelect={this.handleSelect}
                                />
                            )
                        )
                    )}

                    {filteredData && this.props.removedTrademarks && (
                        <React.Fragment>
                            {filteredData.length > 0 && <Separator />}
                            <RemovedTrademarks />
                        </React.Fragment>
                    )}

                    {!filteredData && (
                        <div className={styles.spinnerWrapper}>
                            <Spinner large level="primary" />
                        </div>
                    )}
                </div>

                {this.state.showAddedToast && (
                    <div
                        key={this.state.toastKey}
                        className={classNames(styles.addedToast, {
                            [styles.addedToastClosing]: this.state.isToastClosing
                        })}
                    >
                        <div className={styles.addedToastContent}>
                            <span className={styles.addedToastCheck}>✓</span>
                            <span>Added!</span>
                        </div>
                        <div className={styles.addedToastProgress} />
                    </div>
                )}
            </Modal>
        );
    }
}

LibraryComponent.propTypes = {
    data: PropTypes.oneOfType([
        PropTypes.arrayOf(PropTypes.oneOfType([
            PropTypes.shape({
                md5: PropTypes.string,
                name: PropTypes.oneOfType([
                    PropTypes.string,
                    PropTypes.node
                ]),
                rawURL: PropTypes.string
            }),
            PropTypes.string
        ])),
        PropTypes.instanceOf(Promise)
    ]),
    filterable: PropTypes.bool,
    id: PropTypes.string.isRequired,
    persistableKey: PropTypes.string,
    intl: intlShape.isRequired,
    onItemMouseEnter: PropTypes.func,
    onItemMouseLeave: PropTypes.func,
    onItemSelected: PropTypes.func,
    onRequestClose: PropTypes.func,
    setStopHandler: PropTypes.func,
    showPlayButton: PropTypes.bool,
    tags: PropTypes.arrayOf(PropTypes.shape(TagButton.propTypes)),
    title: PropTypes.string.isRequired,
    removedTrademarks: PropTypes.bool
};

LibraryComponent.defaultProps = {
    filterable: true,
    persistableKey: 'name',
    showPlayButton: false
};

export default injectIntl(LibraryComponent);
