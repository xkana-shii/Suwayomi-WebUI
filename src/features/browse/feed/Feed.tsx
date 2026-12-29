/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import DeleteIcon from '@mui/icons-material/Delete';
import { Link } from 'react-router-dom';
import { useLingui } from '@lingui/react/macro';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { BaseMangaGrid } from '@/features/manga/components/BaseMangaGrid.tsx';
import { EmptyViewAbsoluteCentered } from '@/base/components/feedback/EmptyViewAbsoluteCentered.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { STABLE_EMPTY_ARRAY } from '@/base/Base.constants.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { FetchSourceMangaType } from '@/lib/graphql/generated/graphql-base.types.ts';
import type { FilterChangeInput } from '@/lib/graphql/generated/graphql-base.types.ts';
import type { GetFeedsQuery } from '@/lib/graphql/generated/graphql.ts';

type FeedItem = GetFeedsQuery['feeds'][number];

const FeedRow = ({
    feed,
    sourceName,
    searchName,
    query,
    onDelete,
    onMove,
}: {
    feed: FeedItem;
    sourceName: string;
    searchName?: string;
    query?: string | null;
    onDelete: () => void;
    /** moves the feed one place up (-1) or down (1); null when it can't go that way */
    onMove: { up: (() => void) | null; down: (() => void) | null };
}) => {
    const { t } = useLingui();
    const [filters, setFilters] = useState<FilterChangeInput[] | undefined>(feed.savedSearchId ? undefined : []);

    useEffect(() => {
        if (!feed.savedSearchId) {
            return;
        }

        requestManager
            .getSavedSearchFilters(feed.savedSearchId)
            .response.then(({ data }) => setFilters((data?.savedSearchFilters ?? []) as FilterChangeInput[]))
            .catch(() => setFilters([]));
    }, [feed.savedSearchId]);

    const isSearch = !!feed.savedSearchId;
    const [, results] = requestManager.useGetSourceMangas(
        {
            type: isSearch ? FetchSourceMangaType.Search : FetchSourceMangaType.Latest,
            source: feed.source,
            page: 1,
            ...(isSearch ? { query: query ?? '', filters } : {}),
        },
        1,
        { skipRequest: filters === undefined },
    );
    const { data, isLoading, error } = results[0]!;
    const mangas = data?.fetchSourceManga?.mangas ?? STABLE_EMPTY_ARRAY;

    return (
        <Box sx={{ pb: 2 }}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography
                    variant="h6"
                    component={Link}
                    to={AppRoutes.sources.children.browse.path(feed.source)}
                    sx={{ color: 'inherit', textDecoration: 'none' }}
                >
                    {sourceName}
                    {searchName ? ` · ${searchName}` : ` · ${t`Latest`}`}
                </Typography>
                <Box>
                    <IconButton aria-label={t`Move up`} disabled={!onMove.up} onClick={() => onMove.up?.()}>
                        <ArrowUpwardIcon />
                    </IconButton>
                    <IconButton aria-label={t`Move down`} disabled={!onMove.down} onClick={() => onMove.down?.()}>
                        <ArrowDownwardIcon />
                    </IconButton>
                    <IconButton aria-label={t`Remove`} onClick={onDelete}>
                        <DeleteIcon />
                    </IconButton>
                </Box>
            </Stack>
            {error ? (
                <Typography color="error" variant="body2">
                    {getErrorMessage(error)}
                </Typography>
            ) : (
                <BaseMangaGrid
                    gridWrapperProps={{ sx: { px: 0 } }}
                    mangas={mangas}
                    isLoading={isLoading}
                    hasNextPage={false}
                    loadMore={() => undefined}
                    horizontal
                    noFaces
                    inLibraryIndicator
                    message={t`No manga found`}
                />
            )}
        </Box>
    );
};

const AddFeedDialog = ({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) => {
    const { t } = useLingui();
    const { data: sourceData } = requestManager.useGetSourceList();
    const sources = sourceData?.sources.nodes ?? STABLE_EMPTY_ARRAY;
    const [source, setSource] = useState('');
    const [search, setSearch] = useState('latest');
    const { data: searchData } = requestManager.useGetSavedSearches(source || undefined, { skip: !source });
    const searches = source ? (searchData?.savedSearches ?? STABLE_EMPTY_ARRAY) : STABLE_EMPTY_ARRAY;

    const add = () =>
        requestManager
            .addFeed({
                source,
                global: true,
                savedSearchId: search === 'latest' ? undefined : Number(search),
            })
            .response.then(() => {
                onAdded();
                onClose();
            })
            .catch((e) => Notifications.error(t`Failed to save changes`, getErrorMessage(e)));

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle>{t`Add a feed`}</DialogTitle>
            <DialogContent>
                <Stack spacing={2} sx={{ pt: 1 }}>
                    <TextField
                        select
                        label={t`Source`}
                        value={source}
                        onChange={(e) => {
                            setSource(e.target.value);
                            setSearch('latest');
                        }}
                    >
                        {sources.map((item) => (
                            <MenuItem key={item.id} value={item.id}>
                                {item.displayName}
                            </MenuItem>
                        ))}
                    </TextField>
                    <TextField select label={t`Shows`} value={search} onChange={(e) => setSearch(e.target.value)}>
                        <MenuItem value="latest">{t`Latest`}</MenuItem>
                        {searches.map((item) => (
                            <MenuItem key={item.id} value={String(item.id)}>
                                {item.name}
                            </MenuItem>
                        ))}
                    </TextField>
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>{t`Cancel`}</Button>
                <Button onClick={add} disabled={!source}>
                    {t`Add`}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export const Feed = () => {
    const { t } = useLingui();
    const [isAdding, setIsAdding] = useState(false);
    const { data, loading, refetch } = requestManager.useGetFeeds();
    const { data: sourceData } = requestManager.useGetSourceList();
    const { data: searchData } = requestManager.useGetSavedSearches();
    const feeds = data?.feeds ?? STABLE_EMPTY_ARRAY;
    const sources = sourceData?.sources.nodes ?? STABLE_EMPTY_ARRAY;
    const searches = searchData?.savedSearches ?? STABLE_EMPTY_ARRAY;

    const remove = (id: number) =>
        requestManager
            .deleteFeed(id)
            .response.then(() => refetch())
            .catch((e) => Notifications.error(t`Failed to save changes`, getErrorMessage(e)));

    const move = (index: number, by: number) => {
        const ids = feeds.map((feed) => feed.id);
        [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
        requestManager
            .reorderFeeds(ids)
            .response.then(() => refetch())
            .catch((e) => Notifications.error(t`Failed to save changes`, getErrorMessage(e)));
    };

    if (loading) {
        return <LoadingPlaceholder />;
    }

    return (
        <Box sx={{ p: 2 }}>
            <Stack direction="row" sx={{ justifyContent: 'flex-end', pb: 1 }}>
                <Button startIcon={<AddIcon />} onClick={() => setIsAdding(true)}>
                    {t`Add a feed`}
                </Button>
            </Stack>
            {!feeds.length && <EmptyViewAbsoluteCentered message={t`No feeds yet`} />}
            {feeds.map((feed, index) => {
                const search = searches.find((item) => item.id === feed.savedSearchId);
                return (
                    <FeedRow
                        key={feed.id}
                        feed={feed}
                        sourceName={sources.find((source) => source.id === feed.source)?.displayName ?? feed.source}
                        searchName={search?.name}
                        query={search?.query}
                        onDelete={() => remove(feed.id)}
                        onMove={{
                            up: index > 0 ? () => move(index, -1) : null,
                            down: index < feeds.length - 1 ? () => move(index, 1) : null,
                        }}
                    />
                );
            })}
            <AddFeedDialog open={isAdding} onClose={() => setIsAdding(false)} onAdded={() => refetch()} />
        </Box>
    );
};
