const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

router.post('/chat', async (req, res) => {
    try {
        const { message, history } = req.body;
        // History format expectation: [{ role: "user" | "model", parts: "text" }]

        if (!message) {
            return res.status(400).json({ success: false, message: 'Message is required' });
        }

        const model = genAI.getGenerativeModel({ model: "gemini-pro" });

        const chat = model.startChat({
            history: history && history.length > 0 ? history.map(h => ({
                role: h.role,
                parts: [{ text: h.content }] // gemini expects parts: [{text: ""}]
            })) : [
                {
                    role: "user",
                    parts: [{ text: "Act as a strict technical interviewer. I am applying for a Full Stack Developer role. Ask me one question at a time. Start by asking me to introduce myself." }]
                },
                {
                    role: "model",
                    parts: [{ text: "Hello. I am your interviewer today. Please introduce yourself and tell me about your technical background." }]
                }
            ],
        });

        const result = await chat.sendMessage(message);
        const response = await result.response;
        const text = response.text();

        res.json({ success: true, reply: text });

    } catch (error) {
        console.error('Interview Chat Error:', error);
        res.status(500).json({ success: false, message: 'Chat failed', error: error.message });
    }
});

module.exports = router;
