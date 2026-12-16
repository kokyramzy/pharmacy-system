import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

const API = "http://127.0.0.1:8000/items";
const emptyForm = { name: "", price: "", quantity: "", expiry_date: "" };
const LOW_STOCK = 10;
const SOON_DAYS = 90;

const daysLeft = (date) =>
  Math.ceil((new Date(date) - new Date().setHours(0, 0, 0, 0)) / 86400000);

const ICONS = {
  pill: "M10.5 20.5a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7l-10 10zM8.5 8.5l7 7",
  box: "M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8",
  coin: "M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
  clock: "M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z",
  plus: "M12 5v14M5 12h14",
  trash: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6",
  search: "M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z",
};

const Icon = ({ name, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
);

export default function App() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [toast, setToast] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const loadItems = async () => {
    try {
      const res = await axios.get(API);
      setItems(res.data);
      setError("");
    } catch {
      setError("مقدرتش أوصل للسيرفر، اتأكدي إن الباك إند شغّال.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post(API, {
        name: form.name.trim(),
        price: Number(form.price),
        quantity: Number(form.quantity),
        expiry_date: form.expiry_date,
      });
      setForm(emptyForm);
      await loadItems();
      showToast("تمت إضافة الصنف بنجاح");
    } catch {
      setError("حصلت مشكلة وإحنا بنضيف الصنف.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await axios.delete(`${API}/${toDelete.id}`);
      setToDelete(null);
      await loadItems();
      showToast("تم حذف الصنف");
    } catch {
      setToDelete(null);
      setError("حصلت مشكلة وإحنا بنحذف الصنف.");
    }
  };

  const filtered = useMemo(
    () =>
      items.filter((i) =>
        i.name.toLowerCase().includes(search.trim().toLowerCase())
      ),
    [items, search]
  );

  const totalQty = items.reduce((s, i) => s + i.quantity, 0);
  const totalValue = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const soon = items.filter((i) => daysLeft(i.expiry_date) <= SOON_DAYS).length;

  const stats = [
    { icon: "pill", label: "عدد الأصناف", value: items.length, cls: "c1" },
    { icon: "box", label: "إجمالي الكمية", value: totalQty, cls: "c2" },
    {
      icon: "coin",
      label: "إجمالي القيمة",
      value: totalValue.toLocaleString("en-US", { maximumFractionDigits: 2 }),
      cls: "c3",
    },
    { icon: "clock", label: "قاربت على الانتهاء", value: soon, cls: "c4" },
  ];

  return (
    <div className="layout" dir="rtl">
      <header className="navbar">
        <div className="nav-inner">
          <div className="brand">
            <span className="logo"><Icon name="pill" size={22} /></span>
            <div>
              <strong>فارما</strong>
              <small>إدارة الصيدلية</small>
            </div>
          </div>
          <div className="nav-date">
            {new Date().toLocaleDateString("ar-EG", {
              weekday: "long", day: "numeric", month: "long", year: "numeric",
            })}
          </div>
        </div>
      </header>

      <div className="main">
        <div className="page-head">
          <h1>المخزون</h1>
          <p>إدارة الأصناف ومتابعة الكميات</p>
        </div>

        <main className="content" id="inventory">
          <section className="stats">
            {stats.map((s) => (
              <div className={`stat ${s.cls}`} key={s.label}>
                <div className="stat-icon"><Icon name={s.icon} /></div>
                <div>
                  <span>{s.label}</span>
                  <b>{s.value}</b>
                </div>
              </div>
            ))}
          </section>

          <section className="panel">
            <div className="panel-title">
              <h2>إضافة صنف جديد</h2>
              <p>املي البيانات التالية لتسجيل صنف في المخزون</p>
            </div>
            <form className="form" onSubmit={handleSubmit}>
              <label>
                اسم الصنف
                <input name="name" 
                  value={form.name} onChange={handleChange} required />
              </label>
              <label>
                السعر
                <input name="price" type="number" step="0.01" min="0"
                  placeholder="0.00" value={form.price}
                  onChange={handleChange} required />
              </label>
              <label>
                الكمية
                <input name="quantity" type="number" min="0" placeholder="0"
                  value={form.quantity} onChange={handleChange} required />
              </label>
              <label>
                تاريخ الانتهاء
                <input name="expiry_date" type="date" value={form.expiry_date}
                  onChange={handleChange} required />
              </label>
              <button className="btn primary" type="submit" disabled={saving}>
                <Icon name="plus" size={16} />
                {saving ? "جاري الحفظ..." : "إضافة"}
              </button>
            </form>
          </section>

          {error && <div className="alert">{error}</div>}

          <section className="panel">
            <div className="panel-head">
              <div className="panel-title">
                <h2>قائمة الأصناف</h2>
                <p>{filtered.length} صنف</p>
              </div>
              <div className="search-box">
                <Icon name="search" size={16} />
                <input type="search" placeholder="ابحثي باسم الصنف"
                  value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>الاسم</th>
                    <th>السعر</th>
                    <th>الكمية</th>
                    <th>تاريخ الانتهاء</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="6" className="empty">جاري التحميل...</td></tr>
                  ) : filtered.length === 0 ? (
                    <tr><td colSpan="6" className="empty">لا توجد أصناف</td></tr>
                  ) : (
                    filtered.map((item) => (
                      <tr key={item.id}>
                        <td data-label="#" className="muted">{item.id}</td>
                        <td data-label="الاسم" className="name">{item.name}</td>
                        <td data-label="السعر">{item.price}</td>
                        <td data-label="الكمية">
                          {item.quantity}
                          {item.quantity <= LOW_STOCK && (
                            <span className="tag">منخفض</span>
                          )}
                        </td>
                        <td data-label="تاريخ الانتهاء">{item.expiry_date}</td>
                        <td data-label="" className="actions">
                          <button className="icon-btn" title="حذف"
                            onClick={() => setToDelete(item)}>
                            <Icon name="trash" size={16} /> حذف
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {toDelete && (
        <div className="overlay" onClick={() => setToDelete(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon"><Icon name="trash" size={22} /></div>
            <h3>حذف الصنف</h3>
            <p>
              هل أنتِ متأكدة إنك عايزة تحذفي <b>{toDelete.name}</b>؟
              لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="modal-actions">
              <button className="btn" onClick={() => setToDelete(null)}>
                إلغاء
              </button>
              <button className="btn danger-solid" onClick={confirmDelete}>
                حذف
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}