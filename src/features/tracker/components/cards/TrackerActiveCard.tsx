/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import StarIcon from '@mui/icons-material/Star';
import { STABLE_EMPTY_ARRAY } from '@/base/Base.constants.ts';
import { useMetadataServerSettings } from '@/features/settings/services/ServerSettingsMetadata.ts';
import { updateMangaMetadata, useGetMangaMetadata } from '@/features/manga/services/MangaMetadata.ts';
import type { GetMangaMetaQuery, GetMangaMetaQueryVariables } from '@/lib/graphql/generated/graphql.ts';
import { GET_MANGA_META } from '@/lib/graphql/manga/MangaQuery.ts';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import FormGroup from '@mui/material/FormGroup';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import ListItemButton from '@mui/material/ListItemButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PopupState, { bindDialog, bindMenu, bindTrigger } from 'material-ui-popup-state';
import { useMemo, useState, useRef, useCallback } from 'react';
import Badge from '@mui/material/Badge';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { useLingui } from '@lingui/react/macro';
import { CustomTooltip } from '@/base/components/CustomTooltip.tsx';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { Trackers } from '@/features/tracker/services/Trackers.ts';
import { ListPreference } from '@/features/source/configuration/components/ListPreference.tsx';
import { NumberSetting } from '@/base/components/settings/NumberSetting.tsx';
import { DateSetting } from '@/base/components/settings/DateSetting.tsx';
import { Menu } from '@/base/components/menu/Menu.tsx';
import { CARD_STYLING, UNSET_DATE } from '@/features/tracker/Tracker.constants.ts';
import { TypographyMaxLines } from '@/base/components/texts/TypographyMaxLines.tsx';
import type { SelectSettingValue } from '@/base/components/settings/SelectSetting.tsx';
import { SelectSetting } from '@/base/components/settings/SelectSetting.tsx';
import { CheckboxInput } from '@/base/components/inputs/CheckboxInput.tsx';
import type { TrackRecordType } from '@/lib/graphql/generated/graphql-base.types.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import type { TTrackerBind, TTrackRecordBind } from '@/features/tracker/Tracker.types.ts';
import { AvatarSpinner } from '@/base/components/AvatarSpinner.tsx';
import { Notifications } from '@/base/notification/Notifications.ts';

const TrackerActiveLink = ({ children, url }: { children: React.ReactNode; url: string }) => (
    <Link href={url} rel="noreferrer" target="_blank" underline="none" color="inherit">
        {children}
    </Link>
);

type TTrackerActive = Pick<TTrackerBind, 'id' | 'name' | 'icon' | 'supportsTrackDeletion' | 'supportsPrivateTracking'>;
const TrackerActiveRemoveBind = ({
    trackerRecordId,
    tracker,
    onClick,
    onClose,
}: {
    trackerRecordId: TrackRecordType['id'];
    tracker: TTrackerActive;
    onClick: () => void;
    onClose: () => void;
}) => {
    const { t } = useLingui();

    const [removeRemoteTracking, setRemoveRemoteTracking] = useState(false);

    const removeBind = () => {
        onClose();
        requestManager
            .unbindTracker(trackerRecordId, removeRemoteTracking)
            .response.then(() => Notifications.success(t`Untracked manga`))
            .catch((e) => Notifications.error(t`Could not untrack manga`, getErrorMessage(e)));
    };

    return (
        <PopupState variant="dialog" popupId={`tracker-active-menu-remove-button-${tracker.id}`}>
            {(popupState) => (
                <>
                    <MenuItem
                        {...bindTrigger(popupState)}
                        onClick={() => {
                            onClick();
                            popupState.open();
                        }}
                    >
                        {t`Remove`}
                    </MenuItem>
                    <Dialog
                        {...bindDialog(popupState)}
                        onClose={() => {
                            onClose();
                            popupState.close();
                        }}
                    >
                        <DialogTitle>{t`Remove ${tracker.name} tracking?`}</DialogTitle>
                        <DialogContent dividers>
                            <Typography>{t`This will remove the tracking locally.`}</Typography>
                            {tracker.supportsTrackDeletion && (
                                <FormGroup>
                                    <CheckboxInput
                                        disabled={false}
                                        label={t`Also remove from ${tracker.name}`}
                                        checked={removeRemoteTracking}
                                        onChange={(_, checked) => setRemoveRemoteTracking(checked)}
                                    />
                                </FormGroup>
                            )}
                        </DialogContent>
                        <DialogActions>
                            <Button
                                autoFocus
                                onClick={() => {
                                    popupState.close();
                                    onClose();
                                }}
                            >
                                {t`Cancel`}
                            </Button>
                            <Button
                                onClick={() => {
                                    popupState.close();
                                    onClose();
                                    removeBind();
                                }}
                            >
                                {t`Ok`}
                            </Button>
                        </DialogActions>
                    </Dialog>
                </>
            )}
        </PopupState>
    );
};

const TrackerUpdatePrivateStatus = ({
    trackRecordId,
    isPrivate,
    closeMenu,
    supportsPrivateTracking,
}: {
    trackRecordId: TrackRecordType['id'];
    isPrivate: boolean;
    closeMenu: () => void;
    supportsPrivateTracking: TTrackerActive['supportsPrivateTracking'];
}) => {
    const { t } = useLingui();

    if (!supportsPrivateTracking) {
        return null;
    }

    return (
        <MenuItem
            onClick={() => {
                requestManager
                    .updateTrackerBind(trackRecordId, { private: !isPrivate })
                    .response.catch((e) => Notifications.error(t`Failed to save changes`, getErrorMessage(e)));
                closeMenu();
            }}
        >
            {isPrivate ? t`Track publicly` : t`Track privately`}
        </MenuItem>
    );
};

type TTrackRecordActive = Pick<TTrackRecordBind, 'id' | 'remoteUrl' | 'title' | 'private'>;
const TrackerActiveHeader = ({
    isPreferred,
    onTogglePreferred,
    trackRecord,
    tracker,
    openSearch,
}: {
    isPreferred: boolean;
    /** undefined for trackers that cannot be preferred */
    onTogglePreferred?: () => void;
    trackRecord: TTrackRecordActive;
    tracker: TTrackerActive;
    openSearch: () => void;
}) => {
    const { t } = useLingui();

    // Local typed wrapper removed to avoid TS key validation; use t`...` directly below.

    // --- Added: long-press/copy support for active tracker header (icon + title) ---
    // Small, self-contained long-press implementation so we don't change other behavior.
    const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const didLongPress = useRef(false);

    const clearHoldTimer = useCallback(() => {
        if (holdTimer.current) {
            clearTimeout(holdTimer.current);
            holdTimer.current = null;
        }
        // reset the flag shortly after mouseup/touchend so a subsequent click won't be blocked indefinitely
        setTimeout(() => {
            didLongPress.current = false;
        }, 0);
    }, []);

    const startHold = useCallback(
        (action: () => void) => {
            clearHoldTimer();
            holdTimer.current = setTimeout(() => {
                didLongPress.current = true;
                action();
                holdTimer.current = null;
            }, 600);
        },
        [clearHoldTimer],
    );

    const copyTextToClipboard = useCallback(
        async (text: string, label?: string) => {
            try {
                if (!text) {
                    Notifications.error(t`global.error.label.failed_to_copy`);
                    return;
                }

                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(text);
                } else {
                    const ta = document.createElement('textarea');
                    ta.value = text;
                    ta.style.position = 'fixed';
                    ta.style.left = '-9999px';
                    document.body.appendChild(ta);
                    ta.focus();
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                }

                if (label) {
                    Notifications.info(`${label} ${t`global.label.copied`}`);
                } else {
                    Notifications.info(t`global.label.copied`);
                }
            } catch (e) {
                Notifications.error(t`global.error.label.failed_to_copy`, getErrorMessage(e));
            }
        },
        [t],
    );

    const onHoldCopyUrl = useCallback(() => {
        // prefer the tracked entry remoteUrl
        const url = trackRecord.remoteUrl ?? '';
        copyTextToClipboard(url, t`tracking.action.copy_url.label`);
    }, [trackRecord.remoteUrl, copyTextToClipboard, t]);

    const onHoldCopyName = useCallback(() => {
        copyTextToClipboard(trackRecord.title ?? tracker.name ?? '', t`tracking.action.copy_title.label`);
    }, [trackRecord.title, tracker.name, copyTextToClipboard, t]);

    // fork (Komikku port): holding the icon makes the tracker the manga's preferred one
    const onHoldIcon = onTogglePreferred ?? onHoldCopyUrl;

    const handleContextMenuIcon = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        didLongPress.current = true;
        onHoldIcon();
    };
    const handleContextMenuName = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        didLongPress.current = true;
        onHoldCopyName();
    };

    // We need to prevent the ListItemButton's click action (openSearch) if a long-press happened.
    const handleListItemClick = (e: React.MouseEvent) => {
        if (didLongPress.current) {
            e.stopPropagation();
            didLongPress.current = false;
            return;
        }
        openSearch();
    };
    // --- end added code ---

    return (
        <Stack
            direction="row"
            sx={{
                alignItems: 'stretch',
                paddingBottom: 2,
            }}
        >
            <Badge
                badgeContent={
                    trackRecord.private ? (
                        <Stack sx={{ p: '2px 6px', backgroundColor: 'primary.main', borderRadius: 100 }}>
                            <VisibilityOffIcon fontSize="small" sx={{ color: 'primary.contrastText' }} />
                        </Stack>
                    ) : null
                }
            >
                <Badge
                    anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
                    badgeContent={
                        isPreferred ? (
                            <Stack sx={{ p: '2px', backgroundColor: 'primary.main', borderRadius: 100 }}>
                                <StarIcon
                                    fontSize="small"
                                    titleAccess={t`Preferred tracker`}
                                    sx={{ color: 'primary.contrastText' }}
                                />
                            </Stack>
                        ) : null
                    }
                >
                    <TrackerActiveLink url={trackRecord.remoteUrl}>
                        {/* wrap avatar in a div to attach long-press / contextmenu handlers without changing layout */}
                        <div
                            role="button"
                            tabIndex={0}
                            onClickCapture={(e: React.MouseEvent) => {
                                // releasing after a long press must not follow the link
                                if (didLongPress.current) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                }
                            }}
                            onMouseDown={(e: React.MouseEvent) => {
                                e.stopPropagation();
                                if (e.button === 0) {
                                    startHold(onHoldIcon);
                                }
                            }}
                            onMouseUp={(e: React.MouseEvent) => {
                                e.stopPropagation();
                                clearHoldTimer();
                            }}
                            onMouseLeave={(e: React.MouseEvent) => {
                                e.stopPropagation();
                                clearHoldTimer();
                            }}
                            onTouchStart={(e: React.TouchEvent) => {
                                (e as React.TouchEvent).stopPropagation();
                                startHold(onHoldIcon);
                            }}
                            onTouchEnd={(e: React.TouchEvent) => {
                                (e as React.TouchEvent).stopPropagation();
                                clearHoldTimer();
                            }}
                            onContextMenu={handleContextMenuIcon}
                            onKeyDown={(e: React.KeyboardEvent) => {
                                // Support keyboard activation for accessibility (Enter / Space)
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onHoldIcon();
                                }
                            }}
                            aria-label={
                                onTogglePreferred
                                    ? t`Set ${tracker.name} as preferred tracker`
                                    : `${tracker.name} (${t`tracking.action.copy_url.label`})`
                            }
                        >
                            <AvatarSpinner
                                alt={`${tracker.name}`}
                                iconUrl={requestManager.getValidImgUrlFor(tracker.icon)}
                                slots={{
                                    avatarProps: {
                                        variant: 'rounded',
                                        sx: { width: 64, height: 64 },
                                    },
                                    spinnerImageProps: {
                                        ignoreQueue: true,
                                    },
                                }}
                            />
                        </div>
                    </TrackerActiveLink>
                </Badge>
            </Badge>

            <ListItemButton
                sx={{ flexGrow: 1 }}
                onClick={handleListItemClick}
                onMouseDown={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    startHold(onHoldCopyName);
                }}
                onMouseUp={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    clearHoldTimer();
                }}
                onMouseLeave={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    clearHoldTimer();
                }}
                onTouchStart={(e: React.TouchEvent) => {
                    (e as React.TouchEvent).stopPropagation();
                    startHold(onHoldCopyName);
                }}
                onTouchEnd={(e: React.TouchEvent) => {
                    (e as React.TouchEvent).stopPropagation();
                    clearHoldTimer();
                }}
                onContextMenu={handleContextMenuName}
                // ensure keyboard users can open search via Enter/Space on the ListItemButton (native handles this)
            >
                <CustomTooltip title={trackRecord.title}>
                    <TypographyMaxLines sx={{ flexGrow: 1 }} lines={1}>
                        {trackRecord.title}
                    </TypographyMaxLines>
                </CustomTooltip>
            </ListItemButton>
            <Stack
                sx={{
                    justifyContent: 'center',
                }}
            >
                <PopupState variant="popover" popupId={`tracker-active-menu-popup-${tracker.id}`}>
                    {(popupState) => (
                        <>
                            <IconButton {...bindTrigger(popupState)}>
                                <MoreVertIcon />
                            </IconButton>
                            <Menu {...bindMenu(popupState)} id={`tracker-active-menu-${tracker.id}`}>
                                {(onClose, setHideMenu) => [
                                    /* Added copy URL / copy name menu items (per-tracker overflow menu) */
                                    <MenuItem
                                        key={`tracker-active-menu-item-copy-url-${tracker.id}`}
                                        onClick={() => {
                                            const url = trackRecord.remoteUrl ?? '';
                                            if (!url) {
                                                Notifications.error(t`global.error.label.failed_to_copy`);
                                            } else {
                                                copyTextToClipboard(url, t`tracking.action.copy_url.label`);
                                            }
                                            onClose();
                                        }}
                                    >
                                        {t`tracking.action.copy_url.label`}
                                    </MenuItem>,
                                    <MenuItem
                                        key={`tracker-active-menu-item-copy-name-${tracker.id}`}
                                        onClick={() => {
                                            copyTextToClipboard(
                                                trackRecord.title ?? tracker.name ?? '',
                                                t`tracking.action.copy_title.label`,
                                            );
                                            onClose();
                                        }}
                                    >
                                        {t`tracking.action.copy_title.label`}
                                    </MenuItem>,

                                    <TrackerActiveLink
                                        key={`tracker-active-menu-item-browser-${tracker.id}`}
                                        url={trackRecord.remoteUrl}
                                    >
                                        <MenuItem onClick={() => onClose()}>{t`Open in browser`}</MenuItem>
                                    </TrackerActiveLink>,
                                    <TrackerActiveRemoveBind
                                        key={`tracker-active-menu-item-remove-${tracker.id}`}
                                        trackerRecordId={trackRecord.id}
                                        tracker={tracker}
                                        onClick={() => setHideMenu(true)}
                                        onClose={onClose}
                                    />,
                                    <TrackerUpdatePrivateStatus
                                        key={`tracker-active-menu-item-private-${tracker.id}`}
                                        trackRecordId={trackRecord.id}
                                        isPrivate={trackRecord.private}
                                        closeMenu={onClose}
                                        supportsPrivateTracking={tracker.supportsPrivateTracking}
                                    />,
                                ]}
                            </Menu>
                        </>
                    )}
                </PopupState>
            </Stack>
        </Stack>
    );
};

const TrackerActiveCardInfoRow = ({ children }: { children: React.ReactNode }) => (
    <Stack direction="row" sx={{ textAlignLast: 'center' }}>
        {children}
    </Stack>
);

const isUnsetScore = (score: string | number): boolean => !Math.trunc(Number(score));

export const TrackerActiveCard = ({
    mangaId,
    trackRecord,
    tracker,
    onClick,
}: {
    mangaId: number;
    trackRecord: TTrackRecordBind;
    tracker: TTrackerBind;
    onClick: () => void;
}) => {
    const { t } = useLingui();

    // fork (Komikku port): the manga's preferred tracker, falling back to the global one
    const { data } = requestManager.useGetManga<GetMangaMetaQuery, GetMangaMetaQueryVariables>(GET_MANGA_META, mangaId);
    const manga = data?.manga ?? { id: mangaId, meta: STABLE_EMPTY_ARRAY };
    const { preferredTrackerId } = useGetMangaMetadata(manga);
    const {
        settings: { preferredMetadataTrackerId },
    } = useMetadataServerSettings();
    const isPreferred =
        tracker.supportsMangaMetadata && (preferredTrackerId || preferredMetadataTrackerId) === tracker.id;
    const togglePreferred = () =>
        updateMangaMetadata(manga, 'preferredTrackerId', preferredTrackerId === tracker.id ? 0 : tracker.id).catch(
            (e) => Notifications.error(t`Failed to save changes`, getErrorMessage(e)),
        );

    const isScoreUnset = isUnsetScore(trackRecord.displayScore);
    const currentScore = isScoreUnset ? tracker.scores[0] : trackRecord.displayScore;

    const selectSettingValues = useMemo(
        () =>
            tracker.scores.map(
                (score) =>
                    [score, { text: isUnsetScore(score) ? '-' : score }] satisfies SelectSettingValue<
                        TTrackerBind['scores'][number]
                    >,
            ),
        [tracker.scores],
    );

    const updateTrackerBind = (patch: Parameters<typeof requestManager.updateTrackerBind>[1]) => {
        requestManager
            .updateTrackerBind(trackRecord.id, patch)
            .response.catch((e) => Notifications.error(t`Failed to save changes`, getErrorMessage(e)));
    };

    return (
        <Card sx={CARD_STYLING}>
            <CardContent sx={{ padding: 0 }}>
                <TrackerActiveHeader
                    trackRecord={trackRecord}
                    tracker={tracker}
                    openSearch={onClick}
                    isPreferred={isPreferred}
                    onTogglePreferred={data && tracker.supportsMangaMetadata ? togglePreferred : undefined}
                />
                <Card sx={{ backgroundColor: 'background.default' }}>
                    <CardContent sx={{ padding: '0' }}>
                        <Box sx={{ padding: 1 }}>
                            <TrackerActiveCardInfoRow>
                                <ListPreference
                                    ListPreferenceTitle={t`Status`}
                                    entries={tracker.statuses.map((status) => status.name)}
                                    key="status"
                                    type="ListPreference"
                                    entryValues={tracker.statuses.map((status) => `${status.value}`)}
                                    ListPreferenceCurrentValue={`${trackRecord.status}`}
                                    ListPreferenceDefault={null}
                                    updateValue={(_, status) => updateTrackerBind({ status: Number(status) })}
                                    summary="%s"
                                />
                                <Divider orientation="vertical" flexItem />
                                <NumberSetting
                                    settingTitle={t`Chapter`}
                                    dialogTitle={t`Chapter`}
                                    settingValue={`${trackRecord.lastChapterRead}/${trackRecord.totalChapters}`}
                                    value={trackRecord.lastChapterRead}
                                    minValue={0}
                                    maxValue={Number.MAX_SAFE_INTEGER}
                                    valueUnit=""
                                    handleUpdate={(lastChapterRead) => updateTrackerBind({ lastChapterRead })}
                                />
                                <Divider orientation="vertical" flexItem />
                                <SelectSetting<string>
                                    settingName={t`Score`}
                                    value={currentScore}
                                    values={selectSettingValues}
                                    handleChange={(score) => updateTrackerBind({ scoreString: score })}
                                />
                            </TrackerActiveCardInfoRow>
                            <Divider />
                            <TrackerActiveCardInfoRow>
                                <DateSetting
                                    settingName={t`Start date`}
                                    value={Trackers.getDateString(trackRecord.startDate)}
                                    remove
                                    handleChange={(startDate) =>
                                        updateTrackerBind({ startDate: startDate ?? UNSET_DATE })
                                    }
                                />
                                <Divider orientation="vertical" flexItem />
                                <DateSetting
                                    settingName={t`Finish date`}
                                    value={Trackers.getDateString(trackRecord.finishDate)}
                                    remove
                                    handleChange={(finishDate) =>
                                        updateTrackerBind({ finishDate: finishDate ?? UNSET_DATE })
                                    }
                                />
                            </TrackerActiveCardInfoRow>
                        </Box>
                    </CardContent>
                </Card>
            </CardContent>
        </Card>
    );
};
