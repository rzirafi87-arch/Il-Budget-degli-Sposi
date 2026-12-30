import { countryDisplayName, isRecordIdSegment } from "@/lib/breadcrumbTitle";

describe("breadcrumb titles", () => {
  it("recognises record ids in the URL", () => {
    expect(isRecordIdSegment("fc30335d-ffb1-4c2e-9a10-1234567890ab")).toBe(true);
    expect(isRecordIdSegment("fornitori")).toBe(false);
  });
  it("shows the country name instead of the code", () => {
    expect(countryDisplayName("it", "it")).toBe("Italia");
    expect(countryDisplayName(null, "it")).toBe("");
  });
});
