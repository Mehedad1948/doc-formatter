"use client";

import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type DragEvent, type ReactNode } from "react";
import { defaults, formattedText, fragment, htmlDocument, parseDocx, parseHtml, parseText, plainText, type Block, type Sheet, type TableFormatting } from "@/lib/formatter";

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
const initialSheet: Sheet = { id: "initial", name: "برگه بدون عنوان", blocks: [], settings: { ...defaults }, selected: -1 };
const newSheet = (name = initialSheet.name, blocks: Block[] = []): Sheet => ({ ...initialSheet, id: crypto.randomUUID(), name, blocks, settings: { ...defaults } });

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
  const [sheets, setSheets] = useState<Sheet[]>([initialSheet]);
  const [activeId, setActiveId] = useState(initialSheet.id);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(true);
  const [view, setView] = useState<"text" | "fragment" | "document">("text");
  const [showPreview, setShowPreview] = useState(false);
  const [showPaste, setShowPaste] = useState(false);
  const [editingTable, setEditingTable] = useState<number | null>(null);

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
  const settingsDialog = useRef<HTMLDialogElement>(null);
  const sheet = sheets.find(s => s.id === activeId) || sheets[0];
  const tables = sheet.blocks.flatMap((b, index) => b.kind === "table" ? [{ table: b, index }] : []);
  const blocks = sheet.blocks;
  const selectedTable = editingTable === null ? undefined : tables.find(item => item.index === editingTable)?.table;
  const tableSettings = { ...sheet.settings, ...selectedTable?.formatting };
  const format = useMemo(() => ({
    text: formattedText(blocks, sheet.settings),
    fragment: fragment(blocks, sheet.settings),
    document: htmlDocument(blocks, sheet.settings, sheet.name),
  }), [blocks, sheet.settings, sheet.name]);
  const output = showPreview ? format.fragment : format[view];
  const [editingName, setEditingName] = useState(false);

  useEffect(() => {
    const dialog = settingsDialog.current;
    if (selectedTable && dialog && !dialog.open) dialog.showModal();
    else if (!selectedTable && dialog?.open) dialog.close();
  }, [selectedTable]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = JSON.parse(localStorage.getItem(storageKey) || "null");
        if (stored?.sheets?.length && stored.sheets.every((s: Sheet) => Array.isArray(s.blocks) && s.settings && typeof s.id === "string")) {
          const restored: Sheet[] = stored.sheets.filter((s: Sheet) => s.id !== "example");
          if (!restored.length) restored.push(initialSheet);
          setSheets(restored);
          setActiveId(restored.some(s => s.id === stored.activeId) ? stored.activeId : restored[0].id);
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
  function addSheet(name?: string, content?: Block[]) {
    const next = newSheet(name, content);
    setSheets(current => content && current.length === 1 && current[0].id === initialSheet.id && !current[0].blocks.length ? [next] : [...current, next]);
    setActiveId(next.id);
    setView("text");
    setShowPreview(false);
    setEditingTable(null);
    setEditingName(false);
    setShowPaste(false);
    setDraft("");
    setPastedBlocks(null);
  }
  function closeSheet(id: string) {
    const closing = sheets.find(s => s.id === id);
    if (closing?.blocks.length && !window.confirm(`برگه «${closing.name}» بسته و فضای کاری ذخیره‌شده حذف شود؟`)) return;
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
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault(); setDragging(false);
    void importFile(event.dataTransfer.files[0]);
  }
  function handleDragOver(event: DragEvent) {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDragging(true);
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
    if (!parsed.some(b => b.kind === "table" || b.text.trim())) { setNotice({ text: "ابتدا جدول Word، کد HTML یا متن را جای‌گذاری کنید.", error: true }); return; }
    if (!sheet.blocks.length) updateSheet({ blocks: parsed, selected: -1 });
    else addSheet("سند جای‌گذاری‌شده", parsed);
    setDraft(""); setPastedBlocks(null); setView("text"); setShowPreview(false); setShowPaste(false);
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
    } catch { setNotice({ text: "دسترسی به کلیپ‌بورد مسدود شد. متن خروجی را انتخاب و کپی کنید.", error: true }); }
  }
  function download(kind: "txt" | "html") {
    const value = kind === "txt" ? format.text : format.document;
    const url = URL.createObjectURL(new Blob([value], { type: `${kind === "txt" ? "text/plain" : "text/html"};charset=utf-8` }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${sheet.name}.${kind}`; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice({ text: `فایل ${kind.toUpperCase()} دانلود شد.` });
  }
  function setTable(update?: TableFormatting) {
    setSheets(current => current.map(s => s.id === sheet.id ? {
      ...s,
      blocks: s.blocks.map((b, i) => i === editingTable && b.kind === "table" ? { ...b, formatting: update ? { ...b.formatting, ...update } : undefined } : b),
    } : s));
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
      <div className="tab-list">{sheets.map(s => <div key={s.id} className={`tab ${s.id === sheet.id ? "active" : ""}`}><button onClick={() => { setActiveId(s.id); setEditingName(false); setEditingTable(null); setShowPaste(false); }} className="tab-name"><Icon name="file" size={16}/><span>{s.name}</span></button><button className="tab-close" title="بستن برگه" aria-label={`بستن ${s.name}`} onClick={() => closeSheet(s.id)}><Icon name="close" size={14}/></button></div>)}</div>
      <button className="add-tab" onClick={() => addSheet()} title="فضای کاری جدید"><Icon name="plus" size={19}/><span>برگه جدید</span></button>
    </nav>
    <main className="workspace">
      <section className={`document-pane input-pane ${dragging ? "dragging" : ""}`} onDragOver={handleDragOver} onDragLeave={e => { if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setDragging(false); }} onDrop={handleDrop} aria-label="سند ورودی">
        <header className="pane-header">
          <div className="pane-title"><span className="pane-icon"><Icon name="file" size={20}/></span><div><h1>سند اصلی</h1><p>{tables.length.toLocaleString("fa-IR")} جدول شناسایی شده</p></div></div>
          <div className="toolbar-actions">
            <button className="button small-button" onClick={() => setShowPaste(value => !value)} aria-expanded={showPaste || !blocks.length}><Icon name="clipboard" size={16}/> جای‌گذاری</button>
            <button className="button small-button" onClick={() => inputRef.current?.click()} disabled={busy}><Icon name="upload" size={16}/> انتخاب فایل</button>
          </div>
        </header>
        <div className="pane-meta">
          <div className="document-title">{editingName ? <input autoFocus value={sheet.name} maxLength={70} onChange={e => updateSheet({ name: e.target.value })} onBlur={() => { if (!sheet.name.trim()) updateSheet({ name: "برگه بدون عنوان" }); setEditingName(false); }} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} /> : <><h2 title={sheet.name}>{sheet.name}</h2><button className="icon-button" title="تغییر نام برگه" aria-label="تغییر نام برگه" onClick={() => setEditingName(true)}><Icon name="edit" size={15}/></button></>}</div>
          <span className="meta-note">DOCX / HTML / TXT</span>
        </div>
        <div className="pane-scroll" key={sheet.id}>
          {(showPaste || !blocks.length) && <div className="paste-box">
            <label htmlFor="source">متن یا جدول را از Word جای‌گذاری کنید</label>
            <textarea dir="auto" id="source" placeholder="محتوای سند…" value={draft} onPaste={handlePaste} onChange={e => { setDraft(e.target.value); setPastedBlocks(null); }}/>
            <button className="button primary small-button" onClick={convertPaste} disabled={!draft.trim()}><Icon name="grid" size={16}/> قالب‌بندی محتوا</button>
          </div>}
          {!blocks.length ? <div className="empty-state dropzone" onClick={() => inputRef.current?.click()}><div className="empty-icon"><Icon name="upload" size={32}/></div><h2>{busy ? "در حال خواندن فایل…" : "فایل را اینجا رها کنید"}</h2><p>یا با انتخاب فایل، سند جدیدی وارد کنید.</p><button className="button" disabled={busy} onClick={e => { e.stopPropagation(); inputRef.current?.click(); }}>باز کردن سند</button></div> : <div className="source-document">
            {blocks.map((block, index) => block.kind === "paragraph" ? <p key={index} dir="auto" className="source-paragraph">{block.text || "\u00a0"}</p> : <section className="source-table" key={index}>
              <div className="table-bar"><span><Icon name="grid" size={15}/> جدول {(tables.findIndex(item => item.index === index) + 1).toLocaleString("fa-IR")}</span><button className="button table-settings-button" onClick={() => setEditingTable(index)} title="تنظیمات این جدول" aria-label={`تنظیمات جدول ${tables.findIndex(item => item.index === index) + 1}`}><Icon name="settings" size={17}/> تنظیمات</button></div>
              <div className="source-table-scroll"><table dir={sheet.settings.direction}><tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex} colSpan={cell.colspan} rowSpan={cell.rowspan}>{cell.text}</td>)}</tr>)}</tbody></table></div>
            </section>)}
          </div>}
        </div>
        {dragging && <div className="drop-overlay"><div className="empty-icon"><Icon name="upload" size={32}/></div><strong>فایل جدید را رها کنید</strong></div>}
        <div className="pane-footer"><Icon name="info" size={15}/> فایل جدید را در هر نقطه از ستون ورودی رها کنید.</div>
      </section>

      <section className="document-pane output-pane" aria-label="خروجی سند">
        <header className="pane-header">
          <div className="pane-title"><span className="pane-icon output-icon"><Icon name="code" size={20}/></span><div><h2>سند فرمت‌شده</h2><p>خروجی کامل، آماده کپی</p></div></div>
          <button className="button primary copy-all" disabled={!blocks.length} onClick={() => void copy(output, showPreview)}><Icon name="copy" size={17}/> کپی کل سند</button>
        </header>
        <div className="output-toolbar">
          <div className="output-view-actions">
            <label className="format-select"><span>نمای خروجی</span><select aria-label="نمای خروجی" value={view} onChange={e => { setView(e.target.value as typeof view); setShowPreview(false); }}><option value="text">متن + HTML جدول‌ها</option><option value="fragment">قطعه کد HTML</option><option value="document">سند کامل HTML</option></select></label>
            <button className="button small-button preview-toggle" aria-pressed={showPreview} disabled={!blocks.length} onClick={() => setShowPreview(value => !value)}><Icon name="eye" size={16}/> پیش‌نمایش</button>
          </div>
          <div className="toolbar-actions"><button className="button small-button" disabled={!blocks.length} onClick={() => download("txt")} title="دانلود متن و کد جدول‌ها"><Icon name="download" size={16}/> TXT</button><button className="button small-button" disabled={!blocks.length} onClick={() => download("html")} title="دانلود سند HTML"><Icon name="download" size={16}/> HTML</button></div>
        </div>
        <div className="pane-scroll output-scroll" key={sheet.id}>
          {!blocks.length ? <div className="empty-state"><div className="empty-icon"><Icon name="code" size={32}/></div><h2>خروجی سند اینجا نمایش داده می‌شود</h2><p>پس از وارد کردن فایل، متن و کد جدول‌ها آماده خواهند بود.</p></div> : showPreview ? <div className="rendered-document" dir={sheet.settings.direction} dangerouslySetInnerHTML={{ __html: format.fragment }}/> : view === "text" ? <textarea className="output-text" aria-label="متن کامل سند و کد HTML جدول‌ها" readOnly value={format.text} dir="rtl" spellCheck={false}/> : <textarea className="output-text html-code" aria-label="کد HTML کامل سند" readOnly dir="ltr" spellCheck={false} value={output}/>}
        </div>
        <div className="pane-footer"><span><Icon name="check" size={15}/> {!showPreview && view === "text" ? "متن عادی و کد HTML جدول‌ها، به ترتیب سند" : "خروجی شامل تمام محتوای سند است"}</span><span className="meta-note" dir="ltr">UTF-8</span></div>
      </section>
    </main>
    <dialog ref={settingsDialog} className="table-dialog" onClose={() => setEditingTable(null)} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }} aria-labelledby="table-dialog-title">
      {selectedTable && <div className="dialog-content">
        <div className="dialog-header"><div className="pane-title"><span className="pane-icon"><Icon name="settings" size={22}/></span><div><h2 id="table-dialog-title">تنظیمات جدول {(tables.findIndex(item => item.index === editingTable) + 1).toLocaleString("fa-IR")}</h2><p>{selectedTable.rows.length.toLocaleString("fa-IR")} ردیف</p></div></div><button className="icon-button" aria-label="بستن تنظیمات" onClick={() => settingsDialog.current?.close()}><Icon name="close" size={21}/></button></div>
        <div className="setting-group"><h3>جهت متن</h3><div className="direction-control"><button className={tableSettings.direction === "rtl" ? "on" : ""} onClick={() => setTable({ direction: "rtl" })} aria-pressed={tableSettings.direction === "rtl"}>راست‌چین</button><button className={tableSettings.direction === "ltr" ? "on" : ""} onClick={() => setTable({ direction: "ltr" })} aria-pressed={tableSettings.direction === "ltr"}>چپ‌چین</button></div></div>
        <div className="setting-group"><h3>ظاهر جدول</h3>
          <Switch title="سطرهای عنوان" description="عنوان‌های خاکستری و پررنگ" checked={tableSettings.header} onChange={() => setTable({ header: !tableSettings.header })}/>
          {tableSettings.header && <label className="range-label">تعداد سطرهای عنوان<input type="number" min={0} max={selectedTable.rows.length} value={selectedTable.formatting?.headerRows ?? selectedTable.headerRows} onChange={e => setTable({ headerRows: Math.max(0, Math.min(selectedTable.rows.length, Math.trunc(Number(e.target.value) || 0))) })}/></label>}
          <Switch title="سطر جمع" description="برجسته کردن جمع نهایی" checked={tableSettings.footer} onChange={() => setTable({ footer: !tableSettings.footer })}/>
          {tableSettings.footer && <label className="check-label"><input type="checkbox" checked={selectedTable.formatting?.hasFooter ?? selectedTable.footer} onChange={e => setTable({ hasFooter: e.target.checked })}/> سطر آخر به عنوان جمع</label>}
          <Switch title="جهت اعداد" description="نمایش اعداد و تاریخ از چپ به راست" checked={tableSettings.numeric} onChange={() => setTable({ numeric: !tableSettings.numeric })}/>
          <Switch title="استایل درون‌خطی" description="برای ویرایشگرهای محدود HTML" checked={tableSettings.inline} onChange={() => setTable({ inline: !tableSettings.inline })}/>
        </div>
        <div className="dialog-actions"><button className="button" onClick={() => setTable()}><Icon name="reset" size={16}/> بازنشانی</button><button className="button primary" onClick={() => settingsDialog.current?.close()}><Icon name="check" size={17}/> انجام شد</button></div>
      </div>}
    </dialog>

    <footer className="statusbar"><span><span className={`status-dot ${online ? "" : "offline"}`}/>{online ? (offlineReady ? "آماده استفاده آفلاین" : "آنلاین") : "آفلاین"}<span className="status-divider"/> {saved ? "ذخیره‌شده روی دستگاه" : "ذخیره محلی در دسترس نیست"}</span><span>tableForm <span className="status-divider"/> {sheets.length} برگه باز</span></footer>
    {notice && <div role="status" className={`toast ${notice.error ? "error" : ""}`}><Icon name={notice.error ? "info" : "check"}/>{notice.text}<button className="icon-button" aria-label="بستن پیام" onClick={() => setNotice(null)}><Icon name="close" size={16}/></button></div>}
    {showInstall && <div className="modal-backdrop" onClick={() => setShowInstall(false)}><div className="modal" role="dialog" aria-modal="true" aria-label="نصب tableForm" onClick={e => e.stopPropagation()}><button className="modal-close icon-button" onClick={() => setShowInstall(false)} aria-label="بستن پنجره"><Icon name="close"/></button><div className="upload-symbol"><Icon name="monitor" size={25}/></div><h2>نصب tableForm</h2><p>منوی مرورگر را باز کنید و گزینه <strong>نصب برنامه</strong> یا <strong>افزودن به صفحه اصلی</strong> را انتخاب کنید. در Chrome یا Edge نماد نصب ممکن است در نوار آدرس نیز نمایش داده شود.</p><p>{offlineReady ? "برنامه ذخیره شده و آماده استفاده آفلاین است." : "پس از بارگذاری نسخه نهایی برنامه و ذخیره فایل‌های آن، می‌توانید آفلاین از آن استفاده کنید."}</p><button className="button primary" onClick={() => setShowInstall(false)}>متوجه شدم</button></div></div>}
  </div>;
}




