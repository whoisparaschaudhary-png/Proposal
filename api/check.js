const crypto = require('crypto');

const ALLOWED_EMAIL = (process.env.ALLOWED_EMAIL || 'as9778777@gmail.com').toLowerCase();
const OWNER_EMAIL   = (process.env.OWNER_EMAIL  || 'whoisparaschaudhary@gmail.com').toLowerCase();
const SECRET        = process.env.TOKEN_SECRET  || 'default-secret-change-this';

function generateToken(email) {
  return crypto.createHmac('sha256', SECRET).update(email.toLowerCase().trim()).digest('hex');
}

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');

  const { token, email } = req.query;

  if (!token || !email) {
    return res.status(401).json({ valid: false });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const expected = generateToken(normalizedEmail);
  const isValid  = token === expected && (normalizedEmail === ALLOWED_EMAIL || normalizedEmail === OWNER_EMAIL);

  return res.status(isValid ? 200 : 401).json({ valid: isValid });
};
