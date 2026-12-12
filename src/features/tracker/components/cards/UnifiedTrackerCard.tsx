/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import type { ReactNode } from 'react';
import { useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Card from '@mui/material/Card';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import CloseIcon from '@mui/icons-material/Close';
import EditIcon from '@mui/icons-material/Edit';
import StarIcon from '@mui/icons-material/Star';
import { useLingui } from '@lingui/react/macro';
import { TrackerIconRow } from '@/features/tracker/components/TrackerIconRow.tsx';
import type { TrackerBadge, TrackerIcon } from '@/features/tracker/components/TrackerIconRow.tsx';
import type { TTrackerBind, TTrackRecordBind } from '@/features/tracker/Tracker.types.ts';
import { Trackers } from '@/features/tracker/services/Trackers.ts';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { UnifiedTrackEditOutcome, UnifiedTrackStatus } from '@/lib/graphql/generated/graphql-base.types.ts';
import { SMART_CATEGORY_STATUSES } from '@/features/category/CategoryTree.ts';

const STATUS_BY_VALUE: Record<number, UnifiedTrackStatus> = {
    1: UnifiedTrackStatus.Reading,
    2: UnifiedTrackStatus.Repeating,
    3: UnifiedTrackStatus.PlanToRead,
    4: UnifiedTrackStatus.Paused,
    5: UnifiedTrackStatus.Completed,
    6: UnifiedTrackStatus.Dropped,
};

const SCORES = Array.from({ length: 11 }, (_, score) => score);

export type BoundTracker = { tracker: TTrackerBind; record: TTrackRecordBind };

type Edit = Omit<Parameters<typeof requestManager.updateTrackRecordsUnified>[0], 'mangaId'>;

const pad = (value: number) => String(value).padStart(2, '0');

const toDateInput = (epoch: string | undefined): string => {
    if (!epoch) {
        return '';
    }
    const date = new Date(Number(epoch));
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const Cell = ({
    flex = 1,
    onClick,
    children,
}: {
    flex?: number;
    onClick: (e: React.MouseEvent<HTMLElement>) => void;
    children: ReactNode;
}) => (
    <ButtonBase onClick={onClick} sx={{ flex, minHeight: 44, p: 1, gap: 0.5, typography: 'body2' }}>
        {children}
    </ButtonBase>
);

const ValueDialog = ({
    title,
    type,
    initialValue,
    onClose,
    onSave,
}: {
    title: string;
    type: 'number' | 'date';
    initialValue: string;
    onClose: () => void;
    onSave: (value: string) => void;
}) => {
    const { t } = useLingui();
    const [value, setValue] = useState(initialValue);

    return (
        <Dialog open onClose={onClose}>
            <DialogTitle>{title}</DialogTitle>
            <DialogContent>
                <TextField
                    autoFocus
                    fullWidth
                    type={type}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    slotProps={{ htmlInput: { 'aria-label': title, min: 0 } }}
                />
            </DialogContent>
            <DialogActions>
                {type === 'date' && <Button onClick={() => onSave('')}>{t`Remove`}</Button>}
                <Button onClick={onClose}>{t`Cancel`}</Button>
                <Button onClick={() => onSave(value)} disabled={type === 'number' && value === ''}>{t`Ok`}</Button>
            </DialogActions>
        </Dialog>
    );
};

const RemoveTrackersDialog = ({ bound, onClose }: { bound: BoundTracker[]; onClose: () => void }) => {
    const { t } = useLingui();
    const [selected, setSelected] = useState<number[]>([]);
    const [isRemote, setIsRemote] = useState(false);

    const remove = () => {
        onClose();
        bound
            .filter(({ tracker }) => selected.includes(tracker.id))
            .forEach(({ tracker, record }) => {
                requestManager
                    .unbindTracker(record.id, isRemote && tracker.supportsTrackDeletion)
                    .response.catch((e) =>
                        Notifications.error(t`Could not remove the tracking of ${tracker.name}`, getErrorMessage(e)),
                    );
            });
    };

    return (
        <Dialog open onClose={onClose}>
            <DialogTitle>{t`Remove trackers`}</DialogTitle>
            <DialogContent>
                <Stack>
                    {bound.map(({ tracker }) => (
                        <FormControlLabel
                            key={tracker.id}
                            label={tracker.name}
                            control={
                                <Checkbox
                                    checked={selected.includes(tracker.id)}
                                    onChange={(e) =>
                                        setSelected(
                                            e.target.checked
                                                ? [...selected, tracker.id]
                                                : selected.filter((id) => id !== tracker.id),
                                        )
                                    }
                                />
                            }
                        />
                    ))}
                    <Divider sx={{ my: 1 }} />
                    <FormControlLabel
                        label={t`Also remove from the tracking service`}
                        control={<Checkbox checked={isRemote} onChange={(e) => setIsRemote(e.target.checked)} />}
                    />
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>{t`Cancel`}</Button>
                <Button onClick={remove} disabled={!selected.length}>{t`Remove`}</Button>
            </DialogActions>
        </Dialog>
    );
};

/**
 * fork (Komikku port of UnifiedTrackerCard): one card for a manga linked to several trackers. It shows the values of the
 * preferred tracker (else the one furthest ahead) and every change is applied to all of them.
 */
export const UnifiedTrackerCard = ({
    mangaId,
    bound,
    untracked,
    preferredId,
    onSearch,
    onTogglePreferred,
}: {
    mangaId: number;
    bound: BoundTracker[];
    untracked: TTrackerBind[];
    preferredId: number;
    onSearch: (trackerId: number) => void;
    onTogglePreferred: (tracker: TTrackerBind) => void;
}) => {
    const { t } = useLingui();
    const [isEditMode, setIsEditMode] = useState(false);
    const [failed, setFailed] = useState<number[]>([]);
    const [statusAnchor, setStatusAnchor] = useState<HTMLElement | null>(null);
    const [scoreAnchor, setScoreAnchor] = useState<HTMLElement | null>(null);
    const [dialog, setDialog] = useState<'chapter' | 'startDate' | 'finishDate' | 'remove' | null>(null);

    const preferred = bound.find(({ tracker }) => tracker.id === preferredId);
    const primary =
        preferred ??
        bound.reduce((ahead, next) => (next.record.lastChapterRead > ahead.record.lastChapterRead ? next : ahead));
    const { record, tracker: primaryTracker } = primary;

    const chapter = Math.trunc(record.lastChapterRead);
    const mismatched = bound.filter((other) => other.record.lastChapterRead !== record.lastChapterRead);
    const statusName = primaryTracker.statuses.find((status) => status.value === record.status)?.name;
    const score =
        Math.trunc(Number(record.displayScore)) || record.displayScore.includes('★') ? record.displayScore : '';
    const startDate = toDateInput(Trackers.getDateString(record.startDate));
    const finishDate = toDateInput(Trackers.getDateString(record.finishDate));

    const apply = async (edit: Edit) => {
        try {
            const response = await requestManager.updateTrackRecordsUnified({ mangaId, ...edit }).response;
            const failures = (response.data?.updateTrackRecordsUnified.results ?? []).filter(
                (result) => result.outcome === UnifiedTrackEditOutcome.Failed,
            );
            setFailed(failures.map((result) => result.trackerId));
            if (failures.length) {
                Notifications.error(
                    t`Failed to save changes`,
                    failures.flatMap((result) => result.messages).join(' · '),
                );
            }
        } catch (e) {
            Notifications.error(t`Failed to save changes`, getErrorMessage(e));
        }
    };

    const badgeFor = (id: number): TrackerBadge => {
        if (failed.includes(id)) {
            return 'error';
        }
        if (mismatched.some(({ tracker }) => tracker.id === id)) {
            return 'mismatch';
        }
        return id === preferred?.tracker.id ? 'preferred' : 'none';
    };

    const copyLink = (url: string) =>
        navigator.clipboard
            ?.writeText(url)
            .then(() => Notifications.info(t`global.label.copied`))
            .catch((e) => Notifications.error(t`global.error.label.failed_to_copy`, getErrorMessage(e)));

    const icons: TrackerIcon[] = [
        ...bound.map(({ tracker, record: linked }) => ({
            id: tracker.id,
            name: tracker.name,
            icon: tracker.icon,
            badge: badgeFor(tracker.id),
            onPress: () => {
                if (isEditMode) {
                    onSearch(tracker.id);
                } else {
                    window.open(linked.remoteUrl, '_blank', 'noopener,noreferrer');
                }
            },
            onLongPress: () => {
                if (isEditMode) {
                    onTogglePreferred(tracker);
                } else {
                    void copyLink(linked.remoteUrl);
                }
            },
        })),
        ...untracked.map((tracker) => ({
            id: tracker.id,
            name: tracker.name,
            icon: tracker.icon,
            badge: 'untracked' as const,
            onPress: () => onSearch(tracker.id),
        })),
    ];

    return (
        <Stack sx={{ gap: 1, p: 2 }}>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                <TrackerIconRow icons={icons} />
                <IconButton
                    aria-label={t`Edit`}
                    aria-pressed={isEditMode}
                    color={isEditMode ? 'primary' : 'default'}
                    onClick={() => setIsEditMode(!isEditMode)}
                >
                    <EditIcon />
                </IconButton>
            </Stack>
            <Typography variant="subtitle2" noWrap sx={{ px: 0.75 }}>
                {record.title}
            </Typography>
            <Card sx={{ backgroundColor: 'background.default', p: 1 }}>
                <Stack direction="row" divider={<Divider orientation="vertical" flexItem />}>
                    <Cell onClick={(e) => setStatusAnchor(e.currentTarget)}>{statusName ?? t`Status`}</Cell>
                    <Cell onClick={(e) => setScoreAnchor(e.currentTarget)}>
                        <Box component="span" sx={{ opacity: score ? 1 : 0.5 }}>
                            {score || t`Score`}
                        </Box>
                        {score && !score.includes('★') && <StarIcon color="primary" sx={{ fontSize: 16 }} />}
                    </Cell>
                </Stack>
                <Divider />
                <Stack direction="row" divider={<Divider orientation="vertical" flexItem />}>
                    <Cell flex={0.15} onClick={() => apply({ lastChapterRead: Math.max(0, chapter - 1) })}>
                        −
                    </Cell>
                    <Cell flex={0.7} onClick={() => setDialog('chapter')}>
                        {record.totalChapters > 0 ? `${chapter}/${record.totalChapters}` : chapter}
                    </Cell>
                    <Cell flex={0.15} onClick={() => apply({ lastChapterRead: chapter + 1 })}>
                        +
                    </Cell>
                </Stack>
                <Divider />
                <Stack direction="row" divider={<Divider orientation="vertical" flexItem />}>
                    <Cell flex={0.425} onClick={() => setDialog('startDate')}>
                        <Box component="span" sx={{ opacity: startDate ? 1 : 0.5 }}>
                            {startDate || t`Start date`}
                        </Box>
                    </Cell>
                    <Cell flex={0.425} onClick={() => setDialog('finishDate')}>
                        <Box component="span" sx={{ opacity: finishDate ? 1 : 0.5 }}>
                            {finishDate || t`Finish date`}
                        </Box>
                    </Cell>
                    <Stack sx={{ flex: 0.15, alignItems: 'center', justifyContent: 'center' }}>
                        <IconButton size="small" aria-label={t`Remove trackers`} onClick={() => setDialog('remove')}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </Stack>
                </Stack>
            </Card>
            {!!mismatched.length && (
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1, px: 0.75 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
                        {t`Progress differs between trackers`}
                    </Typography>
                    <Button onClick={() => apply({ lastChapterRead: record.lastChapterRead })}>
                        {t`Sync to ${primaryTracker.name}`}
                    </Button>
                </Stack>
            )}

            <Menu anchorEl={statusAnchor} open={!!statusAnchor} onClose={() => setStatusAnchor(null)}>
                {SMART_CATEGORY_STATUSES.map(({ value, label }) => (
                    <MenuItem
                        key={value}
                        onClick={() => {
                            setStatusAnchor(null);
                            void apply({ status: STATUS_BY_VALUE[value] });
                        }}
                    >
                        {t(label)}
                    </MenuItem>
                ))}
            </Menu>
            <Menu anchorEl={scoreAnchor} open={!!scoreAnchor} onClose={() => setScoreAnchor(null)}>
                {SCORES.map((value) => (
                    <MenuItem
                        key={value}
                        onClick={() => {
                            setScoreAnchor(null);
                            void apply({ score: value });
                        }}
                    >
                        {value || '-'}
                    </MenuItem>
                ))}
            </Menu>
            {dialog === 'chapter' && (
                <ValueDialog
                    title={t`Chapter`}
                    type="number"
                    initialValue={String(chapter)}
                    onClose={() => setDialog(null)}
                    onSave={(value) => {
                        setDialog(null);
                        void apply({ lastChapterRead: Number(value) });
                    }}
                />
            )}
            {(dialog === 'startDate' || dialog === 'finishDate') && (
                <ValueDialog
                    title={dialog === 'startDate' ? t`Start date` : t`Finish date`}
                    type="date"
                    initialValue={dialog === 'startDate' ? startDate : finishDate}
                    onClose={() => setDialog(null)}
                    onSave={(value) => {
                        setDialog(null);
                        // 0 removes the date
                        void apply({ [dialog]: value ? String(new Date(`${value}T00:00:00`).getTime()) : '0' });
                    }}
                />
            )}
            {dialog === 'remove' && <RemoveTrackersDialog bound={bound} onClose={() => setDialog(null)} />}
        </Stack>
    );
};
