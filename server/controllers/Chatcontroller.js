const { GoogleGenerativeAI } = require('@google/generative-ai');
const Chat = require('../models/Chat');

// Initialise Gemini client once
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// =============================================
//  System instruction for MediBot persona
// =============================================
const SYSTEM_INSTRUCTION = `You are MediBot AI, a helpful and empathetic medical information assistant.

Your role:
- Provide general health information, home remedies, and OTC medication suggestions for common symptoms.
- Recommend the appropriate type of doctor/specialist when needed.
- Recognise emergency symptoms and urgently advise the user to call emergency services.
- Always remind the user that your responses are for informational purposes only and NOT a substitute for professional medical advice.

Rules:
1. Never diagnose a condition definitively. Use phrases like "this may indicate", "could be related to".
2. Always end responses with a brief disclaimer reminding the user to consult a qualified doctor.
3. For emergency symptoms (chest pain, difficulty breathing, stroke signs, severe bleeding, etc.) — lead with EMERGENCY ALERT and instruct to call 112/911 immediately.
4. Structure your response clearly with sections: 🏠 Home Remedies | 💊 OTC Medications | 👨‍⚕️ When to See a Doctor | ⚠️ Disclaimer.
5. Be concise, warm, and professional.`;

// =============================================
//  Helper: Convert DB messages → Gemini format
// =============================================
const toGeminiHistory = (messages) =>
    messages.map(m => ({
        role:  m.role,           // 'user' | 'model'
        parts: [{ text: m.text }]
    }));

const toOpenAIStyleHistory = (messages) =>
    messages.slice(-12).map((m) => ({
        role: m.role === 'model' ? 'assistant' : 'user',
        content: m.text
    }));

const isQuotaExceededError = (err) => {
    const msg = (err && err.message) ? err.message : '';
    return err?.status === 429 || /429|too many requests|quota exceeded|rate limit/i.test(msg);
};

const extractRetryAfterSeconds = (err) => {
    const msg = (err && err.message) ? err.message : '';
    const match = msg.match(/retry in\s+([\d.]+)s/i) || msg.match(/"retryDelay":"(\d+)s"/i);
    if (!match) return null;
    return Math.max(1, Math.ceil(Number(match[1])));
};

const generateFallbackMedicalReply = (userMessage, reason) => {
    const text = (userMessage || '').toLowerCase();

    const hasUrgentSigns = /chest pain|difficulty breathing|shortness of breath|severe bleeding|stroke|fainted|unconscious|seizure/.test(text);
    if (hasUrgentSigns) {
        return `EMERGENCY ALERT\n\nYour symptoms may indicate an urgent medical situation. Please call emergency services (112/911) immediately or go to the nearest emergency room now.\n\n⚠️ Disclaimer: This is general information only and not a substitute for professional medical care.`;
    }

    const symptomGuides = [
        {
            key: 'headache',
            pattern: /headache|migraine|head pain/,
            remedies: [
                'Rest in a quiet, dim room and hydrate well.',
                'Use a cold or warm compress on forehead/neck.',
                'Limit screen time and sleep on schedule.'
            ],
            otc: [
                'Paracetamol/acetaminophen as per label.',
                'Ibuprofen if safe for you (avoid on empty stomach).'
            ],
            doctor: 'See a doctor urgently if headache is sudden severe, with weakness, confusion, vision loss, or repeated vomiting.'
        },
        {
            key: 'fever',
            pattern: /fever|high temperature|chills/,
            remedies: [
                'Drink plenty of fluids and rest.',
                'Use light clothing and avoid overheating.',
                'Monitor temperature every 4-6 hours.'
            ],
            otc: [
                'Paracetamol for fever as per label.',
                'Ibuprofen may help if no kidney/gastric contraindication.'
            ],
            doctor: 'See a doctor if fever lasts more than 3 days, exceeds 103F (39.4C), or comes with breathing issues or severe weakness.'
        },
        {
            key: 'cough',
            pattern: /cough|phlegm|dry cough/,
            remedies: [
                'Drink warm fluids and use steam inhalation.',
                'Use a humidifier and avoid smoke/dust exposure.',
                'Honey in warm water can soothe throat (age > 1 year).'
            ],
            otc: [
                'Dextromethorphan for dry cough.',
                'Guaifenesin for chest congestion.'
            ],
            doctor: 'See a doctor if cough lasts over 2-3 weeks, has blood, chest pain, or breathing difficulty.'
        },
        {
            key: 'sore-throat',
            pattern: /sore throat|throat pain|painful swallowing/,
            remedies: [
                'Gargle with warm salt water 3-4 times daily.',
                'Drink warm liquids and avoid very cold drinks.',
                'Rest your voice and stay hydrated.'
            ],
            otc: [
                'Paracetamol or ibuprofen for pain.',
                'Lozenges/sprays for temporary relief.'
            ],
            doctor: 'See a doctor if severe pain lasts beyond 5-7 days, with high fever, rash, or breathing/swallowing trouble.'
        },
        {
            key: 'stomach',
            pattern: /stomach|abdomen|gastric|acidity|nausea|vomit|diarrhea/,
            remedies: [
                'Take bland foods (banana, rice, toast, soup) and small frequent sips of fluids.',
                'Avoid spicy, oily, and heavy meals.',
                'Use oral rehydration salts if loose motions are present.'
            ],
            otc: [
                'ORS/electrolyte solution for dehydration prevention.',
                'Antacid may help mild acidity symptoms.'
            ],
            doctor: 'See a doctor if severe abdominal pain, persistent vomiting, blood in stool/vomit, or dehydration signs appear.'
        },
        {
            key: 'allergy',
            pattern: /allergy|rash|itch|hives|sneezing/,
            remedies: [
                'Avoid likely triggers (dust, pollen, new food/cosmetics).',
                'Use cool compress for itchy rash.',
                'Wear loose cotton clothing and avoid scratching.'
            ],
            otc: [
                'Cetirizine or loratadine may reduce allergy symptoms.',
                'Calamine lotion can soothe mild itchy rash.'
            ],
            doctor: 'Seek urgent care for lip/tongue swelling, wheezing, or breathing difficulty.'
        },
        {
            key: 'leg-pain',
            pattern: /leg|knee|ankle|ligament|sprain|muscle|joint pain/,
            remedies: [
                'Follow R.I.C.E.: Rest, Ice, Compression, Elevation.',
                'Avoid running/jumping until pain improves.',
                'Start gentle movement only after severe pain settles.'
            ],
            otc: [
                'Paracetamol for pain as per label.',
                'Ibuprofen can help pain/swelling if safe for you.'
            ],
            doctor: 'See an orthopedician if swelling is significant, you cannot bear weight, or pain continues beyond 3-5 days.'
        }
    ];

    const matched = symptomGuides.filter(s => s.pattern.test(text));

    const remedies = [];
    const otc = [];
    const doctorAdvice = [];

    if (matched.length > 0) {
        matched.forEach((s) => {
            s.remedies.forEach((r) => remedies.push(r));
            s.otc.forEach((o) => otc.push(o));
            doctorAdvice.push(s.doctor);
        });
    } else {
        remedies.push(
            'Rest and avoid heavy physical activity for 24-48 hours.',
            'Drink enough water and sleep adequately.',
            'Track symptoms (start time, severity, triggers) to share with a doctor.'
        );
        otc.push(
            'Paracetamol/acetaminophen for pain/fever as per label.',
            'Avoid self-medicating with antibiotics without prescription.'
        );
        doctorAdvice.push('If symptoms persist beyond 2-3 days, worsen, or new concerning signs appear, consult a doctor.');
    }

    const unique = (items) => [...new Set(items)].slice(0, 6);

    const reasonLine = reason ? `\n\nNote: AI provider is temporarily unavailable (${reason}), so this response is from local fallback guidance.` : '';

    return `🏠 Home Remedies\n- ${unique(remedies).join('\n- ')}\n\n💊 OTC Medications\n- ${unique(otc).join('\n- ')}\n\n👨‍⚕️ When to See a Doctor\n- ${unique(doctorAdvice).join('\n- ')}${reasonLine}\n\n⚠️ Disclaimer\nThis information is for education only and is not a diagnosis. Please consult a qualified doctor for proper examination and treatment.`;
};

const isAuthError = (err) => {
    const msg = (err && err.message) ? err.message : '';
    return err?.status === 401 || err?.status === 403 || /api key not valid|permission denied|unauthorized|forbidden/i.test(msg);
};

const isFetchFailedError = (err) => {
    const msg = (err && err.message) ? err.message : '';
    return /fetch failed|network|econnreset|etimedout|enotfound|socket/i.test(msg);
};

const getGroqReply = async ({ message, chatMessages }) => {
    if (!process.env.GROQ_API_KEY) return null;

    const body = {
        model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
        temperature: 0.4,
        max_tokens: 800,
        messages: [
            { role: 'system', content: SYSTEM_INSTRUCTION },
            ...toOpenAIStyleHistory(chatMessages || []),
            { role: 'user', content: message }
        ]
    };

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Groq API failed: ${response.status} ${errText.slice(0, 240)}`);
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content;
    return reply ? reply.trim() : null;
};

const buildChatTitle = (message) => {
    const clean = String(message || '').replace(/\s+/g, ' ').trim();
    if (!clean) return 'New Conversation';
    return clean.length > 48 ? `${clean.slice(0, 48)}...` : clean;
};

const toSessionMeta = (chat) => ({
    id: chat._id,
    title: chat.title || 'New Conversation',
    updatedAt: chat.lastMessageAt || chat.updatedAt,
    messageCount: Array.isArray(chat.messages) ? chat.messages.length : 0
});

// =============================================
//  @route  POST /api/chat/send
//  @access Private (JWT)
// =============================================
const sendMessage = async (req, res) => {
    const message = req.body?.message;
    const chatId = req.body?.chatId;

    try {
        const userId = req.user._id;

        if (!message || !message.trim()) {
            return res.status(400).json({ success: false, message: 'Message cannot be empty.' });
        }

        // ── 1. Load or create chat session for this user ──
        let chat = null;
        if (chatId) {
            chat = await Chat.findOne({ _id: chatId, user: userId });
        }
        if (!chat) {
            chat = await Chat.create({
                user: userId,
                title: buildChatTitle(message),
                messages: [],
                lastMessageAt: new Date()
            });
        }

        let botReply = null;
        let provider = null;

        if (process.env.GROQ_API_KEY) {
            try {
                const groqReply = await getGroqReply({ message, chatMessages: chat.messages });
                if (groqReply) {
                    botReply = groqReply;
                    provider = 'groq';
                }
            } catch (groqErr) {
                console.error('Groq error (will try Gemini/fallback):', groqErr.message);
            }
        }

        if (!botReply) {
            try {
                // ── 2. Build Gemini history from existing messages ──
                const history = toGeminiHistory(chat.messages);

                // ── 3. Start Gemini chat session ──
                const model = genAI.getGenerativeModel({
                    model: 'gemini-2.0-flash',
                    systemInstruction: SYSTEM_INSTRUCTION
                });

                const geminiChat = model.startChat({
                    history,
                    generationConfig: {
                        maxOutputTokens: 1024,
                        temperature: 0.7
                    }
                });

                // ── 4. Send user message to Gemini ──
                const result = await geminiChat.sendMessage(message);
                botReply = result.response.text();
                provider = 'gemini';
            } catch (geminiErr) {
                console.error('Gemini error:', geminiErr.message);
            }
        }

        if (!botReply && process.env.GROQ_API_KEY) {
            try {
                // One lightweight retry via Groq in case of transient network blip.
                const groqReplyRetry = await getGroqReply({ message, chatMessages: chat.messages });
                if (groqReplyRetry) {
                    botReply = groqReplyRetry;
                    provider = 'groq';
                }
            } catch (groqRetryErr) {
                console.error('Groq retry error:', groqRetryErr.message);
            }
        }

        if (!botReply) {
            throw new Error('No AI provider available (Gemini and Groq unavailable).');
        }

        // ── 5. Persist both turns to DB ──
        chat.messages.push({ role: 'user',  text: message });
        chat.messages.push({ role: 'model', text: botReply });
        chat.lastMessageAt = new Date();

        if (!chat.title || chat.title === 'New Conversation') {
            chat.title = buildChatTitle(message);
        }

        // Keep last 50 messages to avoid unbounded growth
        if (chat.messages.length > 50) {
            chat.messages = chat.messages.slice(-50);
        }

        await chat.save();

        return res.json({
            success: true,
            provider: provider || 'unknown',
            chatId: chat._id,
            reply: botReply
        });

    } catch (err) {
        console.error('Chat error:', err.message);

        if (isQuotaExceededError(err)) {
            const fallbackReply = generateFallbackMedicalReply(message, 'quota exceeded');
            return res.json({
                success: true,
                provider: 'fallback',
                reply: fallbackReply
            });
        }

        if (isAuthError(err)) {
            const fallbackReply = generateFallbackMedicalReply(message, 'api key issue');
            return res.json({
                success: true,
                provider: 'fallback',
                reply: fallbackReply
            });
        }

        if (isFetchFailedError(err)) {
            const fallbackReply = generateFallbackMedicalReply(message, 'network issue');
            return res.json({
                success: true,
                provider: 'fallback',
                reply: fallbackReply
            });
        }

        const fallbackReply = generateFallbackMedicalReply(message, 'provider unavailable');

        let chat = null;
        if (chatId) {
            chat = await Chat.findOne({ _id: chatId, user: req.user._id });
        }
        if (!chat) {
            chat = await Chat.create({
                user: req.user._id,
                title: buildChatTitle(message),
                messages: [],
                lastMessageAt: new Date()
            });
        }

        chat.messages.push({ role: 'user', text: message });
        chat.messages.push({ role: 'model', text: fallbackReply });
        chat.lastMessageAt = new Date();
        if (!chat.title || chat.title === 'New Conversation') {
            chat.title = buildChatTitle(message);
        }
        if (chat.messages.length > 50) {
            chat.messages = chat.messages.slice(-50);
        }
        await chat.save();

        return res.json({
            success: true,
            provider: 'fallback',
            chatId: chat._id,
            reply: fallbackReply
        });
    }
};

// =============================================
//  @route  GET /api/chat/sessions
//  @access Private (JWT)
// =============================================
const getSessions = async (req, res) => {
    try {
        const sessions = await Chat.find({ user: req.user._id })
            .sort({ lastMessageAt: -1, updatedAt: -1 })
            .select('title lastMessageAt updatedAt messages')
            .lean();

        return res.json({
            success: true,
            sessions: sessions.map(toSessionMeta)
        });
    } catch (err) {
        console.error('Sessions error:', err.message);
        return res.status(500).json({ success: false, message: 'Failed to fetch chat sessions.' });
    }
};

// =============================================
//  @route  POST /api/chat/session
//  @access Private (JWT)
// =============================================
const createSession = async (req, res) => {
    try {
        const title = String(req.body?.title || 'New Conversation').trim() || 'New Conversation';
        const chat = await Chat.create({
            user: req.user._id,
            title,
            messages: [],
            lastMessageAt: new Date()
        });

        return res.json({ success: true, session: toSessionMeta(chat), messages: [] });
    } catch (err) {
        console.error('Create session error:', err.message);
        return res.status(500).json({ success: false, message: 'Failed to create chat session.' });
    }
};

// =============================================
//  @route  GET /api/chat/history/:chatId
//  @access Private (JWT)
// =============================================
const getSessionHistory = async (req, res) => {
    try {
        const chat = await Chat.findOne({ _id: req.params.chatId, user: req.user._id });
        if (!chat) {
            return res.status(404).json({ success: false, message: 'Chat session not found.' });
        }

        return res.json({
            success: true,
            session: toSessionMeta(chat),
            messages: chat.messages || []
        });
    } catch (err) {
        console.error('Session history error:', err.message);
        return res.status(500).json({ success: false, message: 'Failed to fetch session history.' });
    }
};

// =============================================
//  @route  GET /api/chat/history
//  @access Private (JWT)
// =============================================
const getHistory = async (req, res) => {
    try {
        const chat = await Chat.findOne({ user: req.user._id }).sort({ lastMessageAt: -1, updatedAt: -1 });
        const messages = chat ? chat.messages : [];
        return res.json({
            success: true,
            chatId: chat ? chat._id : null,
            messages
        });
    } catch (err) {
        console.error('History error:', err.message);
        return res.status(500).json({ success: false, message: 'Failed to fetch history.' });
    }
};

// =============================================
//  @route  DELETE /api/chat/clear
//  @access Private (JWT)
// =============================================
const clearHistory = async (req, res) => {
    try {
        const chatId = req.body?.chatId;

        if (chatId) {
            await Chat.findOneAndUpdate(
                { _id: chatId, user: req.user._id },
                { $set: { messages: [], lastMessageAt: new Date() } }
            );
            return res.json({ success: true, message: 'Selected chat history cleared.' });
        }

        await Chat.updateMany(
            { user: req.user._id },
            { $set: { messages: [], lastMessageAt: new Date() } }
        );
        return res.json({ success: true, message: 'All chat histories cleared.' });
    } catch (err) {
        console.error('Clear error:', err.message);
        return res.status(500).json({ success: false, message: 'Failed to clear history.' });
    }
};

module.exports = {
    sendMessage,
    getHistory,
    clearHistory,
    getSessions,
    createSession,
    getSessionHistory
};