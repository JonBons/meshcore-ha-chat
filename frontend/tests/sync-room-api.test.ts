// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vitest';
import { syncRoom } from '../src/api';
import type { HomeAssistant } from '../src/types';

/**
 * Build the smallest stand-in for HomeAssistant that the room sync helper
 * uses. It only calls `hass.callWS`, so the fake records the message it got.
 */
function fakeHass(response: unknown) {
  const callWS = vi.fn().mockResolvedValue(response);
  return { callWS } as unknown as HomeAssistant & { callWS: typeof callWS };
}

describe('room server API helper', () => {
  it('syncRoom sends the meshcore_chat/sync_room command with the entry id', async () => {
    const hass = fakeHass({ success: true, role: 'read_write' });

    const result = await syncRoom(hass, 'entry1', 'abcd1234');

    expect(result).toEqual({ success: true, role: 'read_write' });
    expect(hass.callWS).toHaveBeenCalledWith({
      type: 'meshcore_chat/sync_room',
      pubkey_prefix: 'abcd1234',
      entry_id: 'entry1',
    });
  });
});
