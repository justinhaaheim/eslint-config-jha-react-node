'use strict';

var globals = require('globals');
var js = require('@eslint/js');
var restrictedGlobals = require('confusing-browser-globals');
var eslintConfigPrettier = require('eslint-config-prettier');
var importPlugin = require('eslint-plugin-import');
var simpleImportSort = require('eslint-plugin-simple-import-sort');
var sortKeys = require('eslint-plugin-sort-keys');
var typescriptSortKeys = require('eslint-plugin-typescript-sort-keys');
var tseslint = require('typescript-eslint');
var jsxA11y = require('eslint-plugin-jsx-a11y');
var reactPlugin = require('eslint-plugin-react');
var reactHooks = require('eslint-plugin-react-hooks');
var eslintPluginReactRefresh = require('eslint-plugin-react-refresh');

/* eslint-disable sort-keys/sort-keys-fix */

// Constants for rule severity
const OFF = 0;
const WARN = 1;
const ERROR = 2;

const NO_UNUSED_VARS_CONFIG = [
  WARN,
  {argsIgnorePattern: '^_', varsIgnorePattern: '^_'},
];

const NO_UNUSED_EXPRESSIONS_CONFIG = [
  ERROR,
  {allowShortCircuit: true, allowTaggedTemplates: true, allowTernary: true},
];

/**
 * Creates the base ESLint flat config array, parameterized by environment globals.
 * This allows base.js and node.js to share all the same rules while differing
 * only in which globals are available.
 *
 * @param {Record<string, boolean>} environmentGlobals - The globals to include (e.g., globals.browser or globals.node)
 * @returns {import('typescript-eslint').ConfigArray}
 */
function createBaseConfig(environmentGlobals) {
  return tseslint.config(
    {
      ignores: [
        '**/build/',
        '**/dist/',
        '**/node_modules/',
        // Full copies of the repo that Claude Code makes
        '**/.claude/worktrees/',
        // Files that tools write
        '**/.expo/',
        '**/dynamic-version.local.d.ts',
        '**/tmp/',
      ],
    },

    // Apply base JS recommended rules
    js.configs.recommended,

    // Apply prettier config (disables rules that conflict with prettier)
    // Note that we may want to periodically run the prettier cli tool to check
    // for any rules we are setting below that conflict with prettier.
    // See: https://github.com/prettier/eslint-config-prettier?tab=readme-ov-file#cli-helper-tool
    eslintConfigPrettier,

    // Base configuration for all JS/TS files
    {
      languageOptions: {
        ecmaVersion: 'latest',
        globals: {
          ...environmentGlobals,
        },
        sourceType: 'module',
      },

      linterOptions: {
        // We need to disable this here because otherwise it's impossible to prevent the linter from auto-fixing and removing the disable directives, even when we want to keep them.
        reportUnusedDisableDirectives: 0,
      },

      plugins: {
        import: importPlugin,
        'simple-import-sort': simpleImportSort,
        'sort-keys': sortKeys,
      },

      rules: {
        'import/first': ERROR,
        // Additional import rules from eslint-config-react-app
        'import/no-amd': ERROR,

        // // From eslint-config-react-app
        // 'import/no-anonymous-default-export': WARN,

        // eslint-config-react-app also uses ERROR
        'import/no-duplicates': ERROR,
        'import/no-unresolved': OFF, // From eslint-config-react-app
        'import/no-webpack-loader-syntax': ERROR, // From eslint-config-react-app

        // From eslint-config-react-app/base.js
        // Your existing general rules
        'no-console': OFF,

        'no-debugger': ERROR,

        // Add restricted globals from eslint-config-react-app
        'no-restricted-globals': [ERROR, ...restrictedGlobals],

        'no-shadow': ERROR,

        // @ts-expect-error No idea why this is complaining that this doesn't match RuleLevelAndOptions
        'no-unused-expressions': NO_UNUSED_EXPRESSIONS_CONFIG,

        // @ts-expect-error No idea why this is complaining
        'no-unused-vars': NO_UNUSED_VARS_CONFIG,

        'no-use-before-define': ERROR,

        'no-var': ERROR,

        'no-warning-comments': [
          ERROR,
          {location: 'anywhere', terms: ['nocommit']},
        ],

        // Quotes shouldn't be needed with prettier onboard
        // See: https://github.com/prettier/eslint-config-prettier?tab=readme-ov-file#quotes-deprecated
        // quotes: [
        //   ERROR,
        //   'single',
        //   {allowTemplateLiterals: true, avoidEscape: true},
        // ],

        // Import sorting (not in eslint-config-react-app)
        'simple-import-sort/exports': ERROR,

        'simple-import-sort/imports': [
          ERROR,
          {
            // The default grouping, but with type imports first as a separate group
            groups: [
              ['^.*\\u0000$'],
              ['^\\u0000'],
              ['^@?\\w'],
              ['^'],
              ['^\\.'],
            ],
          },
        ],

        // Disable the default sort-keys rule so we can use our fixable rule
        'sort-keys': OFF,

        'sort-keys/sort-keys-fix': WARN,
      },
    },

    // CommonJS files configuration. It has to follow the general block, whose
    // sourceType it replaces.
    {
      files: ['**/*.cjs'],
      languageOptions: {
        globals: {
          ...globals.node,
          ...globals.commonjs,
        },
        sourceType: 'commonjs',
      },
    },

    // TypeScript specific config with type checking
    {
      extends: [
        tseslint.configs.recommendedTypeChecked,
        tseslint.configs.stylisticTypeChecked,
      ],

      files: ['**/*.ts', '**/*.tsx', '**/*.mts', '**/*.cts'],

      languageOptions: {
        globals: {
          ...environmentGlobals,
        },
        parser: tseslint.parser,
        parserOptions: {
          // Add ecmaFeatures from eslint-config-react-app
          ecmaFeatures: {
            jsx: true,
          },

          // See: https://typescript-eslint.io/blog/announcing-typescript-eslint-v8-beta/#project-service
          projectService: true,

          sourceType: 'module',

          tsconfigRootDir: undefined,

          warnOnUnsupportedTypeScriptVersion: true, // From eslint-config-react-app
        },
      },

      plugins: {
        '@typescript-eslint': tseslint.plugin,
        'typescript-sort-keys': typescriptSortKeys,
      },

      // Let's avoid sorting these so we can keep together rule pairs that disable
      // the js version in favor of the typescript-eslint version
      rules: {
        '@typescript-eslint/ban-ts-comment': [
          WARN,
          {
            'ts-ignore': 'allow-with-description',
          },
        ],

        '@typescript-eslint/consistent-type-assertions': WARN,

        '@typescript-eslint/consistent-type-definitions': OFF,

        '@typescript-eslint/consistent-type-imports': [
          WARN,
          {prefer: 'type-imports'},
        ],

        '@typescript-eslint/no-array-constructor': WARN,

        '@typescript-eslint/no-inferrable-types': WARN,

        '@typescript-eslint/no-non-null-assertion': WARN,

        '@typescript-eslint/no-redeclare': WARN,

        '@typescript-eslint/no-require-imports': WARN,

        '@typescript-eslint/no-unused-expressions':
          NO_UNUSED_EXPRESSIONS_CONFIG,

        '@typescript-eslint/no-unused-vars': NO_UNUSED_VARS_CONFIG,

        '@typescript-eslint/strict-boolean-expressions': [
          'error',
          {
            allowString: false, // Disallow strings in boolean context
            allowNumber: false, // Disallow numbers in boolean context
            allowNullableObject: false, // Disallow nullable objects in boolean context
            allowNullableBoolean: false, // Disallow nullable booleans without explicit check
            allowNullableString: false, // Disallow nullable strings without explicit check
            allowNullableNumber: false, // Disallow nullable numbers without explicit check
            allowAny: false, // Disallow 'any' type in boolean context
          },
        ],

        '@typescript-eslint/no-use-before-define': [
          // From eslint-config-react-app
          ERROR,
          {
            typedefs: false,
          },
        ],

        '@typescript-eslint/prefer-nullish-coalescing': [
          WARN,
          {ignoreIfStatements: true},
        ],

        '@typescript-eslint/return-await': [ERROR, 'always'],

        // From eslint-config-react-app
        'no-array-constructor': OFF,

        '@typescript-eslint/no-shadow': ERROR,

        // From eslint-config-react-app
        'no-redeclare': OFF,

        // Disable base rule as it can report incorrect errors with TypeScript
        'no-return-await': OFF,

        'no-shadow': OFF,

        // From eslint-config-react-app
        'no-unused-expressions': OFF,

        'no-unused-vars': OFF,

        'no-use-before-define': OFF,

        'typescript-sort-keys/interface': WARN,
        'typescript-sort-keys/string-enum': WARN, // or whatever severity you prefer
      },
    },
  );
}

var base = createBaseConfig({...globals.browser, ...globals.builtin});

var react = tseslint.config(
  // React plugins and rules that apply to all files
  {
    plugins: {
      'jsx-a11y': jsxA11y,
      react: reactPlugin,
      'react-hooks': reactHooks,
      'react-refresh': eslintPluginReactRefresh.reactRefresh.plugin,
    },

    rules: {
      // JSX A11y rules
      'jsx-a11y/alt-text': ERROR, // eslint-config-react-app uses WARN
      'jsx-a11y/anchor-has-content': ERROR, // eslint-config-react-app uses WARN
      'jsx-a11y/anchor-is-valid': ERROR, // eslint-config-react-app uses WARN

      // Additional JSX A11y rules from eslint-config-react-app
      'jsx-a11y/aria-activedescendant-has-tabindex': WARN,

      // eslint-config-react-app uses WARN with aspects: ['noHref', 'invalidHref']
      'jsx-a11y/aria-props': ERROR,

      // From eslint-config-react-app
      'jsx-a11y/aria-proptypes': WARN,

      // eslint-config-react-app uses WARN
      'jsx-a11y/aria-role': ERROR,

      // From eslint-config-react-app
      'jsx-a11y/aria-unsupported-elements': WARN,

      // eslint-config-react-app uses WARN with ignoreNonDOM: true
      'jsx-a11y/click-events-have-key-events': WARN,

      // From eslint-config-react-app
      'jsx-a11y/heading-has-content': WARN,

      // From eslint-config-react-app
      'jsx-a11y/iframe-has-title': WARN,

      'jsx-a11y/img-redundant-alt': ERROR,

      // From eslint-config-react-app
      'jsx-a11y/no-access-key': WARN,

      // From eslint-config-react-app
      'jsx-a11y/no-distracting-elements': WARN,

      // eslint-config-react-app uses WARN
      'jsx-a11y/no-noninteractive-element-interactions': WARN,

      // From eslint-config-react-app
      'jsx-a11y/no-redundant-roles': WARN,

      'jsx-a11y/no-static-element-interactions': WARN,
      'jsx-a11y/role-has-required-aria-props': ERROR, // From eslint-config-react-app
      'jsx-a11y/role-supports-aria-props': WARN, // From eslint-config-react-app
      'jsx-a11y/scope': WARN,

      // React hooks rules
      'react-hooks/exhaustive-deps': ERROR,

      // eslint-config-react-app uses WARN
      'react-hooks/rules-of-hooks': ERROR,

      // eslint-config-react-app also uses ERROR
      // React refresh rule (not in eslint-config-react-app)
      'react-refresh/only-export-components': [
        WARN,
        {allowConstantExport: true},
      ],

      // From eslint-config-react-app/base.js
      'react/jsx-uses-react': WARN,

      // From eslint-config-react-app
      // React rules from eslint-config-react-app/base.js
      'react/jsx-uses-vars': WARN,
    },

    // Add settings from eslint-config-react-app/base.js
    settings: {
      react: {
        version: 'detect',
      },
    },
  },

  // React JSX rules
  {
    files: ['**/*.jsx', '**/*.tsx'],
    languageOptions: {
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      react: reactPlugin,
    },
    rules: {
      // Additional React rules from eslint-config-react-app
      'react/forbid-foreign-prop-types': [WARN, {allowInPropTypes: true}],

      // Your existing React rules
      'react/jsx-boolean-value': [ERROR, 'never'],

      'react/jsx-curly-brace-presence': [
        ERROR,
        {children: 'never', props: 'never'},
      ],

      'react/jsx-fragments': [ERROR, 'syntax'],

      // From eslint-config-react-app
      'react/jsx-no-comment-textnodes': WARN,

      // From eslint-config-react-app
      'react/jsx-no-duplicate-props': WARN,

      // From eslint-config-react-app
      'react/jsx-no-target-blank': WARN,

      // From eslint-config-react-app
      'react/jsx-no-undef': ERROR,

      'react/jsx-no-useless-fragment': ERROR,

      'react/jsx-pascal-case': ERROR,

      'react/jsx-sort-props': WARN,

      'react/no-array-index-key': WARN,

      'react/no-danger': WARN,

      // From eslint-config-react-app
      'react/no-danger-with-children': WARN,

      'react/no-deprecated': ERROR,

      // From eslint-config-react-app
      'react/no-direct-mutation-state': ERROR,

      // From eslint-config-react-app
      'react/no-is-mounted': WARN,

      // From eslint-config-react-app
      'react/no-typos': ERROR,

      // From eslint-config-react-app
      'react/require-render-return': ERROR,

      'react/self-closing-comp': ERROR, // From eslint-config-react-app

      'react/style-prop-object': WARN, // From eslint-config-react-app
    },
  },
);

var jhaConfig = [...base, ...react];

/**
 * Puts Expo's ESLint config and the full config of this package together.
 *
 * Both bring some of the same plugins. When their copies differ, ESLint stops
 * with "Cannot redefine plugin". So this config takes Expo's copy of each plugin
 * that Expo registers, whichever plugins those are in the Expo version at hand.
 *
 * @param {import('typescript-eslint').ConfigArray} expoConfig - The export of `eslint-config-expo/flat`
 * @returns {import('typescript-eslint').ConfigArray} Expo's config, followed by this one
 */
function withExpo(expoConfig) {
  // Configs may be nested, as `defineConfig` allows
  /** @type {import('typescript-eslint').ConfigArray} */
  const expoConfigs = expoConfig.flat(Infinity);
  /** @type {NonNullable<import('typescript-eslint').ConfigArray[number]['plugins']>} */
  const expoPlugins = Object.assign(
    {},
    ...expoConfigs.map((config) => config.plugins),
  );

  return [
    ...expoConfigs,
    ...jhaConfig.map((config) =>
      config.plugins == null
        ? config
        : {
            ...config,
            plugins: Object.fromEntries(
              Object.entries(config.plugins).map(([name, plugin]) => [
                name,
                expoPlugins[name] ?? plugin,
              ]),
            ),
          },
    ),
  ];
}

module.exports = withExpo;
