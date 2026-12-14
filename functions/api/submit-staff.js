import { jsonResponse } from '../_shared/telegram.js';
import { handleStaffSubmission } from '../_shared/submit.js';

export async function onRequestPost(context) {
  let body;
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'ទម្រង់ JSON មិនត្រឹមត្រូវទេ។' }, 400);
  }

  const result = await handleStaffSubmission({ body, env: context.env });
  return jsonResponse(result.body, result.status);
}
