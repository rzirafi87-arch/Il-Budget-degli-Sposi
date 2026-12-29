import { BRAND_NAME } from "@/config/brand";
import { BRAND_LOGO_DATA_URI, BRAND_LOGO_RATIO } from "@/lib/brandLogoDataUri";
import { cookies } from "next/headers";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = BRAND_NAME;

export default async function Image() {
  // Read language cookie (edge-compatible)
  let lang = "it";
  try {
    const c = await cookies();
    const v = c.get("language")?.value;
    if (v) lang = v.toLowerCase();
  } catch {}

  const title = lang === "en" ? "Plan your event with peace of mind" : "Organizza il tuo evento con serenità";
  const subtitle =
    lang === "en" ? "Budget, suppliers and guests, all in one place" : "Budget, fornitori e invitati, tutto in un unico posto";
  const logoWidth = 560;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          background: "#ffffff",
          padding: 80,
          fontFamily: "sans-serif",
        }}
      >
        <img src={BRAND_LOGO_DATA_URI} width={logoWidth} height={Math.round(logoWidth / BRAND_LOGO_RATIO)} alt={BRAND_NAME} style={{ marginLeft: -17 }} />
        <div style={{ marginTop: 40, fontSize: 60, lineHeight: 1.1, color: "#1b2330", maxWidth: 1000, fontWeight: 700 }}>{title}</div>
        <div style={{ marginTop: 20, fontSize: 30, color: "#5b6470" }}>{subtitle}</div>
      </div>
    ),
    { ...size }
  );
}
