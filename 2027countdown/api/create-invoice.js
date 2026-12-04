export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, email, mobile, notes, adults = 0, kids5 = 0, kids12 = 0, pwdSenior = 0, needRoom, roomType, rooms = 0 } = req.body;
  const totalGuests = parseInt(adults) + parseInt(kids5) + parseInt(kids12) + parseInt(pwdSenior);
  if (!name || !email || !mobile || totalGuests < 1) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const packageTotal = (parseInt(adults) * 1250) + (parseInt(kids5) * 250) + (parseInt(kids12) * 625) + (parseInt(pwdSenior) * 1000);
  let amount = packageTotal;
  let roomDesc = '';
  let roomMeta = {};
  const ROOM_RATES = { twin: 6000, king: 6500, suite: 8500 };

  if (needRoom && roomType && rooms > 0) {
    const rate = ROOM_RATES[roomType] || 0;
    const numRooms = parseInt(rooms, 10) || 1;
    const roomTotal = rate * numRooms;
    amount += roomTotal;
    const roomName = roomType === 'twin' ? 'Twin Deluxe' : roomType === 'king' ? 'King Deluxe' : 'Junior Suite';
    roomDesc = ` + ${numRooms}x ${roomName}`;
    roomMeta = { roomType: roomName, numRooms, roomTotal };
  }

  const externalId = `NYE2027-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const secretKey = process.env.XENDIT_SECRET_KEY;
  if (!secretKey) {
    return res.status(500).json({ error: 'Xendit secret key not configured' });
  }

  const payload = {
    external_id: externalId,
    amount: amount,
    currency: 'PHP',
    payer_email: email,
    description: `Kabesera 2027 NYE Countdown - ${totalGuests} guest(s)${roomDesc}`,
    invoice_duration: 86400,
    success_redirect_url: 'https://2027countdown.kabeseracafe.com/success.html',
    failure_redirect_url: 'https://2027countdown.kabeseracafe.com/failed.html',
    customer: {
      given_names: name,
      email: email,
      mobile_number: mobile.startsWith('+') ? mobile : `+63${mobile.replace(/^0/, '')}`
    },
    metadata: {
      event: '2027 New Year Countdown',
      adults: parseInt(adults),
      kids5: parseInt(kids5),
      kids12: parseInt(kids12),
      pwdSenior: parseInt(pwdSenior),
      notes: notes || '',
      packageTotal,
      ...roomMeta
    }
  };

  try {
    const response = await fetch('https://api.xendit.co/v2/invoices', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Basic ' + Buffer.from(secretKey + ':').toString('base64')
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Xendit error:', data);
      return res.status(response.status).json({ error: data.message || 'Failed to create invoice' });
    }

    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      try {
        const emailHtml = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#0c0a08;font-family:Georgia,serif;"><table width="100%" style="background:#0c0a08;padding:40px 16px;"><tr><td align="center"><table style="max-width:520px;background:#1a1612;border:1px solid rgba(196,165,116,0.3);border-radius:4px;"><tr><td style="padding:40px 32px;text-align:center;"><p style="margin:0 0 8px;font-size:12px;letter-spacing:0.2em;text-transform:uppercase;color:#c4a574;">Kabesera Cafe</p><h1 style="margin:0 0 16px;font-size:28px;font-weight:400;color:#f3ece0;">Your seat is <em style="color:#c4a574;">reserved</em></h1><p style="margin:0 0 24px;font-size:15px;color:#f3ece0;">Thank you for booking the Kabesera 2027 New Year Countdown.</p><div style="background:rgba(12,10,8,0.5);border:1px solid rgba(196,165,116,0.2);padding:20px;margin-bottom:24px;text-align:left;"><p style="margin:0 0 8px;font-size:13px;color:#c4a574;">Booking Summary</p><p style="margin:0;font-size:14px;color:#f3ece0;">${name}</p><p style="margin:4px 0 0;font-size:14px;color:#f3ece0;">${totalGuests} guest(s) - P${amount.toLocaleString()}</p><p style="margin:4px 0 0;font-size:13px;color:#f3ece0;opacity:0.7;">31 December 2026 - Doors open 8:00 PM</p></div><p style="margin:0 0 20px;font-size:14px;color:#f3ece0;">Your payment is fully consumable toward food and beverages.</p><a href="https://2027countdown.kabeseracafe.com/#book" style="display:inline-block;padding:12px 28px;background:#c4a574;color:#0c0a08;text-decoration:none;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;">Place Advance Order</a><p style="margin:28px 0 0;font-size:13px;color:#f3ece0;opacity:0.6;">Questions? <a href="https://m.me/122880324231049" style="color:#c4a574;">Message us on Facebook Messenger</a></p></td></tr></table><p style="margin:20px 0 0;font-size:11px;color:#f3ece0;opacity:0.4;">Eastridge Village, San Roque, Angono, Rizal</p></td></tr></table></body></html>`;

        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: 'Kabesera <hello@kabeseracafe.com>',
            to: email,
            subject: 'Your 2027 New Year Countdown seat is reserved',
            html: emailHtml
          })
        });
      } catch (emailErr) {
        console.error('Email send error:', emailErr);
      }
    }

    return res.status(200).json({
      invoice_url: data.invoice_url,
      external_id: externalId,
      amount: amount
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error creating payment' });
  }
}
