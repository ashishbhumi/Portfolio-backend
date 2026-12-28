import { escapeHtml } from '@/common/utils/html';

/** Minimal, inline-styled email shell (email clients ignore <style> blocks). */
export function emailLayout(title: string, body: string): string {
  return `<!doctype html>
<html><body style="margin:0;background:#f6f5f3;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#141414">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e8e5e0;border-radius:14px">
        <tr><td style="padding:28px 28px 8px"><div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#c8321f">${escapeHtml(title)}</div></td></tr>
        <tr><td style="padding:0 28px 28px;font-size:15px;line-height:1.6">${body}</td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

export function row(label: string, value: string): string {
  return `<tr><td style="padding:6px 12px 6px 0;color:#6b6660;white-space:nowrap;vertical-align:top">${escapeHtml(label)}</td><td style="padding:6px 0">${value}</td></tr>`;
}
