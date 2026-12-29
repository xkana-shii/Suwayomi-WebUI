/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import type { CssVarsThemeOptions } from '@mui/material/styles';
import { t } from '@lingui/core/macro';

export type TBaseTheme = {
    isCustom: boolean;
    getName: () => string;
    muiTheme: Omit<CssVarsThemeOptions, 'activeMode'>;
};

export const themes = {
    default: {
        isCustom: false,
        getName: () => t`Default`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#5b74ef',
                        },
                        secondary: {
                            main: '#efd65b',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#5b74ef',
                        },
                        secondary: {
                            main: '#efd65b',
                        },
                    },
                },
            },
        },
    },
    cottoncandy: {
        isCustom: false,
        getName: () => t`Cotton Candy`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#8f4a4c',
                        },
                        secondary: {
                            main: '#00696d',
                        },
                        background: {
                            paper: '#fbeaeb',
                            default: '#fff8f7',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#ffb3b4',
                        },
                        secondary: {
                            main: '#80d4d8',
                        },
                        background: {
                            paper: '#261d1e',
                            default: '#1a1111',
                        },
                    },
                },
            },
        },
    },
    mocha: {
        isCustom: false,
        getName: () => t`Mocha`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#89511f',
                        },
                        secondary: {
                            main: '#815511',
                        },
                        background: {
                            paper: '#fbebe1',
                            default: '#fff8f5',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#ffb77f',
                        },
                        secondary: {
                            main: '#f6bc70',
                        },
                        background: {
                            paper: '#261e18',
                            default: '#19120c',
                        },
                    },
                },
            },
        },
    },
    catppuccin: {
        isCustom: false,
        getName: () => t`Catppuccin`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#8839ef',
                        },
                        secondary: {
                            main: '#7287fd',
                        },
                        background: {
                            paper: '#eff1f5',
                            default: '#e6e9ef',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#cba6f7',
                        },
                        secondary: {
                            main: '#b4befe',
                        },
                        background: {
                            paper: '#1e1e2e',
                            default: '#181825',
                        },
                    },
                },
            },
        },
    },
    greenapple: {
        isCustom: false,
        getName: () => t`Green Apple`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#005927',
                        },
                        secondary: {
                            main: '#9d0012',
                        },
                        background: {
                            paper: '#eaefe6',
                            default: '#f6fbf2',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#7adb8f',
                        },
                        secondary: {
                            main: '#ffb3ac',
                        },
                        background: {
                            paper: '#1c211c',
                            default: '#0f1510',
                        },
                    },
                },
            },
        },
    },
    lavender: {
        isCustom: false,
        getName: () => t`Lavender`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#6d41c8',
                        },
                        secondary: {
                            main: '#7b46af',
                        },
                        background: {
                            paper: '#e4d5f8',
                            default: '#ede2ff',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#a177ff',
                        },
                        secondary: {
                            main: '#cdbdff',
                        },
                        background: {
                            paper: '#1d193b',
                            default: '#111129',
                        },
                    },
                },
            },
        },
    },
    midnightdusk: {
        isCustom: false,
        getName: () => t`Midnight Dusk`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#bb0054',
                        },
                        secondary: {
                            main: '#006638',
                        },
                        background: {
                            paper: '#f9e6f1',
                            default: '#fffbff',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#f02475',
                        },
                        secondary: {
                            main: '#55971c',
                        },
                        background: {
                            paper: '#281624',
                            default: '#16151d',
                        },
                    },
                },
            },
        },
    },
    nord: {
        isCustom: false,
        getName: () => t`Nord`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#5e81ac',
                        },
                        secondary: {
                            main: '#81a1c1',
                        },
                        background: {
                            paper: '#dae0ea',
                            default: '#eceff4',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#88c0d0',
                        },
                        secondary: {
                            main: '#81a1c1',
                        },
                        background: {
                            paper: '#414c5c',
                            default: '#2e3440',
                        },
                    },
                },
            },
        },
    },
    strawberrydaiquiri: {
        isCustom: false,
        getName: () => t`Strawberry Daiquiri`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#a10833',
                        },
                        secondary: {
                            main: '#5f441d',
                        },
                        background: {
                            paper: '#f6eaed',
                            default: '#fafafa',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#ffb2b8',
                        },
                        secondary: {
                            main: '#ed4a65',
                        },
                        background: {
                            paper: '#322727',
                            default: '#201a1a',
                        },
                    },
                },
            },
        },
    },
    tako: {
        isCustom: false,
        getName: () => t`Tako`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#66577e',
                        },
                        secondary: {
                            main: '#f3b375',
                        },
                        background: {
                            paper: '#e8e0eb',
                            default: '#f7f5ff',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#f3b375',
                        },
                        secondary: {
                            main: '#66577e',
                        },
                        background: {
                            paper: '#2a2a3c',
                            default: '#21212e',
                        },
                    },
                },
            },
        },
    },
    tealturquoise: {
        isCustom: false,
        getName: () => t`Teal & Turquoise`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#008080',
                        },
                        secondary: {
                            main: '#ff7f7f',
                        },
                        background: {
                            paper: '#ebf3f1',
                            default: '#fafafa',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#40e0d0',
                        },
                        secondary: {
                            main: '#bf1f2f',
                        },
                        background: {
                            paper: '#233133',
                            default: '#202125',
                        },
                    },
                },
            },
        },
    },
    tidalwave: {
        isCustom: false,
        getName: () => t`Tidal Wave`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#006780',
                        },
                        secondary: {
                            main: '#92f7bc',
                        },
                        background: {
                            paper: '#e8eff5',
                            default: '#fdfbff',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#5ed4fc',
                        },
                        secondary: {
                            main: '#92f7bc',
                        },
                        background: {
                            paper: '#082b4b',
                            default: '#001c3b',
                        },
                    },
                },
            },
        },
    },
    yinyang: {
        isCustom: false,
        getName: () => t`Yin & Yang`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#000000',
                        },
                        secondary: {
                            main: '#ffffff',
                        },
                        background: {
                            paper: '#e8e8e8',
                            default: '#fdfdfd',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#ffffff',
                        },
                        secondary: {
                            main: '#000000',
                        },
                        background: {
                            paper: '#313131',
                            default: '#1e1e1e',
                        },
                    },
                },
            },
        },
    },
    yotsuba: {
        isCustom: false,
        getName: () => t`Yotsuba`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#ae3200',
                        },
                        secondary: {
                            main: '#6b5e2f',
                        },
                        background: {
                            paper: '#f6ebe7',
                            default: '#fcfcfc',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#ffb59d',
                        },
                        secondary: {
                            main: '#d7c68d',
                        },
                        background: {
                            paper: '#332723',
                            default: '#211a18',
                        },
                    },
                },
            },
        },
    },
    tokyonight: {
        isCustom: false,
        getName: () => t`Tokyo Night`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#2e7de9',
                        },
                        secondary: {
                            main: '#007197',
                        },
                        background: {
                            paper: '#c1c9df',
                            default: '#e1e2e7',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#82aaff',
                        },
                        secondary: {
                            main: '#86e1fc',
                        },
                        background: {
                            paper: '#2d304b',
                            default: '#222436',
                        },
                    },
                },
            },
        },
    },
    monochrome: {
        isCustom: false,
        getName: () => t`Monochrome`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#000000',
                        },
                        secondary: {
                            main: '#888888',
                        },
                        background: {
                            paper: '#ffffff',
                            default: '#ffffff',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#ffffff',
                        },
                        secondary: {
                            main: '#777777',
                        },
                        background: {
                            paper: '#000000',
                            default: '#000000',
                        },
                    },
                },
            },
        },
    },
    cloudflare: {
        isCustom: false,
        getName: () => t`Cloudflare`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#f38020',
                        },
                        secondary: {
                            main: '#eff2f5',
                        },
                        background: {
                            paper: '#b9b0cc',
                            default: '#eff2f5',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#f38020',
                        },
                        secondary: {
                            main: '#1b1b22',
                        },
                        background: {
                            paper: '#3f3f46',
                            default: '#1b1b22',
                        },
                    },
                },
            },
        },
    },
    doom: {
        isCustom: false,
        getName: () => t`Doom`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#ff0000',
                        },
                        secondary: {
                            main: '#bfbfbf',
                        },
                        background: {
                            paper: '#4d4d4d',
                            default: '#212121',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#ff0000',
                        },
                        secondary: {
                            main: '#bfbfbf',
                        },
                        background: {
                            paper: '#303030',
                            default: '#1b1b1b',
                        },
                    },
                },
            },
        },
    },
    matrix: {
        isCustom: false,
        getName: () => t`Matrix`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#00ff00',
                        },
                        secondary: {
                            main: '#000000',
                        },
                        background: {
                            paper: '#111111',
                            default: '#000000',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#00ff00',
                        },
                        secondary: {
                            main: '#ffffff',
                        },
                        background: {
                            paper: '#212121',
                            default: '#111111',
                        },
                    },
                },
            },
        },
    },
    sapphire: {
        isCustom: false,
        getName: () => t`Sapphire`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#1e88e5',
                        },
                        secondary: {
                            main: '#e1f5fe',
                        },
                        background: {
                            paper: '#b3e5fc',
                            default: '#ffffff',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#1e88e5',
                        },
                        secondary: {
                            main: '#212121',
                        },
                        background: {
                            paper: '#424242',
                            default: '#212121',
                        },
                    },
                },
            },
        },
    },
    dune: {
        isCustom: false,
        getName: () => t`Dune`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#897869',
                        },
                        secondary: {
                            main: '#697a89',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#897869',
                        },
                        secondary: {
                            main: '#697a89',
                        },
                    },
                },
            },
        },
    },
    'tree frog green': {
        isCustom: false,
        getName: () => t`Tree Frog Green`,
        muiTheme: {
            colorSchemes: {
                light: {
                    palette: {
                        primary: {
                            main: '#4f9513',
                        },
                        secondary: {
                            main: '#581395',
                        },
                        background: {
                            paper: '#dde6d0',
                            default: '#edf1e6',
                        },
                    },
                },
                dark: {
                    palette: {
                        primary: {
                            main: '#8ace31',
                        },
                        secondary: {
                            main: '#7531CE',
                        },
                    },
                },
            },
        },
    },
} as const satisfies Record<string, TBaseTheme>;
