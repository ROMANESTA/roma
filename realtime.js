import { SUPABASE_URL, SUPABASE_ANON_KEY } from './env.js';

let supabase = null;
let channel = null;

export async function ensureRealtime() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  if (supabase) return supabase;
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return supabase;
}

export async function joinRoom(roomCode, onState, onAnswer, onPresence) {
  const s = await ensureRealtime();
  if (!s) return null;
  if (channel) await channel.unsubscribe();
  channel = s.channel('sj_' + roomCode, { config: { broadcast: { ack: true }, presence: { key: Math.random().toString(36).slice(2) } } });

  channel.on('broadcast', { event: 'STATE' }, (payload) => onState?.(payload.payload));
  channel.on('broadcast', { event: 'ANSWER' }, (payload) => onAnswer?.(payload.payload));
  channel.on('presence', { event: 'sync' }, () => {
    const state = channel.presenceState(); // map of presences
    onPresence?.(state);
  });

  await channel.subscribe(async (status) => {
    if (status === 'SUBSCRIBED') {
      // ok
    }
  });
  return channel;
}

export async function sendState(data) {
  if (!channel) return;
  await channel.send({ type: 'broadcast', event: 'STATE', payload: data });
}

export async function sendAnswer(data) {
  if (!channel) return;
  await channel.send({ type: 'broadcast', event: 'ANSWER', payload: data });
}
