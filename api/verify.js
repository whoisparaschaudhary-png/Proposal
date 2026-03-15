const crypto = require('crypto');

const ALLOWED_EMAIL  = (process.env.ALLOWED_EMAIL || 'as9778777@gmail.com').toLowerCase();
const OWNER_EMAIL    = (process.env.OWNER_EMAIL   || 'whoisparaschaudhary@gmail.com').toLowerCase();
const NOTIFY_EMAIL   = process.env.NOTIFY_EMAIL   || 'whoisparaschaudhary@gmail.com';
const SECRET         = process.env.TOKEN_SECRET   || 'default-secret-change-this';
const RESEND_API_KEY = process.env.RESEND_API_KEY;

function generateToken(email) {
  return crypto.createHmac('sha256', SECRET).update(email.toLowerCase().trim()).digest('hex');
}

async function sendNotification(email, granted, ip, userAgent) {
  if (!RESEND_API_KEY) {
    console.warn('RESEND_API_KEY not set — skipping notification email.');
    return;
  }

  const now = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'full',
    timeStyle: 'short'
  });

  const isClient  = email.toLowerCase().trim() === ALLOWED_EMAIL;
  const statusColor  = granted ? '#2e7d32' : '#b71c1c';
  const statusLabel  = granted ? '✅ Access Granted' : '🚨 Unauthorized Attempt';
  const subjectLine  = granted
    ? '✅ Ashish Soni just opened your proposal!'
    : `🚨 Unauthorized attempt to open your proposal — ${email}`;

  const whoRow = isClient
    ? `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #eee;color:#888;font-size:13px;width:130px;">Client</td>
        <td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:600;font-size:13px;">Ashish Soni — Devraaj Buildmaster Pvt. Ltd.</td>
       </tr>`
    : `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #eee;color:#888;font-size:13px;width:130px;">Who</td>
        <td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:600;font-size:13px;color:#b71c1c;">Unknown visitor</td>
       </tr>`;

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: 'Proposal Tracker <onboarding@resend.dev>',
      to: [NOTIFY_EMAIL],
      subject: subjectLine,
      html: `
        <div style="font-family:sans-serif;max-width:540px;margin:0 auto;padding:32px;background:#f9f9f9;border-radius:12px;">
          <div style="background:${statusColor};color:white;padding:16px 24px;border-radius:8px;margin-bottom:24px;">
            <h2 style="margin:0;font-size:18px;">${statusLabel}</h2>
            <p style="margin:6px 0 0;font-size:13px;opacity:0.85;">Someone tried to open your proposal</p>
          </div>

          <table style="width:100%;border-collapse:collapse;">
            ${whoRow}
            <tr>
              <td style="padding:10px 0;border-bottom:1px solid #eee;color:#888;font-size:13px;">Email Used</td>
              <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:13px;">${email}</td>
            </tr>
            <tr>
              <td style="padding:10px 0;border-bottom:1px solid #eee;color:#888;font-size:13px;">Access</td>
              <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:13px;font-weight:700;color:${statusColor};">${granted ? 'Granted — Proposal was viewed' : 'Denied — Wrong email'}</td>
            </tr>
            <tr>
              <td style="padding:10px 0;border-bottom:1px solid #eee;color:#888;font-size:13px;">Time (IST)</td>
              <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:13px;">${now}</td>
            </tr>
            <tr>
              <td style="padding:10px 0;border-bottom:1px solid #eee;color:#888;font-size:13px;">IP Address</td>
              <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:13px;">${ip || 'Unknown'}</td>
            </tr>
            <tr>
              <td style="padding:10px 0;color:#888;font-size:13px;">Device / Browser</td>
              <td style="padding:10px 0;font-size:12px;color:#555;">${userAgent || 'Unknown'}</td>
            </tr>
          </table>

          <p style="margin-top:24px;font-size:12px;color:#aaa;">
            This is an automated notification from your proposal tracking system.
          </p>
        </div>
      `
    })
  });
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { email } = req.body || {};
  const ip          = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || null;
  const userAgent   = req.headers['user-agent'] || null;

  const normalizedEmail = email ? email.toLowerCase().trim() : '';
  const isAllowed = normalizedEmail === ALLOWED_EMAIL || normalizedEmail === OWNER_EMAIL;

  // Notify for ALL attempts — granted or denied
  try {
    const granted = !!(email && isAllowed);
    await sendNotification(email || '(no email entered)', granted, ip, userAgent);
  } catch (err) {
    console.error('Notification error:', err.message);
  }

  if (!email || !isAllowed) {
    return res.status(401).json({ error: 'Access denied. This proposal is not addressed to this email.' });
  }

  const token = generateToken(email.toLowerCase().trim());
  return res.status(200).json({ token });
};
