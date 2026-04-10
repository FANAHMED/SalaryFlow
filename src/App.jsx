import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Bell,
  CreditCard,
  Plane,
  PiggyBank,
  Search,
  Plus,
  Receipt,
  Home,
  BarChart3,
  CircleDollarSign,
  Goal,
  Clock3,
  AlertTriangle,
  CheckCircle2,
  LayoutDashboard,
  Settings,
  Trash2,
  Pencil,
  X,
  Utensils,
  Film,
  Car,
  ShoppingBag,
  Save,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
} from "recharts";

const STORAGE_KEY = "salaryflow-real-app-v3";
const SUB_ALERTS_KEY = "salaryflow-subscription-alerts-v1";
const BASE_CATEGORIES = [
  "Income",
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Entertainment",
  "Savings",
  "Other",
];
const CURRENCIES = ["BD", "SAR", "AED", "KWD", "USD", "EUR"];

const categoryColors = {
  Food: "#4CAF50",
  Transport: "#4F86F7",
  Shopping: "#FF9800",
  Bills: "#8E44AD",
  Subscriptions: "#9B59B6",
  Entertainment: "#F06292",
  Savings: "#00B8A9",
  Travel: "#2D9CDB",
  Income: "#10b981",
  Other: "#94a3b8",
};

const categoryIcons = {
  Income: Wallet,
  Food: Utensils,
  Transport: Car,
  Shopping: ShoppingBag,
  Bills: Home,
  Subscriptions: CreditCard,
  Entertainment: Film,
  Savings: PiggyBank,
  Travel: Plane,
  Other: Receipt,
};

const demoData = {
  profile: {
    name: "Ahmed",
    monthlyBudget: 450,
    paydayDay: 1,
    currency: "BD",
    avatar: "AJ",
    setupDone: true,
  },
  salary: 450,
  paydayDay: 1,
  transactions: [
    { id: 1, name: "Salary Deposit", category: "Income", amount: 450, currency: "BD", type: "income", date: "2026-05-01" },
    { id: 2, name: "Starbucks Coffee", category: "Food", amount: 2.8, currency: "BD", type: "expense", date: "2026-05-03" },
    { id: 3, name: "Netflix Subscription", category: "Subscriptions", amount: 6.9, currency: "BD", type: "expense", date: "2026-05-04" },
    { id: 4, name: "Petrol Station", category: "Transport", amount: 12.4, currency: "BD", type: "expense", date: "2026-05-05" },
  ],
  subscriptions: [
    { id: 1, name: "Netflix", price: 6.9, renewDate: "2026-05-20" },
    { id: 2, name: "Spotify", price: 2.5, renewDate: "2026-05-23" },
  ],
  goals: [{ id: 1, title: "Dubai Trip", saved: 95, target: 385, dueMonths: 4 }],
  trip: {
    destination: "Dubai",
    flight: 85,
    hotel: 140,
    food: 60,
    transport: 20,
    shopping: 50,
    extra: 30,
    monthsToSave: 5,
  },
  customCategories: [],
};

const emptyData = {
  profile: {
    name: "",
    monthlyBudget: 0,
    paydayDay: 1,
    currency: "BD",
    avatar: "",
    setupDone: false,
  },
  salary: 0,
  paydayDay: 1,
  transactions: [],
  subscriptions: [],
  goals: [],
  trip: {
    destination: "",
    flight: 0,
    hotel: 0,
    food: 0,
    transport: 0,
    shopping: 0,
    extra: 0,
    monthsToSave: 1,
  },
  customCategories: [],
};

function money(v, currency = "BD") {
  return `${Number(v || 0).toFixed(2)} ${currency}`;
}

function monthKey(dateStr) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, { month: "short", day: "2-digit", year: "numeric" });
}

function daysUntil(dateStr) {
  const now = new Date();
  const target = new Date(dateStr);
  const nowMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetMid = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.ceil((targetMid - nowMid) / (1000 * 60 * 60 * 24));
}

function daysUntilNextPayday(paydayDay) {
  const now = new Date();
  const current = new Date(now.getFullYear(), now.getMonth(), paydayDay);
  const next = now > current ? new Date(now.getFullYear(), now.getMonth() + 1, paydayDay) : current;
  return Math.max(0, Math.ceil((next - now) / (1000 * 60 * 60 * 24)));
}

function buildTrend(transactions, selectedMonth) {
  const expenseTx = transactions
    .filter((t) => t.type === "expense" && monthKey(t.date) === selectedMonth)
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const rows = [];
  let total = 0;
  for (let day = 1; day <= 30; day += 1) {
    expenseTx
      .filter((t) => new Date(t.date).getDate() === day)
      .forEach((t) => {
        total += Number(t.amount);
      });
    rows.push({ day: String(day), spent: Number(total.toFixed(2)) });
  }
  return rows;
}

function IconForCategory({ category, size = 16 }) {
  const Icon = categoryIcons[category] || Receipt;
  return <Icon size={size} />;
}

function ProgressBar({ value }) {
  return (
    <div className="progress">
      <div className="progress-fill" style={{ width: `${Math.max(0, Math.min(value, 100))}%` }} />
    </div>
  );
}

function StatCard({ title, value, note, icon: Icon, positive = true }) {
  return (
    <div className="card">
      <div className="stat-head">
        <div>
          <p className="muted">{title}</p>
          <h3>{value}</h3>
        </div>
        <div className="icon-box">
          <Icon size={20} />
        </div>
      </div>
      <p className={positive ? "note good" : "note warn"}>{note}</p>
    </div>
  );
}

function SidebarItem({ icon: Icon, label, active = false, onClick }) {
  return (
    <button className={`side-item ${active ? "active" : ""}`} onClick={onClick}>
      <Icon size={16} />
      <span>{label}</span>
    </button>
  );
}

function Modal({ open, title, children, onClose, closable = true }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={closable ? onClose : undefined}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          {closable && (
            <button className="icon-btn" onClick={onClose}>
              <X size={16} />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

export default function App() {
  const [isHydrated, setIsHydrated] = useState(false);
  const [profile, setProfile] = useState(emptyData.profile);
  const [salary, setSalary] = useState(emptyData.salary);
  const [paydayDay, setPaydayDay] = useState(emptyData.paydayDay);
  const [transactions, setTransactions] = useState(emptyData.transactions);
  const [subscriptions, setSubscriptions] = useState(emptyData.subscriptions);
  const [goals, setGoals] = useState(emptyData.goals);
  const [trip, setTrip] = useState(emptyData.trip);
  const [customCategories, setCustomCategories] = useState(emptyData.customCategories);
  const [newCategory, setNewCategory] = useState("");

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showTxModal, setShowTxModal] = useState(false);
  const [showSubModal, setShowSubModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [subAlertModal, setSubAlertModal] = useState({ open: false, items: [] });

  const allCategories = [...BASE_CATEGORIES, ...customCategories.filter((c) => !BASE_CATEGORIES.includes(c))];

  const [txForm, setTxForm] = useState({
    id: null,
    name: "",
    category: "Food",
    amount: "",
    type: "expense",
    date: new Date().toISOString().slice(0, 10),
  });
  const [subForm, setSubForm] = useState({ id: null, name: "", price: "", renewDate: new Date().toISOString().slice(0, 10) });
  const [goalForm, setGoalForm] = useState({ id: null, title: "", saved: "", target: "", dueMonths: "" });
  const [welcomeForm, setWelcomeForm] = useState({ name: "", monthlyBudget: "", paydayDay: "", currency: "", avatar: "" });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        setShowWelcomeModal(true);
        setIsHydrated(true);
        return;
      }
      const parsed = JSON.parse(saved);
      setProfile(parsed.profile ?? emptyData.profile);
      setSalary(parsed.salary ?? 0);
      setPaydayDay(parsed.paydayDay ?? 1);
      setTransactions(Array.isArray(parsed.transactions) ? parsed.transactions : []);
      setSubscriptions(Array.isArray(parsed.subscriptions) ? parsed.subscriptions : []);
      setGoals(Array.isArray(parsed.goals) ? parsed.goals : []);
      setTrip(parsed.trip ?? emptyData.trip);
      setCustomCategories(Array.isArray(parsed.customCategories) ? parsed.customCategories : []);
      setShowWelcomeModal(!(parsed.profile?.setupDone));
    } catch {
      setShowWelcomeModal(true);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    const payload = { profile, salary, paydayDay, transactions, subscriptions, goals, trip, customCategories };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [isHydrated, profile, salary, paydayDay, transactions, subscriptions, goals, trip, customCategories]);

  useEffect(() => {
    if (!isHydrated || !profile.setupDone || !subscriptions.length) return;
    const raw = localStorage.getItem(SUB_ALERTS_KEY);
    const shownMap = raw ? JSON.parse(raw) : {};
    const dueSoon = subscriptions.filter((item) => {
      const diff = daysUntil(item.renewDate);
      return diff >= 0 && diff <= 3;
    });
    const unseen = dueSoon.filter((item) => {
      const key = `${item.id}-${item.renewDate}`;
      return !shownMap[key];
    });
    if (unseen.length) {
      const nextMap = { ...shownMap };
      unseen.forEach((item) => {
        const key = `${item.id}-${item.renewDate}`;
        nextMap[key] = true;
      });
      localStorage.setItem(SUB_ALERTS_KEY, JSON.stringify(nextMap));
      setSubAlertModal({ open: true, items: unseen });
    }
  }, [isHydrated, profile.setupDone, subscriptions]);

  const selectedMonth = useMemo(() => {
    const latest = transactions.map((t) => t.date).sort().slice(-1)[0];
    return monthKey(latest || new Date().toISOString().slice(0, 10));
  }, [transactions]);

  const monthlyIncome = useMemo(
    () => transactions.filter((t) => t.type === "income" && monthKey(t.date) === selectedMonth).reduce((sum, t) => sum + Number(t.amount), 0),
    [transactions, selectedMonth]
  );
  const monthlyExpenses = useMemo(
    () => transactions.filter((t) => t.type === "expense" && monthKey(t.date) === selectedMonth).reduce((sum, t) => sum + Number(t.amount), 0),
    [transactions, selectedMonth]
  );
  const monthlySubTotal = subscriptions.reduce((sum, s) => sum + Number(s.price || 0), 0);
  const remaining = salary + monthlyIncome - monthlyExpenses - monthlySubTotal;
  const daysLeft = daysUntilNextPayday(paydayDay);
  const safeDaily = daysLeft > 0 ? remaining / daysLeft : remaining;
  const spentPct = salary > 0 ? Math.min(100, (monthlyExpenses / salary) * 100) : 0;

  const categoryData = useMemo(() => {
    const totals = {};
    transactions.filter((t) => t.type === "expense" && monthKey(t.date) === selectedMonth).forEach((t) => {
      totals[t.category] = (totals[t.category] || 0) + Number(t.amount);
    });
    return Object.entries(totals).map(([name, value]) => ({ name, value }));
  }, [transactions, selectedMonth]);

  const filteredTransactions = useMemo(
    () =>
      transactions
        .filter((t) => t.name.toLowerCase().includes(search.toLowerCase()) || t.category.toLowerCase().includes(search.toLowerCase()))
        .sort((a, b) => new Date(b.date) - new Date(a.date)),
    [transactions, search]
  );
  const spendingTrend = useMemo(() => buildTrend(transactions, selectedMonth), [transactions, selectedMonth]);

  const forecastData = useMemo(() => {
    const monthMap = {};
    transactions.forEach((t) => {
      const key = monthKey(t.date);
      if (!monthMap[key]) monthMap[key] = { expense: 0 };
      if (t.type === "expense") monthMap[key].expense += Number(t.amount);
    });
    const rows = Object.keys(monthMap)
      .sort()
      .slice(-6)
      .map((key) => {
        const d = new Date(`${key}-01`);
        const current = Number(monthMap[key].expense.toFixed(2));
        return { month: d.toLocaleDateString(undefined, { month: "short" }), current, forecast: Number((current * 1.06).toFixed(2)) };
      });
    return rows.length ? rows : [{ month: "Now", current: 0, forecast: 0 }];
  }, [transactions]);

  const yearlySubTotal = monthlySubTotal * 12;
  const tripTotal = Number(trip.flight) + Number(trip.hotel) + Number(trip.food) + Number(trip.transport) + Number(trip.shopping) + Number(trip.extra);
  const tripMonthlySave = Number(trip.monthsToSave) > 0 ? tripTotal / Number(trip.monthsToSave) : tripTotal;

  const noSpendDays = useMemo(() => {
    const spentDays = new Set(transactions.filter((t) => t.type === "expense" && monthKey(t.date) === selectedMonth).map((t) => new Date(t.date).getDate()));
    const result = [];
    for (let i = 1; i <= 30; i += 1) if (!spentDays.has(i)) result.push(String(i));
    return result.slice(0, 8);
  }, [transactions, selectedMonth]);

  const topCategory = [...categoryData].sort((a, b) => b.value - a.value)[0];
  const budgetHealthScore = Math.max(10, Math.round(100 - spentPct + Math.min(20, goals.length * 3)));
  const currency = profile.currency || "BD";
  const insights = [
    topCategory ? `Your highest spending category this month is ${topCategory.name} at ${money(topCategory.value, currency)}.` : "Add some expenses to unlock category insights.",
    monthlySubTotal > 0 ? `Your subscriptions cost ${money(monthlySubTotal, currency)} monthly and ${money(yearlySubTotal, currency)} yearly.` : "No subscriptions added yet.",
    daysLeft > 0 ? `To stay safe until payday, keep daily spending around ${money(Math.max(0, safeDaily), currency)}.` : "Set your payday date to improve daily guidance.",
  ];

  function resetTxForm() {
    setTxForm({ id: null, name: "", category: "Food", amount: "", currency: profile.currency || "BD", type: "expense", date: new Date().toISOString().slice(0, 10) });
  }

  function saveTransaction() {
    const amount = Number(txForm.amount || 0);
    if (!txForm.name || !amount || !txForm.date) return;
    const next = {
      id: txForm.id ?? Date.now(),
      name: txForm.name,
      category: txForm.category,
      amount,
      currency: txForm.currency || profile.currency || "BD",
      type: txForm.type,
      date: txForm.date,
    };
    setTransactions((prev) => (prev.some((t) => t.id === next.id) ? prev.map((t) => (t.id === next.id ? next : t)) : [...prev, next]));
    resetTxForm();
    setShowTxModal(false);
  }

  function editTransaction(tx) {
    setTxForm({
      id: tx.id,
      name: tx.name,
      category: tx.category,
      amount: String(tx.amount ?? ""),
      currency: tx.currency || profile.currency || "BD",
      type: tx.type,
      date: tx.date,
    });
    setShowTxModal(true);
  }

  function deleteTransaction(id) {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }

  function saveSubscription() {
    if (!subForm.name || !subForm.price || !subForm.renewDate) return;
    const next = { id: subForm.id ?? Date.now(), name: subForm.name, price: Number(subForm.price), renewDate: subForm.renewDate };
    setSubscriptions((prev) => (prev.some((s) => s.id === next.id) ? prev.map((s) => (s.id === next.id ? next : s)) : [...prev, next]));
    setSubForm({ id: null, name: "", price: "", renewDate: new Date().toISOString().slice(0, 10) });
    setShowSubModal(false);
  }

  function editSubscription(item) {
    setSubForm({ id: item.id, name: item.name, price: String(item.price), renewDate: item.renewDate });
    setShowSubModal(true);
  }

  function deleteSubscription(id) {
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
  }

  function saveGoal() {
    if (!goalForm.title || !goalForm.target) return;
    const next = { id: goalForm.id ?? Date.now(), title: goalForm.title, saved: Number(goalForm.saved || 0), target: Number(goalForm.target), dueMonths: Number(goalForm.dueMonths || 1) };
    setGoals((prev) => (prev.some((g) => g.id === next.id) ? prev.map((g) => (g.id === next.id ? next : g)) : [...prev, next]));
    setGoalForm({ id: null, title: "", saved: "", target: "", dueMonths: "" });
    setShowGoalModal(false);
  }

  function addCustomCategory() {
    const value = newCategory.trim();
    if (!value) return;
    if (allCategories.includes(value)) return;
    setCustomCategories((prev) => [...prev, value]);
    setNewCategory("");
  }

  function resetAllData(showSetup = true) {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(SUB_ALERTS_KEY);
    setProfile(emptyData.profile);
    setSalary(emptyData.salary);
    setPaydayDay(emptyData.paydayDay);
    setTransactions(emptyData.transactions);
    setSubscriptions(emptyData.subscriptions);
    setGoals(emptyData.goals);
    setTrip(emptyData.trip);
    setCustomCategories(emptyData.customCategories);
    setWelcomeForm({ name: "", monthlyBudget: "450", paydayDay: "1", currency: "BD", avatar: "" });
    setSubAlertModal({ open: false, items: [] });
    setShowWelcomeModal(showSetup);
  }

  function loadDemoData() {
    setProfile(demoData.profile);
    setSalary(demoData.salary);
    setPaydayDay(demoData.paydayDay);
    setTransactions(demoData.transactions);
    setSubscriptions(demoData.subscriptions);
    setGoals(demoData.goals);
    setTrip(demoData.trip);
    setCustomCategories(demoData.customCategories);
    setShowWelcomeModal(false);
  }

  function saveWelcomeSetup() {
    const name = welcomeForm.name.trim() || "User";
    const monthlyBudget = Number(welcomeForm.monthlyBudget || 0);
    const payday = Number(welcomeForm.paydayDay || 1);
    const avatar = (welcomeForm.avatar.trim() || name.slice(0, 2)).toUpperCase();
    const nextProfile = { name, monthlyBudget, paydayDay: payday, currency: welcomeForm.currency || "BD", avatar, setupDone: true };
    setProfile(nextProfile);
    setSalary(monthlyBudget);
    setPaydayDay(payday);
    setTransactions([]);
    setSubscriptions([]);
    setGoals([]);
    setTrip(emptyData.trip);
    setCustomCategories([]);
    localStorage.removeItem(SUB_ALERTS_KEY);
    setShowWelcomeModal(false);
  }

  return (
    <>
      <style>{`
        *{box-sizing:border-box}html,body,#root{margin:0;min-height:100%;width:100%}body{font-family:Inter,Arial,sans-serif;background:#f8fafc;color:#0f172a;overflow-x:hidden}button,input,select{font:inherit}button{cursor:pointer}.app-shell{min-height:100vh;padding:16px;background:radial-gradient(circle at top left,#e8f6ec,transparent 28%),radial-gradient(circle at bottom right,#efe8ff,transparent 30%),#f8fafc}.layout{max-width:1440px;margin:0 auto;display:grid;grid-template-columns:260px minmax(0,1fr) 320px;gap:24px;align-items:start}.sidebar,.main,.rightbar,.grid-two,.grid-main-right,.stats-grid,.right-stack,.card,.tx-item,.sub-item,.alert-item,.goal-item,.cost-row{min-width:0}.sidebar{background:rgba(255,255,255,.8);border:1px solid rgba(255,255,255,.7);border-radius:28px;padding:16px;box-shadow:0 8px 30px rgba(15,23,42,.06);backdrop-filter:blur(10px);display:flex;flex-direction:column;justify-content:space-between;gap:24px;position:sticky;top:16px}.brand{display:flex;gap:12px;align-items:center;margin-bottom:32px;padding:8px}.brand-icon,.icon-box{width:42px;height:42px;border-radius:16px;display:grid;place-items:center;flex-shrink:0}.brand-icon{background:#0f172a;color:white}.brand h1{margin:0;font-size:18px}.brand p{margin:2px 0 0;font-size:12px;color:#64748b}.side-list{display:grid;gap:8px}.side-item{display:flex;align-items:center;gap:12px;width:100%;padding:14px 16px;border:none;background:transparent;border-radius:18px;color:#64748b;transition:.2s ease}.side-item.active{background:#0f172a;color:white}.side-item:hover{background:#f1f5f9;color:#0f172a}.card{background:rgba(255,255,255,.84);border:1px solid rgba(255,255,255,.7);border-radius:28px;padding:20px;box-shadow:0 8px 30px rgba(15,23,42,.06);backdrop-filter:blur(10px);overflow:hidden}.soft-card{background:#f8fafc;border-color:#f1f5f9;box-shadow:none}.soft-title{margin:0;font-size:14px;font-weight:600}.score-row{margin-top:12px;display:flex;justify-content:space-between;align-items:center}.score{font-size:40px;font-weight:700}.pill{display:inline-flex;align-items:center;padding:8px 12px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap}.pill.green{background:#dcfce7;color:#15803d}.pill.dark{background:#0f172a;color:white}.pill.outline{border:1px solid #cbd5e1;color:#334155;background:white}.soft-text{margin:12px 0 0;font-size:12px;line-height:1.6;color:#64748b}.main{display:flex;flex-direction:column;gap:24px}.topbar{display:flex;justify-content:space-between;gap:16px;align-items:center;flex-wrap:wrap}.eyebrow{margin:0 0 8px;font-size:12px;letter-spacing:.2em;font-weight:700;color:#94a3b8}.topbar h2{margin:0;font-size:42px;line-height:1.05}.top-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.search-box{width:320px;max-width:100%;height:46px;display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.84);border:1px solid rgba(255,255,255,.7);border-radius:18px;padding:0 14px;box-shadow:0 8px 20px rgba(15,23,42,.04);color:#94a3b8}.search-box input{border:none;outline:none;background:transparent;width:100%;color:#0f172a;min-width:0}.dark-btn,.light-btn,.danger-btn,.icon-btn{border:none;border-radius:18px;display:inline-flex;align-items:center;gap:8px}.dark-btn{height:46px;background:#0f172a;color:white;padding:0 18px}.light-btn{background:#eef2ff;color:#3730a3;padding:10px 14px}.danger-btn{background:#fff1f2;color:#be123c;padding:10px 14px}.icon-btn{background:#f8fafc;color:#475569;padding:10px}.stats-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.stat-head{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;margin-bottom:18px}.muted{margin:0;font-size:14px;color:#64748b}.stat-head h3{margin:10px 0 0;font-size:30px;line-height:1.1;word-break:break-word}.icon-box{background:#f1f5f9;color:#334155}.icon-box.sky{background:#e0f2fe;color:#0369a1}.note{margin:0;font-size:14px;line-height:1.5}.note.good{color:#16a34a}.note.warn{color:#d97706}.tabs{display:flex;gap:10px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}.tabs::-webkit-scrollbar{display:none}.tab{white-space:nowrap;border:1px solid rgba(255,255,255,.7);background:rgba(255,255,255,.84);border-radius:18px;padding:10px 16px;color:#334155;flex-shrink:0}.tab.active{background:#0f172a;color:white}.grid-two{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:24px;align-items:start}.grid-main-right{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:24px;align-items:start}.right-stack{display:grid;gap:24px}.chart-card{min-height:390px}.card-head h3{margin:0;font-size:22px;line-height:1.2}.card-head p{margin:6px 0 0;color:#64748b;font-size:14px;line-height:1.5}.chart-wrap{height:300px;margin-top:10px;min-width:0}.pie-wrap{width:100%;max-width:260px;height:220px;margin:0 auto}.legend-list{display:grid;gap:12px;margin-top:10px}.legend-row,.between,.small-row,.cost-row,.total-row,.profile-row{display:flex;justify-content:space-between;align-items:center;gap:12px}.legend-left{display:flex;align-items:center;gap:8px;color:#475569;font-size:14px;min-width:0}.dot{width:10px;height:10px;border-radius:999px;flex-shrink:0}.stack{display:grid;gap:12px;margin-top:14px}.tx-item,.sub-item,.alert-item,.goal-item,.cost-row{border-radius:20px;background:rgba(248,250,252,.9);border:1px solid #f1f5f9;padding:14px}.tx-item,.sub-item{display:flex;justify-content:space-between;align-items:center;gap:12px}.tx-left{display:flex;align-items:center;gap:12px;min-width:0;flex:1}.tx-left>div:last-child{min-width:0}.tx-icon{width:42px;height:42px;border-radius:16px;display:grid;place-items:center;background:white;box-shadow:0 4px 14px rgba(15,23,42,.06);color:#334155;flex-shrink:0}.tx-icon.gray{background:#f1f5f9;box-shadow:none}.tx-name{margin:0;font-weight:600;line-height:1.4;word-break:break-word}.tx-meta,.type-label{margin:4px 0 0;color:#64748b;font-size:13px;line-height:1.5}.amount{font-weight:700;white-space:nowrap;flex-shrink:0}.green-text{color:#16a34a}.red-text{color:#ef4444}.small-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}.small-card{background:#f8fafc;border-radius:20px;padding:16px;min-width:0}.small-card p{margin:0;color:#64748b;font-size:13px;line-height:1.5}.small-card h4{margin:8px 0 0;font-size:28px;line-height:1.1;word-break:break-word}.progress{width:100%;height:12px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-top:10px}.progress-fill{height:100%;background:linear-gradient(90deg,#22c55e,#16a34a);border-radius:999px}.insight{display:flex;gap:10px;border-radius:20px;padding:14px;margin-top:12px;font-size:14px;line-height:1.6}.insight p{margin:0}.insight svg{flex-shrink:0;margin-top:2px}.insight.amber{background:#fffbeb;color:#92400e}.insight.green-bg{background:#ecfdf5;color:#166534}.insight.blue{background:#eff6ff;color:#1d4ed8}.insight.pink{background:#fff1f2;color:#be123c}.sub-right,.tx-right{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;flex-shrink:0}.cost-row .cap{text-transform:capitalize;color:#475569}.total-row{margin-top:4px;background:#0f172a;color:white;padding:16px;border-radius:20px}.trip-note{display:flex;gap:12px;align-items:center;margin-bottom:12px}.trip-text{margin:0;color:#475569;line-height:1.7}.rightbar{display:grid;gap:24px;position:sticky;top:16px}.alert-item{display:flex;gap:10px;align-items:flex-start;color:#475569}.alert-item p{margin:0;line-height:1.5}.day-grid{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}.day-box{width:44px;height:44px;border-radius:16px;display:grid;place-items:center;background:#ecfdf5;color:#15803d;font-size:14px;font-weight:700}.avatar{width:48px;height:48px;border-radius:999px;display:grid;place-items:center;background:#cbd5e1;color:#0f172a;font-weight:700;flex-shrink:0}.mobile-nav{display:none;margin-top:20px;background:rgba(255,255,255,.9);border:1px solid rgba(255,255,255,.7);border-radius:24px;padding:10px;box-shadow:0 8px 30px rgba(15,23,42,.06)}.mobile-item{border:none;background:transparent;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px;color:#475569;font-size:11px}.desktop-only{display:flex}.row-actions{display:flex;gap:8px;flex-wrap:wrap}.settings-grid,.form-grid{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))}.field{display:grid;gap:8px}.field label{font-size:13px;color:#64748b;font-weight:600}.field input,.field select{width:100%;border:1px solid #e2e8f0;background:white;border-radius:14px;padding:12px 14px;outline:none}.section-actions{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-top:10px}.helper{color:#64748b;font-size:13px;margin:0}.modal-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.35);display:grid;place-items:center;padding:16px;z-index:50}.modal-card{width:min(560px,100%);background:white;border-radius:24px;padding:20px;box-shadow:0 20px 60px rgba(15,23,42,.2)}.modal-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px}.modal-head h3{margin:0}.modal-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:16px}.empty{color:#64748b;font-size:14px;padding:18px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:18px}.welcome-actions{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:18px}@media (max-width:1500px){.layout{grid-template-columns:1fr}.desktop-only,.rightbar{display:none}.mobile-nav{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;position:sticky;bottom:10px;z-index:20}}@media (max-width:900px){.stats-grid,.grid-two,.grid-main-right,.small-cards,.settings-grid,.form-grid{grid-template-columns:1fr}.topbar h2{font-size:32px}.search-box{width:100%}}@media (max-width:640px){.app-shell{padding:12px}.card{border-radius:22px;padding:16px}.topbar h2{font-size:26px}.stat-head h3,.small-card h4{font-size:24px}.tx-item,.sub-item,.legend-row,.between,.small-row,.cost-row,.total-row,.profile-row,.section-actions,.welcome-actions{flex-direction:column;align-items:flex-start}.tx-right,.sub-right,.row-actions,.modal-actions{justify-content:flex-start}}
      `}</style>

      <div className="app-shell">
        <div className="layout">
          <aside className="sidebar desktop-only">
            <div>
              <div className="brand">
                <div className="brand-icon"><CircleDollarSign size={20} /></div>
                <div><h1>SalaryFlow</h1><p>Personal finance assistant</p></div>
              </div>
              <div className="side-list">
                <SidebarItem icon={LayoutDashboard} label="Dashboard" active={activeTab === "dashboard"} onClick={() => setActiveTab("dashboard")} />
                <SidebarItem icon={Receipt} label="Transactions" active={activeTab === "transactions"} onClick={() => setActiveTab("transactions")} />
                <SidebarItem icon={CreditCard} label="Subscriptions" active={activeTab === "subscriptions"} onClick={() => setActiveTab("subscriptions")} />
                <SidebarItem icon={BarChart3} label="Forecast" active={activeTab === "forecast"} onClick={() => setActiveTab("forecast")} />
                <SidebarItem icon={Plane} label="Trip Planner" active={activeTab === "trip"} onClick={() => setActiveTab("trip")} />
                <SidebarItem icon={Goal} label="Goals" active={activeTab === "goals"} onClick={() => setActiveTab("goals")} />
                <SidebarItem icon={Settings} label="Settings" active={activeTab === "settings"} onClick={() => setActiveTab("settings")} />
              </div>
            </div>
            <div className="card soft-card">
              <p className="soft-title">Budget Health Score</p>
              <div className="score-row">
                <span className="score">{budgetHealthScore}</span>
                <span className="pill green">{budgetHealthScore >= 80 ? "Good" : budgetHealthScore >= 60 ? "Okay" : "Watch"}</span>
              </div>
              <p className="soft-text">This score updates from your real spending, subscriptions, and goals.</p>
            </div>
          </aside>

          <main className="main">
            <div className="topbar">
              <div>
                <p className="eyebrow">LIVE DASHBOARD</p>
                <h2>{profile.name ? `${profile.name}'s money, actually working.` : "Your money, actually working."}</h2>
              </div>
              <div className="top-actions">
                <div className="search-box"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search transactions..." /></div>
                <button className="dark-btn" onClick={() => { resetTxForm(); setShowTxModal(true); }}><Plus size={16} /> Add transaction</button>
              </div>
            </div>

            <section className="stats-grid">
              <StatCard title="Monthly Salary" value={money(salary, currency)} note="Editable in Settings" icon={Wallet} />
              <StatCard title="Total Spent" value={money(monthlyExpenses, currency)} note={`${spentPct.toFixed(0)}% of salary used`} icon={TrendingDown} positive={false} />
              <StatCard title="Remaining" value={money(remaining, currency)} note={`Safe spending: ${money(Math.max(0, safeDaily), currency)}/day`} icon={TrendingUp} />
              <StatCard title="Subscriptions" value={money(monthlySubTotal, currency)} note="Recurring monthly payments" icon={CreditCard} positive={false} />
            </section>

            <div className="tabs">
              {[["dashboard","Dashboard"],["transactions","Transactions"],["subscriptions","Subscriptions"],["forecast","Forecast"],["trip","Trip Planner"],["goals","Goals"],["settings","Settings"]].map(([key,label]) => (
                <button key={key} className={activeTab === key ? "tab active" : "tab"} onClick={() => setActiveTab(key)}>{label}</button>
              ))}
            </div>

            {activeTab === "dashboard" && (
              <>
                <section className="grid-two">
                  <div className="card chart-card">
                    <div className="card-head"><div><h3>Spending Trend</h3><p>Your real expenses across the current month</p></div></div>
                    <div className="chart-wrap">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={spendingTrend}>
                          <defs><linearGradient id="areaSpend" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22c55e" stopOpacity={0.25} /><stop offset="100%" stopColor="#22c55e" stopOpacity={0} /></linearGradient></defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis dataKey="day" tickLine={false} axisLine={false} />
                          <YAxis tickLine={false} axisLine={false} />
                          <Tooltip />
                          <Area type="monotone" dataKey="spent" stroke="#16a34a" fill="url(#areaSpend)" strokeWidth={3} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="card">
                    <div className="card-head"><div><h3>Expense by Category</h3><p>Based on your actual entries</p></div></div>
                    <div className="pie-wrap">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={categoryData} innerRadius={62} outerRadius={88} paddingAngle={4} dataKey="value">
                            {categoryData.map((entry) => <Cell key={entry.name} fill={categoryColors[entry.name] || "#94a3b8"} />)}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="legend-list">
                      {categoryData.length ? categoryData.map((item) => <div key={item.name} className="legend-row"><div className="legend-left"><span className="dot" style={{ backgroundColor: categoryColors[item.name] || "#94a3b8" }} /><span>{item.name}</span></div><strong>{money(item.value, currency)}</strong></div>) : <div className="empty">No expense data yet.</div>}
                    </div>
                  </div>
                </section>

                <section className="grid-main-right">
                  <div className="card">
                    <div className="card-head"><div><h3>Recent Transactions</h3><p>Latest activity from your account</p></div></div>
                    <div className="stack">
                      {filteredTransactions.slice(0, 6).length ? filteredTransactions.slice(0, 6).map((tx) => <div key={tx.id} className="tx-item"><div className="tx-left"><div className="tx-icon"><IconForCategory category={tx.category} size={16} /></div><div><p className="tx-name">{tx.name}</p><p className="tx-meta">{tx.category} • {formatDate(tx.date)} • {money(tx.amount, tx.currency || currency)}</p></div></div><span className={tx.type === "income" ? "amount green-text" : "amount red-text"}>{tx.type === "income" ? "+" : "-"}{money(tx.amount, tx.currency || currency)}</span></div>) : <div className="empty">No transactions yet.</div>}
                    </div>
                  </div>

                  <div className="right-stack">
                    <div className="card">
                      <div className="card-head"><div><h3>Salary Status</h3><p>Stay on track until next payday</p></div></div>
                      <div className="small-row"><span>Spent</span><strong>{spentPct.toFixed(0)}%</strong></div>
                      <ProgressBar value={spentPct} />
                      <div className="small-cards"><div className="small-card"><p>Days left</p><h4>{daysLeft}</h4></div><div className="small-card"><p>Daily safe spend</p><h4>{money(Math.max(0, safeDaily), currency)}</h4></div></div>
                    </div>
                    <div className="card">
                      <div className="card-head"><div><h3>Smart Insights</h3><p>Live tips from your data</p></div></div>
                      <div className="insight amber"><AlertTriangle size={16} /><p>{insights[0]}</p></div>
                      <div className="insight green-bg"><CheckCircle2 size={16} /><p>{insights[1]}</p></div>
                      <div className="insight blue"><Clock3 size={16} /><p>{insights[2]}</p></div>
                    </div>
                  </div>
                </section>
              </>
            )}

            {activeTab === "transactions" && (
              <section className="card">
                <div className="section-actions"><div><h3 style={{ margin: 0 }}>All Transactions</h3><p className="helper">If type is income, it increases remaining. You can also add custom categories.</p></div><button className="dark-btn" onClick={() => { resetTxForm(); setShowTxModal(true); }}><Plus size={16} /> New transaction</button></div>
                <div className="stack">
                  {filteredTransactions.length ? filteredTransactions.map((tx) => <div key={tx.id} className="tx-item"><div className="tx-left"><div className="tx-icon gray"><IconForCategory category={tx.category} size={16} /></div><div><p className="tx-name">{tx.name}</p><p className="tx-meta">{tx.category} • {formatDate(tx.date)} • {tx.type} • {money(tx.amount, tx.currency || currency)}</p></div></div><div className="row-actions"><span className={tx.type === "income" ? "amount green-text" : "amount red-text"}>{tx.type === "income" ? "+" : "-"}{money(tx.amount, tx.currency || currency)}</span><button className="icon-btn" onClick={() => editTransaction(tx)}><Pencil size={16} /></button><button className="icon-btn" onClick={() => deleteTransaction(tx.id)}><Trash2 size={16} /></button></div></div>) : <div className="empty">No transactions found.</div>}
                </div>
              </section>
            )}

            {activeTab === "subscriptions" && (
              <section className="grid-main-right">
                <div className="card">
                  <div className="section-actions"><div><h3 style={{ margin: 0 }}>Subscription Manager</h3><p className="helper">Track renewals and edit recurring costs.</p></div><button className="dark-btn" onClick={() => { setSubForm({ id: null, name: "", price: "", renewDate: new Date().toISOString().slice(0, 10) }); setShowSubModal(true); }}><Plus size={16} /> Add subscription</button></div>
                  <div className="stack">
                    {subscriptions.length ? subscriptions.map((item) => <div key={item.id} className="sub-item"><div><p className="tx-name">{item.name}</p><p className="tx-meta">Monthly {money(item.price, currency)} • Renews {formatDate(item.renewDate)}</p></div><div className="sub-right"><span className="pill dark">{Math.max(0, daysUntil(item.renewDate))} days</span><button className="icon-btn" onClick={() => editSubscription(item)}><Pencil size={16} /></button><button className="icon-btn" onClick={() => deleteSubscription(item.id)}><Trash2 size={16} /></button></div></div>) : <div className="empty">No subscriptions yet.</div>}
                  </div>
                </div>
                <div className="right-stack">
                  <div className="card">
                    <div className="card-head"><div><h3>Reminder Summary</h3><p>Based on your saved subscriptions</p></div></div>
                    <div className="small-card"><p>Monthly total</p><h4>{money(monthlySubTotal, currency)}</h4></div>
                    <div className="small-card" style={{ marginTop: 12 }}><p>Yearly total</p><h4>{money(yearlySubTotal, currency)}</h4></div>
                    <div className="insight pink"><Bell size={16} /><p>Subscriptions that are 3 days away or less will trigger a warning popup once.</p></div>
                  </div>
                </div>
              </section>
            )}

            {activeTab === "forecast" && (
              <section className="grid-main-right">
                <div className="card chart-card">
                  <div className="card-head"><div><h3>Spending Forecast</h3><p>Projected from your previous monthly expenses</p></div></div>
                  <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><LineChart data={forecastData}><CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" /><XAxis dataKey="month" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} /><Tooltip /><Line type="monotone" dataKey="current" stroke="#94a3b8" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="forecast" stroke="#6366f1" strokeWidth={3} /></LineChart></ResponsiveContainer></div>
                </div>
                <div className="card">
                  <div className="card-head"><div><h3>Forecast Insights</h3><p>Real numbers from your data</p></div></div>
                  <div className="small-card"><p>Expected next month spending</p><h4>{money(forecastData[forecastData.length - 1]?.forecast || 0, currency)}</h4></div>
                  <div className="small-card" style={{ marginTop: 12 }}><p>Estimated yearly expenses</p><h4>{money(monthlyExpenses * 12, currency)}</h4></div>
                  <div className="insight green-bg"><p>Reducing current monthly spending by 10% could save you {money(monthlyExpenses * 1.2, currency)} per year.</p></div>
                </div>
              </section>
            )}

            {activeTab === "trip" && (
              <section className="grid-two">
                <div className="card">
                  <div className="card-head"><div><h3>Trip Budget Planner</h3><p>Edit your travel budget</p></div></div>
                  <div className="form-grid">
                    <div className="field"><label>Destination</label><input value={trip.destination} onChange={(e) => setTrip({ ...trip, destination: e.target.value })} /></div>
                    <div className="field"><label>Months to save</label><input type="number" value={trip.monthsToSave} onChange={(e) => setTrip({ ...trip, monthsToSave: Number(e.target.value || 1) })} /></div>
                    <div className="field"><label>Flight</label><input type="number" value={trip.flight} onChange={(e) => setTrip({ ...trip, flight: Number(e.target.value || 0) })} /></div>
                    <div className="field"><label>Hotel</label><input type="number" value={trip.hotel} onChange={(e) => setTrip({ ...trip, hotel: Number(e.target.value || 0) })} /></div>
                    <div className="field"><label>Food</label><input type="number" value={trip.food} onChange={(e) => setTrip({ ...trip, food: Number(e.target.value || 0) })} /></div>
                    <div className="field"><label>Transport</label><input type="number" value={trip.transport} onChange={(e) => setTrip({ ...trip, transport: Number(e.target.value || 0) })} /></div>
                    <div className="field"><label>Shopping</label><input type="number" value={trip.shopping} onChange={(e) => setTrip({ ...trip, shopping: Number(e.target.value || 0) })} /></div>
                    <div className="field"><label>Extra</label><input type="number" value={trip.extra} onChange={(e) => setTrip({ ...trip, extra: Number(e.target.value || 0) })} /></div>
                  </div>
                  <div className="stack">
                    {[["flight", trip.flight],["hotel", trip.hotel],["food", trip.food],["transport", trip.transport],["shopping", trip.shopping],["extra", trip.extra]].map(([key, value]) => <div key={key} className="cost-row"><span className="cap">{key}</span><strong>{money(value, currency)}</strong></div>)}
                    <div className="total-row"><span>Total trip cost</span><strong>{money(tripTotal, currency)}</strong></div>
                  </div>
                </div>
                <div className="right-stack">
                  <div className="card">
                    <div className="card-head"><div><h3>Trip Plan</h3><p>Save based on your target</p></div></div>
                    <div className="trip-note"><div className="icon-box sky"><Plane size={20} /></div><div><p className="tx-name">{trip.destination || "Trip"}</p><p className="tx-meta">Monthly target saving</p></div></div>
                    <p className="trip-text">To afford this trip in {trip.monthsToSave} months, save about <strong>{money(tripMonthlySave, currency)}</strong> every month. {remaining >= tripMonthlySave ? "This fits your current budget." : "This is above your current remaining balance."}</p>
                  </div>
                </div>
              </section>
            )}

            {activeTab === "goals" && (
              <section className="card">
                <div className="section-actions"><div><h3 style={{ margin: 0 }}>Savings Goals</h3><p className="helper">Create goals and update real progress.</p></div><button className="dark-btn" onClick={() => { setGoalForm({ id: null, title: "", saved: "", target: "", dueMonths: "" }); setShowGoalModal(true); }}><Plus size={16} /> Add goal</button></div>
                <div className="stack">
                  {goals.length ? goals.map((goal) => { const pct = goal.target > 0 ? (goal.saved / goal.target) * 100 : 0; return <div key={goal.id} className="goal-item"><div className="between"><div><p className="tx-name">{goal.title}</p><p className="tx-meta">Due in {goal.dueMonths} months</p></div><div className="row-actions"><span className="tx-meta">{money(goal.saved, currency)} / {money(goal.target, currency)}</span><button className="icon-btn" onClick={() => { setGoalForm({ id: goal.id, title: goal.title, saved: String(goal.saved), target: String(goal.target), dueMonths: String(goal.dueMonths) }); setShowGoalModal(true); }}><Pencil size={16} /></button><button className="icon-btn" onClick={() => setGoals((prev) => prev.filter((g) => g.id !== goal.id))}><Trash2 size={16} /></button></div></div><ProgressBar value={pct} /></div>; }) : <div className="empty">No goals yet.</div>}
                </div>
              </section>
            )}

            {activeTab === "settings" && (
              <section className="card">
                <div className="card-head"><div><h3>Settings</h3><p>Make the app match your real monthly life</p></div></div>
                <div className="settings-grid">
                  <div className="field"><label>Profile name</label><input value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} /></div>
                  <div className="field"><label>Avatar letters</label><input maxLength="2" value={profile.avatar} onChange={(e) => setProfile((p) => ({ ...p, avatar: e.target.value.toUpperCase() }))} /></div>
                  <div className="field"><label>Monthly salary</label><input type="number" value={salary} onChange={(e) => { const v = Number(e.target.value || 0); setSalary(v); setProfile((p) => ({ ...p, monthlyBudget: v })); }} /></div>
                  <div className="field"><label>Payday day of month</label><input type="number" min="1" max="31" value={paydayDay} onChange={(e) => { const v = Number(e.target.value || 1); setPaydayDay(v); setProfile((p) => ({ ...p, paydayDay: v })); }} /></div>
                  <div className="field"><label>Add custom category</label><input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Example: Gym" /></div>
                  <div className="field" style={{ alignSelf: "end" }}><label>&nbsp;</label><button className="dark-btn" onClick={addCustomCategory}><Plus size={16} /> Add category</button></div>
                </div>
                <div className="stack" style={{ marginTop: 16 }}>
                  {customCategories.length ? customCategories.map((cat) => <div key={cat} className="tx-item"><div className="tx-left"><div className="tx-icon gray"><Receipt size={16} /></div><div><p className="tx-name">{cat}</p><p className="tx-meta">Custom category</p></div></div><button className="icon-btn" onClick={() => setCustomCategories((prev) => prev.filter((c) => c !== cat))}><Trash2 size={16} /></button></div>) : <div className="empty">No custom categories yet.</div>}
                </div>
                <div className="section-actions" style={{ marginTop: 18 }}>
                  <p className="helper">Income transactions increase remaining. Subscriptions are deducted automatically.</p>
                  <div className="row-actions"><button className="light-btn" onClick={() => resetAllData(true)}><Save size={16} /> Reset app</button><button className="light-btn" onClick={loadDemoData}><Save size={16} /> Load demo</button></div>
                </div>
              </section>
            )}
          </main>

          <aside className="rightbar">
            <div className="card"><div className="card-head"><div><h3>Monthly Overview</h3><p>Fast summary of your financial position</p></div></div><div className="stack"><div className="small-card"><p>Income</p><h4>{money(monthlyIncome, currency)}</h4></div><div className="small-card"><p>Expenses</p><h4>{money(monthlyExpenses, currency)}</h4></div><div className="small-card"><p>Remaining</p><h4 className="green-text">{money(remaining, currency)}</h4></div></div></div>
            <div className="card"><div className="card-head"><div><h3>Upcoming Alerts</h3><p>Useful reminders before things happen</p></div></div><div className="stack">{subscriptions.length ? subscriptions.slice(0, 3).map((item) => <div key={item.id} className="alert-item"><Bell size={16} /><p>{item.name} renews on {formatDate(item.renewDate)}</p></div>) : <div className="empty">No upcoming alerts yet.</div>}</div></div>
            <div className="card"><div className="card-head"><div><h3>No-Spend Days</h3><p>Days you spent nothing this month</p></div></div><div className="day-grid">{noSpendDays.length ? noSpendDays.map((day) => <div key={day} className="day-box">{day}</div>) : <div className="empty">Add some expenses to track no-spend days.</div>}</div></div>
            <div className="card"><div className="card-head"><div><h3>Profile</h3></div></div><div className="profile-row"><div className="avatar">{profile.avatar || "US"}</div><div><p className="tx-name">{profile.name || "User"}</p><p className="tx-meta">Saving with more clarity</p></div></div></div>
          </aside>
        </div>

        <div className="mobile-nav">
          {[["dashboard", "Home", LayoutDashboard],["transactions", "Tx", Receipt],["subscriptions", "Subs", CreditCard],["trip", "Trip", Plane],["goals", "Goals", Goal],["settings", "Set", Settings]].map(([key, label, Icon]) => <button key={key} className="mobile-item" onClick={() => setActiveTab(key)}><Icon size={16} /><span>{label}</span></button>)}
        </div>
      </div>

      <Modal open={showTxModal} title={txForm.id ? "Edit transaction" : "Add transaction"} onClose={() => setShowTxModal(false)}>
        <div className="form-grid">
          <div className="field"><label>Name</label><input value={txForm.name} onChange={(e) => setTxForm({ ...txForm, name: e.target.value })} /></div>
          <div className="field"><label>Amount</label><input type="number" value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} /></div>
          <div className="field"><label>Category</label><select value={txForm.category} onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}>{allCategories.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          <div className="field"><label>Type</label><select value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: e.target.value })}><option value="expense">Expense</option><option value="income">Income</option></select></div>
          <div className="field"><label>Date</label><input type="date" value={txForm.date} onChange={(e) => setTxForm({ ...txForm, date: e.target.value })} /></div>
        </div>
        <div className="modal-actions"><button className="icon-btn" onClick={() => setShowTxModal(false)}>Cancel</button><button className="dark-btn" onClick={saveTransaction}>Save</button></div>
      </Modal>

      <Modal open={showSubModal} title={subForm.id ? "Edit subscription" : "Add subscription"} onClose={() => setShowSubModal(false)}>
        <div className="form-grid">
          <div className="field"><label>Name</label><input value={subForm.name} onChange={(e) => setSubForm({ ...subForm, name: e.target.value })} /></div>
          <div className="field"><label>Monthly price</label><input type="number" value={subForm.price} onChange={(e) => setSubForm({ ...subForm, price: e.target.value })} /></div>
          <div className="field"><label>Renew date</label><input type="date" value={subForm.renewDate} onChange={(e) => setSubForm({ ...subForm, renewDate: e.target.value })} /></div>
        </div>
        <div className="modal-actions"><button className="icon-btn" onClick={() => setShowSubModal(false)}>Cancel</button><button className="dark-btn" onClick={saveSubscription}>Save</button></div>
      </Modal>

      <Modal open={showGoalModal} title={goalForm.id ? "Edit goal" : "Add goal"} onClose={() => setShowGoalModal(false)}>
        <div className="form-grid">
          <div className="field"><label>Title</label><input value={goalForm.title} onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })} /></div>
          <div className="field"><label>Saved</label><input type="number" value={goalForm.saved} onChange={(e) => setGoalForm({ ...goalForm, saved: e.target.value })} /></div>
          <div className="field"><label>Target</label><input type="number" value={goalForm.target} onChange={(e) => setGoalForm({ ...goalForm, target: e.target.value })} /></div>
          <div className="field"><label>Due in months</label><input type="number" value={goalForm.dueMonths} onChange={(e) => setGoalForm({ ...goalForm, dueMonths: e.target.value })} /></div>
        </div>
        <div className="modal-actions"><button className="icon-btn" onClick={() => setShowGoalModal(false)}>Cancel</button><button className="dark-btn" onClick={saveGoal}>Save</button></div>
      </Modal>

      <Modal open={showWelcomeModal} title="Welcome to SalaryFlow" onClose={() => {}} closable={false}>
        <p className="helper" style={{ marginBottom: 14 }}>New users start with an empty account. Add your profile and budget first.</p>
        <div className="form-grid">
          <div className="field"><label>Profile name</label><input value={welcomeForm.name} onChange={(e) => setWelcomeForm({ ...welcomeForm, name: e.target.value })} placeholder="Name" /></div>
          <div className="field"><label>Avatar letters</label><input maxLength="2" value={welcomeForm.avatar} onChange={(e) => setWelcomeForm({ ...welcomeForm, avatar: e.target.value.toUpperCase() })} placeholder="AJ" /></div>
          <div className="field"><label>Monthly salary / budget</label><input type="number" value={welcomeForm.monthlyBudget} onChange={(e) => setWelcomeForm({ ...welcomeForm, monthlyBudget: e.target.value })} /></div>
          <div className="field"><label>Payday day of month</label><input type="number" min="1" max="31" value={welcomeForm.paydayDay} onChange={(e) => setWelcomeForm({ ...welcomeForm, paydayDay: e.target.value })} /></div>
          <div className="field"><label>Currency</label><select value={welcomeForm.currency} onChange={(e) => setWelcomeForm({ ...welcomeForm, currency: e.target.value })}><option value="BD">BD</option><option value="SAR">SAR</option><option value="AED">AED</option><option value="KWD">KWD</option><option value="USD">USD</option></select></div>
        </div>
        <div className="welcome-actions"><button className="light-btn" onClick={loadDemoData}><Save size={16} /> Load demo data</button><button className="dark-btn" onClick={saveWelcomeSetup}>Start with empty account</button></div>
      </Modal>

      <Modal open={subAlertModal.open} title="Subscription warning" onClose={() => setSubAlertModal({ open: false, items: [] })}>
        <div className="stack">
          {subAlertModal.items.map((item) => <div key={item.id} className="alert-item"><AlertTriangle size={16} /><p><strong>{item.name}</strong> renews in {Math.max(0, daysUntil(item.renewDate))} day(s) on {formatDate(item.renewDate)}.</p></div>)}
        </div>
        <div className="modal-actions"><button className="dark-btn" onClick={() => setSubAlertModal({ open: false, items: [] })}>Okay</button></div>
      </Modal>
    </>
  );
}
