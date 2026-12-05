// Basic Xendit invoice creator
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, email, mobile, adults = 1 } = req.body;
  const total = adults * 1250;

  try {
    const response = await fetch('https://api.xendit.co/v2/invoices', {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(process.env.XENDIT_SECRET_KEY + ':').toString('base64'),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        external_id: 'NYE2027-' + Date.now(),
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
      return res.status(200).json({ invoice_url: data.invoice_url });
    } else {
      return res.status(400).json({ error: data });
    }
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create invoice' });
  }
}