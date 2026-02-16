type LayoutInput = {
  preheader: string;
  title: string;
  greeting: string;
  paragraphs: string[];
  bullets?: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  outro?: string;
};

function esc(v: string): string {
  return v
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderBrandedEmail(input: LayoutInput): { html: string; text: string } {
  const safeParagraphs = input.paragraphs.map((p) => `<p style="margin:0 0 14px;color:#1f2937;line-height:1.6;font-size:15px;">${p}</p>`).join("");
  const safeBullets = (input.bullets || [])
    .map((b) => `<li style="margin:0 0 8px;color:#1f2937;line-height:1.5;font-size:15px;">${esc(b)}</li>`)
    .join("");
  const bulletsBlock = safeBullets
    ? `<ul style="margin:0 0 16px 20px;padding:0;">${safeBullets}</ul>`
    : "";

  const ctaBlock =
    input.ctaLabel && input.ctaUrl
      ? `<p style="margin:20px 0 22px;">
           <a href="${esc(input.ctaUrl)}"
              style="background:#111827;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:8px;display:inline-block;font-size:14px;font-weight:600;">
             ${esc(input.ctaLabel)}
           </a>
         </p>`
      : "";

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(input.preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:28px 12px;background:#f3f4f6;">
      <tr>
        <td align="center">
          <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:640px;max-width:100%;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:20px 26px;border-bottom:1px solid #f3f4f6;background:#ffffff;">
                <div style="font-size:12px;letter-spacing:.4px;text-transform:uppercase;color:#6b7280;font-weight:600;">TalenHire</div>
                <h1 style="margin:8px 0 0;font-size:24px;line-height:1.25;color:#111827;">${input.title}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 26px;">
                <p style="margin:0 0 14px;color:#111827;font-size:15px;line-height:1.6;">${input.greeting}</p>
                ${safeParagraphs}
                ${bulletsBlock}
                ${ctaBlock}
                ${input.outro ? `<p style="margin:0;color:#374151;line-height:1.6;font-size:15px;">${input.outro}</p>` : ""}
              </td>
            </tr>
            <tr>
              <td style="padding:14px 26px;border-top:1px solid #f3f4f6;background:#fafafa;color:#6b7280;font-size:12px;line-height:1.5;">
                Regards,<br/>Team TalenHire
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const textParts = [
    input.title,
    "",
    input.greeting,
    "",
    ...input.paragraphs,
    ...(input.bullets && input.bullets.length
      ? ["", ...input.bullets.map((b) => `- ${b}`)]
      : []),
    ...(input.ctaLabel && input.ctaUrl ? ["", `${input.ctaLabel}: ${input.ctaUrl}`] : []),
    ...(input.outro ? ["", input.outro] : []),
    "",
    "Regards,",
    "Team TalenHire",
  ];

  return { html, text: textParts.join("\n") };
}

