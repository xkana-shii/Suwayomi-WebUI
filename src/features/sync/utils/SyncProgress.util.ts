/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { SyncProgressUnit, type SyncStage } from '@/lib/graphql/generated/graphql-base.types.ts';

export type SyncProgressInfo = {
    stage: SyncStage;
    // the server sends its 64 bit numbers as strings
    stageStartedAt: string | number;
    done: string | number;
    total?: string | number | null;
    unit: SyncProgressUnit;
    attempt: number;
    maxAttempts: number;
    part?: number;
    partCount?: number;
};

/** the share of the stage that is done, in percent, or null when its size is not known */
export const getSyncProgressPercent = (progress?: SyncProgressInfo | null): number | null => {
    const total = Number(progress?.total ?? 0);
    if (!progress || !total || progress.unit === SyncProgressUnit.None) {
        return null;
    }
    return Math.min(100, Math.round((Number(progress.done) / total) * 100));
};

export const formatSyncDuration = (millis: number | string): string => {
    const seconds = Math.max(0, Math.round(Number(millis) / 1000));
    if (seconds < 60) {
        return `${seconds}s`;
    }
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
};

export const formatSyncBytes = (bytes: number): string => {
    if (bytes < 1024 * 1024) {
        return `${Math.round(bytes / 1024)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/** "43%", "120 / 20163" or "4m 12s": how far the stage is, or for how long it has been going on */
export const formatSyncProgress = (progress: SyncProgressInfo, now: number): string => {
    const percent = getSyncProgressPercent(progress);
    const done = Number(progress.done);
    const parts: string[] = [];
    if (percent !== null) {
        parts.push(
            progress.unit === SyncProgressUnit.Bytes
                ? `${percent}% (${formatSyncBytes(done)} / ${formatSyncBytes(Number(progress.total))})`
                : `${done} / ${Number(progress.total)}`,
        );
    } else if (progress.unit === SyncProgressUnit.Bytes && done > 0) {
        parts.push(formatSyncBytes(done));
    }
    parts.push(formatSyncDuration(now - Number(progress.stageStartedAt)));
    if (progress.partCount && progress.partCount > 1) {
        parts.push(`${progress.part}/${progress.partCount}`);
    }
    if (progress.maxAttempts > 1) {
        parts.push(`${progress.attempt}/${progress.maxAttempts}`);
    }
    return parts.join(' · ');
};
