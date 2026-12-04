import net from 'node:net'
import tls from 'node:tls'

const config = useRuntimeConfig()

function required(name: string, value: string | undefined) {
  if (!value) throw new Error(`Missing ${name}`)
  return value
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character] || character)
}

function encodeMimeBody(value: string) {
  return Buffer.from(value, 'utf8').toString('base64').match(/.{1,76}/g)?.join('\r\n') || ''
}

function buildVerificationEmail(otp: string) {
  const safeOtp = escapeHtml(otp)
  const text = [
    'Verify your GeoHi email',
    '',
    `Your verification code is ${otp}.`,
    'It expires in 10 minutes.',
    '',
    'If you did not request this code, you can safely ignore this email.',
    '',
    'GeoHi · AI visibility intelligence',
  ].join('\n')
  const html = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
  <body style="margin:0;padding:0;background:#f3f5f1;color:#17201f;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your secure GeoHi verification code is ready.</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f1;padding:36px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e1e8df;border-radius:16px;overflow:hidden;">
          <tr><td style="height:6px;background:#c7f36b;font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr><td style="padding:30px 36px 26px;background:#1f5c4d;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
              <td style="font-size:22px;line-height:28px;font-weight:700;letter-spacing:-.4px;color:#ffffff;">Geo<span style="color:#c7f36b;">Hi</span></td>
              <td align="right" style="font-size:11px;line-height:16px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#d9eadf;">AI visibility intelligence</td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:38px 36px 34px;">
            <p style="margin:0;color:#6b7772;font-size:12px;line-height:18px;font-weight:700;letter-spacing:1.3px;text-transform:uppercase;">Email verification</p>
            <h1 style="margin:10px 0 12px;color:#17201f;font-size:28px;line-height:36px;letter-spacing:-.7px;">Confirm your email</h1>
            <p style="margin:0;color:#56645e;font-size:15px;line-height:24px;">Use the verification code below to finish setting up your GeoHi account and start tracking how AI platforms surface your brand.</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 22px;background:#f5f9f1;border:1px solid #dcebd4;border-radius:12px;"><tr><td align="center" style="padding:22px 16px 20px;">
              <div style="color:#6b7772;font-size:11px;line-height:16px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">Your verification code</div>
              <div style="margin-top:8px;color:#1f5c4d;font-size:36px;line-height:44px;font-weight:700;letter-spacing:9px;">${safeOtp}</div>
              <div style="margin-top:8px;color:#78857e;font-size:12px;line-height:18px;">Valid for 10 minutes</div>
            </td></tr></table>
            <p style="margin:0;color:#68716f;font-size:13px;line-height:21px;">For your security, never share this code with anyone. If you did not request it, you can safely ignore this email.</p>
          </td></tr>
          <tr><td style="padding:20px 36px 24px;border-top:1px solid #edf0ea;">
            <p style="margin:0;color:#8a9690;font-size:12px;line-height:19px;">This is an automated message from GeoHi. Please do not reply to this email.</p>
            <p style="margin:8px 0 0;color:#8a9690;font-size:12px;line-height:19px;">© GeoHi · AI visibility intelligence</p>
          </td></tr>
        </table>
        <p style="margin:18px 0 0;color:#9aa59f;font-size:11px;line-height:17px;">Measure your presence across the answers that shape decisions.</p>
      </td></tr>
    </table>
  </body>
</html>`
  return { text, html }
}

export async function sendVerificationOtpEmail(to: string, otp: string) {
  const host = required('SMTP_HOST', config.smtpHost)
  const port = Number(config.smtpPort || 465)
  const username = required('SMTP_USERNAME', config.smtpUsername)
  const password = required('SMTP_PASSWORD', config.smtpPassword)
  const from = config.smtpFrom || username
  const envelopeFrom = from.match(/<([^>]+)>/)?.[1] || from
  const secure = config.smtpSecure ?? port === 465
  const subject = 'Verify your GeoHi email'
  const { text, html } = buildVerificationEmail(otp)
  const boundary = `GeoHiBoundary${Date.now().toString(36)}`
  const message = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    encodeMimeBody(text),
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    encodeMimeBody(html),
    `--${boundary}--`,
    ''
  ].join('\r\n')

  await new Promise<void>((resolve, reject) => {
    let socket: net.Socket | tls.TLSSocket = secure ? tls.connect({ host, port }) : net.connect({ host, port })
    let buffer = ''
    let step = 0
    let upgraded = secure
    const fail = (error: Error) => { socket.destroy(); reject(error) }
    const send = (command: string) => socket.write(`${command}\r\n`)
    const onData = (chunk: Buffer) => {
      buffer += chunk.toString()
      if (!buffer.includes('\r\n')) return
      const lines = buffer.split('\r\n')
      buffer = lines.pop() || ''
      const line = lines.at(-1) || ''
      const code = Number(line.slice(0, 3))
      if (!code || (line[3] === '-' && !lines.some((item) => item.startsWith(`${code} `)))) return
      if (code >= 400) return fail(new Error(`SMTP error ${line}`))
      if (step === 0) { send(`EHLO ${config.smtpName || 'geohi.ai'}`); step = 1 }
      else if (!secure && !upgraded && step === 1) { send('STARTTLS'); step = 2 }
      else if (step === 2) {
        socket.removeListener('data', onData)
        socket = tls.connect({ socket: socket as net.Socket, host, port: 0 }, () => {
          upgraded = true; socket.on('data', onData); send(`EHLO ${config.smtpName || 'geohi.ai'}`); step = 3
        })
      } else if (step === 1 || step === 3) { send('AUTH LOGIN'); step = 4 }
      else if (step === 4) { send(Buffer.from(username).toString('base64')); step = 5 }
      else if (step === 5) { send(Buffer.from(password).toString('base64')); step = 6 }
      else if (step === 6) { send(`MAIL FROM:<${envelopeFrom}>`); step = 7 }
      else if (step === 7) { send(`RCPT TO:<${to}>`); step = 8 }
      else if (step === 8) { send('DATA'); step = 9 }
      else if (step === 9) { send(`${message.replace(/^\./gm, '..')}\r\n.`); step = 10 }
      else { send('QUIT'); socket.end(); resolve() }
    }
    socket.on('data', onData)
    socket.on('error', reject)
  })
}
