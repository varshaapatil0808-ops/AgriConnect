// AgriConnect - Support, FAQs, Contact & Chatbot Controller
// Developer: Varsha Patil

const db = require('../db');

async function getFaqs(req, res) {
  try {
    const { category, search } = req.query;
    let sql = 'SELECT * FROM faq';
    let conditions = [];
    let params = [];

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }
    if (search) {
      conditions.push('(question_en LIKE ? OR question_kn LIKE ? OR answer_en LIKE ? OR answer_kn LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }
    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    sql += ' ORDER BY display_order ASC';

    const faqs = db.queryAll(sql, params);
    return res.json({ success: true, count: faqs.length, data: faqs });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function submitContact(req, res) {
  try {
    const { name, email, phone, subject, message } = req.body;
    if (!name || !phone || !message) {
      return res.status(400).json({ success: false, error: 'Name, phone, and message are required.' });
    }

    db.run(`
      INSERT INTO contact_messages (name, email, phone, subject, message)
      VALUES (?, ?, ?, ?, ?)
    `, [name, email || null, phone, subject || 'General Inquiry', message]);

    return res.json({ success: true, message: 'Your message has been sent to the AgriConnect team. We will call you back within 4 hours.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function subscribeNewsletter(req, res) {
  try {
    const contact = req.body.contact || req.body.email || req.body.phone;
    if (!contact) return res.status(400).json({ success: false, error: 'Email or phone number is required.' });

    db.run('INSERT OR IGNORE INTO newsletter_leads (email_or_phone) VALUES (?)', [contact.trim()]);
    return res.json({ success: true, message: 'Thank you for subscribing to AgriConnect seasonal crop alerts!' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function createSupportTicket(req, res) {
  try {
    const { subject, category, message, bookingId } = req.body;
    const userId = req.user ? req.user.userId : 2; // fallback to farmer1
    const ticketCode = `TCK-${Date.now().toString().slice(-6)}`;

    const resDb = db.run(`
      INSERT INTO support_tickets (ticket_code, user_id, booking_id, subject, category, status)
      VALUES (?, ?, ?, ?, ?, 'open')
    `, [ticketCode, userId, bookingId || null, subject, category || 'booking']);

    const ticketId = Number(resDb.lastInsertRowid);
    db.run('INSERT INTO ticket_messages (ticket_id, user_id, message) VALUES (?, ?, ?)', [ticketId, userId, message]);

    return res.status(201).json({
      success: true,
      message: 'Support ticket registered. Our officer will review it promptly.',
      ticketCode,
      ticketId
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

// Rule-based Bilingual Helpdesk Chatbot
async function chatbotReply(req, res) {
  try {
    const query = req.body.query || req.body.message || '';
    const language = req.body.language || 'en';
    const q = query.toLowerCase();

    let replyEn = "Hello! I am AgriConnect Virtual Assistant. You can ask me about Drone booking rates, Group Booking discounts, rain cancellation policy, or how to become an equipment owner.";
    let replyKn = "ನಮಸ್ಕಾರ! ನಾನು ಅಗ್ರಿಕನೆಕ್ಟ್ ಸಹಾಯಕ. ಡ್ರೋನ್ ದರಗಳು, ಗುಂಪು ಬುಕಿಂಗ್ ರಿಯಾಯಿತಿ, ಮಳೆ ಬಂದರೆ ಮರುಪಾವತಿ ಅಥವಾ ಉಪಕರಣ ಮಾಲೀಕರಾಗುವ ಬಗ್ಗೆ ನನ್ನನ್ನು ಕೇಳಬಹುದು.";

    if (q.includes('price') || q.includes('rate') || q.includes('cost') || q.includes('ದರ') || q.includes('ಬೆಲೆ')) {
      replyEn = "Standard rates per acre: Agricultural Drone ₹450-₹650/acre, Power Knapsack ₹180-₹280/acre, Tractor Sprayer ₹320-₹450/acre. You get an extra 12-15% discount on Group Booking!";
      replyKn = "ಎಕರೆಗೆ ದರಗಳು: ಕೃಷಿ ಡ್ರೋನ್ ₹450-₹650, ಪವರ್ ನ್ಯಾಪ್‌ಸ್ಯಾಕ್ ₹180-₹280, ಟ್ರ್ಯಾಕ್ಟರ್ ಸ್ಪ್ರೇಯರ್ ₹320-₹450. ಗುಂಪು ಬುಕಿಂಗ್‌ನಲ್ಲಿ 12-15% ಹೆಚ್ಚುವರಿ ರಿಯಾಯಿತಿ ಸಿಗುತ್ತದೆ!";
    } else if (q.includes('drone') || q.includes('ಡ್ರೋನ್')) {
      replyEn = "Our agricultural drones have 10L-40L tank capacity and cover 4-6 acres per hour with RTK GPS precision. Perfect for wet fields and tall crops like sugarcane & arecanut.";
      replyKn = "ನಮ್ಮ ಕೃಷಿ ಡ್ರೋನ್‌ಗಳು 10L ನಿಂದ 40L ಸಾಮರ್ಥ್ಯ ಹೊಂದಿದ್ದು, ಗಂಟೆಗೆ 4-6 ಎಕರೆ ಸಿಂಪರಣೆ ಮಾಡುತ್ತವೆ. ಆರ್ಟಿಕೆ ಜಿಪಿಎಸ್ ಮೂಲಕ ಭತ್ತ, ಕಬ್ಬು ಮತ್ತು ಅಡಿಕೆ ತೋಟಗಳಿಗೆ ಅತ್ಯುತ್ತಮ.";
    } else if (q.includes('group') || q.includes('ಗುಂಪು')) {
      replyEn = "Group booking lets neighboring farmers pool land together (20+ acres). It gives 10% to 15% off and free machinery transport!";
      replyKn = "ಗುಂಪು ಬುಕಿಂಗ್‌ನಲ್ಲಿ ಒಂದೇ ಗ್ರಾಮದ ರೈತರು ಒಟ್ಟಾಗಿ ಜಮೀನು ಸೇರಿಸಿ ಬುಕ್ ಮಾಡಬಹುದು. 10% ರಿಂದ 15% ರಿಯಾಯಿತಿ ಮತ್ತು ಉಚಿತ ಸಾಗಾಣಿಕೆ ದೊರೆಯುತ್ತದೆ!";
    } else if (q.includes('rain') || q.includes('weather') || q.includes('ಮಳೆ')) {
      replyEn = "In case of heavy rain or high winds, you can reschedule for free or get a 100% instant refund from your Track Booking page.";
      replyKn = "ಮಳೆ ಅಥವಾ ಅತಿಯಾದ ಗಾಳಿ ಬಂದರೆ, ಯಾವುದೇ ಶುಲ್ಕವಿಲ್ಲದೆ ದಿನಾಂಕ ಬದಲಾಯಿಸಬಹುದು ಅಥವಾ 100% ಪೂರ್ಣ ಹಣ ಮರುಪಾವತಿ ಪಡೆಯಬಹುದು.";
    } else if (q.includes('contact') || q.includes('help') || q.includes('ಸಂಪರ್ಕ')) {
      replyEn = "You can call our Kisan Helpline toll-free at +91 80000 55444 or email support@agriconnect.in.";
      replyKn = "ನಮ್ಮ ಕಿಸಾನ್ ಸಹಾಯವಾಣಿ ಸಂಖ್ಯೆ +91 80000 55444 ಗೆ ಕರೆ ಮಾಡಬಹುದು ಅಥವಾ support@agriconnect.in ಗೆ ಇಮೇಲ್ ಕಳುಹಿಸಬಹುದು.";
    }

    return res.json({
      success: true,
      reply: language === 'kn' ? replyKn : replyEn,
      replyEn,
      replyKn
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  getFaqs,
  submitContact,
  subscribeNewsletter,
  createSupportTicket,
  chatbotReply
};
