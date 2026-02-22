const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// Initialize WhatsApp Client with local session saving
// This allows the server to reboot without requiring the Owner to scan the QR code every time
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

// Generate and print QR Code for authentication
client.on('qr', (qr) => {
    console.log('\n======================================================');
    console.log('🤖 OPENCLAW: Scan this QR code in your WhatsApp app to log in');
    console.log('======================================================\n');
    qrcode.generate(qr, { small: true });
});

// Confirm authentication and readiness
client.on('ready', () => {
    console.log('[OpenClaw] WhatsApp Client is READY! 🚀 Listening for orders...');
});

// Disconnect fallback
client.on('disconnected', (reason) => {
    console.log('[OpenClaw] WhatsApp Client was disconnected:', reason);
});

// Listener: Incoming WhatsApp messages -> Forward to Django AI Agent
client.on('message', async (msg) => {
    // Ignore status updates or group messages to keep order logic clean
    if (msg.isStatus || (msg.author && msg.from.includes('@g.us'))) return;

    try {
        console.log(`[OpenClaw] Received message from ${msg.from}: ${msg.body}`);

        // Forward to the Django AI endpoint
        const djangoEndpoint = process.env.DJANGO_AI_URL || 'http://localhost:8000/api/ai/whatsapp-openclaw/';

        const response = await axios.post(djangoEndpoint, {
            message: msg.body,
            from: msg.from // Passes the '+91...' generic number or '91...@c.us' tag so Django can identify the session owner
        }, {
            headers: {
                'Content-Type': 'application/json'
            }
        });

        // The Django view should return the AI's translation/response snippet
        const reply = response.data.reply;
        if (reply) {
            client.sendMessage(msg.from, reply);
            console.log(`[OpenClaw] Replied to ${msg.from}`);
        }

    } catch (error) {
        if (error.response) {
            console.error('[OpenClaw] Django returned an error:', error.response.status, error.response.data);
        } else {
            console.error('[OpenClaw] Failed to forward message to Django:', error.message);
        }
        // Optional fallback to customer
        // client.sendMessage(msg.from, "Our systems are busy. Try again shortly!");
    }
});

// API Endpoint: Django -> Send Message to Customer (Order Status Updates/Kitchen prints, etc.)
app.post('/api/send-message', async (req, res) => {
    const { to_number, message } = req.body;

    if (!to_number || !message) {
        return res.status(400).json({ error: "Missing 'to_number' or 'message' in request body." });
    }

    try {
        // Format the ID for whatsapp-web.js (Strips '+' and appends '@c.us' ID standard)
        // Example to_number: "+919876543210" -> "919876543210@c.us"
        const formattedNumber = to_number.replace('+', '') + '@c.us';

        await client.sendMessage(formattedNumber, message);
        console.log(`[OpenClaw] Delivery Alert dispatched to ${formattedNumber}`);
        return res.status(200).json({ success: true, message: "WhatsApp message dispatched." });

    } catch (error) {
        console.error('[OpenClaw] Failed to send automated message:', error.message);
        return res.status(500).json({ error: "Failed to send WhatsApp message via Client." });
    }
});

// Start the WhatsApp Client and Web Server
client.initialize();

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`[OpenClaw] WhatsApp Microservice listening on port ${PORT}`);
});
