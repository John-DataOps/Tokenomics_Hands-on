"use client";

import { useState } from "react";
import { ArrowLeftRight, BriefcaseBusiness, Building2, CalendarDays, ChevronDown, CircleUserRound, Hotel, MapPin, MessageSquareText, Plane, Search, Send, TrainFront, Umbrella, X } from "lucide-react";

type Draft = {
  summary: string;
  recommendation: string;
  fareEstimate: string;
  baggageNote: string;
  sources: string[];
};

const flights = [
  { airline: "Air India", code: "AI 865", depart: "06:20", arrive: "08:35", duration: "2h 15m", stops: "Non stop", price: "₹6,899", badge: "Cheapest" },
  { airline: "IndiGo", code: "6E 204", depart: "09:10", arrive: "11:30", duration: "2h 20m", stops: "Non stop", price: "₹7,420", badge: "Recommended" },
  { airline: "Vistara", code: "UK 837", depart: "17:45", arrive: "20:15", duration: "2h 30m", stops: "Non stop", price: "₹8,760", badge: "Premium" },
];

export default function Home() {
  const [tripType, setTripType] = useState("one-way");
  const [from, setFrom] = useState("New Delhi");
  const [to, setTo] = useState("Mumbai");
  const [departDate, setDepartDate] = useState("2026-12-18");
  const [returnDate, setReturnDate] = useState("2026-12-22");
  const [travellers, setTravellers] = useState(1);
  const [cabin, setCabin] = useState("Economy");
  const [prompt, setPrompt] = useState("");
  const [review, setReview] = useState<{ reviewId: string; draft: Draft } | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [approved, setApproved] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(true);

  async function generateDraft(extraPrompt = prompt) {
    setLoading(true);
    setApproved(null);
    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripType, from, to, departDate, returnDate: tripType === "round-trip" ? returnDate : undefined, travellers, cabin, prompt: extraPrompt }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setReview({ reviewId: data.reviewId, draft: data.draft });
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to create a recommendation.");
    } finally {
      setLoading(false);
    }
  }

  async function decide(action: "approve" | "reject") {
    if (!review) return;
    setLoading(true);
    const response = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reviewId: review.reviewId }),
    });
    const data = await response.json();
    if (action === "approve") setApproved(data.bookingReference);
    setReview(null);
    setLoading(false);
  }

  return (
    <main>
      <header className="nav">
        <div className="nav-inner">
          <div className="brand"><span className="brand-mark"><Plane size={22} fill="currentColor" /></span><span>trip<span>spark</span></span></div>
          <nav>
            <button className="active"><Building2 size={17} /> My Trips</button>
            <button><BriefcaseBusiness size={17} /> MyBusiness</button>
            <button><CircleUserRound size={17} /> Login or Create Account</button>
          </nav>
        </div>
      </header>

      <section className="hero">
        <div className="hero-backdrop" />
        <div className="search-shell">
          <div className="service-tabs">
            <button className="selected"><Plane size={20} /> Flights</button>
            <button><Hotel size={20} /> Hotels</button>
            <button><Umbrella size={20} /> Holidays</button>
            <button><TrainFront size={20} /> Trains</button>
          </div>

          <div className="search-card">
            <div className="trip-row">
              {[
                ["one-way", "One Way"], ["round-trip", "Round Trip"], ["multi-city", "Multi City"],
              ].map(([value, label]) => (
                <label key={value}><input type="radio" checked={tripType === value} onChange={() => setTripType(value)} /> {label}</label>
              ))}
              <span className="fare-note">Book International and Domestic Flights</span>
            </div>

            <div className="search-grid">
              <button className="field location-field">
                <span>FROM</span>
                <input value={from} onChange={(event) => setFrom(event.target.value)} aria-label="Origin" />
                <small>DEL, Delhi Airport India</small>
              </button>
              <button className="swap" onClick={() => { setFrom(to); setTo(from); }} aria-label="Swap airports"><ArrowLeftRight size={17} /></button>
              <button className="field location-field">
                <span>TO</span>
                <input value={to} onChange={(event) => setTo(event.target.value)} aria-label="Destination" />
                <small>BOM, Mumbai Airport India</small>
              </button>
              <label className="field"><span>DEPARTURE</span><input type="date" value={departDate} onChange={(event) => setDepartDate(event.target.value)} /><small>{new Date(departDate).toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" })}</small></label>
              {tripType === "round-trip" && <label className="field"><span>RETURN</span><input type="date" value={returnDate} onChange={(event) => setReturnDate(event.target.value)} /><small>{new Date(returnDate).toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" })}</small></label>}
              <label className="field"><span>TRAVELLERS & CLASS</span><select value={`${travellers}|${cabin}`} onChange={(event) => { const [count, cls] = event.target.value.split("|"); setTravellers(Number(count)); setCabin(cls); }}><option value="1|Economy">1 Traveller, Economy</option><option value="2|Economy">2 Travellers, Economy</option><option value="2|Business">2 Travellers, Business</option></select><small>{cabin} / Adult</small></label>
            </div>

            <button className="search-button" onClick={() => generateDraft()} disabled={loading}><Search size={20} /> {loading ? "Checking…" : "SEARCH"}</button>
          </div>
        </div>
      </section>

      <section className="content">
        {approved && <div className="approved"><strong>Approved · {approved}</strong><span>Booking recommendation confirmed. No payment was taken.</span></div>}
        <div className="results-heading"><div><span>Top deals</span><h1>Flights from {from} to {to}</h1></div><button>Best value <ChevronDown size={16} /></button></div>
        <div className="flight-list">
          {flights.map((flight) => (
            <article className="flight-card" key={flight.code}>
              <div className="airline"><div className="airline-logo">{flight.airline[0]}</div><div><strong>{flight.airline}</strong><small>{flight.code}</small></div></div>
              <div className="time"><strong>{flight.depart}</strong><small>{from}</small></div>
              <div className="route"><small>{flight.duration}</small><span><i /><i /></span><small>{flight.stops}</small></div>
              <div className="time"><strong>{flight.arrive}</strong><small>{to}</small></div>
              <div className="price"><small>{flight.badge}</small><strong>{flight.price}</strong><button onClick={() => generateDraft(`Recommend the best ${flight.airline} option for the selected route`)}>Review booking</button></div>
            </article>
          ))}
        </div>
      </section>

      {chatOpen && (
        <aside className="assistant">
          <div className="assistant-head"><div><MessageSquareText size={18} /><strong>TripSpark AI</strong></div><button onClick={() => setChatOpen(false)} aria-label="Close assistant"><X size={17} /></button></div>
          <div className="assistant-body">
            <div className="bot-message">Hi! Tell me what matters most—lowest fare, flexible changes or extra baggage.</div>
            {message && <div className="bot-message">{message}</div>}
          </div>
          <div className="chat-input"><input value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") generateDraft(); }} placeholder="Ask about baggage or dates…" /><button onClick={() => generateDraft()} disabled={loading}><Send size={16} /></button></div>
        </aside>
      )}
      {!chatOpen && <button className="assistant-open" onClick={() => setChatOpen(true)}><MessageSquareText size={20} /> Ask AI</button>}

      {review && (
        <div className="modal-backdrop">
          <div className="review-modal">
            <div className="review-head"><div><span>Human review required</span><h2>Approve travel recommendation</h2></div><button onClick={() => setReview(null)}><X size={20} /></button></div>
            <div className="review-body">
              <div className="review-summary"><small>AI summary</small><strong>{review.draft.summary}</strong><p>{review.draft.recommendation}</p></div>
              <div className="review-grid"><div><small>Estimated fare</small><strong>{review.draft.fareEstimate}</strong></div><div><small>Baggage</small><strong>{review.draft.baggageNote}</strong></div></div>
              <div className="sources"><small>RAG sources</small>{review.draft.sources.length ? review.draft.sources.map((source) => <span key={source}>{source}</span>) : <span>general travel policy</span>}</div>
              <p className="demo-note">Nothing is booked or charged until you approve this recommendation.</p>
            </div>
            <div className="review-actions"><button className="reject" onClick={() => decide("reject")}>Edit / Reject</button><button className="approve" onClick={() => decide("approve")} disabled={loading}>Approve & Generate</button></div>
          </div>
        </div>
      )}
    </main>
  );
}
