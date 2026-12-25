// Xendit webhook – logs paid invoices to Google Sheet
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbyvdUGlz5JpbXyiPGqC9qYavupe5K6b9UCctKXIo6vdolhoqLDGJv1X6SnvdFZRjZvHuA/exec';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const event = req.body;

    // Process paid invoices
    if (event.status === 'PAID' || event.event === 'invoice.paid') {
      const externalId = event.external_id || event.id || '';
      const amount = event.amount || 0;
      const email = event.payer_email || event.customer?.email || '';
      
      // Robust name capture
      let name = event.customer?.given_names || event.customer?.name || '';
      if (!name && email) {
        name = email.split('@')[0];
      }
      if (!name) name = 'Guest';

      const mobile = event.customer?.mobile_number || '';

      // Parse guest counts from description
      let adults = 0, kids5 = 0, kids12 = 0, pwdSenior = 0;
      const desc = event.description || '';
      const adultMatch = desc.match(/(\d+)\s*adult/);
      if (adultMatch) adults = parseInt(adultMatch[1]) || 0;

      // Log to Google Sheet
      await fetch(SHEET_URL, {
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
          totalAmount: amount,
          status: 'PAID',
          paymentId: event.id || externalId
        })
      }).catch(() => {});
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error(err);
    return res.status(200).json({ received: true });
  }
}
