// digiaves.in -> api/webhook.js
const VERIFY_TOKEN = "digiaves_secure_token_2026";
const WHATSAPP_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;

export default async function handler(req, res) {
  // 1. Meta Webhook Verification
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Forbidden");
  }

  // 2. Incoming WhatsApp Messages
  if (req.method === "POST") {
    const body = req.body;

    if (body.object === "whatsapp_business_account") {
      try {
        const message = body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

        if (message) {
          const from = message.from;
          const msgType = message.type;

          // किसी भी Hi / Hello / Shyam / DIGI AVES पर मेन वेलकम मेनू भेजें
          if (msgType === "text") {
            const text = message.text.body.toLowerCase().trim();
            if (text === "menu" || text === "swastha pyala" || text === "cafe menu") {
              await sendSwasthaPyalaLiveMenu(from);
            } else {
              await sendWelcomeMenu(from);
            }
          }

          // जब कस्टमर मेनू लिस्ट या बटन पर क्लिक करे
          if (msgType === "interactive") {
            const selectedId =
              message.interactive?.list_reply?.id ||
              message.interactive?.button_reply?.id;

            if (selectedId === "service_cafe") {
              await sendSwasthaPyalaLiveMenu(from);
            } else if (selectedId === "service_realestate") {
              await sendTextMessage(
                from,
                "🏡 *DIGI AVES Real Estate Services*\n\n" +
                "महू, इंदौर, पीथमपुर, उज्जैन, खंडवा, खरगोन और धार में विश्वसनीय प्रॉपर्टी सलाहकार।\n\n" +
                "✅ एग्रीकल्चर लैंड एवं फार्महाउस प्लॉट्स\n" +
                "✅ रेजिडेंशियल एवं कमर्शियल प्रॉपर्टी\n" +
                "✅ टाइटल-क्लियर डील एवं बाउंड्री फेंसिंग\n\n" +
                "🌐 *वेबसाइट:* https://digiaves.in\n" +
                "📞 *संपर्क:* +91 8823882888 / 6296408605\n\n" +
                "कृपया अपनी पसंदीदा लोकेशन और बजट लिखें, हमारी टीम जल्द संपर्क करेगी।"
              );
            } else if (selectedId === "service_digital") {
              await sendTextMessage(
                from,
                "💻 *DIGI AVES Digital Services*\n\n" +
                "आपके बिज़नेस के लिए संपूर्ण डिजिटल और टैक्स समाधान:\n\n" +
                "✅ GST रजिस्ट्रेशन एवं रिटर्न फाइलिंग\n" +
                "✅ Income Tax Return (ITR) एवं PAN सेवाएं\n" +
                "✅ गुमास्ता, फूड लाइसेंस एवं MSME रजिस्ट्रेशन\n" +
                "✅ कस्टम वेबसाइट एवं सॉफ्टवेयर डेवलपमेंट\n\n" +
                "🌐 *वेबसाइट:* https://digiaves.in\n" +
                "📞 *संपर्क:* +91 8823882888 / 6296408605\n\n" +
                "आपको किस सेवा की आवश्यकता है? कृपया यहाँ मैसेज करें।"
              );
            }
          }
        }
        return res.status(200).send("EVENT_RECEIVED");
      } catch (error) {
        console.error("Webhook Error:", error);
        return res.status(500).send("Internal Server Error");
      }
    }
    return res.status(404).send("Not Found");
  }
}

// मुख्य वेलकम मेनू (DIGI AVES Group of Services)
async function sendWelcomeMenu(to) {
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: to,
    type: "interactive",
    interactive: {
      type: "list",
      header: {
        type: "text",
        text: "Welcome to DIGI AVES Group of Services"
      },
      body: {
        text: "नमस्ते! 🙏 *DIGI AVES Group of Services* में आपका हार्दिक स्वागत है।\n\n*Mission • Resilience • Reward*\n\nकृपया नीचे दी गई हमारी 3 प्रमुख सेवाओं में से अपनी आवश्यकता चुनें:"
      },
      footer: {
        text: "DIGI AVES • Mhow, Indore (M.P.)"
      },
      action: {
        button: "सेवाएं चुनें (Services)",
        sections: [
          {
            title: "Our Core Ventures",
            rows: [
              {
                id: "service_cafe",
                title: "Swastha Pyala Cafe",
                description: "Swastha Pyala - A Venture of DIGI AVES"
              },
              {
                id: "service_realestate",
                title: "DIGI AVES Real Estate",
                description: "DIGI AVES Real Estate Services"
              },
              {
                id: "service_digital",
                title: "DIGI AVES Digital",
                description: "DIGI AVES Digital Services"
              }
            ]
          }
        ]
      }
    }
  };
  await callWhatsAppAPI(payload);
}

// swasthapyala.in से लाइव मेन्यू खींचकर भेजने का फंक्शन
async function sendSwasthaPyalaLiveMenu(to) {
  let menuSummary = "";

  try {
    // सीधे swasthapyala.in के menu-data.js से लाइव डेटा फेच करें
    const res = await fetch("https://www.swasthapyala.in/menu-data.js");
    if (res.ok) {
      const jsContent = await res.text();
      // menu-data.js से आइटम के नाम और कीमत निकालने के लिए पार्सिंग
      const itemMatches = [...jsContent.matchAll(/name:\s*["']([^"']+)["'][\s\S]*?price:\s*(\d+)/g)];
      if (itemMatches.length > 0) {
        const topItems = itemMatches.slice(0, 12).map(m => `• ${m[1]} — ₹${m[2]}`).join("\n");
        menuSummary = `\n📋 *हमारा स्पेशल मेन्यू (झलक):*\n${topItems}\n_(पूरा मेन्यू देखने के लिए नीचे बटन दबाएं)_\n`;
      }
    }
  } catch (e) {
    console.error("Menu fetch fallback:", e);
  }

  // कस्टमर को Swastha Pyala की जानकारी + लाइव मेन्यू + डायरेक्ट ऑर्डर बटन (swasthapyala.in) भेजें
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: to,
    type: "interactive",
    interactive: {
      type: "cta_url",
      header: {
        type: "text",
        text: "Swastha Pyala - A Venture of DIGI AVES"
      },
      body: {
        text:
          "🌿 *Swastha Pyala Cafe & Restaurant* में आपका स्वागत है!\n" +
          "शुद्ध, सेहतमंद, मिलेट्स और बिना रिफाइंड शुगर के आयुर्वेदिक स्वाद।\n" +
          menuSummary +
          "\n📍 *पता:* रुद्राक्ष वर्मा कॉम्प्लेक्स, राऊ-मंडलेश्वर रोड (SH-1), गवली पलासिया, महू\n" +
          "🌐 *वेबसाइट:* www.swasthapyala.in\n\n" +
          "👇 *सीधा ऑनलाइन ऑर्डर करने या पूरा मेन्यू देखने के लिए नीचे क्लिक करें:*"
      },
      footer: {
        text: "Swastha Pyala • Powered by DIGI AVES"
      },
      action: {
        name: "cta_url",
        parameters: {
          display_text: "मेन्यू देखें एवं ऑर्डर करें",
          url: "https://www.swasthapyala.in/order.html"
        }
      }
    }
  };

  await callWhatsAppAPI(payload);
}

async function sendTextMessage(to, text) {
  await callWhatsAppAPI({
    messaging_product: "whatsapp",
    to: to,
    type: "text",
    text: { body: text }
  });
}

async function callWhatsAppAPI(payload) {
  const url = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${WHATSAPP_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    console.error("WhatsApp API Error:", await response.json());
  }
}
