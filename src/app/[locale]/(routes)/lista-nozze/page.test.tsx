import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import Page from "./page";

jest.mock("@/components/PageInfoNote", () => ({ __esModule: true, default: () => null }));
jest.mock("@/lib/supabaseBrowser", () => ({ getBrowserClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: "token" } } }) } }) }));
jest.mock("next-intl", () => ({ useLocale: () => "it", useTranslations: () => (key: string) => {
  if (key.startsWith("types.") && !["honeymoon", "cash", "experiences", "furniture", "appliances", "luxury", "charity", "vouchers", "smartHome", "other"].includes(key.slice(6))) throw new Error(`MISSING_MESSAGE ${key}`);
  return key;
} }));

const mappings = [
  ["Contributo viaggio di nozze", "honeymoon"], ["Cassa comune", "cash"],
  ["Esperienze (cene, spa, tour)", "experiences"], ["Arredamento", "furniture"],
  ["Elettrodomestici", "appliances"], ["Beni di lusso", "luxury"],
  ["Beneficenza", "charity"], ["Buoni regalo", "vouchers"],
  ["Tech & Smart Home", "smartHome"], ["Altro", "other"],
] as const;
const cases: Array<readonly [string, string]> = [...mappings, ...mappings.map(([, key]) => [key, key] as const), ["Custom historical type", "Custom historical type"]];

describe("gift type compatibility in the new UI", () => {
  beforeEach(() => {
    localStorage.setItem("eventType", "wedding");
    window.scrollTo = jest.fn();
  });
  it.each([450, 0, null])("sends the edited price %s instead of stale response aliases", async (edited) => {
    const item = { id: "gift-id", type: "cash", name: "Gift", price: 100, targetAmount: 100, currentAmount: 25, priority: "medium", status: "wanted" };
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [item], item }) });
    global.fetch = fetchMock;
    render(<Page />);
    await screen.findByText("Gift");
    fireEvent.click(screen.getByText("edit"));
    fireEvent.change(screen.getByLabelText("fields.price"), { target: { value: edited === null ? "" : String(edited) } });
    fireEvent.click(screen.getByText("saveChanges"));
    await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PUT")).toBe(true));
    const body = JSON.parse(fetchMock.mock.calls.find(([, init]) => init?.method === "PUT")![1].body);
    expect(body.targetAmount).toBe(edited);
    expect(body).not.toHaveProperty("currentAmount");
  });

  it.each(cases)("renders and edits %s without losing its type", async (stored, expected) => {
    const item = { id: "gift-id", type: stored, name: "Gift", priority: "medium", status: "wanted", description: "", notes: "", url: "" };
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [item], item: { ...item, type: expected } }) });
    global.fetch = fetchMock;
    render(<Page />);
    await screen.findByText("Gift");
    expect(screen.getByText(stored === "Custom historical type" ? `${stored} · priorities.medium` : `types.${expected} · priorities.medium`)).toBeInTheDocument();
    fireEvent.click(screen.getByText("edit"));
    expect(screen.getByLabelText("fields.type")).toHaveValue(expected);
    fireEvent.click(screen.getByText("saveChanges"));
    await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PUT")).toBe(true));
    const body = JSON.parse(fetchMock.mock.calls.find(([, init]) => init?.method === "PUT")![1].body);
    expect(body).toMatchObject({ id: "gift-id", type: expected, name: "Gift" });
    await screen.findByText("updated");
  });
});

describe("gift list for every event that uses this page", () => {
  beforeEach(() => { window.scrollTo = jest.fn(); });
  const gift = { id: "gift-id", type: "cash", name: "Bici", price: 300, priority: "medium", status: "wanted" };
  const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });

  it("opens the list and the collection for an eighteenth, without the honeymoon type", async () => {
    localStorage.setItem("eventType", "eighteenth");
    const share = { id: "c1", giftId: "gift-id", name: "Zii", amount: 100, paid: true };
    const fetchMock = jest.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/my/gift-list") return reply({ items: [gift], eventType: "eighteenth" });
      if (url === "/api/my/gift-list/contributions" && !init?.method) return reply({ contributions: [share] });
      if (url === "/api/my/gift-list/contributions" && init?.method === "POST") return reply({ contribution: { id: "c2", giftId: "gift-id", ...JSON.parse(String(init.body)), paid: false } }, true);
      return reply({ error: "UNEXPECTED" }, false);
    });
    global.fetch = fetchMock as unknown as typeof fetch;
    render(<Page />);
    await screen.findByText("Bici");
    expect(screen.getByText("titleOther")).toBeInTheDocument();
    expect(screen.queryByText("otherParties")).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "types.honeymoon" })).not.toBeInTheDocument();
    expect(screen.getByText("Zii · 100,00 €", { exact: false })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("name"), { target: { value: "Cugini" } });
    fireEvent.change(screen.getByLabelText("amount"), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "add: Bici" }));
    await screen.findByText("Cugini", { exact: false });
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST")!;
    expect(JSON.parse(String(post[1]!.body))).toEqual({ giftId: "gift-id", name: "Cugini", amount: 50 });
  });

  it("points the other parties to their own page", async () => {
    localStorage.setItem("eventType", "birthday");
    global.fetch = jest.fn(async () => reply({ items: [], eventType: "birthday" })) as unknown as typeof fetch;
    render(<Page />);
    await screen.findByText("otherParties");
    expect(screen.queryByText("addGift")).not.toBeInTheDocument();
  });
});
