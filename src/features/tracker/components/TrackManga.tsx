/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { UnifiedTrackerCard } from '@/features/tracker/components/cards/UnifiedTrackerCard.tsx';
import { TrackerIconRow } from '@/features/tracker/components/TrackerIconRow.tsx';
import { useGetMangaMetadata, updateMangaMetadata } from '@/features/manga/services/MangaMetadata.ts';
import { useMetadataServerSettings } from '@/features/settings/services/ServerSettingsMetadata.ts';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import { useEffect, useMemo, useRef, useState } from 'react';
import DialogContent from '@mui/material/DialogContent';
import { useLingui } from '@lingui/react/macro';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { Trackers } from '@/features/tracker/services/Trackers.ts';
import { TrackerCard, TrackerMode } from '@/features/tracker/components/cards/TrackerCard.tsx';
import type {
    GetMangaMetaQuery,
    GetMangaMetaQueryVariables,
    GetMangaTrackRecordsQuery,
    GetTrackersBindQuery,
} from '@/lib/graphql/generated/graphql.ts';
import { GET_TRACKERS_BIND } from '@/lib/graphql/tracker/TrackerQuery.ts';
import { GET_MANGA_META, GET_MANGA_TRACK_RECORDS } from '@/lib/graphql/manga/MangaQuery.ts';
import type { MangaIdInfo, MangaTitleInfo } from '@/features/manga/Manga.types.ts';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { EmptyView } from '@/base/components/feedback/EmptyView.tsx';
import { STABLE_EMPTY_ARRAY } from '@/base/Base.constants.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { defaultPromiseErrorHandler } from '@/lib/DefaultPromiseErrorHandler.ts';

const getTrackerMode = (id: number, trackersInUse: number[], searchModeForTracker?: number): TrackerMode => {
    if (id === searchModeForTracker) {
        return TrackerMode.SEARCH;
    }

    if (trackersInUse.includes(id)) {
        return TrackerMode.INFO;
    }

    return TrackerMode.UNTRACKED;
};

export const TrackManga = ({ manga }: { manga: MangaIdInfo & MangaTitleInfo }) => {
    const { t } = useLingui();
    const navigate = useNavigate();

    const [searchModeForTracker, setSearchModeForTracker] = useState<number>();

    const trackerList = requestManager.useGetTrackerList<GetTrackersBindQuery>(GET_TRACKERS_BIND);
    const trackers = trackerList.data?.trackers.nodes ?? STABLE_EMPTY_ARRAY;

    const mangaTrackRecordsList = requestManager.useGetManga<GetMangaTrackRecordsQuery>(
        GET_MANGA_TRACK_RECORDS,
        manga.id,
    );
    const mangaTrackRecords = mangaTrackRecordsList.data?.manga.trackRecords.nodes ?? STABLE_EMPTY_ARRAY;

    const loggedInTrackers = Trackers.getLoggedIn(trackers);
    const trackersInUse = Trackers.getLoggedIn(Trackers.getTrackers(mangaTrackRecords, trackers));
    const trackersInUseIds = Trackers.getIds(trackersInUse);

    const isSearchActive = searchModeForTracker !== undefined;
    const OptionalDialogContent = useMemo(() => (isSearchActive ? Box : DialogContent), [isSearchActive]);

    const loading = trackerList.loading || mangaTrackRecordsList.loading;
    const error = trackerList.error ?? mangaTrackRecordsList.error;

    useEffect(() => {
        if (!loading && !error && !trackersInUse.length && !loggedInTrackers.length) {
            navigate(AppRoutes.settings.children.tracking.path);
        }
    }, [loading]);

    const fetchedLatestTrackDataRef = useRef(false);
    useEffect(() => {
        if (!mangaTrackRecords.length || fetchedLatestTrackDataRef.current) {
            return;
        }

        fetchedLatestTrackDataRef.current = true;
        Promise.all(
            mangaTrackRecords
                .filter((trackRecord) => trackersInUseIds.includes(trackRecord.trackerId))
                .map((trackRecord) => requestManager.fetchTrackBind(trackRecord.id).response),
        ).catch((e) => Notifications.error(t`Could not load latest track info from tracker`, getErrorMessage(e)));
    }, [mangaTrackRecords]);

    const bound = loggedInTrackers.flatMap((tracker) => {
        const record = trackersInUseIds.includes(tracker.id)
            ? Trackers.getTrackRecordFor(tracker, mangaTrackRecords)
            : undefined;
        return record ? [{ tracker, record }] : [];
    });
    const untracked = loggedInTrackers.filter((tracker) => !trackersInUseIds.includes(tracker.id));
    const isUnified = bound.length >= 2;

    const { data: metaData } = requestManager.useGetManga<GetMangaMetaQuery, GetMangaMetaQueryVariables>(
        GET_MANGA_META,
        manga.id,
    );
    const metaManga = metaData?.manga ?? { id: manga.id, meta: STABLE_EMPTY_ARRAY };
    const mangaMeta = useGetMangaMetadata(metaManga);
    const {
        settings: { preferredMetadataTrackerId },
    } = useMetadataServerSettings();
    const togglePreferred = (tracker: { id: number }) => {
        if (!metaData) {
            return;
        }
        updateMangaMetadata(
            metaManga,
            'preferredTrackerId',
            mangaMeta.preferredTrackerId === tracker.id ? 0 : tracker.id,
        ).catch((e) => Notifications.error(t`Failed to save changes`, getErrorMessage(e)));
    };

    const trackerComponents = useMemo(
        () =>
            loggedInTrackers.map((tracker) => {
                const mode = getTrackerMode(tracker.id, trackersInUseIds, searchModeForTracker);
                const trackRecord = Trackers.getTrackRecordFor(tracker, mangaTrackRecords);

                const isSearchForTracker = mode === TrackerMode.SEARCH;
                if (isSearchActive ? !isSearchForTracker : mode === TrackerMode.UNTRACKED) {
                    return null;
                }

                return (
                    <TrackerCard
                        key={tracker.id}
                        tracker={tracker}
                        manga={manga}
                        trackRecord={trackRecord}
                        mode={mode}
                        setSearchMode={(id) => setSearchModeForTracker(id)}
                    />
                );
            }),
        [trackersInUseIds, searchModeForTracker, mangaTrackRecords],
    );

    if (error) {
        return (
            <EmptyView
                message={t`Unable to load data`}
                messageExtra={getErrorMessage(error)}
                retry={() => {
                    if (trackerList.error) {
                        trackerList.refetch().catch(defaultPromiseErrorHandler('TrackManga::refetch: trackerList'));
                    }

                    if (mangaTrackRecordsList.error) {
                        mangaTrackRecordsList
                            .refetch()
                            .catch(defaultPromiseErrorHandler('TrackManga::refetch: mangaTrackRecordsList'));
                    }
                }}
            />
        );
    }

    if (loading) {
        return <LoadingPlaceholder />;
    }

    if (!isSearchActive) {
        return (
            <OptionalDialogContent
                sx={{
                    padding: 0,
                    // MUI adds a bottom padding to the last child of type CardContent which can only be removed via actual css styling
                    // do it here, so it is done in one place for all track related CardContent components
                    '.MuiPaper-root .MuiCardContent-root': { paddingBottom: '0' },
                }}
            >
                {/* fork (Komikku port): several linked trackers share one card, unlinked ones are only icons */}
                {isUnified ? (
                    <UnifiedTrackerCard
                        mangaId={manga.id}
                        bound={bound}
                        untracked={untracked}
                        preferredId={mangaMeta.preferredTrackerId || preferredMetadataTrackerId}
                        onSearch={setSearchModeForTracker}
                        onTogglePreferred={togglePreferred}
                    />
                ) : (
                    <>
                        {trackerComponents}
                        <Box sx={{ p: 2 }}>
                            <TrackerIconRow
                                icons={untracked.map((tracker) => ({
                                    id: tracker.id,
                                    name: tracker.name,
                                    icon: tracker.icon,
                                    badge: 'untracked',
                                    onPress: () => setSearchModeForTracker(tracker.id),
                                }))}
                            />
                        </Box>
                    </>
                )}
            </OptionalDialogContent>
        );
    }

    return trackerComponents;
};
