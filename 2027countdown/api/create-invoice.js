export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { 
    name, email, mobile, notes,
    adults = 0, kids5 = 0, kids12 = 0, pwdSenior = 0,
    needRoom, roomType, rooms = 0
  } = req.body;

  const totalGuests = parseInt(adults) + parseInt(kids5) + parseInt(kids12) + parseInt(pwdSenior);
  if (!name || !email || !mobile || totalGuests < 1) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Calculate package total with differentiated rates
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
    roomDesc = ` + ${numRooms}× ${roomName}`;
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
    description: `Kabesera 2027 NYE Countdown — ${totalGuests} guest(s)${roomDesc}`,
    invoice_duration: 86400,
    success_redirect_url: 'https://2027countdown.kabeseracafe.com/success',
    failure_redirect_url: 'https://2027countdown.kabeseracafe.com/failed',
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
