import jhaConfig from './index.js';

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
export default function withExpo(expoConfig) {
  /** @type {NonNullable<import('typescript-eslint').ConfigArray[number]['plugins']>} */
  const expoPlugins = Object.assign(
    {},
    ...expoConfig.map((config) => config.plugins),
  );

  return [
    ...expoConfig,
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
