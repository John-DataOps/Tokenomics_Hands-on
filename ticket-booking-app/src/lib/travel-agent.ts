import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { ChatGroq } from "@langchain/groq";
import { HumanMessage } from "@langchain/core/messages";

export type TripType = "one-way" | "round-trip" | "multi-city";

export type TravelRequest = {
  tripType: TripType;
  from: string;
  to: string;
  departDate: string;
  returnDate?: string;
  travellers: number;
  cabin: string;
  prompt?: string;
};

export type AgentDraft = {
  summary: string;
  recommendation: string;
  fareEstimate: string;
  baggageNote: string;
  sources: string[];
};

const knowledgeBase = [
  { id: "policy-cancellation", text: "Cancellation: Most flexible fares allow changes without a change fee, but fare differences apply. Saver fares may be non-refundable and can have airline-specific penalties." },
  { id: "policy-baggage", text: "Baggage: Economy fares often include one cabin bag and one checked bag on international routes. Domestic airline baggage allowance varies by fare and carrier." },
  { id: "policy-passengers", text: "Passenger documents: Travellers should carry a valid government ID and ensure their name matches the booking and identification document. International travellers need valid passports and visas." },
  { id: "service-support", text: "Support: Schedule changes and cancellations are confirmed by the airline. The agency can assist with rebooking, but fare rules and airline inventory remain subject to airline approval." },
  { id: "booking-payment", text: "Payment: A cardholder's name may need to match the traveller or payment verification may be requested. Seat selection, meals and priority boarding can carry extra charges." },
];

function retrieveContext(query: string) {
  const terms = query.toLowerCase().match(/[a-z0-Z]+/g)?.filter((word) => word.length > 2) ?? [];
  return knowledgeBase
    .map((doc) => {
      const haystack = doc.text.toLowerCase();
      const score = terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0);
      return { ...doc, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .filter((doc) => doc.score > 0);
}

const AgentState = Annotation.Root({
  request: Annotation<TravelRequest>(),
  context: Annotation<string[]>(),
  sources: Annotation<string[]>(),
  draft: Annotation<AgentDraft | null>(),
});

async function retrieveNode(state: typeof AgentState.State) {
  const request = state.request;
  const query = `${request.from} ${request.to} ${request.cabin} ${request.tripType} ${request.prompt ?? "baggage cancellation payment policy"}`;
  const docs = retrieveContext(query);
  return {
    context: docs.map((doc) => doc.text),
    sources: docs.map((doc) => doc.id),
  };
}

async function draftNode(state: typeof AgentState.State) {
  const request = state.request;
  const context = state.context.length
    ? state.context.join("\n")
    : knowledgeBase.slice(0, 3).map((doc) => doc.text).join("\n");

  const route = `${request.from || "Origin"} → ${request.to || "Destination"}`;
  const prompt = `You are a travel booking assistant. Prepare a concise, factual booking recommendation for this request:
Route: ${route}
Trip: ${request.tripType}
Dates: ${request.departDate || "Flexible"}${request.returnDate ? ` to ${request.returnDate}` : ""}
Travellers: ${request.travellers}
Cabin: ${request.cabin}
User notes: ${request.prompt || "No extra notes"}

Retrieved policy context:
${context}

Return valid JSON with exactly these keys:
summary: one sentence
recommendation: 2 short sentences
fareEstimate: short amount range
baggageNote: short baggage guidance
Do not claim a live fare or confirmed availability.`;

  let draft: AgentDraft;
  if (process.env.GROQ_API_KEY) {
    try {
      const model = new ChatGroq({
        model: "llama-3.3-70b-versatile",
        temperature: 0.2,
        apiKey: process.env.GROQ_API_KEY,
      });
      const response = await model.invoke([new HumanMessage(prompt)]);
      const text = typeof response.content === "string" ? response.content : JSON.stringify(response.content);
      const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
      draft = { ...(JSON.parse(json) as Omit<AgentDraft, "sources">), sources: state.sources };
    } catch {
      draft = createFallbackDraft(request, state.sources);
    }
  } else {
    draft = createFallbackDraft(request, state.sources);
  }
  return { draft };
}

function createFallbackDraft(request: TravelRequest, sources: string[]): AgentDraft {
  return {
    summary: `${request.from || "Origin"} to ${request.to || "Destination"} · ${request.tripType.replace("-", " ")} · ${request.travellers} traveller(s)`,
    recommendation: "Review available fares before making a payment. Flexible dates and fare rules can change the final total.",
    fareEstimate: "₹6,500 – ₹11,500",
    baggageNote: "Cabin baggage is usually included; verify the final airline allowance before checkout.",
    sources,
  };
}

const graph = new StateGraph(AgentState)
  .addNode("retrieve", retrieveNode)
  .addNode("generateDraft", draftNode)
  .addEdge(START, "retrieve")
  .addEdge("retrieve", "generateDraft")
  .addEdge("generateDraft", END)
  .compile();

export async function runTravelAgent(request: TravelRequest) {
  return graph.invoke({ request });
}
