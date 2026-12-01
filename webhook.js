export default async function handler(req, res) {
  const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || "digiaves_verify_2026";
  const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
  const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;

  if (req.method === "GET") {
    if (req.query["hub.mode"] === "subscribe" && req.query["hub.verify_token"] === VERIFY_TOKEN) {
      return res.status(200).send(req.query["hub.challenge"]);
    }
    return res.status(403).send("Forbidden");
  }

  if (req.method === "POST") {
    const message = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (message && message.type === "text") {
      const from = message.from;
      const text = message.text.body.trim().toLowerCase();
      let replyText = "";

      if (text === "1") {
        replyText =
          "🌿 *Swastha Pyala Cafe & Restaurant*\n_(Mission - Resilience - Reward)_\n\n" +
          "✅ 100% Sugar-Free (गुड़ व शुद्ध शहद से निर्मित)\n" +
          "☕ हर्बल काढ़ा, मिलेट (श्रीअन्न) मील्स और हेल्दी बेवरेजेस\n" +
          "📍 Rudraksh Verma Complex, Rau-Mandleshwar Road (SH-1), Gawali Palasia, Mhow\n" +
          "🌐 https://swasthpyala.in | 📞 +91 8823882888\n\n_मुख्य मेन्यू के लिए *Hi* लिखें।_";
      } else if (text === "2") {
        replyText =
          "🏡 *DigiAves Real Estate Services*\n_(RERA Registered Property & Land Advisory)_\n\n" +
          "📍 Mhow, Indore, Pithampur, Ujjain, Khandwa, Khargone & Dhar\n" +
          "🌱 एग्रीकल्चर लैंड, फार्महाउस प्लॉट्स, कमर्शियल व रेजिडेंशियल प्लॉट्स\n" +
          "🌐 https://digiaves.in | 📞 +91 8823882888\n\n_मुख्य मेन्यू के लिए *Hi* लिखें।_";
      } else if (text === "3") {
        replyText =
          "💻 *DigiAves Digital Services & GST Suvidha Kendra*\n\n" +
          "📑 GST रजिस्ट्रेशन/रिटर्न, ITR, FSSAI, Gumasta, MSME Udyam, PAN व फर्म रजिस्ट्रेशन\n" +
          "🌐 कस्टम वेबसाइट, POS सॉफ्टवेयर व डिजिटल मार्केटिंग\n" +
          "📞 +91 8823882888\n\n_मुख्य मेन्यू के लिए *Hi* लिखें।_";
      } else {
        replyText =
          "🙏 *DigiAves Group of Services* में आपका स्वागत है!\n_Mission • Resilience • Reward_\n\n" +
          "कृपया नीचे दिए गए विकल्पों में से *1, 2 या 3* टाइप करके भेजें:\n\n" +
          "*1.* 🌿 Swastha Pyala Cafe & Restaurant\n" +
          "*2.* 🏡 DigiAves Real Estate Services\n" +
          "*3.* 💻 DigiAves Digital Services";
      }

      await fetch(`https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: from,
          type: "text",
          text: { body: replyText },
        }),
      });
    }
    return res.status(200).send("EVENT_RECEIVED");
  }
  return res.status(405).send("Method Not Allowed");
}
