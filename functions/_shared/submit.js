import { getTelegramCredentials, sendStaffToTelegram } from './telegram.js';
import { saveStaffToNeon } from './neon.js';

export async function handleStaffSubmission({ body, env }) {
  const { botToken, chatId } = getTelegramCredentials(env);
  if (!botToken || !chatId) {
    return {
      status: 400,
      body: { ok: false, error: 'មិនទាន់បានកំណត់ TELEGRAM_BOT_TOKEN និង TELEGRAM_CHAT_ID ទេ។' }
    };
  }

  const staff = body && body.staff;
  if (
    !staff ||
    !String(staff.role || '').trim() ||
    !String(staff.fullNameKh || '').trim() ||
    !String(staff.civilId || '').trim()
  ) {
    return {
      status: 400,
      body: { ok: false, error: 'សូមបំពេញ តួនាទី គោត្តនាម និងនាម និងអត្តលេខមន្ត្រីរាជការ។' }
    };
  }

  let neonResult = { saved: false, skipped: true, recordId: null };
  try {
    neonResult = await saveStaffToNeon(staff, env);
  } catch (err) {
    return {
      status: 502,
      body: { ok: false, error: `មិនអាចរក្សាទុកក្នុង Neon Database បានទេ៖ ${err.message}` }
    };
  }

  try {
    await sendStaffToTelegram({
      botToken,
      chatId,
      staff,
      cardImageBase64: body.cardImageBase64,
      sendCardImage: body.sendCardImage !== false
    });
  } catch (err) {
    return {
      status: 502,
      body: { ok: false, error: err.message || 'មិនអាចផ្ញើចូល Telegram បានទេ។' }
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      savedToNeon: neonResult.saved,
      recordId: neonResult.recordId
    }
  };
}
