/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import Button from '@mui/material/Button';
import { useTheme } from '@mui/material/styles';
import { useState } from 'react';
import { useLingui } from '@lingui/react/macro';
import type { StackProps } from '@mui/material/Stack';
import Stack from '@mui/material/Stack';
import type { ComponentProps, ReactNode } from 'react';
import { SuwayomiLogo } from '@/assets/SuwayomiLogo.tsx';
import { ServerAddressSetting } from '@/features/settings/components/ServerAddressSetting.tsx';
import { Confirmation } from '@/base/AppAwaitableComponent.ts';
import { MUIUtil } from '@/lib/mui/MUI.util.ts';

export const SplashScreen = ({
    message,
    onShutdown,
    slots,
}: {
    message?: ReactNode;
    /** when set, a button shuts the server down, e.g. when the app cannot start because the server is outdated */
    onShutdown?: () => Promise<void>;
    slots?: {
        stackProps?: StackProps;
        logoProps?: ComponentProps<typeof SuwayomiLogo>;
        serverAddressProps?: StackProps;
    };
}) => {
    const { t } = useLingui();
    const theme = useTheme();
    const [isShuttingDown, setIsShuttingDown] = useState(false);

    return (
        <Stack
            {...slots?.stackProps}
            sx={MUIUtil.mergeSx(
                {
                    position: 'relative',
                    minWidth: '100dvw',
                    minHeight: '100dvh',
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: 'background.paper',
                },
                slots?.stackProps?.sx,
            )}
        >
            <SuwayomiLogo
                circleRingColor={theme.vars.palette.primary.light}
                circleFillColor={theme.vars.palette.primary.dark}
                {...slots?.logoProps}
                sx={MUIUtil.mergeSx(
                    {
                        fontSize: 250,
                        [theme.breakpoints.up('lg')]: {
                            fontSize: 350,
                        },
                    },
                    slots?.logoProps?.sx,
                )}
            />
            {message && message}
            <Stack
                {...slots?.serverAddressProps}
                sx={MUIUtil.mergeSx(
                    {
                        position: 'absolute',
                        left: 0,
                        bottom: 0,
                    },
                    slots?.serverAddressProps?.sx,
                )}
            >
                <ServerAddressSetting />
            </Stack>
            {onShutdown && (
                <Button
                    color="inherit"
                    disabled={isShuttingDown}
                    sx={{ position: 'absolute', right: 8, bottom: 8 }}
                    onClick={async () => {
                        try {
                            await Confirmation.show({
                                title: t`Shut down the server?`,
                                message: t`The server stops and has to be started again manually.`,
                            });
                        } catch (_) {
                            return;
                        }

                        setIsShuttingDown(true);
                        try {
                            await onShutdown();
                        } finally {
                            setIsShuttingDown(false);
                        }
                    }}
                >
                    {t`Shut down server`}
                </Button>
            )}
        </Stack>
    );
};
