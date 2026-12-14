import { jsonResponse, sendTestToTelegram } from '../_shared/telegram.js';

export async function onRequestPost({ env }) {
  const result = await sendTestToTelegram(env);
  return jsonResponse(result.body, result.status);
}
