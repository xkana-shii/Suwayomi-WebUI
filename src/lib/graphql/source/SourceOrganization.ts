/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import gql from 'graphql-tag';

// fork: groups of sources and the searches saved for a source, both shared with Komikku

export const GET_SOURCE_CATEGORIES = gql`
    query GET_SOURCE_CATEGORIES {
        sourceCategories {
            id
            name
            order
            sources
        }
    }
`;

export const CREATE_SOURCE_CATEGORY = gql`
    mutation CREATE_SOURCE_CATEGORY($input: CreateSourceCategoryInput!) {
        createSourceCategory(input: $input) {
            category {
                id
                name
                order
                sources
            }
        }
    }
`;

export const UPDATE_SOURCE_CATEGORY = gql`
    mutation UPDATE_SOURCE_CATEGORY($input: UpdateSourceCategoryInput!) {
        updateSourceCategory(input: $input) {
            category {
                id
                name
                order
                sources
            }
        }
    }
`;

export const DELETE_SOURCE_CATEGORY = gql`
    mutation DELETE_SOURCE_CATEGORY($input: DeleteSourceCategoryInput!) {
        deleteSourceCategory(input: $input) {
            categories {
                id
                name
                order
                sources
            }
        }
    }
`;

export const GET_SAVED_SEARCHES = gql`
    query GET_SAVED_SEARCHES($source: LongString) {
        savedSearches(source: $source) {
            id
            source
            name
            query
            order
        }
    }
`;

export const GET_SAVED_SEARCH_FILTERS = gql`
    query GET_SAVED_SEARCH_FILTERS($id: Int!) {
        savedSearchFilters(id: $id) {
            position
            selectState
            textState
            checkBoxState
            triState
            sortState {
                index
                ascending
            }
            groupChange {
                position
                selectState
                textState
                checkBoxState
                triState
                sortState {
                    index
                    ascending
                }
            }
        }
    }
`;

export const SAVE_SEARCH = gql`
    mutation SAVE_SEARCH($input: SaveSearchInput!) {
        saveSearch(input: $input) {
            search {
                id
                source
                name
                query
                order
            }
        }
    }
`;

export const DELETE_SAVED_SEARCH = gql`
    mutation DELETE_SAVED_SEARCH($input: DeleteSavedSearchInput!) {
        deleteSavedSearch(input: $input) {
            deleted
        }
    }
`;

export const GET_FEEDS = gql`
    query GET_FEEDS {
        feeds {
            id
            source
            global
            savedSearchId
            order
        }
    }
`;

export const ADD_FEED = gql`
    mutation ADD_FEED($input: AddFeedInput!) {
        addFeed(input: $input) {
            feed {
                id
                source
                global
                savedSearchId
                order
            }
        }
    }
`;

export const DELETE_FEED = gql`
    mutation DELETE_FEED($input: DeleteFeedInput!) {
        deleteFeed(input: $input) {
            feeds {
                id
            }
        }
    }
`;

export const REORDER_FEEDS = gql`
    mutation REORDER_FEEDS($input: ReorderFeedsInput!) {
        reorderFeeds(input: $input) {
            feeds {
                id
            }
        }
    }
`;
