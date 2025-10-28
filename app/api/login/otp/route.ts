import type { NextApiRequest, NextApiResponse } from 'next';


export default async function handler(req: NextApiRequest, res: NextApiResponse) {
if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });


const { mobile } = req.body as { mobile?: string };
if (!mobile) return res.status(400).json({ error: 'mobile is required' });


const AUTH_KEY = process.env.MSG91_AUTHKEY;
if (!AUTH_KEY) return res.status(500).json({ error: 'Server: MSG91 auth key not configured' });


try {
const params = new URLSearchParams({
authkey: AUTH_KEY,
mobile: mobile.replace(/\D/g, ''),
country: '91',
otp_length: '4'
});


const url = `https://api.msg91.com/api/sendotp.php?${params.toString()}`;
const response = await fetch(url, { method: 'GET' });
const text = await response.text();


return res.status(response.ok ? 200 : 502).json({ raw: text });
} catch (err) {
console.error(err);
return res.status(500).json({ error: 'Failed to send OTP' });
}
}