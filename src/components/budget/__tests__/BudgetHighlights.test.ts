import { budgetOverviewFromExpenses, daysUntil } from "../BudgetHighlights";

describe("budget highlights", () => {
  it("adds up approved, paid and pending expenses like the celebrations dashboard", () => {
    const data = budgetOverviewFromExpenses(20000, [
      { category: "Location", committed: 8000, amount: 8000, paid: 3000, status: "approved", date: "2026-11-10" },
      { category: "Location", committed: 0, amount: 500, paid: 500, status: "approved", date: "2026-12-02" },
      { category: "Foto", amount: 2500, status: "pending", date: "2026-12-05" },
      { category: "Fiori", amount: 900, status: "rejected", date: "2026-12-06" },
    ]);
    expect(data).toMatchObject({ budget: 20000, approved: 8500, paid: 3500, quoted: 2500 });
    expect(data.payments).toEqual([{ date: "2026-11-10", amount: 3000 }, { date: "2026-12-02", amount: 500 }]);
    expect(data.categories).toEqual([
      { key: "Location", label: "Location", approved: 8500, paid: 3500, quoted: 0 },
      { key: "Foto", label: "Foto", approved: 0, paid: 0, quoted: 2500 },
    ]);
  });

  it("counts the days left to the event date", () => {
    const now = new Date(2027, 0, 1, 22, 30);
    expect(daysUntil("2027-01-11", now)).toBe(10);
    expect(daysUntil("2027-01-01", now)).toBe(0);
    expect(daysUntil("2026-12-31", now)).toBe(-1);
    expect(daysUntil("", now)).toBeNull();
  });
});
