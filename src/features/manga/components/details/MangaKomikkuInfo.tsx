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
import type { MangaKomikkuDetailsType, MangaTrackerDetailsType } from '@/lib/graphql/generated/graphql-base.types.ts';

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
            | 'votes'
            | 'views'
            | 'likes'
            | 'followers'
            | 'externalLinks'
            | 'extraInfo'
        >
    > | null;
    // what the site the manga is tracked with tells; used where Komikku's data has nothing
    trackerDetails?: Partial<
        Pick<MangaTrackerDetailsType, 'altTitles' | 'score' | 'contentRating' | 'originalLanguage'>
    > | null;
};

const CONTENT_RATING_LABELS: MessageDescriptor[] = [msg`Everyone`, msg`Teen`, msg`Mature`, msg`Adults`];

/** The titles of the source or the site, without the user's edit. */
export const getSiteAltTitles = (manga: MangaKomikkuDetailsInfo): string[] =>
    manga.komikkuDetails?.altTitles?.length ? manga.komikkuDetails.altTitles : (manga.trackerDetails?.altTitles ?? []);

/** The titles to show: the user's own when they edited them, else the ones of the source or the site. */
export const getKomikkuAltTitles = (manga: MangaKomikkuDetailsInfo): string[] =>
    manga.komikkuDetails?.customAltTitles ?? getSiteAltTitles(manga);

/** The score from 0 to 100. It only comes from a site: the one Komikku has, else the one the manga is tracked with. */
export const getKomikkuScore = (manga: MangaKomikkuDetailsInfo): number | null =>
    manga.komikkuDetails?.score ?? manga.trackerDetails?.score ?? null;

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
    const details = manga.komikkuDetails ?? {};

    const score = getKomikkuScore(manga);
    const contentRatingCode = details.contentRating ?? manga.trackerDetails?.contentRating;
    const contentRating = contentRatingCode != null ? CONTENT_RATING_LABELS[contentRatingCode] : undefined;
    const originalLanguageTag = details.originalLanguage ?? manga.trackerDetails?.originalLanguage;
    const originalLanguage =
        originalLanguageTag && !(details.language && sameLanguage(details.language, originalLanguageTag))
            ? originalLanguageTag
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
                            {details.votes != null && details.score != null && (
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
