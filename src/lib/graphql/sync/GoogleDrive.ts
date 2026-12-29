/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import gql from 'graphql-tag';

// fork: syncing through the file Komikku keeps in the user's Google Drive

export const GET_GOOGLE_DRIVE_STATUS = gql`
    query GET_GOOGLE_DRIVE_STATUS {
        googleDriveStatus {
            configured
            signedIn
            selected
            fileName
            restorePending
            restoredBy
        }
    }
`;

export const GET_GOOGLE_DRIVE_HISTORY = gql`
    query GET_GOOGLE_DRIVE_HISTORY {
        googleDriveHistory {
            devices {
                id
                name
                lastSync
            }
            log {
                at
                deviceName
                kind
                added
                updated
                removed
                received
            }
            copies {
                id
                savedAt
                size
            }
        }
    }
`;

export const SET_SYNC_SERVICE = gql`
    mutation SET_SYNC_SERVICE($input: SetSyncServiceInput!) {
        setSyncService(input: $input) {
            googleDrive
        }
    }
`;

export const START_GOOGLE_DRIVE_SIGN_IN = gql`
    mutation START_GOOGLE_DRIVE_SIGN_IN($input: StartGoogleDriveSignInInput = {}) {
        startGoogleDriveSignIn(input: $input) {
            url
        }
    }
`;

export const SIGN_OUT_GOOGLE_DRIVE = gql`
    mutation SIGN_OUT_GOOGLE_DRIVE($input: SignOutGoogleDriveInput = {}) {
        signOutGoogleDrive(input: $input) {
            clientMutationId
        }
    }
`;

export const SET_GOOGLE_DRIVE_FILE_NAME = gql`
    mutation SET_GOOGLE_DRIVE_FILE_NAME($input: SetGoogleDriveFileNameInput!) {
        setGoogleDriveFileName(input: $input) {
            fileName
        }
    }
`;

export const APPROVE_GOOGLE_DRIVE_RESTORE = gql`
    mutation APPROVE_GOOGLE_DRIVE_RESTORE($input: ApproveGoogleDriveRestoreInput = {}) {
        approveGoogleDriveRestore(input: $input) {
            clientMutationId
        }
    }
`;

export const RESTORE_GOOGLE_DRIVE_COPY = gql`
    mutation RESTORE_GOOGLE_DRIVE_COPY($input: RestoreGoogleDriveCopyInput!) {
        restoreGoogleDriveCopy(input: $input) {
            clientMutationId
        }
    }
`;

export const DELETE_GOOGLE_DRIVE_DATA = gql`
    mutation DELETE_GOOGLE_DRIVE_DATA($input: DeleteGoogleDriveDataInput!) {
        deleteGoogleDriveData(input: $input) {
            deleted
        }
    }
`;
