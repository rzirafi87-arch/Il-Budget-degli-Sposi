import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
import { getServiceClient } from "@/lib/supabaseServer";

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const jwt = authHeader?.split(" ")[1];

    if (!jwt) {
      return NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401 });
    }

    const db = getServiceClient();
    const { data: userData, error: authError } = await db.auth.getUser(jwt);
    if (authError || !userData?.user) {
      return NextResponse.json({ error: "AUTH_INVALID" }, { status: 401 });
    }

    const userId = userData.user.id;

    // Cerca profilo fornitore dell'utente
    const { data: profile, error } = await db
      .from("suppliers")
      .select("id, name, category, subscription_tier, subscription_expires_at, is_featured, verified, profile_views, contact_clicks, website_clicks, last_view_at")
      .eq("user_id", userId)
      .single();

    if (error && error.code !== "PGRST116") {
      console.error("SUPPLIER_PROFILE GET error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (profile) return NextResponse.json({ profile });

    // A venue owner's linked location uses the same dashboard.
    const { data: venue, error: venueError } = await db
      .from("locations")
      .select("id, name, venue_type, subscription_tier, subscription_expires_at, is_featured, verified, profile_views, contact_clicks, website_clicks, last_view_at")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();
    if (venueError) {
      console.error("SUPPLIER_PROFILE GET location error:", venueError);
      return NextResponse.json({ error: venueError.message }, { status: 500 });
    }
    if (!venue) return NextResponse.json({ profile: null });
    const { venue_type, ...rest } = venue;
    return NextResponse.json({ profile: { ...rest, category: venue_type || "location" } });
  } catch (e: unknown) {
    const error = e as Error;
    console.error("SUPPLIER_PROFILE GET uncaught:", error);
    return NextResponse.json({ error: error?.message || "Unexpected" }, { status: 500 });
  }
}
