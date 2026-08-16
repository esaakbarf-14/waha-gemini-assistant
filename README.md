# 🤖 WAHA Gemini Assistant

An AI-powered WhatsApp assistant built with **Node.js, Express, WAHA, and Google Gemini API**.

This project connects WhatsApp with Google's Gemini AI to automatically process incoming messages, generate intelligent responses, and send the responses back to the user through WhatsApp.

## ✨ Features

* 🤖 **AI-Powered Conversations**
  Generate natural responses using Google Gemini API.

* 💬 **WhatsApp Integration**
  Connect WhatsApp through WAHA and process incoming messages automatically.

* 🔄 **Webhook-Based Messaging**
  Receive WhatsApp events through an Express webhook and process them in real time.

* ⚡ **Automated Responses**
  Incoming messages are processed by Gemini and the generated response is automatically sent back to WhatsApp.

* 🔐 **Environment-Based Configuration**
  API keys and sensitive configuration are managed through environment variables.

* 🧠 **Context-Aware Assistant**
  The assistant is configured to respond naturally based on the user's message and conversation context.

## 🛠️ Tech Stack

* **Node.js**
* **Express.js**
* **WAHA (WhatsApp HTTP API)**
* **Google Gemini API**
* **JavaScript**
* **REST API**
* **Webhooks**
* **dotenv**

## 🔄 Architecture

```text
┌──────────────┐
│   WhatsApp   │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│     WAHA     │
│ WhatsApp API │
└──────┬───────┘
       │
       │ Webhook
       ▼
┌──────────────┐
│   Express    │
│    Server    │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ Google Gemini│
│     API      │
└──────┬───────┘
       │
       │ AI Response
       ▼
┌──────────────┐
│     WAHA     │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   WhatsApp   │
└──────────────┘
```

## 💡 How It Works

When a user sends a message through WhatsApp:

1. WAHA receives the incoming WhatsApp message.
2. WAHA sends the event to the Express webhook.
3. The server validates and processes the message.
4. The message is sent to Google Gemini.
5. Gemini generates an AI response.
6. The response is sent back through WAHA.
7. The user receives the generated response directly in WhatsApp.

## 🔐 Environment Variables

The application uses environment variables to keep API credentials outside the source code.

Example configuration:

```env
WAHA_URL=
WAHA_API_KEY=
WAHA_SESSION=
GEMINI_API_KEY=
PORT=3001
```

Sensitive credentials should never be committed to the repository.

## 🎯 Project Purpose

This project was created as an exploration of **AI integration, WhatsApp automation, API communication, and webhook-based backend architecture**.

It demonstrates how multiple services can be connected to create an automated conversational system:

**WhatsApp → WAHA → Express → Gemini → WAHA → WhatsApp**

## 🚀 Future Improvements

* [ ] Conversation history and memory
* [ ] Multiple WhatsApp sessions
* [ ] Admin dashboard
* [ ] Message logging
* [ ] User-specific conversation context
* [ ] Command handling
* [ ] AI response customization
* [ ] Database integration
* [ ] Rate limiting
* [ ] Improved error handling

## 👨‍💻 Author

**Esa Akbar**

Informatics Engineering Student & Web Developer

Focused on:

**Web Development · Backend Development · Python · JavaScript · AI Integration · Automation · Educational Technology**

### GitHub

[@esaakbarf-14](https://github.com/esaakbarf-14)

---

⭐ **Built with Node.js, WAHA, Express, and Google Gemini API.**
