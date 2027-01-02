"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createSupabaseBrowserClient } from "@/database/supabase/browser";
import { ArrowUp, ChevronDown, Command, Menu, MessageSquare, Moon, Plus, Settings2, Sparkles, Sun, X } from "lucide-react";

type Message = { id: string; role: "user" | "assistant"; content: string };
type Conversation = { id: string; title: string; updated_at: string };

const starters = [
  { icon: "✳", title: "Jelaskan konsep sulit", detail: "Uraikan topik rumit dengan sederhana." },
  { icon: "⌘", title: "Bantu sebuah proyek", detail: "Ubah ide menjadi langkah yang nyata." },
  { icon: "↗", title: "Analisis dan riset", detail: "Petakan masalah dan temukan peluang." },
  { icon: "▤", title: "Tulis lebih terstruktur", detail: "Susun gagasan menjadi tulisan yang jelas." },
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [error, setError] = useState("");
  const [authReady, setAuthReady] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("orion-theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("orion-theme", theme);
  }, [theme]);

  useEffect(() => {
    const element = bottomRef.current;
    if (element && typeof element.scrollIntoView === "function") {
      element.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, busy]);

  useEffect(() => {
    let active = true;

    async function initializeGuestSession() {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;

        if (!data.user) {
          const { error: anonymousError } = await supabase.auth.signInAnonymously();
          if (anonymousError) throw anonymousError;
        }

        if (active) setAuthReady(true);
      } catch {
        if (active) setError("Mode Guest belum aktif. Administrator perlu mengaktifkan Anonymous Sign-Ins di Supabase.");
      }
    }

    void initializeGuestSession();
    return () => { active = false; };
  }, []);

  const loadConversations = useCallback(async () => {
    if (!authReady) return;
    try {
      const response = await fetch("/api/conversations", { cache: "no-store" });
      if (!response.ok) {
        setConversations([]);
        return;
      }
      const data = await response.json();
      setConversations(Array.isArray(data.conversations) ? data.conversations : []);
    } catch {
      setConversations([]);
    }
  }, [authReady]);

  useEffect(() => {
    if (authReady) void loadConversations();
  }, [authReady, loadConversations]);

  async function openConversation(id: string) {
    setError("");
    try {
      const response = await fetch(`/api/conversations/${id}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Percakapan gagal dimuat.");

      setConversationId(id);
      setMessages(
        (data.messages as Array<{ id: string; role: "user" | "assistant"; content: string }>).map(
          (message) => ({
            id: message.id,
            role: message.role,
            content: message.content,
          }),
        ),
      );
      setSidebarOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Percakapan gagal dimuat.");
    }
  }

  async function send(text = input) {
    const value = text.trim();
    if (!value || busy || !authReady) return;
    const next: Message[] = [...messages, { id: crypto.randomUUID(), role: "user", content: value }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.map(({ role, content }) => ({ role, content })),
          conversationId,
        }),
      });
      const data = await response.json();
      if (typeof data.conversationId === "string") {
        setConversationId(data.conversationId);
      }
      if (!response.ok) throw new Error(data.error || "Terjadi kesalahan.");
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", content: data.reply }]);
      await loadConversations();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Permintaan gagal. Coba lagi.");
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send();
  }

  function reset() {
    setMessages([]);
    setError("");
    setConversationId(null);
    setSidebarOpen(false);
    inputRef.current?.focus();
  }

  return (
    <main className={`shell ${theme === "light" ? "theme-light" : ""}`}>
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="side-top">
          <a className="brand" href="#" onClick={(e) => { e.preventDefault(); reset(); }}>
            <span className="brand-mark"><Image src="/icon.svg" alt="" width={34} height={34} priority /></span><span>ORION</span>
          </a>
          <button className="icon-button mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Tutup menu"><X size={18} /></button>
        </div>
        <button className="new-chat" onClick={reset}><Plus size={17} /> Percakapan baru <span>⌘ K</span></button>
        <div className="side-label">RUANG KERJA</div>
        <button className="nav-item active"><MessageSquare size={16} /> Chat <span className="nav-dot" /></button>
        <div className="side-label history-heading">RIWAYAT PERCAKAPAN</div>
        <div className="history-list">
          {conversations.length === 0 ? (
            <p className="history-empty">Belum ada percakapan tersimpan.</p>
          ) : conversations.map((conversation) => (
            <button
              className={`history-item ${conversationId === conversation.id ? "selected" : ""}`}
              key={conversation.id}
              onClick={() => void openConversation(conversation.id)}
              title={conversation.title}
            >
              {conversation.title}
            </button>
          ))}
        </div>
        <div className="side-bottom">
          <div className="profile">
            <div className="avatar">O</div><div className="profile-copy"><strong>ORION Workspace</strong><small>Personal space</small></div><Settings2 size={16} className="profile-settings" />
          </div>
          <div className="side-version">ORION CHAT <span>v1.0 BETA</span></div>
        </div>
      </aside>
      {sidebarOpen && <button className="scrim" aria-label="Tutup menu" onClick={() => setSidebarOpen(false)} />}
      <section className="main-panel">
        <header className="topbar">
          <div className="top-left"><button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Buka menu"><Menu size={19} /></button><span className="workspace-label">Workspace</span><span className="crumb">/</span><span className="current-page">New chat</span><ChevronDown size={14} className="muted-icon" /></div>
          <div className="top-right"><button className="theme-toggle" type="button" onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? "Aktifkan tema terang" : "Aktifkan tema gelap"} title={theme === "dark" ? "Tema terang" : "Tema gelap"}>{theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}</button><span className="status-indicator" /> <span>ORION AI</span><a className="top-avatar" href="/login" aria-label="Masuk ke akun">A</a></div>
        </header>
        <div className={`conversation ${messages.length ? "has-messages" : ""}`}>
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="eyebrow"><span className="eyebrow-line" /> INTELLIGENCE, IN MOTION <span className="eyebrow-line" /></div>
              <div className="hero-symbol"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><Image src="/icon.svg" alt="Logo ORION" width={48} height={48} priority /></div>
              <h1>Ide besar dimulai<br /><span>dari satu pertanyaan.</span></h1>
              <p className="welcome-copy">Ruang berpikir untuk mengeksplorasi ide, memahami hal baru,<br className="desktop-break" /> dan mengubah rasa ingin tahu menjadi sesuatu yang nyata.</p>
              <div className="starter-grid">{starters.map((item) => <button className="starter-card" key={item.title} onClick={() => { setInput(item.title + ": "); inputRef.current?.focus(); }}><span className="starter-icon">{item.icon}</span><span className="starter-text"><strong>{item.title}</strong><small>{item.detail}</small></span><ArrowUp size={15} className="starter-arrow" /></button>)}</div>
            </div>
          ) : (
            <div className="message-list">
              {messages.map((message) => <article className={`message message-${message.role}`} key={message.id}><div className={`message-avatar ${message.role}`}>{message.role === "assistant" ? <Sparkles size={16} /> : "K"}</div><div className="message-body"><div className="message-author">{message.role === "assistant" ? "ORION" : "You"} <span>{message.role === "assistant" ? "AI ASSISTANT" : "MESSAGE"}</span></div><p>{message.content}</p></div></article>)}
              {busy && <article className="message message-assistant"><div className="message-avatar assistant"><Sparkles size={16} /></div><div className="message-body"><div className="message-author">ORION <span>THINKING</span></div><div className="typing"><i /><i /><i /></div></div></article>}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
        <div className="composer-wrap">
          {error && <div className="error-message">{error}{error.includes("masuk") && <> <a href="/login">Masuk ke akun</a></>}</div>}
          <form className="composer" onSubmit={submit}>
            <textarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} placeholder="Tanyakan apa saja kepada ORION..." rows={1} maxLength={12000} aria-label="Tulis pesan" />
            <div className="composer-bottom"><span className="composer-hint"><Command size={12} /> Enter untuk kirim <span className="hint-divider">·</span> Shift + Enter untuk baris baru</span><button className="send-button" type="submit" disabled={!input.trim() || busy || !authReady} aria-label="Kirim pesan">{busy ? <span className="button-loader" /> : <ArrowUp size={18} />}</button></div>
          </form>
          <p className="disclaimer">ORION AI dapat membuat kesalahan. Periksa kembali informasi penting.</p>
        </div>
      </section>
    </main>
  );
}