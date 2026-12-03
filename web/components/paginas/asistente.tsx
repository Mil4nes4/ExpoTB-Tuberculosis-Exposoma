"use client";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import { fOrbe } from "@/components/motor/formas";
import { useFormacion } from "@/components/motor/lienzo";
import { Pal } from "@/components/ui";
import { useModelSet } from "@/lib/model-set";

const SUG = ["¿Qué es el exposoma?", "Estima la incidencia de Perú en 2019", "¿Qué tan confiable es la estimación?", "¿Cómo uso el explorador?"];
const transporte = new DefaultChatTransport({ api: "/api/chat" });
const HERR: Record<string, string> = {
  "tool-consultar": "consultó los datos del país en la API",
  "tool-estimar": "pidió la estimación a la API",
  "tool-modificar": "recalculó el escenario en la API",
  "tool-mostrar_datos": "revisó los indicadores del escenario",
  "tool-confiabilidad": "consultó las métricas del ensamble",
};

/** Texto del asistente en párrafos y listas simples (sin HTML). */
function Texto({ t }: { t: string }) {
  const bloques = t.trim().split(/\n{2,}/);
  return (
    <>
      {bloques.map((b, i) => {
        const lineas = b.split("\n");
        if (lineas.every((l) => /^\s*[-*•]\s+/.test(l))) return <ul key={i}>{lineas.map((l, j) => <li key={j}>{limpiar(l.replace(/^\s*[-*•]\s+/, ""))}</li>)}</ul>;
        return <p key={i}>{lineas.map((l, j) => <span key={j}>{j > 0 && <br />}{limpiar(l)}</span>)}</p>;
      })}
    </>
  );
}
const limpiar = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/(^|\s)\*(.+?)\*/g, "$1$2").replace(/^#+\s*/, "");

function Mensaje({ m }: { m: UIMessage }) {
  const texto = m.parts.filter((p) => p.type === "text").map((p) => (p as { text: string }).text).join("");
  const herr = m.parts.filter((p) => p.type in HERR).map((p) => HERR[p.type]!);
  if (m.role === "user") return <div className="msg yo">{texto}</div>;
  return (
    <div className="msg ia">
      {texto ? <Texto t={texto} /> : <span className="escribe"><i /><i /><i /></span>}
      {herr.length > 0 && <span className="herr">{[...new Set(herr)].join(" · ")}</span>}
    </div>
  );
}

export function Asistente() {
  const zona = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const { messages, sendMessage, status, error, stop, setMessages, clearError } = useChat({ transport: transporte });
  const ocupado = status === "submitted" || status === "streaming";
  useFormacion(
    (m) => {
      const r = chatRef.current?.getBoundingClientRect();
      return fOrbe(m, m.zona(zona.current), ocupado, r ? { x: r.right + 10, y: r.top + r.height * 0.6 } : { x: 0, y: 0 });
    },
    [ocupado],
    (primera) => (primera ? { modo: "arco", dur: 1800 } : { dur: ocupado ? 900 : 1100 }),
  );
  useEffect(() => {
    const el = chatRef.current; if (el) el.scrollTop = el.scrollHeight;
  }, [messages, ocupado]);
  const preguntar = (t: string) => {
    t = t.trim(); if (!t || ocupado) return;
    setQ(""); clearError(); void sendMessage({ text: t }, { body: { conjunto: useModelSet.getState().modelSet } });
  };
  return (
    <section className="vista" id="v-asistente">
      <h1 className="sr">Asistente</h1>
      <div className="izq chat-col">
        <div className="eti">Asistente</div>
        <h2><Pal texto="Pregúntale a ExpoTB" /></h2>
        <p className="nota">Responde con datos de la API de ExpoTB: consulta los indicadores de un país, pide la estimación del ensamble y recalcula escenarios. No ofrece diagnósticos ni conclusiones causales.</p>
        <div className="chat" ref={chatRef} role="log" aria-live="polite" aria-busy={ocupado} aria-label="Conversación">
          {messages.length === 0 && <div className="msg ia"><p>Hola. Pregúntame por la incidencia de un país en un año, por el exposoma o por qué tan bien funciona el modelo.</p></div>}
          {messages.map((m) => <Mensaje key={m.id} m={m} />)}
          {status === "submitted" && <div className="msg ia"><span className="escribe"><i /><i /><i /></span></div>}
          {error && <div className="msg ia" role="alert"><p className="err">{error.message && error.message.length < 200 && !error.message.startsWith("{") ? error.message : "El asistente no está disponible en este momento."}</p></div>}
        </div>
        <div className="chips" id="sug">{SUG.map((s) => <button key={s} type="button" className="btn sec chico" disabled={ocupado} onClick={() => preguntar(s)}>{s}</button>)}</div>
        <form className="entrada" onSubmit={(e) => { e.preventDefault(); preguntar(q); }}>
          <label className="sr" htmlFor="q">Escribe una pregunta</label>
          <input id="q" autoComplete="off" placeholder="Escribe una pregunta…" value={q} onChange={(e) => setQ(e.target.value)} maxLength={600} />
          {ocupado ? <button className="btn sec" type="button" onClick={() => void stop()}>Detener</button> : <button className="btn" type="submit">Enviar</button>}
        </form>
        {messages.length > 0 && !ocupado && <button type="button" className="btn sec chico" style={{ marginTop: 8, alignSelf: "flex-start" }} onClick={() => { setMessages([]); clearError(); }}>Nueva conversación</button>}
      </div>
      <div className="zona" id="z-orbe" ref={zona} />
    </section>
  );
}
