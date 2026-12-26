import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import {
    addDeviceArmy,
    deviceArmies,
    loadDeviceArmies,
    removeDeviceArmy,
} from '@/lib/deviceArmies';
import type { DeviceArmy } from '@/lib/deviceArmies';

const entry = (key: string, name = key): DeviceArmy => ({
    key,
    list: 1,
    author: 'Raynor',
    army: {
        name,
        faction: 'raynors-raiders',
        scale: 'skirmish',
        tactical_cards: [],
        units: [],
        missions: [],
        deployments: [],
    },
});

/** What a fresh page finds in storage. */
function reload(): DeviceArmy[] {
    deviceArmies.value = [];
    loadDeviceArmies();

    return deviceArmies.value;
}

describe('armies on this device', () => {
    let stored: Map<string, string>;

    beforeEach(() => {
        stored = new Map();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => stored.get(key) ?? null,
            setItem: (key: string, value: string) => stored.set(key, value),
        });
        deviceArmies.value = [];
    });

    it('keeps added armies, newest first', () => {
        expect(addDeviceArmy(entry('a'))).toBe(true);
        addDeviceArmy(entry('b'));

        expect(deviceArmies.value.map((a) => a.key)).toEqual(['b', 'a']);
        expect(reload().map((a) => a.key)).toEqual(['b', 'a']);
    });

    it('replaces an army that is added again', () => {
        addDeviceArmy(entry('a', 'Old'));
        addDeviceArmy(entry('a', 'New'));

        expect(reload().map((a) => a.army.name)).toEqual(['New']);
    });

    it('removes an army', () => {
        addDeviceArmy(entry('a'));
        addDeviceArmy(entry('b'));
        removeDeviceArmy('a');

        expect(reload().map((a) => a.key)).toEqual(['b']);
    });

    it('reports when the browser refuses to store', () => {
        vi.stubGlobal('localStorage', {
            getItem: () => null,
            setItem: () => {
                throw new Error('full');
            },
        });

        expect(addDeviceArmy(entry('a'))).toBe(false);
        expect(deviceArmies.value).toEqual([]);
    });

    it('survives damaged storage', () => {
        stored.set('army-builder:device-armies', '{nope');

        expect(reload()).toEqual([]);
    });
});
