"use strict";

/* ============ فاکتور ساز — منطق فرم و پیش‌نمایش ============ */

const FA = "۰۱۲۳۴۵۶۷۸۹";
const faDigits = s => String(s).replace(/[0-9]/g, d => FA[+d]);

const DEFAULTS = {
  title: "لوازم خانه و آشپزخانه",
  docTitle: "فاکتور فروش",
  phones: "۳۴۴۴۸۱۹۳۵-۳۴۴۴۷۸۱۱۹-۳۴۴۴۷۸۱۰۷",
  logoData: null,
  serial: "10265010",
  date: "1405/09/14",
  user: "زینب ظاهری عیده وند",
  accountingCode: "106450",
  orderNo: "",
  customerName: "خانم نسرت کیانپور راکی",
  customerPhone: "093288440675",
  customerAddress: "کوی ملت خ۲۰ایبال فوقی اول پ۳ ساختمان گلدلا",
  customerCode: "30010592",
  customerGroup: "پنل (مکت الکترونیک)",
  nationalId: "18414622918",
  referrerName: "",
  agent: "ابراهیم سعدونی - پیراسته",
  items: [
    { code: "108871", name: "دانتری جاربرقی ۲۴۰۰ وات ۷۰۷ نوک ماداک- نقره ای", src: "شعبه اقبال", qty: 1, unit: "دستگاه", price: 310800000, tax: 0 }
  ],
  discount: 0,
  balance: 0,
  notes: "بنگل (مکت الکترونیک)- اقساط ۱۲ ماهه- مبلغ هر قسط ۲۵/۲۲۴/۰۰۰ ریال- مبلغ کل بدهی ۴۲۲/۶۸۸/۰۰۰ ریال",
  bullets: [
    "هزینه حمل به عهده خریدار میباشد.",
    "شرایط گارانتی و خدمات برابر شرایط و مقررات شرکت سازنده میباشد.",
    "کالا تا پایان تحویل حساب کلی به رسمی شناخته شده و متعاقباً دریافت میگردد.",
    "بهره‌مندی از مزایای گارانتی مستلزم دریافت کارت گارانتی از طرف شرکت سازنده میباشد."
  ],
  showBullets: [true, true, true, true],
  acceptText: "امضاء فاکتور توسط خریدار به منزله پذیرش شرایط فوق میباشد ."
};

const STORE_KEY = "factor-saz:data";
const ZOOM_KEY = "factor-saz:zoom";

/* ---------- مبلغ به حروف ---------- */
function numToFaWords(n) {
  n = Math.round(Math.abs(+n || 0));
  if (!n) return "صفر ریال";
  const y = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
  const teen = ["ده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"];
  const ten = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
  const hund = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
  const scale = ["", " هزار", " میلیون", " میلیارد", " تریلیون"];
  function three(x) {
    const p = [];
    const h = Math.floor(x / 100), r = x % 100;
    if (h) p.push(hund[h]);
    if (r >= 10 && r < 20) p.push(teen[r - 10]);
    else {
      const t = Math.floor(r / 10), o = r % 10;
      if (t) p.push(ten[t]);
      if (o) p.push(y[o]);
    }
    return p.join(" و ");
  }
  const chunks = []; let i = 0;
  while (n) { chunks.push(n % 1000); n = Math.floor(n / 1000); i++; }
  const words = [];
  for (let k = chunks.length - 1; k >= 0; k--) if (chunks[k]) words.push(three(chunks[k]) + scale[k]);
  return words.join(" و ") + " ریال";
}

const moneyFmt = n => faDigits(String(Math.round(Math.abs(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, "."));

/* ---------- وضعیت ---------- */
let data = load();

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) {}
  return normalize(null);
}
function normalize(d) {
  const out = Object.assign({}, DEFAULTS, d || {});
  if (!Array.isArray(out.items) || !out.items.length) out.items = [Object.assign({}, DEFAULTS.items[0])];
  out.items = out.items.map(it => ({
    code: it.code || "", name: it.name || "", src: it.src || "",
    qty: it.qty ?? 1, unit: it.unit || "", price: +it.price || 0, tax: it.tax || 0
  }));
  out.showBullets = Array.isArray(out.showBullets) && out.showBullets.length === 4 ? out.showBullets : [true, true, true, true];
  return out;
}
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(data)); }

/* ---------- اتصال فیلدهای متنی ---------- */
const TEXT_FIELDS = [
  "title", "docTitle", "phones", "serial", "date", "user", "accountingCode", "orderNo",
  "customerName", "customerPhone", "customerAddress", "customerCode", "customerGroup",
  "nationalId", "referrerName", "agent", "notes", "acceptText"
];
const NUM_FIELDS = ["discount", "balance"];

let updateTimer = null;
function scheduleUpdate() {
  clearTimeout(updateTimer);
  updateTimer = setTimeout(update, 120);
}

for (const k of TEXT_FIELDS) {
  const el = document.getElementById("f-" + k);
  el.value = data[k] || "";
  el.addEventListener("input", () => { data[k] = el.value; scheduleUpdate(); });
}
for (const k of NUM_FIELDS) {
  const el = document.getElementById("f-" + k);
  el.value = data[k] || 0;
  el.addEventListener("input", () => { data[k] = +el.value || 0; scheduleUpdate(); });
}

/* ---------- لوگو ---------- */
let logoData = data.logoData || null;
const logoPreview = document.getElementById("logoPreview");
logoPreview.src = logoData || "../invoice/assets/logo.png";
document.getElementById("btnLogo").addEventListener("click", async () => {
  const d = await window.api.chooseLogo();
  if (d) { logoData = d; logoPreview.src = d; scheduleUpdate(); }
});
document.getElementById("btnLogoReset").addEventListener("click", () => {
  logoData = null; logoPreview.src = "../invoice/assets/logo.png"; scheduleUpdate();
});

/* ---------- تاریخ امروز (شمسی) ---------- */
document.getElementById("btnToday").addEventListener("click", () => {
  try {
    const f = new Intl.DateTimeFormat("fa-IR-u-nu-latn", { year: "numeric", month: "2-digit", day: "2-digit" });
    const parts = f.formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const val = `${get("year")}/${get("month")}/${get("day")}`;
    data.date = val;
    document.getElementById("f-date").value = val;
    update();
  } catch (e) {}
});

/* ---------- اقلام ---------- */
const itemsEditor = document.getElementById("itemsEditor");
const ITEM_FIELDS = [
  ["name", "نام کالا", "text", "span2"],
  ["code", "کد کالا", "text", ""],
  ["src", "از محل", "text", ""],
  ["qty", "تعداد", "number", ""],
  ["unit", "واحد", "text", ""],
  ["price", "مبلغ فی (ریال)", "number", ""],
  ["tax", "(ت)%", "number", ""]
];

function renderItems() {
  itemsEditor.innerHTML = "";
  data.items.forEach((it, idx) => {
    const box = document.createElement("div");
    box.className = "item-row";
    for (const [k, label, type, cls] of ITEM_FIELDS) {
      const lab = document.createElement("label");
      lab.className = "f " + cls;
      const span = document.createElement("span");
      span.textContent = label;
      const inp = document.createElement("input");
      inp.type = type;
      inp.value = it[k];
      if (type === "number") { inp.min = 0; inp.step = k === "price" ? 1000 : 1; }
      inp.addEventListener("input", () => {
        data.items[idx][k] = type === "number" ? (+inp.value || 0) : inp.value;
        scheduleUpdate();
      });
      lab.append(span, inp);
      box.appendChild(lab);
    }
    const del = document.createElement("button");
    del.type = "button";
    del.className = "del";
    del.title = "حذف قلم";
    del.setAttribute("aria-label", "حذف قلم " + (idx + 1));
    del.textContent = "×";
    del.addEventListener("click", () => {
      data.items.splice(idx, 1);
      if (!data.items.length) data.items.push({ code: "", name: "", src: "", qty: 1, unit: "", price: 0, tax: 0 });
      renderItems();
      update();
    });
    box.appendChild(del);
    itemsEditor.appendChild(box);
  });
}
renderItems();

document.getElementById("btnAddItem").addEventListener("click", () => {
  data.items.push({ code: "", name: "", src: "", qty: 1, unit: "دستگاه", price: 0, tax: 0 });
  renderItems();
  update();
  itemsEditor.lastElementChild.scrollIntoView({ behavior: "smooth", block: "center" });
});

/* ---------- بندها ---------- */
const bulletsEditor = document.getElementById("bulletsEditor");
function renderBullets() {
  bulletsEditor.innerHTML = "";
  data.bullets.forEach((b, i) => {
    const lab = document.createElement("label");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = data.showBullets[i] !== false;
    cb.addEventListener("change", () => { data.showBullets[i] = cb.checked; update(); });
    const span = document.createElement("span");
    span.textContent = b;
    lab.append(cb, span);
    bulletsEditor.appendChild(lab);
  });
}
renderBullets();

/* ---------- محاسبه و ارسال به پیش‌نمایش ---------- */
const preview = document.getElementById("preview");
const tSum = document.getElementById("t-sum");
const tPayable = document.getElementById("t-payable");
const tWords = document.getElementById("t-words");

function collect() {
  const d = Object.assign({}, data, { logoData: logoData });
  return d;
}

function update() {
  const t = data.items.reduce((a, it) => a + (+it.qty || 0) * (+it.price || 0), 0);
  const payable = t - (+data.discount || 0);
  tSum.textContent = moneyFmt(t);
  tPayable.textContent = moneyFmt(payable);
  tWords.textContent = numToFaWords(payable);
  preview.contentWindow.postMessage({ type: "set-invoice", data: collect() }, "*");
  save();
}

/* ---------- پیش‌نمایش ---------- */
preview.src = "../invoice/invoice.html";

let zoom = 100;
try { zoom = +localStorage.getItem(ZOOM_KEY) || 100; } catch (e) {}
const zVal = document.getElementById("zVal");
const paperWrap = document.getElementById("paperWrap");

function applyZoom() {
  zVal.textContent = faDigits(zoom) + "٪";
  paperWrap.style.transform = `scale(${zoom / 100})`;
  paperWrap.style.transformOrigin = "top center";
  paperWrap.style.marginBottom = zoom < 100 ? `${(zoom / 100 - 1) * 794}px` : "";
  localStorage.setItem(ZOOM_KEY, zoom);
}
document.getElementById("zIn").addEventListener("click", () => { zoom = Math.min(200, zoom + 10); applyZoom(); });
document.getElementById("zOut").addEventListener("click", () => { zoom = Math.max(50, zoom - 10); applyZoom(); });

preview.addEventListener("load", () => {
  preview.contentWindow.postMessage({ type: "set-invoice", data: collect() }, "*");
});

/* ---------- چاپ و PDF ---------- */
const toast = document.getElementById("toast");
let toastTimer = null;
function notify(msg, err) {
  toast.textContent = msg;
  toast.className = "toast show" + (err ? " err" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = "toast"; }, 3200);
}

function busy(btn, on) {
  btn.disabled = on;
  btn.style.opacity = on ? "0.6" : "";
}

document.getElementById("btnPrint").addEventListener("click", async ev => {
  const b = ev.currentTarget;
  busy(b, true);
  try { await window.api.printInvoice(collect()); notify("چاپ ارسال شد."); }
  catch (e) { notify("خطا در چاپ: " + e.message, true); }
  busy(b, false);
});

document.getElementById("btnPrintDialog").addEventListener("click", async ev => {
  const b = ev.currentTarget;
  busy(b, true);
  try { await window.api.printInvoiceDialog(collect()); notify("چاپ ارسال شد."); }
  catch (e) { notify("خطا در چاپ: " + e.message, true); }
  busy(b, false);
});

document.getElementById("btnPdf").addEventListener("click", async ev => {
  const b = ev.currentTarget;
  busy(b, true);
  try {
    const r = await window.api.savePdf(collect());
    if (r.ok) notify("PDF ذخیره شد: " + r.filePath);
  } catch (e) { notify("خطا در ذخیره PDF: " + e.message, true); }
  busy(b, false);
});

/* ---------- بازنشانی ---------- */
document.getElementById("btnReset").addEventListener("click", () => {
  if (!confirm("همه‌ی مقادیر به نمونه‌ی اولیه برگردد؟")) return;
  data = normalize(null);
  logoData = null;
  for (const k of TEXT_FIELDS) document.getElementById("f-" + k).value = data[k] || "";
  for (const k of NUM_FIELDS) document.getElementById("f-" + k).value = data[k] || 0;
  logoPreview.src = "../invoice/assets/logo.png";
  renderItems();
  renderBullets();
  update();
});

/* ---------- شروع ---------- */
applyZoom();
update();
