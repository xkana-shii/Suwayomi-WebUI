/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Rating from '@mui/material/Rating';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TranslateIcon from '@mui/icons-material/Translate';
import { useLingui } from '@lingui/react/macro';
import { msg } from '@lingui/core/macro';
import type { MessageDescriptor } from '@lingui/core';
import type { MangaKomikkuDetailsType } from '@/lib/graphql/generated/graphql-base.types.ts';

export type MangaKomikkuDetailsInfo = {
    komikkuDetails?: Partial<
        Pick<
            MangaKomikkuDetailsType,
            | 'altTitles'
            | 'customAltTitles'
            | 'banner'
            | 'language'
            | 'originalLanguage'
            | 'contentRating'
            | 'score'
            | 'customScore'
            | 'votes'
            | 'views'
            | 'likes'
            | 'followers'
            | 'externalLinks'
            | 'extraInfo'
        >
    > | null;
};

const CONTENT_RATING_LABELS: MessageDescriptor[] = [msg`Everyone`, msg`Teen`, msg`Mature`, msg`Adults`];

/** The titles to show: the user's own when they edited them, else the ones of the source. */
export const getKomikkuAltTitles = (manga: MangaKomikkuDetailsInfo): string[] =>
    manga.komikkuDetails?.customAltTitles ?? manga.komikkuDetails?.altTitles ?? [];

/** The score from 0 to 100: the user's own when they entered one, else the one of the source or tracker. */
export const getKomikkuScore = (manga: MangaKomikkuDetailsInfo): number | null =>
    manga.komikkuDetails?.customScore ?? manga.komikkuDetails?.score ?? null;

export const formatKomikkuScore = (score: number): string => (score / 10).toFixed(1);

const compactFormat = new Intl.NumberFormat(undefined, { notation: 'compact' });

const languageName = (tag: string): string => {
    try {
        return new Intl.DisplayNames(undefined, { type: 'language' }).of(tag) ?? tag;
    } catch {
        return tag;
    }
};

const sameLanguage = (first: string, second: string): boolean =>
    first.toLowerCase().split('-')[0] === second.toLowerCase().split('-')[0];

export const KomikkuAltTitles = ({ manga }: { manga: MangaKomikkuDetailsInfo }) => {
    const altTitles = getKomikkuAltTitles(manga);
    if (!altTitles.length) {
        return null;
    }

    return (
        <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word', mb: 1 }}>
            {altTitles.join(' · ')}
        </Typography>
    );
};

/** The score, content rating, languages, stats, links and extra info Komikku keeps of a manga. */
export const MangaKomikkuInfo = ({ manga }: { manga: MangaKomikkuDetailsInfo }) => {
    const { t, i18n } = useLingui();
    const details = manga.komikkuDetails;
    if (!details) {
        return null;
    }

    const score = getKomikkuScore(manga);
    const contentRating = details.contentRating != null ? CONTENT_RATING_LABELS[details.contentRating] : undefined;
    const originalLanguage =
        details.originalLanguage && !(details.language && sameLanguage(details.language, details.originalLanguage))
            ? details.originalLanguage
            : null;
    const stats: [string, number][] = [];
    // the counts are 64-bit numbers, which GraphQL sends as text
    [
        [t`Views`, details.views],
        [t`Likes`, details.likes],
        [t`Followers`, details.followers],
    ].forEach(([label, value]) => {
        if (value != null && Number.isFinite(Number(value))) {
            stats.push([label as string, Number(value)]);
        }
    });
    const links = details.externalLinks ?? [];
    const extraInfo = details.extraInfo ?? [];

    if (
        score == null &&
        !contentRating &&
        !originalLanguage &&
        !stats.length &&
        !links.length &&
        !extraInfo.length &&
        !details.banner
    ) {
        return null;
    }

    return (
        <Stack sx={{ gap: 1, px: 2, py: 1 }}>
            {details.banner && (
                <Box
                    component="img"
                    src={details.banner}
                    alt=""
                    loading="lazy"
                    sx={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 1 }}
                />
            )}
            {(score != null || contentRating || originalLanguage) && (
                <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                    {score != null && (
                        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 0.75 }}>
                            <Rating value={score / 20} precision={0.25} readOnly size="small" />
                            <Typography variant="subtitle2">{formatKomikkuScore(score)}</Typography>
                            {details.votes != null && details.customScore == null && (
                                <Typography variant="caption" color="text.secondary">
                                    ({compactFormat.format(details.votes)})
                                </Typography>
                            )}
                        </Stack>
                    )}
                    {contentRating && <Chip size="small" label={i18n._(contentRating)} />}
                    {originalLanguage && (
                        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 0.5 }} color="text.secondary">
                            <TranslateIcon fontSize="small" />
                            <Typography variant="body2">{languageName(originalLanguage)}</Typography>
                        </Stack>
                    )}
                </Stack>
            )}
            {!!stats.length && (
                <Stack sx={{ flexDirection: 'row', gap: 2, flexWrap: 'wrap' }}>
                    {stats.map(([label, value]) => (
                        <Typography key={label} variant="body2" color="text.secondary">
                            {label}: {compactFormat.format(value)}
                        </Typography>
                    ))}
                </Stack>
            )}
            {extraInfo.map((info) => (
                <Typography key={`${info.label}:${info.value}`} variant="body2">
                    <Box component="span" sx={{ color: 'text.secondary' }}>
                        {info.label}:{' '}
                    </Box>
                    {info.value}
                </Typography>
            ))}
            {!!links.length && (
                <Stack sx={{ flexDirection: 'row', gap: 1, flexWrap: 'wrap' }}>
                    {links.map((link) => (
                        <Chip
                            key={`${link.label}:${link.url}`}
                            size="small"
                            variant="outlined"
                            clickable
                            component={Link}
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            label={link.label}
                        />
                    ))}
                </Stack>
            )}
        </Stack>
    );
};
