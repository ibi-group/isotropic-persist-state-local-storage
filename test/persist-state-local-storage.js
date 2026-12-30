import '@happy-dom/global-registrator/register.js';
import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import {
    GlobalRegistrator as _GlobalRegistrator
} from '@happy-dom/global-registrator';
import _later from 'isotropic-later';
import _make from 'isotropic-make';
import _PersistStateLocalStorage from '../lib/persist-state-local-storage.js';
import _State from 'isotropic-state';
import _test from 'node:test';

const _changeInAnotherTab = (key, newValue, storageArea = localStorage) => {
        globalThis.dispatchEvent(new StorageEvent('storage', {
            key,
            newValue,
            storageArea
        }));
    },
    _Settings = _make('Settings', _State, {}, {
        _state: {
            color: {
                initFunction: () => 'green'
            },
            sizes: {
                initFunction: () => []
            }
        }
    });

_test.describe('PersistStateLocalStorage', () => {
    _test.beforeEach(() => {
        localStorage.clear();
    });

    _test.after(async () => {
        await _GlobalRegistrator.unregister();
    });

    _test.it('should read and write values as JSON', () => {
        const persistState = _PersistStateLocalStorage({
            name: 'garden'
        });

        _chai.expect(persistState.read('day', 'never')).to.equal('never');
        persistState.write('day', {
            name: 'Monday'
        });
        _chai.expect(localStorage.getItem('garden.day')).to.equal('{"name":"Monday"}');
        _chai.expect(persistState.read('day', 'never')).to.deep.equal({
            name: 'Monday'
        });
        _chai.expect(_PersistStateLocalStorage({
            name: 'kitchen'
        }).read('day', 'never')).to.equal('never');
        persistState.write('day', void null);
        _chai.expect(localStorage.length).to.equal(0);
        _chai.expect(persistState.read('day', 'never')).to.equal('never');
    });

    _test.it('should keep a state', () => {
        const nextSettings = _Settings(),
            settings = _Settings();

        _PersistStateLocalStorage({
            name: 'garden'
        }).keep({
            state: settings
        });
        settings.color = 'blue';
        settings.sizes = [
            1,
            2
        ];
        _PersistStateLocalStorage({
            name: 'garden'
        }).keep({
            state: nextSettings
        });
        _chai.expect(nextSettings.color).to.equal('blue');
        _chai.expect(nextSettings.sizes).to.deep.equal([
            1,
            2
        ]);
    });

    _test.it('should ignore a value that is not valid JSON', () => {
        const settings = _Settings();

        localStorage.setItem('garden.color', 'not JSON');
        localStorage.setItem('garden.sizes', '[3]');
        _PersistStateLocalStorage({
            name: 'garden'
        }).keep({
            state: settings
        });
        _chai.expect(settings.color).to.equal('green');
        _chai.expect(settings.sizes).to.deep.equal([
            3
        ]);
    });

    _test.it('should follow changes in other tabs', () => {
        const persistState = _PersistStateLocalStorage({
                name: 'garden'
            }),
            settings = _Settings();

        persistState.keep({
            state: settings
        });
        _changeInAnotherTab('garden.color', '"red"');
        _chai.expect(settings.color).to.equal('red');
        _chai.expect(localStorage.getItem('garden.color')).to.equal(null);
        _changeInAnotherTab('kitchen.color', '"blue"');
        _changeInAnotherTab('garden.color', '"blue"', sessionStorage);
        _changeInAnotherTab('garden.color', 'not JSON');
        _changeInAnotherTab('kitchen.color', null);
        _changeInAnotherTab(null, null, sessionStorage);
        _chai.expect(settings.color).to.equal('red');
        persistState.destroy();
        _changeInAnotherTab('garden.color', '"blue"');
        _chai.expect(settings.color).to.equal('red');
    });

    _test.it('should reset properties when another tab removes their values', () => {
        const garden = _Settings(),
            persistState = _PersistStateLocalStorage({
                name: 'garden'
            }),
            settings = _Settings();

        persistState.keep({
            propertyNames: [
                'color'
            ],
            state: garden
        });
        persistState.keep({
            state: settings
        });
        settings.set({
            color: 'red',
            sizes: [
                1
            ]
        });
        garden.color = 'red';
        localStorage.clear();
        _changeInAnotherTab('garden.color', null);
        _chai.expect(garden.color).to.equal('green');
        _chai.expect(settings.color).to.equal('green');
        _chai.expect(settings.sizes).to.deep.equal([
            1
        ]);
        settings.color = 'blue';
        localStorage.clear();
        _changeInAnotherTab(null, null);
        _chai.expect(settings.color).to.equal('green');
        _chai.expect(settings.sizes).to.deep.equal([]);
        _chai.expect(localStorage.length).to.equal(0);
        persistState.destroy();
    });

    _test.it('should work with different versions in different tabs', () => {
        const errorNames = [],
            newSettings = _Settings(),
            oldPersistState = _PersistStateLocalStorage({
                name: 'garden'
            }),
            oldSettings = _Settings(),
            persistState = _PersistStateLocalStorage({
                migrations: [{
                    migrateFunction: ({
                        color
                    }) => ({
                        color: color.toUpperCase()
                    }),
                    propertyNames: [
                        'color'
                    ]
                }],
                name: 'garden'
            });

        oldPersistState.on('writeError', event => {
            errorNames.push(event.data.error.name);
        });
        persistState.keep({
            state: newSettings
        });
        oldPersistState.keep({
            state: oldSettings
        });

        // The new version hasn't stored anything yet, so the old one still can.
        oldSettings.color = 'red';
        _changeInAnotherTab('garden.color', '"red"');
        _chai.expect(newSettings.color).to.equal('green');

        // The new version migrates the value.
        _chai.expect(persistState.read('color')).to.equal('RED');
        _chai.expect(localStorage.getItem('garden._version')).to.equal('1');
        _changeInAnotherTab('garden._version', '1');
        _changeInAnotherTab('garden.color', '"RED"');
        _chai.expect(newSettings.color).to.equal('RED');
        _chai.expect(oldSettings.color).to.equal('red');

        // The old version doesn't store anything any more.
        oldSettings.color = 'blue';
        _chai.expect(localStorage.getItem('garden.color')).to.equal('"RED"');
        _chai.expect(errorNames).to.deep.equal([
            'VersionError'
        ]);
        oldPersistState.destroy();
        persistState.destroy();
    });

    _test.it('should not ignore an error in a migration', context => {
        const callbackFunctions = [];

        localStorage.setItem('garden.color', 'null');
        context.mock.method(_later, 'asap', callbackFunction => {
            callbackFunctions.push(callbackFunction);
        });
        _chai.expect(_PersistStateLocalStorage({
            migrations: [{
                migrateFunction: ({
                    color
                }) => ({
                    color: color.toUpperCase()
                }),
                propertyNames: [
                    'color'
                ]
            }],
            name: 'garden'
        }).read('color', 'green')).to.equal('green');
        _chai.expect(callbackFunctions.length).to.equal(1);
        _chai.expect(callbackFunctions[0]).to.throw('PersistState readError');
    });

    _test.it('should ignore errors when there is no access to the storage', context => {
        const settings = _Settings();

        context.mock.getter(_PersistStateLocalStorage.prototype, '_storage', () => {
            throw new DOMException('The operation is insecure', 'SecurityError');
        });

        {
            const persistState = _PersistStateLocalStorage({
                name: 'garden'
            });

            persistState.keep({
                state: settings
            });
            settings.color = 'blue';
            _chai.expect(settings.color).to.equal('blue');
            _chai.expect(persistState.read('color', 'green')).to.equal('green');
        }
    });

    _test.it('should support other storages', () => {
        _make('PersistStateSessionStorage', _PersistStateLocalStorage, {
            get _storage () {
                return sessionStorage;
            }
        })({
            name: 'garden'
        }).write('color', 'red');
        _chai.expect(sessionStorage.getItem('garden.color')).to.equal('"red"');
        _chai.expect(localStorage.getItem('garden.color')).to.equal(null);
    });
});

_test.it('should do nothing outside of a browser', () => {
    const persistState = _PersistStateLocalStorage({
            name: 'garden'
        }),
        settings = _Settings();

    persistState.keep({
        state: settings
    });
    settings.color = 'blue';
    _chai.expect(settings.color).to.equal('blue');
    _chai.expect(persistState.read('color', 'green')).to.equal('green');
});
