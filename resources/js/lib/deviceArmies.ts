import { ref } from 'vue';
import type { ArmyDraft } from '@/types/army';

/**
 * Shared armies added without an account, newest first. They stay in this browser; a player who
 * logs in later can still open them and save them to the account.
 */
export type DeviceArmy = {
    /** The share token: adding the same army again replaces it. */
    key: string;
    /** Id of the shared list, which play mode stores the army under. */
    list: number;
    author: string;
    army: ArmyDraft;
};

const STORAGE_KEY = 'army-builder:device-armies';

function read(): DeviceArmy[] {
    try {
        const armies = JSON.parse(
            localStorage.getItem(STORAGE_KEY) ?? '[]',
        ) as unknown;

        return Array.isArray(armies) ? (armies as DeviceArmy[]) : [];
    } catch {
        // Damaged, or blocked by the browser.
        return [];
    }
}

/** Empty until loadDeviceArmies() runs in the browser, so a server-rendered page matches. */
export const deviceArmies = ref<DeviceArmy[]>([]);

export function loadDeviceArmies(): void {
    deviceArmies.value = read();
}

/** False when the browser refuses, for example in a private window or when its storage is full. */
function write(armies: DeviceArmy[]): boolean {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(armies));
    } catch {
        return false;
    }

    deviceArmies.value = armies;

    return true;
}

// Both start from what is stored now, so a second open tab doesn't lose its armies.
export const addDeviceArmy = (entry: DeviceArmy): boolean =>
    write([entry, ...read().filter((a) => a.key !== entry.key)]);

export const removeDeviceArmy = (key: string): boolean =>
    write(read().filter((a) => a.key !== key));
