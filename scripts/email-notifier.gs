/**
 * Aleo Huellitas — correo saliente gratuito mediante la cuenta Gmail del proyecto.
 * Deploy as a Web App: Execute as Me; access Anyone. Keep APP_TOKEN private.
 */
function doPost(e) {
  try {
    const input = JSON.parse(e && e.postData && e.postData.contents || '{}');
    const expected = PropertiesService.getScriptProperties().getProperty('APP_TOKEN');
    if (!expected || !input.token || input.token !== expected) return json_({ ok: false, error: 'unauthorized' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(input.to || ''))) return json_({ ok: false, error: 'invalid_recipient' });
    const subject = String(input.subject || '').trim().slice(0, 160);
    const body = String(input.text || '').trim().slice(0, 30000);
    if (!subject || !body) return json_({ ok: false, error: 'invalid_message' });
    if (MailApp.getRemainingDailyQuota() < 1) return json_({ ok: false, error: 'daily_quota_exhausted' });
    MailApp.sendEmail({ to: input.to, subject: subject, body: body, name: 'Aleo Huellitas' });
    return json_({ ok: true });
  } catch (error) {
    console.error(error);
    return json_({ ok: false, error: 'send_failed' });
  }
}

function doGet() {
  return json_({ ok: true, service: 'aleo-email' });
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
