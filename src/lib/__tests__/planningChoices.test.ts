import { buildPlanningChoiceCards, EMPTY_PLANNING_SELECTIONS, type PlanningSelections } from "@/components/dashboard/PlanningChoices";
import itMessages from "@/messages/branch49Planning.it.json";

function selections(patch: Partial<PlanningSelections["decision"]> & { ceremonyType?: PlanningSelections["ceremonyType"]; roles?: Partial<PlanningSelections["decision"]["locationsByRole"]> } = {}): PlanningSelections {
  const { ceremonyType = "undecided", roles = {}, ...decision } = patch;
  return {
    ...EMPTY_PLANNING_SELECTIONS,
    ceremonyType,
    decision: { ...EMPTY_PLANNING_SELECTIONS.decision, ...decision, locationsByRole: { ...EMPTY_PLANNING_SELECTIONS.decision.locationsByRole, ...roles } },
  };
}

describe("planning choice cards", () => {
  it("marks confirmed choices as selected so the dashboard offers Modifica", () => {
    const cards = buildPlanningChoiceCards("wedding", selections({ church: "selected", roles: { reception: "selected" } }));
    expect(cards.find((card) => card.key === "church")?.selected).toBe(true);
    expect(cards.find((card) => card.key === "location-reception")?.selected).toBe(true);
    expect(itMessages.branch49Planning.dashboard.edit).toBe("Modifica");
  });

  it("makes the civil ceremony optional and moves it last after a religious rite", () => {
    const cards = buildPlanningChoiceCards("wedding", selections({ church: "selected" }));
    const civil = cards.find((card) => card.key === "location-ceremony");
    expect(civil?.optionalReason).toBe("civilOptional");
    expect(cards[cards.length - 1].key).toBe("location-ceremony");
    expect(buildPlanningChoiceCards("wedding", selections({ ceremonyType: "religious" })).find((card) => card.key === "location-ceremony")?.optionalReason).toBe("civilOptional");
  });

  it("makes the place of worship optional after a civil rite", () => {
    const cards = buildPlanningChoiceCards("wedding", selections({ ceremonyType: "civil" }));
    expect(cards.find((card) => card.key === "church")?.optionalReason).toBe("religiousOptional");
  });

  it("keeps both ceremony steps required while the rite is undecided", () => {
    const cards = buildPlanningChoiceCards("wedding", selections());
    expect(cards.filter((card) => card.optionalReason)).toHaveLength(0);
    expect(cards).toHaveLength(7);
  });

  it("shows the choices for other events too, without wedding-only roles", () => {
    expect(buildPlanningChoiceCards("birthday", selections()).map((card) => card.key)).toEqual(["location-reception", "suppliers"]);
    expect(buildPlanningChoiceCards("baptism", selections({ roles: { party: "selected" } })).map((card) => card.key)).toEqual(["church", "location-reception", "location-party", "suppliers"]);
  });
});
