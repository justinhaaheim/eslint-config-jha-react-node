# eslint-config-jha-react-node

My eslint flat config for React and Node.js projects with Typescript.

## Features

- Full TypeScript support with type-aware rules
- React, React Hooks, and React Refresh rules
- Import sorting and organization
- Accessibility (jsx-a11y) rules
- Integration with Prettier
- Modern JavaScript features (the newest version that ESLint knows)
- Strict type checking (`strict-boolean-expressions`, `consistent-type-imports`, etc.)
- Dual ESM/CJS support - works in both module systems
- **Modular**: use the full config, or import just the base/node/react pieces you need

## Installation

Install the package from GitHub:

```bash
# Using npm
npm install --save-dev github:justinhaaheim/eslint-config-jha-react-node

# Using yarn
yarn add --dev eslint-config-jha-react-node@github:justinhaaheim/eslint-config-jha-react-node

# Using pnpm
pnpm add --save-dev github:justinhaaheim/eslint-config-jha-react-node

# Using bun
bun add --dev github:justinhaaheim/eslint-config-jha-react-node
```

This takes the newest commit. To stay on one version, add `#` and a tag or a commit to the address.

### Handling Peer Dependency Conflicts

If you encounter peer dependency warnings or errors when installing, some transitive dependencies may not yet declare support for your ESLint version. To resolve:

1. Use the `--legacy-peer-deps` flag when installing:

   ```bash
   npm install --save-dev github:justinhaaheim/eslint-config-jha-react-node --legacy-peer-deps
   ```

2. For Yarn users, add resolutions to your package.json:

   ```json
   "resolutions": {
     "eslint-plugin-typescript-sort-keys/eslint": "^9.0.0",
     "@typescript-eslint/utils/eslint": "^9.0.0"
   }
   ```

3. For pnpm users, use overrides:
   ```json
   "pnpm": {
     "overrides": {
       "eslint-plugin-typescript-sort-keys@3.3.0": {
         "eslint": "^9.0.0"
       }
     }
   }
   ```

Note that despite these warnings, the package works correctly with ESLint 9.

## Usage

This package uses ESLint's flat config format. Create an `eslint.config.js` file in your project root.

### Full Config (React + TypeScript)

The default export includes the base rules, TypeScript and React, with browser globals. For Node.js globals, use `/node` (below).

```javascript
// ESM
import jhaConfig from 'eslint-config-jha-react-node';

export default [...jhaConfig];
```

```javascript
// CommonJS
const jhaConfig = require('eslint-config-jha-react-node');

module.exports = [...jhaConfig];
```

### Base Only (Browser, No React)

For browser projects that don't use React. Includes all base JS/TS rules with browser globals.

```javascript
import base from 'eslint-config-jha-react-node/base';

export default [...base];
```

### Node.js Only (No React, No Browser Globals)

For backend or CLI projects. Same rules as base but with Node.js globals instead of browser globals.

```javascript
import node from 'eslint-config-jha-react-node/node';

export default [...node];
```

### React Only (Add-on)

The React config can be composed with either the base or node config:

```javascript
import node from 'eslint-config-jha-react-node/node';
import react from 'eslint-config-jha-react-node/react';

export default [...node, ...react];
```

### With Expo

Expo's own config brings some of the same plugins, and ESLint does not accept two copies of a plugin (`Cannot redefine plugin`). The `/expo` entry is a function that puts Expo's config and the full config together, with one copy of each plugin:

```javascript
const expoConfig = require('eslint-config-expo/flat');
const withExpo = require('eslint-config-jha-react-node/expo');

module.exports = withExpo(expoConfig);
```

The copy that is left is Expo's. So the version of `typescript-eslint` that Expo brings decides what its rules report.

### Updating From an Older Version

Three things in a project's own config can stop ESLint after an update:

- **`Cannot redefine plugin` in a project with Expo:** use the `/expo` entry above in place of your own code that removes plugins.
- **`Cannot redefine plugin "@typescript-eslint"` in a project that adds `tseslint.configs` itself:** remove that part, because this config has those rules. Or install the same version of `typescript-eslint` that this package names.
- **`Enabling "project" does nothing when "projectService" is enabled`:** remove `project` from your `parserOptions`. This config finds the `tsconfig.json` of each file by itself.

### Available Exports

| Export                               | Description                                                      |
| ------------------------------------ | ---------------------------------------------------------------- |
| `eslint-config-jha-react-node`       | Full config: base (browser) + React. Backward compatible.        |
| `eslint-config-jha-react-node/base`  | Base rules with browser globals. No React.                       |
| `eslint-config-jha-react-node/node`  | Base rules with Node.js globals. No React.                       |
| `eslint-config-jha-react-node/react` | React, React Hooks, JSX accessibility rules only.                |
| `eslint-config-jha-react-node/expo`  | A function that puts Expo's config and the full config together. |

### Customizing the Configuration

You can extend or override the configuration by spreading the imported config and adding your own rules:

```javascript
import jhaConfig from 'eslint-config-jha-react-node';

export default [
  ...jhaConfig,
  {
    rules: {
      // Your custom rules here
      'no-console': 'error',
    },
  },
];
```

## What's Included

### Base Config (`/base` and `/node`)

- **Shared ignores**: `build/`, `dist/`, `node_modules/`, `.claude/worktrees/`, `.expo/`, `tmp/` and `dynamic-version.local.d.ts`, at any depth
- **JS recommended rules** (`@eslint/js`)
- **Prettier compatibility** (disables conflicting rules)
- **Import rules** (`eslint-plugin-import`)
- **Import sorting** (`eslint-plugin-simple-import-sort`)
- **Sort keys** (fixable, via `eslint-plugin-sort-keys`)
- **TypeScript rules** (`typescript-eslint` with type-aware checking), for `.ts`, `.tsx`, `.mts` and `.cts` files. Each such file has to be in the `include` of a `tsconfig.json`, or ESLint reports a parsing error. A pattern like `**/*.ts` does not cover `.mts` and `.cts` files.
- **TypeScript sort keys** (`eslint-plugin-typescript-sort-keys`)
- **Strict boolean expressions**, consistent type imports, and more

### React Config (`/react`)

- **React rules** (`eslint-plugin-react`)
- **React Hooks rules** (`eslint-plugin-react-hooks`)
- **React Refresh** (`eslint-plugin-react-refresh`)
- **JSX Accessibility** (`eslint-plugin-jsx-a11y`)

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Development

This package supports both ESM and CommonJS. The source code is written in ESM but is pre-built for both module systems.

### Build Process

The project uses Rollup to build both ESM and CommonJS versions:

```bash
# Build the project
npm run build
```

This creates:

- `dist/esm/index.js`, `dist/esm/base.js`, `dist/esm/node.js`, `dist/esm/react.js`, `dist/esm/expo.js` - ESM modules
- `dist/cjs/index.cjs`, `dist/cjs/base.cjs`, `dist/cjs/node.cjs`, `dist/cjs/react.cjs`, `dist/cjs/expo.cjs` - CommonJS modules

The built files are committed to the repository so that they are immediately available when installing directly from GitHub.

### Quality Checks

```bash
npm run signal        # Run all checks (ts-check, lint, prettier) concurrently
npm run test:lint     # Verify ESLint rules are active and working
npm run test:build    # Load the built files as a project does, compare the active rules
npm run build         # Rebuild dist/ (always do this after changing src/)
```

## ESLint Testing

The project includes a test file to verify that the ESLint configuration is working correctly. The test file contains intentional ESLint violations with corresponding eslint-disable directives.

The purpose of these tests is to confirm that our ESLint configuration correctly detects rule violations. When running the tests with the `--report-unused-disable-directives` flag:

- If a rule is working correctly, the directive will be used (no warning)
- If a rule is not working correctly, ESLint will report an "unused eslint-disable directive"

A successful test is one where ESLint reports no issues at all.

To run the ESLint tests:

```bash
npm run test:lint
```

For more information about the ESLint tests, see the [test/README.md](test/README.md) file.
