// api/webhook.js (For digiaves.in + swasthapyala.in + DigiAves Group CRMS)
const VERIFY_TOKEN = "digiaves_secure_token_2026";
const WHATSAPP_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;

// नए CRMS वेरिएबल्स (Environment Variables में सेट करें)
const CRMS_WEBHOOK_URL = process.env.CRMS_WEBHOOK_URL || "";
const DGA_WEBHOOK_SECRET = process.env.DGA_WEBHOOK_SECRET || "";

// Meta में अप्रूव किए गए टेम्पलेट का नाम और हेडर इमेज URL
const DEFAULT_TEMPLATE_NAME = "call_followup_digiaves";
const TEMPLATE_HEADER_IMAGE_URL = "https://digiaves.in/wp-content/uploads/2026/03/digiaves-logo.png";

const processedMessageIds = new Set();

export default async function handler(req, res) {
  // CORS Headers (वेबसाइट फ़ॉर्म से सीधा POST आने के लिए)
  const origin = req.headers.origin || "https://digiaves.in";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-dga-webhook-secret");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  // 1A. Call-to-WhatsApp Auto Follow-up (With Image Header Support)
  if (req.method === "GET" && req.query.call_from) {
    const secret = req.query.secret;
    if (secret !== VERIFY_TOKEN) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    let rawPhone = String(req.query.call_from).replace(/\D/g, "");
    if (rawPhone.length === 10) {
      rawPhone = "91" + rawPhone;
    }

    if (rawPhone.length < 11) {
      return res.status(400).json({ error: "Invalid phone number" });
    }

    const templateName = req.query.template || DEFAULT_TEMPLATE_NAME;
    const headerImg = req.query.img || TEMPLATE_HEADER_IMAGE_URL;
    const languagesToTry = req.query.lang
      ? [req.query.lang]
      : ["en_US", "en", "en_GB", "hi"];

    let lastResponse = null;
    let matchedLang = null;

    for (const langCode of languagesToTry) {
      const apiResult = await sendCallFollowupTemplate(rawPhone, templateName, langCode, headerImg);
      lastResponse = apiResult;
      if (apiResult?.messages) {
        matchedLang = langCode;
        break;
      }
      if (apiResult?.error?.code !== 132001) {
        break;
      }
    }

    // कॉल फ़ॉलो-अप को भी CRMS में लीड के रूप में भेजें
    await forwardLeadToCRMS({
      phone: rawPhone.slice(-10),
      name: "Missed/Direct Call",
      vertical: "general",
      requirement: `Auto Call Follow-up (${templateName})`,
      source: "call_followup",
      page_url: "https://digiaves.in"
    });

    return res.status(200).json({
      to: rawPhone,
      template_used: templateName,
      matched_language: matchedLang,
      meta_response: lastResponse
    });
  }

  // 1B. Meta Webhook Verification (GET Request)
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Forbidden");
  }

  // 2. POST Requests (Website Lead Form OR Meta WhatsApp Messages)
  if (req.method === "POST") {
    const body = req.body || {};

    // 2A. Website Form Lead Submission (digiaves.in -> CRMS)
    if (body.source === "digiaves.in" || body.lead_type === "website_form" || (!body.object && (body.phone || body.email || body.name))) {
      try {
        const leadPayload = {
          name: String(body.name || "").trim(),
          phone: String(body.phone || body.mobile || "").replace(/\D/g, "").slice(-10),
          email: String(body.email || "").trim().toLowerCase(),
          address: String(body.address || body.city || "").trim(),
          vertical: String(body.vertical || "general").trim(),
          requirement: String(body.requirement || body.message || "").trim(),
          page_url: String(body.page_url || "").trim(),
          utm_source: String(body.utm_source || "").trim(),
          utm_campaign: String(body.utm_campaign || "").trim(),
          source: String(body.source || "digiaves.in").trim()
        };

        if (!leadPayload.name && !leadPayload.phone && !leadPayload.email) {
          return res.status(400).json({ ok: false, error: "MISSING_LEAD_CONTACT" });
        }

        const forwarded = await forwardLeadToCRMS(leadPayload);
        return res.status(200).json({ ok: true, forwarded, lead: leadPayload });
      } catch (err) {
        console.error("Website Lead Error:", err);
        return res.status(500).json({ ok: false, error: err.message });
      }
    }

    // 2B. Incoming WhatsApp Messages (Meta Webhook)
    if (body.object === "whatsapp_business_account") {
      try {
        const value = body.entry?.[0]?.changes?.[0]?.value;
        const message = value?.messages?.[0];
        if (!message) {
          return res.status(200).send("NO_NEW_MESSAGE");
        }

        const msgId = message.id;
        if (processedMessageIds.has(msgId)) {
          return res.status(200).send("ALREADY_PROCESSED");
        }
        processedMessageIds.add(msgId);
        if (processedMessageIds.size > 500) {
          const firstKey = processedMessageIds.values().next().value;
          processedMessageIds.delete(firstKey);
        }

        const msgTimestamp = Number(message.timestamp) * 1000;
        if (Date.now() - msgTimestamp > 2 * 60 * 1000) {
          return res.status(200).send("STALE_RETRY_IGNORED");
        }

        const from = message.from;
        const msgType = message.type;
        const contactName = value?.contacts?.[0]?.profile?.name || "WhatsApp User";

        if (msgType === "text") {
          const rawText = message.text.body.trim();
          const text = rawText.toLowerCase();

          // WhatsApp इनकमिंग मैसेज को भी CRMS में लीड के रूप में भेजें
          await forwardLeadToCRMS({
            name: contactName,
            phone: String(from).slice(-10),
            vertical: /mhow|plot|land|farm|pithampur|indore|property/.test(text)
              ? "real_estate"
              : /gst|itr|tax|gumasta|fssai|msme|digital/.test(text)
              ? "digital_services"
              : "general",
            requirement: rawText,
            source: "whatsapp_bot",
            page_url: "https://wa.me/" + from
          });

          if (text === "menu" || text === "swastha pyala" || text === "cafe menu") {
            await sendSwasthaPyalaLiveMenu(from);
          } else if (text === "mhow" || text === "महू") {
            await sendMhowInventory(from);
          } else if (
            text.includes("pithampur") ||
            text.includes("mandleshwar") ||
            text.includes("maheshwar") ||
            text.includes("indore") ||
            text.includes("पीथमपुर") ||
            text.includes("मंडलेश्वर") ||
            text.includes("महेश्वर")
          ) {
            await sendOtherLocationMessage(from);
          } else {
            await sendWelcomeMenu(from);
          }
        }

        if (msgType === "interactive") {
          const selectedId =
            message.interactive?.list_reply?.id ||
            message.interactive?.button_reply?.id;

          if (selectedId === "service_cafe") {
            await sendSwasthaPyalaLiveMenu(from);
          } else if (selectedId === "service_realestate") {
            await sendRealEstateLocationMenu(from);
          } else if (selectedId === "loc_mhow") {
            await sendMhowInventory(from);
          } else if (selectedId === "loc_other") {
            await sendOtherLocationMessage(from);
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

        return res.status(200).send("EVENT_RECEIVED");
      } catch (error) {
        console.error("Webhook Error:", error);
        return res.status(200).send("ERROR_HANDLED");
      }
    }
    return res.status(404).send("Not Found");
  }
}

// Helper: CRMS में लीड फ़ॉरवर्ड करने का फ़ंक्शन
async function forwardLeadToCRMS(payload) {
  if (!CRMS_WEBHOOK_URL) return false;
  try {
    const r = await fetch(CRMS_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(DGA_WEBHOOK_SECRET ? { "x-dga-webhook-secret": DGA_WEBHOOK_SECRET } : {})
      },
      body: JSON.stringify(payload)
    });
    return r.ok;
  } catch (e) {
    console.error("CRMS Forward Error:", e.message);
    return false;
  }
}

async function sendCallFollowupTemplate(to, templateName, langCode, headerImgUrl) {
  const payload = {
    messaging_product: "whatsapp",
    to: to,
    type: "template",
    template: {
      name: templateName,
      language: {
        code: langCode
      },
      components: [
        {
          type: "header",
          parameters: [
            {
              type: "image",
              image: {
                link: headerImgUrl
              }
            }
          ]
        }
      ]
    }
  };
  return await callWhatsAppAPI(payload);
}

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
        text: "DIGI AVES Group of Services"
      },
      body: {
        text: "नमस्ते! 🙏 *DIGI AVES Group of Services* में आपका हार्दिक स्वागत है।\n\n*Mission • Resilience • Reward*\n\nकृपया नीचे दी गई हमारी 3 प्रमुख सेवाओं में से अपनी आवश्यकता चुनें:"
      },
      footer: {
        text: "DIGI AVES • Mhow, Indore (M.P.)"
      },
      action: {
        button: "सेवाएं चुनें",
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
                title: "Real Estate Services",
                description: "DIGI AVES Real Estate Services"
              },
              {
                id: "service_digital",
                title: "Digital Services",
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

async function sendRealEstateLocationMenu(to) {
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: to,
    type: "interactive",
    interactive: {
      type: "button",
      header: {
        type: "text",
        text: "DIGI AVES Real Estate"
      },
      body: {
        text: "🏡 *DIGI AVES Real Estate Services*\n\nमहू, इंदौर, पीथमपुर, उज्जैन, खंडवा, खरगोन और धार में विश्वसनीय प्रॉपर्टी सलाहकार।\n\nकृपया अपनी पसंदीदा लोकेशन चुनें:"
      },
      footer: {
        text: "DIGI AVES • Mhow, Indore (M.P.)"
      },
      action: {
        buttons: [
          {
            type: "reply",
            reply: {
              id: "loc_mhow",
              title: "Mhow Properties"
            }
          },
          {
            type: "reply",
            reply: {
              id: "loc_other",
              title: "Other Locations"
            }
          }
        ]
      }
    }
  };
  await callWhatsAppAPI(payload);
}

async function sendMhowInventory(to) {
  const inventoryText =
    "🏡 *DIGI AVES Real Estate — Mhow Available Inventory*\n\n" +
    "1️⃣ *Rukmani Vihar:* 14,000 sq ft @ ₹1,150/sq ft\n" +
    "2️⃣ *Defence Enclave:* 15,000 sq ft @ ₹1,200/sq ft (7,500 sq ft each)\n" +
    "3️⃣ *Main Road Signal Vihar:* 5,000 sq ft @ ₹4,500/sq ft\n" +
    "4️⃣ *Berchha Road Raya Estate:* 7,500 sq ft × 2 @ ₹950/sq ft\n" +
    "5️⃣ *Berchha Road:* 5,000 sq ft @ ₹1,200/sq ft\n" +
    "6️⃣ *Sumeru Hills:* 4,800 sq ft @ ₹2,300/sq ft\n" +
    "7️⃣ *Berchha Square:* 4,000 sq ft @ ₹2,700/sq ft\n" +
    "8️⃣ *Gated Township Anvaya Valley:* 2400 / 3000 / 4000 sq ft @ ₹3,500/sq ft\n" +
    "9️⃣ *Rau-Mandleshwar Highway Road Touch:* 10,000 sq ft @ ₹1,500/sq ft\n" +
    "🔟 *Patalpani Road Touch:* 15,000 sq ft @ ₹1,100/sq ft\n" +
    "1️⃣1️⃣ *Patalpani Raya Farms:* 4,500 sq ft @ ₹900/sq ft\n" +
    "1️⃣2️⃣ *Berchha Road (Near Rudra Valley):* 42,000 sq ft (6,000 sq ft @ ₹600/sq ft)\n" +
    "1️⃣3️⃣ *Near Berchha Resort:* 32,000 sq ft (6,000 sq ft each @ ₹800/sq ft)\n" +
    "1️⃣4️⃣ *Raya Resort:* 3,600 sq ft @ ₹1,250/sq ft\n" +
    "1️⃣5️⃣ *Silver Colony:* 5,000 / 3,000 sq ft @ ₹1,250/sq ft\n" +
    "1️⃣6️⃣ *Rukmani Vihar:* 10,000 sq ft @ ₹1,400/sq ft\n" +
    "1️⃣7️⃣ *Rukmani Vihar:* 4,000 sq ft @ ₹1,400/sq ft\n\n" +
    "📞 *साइट विजिट एवं अधिक जानकारी के लिए संपर्क करें:*\n" +
    "+91 8823882888 / +91 6296408605\n" +
    "🌐 *वेबसाइट:* https://digiaves.in";

  await sendTextMessage(to, inventoryText);
}

async function sendOtherLocationMessage(to) {
  const otherText =
    "📍 *DIGI AVES Real Estate — Pithampur, Mandleshwar, Maheshwar & Indore*\n\n" +
    "पीथमपुर, मांडलेश्वर, महेश्वर एवं अन्य लोकेशन की ताज़ा प्रॉपर्टी इन्वेंटरी, रेट और साइट विजिट के लिए कृपया सीधे हमारे नंबर पर संपर्क करें:\n\n" +
    "📞 *कॉल / व्हाट्सएप:* +91 8823882888 / +91 6296408605\n" +
    "🌐 *वेबसाइट:* https://digiaves.in";

  await sendTextMessage(to, otherText);
}

async function sendSwasthaPyalaLiveMenu(to) {
  let menuSummary = "";

  try {
    const res = await fetch("https://www.swasthapyala.in/menu-data.js");
    if (res.ok) {
      const jsContent = await res.text();
      const itemMatches = [...jsContent.matchAll(/name:\s*["']([^"']+)["'][\s\S]*?price:\s*(\d+)/g)];
      if (itemMatches.length > 0) {
        const topItems = itemMatches.slice(0, 8).map(m => `• ${m[1]} — ₹${m[2]}`).join("\n");
        menuSummary = `\n📋 *हमारा स्पेशल मेन्यू:*\n${topItems}\n`;
      }
    }
  } catch (e) {
    console.error("Menu fetch fallback:", e);
  }

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: to,
    type: "interactive",
    interactive: {
      type: "cta_url",
      header: {
        type: "text",
        text: "Swastha Pyala Cafe"
      },
      body: {
        text:
          "🌿 *Swastha Pyala Cafe & Restaurant* में आपका स्वागत है!\n" +
          "शुद्ध, सेहतमंद, मिलेट्स और बिना रिफाइंड शुगर के आयुर्वेदिक स्वाद।\n" +
          menuSummary +
          "\n📍 *पता:* रुद्राक्ष वर्मा कॉम्प्लेक्स, राऊ-मंडलेश्वर रोड, गवली पलासिया, महू\n" +
          "🌐 *वेबसाइट:* www.swasthapyala.in\n\n" +
          "👇 *पूरा मेन्यू देखने और ऑनलाइन ऑर्डर करने के लिए नीचे क्लिक करें:*"
      },
      footer: {
        text: "Swastha Pyala • Powered by DIGI AVES"
      },
      action: {
        name: "cta_url",
        parameters: {
          display_text: "Order Online",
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
  const data = await response.json();
  if (!response.ok) {
    console.error("WhatsApp API Error:", data);
  }
  return data;
}
