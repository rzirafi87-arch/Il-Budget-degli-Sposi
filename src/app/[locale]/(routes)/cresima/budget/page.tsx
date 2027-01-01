"use client";
import CresimaNav from "@/components/cresima/CresimaNav";
import { formatCurrency, getUserLanguage } from "@/lib/locale";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";

type Row = {
  category: string;
  subcategory: string;
  budget: number;
  committed: number;
  paid: number;
  residual: number;
  fromDashboard: boolean;
  difference: number;
};

type Totals = { total: number };

export default function CresimaBudgetPage() {
  const t = useTranslations("confirmationBudget");
  const [rows, setRows] = useState<Row[]>([]);
  const [currency, setCurrency] = useState("EUR");
  const formatEuro = (n: number) => formatMoney(n, currency);
  const [totals, setTotals] = useState<Totals>({ total: 0 });
  const [plannedItems, setPlannedItems] = useState<{ name: string; amount: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const headers: HeadersInit = {};
        try {
          const { getBrowserClient } = await import("@/lib/supabaseBrowser");
          const supabase = getBrowserClient();
          const { data } = await supabase.auth.getSession();
          const jwt = data.session?.access_token;
          if (jwt) headers.Authorization = `Bearer ${jwt}`;
        } catch {}

        const country = (typeof window !== "undefined" ? localStorage.getItem("country") : "it") || "it";

        const [expensesRes, plannedRes] = await Promise.all([
          fetch("/api/my/expenses", { headers }),
          fetch(`/api/budget-items?country=${encodeURIComponent(country)}`, { headers }),
        ]);

        const expensesData = await expensesRes.json();
        if (typeof expensesData.currency === "string") setCurrency(expensesData.currency);
        type ExpenseRow = { category?: string; subcategory?: string; amount?: number; status?: string; from_dashboard?: boolean };
        const rawExpenses: ExpenseRow[] = expensesData.expenses || [];
        const approvedExpenses = rawExpenses.filter((exp) => exp.status === "approved");

        const budgetRows: Row[] = approvedExpenses.map((exp) => ({
          category: exp.category || "",
          subcategory: exp.subcategory || "",
          budget: Number(exp.amount || 0),
          committed: Number(exp.amount || 0),
          paid: 0,
          residual: Number(exp.amount || 0),
          fromDashboard: Boolean(exp.from_dashboard),
          difference: 0,
        }));

        const userLang = getUserLanguage();
        budgetRows.sort((a, b) => {
          const catCompare = a.category.localeCompare(b.category, userLang);
          if (catCompare !== 0) return catCompare;
          return a.subcategory.localeCompare(b.subcategory, userLang);
        });
        setRows(budgetRows);

        const total = budgetRows.reduce((sum, r) => sum + (Number(r.budget) || 0), 0);
        setTotals({ total });

        const plannedJson = await plannedRes.json();
        type PlannedItem = { name?: string; category?: string; subcategory?: string; amount?: number };
        const planned = Array.isArray(plannedJson?.items)
          ? (plannedJson.items as PlannedItem[]).map((it) => ({
              name: it.name || [it.category, it.subcategory].filter(Boolean).join(" - ") || t("item"),
              amount: Number(it.amount || 0) || 0,
            }))
          : [];
        setPlannedItems(planned);
      } catch {
        setRows([]);
        setTotals({ total: 0 });
        setPlannedItems([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [t]);

  const plannedTotal = useMemo(() => plannedItems.reduce((s, it) => s + (Number(it.amount)||0), 0), [plannedItems]);
  const compareRows = useMemo(() => {
    const planMap = new Map<string, number>();
    for (const p of plannedItems) {
      const key = p.name || t("item");
      planMap.set(key, (planMap.get(key) || 0) + (Number(p.amount) || 0));
    }
    const actualMap = new Map<string, number>();
    for (const r of rows) {
      const key = [r.category, r.subcategory].filter(Boolean).join(" - ") || t("item");
      actualMap.set(key, (actualMap.get(key) || 0) + (Number(r.budget) || 0));
    }
    const userLang = getUserLanguage();
    const keys = Array.from(new Set([...planMap.keys(), ...actualMap.keys()])).sort((a,b)=>a.localeCompare(b,userLang));
    return keys.map((k) => ({ key: k, planned: planMap.get(k) || 0, actual: actualMap.get(k) || 0 }));
  }, [plannedItems, rows, t]);

  return (
    <main>
      <CresimaNav />

      <section className="mb-6">
        <h2 className="text-xl font-semibold">{t("title")}</h2>
        <p className="text-neutral-600 mt-1">
          {t("description")}
        </p>
      </section>

      <div className="mb-6 bg-white/80 rounded-2xl border border-gray-200 shadow-sm">
        <div className="px-6 py-4 flex items-center justify-between flex-wrap gap-4">
          <div>
            <h3 className="text-lg font-semibold">{t("actualTotal")}</h3>
            <div className="text-xl">{formatEuro(totals.total)}</div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white/70 shadow-sm">
        <div className="grid grid-cols-8 gap-0 px-6 py-3 text-sm text-gray-700">
          <div>{t("table.category")}</div>
          <div>{t("table.subcategory")}</div>
          <div className="text-right">{t("table.budget")}</div>
          <div className="text-right">{t("table.committed")}</div>
          <div className="text-right">{t("table.paid")}</div>
          <div className="text-right">{t("table.residual")}</div>
          <div className="text-center">{t("table.fromQuote")}</div>
          <div className="text-right">{t("table.difference")}</div>
        </div>
        {loading ? (
          <div className="p-6 text-gray-500 text-sm">{t("loading")}</div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            {t("empty")}
          </div>
        ) : (
          <ul>
            {rows.map((r, idx) => (
              <li
                key={idx}
                className="grid grid-cols-8 gap-0 px-6 py-3 text-sm border-t border-gray-50 hover:bg-gray-50/60"
              >
                <div>{r.category}</div>
                <div>{r.subcategory}</div>
                <div className="text-right">{formatEuro(r.budget)}</div>
                <div className="text-right">{formatEuro(r.committed)}</div>
                <div className="text-right">{formatEuro(r.paid)}</div>
                <div className="text-right">{formatEuro(r.residual)}</div>
                <div className="text-center">
                  {r.fromDashboard ? (
                    <span className="text-green-600 font-bold">V</span>
                  ) : (
                    <span className="text-gray-300">-</span>
                  )}
                </div>
                <div className={`text-right font-medium ${
                  r.difference > 0 ? "text-red-600" :
                  r.difference < 0 ? "text-green-600" :
                  "text-gray-600"
                }`}>
                  {r.difference > 0 ? "+" : ""}{formatEuro(Math.abs(r.difference))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-8 bg-white/80 rounded-2xl border border-gray-200 shadow-sm">
        <div className="px-6 py-4 flex items-center justify-between flex-wrap gap-4">
          <h3 className="text-lg font-semibold">{t("comparison.title")}</h3>
          <div className="text-sm text-right">
            <div>{t("comparison.plannedTotal")}: {formatEuro(plannedTotal)}</div>
            <div>{t("comparison.approvedTotal")}: {formatEuro(totals.total)}</div>
            <div className={`${plannedTotal - totals.total > 0 ? 'text-red-600' : 'text-emerald-700'} font-medium`}>
              {t("table.difference")}: {formatEuro(Math.abs(plannedTotal - totals.total))} {plannedTotal - totals.total > 0 ? t("comparison.over") : t("comparison.under")}
            </div>
          </div>
        </div>
        <div className="h-px bg-gray-100" />
        <div className="px-6 py-3 grid grid-cols-12 text-sm text-gray-700">
          <div className="col-span-6">{t("item")}</div>
          <div className="col-span-3 text-right">{t("comparison.planned")}</div>
          <div className="col-span-3 text-right">{t("comparison.actual")}</div>
        </div>
        <div className="h-px bg-gray-100" />
        <ul>
          {compareRows.length === 0 ? (
            <li className="px-6 py-6 text-sm text-gray-500">{t("comparison.empty")}</li>
          ) : (
            compareRows.map((row) => (
              <li key={row.key} className="grid grid-cols-12 px-6 py-3 text-sm border-t border-gray-50">
                <div className="col-span-6 truncate" title={row.key}>{row.key}</div>
                <div className="col-span-3 text-right">{formatEuro(row.planned)}</div>
                <div className={`col-span-3 text-right ${row.actual > row.planned ? 'text-red-600' : 'text-gray-800'}`}>{formatEuro(row.actual)}</div>
              </li>
            ))
          )}
        </ul>
      </div>
    </main>
  );
}

/** Whole amounts in the event currency (euro until the saved expenses say otherwise). */
function formatMoney(n: number, currency: string) {
  return formatCurrency(n, currency, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}
