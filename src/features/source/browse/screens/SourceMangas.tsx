/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import type { MessageDescriptor } from '@lingui/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import IconButton from '@mui/material/IconButton';
import SettingsIcon from '@mui/icons-material/Settings';
import LibraryAddIcon from '@mui/icons-material/LibraryAdd';
import { useQueryParam, StringParam } from 'use-query-params';
import Link from '@mui/material/Link';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { styled } from '@mui/material/styles';
import FavoriteIcon from '@mui/icons-material/Favorite';
import NewReleasesIcon from '@mui/icons-material/NewReleases';
import FilterListIcon from '@mui/icons-material/FilterList';
import { useLingui } from '@lingui/react/macro';
import { msg } from '@lingui/core/macro';
import { CustomTooltip } from '@/base/components/CustomTooltip.tsx';
import type { AbortableApolloUseMutationPaginatedResponse } from '@/lib/requests/RequestManager.ts';
import { requestManager, SPECIAL_ED_SOURCES } from '@/lib/requests/RequestManager.ts';
import { SourceGridLayout } from '@/features/source/components/SourceGridLayout.tsx';
import { AppbarSearch } from '@/base/components/AppbarSearch.tsx';
import { SourceOptions } from '@/features/source/browse/components/SourceOptions.tsx';
import { BaseMangaGrid } from '@/features/manga/components/BaseMangaGrid.tsx';
import type {
    GetSourceBrowseQuery,
    GetSourceBrowseQueryVariables,
    GetSourceMangasFetchMutation,
    GetSourceMangasFetchMutationVariables,
} from '@/lib/graphql/generated/graphql.ts';
import {
    updateMetadataServerSettings,
    useMetadataServerSettings,
} from '@/features/settings/services/ServerSettingsMetadata.ts';
import { useLocalStorage, useSessionStorage } from '@/base/hooks/useStorage.tsx';
import { MANGA_GRID_SNAPSHOT_KEY } from '@/features/manga/components/MangaGrid.tsx';
import { createUpdateSourceMetadata, useGetSourceMetadata } from '@/features/source/services/SourceMetadata.ts';
import type { IPos, ISourceMetadata, RouteStateSourceBrowse, SourceIdInfo } from '@/features/source/Source.types.ts';
import { SourceContentType } from '@/features/source/Source.types.ts';
import { defaultPromiseErrorHandler } from '@/lib/DefaultPromiseErrorHandler.ts';
import { EmptyView } from '@/base/components/feedback/EmptyView.tsx';
import { EmptyViewAbsoluteCentered } from '@/base/components/feedback/EmptyViewAbsoluteCentered.tsx';
import type { MangaIdInfo } from '@/features/manga/Manga.types.ts';
import { GridLayout, SearchParam } from '@/base/Base.types';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { Sources } from '@/features/source/services/Sources.ts';
import { STABLE_EMPTY_ARRAY, STABLE_EMPTY_OBJECT } from '@/base/Base.constants.ts';
import { useAppTitleAndAction } from '@/features/navigation-bar/hooks/useAppTitleAndAction.ts';
import { VirtuosoUtil } from '@/lib/virtuoso/Virtuoso.util.tsx';
import { IconWebView } from '@/assets/icons/IconWebView.tsx';
import { MigrationManager } from '@/features/migration/MigrationManager.ts';
import { ReactRouter } from '@/lib/react-router/ReactRouter.ts';
import { filterChangesToIpos, iposToFilterChanges } from '@/features/source/browse/SavedSearches.utils.ts';
import { OffsetComponent } from '@/base/components/OffsetComponent.tsx';
import { GET_SOURCE_BROWSE } from '@/lib/graphql/source/SourceQuery.ts';
import { Notifications } from '@/base/notification/Notifications.ts';

// Selection related imports
import { useSelectableCollection } from '@/base/collection/hooks/useSelectableCollection.ts';
import { SelectableCollectionSelectMode } from '@/base/collection/components/SelectableCollectionSelectMode.tsx';

const DEFAULT_SOURCE: SourceIdInfo = { id: '-1' };

const ContentTypeMenu = styled('div')(({ theme }) => ({
    display: 'flex',
    width: '100%',
    padding: theme.spacing(1),
    gap: theme.spacing(1),
    backgroundColor: theme.vars.palette.background.default,
}));

const ContentTypeButton = styled(Button)(() => ({}));

const StyledGridWrapper = styled(Box)(() => ({
    minHeight: '100%',
    position: 'relative',
}));

const SOURCE_CONTENT_TYPE_TO_ERROR_MSG_KEY: { [contentType in SourceContentType]: MessageDescriptor } = {
    [SourceContentType.POPULAR]: msg`No manga found`,
    [SourceContentType.LATEST]: msg`No manga found`,
    [SourceContentType.SEARCH]: msg`No manga matches this filter`,
};

const getUniqueMangas = <Manga extends MangaIdInfo>(mangas: Manga[]): Manga[] => {
    const mangaIdToManga: Record<string, Manga> = {};
    const uniqueMangas: Manga[] = [];

    mangas.forEach((manga) => {
        const isDuplicate = !!mangaIdToManga[manga.id];
        if (!isDuplicate) {
            mangaIdToManga[manga.id] = manga;
            uniqueMangas.push(manga);
        }
    });

    return uniqueMangas;
};

const useSourceManga = (
    sourceId: string,
    contentType: SourceContentType,
    searchTerm: string | null | undefined,
    filters: IPos[],
    initialPages: number,
    hideLibraryEntries: boolean,
    mangaId?: MangaIdInfo['id'],
): [
    AbortableApolloUseMutationPaginatedResponse<GetSourceMangasFetchMutation, GetSourceMangasFetchMutationVariables>[0],
    AbortableApolloUseMutationPaginatedResponse<
        GetSourceMangasFetchMutation,
        GetSourceMangasFetchMutationVariables
    >[1][number] & { filteredOutAllItemsOfFetchedPage: boolean },
] => {
    let result: AbortableApolloUseMutationPaginatedResponse<
        GetSourceMangasFetchMutation,
        GetSourceMangasFetchMutationVariables
    >;

    switch (contentType) {
        case SourceContentType.POPULAR:
            result = requestManager.useGetSourcePopularMangas(sourceId, initialPages);
            break;
        case SourceContentType.LATEST:
            result = requestManager.useGetSourceLatestMangas(sourceId, initialPages);
            break;
        case SourceContentType.SEARCH:
            result = requestManager.useSourceSearch(
                sourceId,
                searchTerm ?? '',
                iposToFilterChanges(filters),
                initialPages,
            );
            break;
        default:
            throw new Error(`Unknown ContentType "${contentType}"`);
    }

    const pages = result[1]!;
    const lastLoadedPageIndex = pages.findLastIndex((page) => !!page.data?.fetchSourceManga);
    const lastLoadedPage = pages[lastLoadedPageIndex];

    const isPageLoading = pages.slice(-1)[0].isLoading;
    let filteredOutAllItemsOfFetchedPage = !isPageLoading;
    const items = useMemo(() => {
        type FetchItemsResult = NonNullable<GetSourceMangasFetchMutation['fetchSourceManga']>['mangas'];
        let allItems: FetchItemsResult = [];

        pages.forEach((page, index) => {
            const pageItems = page.data?.fetchSourceManga?.mangas ?? [];
            const nonLibraryPageItems = pageItems.filter(
                (item) => item.id !== mangaId && (!hideLibraryEntries || !item.inLibrary),
            );
            const uniqueItems = getUniqueMangas([...allItems, ...nonLibraryPageItems]);

            const isLastPage = !isPageLoading && pages.length === index + 1;
            filteredOutAllItemsOfFetchedPage = isLastPage && !nonLibraryPageItems.length && !!pageItems.length;
            allItems = uniqueItems;
        });

        return allItems;
    }, [pages, hideLibraryEntries]);

    if (lastLoadedPageIndex === -1) {
        return [result[0], { ...result[1][result[1].length - 1], filteredOutAllItemsOfFetchedPage }];
    }

    return [
        result[0],
        {
            ...pages[pages.length - 1],
            data: {
                __typename: 'Mutation',
                ...lastLoadedPage!.data,
                fetchSourceManga: {
                    __typename: 'FetchSourceMangaPayload',
                    ...lastLoadedPage!.data!.fetchSourceManga,
                    hasNextPage:
                        pages.length > lastLoadedPageIndex + 1
                            ? false
                            : !!lastLoadedPage!.data!.fetchSourceManga?.hasNextPage,
                    mangas: items,
                },
            },
            filteredOutAllItemsOfFetchedPage,
        },
    ];
};

export function SourceMangas() {
    const { t } = useLingui();

    const { sourceId } = useParams<{ sourceId: string }>();

    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { key: locationKey, state: locationState } = location;
    const {
        contentType: initialContentType = SourceContentType.POPULAR,
        clearCache = false,
        mode = 'source',
        mangaId,
    } = useLocation<RouteStateSourceBrowse>().state ?? STABLE_EMPTY_OBJECT;

    const {
        settings: { hideLibraryEntries },
    } = useMetadataServerSettings();

    const [sourceGridLayout] = useLocalStorage('source-grid-layout', GridLayout.Compact);
    const [query] = useQueryParam(SearchParam.QUERY, StringParam);
    const [currentFiltersToApply, setCurrentFiltersToApply] = useSessionStorage<IPos[] | undefined>(
        `source-mangas-${sourceId}-filters`,
        [],
    );
    const [filtersToApply, setLocationFiltersToApply] = useSessionStorage<IPos[]>(
        `source-mangas-location-${locationKey}-${sourceId}-filters`,
        currentFiltersToApply ?? STABLE_EMPTY_ARRAY,
    );
    const [dialogFiltersToApply, setDialogFiltersToApply] = useState<IPos[]>(filtersToApply);
    const [currentContentType, setCurrentContentType] = useSessionStorage<SourceContentType | undefined>(
        `source-mangas-${sourceId}-content-type`,
        initialContentType,
    );
    const [contentType, setLocationContentType] = useSessionStorage(
        `source-mangas-location-${locationKey}-${sourceId}-content-type`,
        query ? SourceContentType.SEARCH : currentContentType!,
    );

    const { key: persistedGridStateKey, deleteState: deletePersistedGridState } =
        VirtuosoUtil.usePersistState(MANGA_GRID_SNAPSHOT_KEY);
    const scrollToTop = useCallback(() => {
        deletePersistedGridState();
        window.scrollTo(0, 0);
    }, [persistedGridStateKey]);

    const currentQuery = useRef(query);
    const currentAbortRequest = useRef<(reason: any) => void>(() => {});

    const didSearchChange = currentQuery.current !== query;
    if (didSearchChange && contentType === SourceContentType.SEARCH) {
        currentQuery.current = query;
        currentAbortRequest.current(new Error(`SourceMangas(${sourceId}): search string changed`));
        scrollToTop();
    }

    useEffect(
        () => () => {
            setCurrentFiltersToApply(undefined);
            setCurrentContentType(undefined);
        },
        [sourceId],
    );

    const setFiltersToApply = (filters: IPos[]) => {
        setCurrentFiltersToApply(filters);
        setLocationFiltersToApply(filters);
        scrollToTop();
    };

    const setContentType = (newContentType: SourceContentType) => {
        setCurrentContentType(newContentType);
        setLocationContentType(newContentType);
    };

    const gridKey = `${contentType}${JSON.stringify(filtersToApply)}${query}`;

    const [
        loadPage,
        { data, error, isLoading: loading, size: lastPageNum, abortRequest, filteredOutAllItemsOfFetchedPage },
    ] = useSourceManga(sourceId, contentType, query, filtersToApply, 1, hideLibraryEntries, mangaId);
    currentAbortRequest.current = abortRequest;
    const mangas = data?.fetchSourceManga?.mangas ?? STABLE_EMPTY_ARRAY;
    const hasNextPage = !!data?.fetchSourceManga?.hasNextPage;
    const isLoading = loading || (filteredOutAllItemsOfFetchedPage && hasNextPage);
    const { data: sourceData } = requestManager.useGetSource<GetSourceBrowseQuery, GetSourceBrowseQueryVariables>(
        GET_SOURCE_BROWSE,
        sourceId,
    );
    const source = sourceData?.source;

    // ---------- Selection setup ----------
    const sourceMangaIds = useMemo(() => mangas.map((m) => m.id), [mangas]);
    const [isSelectModeActive, setIsSelectModeActive] = useState(false);

    const {
        areNoItemsForKeySelected,
        areAllItemsForKeySelected,
        selectedItemIds,
        handleSelectAll,
        handleSelection,
        clearSelection,
    } = useSelectableCollection<number, string>(mangas.length, {
        itemIds: sourceMangaIds,
        currentKey: sourceId?.toString() ?? 'default',
        initialState: undefined,
    });

    const areNoItemsSelected = areNoItemsForKeySelected;
    const areAllItemsSelected = areAllItemsForKeySelected;

    const handleSelect = useCallback(
        (id: number, selected: boolean, selectOptions?: { selectRange?: boolean; key?: string }) => {
            setIsSelectModeActive(!!(selectedItemIds.length + (selected ? 1 : -1)));
            handleSelection(id, selected, selectOptions);
        },
        [selectedItemIds.length, handleSelection],
    );
    // ---------- end selection setup ----------

    const filters = source?.filters ?? STABLE_EMPTY_ARRAY;
    // fork: the searches are kept by the server, so Komikku has them too; the ones this browser kept in the source's
    // metadata are moved there once
    const { data: savedSearchData, refetch: refetchSavedSearches } = requestManager.useGetSavedSearches(
        sourceId ?? '-1',
    );
    const serverSearches = savedSearchData?.savedSearches;
    const { savedSearches: legacySavedSearches = {} } = useGetSourceMetadata(source ?? DEFAULT_SOURCE);
    const updateSourceMetadata = createUpdateSourceMetadata<'savedSearches'>(source ?? { id: '-1' }, (e) =>
        Notifications.error(t`Failed to save changes`, getErrorMessage(e)),
    );
    const savedSearches = useMemo(
        () =>
            Object.fromEntries(
                (serverSearches ?? []).map((search) => [search.name, { query: search.query ?? undefined }]),
            ) as ISourceMetadata['savedSearches'],
        [serverSearches],
    );

    useEffect(() => {
        const legacy = Object.entries(legacySavedSearches);
        if (!serverSearches || !source || !legacy.length) {
            return;
        }

        Promise.all(
            legacy
                .filter(([name]) => !serverSearches.some((search) => search.name === name))
                .map(
                    ([name, legacySearch]) =>
                        requestManager.saveSearch({
                            source: source.id,
                            name,
                            query: legacySearch.query,
                            filters: iposToFilterChanges(legacySearch.filters ?? []),
                        }).response,
                ),
        )
            .then(() => updateSourceMetadata('savedSearches', {}))
            .then(() => refetchSavedSearches())
            .catch(defaultPromiseErrorHandler('SourceMangas::moveSavedSearches'));
    }, [serverSearches, source?.id, legacySavedSearches]);

    const selectSavedSearch = useCallback(
        (savedSearch: string) => {
            const search = serverSearches?.find((item) => item.name === savedSearch);
            if (!search) {
                return;
            }

            requestManager
                .getSavedSearchFilters(search.id)
                .response.then(({ data: filtersData }) => {
                    const savedSearchFilters = filterChangesToIpos(filtersData?.savedSearchFilters ?? []);
                    setDialogFiltersToApply(savedSearchFilters);
                    setFiltersToApply(savedSearchFilters);

                    if (search.query) {
                        searchParams.set(SearchParam.QUERY, search.query);
                        setSearchParams(searchParams);
                    }
                })
                .catch(defaultPromiseErrorHandler('SourceMangas::selectSavedSearch'));
        },
        [serverSearches, locationState],
    );

    const handleSavedSearchesUpdate = useCallback(
        (savedSearch: string, updateType: 'create' | 'delete') => {
            const request =
                updateType === 'delete'
                    ? requestManager.deleteSavedSearch(
                          serverSearches?.find((item) => item.name === savedSearch)?.id ?? -1,
                      ).response
                    : requestManager.saveSearch({
                          source: source?.id ?? sourceId ?? '-1',
                          name: savedSearch,
                          query: query ?? undefined,
                          filters: iposToFilterChanges(dialogFiltersToApply),
                      }).response;

            request
                .then(() => refetchSavedSearches())
                .catch((e) => Notifications.error(t`Failed to save changes`, getErrorMessage(e)));
        },
        [serverSearches, query, dialogFiltersToApply, source?.id],
    );

    const message = !isLoading ? t(SOURCE_CONTENT_TYPE_TO_ERROR_MSG_KEY[contentType]) : undefined;
    const isLocalSource = sourceId === Sources.LOCAL_SOURCE_ID;
    const messageExtra = isLocalSource ? (
        <>
            <span>{t`Check out`} </span>
            <Link href="https://github.com/Suwayomi/Suwayomi-Server/wiki/Local-Source" target="_blank" rel="noreferrer">
                {t`Local source guide`}
            </Link>
        </>
    ) : undefined;

    const updateContentType = useCallback(
        (newContentType: SourceContentType, newSearch?: string | null) => {
            setContentType(newContentType);
            scrollToTop();

            if (query && !newSearch) {
                navigate(
                    {
                        pathname: '',
                    },
                    {
                        state: {
                            ...locationState,
                            ...AppRoutes.sources.children.browse.state({ contentType: newContentType }),
                        },
                    },
                );
            }
        },
        [setContentType, query, scrollToTop],
    );

    const setSearchContentType = !!query && contentType !== SourceContentType.SEARCH;
    if (setSearchContentType) {
        updateContentType(SourceContentType.SEARCH, query);
    }

    const loadMore = useCallback(() => {
        if (!hasNextPage) {
            return;
        }

        loadPage(lastPageNum + 1);
    }, [lastPageNum, hasNextPage, contentType]);

    const resetFilters = () => {
        setDialogFiltersToApply([]);
        setFiltersToApply([]);
    };

    useEffect(() => {
        updateMetadataServerSettings('lastUsedSourceId', sourceId).catch(
            defaultPromiseErrorHandler('SourceMangas::setLastUsedSourceId'),
        );
    }, [sourceId]);

    useEffect(() => {
        if (filteredOutAllItemsOfFetchedPage && hasNextPage && !loading) {
            loadPage(lastPageNum + 1);
        }
    }, [filteredOutAllItemsOfFetchedPage, loading]);

    useEffect(() => {
        if (!clearCache) {
            return;
        }

        const requiresClear = SPECIAL_ED_SOURCES.REVALIDATION_UNSUPPORTED.includes(sourceId);
        if (!requiresClear) {
            return;
        }

        requestManager.clearBrowseCacheFor(sourceId);
    }, [clearCache]);

    // Add selected to library handler (bulk)
    const addSelectedToLibrary = useCallback(async () => {
        if (!selectedItemIds.length) {
            return;
        }

        try {
            // Set inLibrary = true for selected manga ids.
            // This uses the existing request manager mutation to update multiple mangas.
            await requestManager.updateMangas(selectedItemIds, {
                updateMangas: { inLibrary: true },
            }).response;

            Notifications.success(t`Added to library`);
            // clear selection and exit select mode
            clearSelection();
            setIsSelectModeActive(false);
        } catch (e) {
            Notifications.error(t`Could not add to library`, getErrorMessage(e));
        }
    }, [selectedItemIds, clearSelection, t]);

    useAppTitleAndAction(
        source?.displayName ?? t`Source`,
        <>
            <AppbarSearch searchHistoryKey="source" />
            <SourceGridLayout />
            <CustomTooltip title={t`Open in WebView`} disabled={!source?.homeUrl}>
                <IconButton
                    disabled={!source?.homeUrl}
                    href={source?.homeUrl ? requestManager.getWebviewUrl(source?.homeUrl) : ''}
                    rel="noreferrer"
                    target="_blank"
                    color="inherit"
                >
                    <IconWebView />
                </IconButton>
            </CustomTooltip>
            {source?.isConfigurable && (
                <CustomTooltip title={t`Settings`}>
                    <IconButton
                        onClick={() => navigate(AppRoutes.sources.children.configure.path(sourceId))}
                        aria-label="display more actions"
                        edge="end"
                        color="inherit"
                    >
                        <SettingsIcon />
                    </IconButton>
                </CustomTooltip>
            )}
            {!!mangas.length && (
                <SelectableCollectionSelectMode
                    isActive={isSelectModeActive}
                    areAllItemsSelected={areAllItemsSelected}
                    areNoItemsSelected={areNoItemsSelected}
                    onSelectAll={(selectAll) => handleSelectAll(selectAll, [...new Set(mangas.map((m) => m.id))])}
                    onModeChange={(checked) => {
                        setIsSelectModeActive(checked);

                        if (checked) {
                            handleSelectAll(true, [...new Set(mangas.map((m) => m.id))]);
                        } else {
                            // clear selection when exiting select mode for this source
                            clearSelection();
                        }
                    }}
                />
            )}
            {/* Add selected to library button (visible when in select mode) */}
            {isSelectModeActive && (
                <CustomTooltip title={t`Add selected`}>
                    <span>
                        <IconButton
                            onClick={addSelectedToLibrary}
                            color={selectedItemIds.length ? 'inherit' : 'default'}
                            disabled={!selectedItemIds.length}
                            edge="end"
                        >
                            <LibraryAddIcon />
                        </IconButton>
                    </span>
                </CustomTooltip>
            )}
        </>,
        [source, isSelectModeActive, mangas.length, areAllItemsSelected, areNoItemsSelected, selectedItemIds.length],
    );

    const EmptyViewComponent = mangas.length ? EmptyView : EmptyViewAbsoluteCentered;

    return (
        <StyledGridWrapper>
            <OffsetComponent>
                <ContentTypeMenu>
                    <ContentTypeButton
                        variant={contentType === SourceContentType.POPULAR ? 'contained' : 'outlined'}
                        startIcon={<FavoriteIcon />}
                        onClick={() => updateContentType(SourceContentType.POPULAR)}
                    >
                        {t`Popular`}
                    </ContentTypeButton>
                    {source?.supportsLatest === undefined || source.supportsLatest ? (
                        <ContentTypeButton
                            disabled={!source?.supportsLatest}
                            variant={contentType === SourceContentType.LATEST ? 'contained' : 'outlined'}
                            startIcon={<NewReleasesIcon />}
                            onClick={() => updateContentType(SourceContentType.LATEST)}
                        >
                            {t`Latest`}
                        </ContentTypeButton>
                    ) : null}
                    <ContentTypeButton
                        variant={contentType === SourceContentType.SEARCH ? 'contained' : 'outlined'}
                        startIcon={<FilterListIcon />}
                        onClick={() => updateContentType(SourceContentType.SEARCH, query)}
                    >
                        {t`Filter`}
                    </ContentTypeButton>
                </ContentTypeMenu>
            </OffsetComponent>
            {(isLoading || !error || (!!error && !!mangas.length)) && (
                <BaseMangaGrid
                    // the key needs to include filters and query to force a re-render of the virtuoso grid to prevent https://github.com/petyosi/react-virtuoso/issues/1242
                    key={gridKey}
                    gridWrapperProps={{ sx: { px: 1, pb: 1 } }}
                    mangas={mangas}
                    hasNextPage={hasNextPage}
                    loadMore={loadMore}
                    message={message}
                    messageExtra={messageExtra}
                    isLoading={isLoading}
                    gridLayout={sourceGridLayout}
                    mode={mode}
                    inLibraryIndicator
                    isSelectModeActive={isSelectModeActive}
                    selectedMangaIds={selectedItemIds}
                    handleSelection={handleSelect}
                    onMigrateSelect={
                        mangaId
                            ? (match) => {
                                  MigrationManager.selectManualMatch(mangaId, {
                                      ...match,
                                      sourceTitle: Sources.getFromCache(match.sourceId)?.displayName,
                                      latestChapterNumber: undefined,
                                  });
                                  ReactRouter.navigate(AppRoutes.migrate.path);
                              }
                            : undefined
                    }
                />
            )}
            {error && (
                <EmptyViewComponent
                    message={t`Unable to load data`}
                    messageExtra={getErrorMessage(error)}
                    retry={() => loadPage(lastPageNum).catch(defaultPromiseErrorHandler('SourceMangas::refetch'))}
                />
            )}
            {contentType === SourceContentType.SEARCH && (
                <SourceOptions
                    savedSearches={savedSearches}
                    selectSavedSearch={selectSavedSearch}
                    updateSavedSearches={handleSavedSearchesUpdate}
                    sourceFilter={filters}
                    updateFilterValue={setDialogFiltersToApply}
                    setTriggerUpdate={() => {
                        setFiltersToApply(dialogFiltersToApply);
                    }}
                    resetFilterValue={resetFilters}
                    update={dialogFiltersToApply}
                />
            )}
        </StyledGridWrapper>
    );
}
