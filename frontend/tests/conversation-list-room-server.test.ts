// @vitest-environment happy-dom

import { describe, expect, it, afterEach, beforeEach, vi } from 'vitest';
import { html, render } from 'lit';
import { UnreadController } from '../src/chat/unread-controller';
import '../src/components/conversation-list';
import type { Channel, Contact } from '../src/types';
import { roomRoleCanPost } from '../src/utils/room-server';

function makeChannel(idx: number, name: string): Channel {
  return { channel_idx: idx, name } as Channel;
}

function makeContact(prefix: string, name: string, type = 1): Contact {
  return {
    pubkey_prefix: prefix,
    adv_name: name,
    added_to_node: true,
    type,
  } as Contact;
}

function stubLocalStorage() {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, String(value)); },
    removeItem: (key: string) => { store.delete(key); },
    clear: () => { store.clear(); },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() { return store.size; },
  };
  vi.stubGlobal('localStorage', storage);
  Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });
}

type ListEl = HTMLElement & { updateComplete: Promise<unknown> };

async function mountList(conversations: Array<Contact | Channel>) {
  const unread = new UnreadController();
  unread.ingestBackendData({ unread: {}, last_read: {}, last_message_at: {} }, null);
  const container = document.createElement('div');
  document.body.appendChild(container);
  render(
    html`
      <meshcore-conversation-list
        .conversations=${conversations}
        .unread=${unread}
        .unreadCounts=${unread.counts}
        .nodePrefix=${'aabbcc'}
      ></meshcore-conversation-list>
    `,
    container,
  );
  const listEl = container.querySelector('meshcore-conversation-list') as ListEl;
  await listEl.updateComplete;
  const names = () =>
    Array.from(listEl.shadowRoot!.querySelectorAll('.conversation-name')).map((el) =>
      el.textContent?.trim(),
    );
  const clickTab = async (label: string) => {
    const btn = Array.from(listEl.shadowRoot!.querySelectorAll<HTMLButtonElement>('.filter-btn'))
      .find((b) => b.textContent?.trim() === label);
    expect(btn).toBeDefined();
    btn!.click();
    await listEl.updateComplete;
  };
  return { listEl, names, clickTab };
}

beforeEach(() => {
  stubLocalStorage();
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ConversationList room servers', () => {
  const room = makeContact('111111aaaaaa', 'Town Square', 3);
  const client = makeContact('222222bbbbbb', 'Alice', 1);
  const channel = makeChannel(0, 'Public');

  it('lists a room server under Rooms but not under DMs', async () => {
    const m = await mountList([channel, client, room]);

    expect(m.names()).toEqual(['Public', 'Alice', 'Town Square']);

    await m.clickTab('Rooms');
    expect(m.names()).toEqual(['Town Square']);

    await m.clickTab('DMs');
    expect(m.names()).toEqual(['Alice']);

    await m.clickTab('Channels');
    expect(m.names()).toEqual(['Public']);
  });

  it('marks a room server row with a room avatar and a Room badge', async () => {
    const { listEl } = await mountList([room, client]);

    const rows = Array.from(listEl.shadowRoot!.querySelectorAll('.conversation-item'));
    const roomRow = rows[0];
    const clientRow = rows[1];

    expect(roomRow.querySelector('.conversation-avatar')?.classList.contains('room_server')).toBe(true);
    expect(roomRow.querySelector('.conversation-avatar svg')).not.toBeNull();
    expect(roomRow.querySelector('.room-badge')?.textContent?.trim()).toBe('Room');
    expect(roomRow.querySelector('.conversation-detail')?.textContent).toContain(room.pubkey_prefix);

    expect(clientRow.querySelector('.conversation-avatar')?.classList.contains('room_server')).toBe(false);
    expect(clientRow.querySelector('.conversation-avatar svg')).toBeNull();
    expect(clientRow.querySelector('.room-badge')).toBeNull();
  });

  it('says there are no room servers when the filter is empty', async () => {
    const m = await mountList([client, channel]);
    await m.clickTab('Rooms');
    expect(m.names()).toEqual([]);
    expect(m.listEl.shadowRoot!.querySelector('.empty-text')?.textContent?.trim()).toBe(
      'No room servers',
    );
  });
});

describe('room role posting rights', () => {
  it('allows read-write and admin roles to post', () => {
    expect(roomRoleCanPost('read_write')).toBe(true);
    expect(roomRoleCanPost('admin')).toBe(true);
  });

  it('does not allow guest or read-only roles to post', () => {
    expect(roomRoleCanPost('guest')).toBe(false);
    expect(roomRoleCanPost('read_only')).toBe(false);
  });

  it('treats an unknown role as able to post', () => {
    expect(roomRoleCanPost(undefined)).toBe(true);
    expect(roomRoleCanPost(null)).toBe(true);
  });
});
