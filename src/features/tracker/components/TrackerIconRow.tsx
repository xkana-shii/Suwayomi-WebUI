/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import Badge from '@mui/material/Badge';
import ButtonBase from '@mui/material/ButtonBase';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import AddIcon from '@mui/icons-material/Add';
import StarIcon from '@mui/icons-material/Star';
import WarningIcon from '@mui/icons-material/Warning';
import { useLingui } from '@lingui/react/macro';
import { usePress } from '@/base/hooks/usePress.ts';
import { requestManager } from '@/lib/requests/RequestManager.ts';

export type TrackerBadge = 'none' | 'untracked' | 'error' | 'mismatch' | 'preferred';

export type TrackerIcon = {
    id: number;
    name: string;
    icon: string;
    badge: TrackerBadge;
    onPress: () => void;
    onLongPress?: () => void;
};

const TrackerIconButton = ({ name, icon, badge, onPress, onLongPress }: TrackerIcon) => {
    const { t } = useLingui();
    const bind = usePress({ onPress, onLongPress: () => onLongPress?.() });

    const badges = {
        none: null,
        untracked: { color: 'action.selected', content: <AddIcon sx={{ fontSize: 12 }} />, label: t`Not tracked` },
        error: { color: 'error.main', content: <WarningIcon sx={{ fontSize: 12 }} />, label: t`Sync failed` },
        mismatch: { color: 'error.main', content: null, label: t`Progress differs` },
        preferred: { color: 'primary.main', content: <StarIcon sx={{ fontSize: 12 }} />, label: t`Preferred tracker` },
    };
    const shown = badges[badge];

    return (
        <Badge
            overlap="rectangular"
            badgeContent={
                shown && (
                    <Stack
                        role="img"
                        aria-label={shown.label}
                        sx={{
                            alignItems: 'center',
                            justifyContent: 'center',
                            minWidth: shown.content ? 16 : 8,
                            minHeight: shown.content ? 16 : 8,
                            borderRadius: 100,
                            backgroundColor: shown.color,
                            color: badge === 'preferred' ? 'primary.contrastText' : 'common.white',
                        }}
                    >
                        {shown.content}
                    </Stack>
                )
            }
        >
            <ButtonBase {...bind()} aria-label={name} title={name} sx={{ borderRadius: 2 }}>
                <Avatar
                    variant="rounded"
                    alt={name}
                    src={requestManager.getValidImgUrlFor(icon)}
                    slotProps={{ img: { draggable: false } }}
                    sx={{ width: 40, height: 40 }}
                />
            </ButtonBase>
        </Badge>
    );
};

export const TrackerIconRow = ({ icons }: { icons: TrackerIcon[] }) => (
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1.5, flexGrow: 1 }}>
        {icons.map((icon) => (
            <TrackerIconButton key={icon.id} {...icon} />
        ))}
    </Stack>
);
