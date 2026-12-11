/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import { useLingui } from '@lingui/react/macro';
import { ListSubheader } from '@/base/components/lists/ListSubheader.tsx';
import { requestManager } from '@/lib/requests/RequestManager.ts';

const names = (items: { name: string }[]): string => items.map((item) => item.name).join(', ');

/**
 * fork: data from other apps' backups (Komikku) that Suwayomi does not use, but keeps and writes back into
 * backups and sync. Read-only; hidden while there is none.
 */
export const KeptBackupDataList = () => {
    const { t } = useLingui();
    const { data } = requestManager.useGetKeptBackupData({ fetchPolicy: 'cache-and-network' });
    const kept = data?.keptBackupData;

    if (!kept) {
        return null;
    }

    const rows = [
        { label: t`Extension repositories`, count: kept.extensionStores.length, details: names(kept.extensionStores) },
        { label: t`Saved searches`, count: kept.savedSearches.length, details: names(kept.savedSearches) },
        { label: t`Source categories`, count: kept.sourceCategories.length, details: names(kept.sourceCategories) },
        { label: t`Feeds`, count: kept.feeds.length, details: '' },
        { label: t`Entries with merged or extra metadata`, count: kept.mangaCount, details: '' },
        { label: t`Other synced items`, count: kept.syncItemCount, details: '' },
    ].filter((row) => row.count > 0);

    if (!rows.length) {
        return null;
    }

    return (
        <List
            subheader={
                <ListSubheader component="div" id="kept-backup-data">
                    {t`Kept from other apps`}
                </ListSubheader>
            }
        >
            <ListItem>
                <ListItemText
                    secondary={t`Restored from a backup of another app (e.g. Komikku). Suwayomi doesn't use this data, but keeps it and writes it back into backups and sync.`}
                />
            </ListItem>
            {rows.map((row) => (
                <ListItem key={row.label}>
                    <ListItemText primary={`${row.label}: ${row.count}`} secondary={row.details || undefined} />
                </ListItem>
            ))}
        </List>
    );
};
