/* eslint-disable @typescript-eslint/no-explicit-any */
import { requireUser } from "@/lib/apiAuth";
import { getServiceClient } from "@/lib/supabaseServer";
import { requireServerCurrentEvent } from "@/lib/currentEvent";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const CARD_FIELDS = [
  "bride_name",
  "groom_name",
  "wedding_date",
  "church_name",
  "church_address",
  "location_name",
  "location_address",
  "iban",
  "bank_name",
  "ceremony_time",
  "reception_time",
  "font_family",
  "color_scheme",
  "template_style",
  "custom_message",
] as const;

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

function sanitizeCard(body: Record<string, unknown>) {
  return Object.fromEntries(
    CARD_FIELDS.map((field) => [field, typeof body[field] === "string" ? body[field] : ""]),
  );
}

export async function GET(request: NextRequest) {
  let userId: string;
  try {
    ({ userId } = await requireUser(request));
  } catch {
    return unauthorized();
  }

  try {
    const supabase = getServiceClient();

    const current = await requireServerCurrentEvent(userId);
    const { data: eventData, error: eventError } = await supabase
      .from("events")
      .select("id")
      .eq("id", current.eventId)
      .maybeSingle();

    if (eventError) {
      console.error("Error fetching owned event for wedding card:", eventError);
      return NextResponse.json({ error: "Unable to load wedding card" }, { status: 500 });
    }

    if (!eventData) {
      return NextResponse.json({ config: null });
    }

    const { data: config, error } = await supabase
      .from("wedding_cards")
      .select("*")
      .eq("event_id", eventData.id)
      .maybeSingle();

    if (error) {
      console.error("Error fetching wedding card:", error);
      return NextResponse.json({ error: "Unable to load wedding card" }, { status: 500 });
    }

    const finalConfig = config || {
      bride_name: "",
      groom_name: "",
      wedding_date: "",
      church_name: "",
      church_address: "",
      location_name: "",
      location_address: "",
      iban: "",
      bank_name: "",
      ceremony_time: "",
      reception_time: "",
      font_family: "Playfair Display",
      color_scheme: "classic",
      template_style: "elegant",
      custom_message: "",
    };

    // Start from what the couple already chose elsewhere in the app: the event
    // date and the confirmed church and reception venue fill only empty fields.
    const [{ data: eventRow }, { data: savedChurch }, { data: savedLocations }] = await Promise.all([
      supabase.from("events").select("event_date").eq("id", eventData.id).maybeSingle(),
      supabase.from("saved_churches").select("churches(name,address_line,postal_code,city,province)").eq("event_id", eventData.id).eq("selected", true).limit(1).maybeSingle(),
      supabase.from("saved_locations").select("location_role,locations(name,address_line,postal_code,city,province)").eq("event_id", eventData.id).eq("selected", true),
    ]);
    const filled = { ...finalConfig } as Record<string, unknown>;
    const isEmpty = (key: string) => typeof filled[key] !== "string" || !(filled[key] as string).trim();
    const fullAddress = (place: Record<string, unknown> | null | undefined) =>
      place ? [place.address_line, place.postal_code, place.city, place.province].filter(Boolean).join(", ") : "";
    const one = <T,>(value: T | T[] | null | undefined): T | null => (Array.isArray(value) ? value[0] ?? null : value ?? null);
    const church = one((savedChurch as { churches?: unknown } | null)?.churches) as Record<string, unknown> | null;
    const locationRows = (savedLocations || []) as Array<{ location_role: string; locations: unknown }>;
    const preferredLocation = ["reception", "party", "ceremony", "other", "accommodation"]
      .map((role) => locationRows.find((row) => row.location_role === role))
      .find(Boolean);
    const location = one(preferredLocation?.locations) as Record<string, unknown> | null;
    if (isEmpty("wedding_date") && eventRow?.event_date) filled.wedding_date = String(eventRow.event_date).slice(0, 10);
    if (isEmpty("church_name") && church?.name) {
      filled.church_name = church.name;
      if (isEmpty("church_address")) filled.church_address = fullAddress(church);
    }
    if (isEmpty("location_name") && location?.name) {
      filled.location_name = location.name;
      if (isEmpty("location_address")) filled.location_address = fullAddress(location);
    }

    return NextResponse.json({ config: filled });
  } catch (err: any) {
    console.error("Unexpected wedding card GET error:", err);
    return NextResponse.json({ error: "Unable to load wedding card" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let userId: string;
  try {
    ({ userId } = await requireUser(request));
  } catch {
    return unauthorized();
  }

  try {
    const supabase = getServiceClient();
    const rawBody = (await request.json()) as Record<string, unknown>;
    const card = sanitizeCard(rawBody);

    const eventData = { id: (await requireServerCurrentEvent(userId)).eventId };

    const { data, error } = await supabase
      .from("wedding_cards")
      .upsert(
        {
          ...card,
          event_id: eventData.id,
        },
        {
          onConflict: "event_id",
        },
      )
      .select()
      .single();

    if (error) {
      console.error("Error saving wedding card:", error);
      return NextResponse.json({ error: "Unable to save wedding card" }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error("Unexpected wedding card POST error:", err);
    return NextResponse.json({ error: "Unable to save wedding card" }, { status: 500 });
  }
}
