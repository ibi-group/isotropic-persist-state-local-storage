# isotropic-persist-state-local-storage

[![npm version](https://img.shields.io/npm/v/isotropic-persist-state-local-storage.svg)](https://www.npmjs.com/package/isotropic-persist-state-local-storage)
[![License](https://img.shields.io/npm/l/isotropic-persist-state-local-storage.svg)](https://github.com/ibi-group/isotropic-persist-state-local-storage/blob/main/LICENSE.md)
![](https://img.shields.io/badge/tests-passing-brightgreen.svg)
![](https://img.shields.io/badge/coverage-100%25-brightgreen.svg)

Saves the properties of [isotropic-state](https://www.npmjs.com/package/isotropic-state) objects in a browser's `localStorage`. This is an implementation of [isotropic-persist-state](https://www.npmjs.com/package/isotropic-persist-state).

## Why Use This?

- **One Method Call**: `keep()` loads the properties of a state object and writes every change
- **Synchronous**: The stored values are available immediately, so they can be used the first time that a page renders
- **Synchronized Tabs**: A change in one tab also changes the state in every other tab
- **Works without Storage**: If `localStorage` is full or blocked, the application still works, but nothing is saved

## Installation

```bash
npm install isotropic-persist-state-local-storage
```

## Usage

```javascript
import _make from 'isotropic-make';
import _PersistStateLocalStorage from 'isotropic-persist-state-local-storage';
import _State from 'isotropic-state';

const _Settings = _make('Settings', _State, {}, {
    _state: {
        isMuted: {
            initFunction: () => false
        },
        theme: {
            initFunction: () => 'light'
        }
    }
});

{
    const persistState = _PersistStateLocalStorage({
            name: 'my-application'
        }),
        settings = _Settings();

    persistState.keep({
        state: settings
    });

    settings.theme = 'dark';

    console.log(localStorage.getItem('my-application.theme')); // "dark"
}
```

Each property has its own key, so two tabs can change different properties without a conflict.

If another tab removes a value or calls `localStorage.clear()`, the properties are reset.

See [isotropic-persist-state](https://www.npmjs.com/package/isotropic-persist-state) for everything else. See [Using Isotropic in a Browser](https://www.npmjs.com/package/isotropic#using-isotropic-in-a-browser) for information about bundlers and browsers without `Temporal`.

## Errors

`localStorage` has limited space, and some browsers block it in private windows or embedded pages. That's normal, so errors are ignored unless you subscribe to them. Only an error in a [migration](https://www.npmjs.com/package/isotropic-persist-state#migrations) is thrown asynchronously.

```javascript
persistState.on('writeError', ({
    data: {
        error
    }
}) => {
    console.warn('Settings not saved', error);
});
```

## Using a Different Storage

Override `_storage` to use `sessionStorage` or any other object with the `getItem`, `removeItem`, and `setItem` methods:

```javascript
const _PersistStateSessionStorage = _make('PersistStateSessionStorage', _PersistStateLocalStorage, {
    get _storage () {
        return sessionStorage;
    }
});
```

## Limitations

- Values have to be compatible with JSON. See [Values That Aren't JSON](https://www.npmjs.com/package/isotropic-persist-state#values-that-arent-json).
- A stored value that isn't valid JSON is ignored.
- Every script on the page can read `localStorage`, so don't store secrets.

## API

### PersistStateLocalStorage(config)

- **migrations** (Array, optional): Converts the values of older versions of the application. See [Migrations](https://www.npmjs.com/package/isotropic-persist-state#migrations).
- **name** (String): Distinguishes applications that have the same origin. The key of a property is `name.propertyName`.

See [isotropic-persist-state](https://www.npmjs.com/package/isotropic-persist-state#api) for the methods and events.

## Contributing

Please refer to [CONTRIBUTING.md](https://github.com/ibi-group/isotropic-persist-state-local-storage/blob/main/CONTRIBUTING.md) for information on how to contribute.

## Issues

Please refer to the [issue tracker](https://github.com/ibi-group/isotropic-persist-state-local-storage/issues).

## License

BSD-3-Clause
