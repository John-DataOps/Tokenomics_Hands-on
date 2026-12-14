# TripSpark Travel Booking

A MakeMyTrip-inspired travel booking demo built with Next.js, LangGraph, Groq, and a small retrieval-augmented policy knowledge base.

## Features

- Responsive flight search interface inspired by modern travel agencies
- LangGraph agent pipeline: retrieve travel policy context, then generate a recommendation
- RAG over in-app travel policy documents for baggage, cancellation, payment and passenger guidance
- Groq integration with `llama-3.3-70b-versatile`
- Human-in-the-loop review modal that requires approval or rejection before final output
- No real payment or airline booking is made

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and add a Groq API key:

```bash
GROQ_API_KEY=gsk_your_key_here
```

Without a key, the app uses a safe local fallback recommendation.

3. Start the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Human approval flow

1. Enter or search trip details.
2. The LangGraph agent retrieves relevant policy context and creates a draft.
3. Review the draft, fare estimate, baggage guidance and RAG sources.
4. Approve or reject. Only approval generates a demo booking reference.

## Production build

```bash
npm run build
npm start
```
