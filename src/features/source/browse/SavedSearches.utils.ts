/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import type { FilterChangeInput } from '@/lib/graphql/generated/graphql-base.types.ts';
import type { IPos } from '@/features/source/Source.types.ts';

const STATE_TYPES = ['selectState', 'textState', 'checkBoxState', 'triState', 'sortState'] as const;

/** The filters of the browse screen as the changes the server expects. */
export const iposToFilterChanges = (filters: IPos[]): FilterChangeInput[] =>
    filters.map((filter) => {
        const { positions, state } = filter;

        const isPartOfGroup = positions.length > 1;
        if (isPartOfGroup) {
            return positions.reduceRight((update, position, index) => {
                if (index === positions.length - 1) {
                    return {
                        position: positions.slice(-1)[0],
                        [filter.type]: state,
                    };
                }

                return {
                    position,
                    groupChange: update,
                };
            }, {} as FilterChangeInput);
        }

        return {
            position: positions[0],
            [filter.type]: state,
        };
    });

type ServerFilterChange = {
    position: number;
    selectState?: number | null;
    textState?: string | null;
    checkBoxState?: boolean | null;
    triState?: string | null;
    sortState?: { index: number; ascending: boolean } | null;
    groupChange?: ServerFilterChange | null;
};

/** The changes the server gives for a saved search as the filters of the browse screen. */
export const filterChangesToIpos = (changes: ServerFilterChange[]): IPos[] =>
    changes.flatMap((change): IPos[] => {
        const positions = [change.position];
        let current: ServerFilterChange = change;
        while (current.groupChange) {
            current = current.groupChange;
            positions.push(current.position);
        }

        const type = STATE_TYPES.find((stateType) => current[stateType] !== null && current[stateType] !== undefined);
        if (!type) {
            return [];
        }

        return [{ type, positions, state: current[type] }];
    });
