export function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}

export function getTelegramCredentials(env = {}) {
  return {
    botToken: String(env.TELEGRAM_BOT_TOKEN || '').trim(),
    chatId: String(env.TELEGRAM_CHAT_ID || '').trim()
  };
}

export function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function formatStaffTelegramHtml(staff) {
  const val = (v) => escapeHtml(String(v || '').trim() || '—');
  const gender = staff.gender === 'ស្រី' ? 'ស្រី' : 'ប្រុស';
  const nameLine = [
    escapeHtml(String(staff.fullNameKh || '').trim() || '—'),
    staff.fullNameLat ? `(${escapeHtml(staff.fullNameLat)})` : '',
    `ភេទ${gender}`
  ]
    .filter(Boolean)
    .join(' ');

  return [
    '<b>📋 ប្រវត្តិរូបសង្ខេបមន្ត្រីរាជការ</b>',
    '<i>🏛 មន្ទីរវប្បធម៌ និងវិចិត្រសិល្បៈ ខេត្តកំពង់ឆ្នាំង</i>',
    '',
    `<b>- តួនាទីៈ</b> ${val(staff.role)}`,
    `<b>- ជំនាញៈ</b> ${val(staff.skill)}`,
    `<b>១. គោត្តនាម និងនាម ៖</b> ${nameLine}`,
    `   <b>- អត្តលេខមន្ត្រីរាជការ ៖</b> ${val(staff.civilId)}`,
    `<b>២. ថ្ងៃខែឆ្នាំកំណើត ៖</b> ${val(staff.dobText)}`,
    `<b>៣. ទីកន្លែងកំណើត ៖</b> ${val(staff.pob)}`,
    `<b>៤. អាសយដ្ឋានបច្ចុប្បន្ន ៖</b> ${val(staff.address)}`,
    `<b>៥. ថ្ងៃចូលបម្រើការងារ ៖</b> ${val(staff.startDateText)}`,
    `<b>៦. កម្រិតវប្បធម៌ទូទៅ ៖</b> ${val(staff.generalEdu)}`,
    `<b>៧. សញ្ញាបត្រ ៖</b> ${val(staff.degree)}`,
    `<b>៨. ចំណេះដឹងផ្នែកភាសា ៖</b> ${val(staff.languages)}`,
    `<b>៩. កាំប្រាក់ចុងក្រោយ ៖</b> ${val(staff.salaryGrade)}`,
    `<b>១០. ធ្លាប់ទទួលបានគ្រឿងឥស្សរិយយសចុងក្រោយ ៖</b> ${val(staff.medals)}`,
    '',
    `🆔 <b>លេខកូដឯកសារ៖</b> ${val(staff.refCode)}`
  ].join('\n');
}

export function decodeBase64Png(dataUrl) {
  const match = String(dataUrl || '').match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const binary = atob(match[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function callTelegramApi(botToken, method, body, isFormData = false) {
  const url = `https://api.telegram.org/bot${encodeURIComponent(botToken)}/${method}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: isFormData ? undefined : { 'Content-Type': 'application/json' },
    body: isFormData ? body : JSON.stringify(body)
  });
  const json = await res.json();
  if (!res.ok || !json.ok) {
    throw new Error(json.description || 'Telegram Bot API error');
  }
  return json.result;
}

export async function sendStaffToTelegram({ botToken, chatId, staff, cardImageBase64, sendCardImage = true }) {
  const htmlMessage = formatStaffTelegramHtml(staff);
  const pngBytes = sendCardImage ? decodeBase64Png(cardImageBase64) : null;

  if (pngBytes) {
    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('photo', new Blob([pngBytes], { type: 'image/png' }), 'staff-card.png');

    if (htmlMessage.length <= 1000) {
      formData.append('caption', htmlMessage);
      formData.append('parse_mode', 'HTML');
      await callTelegramApi(botToken, 'sendPhoto', formData, true);
      return;
    }

    formData.append('caption', `<b>📋 ${escapeHtml(staff.fullNameKh)}</b> — ${escapeHtml(staff.role)}`);
    formData.append('parse_mode', 'HTML');
    await callTelegramApi(botToken, 'sendPhoto', formData, true);
    await callTelegramApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text: htmlMessage,
      parse_mode: 'HTML'
    });
    return;
  }

  await callTelegramApi(botToken, 'sendMessage', {
    chat_id: chatId,
    text: htmlMessage,
    parse_mode: 'HTML'
  });
}

export async function sendTestToTelegram(env) {
  const { botToken, chatId } = getTelegramCredentials(env);
  if (!botToken || !chatId) {
    return {
      status: 400,
      body: { ok: false, error: 'មិនទាន់បានកំណត់ TELEGRAM_BOT_TOKEN និង TELEGRAM_CHAT_ID ទេ។' }
    };
  }

  try {
    await callTelegramApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text:
        '<b>✅ តេស្តការភ្ជាប់បានជោគជ័យ!</b>\n' +
        'ប្រព័ន្ធបញ្ចូលទិន្នន័យមន្ត្រីរាជការ — មន្ទីរវប្បធម៌ និងវិចិត្រសិល្បៈ ខេត្តកំពង់ឆ្នាំង',
      parse_mode: 'HTML'
    });
    return { status: 200, body: { ok: true } };
  } catch (err) {
    return { status: 502, body: { ok: false, error: err.message } };
  }
}
