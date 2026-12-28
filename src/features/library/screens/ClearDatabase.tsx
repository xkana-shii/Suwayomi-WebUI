/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { useState } from 'react';
import { useQuery } from '@apollo/client/react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import FlipToBackIcon from '@mui/icons-material/FlipToBack';
import SelectAllIcon from '@mui/icons-material/SelectAll';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { EmptyViewAbsoluteCentered } from '@/base/components/feedback/EmptyViewAbsoluteCentered.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { ListCardAvatar } from '@/base/components/lists/cards/ListCardAvatar.tsx';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { useAppTitleAndAction } from '@/features/navigation-bar/hooks/useAppTitleAndAction.ts';
import { GET_SOURCES_WITH_COUNTS } from '@/lib/graphql/source/SourceQuery.ts';
import { CLEAR_DATABASE } from '@/lib/graphql/server/ServerInfoMutation.ts';
import type { GetSourcesWithCountsQuery } from '@/lib/graphql/generated/graphql.ts';

type SourceWithCount = GetSourcesWithCountsQuery['sources']['nodes'][number];

const iconFor = (source: SourceWithCount): string => {
    const path =
        source.iconUrl ??
        (source.extension ? `/api/v1/extension/icon/${encodeURIComponent(source.extension.pkgName)}` : '');
    return path ? requestManager.getValidImgUrlFor(path) : '';
};

/**
 * fork (Komikku port of ClearDatabaseScreen): removes the entries that are in no library, per source, optionally keeping
 * those with read chapters.
 */
export const ClearDatabase = () => {
    const { t } = useLingui();
    const { data, loading, error, refetch } = useQuery<GetSourcesWithCountsQuery>(GET_SOURCES_WITH_COUNTS, {
        client: requestManager.graphQLClient.client,
        fetchPolicy: 'network-only',
    });
    const [selection, setSelection] = useState<string[]>([]);
    const [isConfirming, setIsConfirming] = useState(false);
    const [keepRead, setKeepRead] = useState(true);
    const [isDeleting, setIsDeleting] = useState(false);

    const sources = (data?.sources.nodes ?? [])
        .filter((source) => source.nonLibraryCount > 0)
        .toSorted((a, b) => a.name.localeCompare(b.name));
    const ids = sources.map((source) => String(source.id));
    const selected = selection.filter((id) => ids.includes(id));

    useAppTitleAndAction(
        t`Clear database`,
        sources.length ? (
            <>
                <IconButton
                    color="inherit"
                    title={t`Select all`}
                    aria-label={t`Select all`}
                    onClick={() => setSelection(ids)}
                >
                    <SelectAllIcon />
                </IconButton>
                <IconButton
                    color="inherit"
                    title={t`Invert selection`}
                    aria-label={t`Invert selection`}
                    onClick={() => setSelection(ids.filter((id) => !selected.includes(id)))}
                >
                    <FlipToBackIcon />
                </IconButton>
            </>
        ) : undefined,
        [sources.length, selected.length],
    );

    const remove = async () => {
        setIsDeleting(true);
        try {
            await requestManager.graphQLClient.client.mutate({
                mutation: CLEAR_DATABASE,
                variables: { input: { keepReadManga: keepRead, sourceIds: selected } },
            });
            Notifications.success(t`Entries deleted`);
            setSelection([]);
            setIsConfirming(false);
            await refetch();
            await requestManager.graphQLClient.client.refetchQueries({ include: 'active' });
        } catch (e) {
            Notifications.error(t`Could not clear database`, getErrorMessage(e));
        } finally {
            setIsDeleting(false);
        }
    };

    if (error) {
        return (
            <EmptyViewAbsoluteCentered
                message={t`Unable to load data`}
                messageExtra={getErrorMessage(error)}
                retry={() => refetch()}
            />
        );
    }

    if (loading && !data) {
        return <LoadingPlaceholder />;
    }

    if (!sources.length) {
        return <EmptyViewAbsoluteCentered message={t`Database is clean`} />;
    }

    return (
        <Stack sx={{ height: '100%' }}>
            <List sx={{ flexGrow: 1, overflow: 'auto', pt: 0 }}>
                {sources.map((source) => {
                    const id = String(source.id);
                    const isSelected = selected.includes(id);
                    const count = source.nonLibraryCount;
                    return (
                        <ListItemButton
                            key={id}
                            selected={isSelected}
                            onClick={() =>
                                setSelection(isSelected ? selected.filter((other) => other !== id) : [...selected, id])
                            }
                        >
                            <ListItemAvatar>
                                <ListCardAvatar
                                    iconUrl={iconFor(source)}
                                    alt={source.name}
                                    slots={{
                                        avatarProps: { sx: { width: 40, height: 40 } },
                                        spinnerImageProps: { ignoreQueue: true },
                                    }}
                                />
                            </ListItemAvatar>
                            <ListItemText
                                primary={source.name}
                                secondary={plural(count, { one: '# entry', other: '# entries' })}
                            />
                            <Checkbox edge="end" checked={isSelected} tabIndex={-1} disableRipple />
                        </ListItemButton>
                    );
                })}
            </List>
            <Paper square elevation={3} sx={{ p: 1.5 }}>
                <Button fullWidth variant="contained" disabled={!selected.length} onClick={() => setIsConfirming(true)}>
                    {t`Delete`}
                </Button>
            </Paper>

            <Dialog open={isConfirming} onClose={() => !isDeleting && setIsConfirming(false)}>
                <DialogTitle>{t`Are you sure?`}</DialogTitle>
                <DialogContent>
                    <DialogContentText>{t`You're about to remove entries from the database`}</DialogContentText>
                    <Stack direction="row" sx={{ alignItems: 'center', mt: 1 }}>
                        <Box sx={{ flexGrow: 1 }}>{t`Keep entries with read chapters`}</Box>
                        <Switch
                            checked={keepRead}
                            disabled={isDeleting}
                            onChange={(e) => setKeepRead(e.target.checked)}
                        />
                    </Stack>
                    {!keepRead && (
                        <Typography variant="body2" color="error">
                            {t`Read chapters and progress of non-library entries will be lost`}
                        </Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button disabled={isDeleting} onClick={() => setIsConfirming(false)}>
                        {t`Cancel`}
                    </Button>
                    <Button disabled={isDeleting} onClick={remove}>
                        {isDeleting ? t`Deleting…` : t`Ok`}
                    </Button>
                </DialogActions>
            </Dialog>
        </Stack>
    );
};
