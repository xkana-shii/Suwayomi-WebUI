/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { useEffect, useState } from 'react';
import { useLingui } from '@lingui/react/macro';
import { SYNC_STAGE_TRANSLATION } from '@/features/settings/Settings.constants.ts';
import {
    formatSyncDuration,
    formatSyncProgress,
    type SyncProgressInfo,
} from '@/features/sync/utils/SyncProgress.util.ts';
import { SyncStage } from '@/lib/graphql/generated/graphql-base.types.ts';

const isOver = (stage: SyncStage) => stage === SyncStage.Done || stage === SyncStage.Failed;

/** the stage of a running sync with how far it is, kept up to date every second */
export const useSyncProgressLabel = (progress?: SyncProgressInfo | null): string | null => {
    const { t } = useLingui();
    const [now, setNow] = useState(() => Date.now());

    const running = !!progress && !isOver(progress.stage);
    useEffect(() => {
        if (!running) {
            return undefined;
        }
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [running]);

    if (!progress || !running) {
        return null;
    }
    return `${t(SYNC_STAGE_TRANSLATION[progress.stage])}: ${formatSyncProgress(progress, now)}`;
};

type TimedStage = { stage: SyncStage; millis: string | number };

/** how long each stage of the last sync took, for the one who wants to know where the time went */
export const useSyncTimingsLabel = (timings?: TimedStage[] | null): string | null => {
    const { t } = useLingui();
    if (!timings?.length) {
        return null;
    }
    return timings
        .map(({ stage, millis }) => `${t(SYNC_STAGE_TRANSLATION[stage])} ${formatSyncDuration(millis)}`)
        .join(', ');
};
