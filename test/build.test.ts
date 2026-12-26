/**
 * Tests the built files in dist/, the ones that projects load.
 *
 * It makes a small project in a temporary folder, loads every entry of this
 * package there by its name, as `import` and as `require`, and lints one file of
 * each type with it. It then compares the active rules with a saved list.
 *
 *   npm run build && npm run test:build
 *
 * When you change a rule on purpose, update the list and read its diff:
 *
 *   npm run test:build:update
 */
import type {Linter} from 'eslint';

import {ESLint} from 'eslint';
import importPlugin from 'eslint-plugin-import';
import reactPlugin from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import assert from 'node:assert/strict';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {basename, extname, join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';
import tseslint from 'typescript-eslint';

const PACKAGE = 'eslint-config-jha-react-node';
const REPO = fileURLToPath(new URL('..', import.meta.url));
const SAVED_RULES = join(REPO, 'test', 'active-rules.json');
const UPDATE = process.env['UPDATE_ACTIVE_RULES'] === '1';

const FORMATS = ['import', 'require'] as const;
type Format = (typeof FORMATS)[number];

/** The ways a project puts the entries together. `react` is only an add-on. */
const SETUPS: Record<string, string[]> = {
  base: ['/base'],
  full: [''],
  node: ['/node'],
  'node + react': ['/node', '/react'],
};

/**
 * One file of each type, and the rules that must report it. A file that is not
 * linted gives no report, so an empty result can never pass. The names differ
 * because TypeScript leaves out a .tsx file beside a .ts file of the same name.
 */
const FILES: Record<
  string,
  {code: string; react?: string[]; reactOnly?: boolean; reports: string[]}
> = {
  'cjs-file.cjs': {
    // A return at the top level is only allowed in a CommonJS file
    code: 'var os = require("node:os");\nmodule.exports = {os};\nif (os.EOL === "") {\n  return;\n}\nos.uptime();\n',
    reports: ['no-var'],
  },
  'cts-file.cts': {
    code: 'export const size = (text: string | null): number => text!.length;\n',
    reports: ['@typescript-eslint/no-non-null-assertion'],
  },
  'js-file.js': {
    code: 'var first = null;\nfirst ??= new WeakRef({});\nexport class Counter {\n  count = first;\n}\n',
    reports: ['no-var'],
  },
  'jsx-file.jsx': {
    code: 'export const Photo = () => <img src="a.png" />;\n',
    react: ['jsx-a11y/alt-text'],
    reactOnly: true,
    reports: [],
  },
  'mjs-file.mjs': {
    code: 'var first = await Promise.any([1]);\nexport {first};\n',
    reports: ['no-var'],
  },
  'mts-file.mts': {
    code: 'export const size = (text: string | null): number => text!.length;\n',
    reports: ['@typescript-eslint/no-non-null-assertion'],
  },
  'ts-file.ts': {
    code: 'export const size = (text: string | null): number => text!.length;\n',
    reports: ['@typescript-eslint/no-non-null-assertion'],
  },
  'tsx-file.tsx': {
    code: 'export const size = (text: string | null): number => text!.length;\nexport const Photo = () => <img src="a.png" />;\n',
    react: ['jsx-a11y/alt-text', 'react-refresh/only-export-components'],
    reports: ['@typescript-eslint/no-non-null-assertion'],
  },
};

// The project. TypeScript files need to be real files that a tsconfig names.
const project = realpathSync(mkdtempSync(join(tmpdir(), 'jha-lint-config-')));
mkdirSync(join(project, 'node_modules'));
symlinkSync(REPO, join(project, 'node_modules', PACKAGE), 'dir');
writeFileSync(
  join(project, 'tsconfig.json'),
  JSON.stringify({
    compilerOptions: {jsx: 'preserve', strict: true, types: []},
    include: ['*'],
  }),
);
// Stands in for the types of React
writeFileSync(
  join(project, 'jsx.d.ts'),
  'declare namespace JSX {\n  type Element = {type: string};\n  type IntrinsicElements = {img: {src: string}};\n}\n',
);
writeFileSync(
  join(project, 'load.mjs'),
  'export const load = (name) => import(name);\n',
);
for (const [name, {code}] of Object.entries(FILES)) {
  writeFileSync(join(project, name), code);
}
process.on('exit', () => {
  process.chdir(REPO);
  rmSync(project, {recursive: true});
});
// typescript-eslint looks for the project in the current folder
process.chdir(project);

const copyOf = (plugin: object): ESLint.Plugin => ({...plugin});

/**
 * Stands in for Expo's config. Its plugins are copies, as they are when Expo
 * brings another version of a plugin. It registers the TypeScript plugin for
 * fewer files than this package does, as Expo does.
 */
const EXPO_CONFIG: Linter.Config[] = [
  {
    plugins: {
      import: copyOf(importPlugin),
      react: copyOf(reactPlugin),
      'react-hooks': copyOf(reactHooks),
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    plugins: {'@typescript-eslint': copyOf(tseslint.plugin)},
  },
];

/** Loads an entry by its name from inside the project, as a config file does. */
async function loadEntry(entry: string, format: Format): Promise<unknown> {
  if (format === 'require') {
    const require = createRequire(join(project, 'eslint.config.cjs'));
    return require(PACKAGE + entry);
  }
  const loader = (await import(
    pathToFileURL(join(project, 'load.mjs')).href
  )) as {load: (name: string) => Promise<{default: unknown}>};
  return (await loader.load(PACKAGE + entry)).default;
}

async function loadConfig(
  entry: string,
  format: Format,
): Promise<Linter.Config[]> {
  return (await loadEntry(entry, format)) as Linter.Config[];
}

function lintWith(config: Linter.Config[]): ESLint {
  return new ESLint({
    cwd: project,
    overrideConfig: config,
    overrideConfigFile: true,
  });
}

async function createLinter(setup: string, format: Format): Promise<ESLint> {
  const entries = SETUPS[setup] ?? [];
  const configs = await Promise.all(
    entries.map(async (entry) => await loadConfig(entry, format)),
  );
  return lintWith(configs.flat());
}

const hasReact = (setup: string): boolean =>
  (SETUPS[setup] ?? []).some((entry) => ['', '/react'].includes(entry));

const filesOf = (setup: string): string[] =>
  Object.keys(FILES).filter(
    (name) => FILES[name]?.reactOnly !== true || hasReact(setup),
  );

const SEVERITIES = ['off', 'warn', 'error'];

/** Each active rule with its setting, such as `error ["always"]`. */
async function readActiveRules(
  eslint: ESLint,
  file: string,
): Promise<Map<string, string>> {
  const config = (await eslint.calculateConfigForFile(join(project, file))) as {
    rules: Record<string, [number, ...unknown[]]>;
  };
  const active = new Map<string, string>();
  for (const [rule, [severity, ...options]] of Object.entries(config.rules)) {
    if (severity !== 0) {
      const level = SEVERITIES[severity] ?? String(severity);
      active.set(
        rule,
        options.length > 0 ? `${level} ${JSON.stringify(options)}` : level,
      );
    }
  }
  return active;
}

/**
 * One line for each rule and setting, with the files and setups that have it:
 * `no-var | error | .cjs .js .mjs | base, full, node, node + react`
 */
async function collectActiveRules(format: Format): Promise<string[]> {
  const typesByRule = new Map<string, Map<string, string[]>>();
  for (const setup of Object.keys(SETUPS)) {
    const eslint = await createLinter(setup, format);
    for (const file of filesOf(setup)) {
      for (const [rule, setting] of await readActiveRules(eslint, file)) {
        const key = `${rule} | ${setting}`;
        const bySetup = typesByRule.get(key) ?? new Map<string, string[]>();
        bySetup.set(setup, [...(bySetup.get(setup) ?? []), extname(file)]);
        typesByRule.set(key, bySetup);
      }
    }
  }
  const lines: string[] = [];
  for (const [key, bySetup] of typesByRule) {
    const setupsByTypes = new Map<string, string[]>();
    for (const [setup, types] of bySetup) {
      const joined = types.join(' ');
      setupsByTypes.set(joined, [...(setupsByTypes.get(joined) ?? []), setup]);
    }
    for (const [types, setups] of setupsByTypes) {
      lines.push(`${key} | ${types} | ${setups.join(', ')}`);
    }
  }
  return lines.sort();
}

for (const format of FORMATS) {
  for (const setup of Object.keys(SETUPS)) {
    await test(`${format}, ${setup}: lints every file type`, async () => {
      const eslint = await createLinter(setup, format);
      const results = await eslint.lintFiles(filesOf(setup));
      const reports = Object.fromEntries(
        results.map((result) => [
          basename(result.filePath),
          result.messages
            .map((message) => message.ruleId ?? message.message)
            .sort(),
        ]),
      );
      const expected = Object.fromEntries(
        filesOf(setup).map((name) => [
          name,
          [
            ...(FILES[name]?.reports ?? []),
            ...(hasReact(setup) ? (FILES[name]?.react ?? []) : []),
          ].sort(),
        ]),
      );
      assert.deepEqual(reports, expected);
    });
  }

  await test(`${format}: knows the names of its environment`, async () => {
    for (const setup of Object.keys(SETUPS)) {
      const eslint = await createLinter(setup, format);
      const [result] = await eslint.lintText(
        'export const names = [document, process, WeakRef];\n',
        {filePath: join(project, 'js-file.js')},
      );
      const unknown = setup.startsWith('node') ? 'document' : 'process';
      assert.deepEqual(
        result?.messages.map((message) => message.message),
        [`'${unknown}' is not defined.`],
        setup,
      );
    }
  });

  await test(`${format}: leaves out copies of the repo and written files`, async () => {
    const eslint = await createLinter('base', format);
    for (const [file, isIgnored] of Object.entries({
      '.claude/worktrees/one/src/file.ts': true,
      '.expo/types/router.d.ts': true,
      'app/tmp/file.js': true,
      'dynamic-version.local.d.ts': true,
      'scripts/.claude/file.js': false,
      'src/tmp.js': false,
    })) {
      assert.equal(
        await eslint.isPathIgnored(join(project, file)),
        isIgnored,
        file,
      );
    }
  });

  await test(`${format}, expo: the full config beside Expo's`, async () => {
    const full = await loadConfig('', format);
    const withExpo = (await loadEntry('/expo', format)) as (
      expoConfig: Linter.Config[],
    ) => Linter.Config[];

    await assert.rejects(
      lintWith([...EXPO_CONFIG, ...full]).lintFiles(['ts-file.ts']),
      /Cannot redefine plugin/,
    );

    const nested = [EXPO_CONFIG] as unknown as Linter.Config[];
    for (const expoConfig of [EXPO_CONFIG, nested]) {
      const eslint = lintWith(withExpo(expoConfig));
      for (const file of Object.keys(FILES)) {
        assert.deepEqual(
          await readActiveRules(eslint, file),
          await readActiveRules(lintWith(full), file),
          file,
        );
      }
    }
  });

  await test(`${format}: the active rules are the saved ones`, async () => {
    const found = await collectActiveRules(format);
    if (UPDATE && format === 'import') {
      writeFileSync(SAVED_RULES, JSON.stringify(found, null, 2) + '\n');
    }
    const saved = JSON.parse(readFileSync(SAVED_RULES, 'utf8')) as string[];
    assert.deepEqual(found, saved);
  });
}
