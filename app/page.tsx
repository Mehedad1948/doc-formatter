"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type ReactNode } from "react";
import { defaults, example, fragment, htmlDocument, parseDocx, parseHtml, parseText, plainText, type Block, type Settings, type Sheet, type Table } from "@/lib/formatter";

const paths: Record<string, ReactNode> = {
  grid: <><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 9v12M15 9v12M3 15h18"/></>,
  file: <><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z"/><path d="M13 3v7h7M8 14h8M8 17h5"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  upload: <><path d="M12 16V4m-5 5 5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></>,
  download: <><path d="M12 4v12m-5-5 5 5 5-5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></>,
  clipboard: <><rect x="7" y="3" width="10" height="4" rx="1"/><path d="M7 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M8 12h8m-8 4h6"/></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
  code: <><path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/></>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  shield: <><path d="M12 22S4 18 4 11V5l8-3 8 3v6c0 7-8 11-8 11Z"/><path d="m9 12 2 2 4-4"/></>,
  settings: <><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="currentColor"/><circle cx="15" cy="17" r="3" fill="currentColor"/></>,
  chev: <path d="m9 18 6-6-6-6"/>,
  monitor: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></>,
  moon: <path d="M20.9 13.35A9 9 0 0 1 10.65 3.1a9 9 0 1 0 10.25 10.25Z"/>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></>,
  edit: <><path d="m15 4 5 5M4 20l5-1L21 7l-4-4L5 15z"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  reset: <><path d="M3 12a9 9 0 1 1 3 6M3 4v8h8"/></>,
  document: <><path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h8"/></>,
};
function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const storageKey = "tableform-workspaces-v1";
const themeStorageKey = "tableform-theme";
const newSheet = (name = "برگه بدون عنوان", blocks: Block[] = []): Sheet => ({ id: crypto.randomUUID(), name, blocks, settings: { ...defaults }, selected: -1 });

function ThemeToggle() {
  const [dark, setDark] = useState(false);

  function applyTheme(isDark: boolean) {
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark ? "#15221e" : "#16745c");
    setDark(isDark);
  }

  useEffect(() => {
    const preference = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      let stored: string | null = null;
      try { stored = localStorage.getItem(themeStorageKey); } catch { /* use system preference */ }
      applyTheme(stored === "dark" || (stored !== "light" && preference.matches));
    };
    const timer = window.setTimeout(sync, 0);
    preference.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => {
      clearTimeout(timer);
      preference.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function toggle() {
    const next = document.documentElement.dataset.theme !== "dark";
    applyTheme(next);
    try { localStorage.setItem(themeStorageKey, next ? "dark" : "light"); } catch { /* theme still works */ }
  }

  return <button type="button" className="button theme-toggle" onClick={toggle} aria-label="تم تیره" aria-pressed={dark} title={dark ? "تغییر به تم روشن" : "تغییر به تم تیره"}><span className="theme-moon"><Icon name="moon" size={19}/></span><span className="theme-sun"><Icon name="sun" size={19}/></span></button>;
}

function Switch({ title, description, checked, onChange }: { title: string; description: string; checked: boolean; onChange: () => void }) {
  return <label className="setting-toggle"><span><strong>{title}</strong><small>{description}</small></span><input type="checkbox" checked={checked} onChange={onChange}/><span className="switch" aria-hidden="true"/></label>;
}

export default function Home() {
  const [sheets, setSheets] = useState<Sheet[]>([example]);
  const [activeId, setActiveId] = useState(example.id);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(true);
  const [view, setView] = useState<"preview" | "code">("preview");

  const [draft, setDraft] = useState("");
  const [pastedBlocks, setPastedBlocks] = useState<Block[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [offlineReady, setOfflineReady] = useState(false);
  const [online, setOnline] = useState(true);
  const [showInstall, setShowInstall] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const sheet = sheets.find(s => s.id === activeId) || sheets[0];
  const tables = sheet.blocks.flatMap((b, index) => b.kind === "table" ? [{ table: b, index }] : []);
  const selectedTable = sheet.blocks[sheet.selected]?.kind === "table" ? sheet.blocks[sheet.selected] as Table : undefined;
  const blocks = selectedTable ? [selectedTable] : sheet.blocks;
  const format = sheet.settings.output || "document";
  const output = format === "document" ? htmlDocument(blocks, sheet.settings, sheet.name) : fragment(blocks, sheet.settings);
  const preview = htmlDocument(blocks, { ...sheet.settings, inline: true }, sheet.name).replace("margin: 32px;", "margin: 0;");
  const rowCount = tables.reduce((count, item) => count + item.table.rows.length, 0);
  const [editingName, setEditingName] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = JSON.parse(localStorage.getItem(storageKey) || "null");
        if (stored?.sheets?.length && stored.sheets.every((s: Sheet) => Array.isArray(s.blocks) && s.settings && typeof s.id === "string")) {
          setSheets(stored.sheets);
          setActiveId(stored.activeId);
        }
      } catch { setSaved(false); }
      setLoaded(true);
      setOnline(navigator.onLine);
    }, 0);
    const updateOnline = () => setOnline(navigator.onLine);
    const onInstall = (event: Event) => { event.preventDefault(); setInstall(event as InstallEvent); };
    const installed = () => { setInstall(null); setShowInstall(false); };
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    window.addEventListener("beforeinstallprompt", onInstall);
    window.addEventListener("appinstalled", installed);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then(() => setOfflineReady(true)).catch(() => setOfflineReady(false));
    }
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
      window.removeEventListener("beforeinstallprompt", onInstall);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const timer = window.setTimeout(() => {
      try { localStorage.setItem(storageKey, JSON.stringify({ sheets, activeId })); setSaved(true); }
      catch { setSaved(false); }
    }, 100);
    return () => clearTimeout(timer);
  }, [sheets, activeId, loaded]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4200);
    return () => clearTimeout(timer);
  }, [notice]);

  function updateSheet(update: Partial<Sheet>) {
    setSheets(current => current.map(s => s.id === sheet.id ? { ...s, ...update } : s));
  }
  function setting<K extends keyof Settings>(key: K, value: Settings[K]) {
    updateSheet({ settings: { ...sheet.settings, [key]: value } });
  }
  function addSheet(name?: string, content?: Block[]) {
    const next = newSheet(name, content);
    if (content) next.selected = content.findIndex(b => b.kind === "table");
    setSheets(current => [...current, next]);
    setActiveId(next.id);
    setView("preview");
    setDraft("");
    setPastedBlocks(null);
  }
  function closeSheet(id: string) {
    const closing = sheets.find(s => s.id === id);
    if (closing?.blocks.length && id !== "example" && !window.confirm(`برگه «${closing.name}» بسته و فضای کاری ذخیره‌شده حذف شود؟`)) return;
    const remaining = sheets.filter(s => s.id !== id);
    if (!remaining.length) remaining.push(newSheet());
    setSheets(remaining);
    if (id === sheet.id) setActiveId(remaining[0].id);
  }
  async function importFile(file?: File) {
    if (!file || busy) return;
    setBusy(true);
    try {
      if (file.size > 30 * 1024 * 1024) throw new Error("لطفاً فایلی کوچک‌تر از ۳۰ مگابایت انتخاب کنید.");
      const ext = file.name.split(".").pop()?.toLowerCase();
      const content = ext === "docx" ? await parseDocx(file) : ext === "html" || ext === "htm" ? parseHtml(await file.text()) : ext === "txt" ? parseText(await file.text()) : null;
      if (!content) throw new Error("فایل DOCX، HTML یا TXT انتخاب کنید. فایل‌های DOC قدیمی را ابتدا در Word با فرمت DOCX ذخیره کنید.");
      if (!content.some(b => b.kind === "table" || b.text.trim())) throw new Error("محتوای قابل خواندن در سند پیدا نشد.");
      addSheet(file.name.replace(/\.[^.]+$/, ""), content);
      setNotice({ text: `${content.filter(b => b.kind === "table").length} جدول وارد شد.` });
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "وارد کردن فایل امکان‌پذیر نبود.", error: true });
    } finally { setBusy(false); if (inputRef.current) inputRef.current.value = ""; }
  }
  function handleDrop(event: DragEvent) {
    event.preventDefault(); setDragging(false);
    void importFile(event.dataTransfer.files[0]);
  }
  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const rich = event.clipboardData.getData("text/html");
    if (rich) {
      const parsed = parseHtml(rich);
      if (parsed.length) { event.preventDefault(); setDraft(plainText(parsed)); setPastedBlocks(parsed); }
    }
  }
  function convertPaste() {
    const text = draft.trim();
    const parsed = pastedBlocks || (/<(?:table|html|p|div|thead|tbody)[\s>]/i.test(text) ? parseHtml(text) : parseText(text));
    if (!parsed.length) { setNotice({ text: "ابتدا جدول Word، کد HTML یا متن را جای‌گذاری کنید.", error: true }); return; }
    if (!sheet.blocks.length) updateSheet({ blocks: parsed, selected: parsed.findIndex(b => b.kind === "table") });
    else addSheet("سند جای‌گذاری‌شده", parsed);
    setDraft(""); setPastedBlocks(null); setView("preview");
    setNotice({ text: "محتوا با موفقیت قالب‌بندی شد." });
  }
  async function copy(value: string, rich = false) {
    try {
      if (rich && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        const html = htmlDocument(blocks, { ...sheet.settings, inline: true }, sheet.name);
        await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([plainText(blocks)], { type: "text/plain" }) })]);
      } else if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else {
        const area = document.createElement("textarea"); area.value = value; document.body.append(area); area.select();
        const ok = document.execCommand("copy"); area.remove();
        if (!ok) throw new Error();
      }
      setNotice({ text: rich ? "محتوای قالب‌بندی‌شده کپی شد." : "در کلیپ‌بورد کپی شد." });
    } catch { setNotice({ text: "دسترسی به کلیپ‌بورد مسدود شد. کد را از نمای HTML انتخاب و کپی کنید.", error: true }); setView("code"); }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([htmlDocument(blocks, sheet.settings, sheet.name)], { type: "text/html;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${sheet.name}${selectedTable ? "-table-" + (tables.findIndex(t => t.index === sheet.selected) + 1) : ""}.html`; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice({ text: "فایل HTML دانلود شد." });
  }
  function setTable(update: Partial<Table>) {
    updateSheet({ blocks: sheet.blocks.map((b, i) => i === sheet.selected && b.kind === "table" ? { ...b, ...update } : b) });
  }
  async function installApp() {
    if (!install) { setShowInstall(true); return; }
    await install.prompt();
    await install.userChoice;
    setInstall(null);
  }

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand" aria-label="tableForm"><span className="brand-mark"><Icon name="grid" size={23}/></span><span className="brand-name"><span className="brand-wordmark" dir="ltr">table<span className="brand-accent">Form</span></span><small>فضای کاری اسناد</small></span></div>
      <div className="top-actions"><span className="privacy"><Icon name="shield" size={16}/> <span>خصوصی · روی دستگاه</span></span><ThemeToggle/><button className="button install-button" onClick={installApp}><Icon name="monitor" size={17}/> نصب برنامه</button><button className="button primary" onClick={() => inputRef.current?.click()} disabled={busy} aria-label="باز کردن سند"><Icon name="plus" size={19}/><span className="open-label">باز کردن سند</span></button></div>
    </header>
    <input type="file" accept=".docx,.html,.htm,.txt" ref={inputRef} onChange={e => void importFile(e.target.files?.[0])} hidden/>
    <nav className="tabs" aria-label="فضاهای کاری اسناد">
      <div className="tab-list">{sheets.map(s => <div key={s.id} className={`tab ${s.id === sheet.id ? "active" : ""}`}><button onClick={() => { setActiveId(s.id); setEditingName(false); }} className="tab-name"><Icon name="file" size={16}/><span>{s.name}</span></button><button className="tab-close" title="بستن برگه" aria-label={`بستن ${s.name}`} onClick={() => closeSheet(s.id)}><Icon name="close" size={14}/></button></div>)}</div>
      <button className="add-tab" onClick={() => addSheet()} title="فضای کاری جدید"><Icon name="plus" size={19}/><span>برگه جدید</span></button>
    </nav>
    <main className="workspace">
      <aside className="sidebar">
        <div className="section-title"><span>ورودی</span><Icon name="upload" size={16}/></div>
        <div className={`dropzone ${dragging ? "dragging" : ""}`} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={handleDrop}>
          <div className="upload-symbol"><Icon name="upload" size={22}/></div><strong>{busy ? "در حال خواندن سند…" : "فایل Word را اینجا رها کنید"}</strong><p>DOCX، HTML یا TXT</p><button className="button upload-button" onClick={() => inputRef.current?.click()} disabled={busy}>انتخاب فایل <Icon name="arrow" size={14}/></button>
        </div>
        <div className="divider"><span>یا جای‌گذاری محتوا</span></div>
        <label className="paste-label" htmlFor="source"><Icon name="clipboard" size={16}/> جای‌گذاری از Word</label>
        <textarea dir="auto" id="source" placeholder="جدول یا متن را از Word کپی کرده و اینجا جای‌گذاری کنید…" value={draft} onPaste={handlePaste} onChange={e => { setDraft(e.target.value); setPastedBlocks(null); }} />
        <button className="button convert-button" onClick={convertPaste} disabled={!draft.trim()}><Icon name="grid" size={16}/> قالب‌بندی محتوا <Icon name="arrow" size={15}/></button>
        <div className="sidebar-separator"/>
        <div className="section-title"><span>محتوای سند</span><span className="count">{tables.length}</span></div>
        <button className={`nav-item ${!selectedTable ? "selected" : ""}`} onClick={() => updateSheet({ selected: -1 })}><Icon name="document" size={17}/><span><strong>کل سند</strong><small>{sheet.blocks.filter(b => b.kind === "paragraph").length} بخش متنی · {tables.length} جدول</small></span><Icon name="chev" size={14}/></button>
        {tables.map(({ table, index }, i) => <button key={index} className={`nav-item ${sheet.selected === index ? "selected" : ""}`} onClick={() => updateSheet({ selected: index })}><Icon name="grid" size={17}/><span><strong>جدول {i + 1}</strong><small>{table.rows.length} ردیف · {Math.max(...table.rows.map(r => r.reduce((sum,c) => sum + c.colspan, 0)), 0)} ستون</small></span><Icon name="chev" size={14}/></button>)}
        {!tables.length && <p className="empty-sidebar">جدول‌های واردشده اینجا نمایش داده می‌شوند.</p>}
        <div className="sidebar-bottom"><Icon name="shield" size={18}/><span><strong>حریم خصوصی اسناد</strong><small>اسناد فقط در مرورگر شما پردازش و ذخیره می‌شوند.</small></span></div>
      </aside>

      <section className="main-panel">
        <div className="heading"><div><div className="breadcrumb">فضای کاری <Icon name="chev" size={13}/> <span>{selectedTable ? `جدول ${tables.findIndex(t => t.index === sheet.selected) + 1}` : "کل سند"}</span></div><div className="document-title">{editingName ? <input autoFocus value={sheet.name} maxLength={70} onChange={e => updateSheet({ name: e.target.value })} onBlur={() => { if (!sheet.name.trim()) updateSheet({ name: "برگه بدون عنوان" }); setEditingName(false); }} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} /> : <><h1>{sheet.name}</h1><button className="icon-button" title="تغییر نام برگه" onClick={() => setEditingName(true)}><Icon name="edit" size={16}/></button></>}</div><p>قالب HTML سازگار برای اسناد کاری شما.</p></div><div className="ready-badge"><span/> {sheet.blocks.length ? "آماده خروجی" : "در انتظار ورودی"}</div></div>
        <div className="metrics"><div><span className="metric-icon"><Icon name="grid" size={18}/></span><span><small>جدول‌ها</small><strong>{tables.length}</strong></span></div><div><span className="metric-icon blue"><Icon name="document" size={18}/></span><span><small>تعداد ردیف‌ها</small><strong>{rowCount}</strong></span></div><div><span className="metric-icon amber"><Icon name="code" size={18}/></span><span><small>خروجی</small><strong>HTML</strong></span></div></div>
        <div className="preview-card">
          <div className="preview-toolbar"><div className="segmented"><button className={view === "preview" ? "on" : ""} onClick={() => setView("preview")}><Icon name="eye" size={17}/> پیش‌نمایش</button><button className={view === "code" ? "on" : ""} onClick={() => setView("code")}><Icon name="code" size={17}/> HTML</button></div><div className="toolbar-actions"><button className="button small-button" disabled={!blocks.length} onClick={() => void copy(output)}><Icon name="copy" size={16}/> کپی HTML</button><button className="button small-button" disabled={!blocks.length} onClick={download} title="دانلود HTML" aria-label="دانلود HTML"><Icon name="download" size={16}/></button></div></div>
          <div className="canvas">
            {!blocks.length ? <div className="empty-state"><div className="empty-icon"><Icon name="grid" size={36}/></div><h2>با وارد کردن سند شروع کنید</h2><p>فایل Word را باز کنید یا جدولی را جای‌گذاری کنید تا خروجی قالب‌بندی‌شده نمایش داده شود.</p><button className="button primary" onClick={() => inputRef.current?.click()}><Icon name="upload"/> باز کردن سند</button></div> : view === "preview" ? <div className="paper"><div className="paper-header"><span><Icon name="file" size={15}/> {selectedTable ? "جدول قالب‌بندی‌شده" : "پیش‌نمایش سند"}</span><span className="paper-label" dir="ltr">{sheet.settings.direction.toUpperCase()} · UTF-8</span></div><div className="preview-content" dir={sheet.settings.direction} dangerouslySetInnerHTML={{ __html: fragment(blocks, { ...sheet.settings, inline: true }) }}/><div className="paper-footer"><span>پیش‌نمایش HTML</span><span><Icon name="check" size={14}/> ساختار حفظ شده</span></div></div> : <div className="code-panel"><div className="code-head"><span>کد HTML</span><span>{output.split("\n").length} خط</span></div><pre dir="ltr"><code>{output}</code></pre></div>}
          </div>
          <div className="preview-footer"><span><Icon name="info" size={15}/> {view === "code" ? "کد منبع را انتخاب و در برنامه خود جای‌گذاری کنید." : "از جدول انتخاب‌شده یا کل سند خروجی بگیرید."}</span><span className="mono">HTML5 / UTF-8</span></div>
        </div>
        <div className="output-actions"><span>متن سند را نیاز دارید؟ <button onClick={() => void copy(plainText(sheet.blocks.filter(b => b.kind === "paragraph")))} disabled={!sheet.blocks.some(b => b.kind === "paragraph")}>کپی متن سند</button></span><button className="button" onClick={() => void copy(preview, true)} disabled={!blocks.length}><Icon name="clipboard" size={16}/> کپی محتوای قالب‌بندی‌شده</button></div>
      </section>

      <aside className="settings-panel">
        <div className="section-title"><span>تنظیمات قالب</span><Icon name="settings" size={17}/></div>
        <div className="preset"><div className="preset-icon"><Icon name="check" size={19}/></div><div><strong>قالب رسمی</strong><small>سبک جدول سازگار</small></div></div>
        <div className="setting-group"><h3>جهت متن</h3><div className="direction-control"><button className={sheet.settings.direction === "rtl" ? "on" : ""} onClick={() => setting("direction","rtl")}><span dir="rtl">←</span> راست‌چین</button><button className={sheet.settings.direction === "ltr" ? "on" : ""} onClick={() => setting("direction","ltr")}><span>→</span> چپ‌چین</button></div><p>برای فارسی و عربی راست‌چین را انتخاب کنید.</p></div>
        <div className="setting-group"><h3>ظاهر جدول</h3>
          <Switch title="سطرهای عنوان" description="عنوان‌های خاکستری و پررنگ" checked={sheet.settings.header} onChange={() => setting("header", !sheet.settings.header)}/>
          {selectedTable && sheet.settings.header && <label className="range-label">تعداد سطرهای عنوان<input type="number" min={0} max={selectedTable.rows.length} value={selectedTable.headerRows} onChange={e => setTable({ headerRows: Math.max(0, Math.min(selectedTable.rows.length, Math.trunc(Number(e.target.value) || 0))) })}/></label>}
          <Switch title="سطر جمع" description="برجسته کردن جمع نهایی" checked={sheet.settings.footer} onChange={() => setting("footer", !sheet.settings.footer)}/>
          {selectedTable && sheet.settings.footer && <label className="check-label"><input type="checkbox" checked={selectedTable.footer} onChange={e => setTable({ footer: e.target.checked })}/> سطر آخر به عنوان جمع</label>}
          <Switch title="جهت اعداد" description="نمایش اعداد و تاریخ از چپ به راست" checked={sheet.settings.numeric} onChange={() => setting("numeric", !sheet.settings.numeric)}/>
          <Switch title="استایل درون‌خطی" description="برای ویرایشگرهای محدود HTML" checked={sheet.settings.inline} onChange={() => setting("inline", !sheet.settings.inline)}/>
        </div>
        <div className="setting-group export-group"><h3>خروجی HTML</h3><label className="radio-option"><input type="radio" name="output" checked={format === "document"} onChange={() => setting("output", "document")}/><span><strong>سند کامل HTML</strong><small>شامل ساختار صفحه و CSS</small></span></label><label className="radio-option"><input type="radio" name="output" checked={format === "fragment"} onChange={() => setting("output", "fragment")}/><span><strong>قطعه کد HTML</strong><small>آماده جای‌گذاری در ویرایشگر</small></span></label><button className="button primary export-button" disabled={!blocks.length} onClick={() => void copy(output)}><Icon name="copy" size={18}/> کپی HTML</button><button className="button export-button" disabled={!blocks.length} onClick={download}><Icon name="download" size={18}/> دانلود HTML</button><button className="reset-button" onClick={() => updateSheet({ settings: { ...defaults } })}><Icon name="reset" size={15}/> بازنشانی تنظیمات</button></div>
      </aside>
    </main>
    <footer className="statusbar"><span><span className={`status-dot ${online ? "" : "offline"}`}/>{online ? (offlineReady ? "آماده استفاده آفلاین" : "آنلاین") : "آفلاین"}<span className="status-divider"/> {saved ? "ذخیره‌شده روی دستگاه" : "ذخیره محلی در دسترس نیست"}</span><span>tableForm <span className="status-divider"/> {sheets.length} برگه باز</span></footer>
    {notice && <div role="status" className={`toast ${notice.error ? "error" : ""}`}><Icon name={notice.error ? "info" : "check"}/>{notice.text}<button className="icon-button" aria-label="بستن پیام" onClick={() => setNotice(null)}><Icon name="close" size={16}/></button></div>}
    {showInstall && <div className="modal-backdrop" onClick={() => setShowInstall(false)}><div className="modal" role="dialog" aria-modal="true" aria-label="نصب tableForm" onClick={e => e.stopPropagation()}><button className="modal-close icon-button" onClick={() => setShowInstall(false)} aria-label="بستن پنجره"><Icon name="close"/></button><div className="upload-symbol"><Icon name="monitor" size={25}/></div><h2>نصب tableForm</h2><p>منوی مرورگر را باز کنید و گزینه <strong>نصب برنامه</strong> یا <strong>افزودن به صفحه اصلی</strong> را انتخاب کنید. در Chrome یا Edge نماد نصب ممکن است در نوار آدرس نیز نمایش داده شود.</p><p>{offlineReady ? "برنامه ذخیره شده و آماده استفاده آفلاین است." : "پس از بارگذاری نسخه نهایی برنامه و ذخیره فایل‌های آن، می‌توانید آفلاین از آن استفاده کنید."}</p><button className="button primary" onClick={() => setShowInstall(false)}>متوجه شدم</button></div></div>}
  </div>;
}




