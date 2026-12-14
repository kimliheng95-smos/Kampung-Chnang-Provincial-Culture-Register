import { getTelegramCredentials, jsonResponse } from '../_shared/telegram.js';
import { hasNeonConfigured } from '../_shared/neon.js';

export async function onRequestGet({ env }) {
  const { botToken, chatId } = getTelegramCredentials(env);
  return jsonResponse({
    ok: true,
    configured: Boolean(botToken && chatId),
    neonConfigured: hasNeonConfigured(env)
  });
}
