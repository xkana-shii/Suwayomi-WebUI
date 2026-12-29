/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { useState } from 'react';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Collapse from '@mui/material/Collapse';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import DeleteIcon from '@mui/icons-material/Delete';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import FolderIcon from '@mui/icons-material/Folder';
import { useLingui } from '@lingui/react/macro';
import { CustomTooltip } from '@/base/components/CustomTooltip.tsx';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import type { GetSourceCategoriesQuery } from '@/lib/graphql/generated/graphql.ts';

type SourceCategory = GetSourceCategoriesQuery['sourceCategories'][number];

const SourceCategoryRow = ({
    category,
    sources,
    onChange,
}: {
    category: SourceCategory;
    sources: { id: string; displayName: string }[];
    onChange: () => void;
}) => {
    const { t } = useLingui();
    const [isOpen, setIsOpen] = useState(false);
    const [name, setName] = useState(category.name);

    const run = (request: Promise<unknown>) =>
        request.then(onChange).catch((e) => Notifications.error(t`Failed to save changes`, getErrorMessage(e)));

    const toggle = (id: string) =>
        run(
            requestManager.updateSourceCategory({
                id: category.id,
                sources: category.sources.includes(id)
                    ? category.sources.filter((source) => source !== id)
                    : [...category.sources, id],
            }).response,
        );

    return (
        <>
            <ListItem
                disablePadding
                secondaryAction={
                    <IconButton
                        edge="end"
                        aria-label={t`Delete`}
                        onClick={() => run(requestManager.deleteSourceCategory(category.id).response)}
                    >
                        <DeleteIcon />
                    </IconButton>
                }
            >
                <ListItemButton onClick={() => setIsOpen(!isOpen)}>
                    <ListItemText primary={category.name} secondary={t`${category.sources.length} sources`} />
                    {isOpen ? <ExpandLess /> : <ExpandMore />}
                </ListItemButton>
            </ListItem>
            <Collapse in={isOpen} unmountOnExit>
                <Stack sx={{ px: 2, pb: 1 }} spacing={1}>
                    <TextField
                        size="small"
                        value={name}
                        label={t`Name`}
                        onChange={(e) => setName(e.target.value)}
                        onBlur={() => {
                            if (name.trim() && name !== category.name) {
                                run(requestManager.updateSourceCategory({ id: category.id, name }).response);
                            }
                        }}
                    />
                    <List dense disablePadding>
                        {sources.map((source) => (
                            <ListItemButton key={source.id} onClick={() => toggle(source.id)}>
                                <Checkbox edge="start" checked={category.sources.includes(source.id)} />
                                <ListItemText primary={source.displayName} />
                            </ListItemButton>
                        ))}
                    </List>
                </Stack>
            </Collapse>
        </>
    );
};

export const SourceCategoriesButton = ({ sources }: { sources: { id: string; displayName: string }[] }) => {
    const { t } = useLingui();
    const [isOpen, setIsOpen] = useState(false);
    const [newName, setNewName] = useState('');
    const { data, refetch } = requestManager.useGetSourceCategories({ skip: !isOpen });
    const categories = data?.sourceCategories ?? [];

    const create = () => {
        const name = newName.trim();
        if (!name) {
            return;
        }

        requestManager
            .createSourceCategory({ name, sources: [] })
            .response.then(() => {
                setNewName('');
                return refetch();
            })
            .catch((e) => Notifications.error(t`Failed to save changes`, getErrorMessage(e)));
    };

    return (
        <>
            <CustomTooltip title={t`Source categories`}>
                <IconButton color="inherit" onClick={() => setIsOpen(true)}>
                    <FolderIcon />
                </IconButton>
            </CustomTooltip>
            <Dialog open={isOpen} onClose={() => setIsOpen(false)} fullWidth maxWidth="sm">
                <DialogTitle>{t`Source categories`}</DialogTitle>
                <DialogContent>
                    <List disablePadding>
                        {categories.map((category) => (
                            <SourceCategoryRow
                                key={category.id}
                                category={category}
                                sources={sources}
                                onChange={() => {
                                    refetch().catch(() => {});
                                }}
                            />
                        ))}
                    </List>
                    <Stack direction="row" spacing={1} sx={{ pt: 2 }}>
                        <TextField
                            size="small"
                            fullWidth
                            label={t`New category`}
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && create()}
                        />
                        <Button onClick={create} disabled={!newName.trim()}>
                            {t`Add`}
                        </Button>
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setIsOpen(false)}>{t`Close`}</Button>
                </DialogActions>
            </Dialog>
        </>
    );
};
