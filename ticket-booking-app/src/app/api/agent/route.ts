import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { runTravelAgent, type TravelRequest, type AgentDraft } from "@/lib/travel-agent";

type PendingReview = {
  request: TravelRequest;
  draft: AgentDraft;
  status: "pending";
};

const pendingReviews = new Map<string, PendingReview>();

export async function POST(request: Request) {
  const body = await request.json();

  if (body.action === "approve" || body.action === "reject") {
    const review = pendingReviews.get(body.reviewId);
    if (!review) {
      return NextResponse.json({ error: "Review request expired or was not found." }, { status: 404 });
    }
    pendingReviews.delete(body.reviewId);
    if (body.action === "reject") {
      return NextResponse.json({ status: "rejected", message: "No booking was created. Edit the trip details and try again." });
    }
    return NextResponse.json({
      status: "approved",
      bookingReference: `MMT${randomUUID().slice(0, 8).toUpperCase()}`,
      message: "Booking recommendation approved. This demo has not charged a payment or issued a ticket.",
      draft: review.draft,
    });
  }

  const travelRequest = body as TravelRequest;
  if (!travelRequest.from || !travelRequest.to) {
    return NextResponse.json({ error: "Origin and destination are required." }, { status: 400 });
  }

  const result = await runTravelAgent(travelRequest);
  const draft = result.draft as AgentDraft;
  const reviewId = randomUUID();
  pendingReviews.set(reviewId, { request: travelRequest, draft, status: "pending" });

  return NextResponse.json({
    status: "awaiting_human_review",
    reviewId,
    draft,
  });
}
