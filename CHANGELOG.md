# isotropic-persist-state-local-storage Changelog

## 0.1.0 - 2026-12-29

Initial release. Saves the properties of `isotropic-state` objects in a browser's `localStorage`.

This is an implementation of `isotropic-persist-state` for browsers.

### Features

- **Synchronous.** The stored values are available immediately, so they can be used the first time that a page renders.
- **Synchronized tabs.** A change in one tab also changes the state in every other tab.
- **Separate keys.** Each property has its own key, so two tabs can change different properties without a conflict.
- **Works without storage.** If `localStorage` is full or blocked, the application still works, but nothing is saved.
- Ships as native ES modules. There is no CommonJS entry point.
- Recommends `node ^26.15.1` / `npm ^11.21.3`.

### Dependencies

`isotropic-make`, `isotropic-persist-state`.
