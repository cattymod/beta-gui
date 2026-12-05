import React from 'react';
import {FormattedMessage} from 'react-intl';
import styles from './removed-trademarks.css';

const RemovedTrademarks = () => (
<div className={styles.removedTrademarks}>
    Some items that contained Scratch trademarks are no longer listed here.
    However, you could{' '}
    <a
        href="https://scratch.mit.edu/projects/1448168447/editor/"
        target="_blank"
        rel="noopener noreferrer"
    >
        download them
    </a>.
</div>);

export default RemovedTrademarks;
