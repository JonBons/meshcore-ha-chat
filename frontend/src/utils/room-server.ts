// Shared room-server helpers.
//
// Node types follow the firmware's ADV_TYPE_* values (also in types.ts):
//   1 = client, 2 = repeater, 3 = room server, 4 = sensor
//
// A room server is a contact, not a channel: posting to it is a direct
// message that the room stores and relays to every logged-in client. The
// conversation list, the chat page and the Devices tab all need to answer
// "is this a room server?" the same way, so the check lives here.

import type { Contact, Channel } from '../types';

export const NODE_TYPE_ROOM_SERVER = 3;

/** The role a room server grants a logged-in client (low two ACL bits). */
export type RoomRole = 'guest' | 'read_only' | 'read_write' | 'admin';

/** Only read-write and admin logins may post to a room. */
export function roomRoleCanPost(role: RoomRole | null | undefined): boolean {
  return role !== 'guest' && role !== 'read_only';
}

/** True when the conversation is a contact (DMs and room servers), not a channel. */
export function isContactConversation(conv: Contact | Channel): conv is Contact {
  return 'pubkey_prefix' in conv;
}

/** True when the conversation is a room server. Channels are never room servers. */
export function isRoomServer(conv: Contact | Channel | null | undefined): boolean {
  return (
    !!conv &&
    'pubkey_prefix' in conv &&
    (conv as Contact).type === NODE_TYPE_ROOM_SERVER
  );
}
