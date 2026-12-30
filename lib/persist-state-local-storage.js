import _make from 'isotropic-make';
import _PersistState from 'isotropic-persist-state';

export default _make('PersistStateLocalStorage', _PersistState, {
    _destroy (...args) {
        this._lifetime.abort();

        Reflect.apply(_PersistState.prototype._destroy, this, args);
    },
    _eventError (event) {
        // Without access or space, the application continues with values that aren't stored.
        if (event.data.error.name === 'MigrationError') {
            Reflect.apply(_PersistState.prototype._eventError, this, [
                event
            ]);
        }
    },
    _eventStorage ({
        key,
        newValue,
        storageArea
    }) {
        if (storageArea !== this._storage) {
            return;
        }

        if (key === null) {
            // Another tab called clear().
            this._receive(Object.fromEntries(Array.from(this._keptStateSet, ({
                propertyNames
            }) => propertyNames).flat().map(propertyName => [
                propertyName,
                void null
            ])));
        } else if (key.startsWith(this._keyPrefix)) {
            const value = newValue === null ?
                void null :
                this._parse(newValue);

            if (newValue === null || typeof value !== 'undefined') {
                this._receive({
                    [key.slice(this._keyPrefix.length)]: value,
                    // The other tab may belong to a different version of the application.
                    _version: this._read([
                        '_version'
                    ])._version
                });
            }
        }
    },
    _init (config) {
        this._keyPrefix = `${config.name}.`;
        this._lifetime = new AbortController();

        return Reflect.apply(_PersistState.prototype._init, this, [
            config
        ]);
    },
    _initialize () {
        globalThis.addEventListener?.('storage', event => {
            this._eventStorage(event);
        }, {
            signal: this._lifetime.signal
        });
    },
    _parse (text) {
        try {
            return JSON.parse(text);
        } catch {
            return void null;
        }
    },
    _read (propertyNames) {
        return propertyNames.reduce((valueByName, propertyName) => {
            const text = this._storage.getItem(`${this._keyPrefix}${propertyName}`),
                value = text === null ?
                    void null :
                    this._parse(text);

            if (typeof value !== 'undefined') {
                valueByName[propertyName] = value;
            }

            return valueByName;
        }, {});
    },
    get _storage () {
        return globalThis.localStorage;
    },
    _write (valueByName) {
        for (const propertyName of Object.keys(valueByName)) {
            const key = `${this._keyPrefix}${propertyName}`,
                text = JSON.stringify(valueByName[propertyName]);

            if (typeof text === 'undefined') {
                this._storage.removeItem(key);
            } else {
                this._storage.setItem(key, text);
            }
        }
    }
});
