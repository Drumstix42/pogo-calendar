import * as yuku from '@prettier/plugin-yuku';
import sortImports from '@trivago/prettier-plugin-sort-imports';

// The sort plugin only sorts imports for parsers it wraps, and Yuku takes over .js/.ts files, so its parsers
// borrow the sort plugin's preprocessor. Remove once the sort plugin supports Yuku itself (then just list both).
const sortPreprocess = sortImports.parsers.typescript.preprocess;
const yukuWithImportSorting = {
    parsers: {
        yuku: { ...yuku.parsers.yuku, preprocess: sortPreprocess },
        'yuku-ts': { ...yuku.parsers['yuku-ts'], preprocess: sortPreprocess },
    },
};

export default {
    arrowParens: 'avoid',
    bracketSpacing: true,
    endOfLine: 'auto',
    printWidth: 150,
    semi: true,
    singleQuote: true,
    tabWidth: 4,
    trailingComma: 'all',
    useTabs: false,
    vueIndentScriptAndStyle: false,

    // Import sorting configuration
    importOrder: [
        '^./styles/bootstrap-custom.scss$', // Specific style import first
        `<THIRD_PARTY_MODULES>`, // this is first by default, can be commented out if already first
        '^(@/|[./])(?!.*\\.vue$)', // Local non-component imports (@ alias or relative paths excluding .vue)
        '(@/.*|.*)\\.vue$', // Local component imports (.vue files with @ alias or relative paths)
    ],
    importOrderSeparation: true,
    importOrderSortSpecifiers: true,

    // Order matters: the Yuku wrapper must come after Yuku so its parsers win
    plugins: [sortImports, yuku, yukuWithImportSorting],
};
