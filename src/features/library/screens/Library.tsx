/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import Stack from '@mui/material/Stack';
import { CategoryTree } from '@/features/category/CategoryTree.ts';
import type { ChipProps } from '@mui/material/Chip';
import Chip from '@mui/material/Chip';
import Collapse from '@mui/material/Collapse';
import Tab from '@mui/material/Tab';
import { styled, useTheme } from '@mui/material/styles';
import { useCallback, useMemo, useState } from 'react';
import { useQueryParam, NumberParam, StringParam } from 'use-query-params';
import Button from '@mui/material/Button';
import { Link } from 'react-router-dom';
import Box from '@mui/material/Box';
import { useLingui } from '@lingui/react/macro';
import { plural } from '@lingui/core/macro';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { EmptyViewAbsoluteCentered } from '@/base/components/feedback/EmptyViewAbsoluteCentered.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { TabPanel } from '@/base/components/tabs/TabPanel.tsx';
import { LibraryToolbarMenu } from '@/features/library/components/LibraryToolbarMenu.tsx';
import { LibraryMangaGrid } from '@/features/library/components/LibraryMangaGrid.tsx';
import { AppbarSearch } from '@/base/components/AppbarSearch.tsx';
import { UpdateChecker } from '@/features/updates/components/UpdateChecker.tsx';
import { SyncButton } from '@/features/sync/components/SyncButton.tsx';
import { useSelectableCollection } from '@/base/collection/hooks/useSelectableCollection.ts';
import { SelectableCollectionSelectMode } from '@/base/collection/components/SelectableCollectionSelectMode.tsx';
import { useGetVisibleLibraryMangas } from '@/features/library/hooks/useGetVisibleLibraryMangas.ts';
import { SelectionFAB } from '@/base/collection/components/SelectionFAB.tsx';
import { MangaActionMenuItems } from '@/features/manga/components/MangaActionMenuItems.tsx';
import { TabsMenu } from '@/base/components/tabs/TabsMenu.tsx';
import { TabsWrapper } from '@/base/components/tabs/TabsWrapper.tsx';
import { defaultPromiseErrorHandler } from '@/lib/DefaultPromiseErrorHandler.ts';
import type {
    GetCategoriesLibraryQuery,
    GetCategoriesLibraryQueryVariables,
    GetMangasCountQuery,
    GetMangasCountQueryVariables,
    MangaChapterStatFieldsFragment,
} from '@/lib/graphql/generated/graphql.ts';
import { GET_CATEGORIES_LIBRARY } from '@/lib/graphql/category/CategoryQuery.ts';
import { Mangas } from '@/features/manga/services/Mangas.ts';
import { MANGA_CHAPTER_STAT_FIELDS } from '@/lib/graphql/manga/MangaFragments.ts';
import { useMetadataServerSettings } from '@/features/settings/services/ServerSettingsMetadata.ts';
import { GET_MANGAS_COUNT } from '@/lib/graphql/manga/MangaQuery.ts';
import { useAppTitle } from '@/features/navigation-bar/hooks/useAppTitle.ts';
import { useAppAction } from '@/features/navigation-bar/hooks/useAppAction.ts';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { SearchParam } from '@/base/Base.types.ts';
import { STABLE_EMPTY_ARRAY } from '@/base/Base.constants.ts';
import type { MangaIdInfo } from '@/features/manga/Manga.types.ts';
import { OffsetComponent } from '@/base/components/OffsetComponent.tsx';
import { MUIUtil } from '@/lib/mui/MUI.util.ts';

const TitleWithSizeTag = styled('span')({
    display: 'flex',
    alignItems: 'center',
});

const TitleSizeTag = ({ sx, ...props }: ChipProps) => (
    <Chip {...props} size="small" sx={MUIUtil.mergeSx(sx, { marginLeft: '5px' })} />
);

export function Library() {
    const { t } = useLingui();
    const theme = useTheme();

    const {
        settings: { showTabSize, showHiddenCategories, subcategoryUpdateScope },
    } = useMetadataServerSettings();

    const {
        data: categoriesResponse,
        error: tabsError,
        loading: areCategoriesLoading,
        refetch: refetchCategories,
    } = requestManager.useGetCategories<GetCategoriesLibraryQuery, GetCategoriesLibraryQueryVariables>(
        GET_CATEGORIES_LIBRARY,
    );
    // fork (Komikku port): nested categories, the tabs are the top level categories and hold their whole subtree
    const categoryTree = useMemo(
        () => new CategoryTree(categoriesResponse?.categories.nodes ?? STABLE_EMPTY_ARRAY),
        [categoriesResponse],
    );
    const tabsData = categoriesResponse?.categories.nodes.filter(
        (category) =>
            categoryTree.parentOf(category.id) === null &&
            (showHiddenCategories || !category.hidden) &&
            (!category.isDefaultCategory || category.mangas.totalCount > 0),
    );
    const tabs = tabsData ?? STABLE_EMPTY_ARRAY;

    const librarySizeResponse = requestManager.useGetMangas<GetMangasCountQuery, GetMangasCountQueryVariables>(
        GET_MANGAS_COUNT,
        { condition: { inLibrary: true } },
    );

    const librarySize = librarySizeResponse.data?.mangas.totalCount ?? 0;

    const [tabSearchParam, setTabSearchParam] = useQueryParam(SearchParam.TAB, NumberParam);
    const [query] = useQueryParam(SearchParam.QUERY, StringParam);

    const activeTab: (typeof tabs)[number] | undefined = tabs.find((tab) => tab.id === tabSearchParam) ?? tabs[0];

    // a subcategory chip narrows the tab to that subcategory's subtree; every tab keeps its own selection, as in Komikku
    const [subcategorySelection, setSubcategorySelection] = useState<Record<number, number>>({});
    // tapping the selected tab shows or hides the chip row, tapping another tab keeps the row as it is
    const [isSubcategoryRowVisible, setIsSubcategoryRowVisible] = useState(true);
    // hidden categories (and everything below them) are left out unless shown, as in Komikku
    const isHiddenInTree = useCallback(
        (id: number) =>
            !showHiddenCategories &&
            [categoryTree.get(id), ...categoryTree.ancestors(id)].some((category) => !!category?.hidden),
        [categoryTree, showHiddenCategories],
    );
    // a selection that was deleted or moved out of the tab shows the whole tab
    const selectedSubcategoryId = activeTab ? subcategorySelection[activeTab.id] : undefined;
    const subcategoryId =
        activeTab &&
        selectedSubcategoryId !== undefined &&
        selectedSubcategoryId !== activeTab.id &&
        categoryTree.get(selectedSubcategoryId) &&
        categoryTree.ancestors(selectedSubcategoryId).some((category) => category.id === activeTab.id)
            ? selectedSubcategoryId
            : null;
    const selectSubcategory = useCallback(
        (rootId: number, id: number | null) =>
            setSubcategorySelection((current) => {
                const { [rootId]: _removed, ...others } = current;
                return id === null || id === rootId ? others : { ...others, [rootId]: id };
            }),
        [],
    );
    // the selected path below the tab (outermost first), then the children of its deepest category
    const subcategoryPath = useMemo(
        () =>
            subcategoryId === null
                ? []
                : [...categoryTree.ancestors(subcategoryId).reverse(), categoryTree.get(subcategoryId)!].filter(
                      (category) =>
                          category.id !== activeTab?.id &&
                          categoryTree.ancestors(category.id).some((a) => a.id === activeTab?.id),
                  ),
        [categoryTree, subcategoryId, activeTab?.id],
    );
    const subcategoryChildren = useMemo(
        () =>
            activeTab
                ? categoryTree
                      .children(subcategoryPath.at(-1)?.id ?? activeTab.id)
                      .filter((category) => showHiddenCategories || !category.hidden)
                : [],
        [categoryTree, activeTab?.id, subcategoryPath, showHiddenCategories],
    );
    const hasSubcategories = activeTab
        ? categoryTree.children(activeTab.id).some((category) => showHiddenCategories || !category.hidden)
        : false;
    const scopeCategoryId = subcategoryId ?? activeTab?.id;
    const scopeSubcategoryIds = useMemo(
        () =>
            scopeCategoryId === undefined
                ? []
                : categoryTree.descendantIds(scopeCategoryId).filter((id) => !isHiddenInTree(id)),
        [categoryTree, scopeCategoryId, isHiddenInTree],
    );

    const {
        data: categoryMangaResponse,
        error: mangaError,
        loading: mangaLoading,
        refetch: refetchCategoryMangas,
    } = requestManager.useGetCategoryMangas(
        scopeCategoryId!,
        activeTab?.isDefaultCategory,
        { skip: !activeTab },
        scopeSubcategoryIds,
    );
    const categoryMangas = categoryMangaResponse?.mangas.nodes ?? STABLE_EMPTY_ARRAY;
    const {
        visibleMangas: mangas,
        searchSuggestions,
        showFilteredOutMessage,
        filterKey,
    } = useGetVisibleLibraryMangas(categoryMangas, activeTab);

    const getTabCount = (tab: (typeof tabs)[number]) => {
        const total = showHiddenCategories ? tab.subtreeMangaCount : tab.visibleSubtreeMangaCount;
        if (mangaLoading || tab !== activeTab || subcategoryId !== null || mangas.length === total) {
            return total;
        }

        // fork: always show the filtered count for the active tab
        return mangas.length;
    };

    const retryFetchCategoryMangas = useCallback(
        () => refetchCategoryMangas().catch(defaultPromiseErrorHandler('Library::refetchCategoryMangas')),
        [refetchCategoryMangas, activeTab],
    );

    const mangaIds = useMemo(() => mangas.map((manga) => manga.id), [mangas]);
    const mangaTitles = useMemo(() => searchSuggestions.map((manga) => manga.title), [searchSuggestions]);

    const [isSelectModeActive, setIsSelectModeActive] = useState(false);
    const {
        areNoItemsForKeySelected: areNoItemsSelected,
        areAllItemsForKeySelected: areAllItemsSelected,
        selectedItemIds,
        handleSelectAll,
        handleSelection,
        clearSelection,
    } = useSelectableCollection<MangaIdInfo['id'], string>(mangas.length, {
        itemIds: mangaIds,
        currentKey: activeTab?.id.toString(),
        initialState: undefined,
    });

    const handleSelect: typeof handleSelection = useCallback(
        (id, selected, selectOptions) => {
            setIsSelectModeActive(!!(selectedItemIds.length + (selected ? 1 : -1)));
            handleSelection(id, selected, selectOptions);
        },
        [setIsSelectModeActive, handleSelection],
    );

    const selectedMangas = useMemo(
        () =>
            selectedItemIds
                .map((id) =>
                    Mangas.getFromCache<MangaChapterStatFieldsFragment>(
                        id,
                        MANGA_CHAPTER_STAT_FIELDS,
                        'MANGA_CHAPTER_STAT_FIELDS',
                    ),
                )
                .filter((manga) => !!manga),
        [selectedItemIds.length, mangas],
    );

    const selectionFab = useMemo(() => {
        if (!isSelectModeActive) {
            return null;
        }

        return (
            <SelectionFAB title={plural(selectedItemIds.length, { one: '# manga', other: '# manga' })}>
                {(handleClose, setHideMenu) => (
                    <MangaActionMenuItems
                        selectedMangas={selectedMangas}
                        onClose={() => {
                            handleClose();
                            setIsSelectModeActive(false);
                            clearSelection();
                        }}
                        setHideMenu={setHideMenu}
                    />
                )}
            </SelectionFAB>
        );
    }, [isSelectModeActive, selectedMangas]);

    const subcategoryChips = hasSubcategories && activeTab && (
        <Collapse in={isSubcategoryRowVisible || tabs.length === 1} unmountOnExit>
            <Stack
                direction="row"
                sx={{ gap: 1, px: 2, pt: 1, flexWrap: 'nowrap', overflowX: 'auto', flexShrink: 0 }}
                role="toolbar"
                aria-label={t`Subcategories`}
            >
                <Chip
                    label={t`All`}
                    color={subcategoryId === null ? 'primary' : 'default'}
                    variant={subcategoryId === null ? 'filled' : 'outlined'}
                    onClick={() => selectSubcategory(activeTab.id, null)}
                />
                {subcategoryPath.map((category) => (
                    <Chip
                        key={category.id}
                        label={category.name}
                        color="primary"
                        variant="filled"
                        onClick={() => selectSubcategory(activeTab.id, category.id)}
                    />
                ))}
                {subcategoryChildren.map((category) => (
                    <Chip
                        key={category.id}
                        label={category.name}
                        color="default"
                        variant="outlined"
                        onClick={() => selectSubcategory(activeTab.id, category.id)}
                    />
                ))}
            </Stack>
        </Collapse>
    );

    const triggerGlobalSearchButton = useMemo(
        () =>
            !!query && (
                <Box sx={{ p: 2 }}>
                    <Button
                        size="large"
                        component={Link}
                        to={AppRoutes.sources.children.searchAll.path(query)}
                        sx={{ textTransform: 'none', width: '100%' }}
                    >
                        {t`Search for "${query}" globally`}
                    </Button>
                </Box>
            ),
        [query],
    );

    useAppTitle(
        <TitleWithSizeTag>
            {t`Library`}
            {showTabSize && (
                <TitleSizeTag
                    sx={theme.applyStyles('light', { backgroundColor: 'background.paper' })}
                    label={librarySize}
                />
            )}
        </TitleWithSizeTag>,
        t`Library`,
        [t, showTabSize, librarySize, theme],
    );
    useAppAction(
        <>
            {!isSelectModeActive && activeTab && (
                <>
                    <AppbarSearch searchHistoryKey="library" suggestions={mangaTitles} />
                    <LibraryToolbarMenu category={activeTab} mangas={mangas} />
                    <SyncButton />
                    {/* fork (Komikku port): refresh the whole tab or only the selected subcategory (with its subtree) */}
                    <UpdateChecker
                        categoryId={
                            subcategoryUpdateScope === 'subcategory' ? (subcategoryId ?? activeTab?.id) : activeTab?.id
                        }
                    />
                </>
            )}
            {!!mangas.length && (
                <SelectableCollectionSelectMode
                    isActive={isSelectModeActive}
                    areAllItemsSelected={areAllItemsSelected}
                    areNoItemsSelected={areNoItemsSelected}
                    onSelectAll={(selectAll) =>
                        handleSelectAll(selectAll, [...new Set(mangas.map((manga) => manga.id))])
                    }
                    onModeChange={(checked) => {
                        setIsSelectModeActive(checked);

                        if (checked) {
                            handleSelectAll(true, [...new Set(mangas.map((manga) => manga.id))]);
                        } else {
                            tabs.forEach((tab) => handleSelectAll(false, [], tab.id.toString()));
                        }
                    }}
                />
            )}
        </>,
        [isSelectModeActive, areNoItemsSelected, areAllItemsSelected, activeTab, mangas, mangaTitles],
    );

    const handleTabChange = (newTab: number) => {
        setTabSearchParam(newTab);
    };

    if (tabsError != null || librarySizeResponse.error) {
        return (
            <EmptyViewAbsoluteCentered
                message={t`Unable to load data`}
                messageExtra={tabsError?.message ?? librarySizeResponse.error?.message}
                retry={() => {
                    if (tabsError) {
                        refetchCategories().catch(defaultPromiseErrorHandler('Library::refetchCategories'));
                    }

                    if (librarySizeResponse.error) {
                        librarySizeResponse.refetch().catch(defaultPromiseErrorHandler('Library::refetchLibrarySize'));
                    }
                }}
            />
        );
    }

    if (areCategoriesLoading || librarySizeResponse.loading) {
        return <LoadingPlaceholder />;
    }

    if (tabs.length === 0) {
        return <EmptyViewAbsoluteCentered message={t`Your library is empty`} />;
    }

    if (tabs.length === 1) {
        return (
            <>
                {subcategoryChips}
                {triggerGlobalSearchButton}
                <LibraryMangaGrid
                    // the key needs to include filters and query to force a re-render of the virtuoso grid to prevent https://github.com/petyosi/react-virtuoso/issues/1242
                    key={filterKey}
                    mangas={mangas}
                    message={mangaError ? t`Could not load manga` : t`Your library is empty`}
                    messageExtra={mangaError?.message}
                    isLoading={mangaLoading}
                    selectedMangaIds={selectedItemIds}
                    isSelectModeActive={isSelectModeActive}
                    handleSelection={handleSelect}
                    showFilteredOutMessage={!mangaError && showFilteredOutMessage}
                    retry={mangaError && retryFetchCategoryMangas}
                />
                {selectionFab}
            </>
        );
    }

    return (
        <TabsWrapper>
            <OffsetComponent>
                <TabsMenu value={activeTab.id} onChange={(e, newTab) => handleTabChange(newTab)}>
                    {tabs.map((tab) => (
                        <Tab
                            sx={{ flexGrow: 1, maxWidth: 'unset' }}
                            key={tab.id}
                            onClick={() => tab.id === activeTab.id && setIsSubcategoryRowVisible((visible) => !visible)}
                            label={
                                <TitleWithSizeTag>
                                    {tab.name}
                                    {showTabSize ? <TitleSizeTag label={getTabCount(tab)} /> : null}
                                </TitleWithSizeTag>
                            }
                            value={tab.id}
                        />
                    ))}
                </TabsMenu>
            </OffsetComponent>
            {subcategoryChips}
            {triggerGlobalSearchButton}
            {tabs.map((tab) => (
                <TabPanel key={tab.id} index={tab.order} currentIndex={activeTab.order}>
                    {tab === activeTab && (
                        <LibraryMangaGrid
                            // the key needs to include filters and query to force a re-render of the virtuoso grid to prevent https://github.com/petyosi/react-virtuoso/issues/1242
                            key={filterKey}
                            mangas={mangas}
                            message={mangaError ? t`Could not load manga` : t`The category is empty`}
                            messageExtra={mangaError?.message}
                            isLoading={mangaLoading}
                            selectedMangaIds={selectedItemIds}
                            isSelectModeActive={isSelectModeActive}
                            handleSelection={handleSelect}
                            showFilteredOutMessage={!mangaError && showFilteredOutMessage}
                            retry={mangaError && retryFetchCategoryMangas}
                        />
                    )}
                </TabPanel>
            ))}
            {selectionFab}
        </TabsWrapper>
    );
}
