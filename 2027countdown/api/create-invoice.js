// Basic Xendit invoice creator + Google Sheets logging
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { 
    name, 
    email, 
    mobile, 
    adults = 0, 
    kids5 = 0, 
    kids12 = 0, 
    pwdSenior = 0 
  } = req.body;

  const total = (Number(adults) * 1250) + (Number(kids5) * 250) + (Number(kids12) * 625) + (Number(pwdSenior) * 1000);

  const externalId = 'NYE2027-' + Date.now();

  try {
    const response = await fetch('https://api.xendit.co/v2/invoices', {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(process.env.XENDIT_SECRET_KEY + ':').toString('base64'),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        external_id: externalId,
        amount: total,
        payer_email: email,
        description: `2027 New Year Countdown - ${adults} adult(s)`,
        success_redirect_url: 'https://2027countdown.kabeseracafe.com/success.html',
        failure_redirect_url: 'https://2027countdown.kabeseracafe.com/failed.html',
        customer: { given_names: name, email, mobile_number: mobile }
      })
    });

    const data = await response.json();

    if (data.invoice_url) {
      // Log to Google Sheet (fire and forget)
      fetch('https://script.google.com/macros/s/AKfycbyvdUGlz5JpbXyiPGqC9qYavupe5K6b9UCctKXIo6vdolhoqLDGJv1X6SnvdFZRjZvHuA/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          externalId,
          name,
          email,
          mobile,
          adults,
          kids5,
          kids12,
          pwdSenior,
          totalAmount: total,
          status: 'INVOICE_CREATED',
          paymentId: data.id || ''
        })
      }).catch(() => {}); // don't block the response

      return res.status(200).json({ invoice_url: data.invoice_url });
    } else {
      return res.status(400).json({ error: data });
    }
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create invoice' });
  }
}