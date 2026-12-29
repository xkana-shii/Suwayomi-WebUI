/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Switch from '@mui/material/Switch';
import { useLingui } from '@lingui/react/macro';
import { ListSubheader } from '@/base/components/lists/ListSubheader.tsx';
import { TextSetting } from '@/base/components/settings/text/TextSetting.tsx';
import { Confirmation } from '@/base/AppAwaitableComponent.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getDateString } from '@/base/utils/DateHelper.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { requestManager } from '@/lib/requests/RequestManager.ts';

const seconds = (value: string | number) => getDateString(Number(value) * 1000, true, true);

// fork: syncing through the file Komikku keeps in the hidden app folder of the user's Google Drive
export const GoogleDriveSyncSettings = () => {
    const { t } = useLingui();
    const [showHistory, setShowHistory] = useState(false);

    const statusRequest = requestManager.useGetGoogleDriveStatus({ pollInterval: 5000 });
    const historyRequest = requestManager.useGetGoogleDriveHistory({ skip: !showHistory, fetchPolicy: 'network-only' });
    const status = statusRequest.data?.googleDriveStatus;
    const history = historyRequest.data?.googleDriveHistory;

    if (!status) {
        return null;
    }

    const run = async (action: () => Promise<unknown>, failure: string) => {
        try {
            await action();
            await statusRequest.refetch();
        } catch (e) {
            Notifications.error(failure, getErrorMessage(e));
        }
    };

    const signIn = () =>
        run(
            async () => {
                const response = await requestManager.startGoogleDriveSignIn().response;
                const url = response.data?.startGoogleDriveSignIn.url;
                if (url) {
                    window.open(url, '_blank', 'noopener');
                }
            },
            t`Could not start the Google sign-in`,
        );

    const restoreCopy = async (copyId: string, savedAt: string) => {
        try {
            await Confirmation.show({
                title: t`Restore this copy?`,
                message: t`The library on Google Drive goes back to the copy from ${savedAt} on every device. The other devices ask before they use it, and this server takes it at its next sync. What is on Drive now is kept as a copy too.`,
            });
        } catch {
            return;
        }
        await run(
            async () => {
                await requestManager.restoreGoogleDriveCopy(copyId).response;
                await historyRequest.refetch();
                Notifications.show(t`The copy was put back. Sync to use it here.`, { variant: 'success' });
            },
            t`Could not restore the copy`,
        );
    };

    const download = async (copyId?: string) =>
        run(
            async () => {
                const response = await requestManager
                    .getClient()
                    .get(`/api/v1/google-drive/download${copyId ? `?copy=${encodeURIComponent(copyId)}` : ''}`);
                const url = URL.createObjectURL(await response.blob());
                const link = document.createElement('a');
                link.href = url;
                link.download = 'Suwayomi_drive_copy.proto.gz';
                link.click();
                URL.revokeObjectURL(url);
            },
            t`Could not download the file`,
        );

    const deleteData = async () => {
        try {
            await Confirmation.show({
                title: t`Delete the sync data on Google Drive?`,
                message: t`The library, its copies and the log are deleted from your Google Drive for every device. The backups in the visible folder stay. The next sync uploads this server's library again.`,
            });
        } catch {
            return;
        }
        await run(
            async () => {
                await requestManager.deleteGoogleDriveData().response;
                await historyRequest.refetch();
                Notifications.show(t`The sync data was deleted from Google Drive.`, { variant: 'success' });
            },
            t`Could not delete the sync data`,
        );
    };

    return (
        <List
            subheader={
                <ListSubheader component="div" id="server-settings-sync-google-drive">
                    {t`Google Drive`}
                </ListSubheader>
            }
        >
            {!status.configured && (
                <ListItem>
                    <Alert severity="warning" sx={{ width: '100%' }}>
                        {t`This build has no Google client. Add the GOOGLE_CLIENT_SECRETS_JSON secret to the build, or put client_secrets.json in the server's data folder.`}
                    </Alert>
                </ListItem>
            )}
            <ListItem>
                <ListItemText
                    primary={t`Sync through Google Drive`}
                    secondary={t`Use the file Komikku keeps in your Google Drive instead of a SyncYomi server. Needs the sync switch above.`}
                />
                <Switch
                    edge="end"
                    checked={status.selected}
                    onChange={(e) =>
                        run(
                            async () => requestManager.setSyncService(e.target.checked).response,
                            t`Could not change the sync service`,
                        )
                    }
                />
            </ListItem>
            <ListItem>
                <ListItemText
                    primary={status.signedIn ? t`Signed in to Google` : t`Not signed in to Google`}
                    secondary={t`Google brings you back to this server on this machine, so sign in from the machine it runs on.`}
                />
                {status.signedIn ? (
                    <Button
                        onClick={() =>
                            run(
                                async () => requestManager.signOutGoogleDrive().response,
                                t`Could not sign out of Google`,
                            )
                        }
                    >
                        {t`Sign out`}
                    </Button>
                ) : (
                    <Button variant="contained" disabled={!status.configured} onClick={signIn}>
                        {t`Sign in`}
                    </Button>
                )}
            </ListItem>
            <TextSetting
                settingName={t`File name in Drive`}
                settingDescription={t`Has to be the name Komikku uses: its app name followed by _sync.proto.gz`}
                value={status.fileName}
                handleChange={(fileName) =>
                    run(
                        async () => requestManager.setGoogleDriveFileName(fileName).response,
                        t`Could not change the file name`,
                    )
                }
            />
            {status.restorePending && (
                <ListItem>
                    <Alert
                        severity="warning"
                        sx={{ width: '100%' }}
                        action={
                            <Button
                                color="inherit"
                                size="small"
                                onClick={() =>
                                    run(
                                        async () => requestManager.approveGoogleDriveRestore().response,
                                        t`Could not approve the restore`,
                                    )
                                }
                            >
                                {t`Use it here`}
                            </Button>
                        }
                    >
                        {t`Another device (${status.restoredBy || t`unknown`}) restored an older copy of the library on Google Drive. Syncing is paused until you agree to use it here too.`}
                    </Alert>
                </ListItem>
            )}
            <ListItem>
                <ListItemText
                    primary={t`Devices, sync log and older copies`}
                    secondary={t`The last 10 copies of the file are kept, and a backup is saved before every sync.`}
                />
                <Button disabled={!status.signedIn} onClick={() => setShowHistory((shown) => !shown)}>
                    {showHistory ? t`Hide` : t`Show`}
                </Button>
            </ListItem>
            <Collapse in={showHistory && status.signedIn}>
                {historyRequest.error && (
                    <ListItem>
                        <Alert severity="error" sx={{ width: '100%' }}>
                            {getErrorMessage(historyRequest.error)}
                        </Alert>
                    </ListItem>
                )}
                {history?.devices.map((device) => (
                    <ListItem key={device.id}>
                        <ListItemText primary={device.name} secondary={t`Last synced ${seconds(device.lastSync)}`} />
                    </ListItem>
                ))}
                {history?.log.slice(0, 20).map((entry) => (
                    <ListItem key={`${entry.at}-${entry.deviceName}-${entry.kind}`}>
                        <ListItemText
                            primary={`${entry.deviceName} · ${entry.kind}`}
                            secondary={`${seconds(entry.at)} · +${entry.added} ~${entry.updated} -${entry.removed} ↓${entry.received}`}
                        />
                    </ListItem>
                ))}
                <ListItem>
                    <ListItemText primary={t`Library on Google Drive`} />
                    <Button onClick={() => download()}>{t`Download`}</Button>
                    <Button color="error" onClick={deleteData}>
                        {t`Delete sync data`}
                    </Button>
                </ListItem>
                {history?.copies.map((copy) => (
                    <ListItem key={copy.id}>
                        <ListItemText primary={t`Copy from ${seconds(copy.savedAt)}`} />
                        <Button onClick={() => download(copy.id)}>{t`Download`}</Button>
                        <Button onClick={() => restoreCopy(copy.id, seconds(copy.savedAt))}>{t`Restore`}</Button>
                    </ListItem>
                ))}
            </Collapse>
        </List>
    );
};
