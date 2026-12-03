"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, RotateCcw, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const suggestions = [
  "¿Cómo uso el explorador?",
  "Estima la incidencia de Perú en 2019",
  "¿Qué es el exposoma?",
  "¿Qué tan confiable es la estimación?",
];
const transport = new DefaultChatTransport({ api: "/api/chat" });
export function Chat() {
  const [open, setOpen] = useState(true);
  const [input, setInput] = useState("");
  const reduced = useReducedMotion();
  const {
    messages,
    sendMessage,
    status,
    error,
    stop,
    setMessages,
    clearError,
  } = useChat({ transport });
  const busy = status === "submitted" || status === "streaming";
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [messages, busy]);
  const ask = (text: string) => {
    if (text && !busy) {
      setInput("");
      void sendMessage({ text });
    }
  };
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="button primary chat-launch">
        <MessageCircle size={19} aria-hidden />
        Pregúntale a ExpoTB
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="chat-overlay" />
        <Dialog.Content className="chat-dialog" asChild>
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <header>
              <Dialog.Title>Pregúntale a ExpoTB</Dialog.Title>
              <Dialog.Close className="button" aria-label="Cerrar asistente">
                <X size={20} aria-hidden />
              </Dialog.Close>
            </header>
            <Dialog.Description>
              Prueba «¿Cómo uso el explorador?» o «Estima la incidencia de Perú
              en 2019».
            </Dialog.Description>
            <button
              className="button chat-reset"
              type="button"
              disabled={messages.length === 0 && !busy && !error}
              title={
                messages.length === 0
                  ? "Disponible cuando haya mensajes en la conversación"
                  : undefined
              }
              onClick={() => {
                void stop();
                setMessages([]);
                clearError();
                setInput("");
              }}
            >
              <RotateCcw size={16} aria-hidden />
              Nueva conversación
            </button>
            <div
              className="chat-history"
              role="log"
              aria-label="Conversación"
              aria-busy={busy}
            >
              {messages.length === 0 && (
                <div className="chat-welcome">
                  <svg viewBox="0 0 240 130" aria-hidden focusable="false">
                    <rect width="240" height="130" rx="14" fill="#fbe6c4" />
                    <path d="M0 70 L24 48 L38 56 L62 30 L76 42 L84 38 L112 66 L132 52 L150 40 L162 48 L182 24 L196 38 L206 34 L240 60 V130 H0Z" fill="#a2b5c8" />
                    <path d="M62 30 L76 42 L84 38 L112 66 L90 70 L78 54 L68 44Z M182 24 L196 38 L206 34 L240 60 L214 64 L198 48 L188 40Z" fill="#7f98b3" />
                    <path d="M62 30 L54 42 L58 40 L62 47 L66 41 L70 45Z M182 24 L174 36 L178 34 L182 41 L186 35 L190 39Z" fill="#fffaf0" />
                    <circle cx="206" cy="22" r="12" fill="#f0a94a" />
                    <circle cx="206" cy="22" r="9" fill="#fdd283" />
                    <path d="M0 98 C50 80 100 92 150 100 C190 106 220 92 240 94 V130 H0Z" fill="#6aa07b" />
                    <path d="M0 114 C60 104 130 112 240 108 V130 H0Z" fill="#45805a" />
                    <path d="M25 87 H49 V102 H25Z" fill="#e8cfa5" />
                    <path d="M20 88.5 Q20 87 21.4 86 L35.2 75.3 Q37 74 38.8 75.3 L52.6 86 Q54 87 54 88.5 Z" fill="#b9532b" />
                    <path d="M34 102 V95 Q34 92 37.5 92 Q41 92 41 95 V102Z" fill="#8b5a43" />
                    <path d="M44 72 c-3 -6 5 -9 2 -15" stroke="#8a8580" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".5" />
                    <path d="M74 14 h110 a10 10 0 0 1 10 10 v40 a10 10 0 0 1 -10 10 h-70 q-2 0 -3.5 1.3 l-12.5 11.2 q-2 1.6 -2 -1 v-11.5 h-22 a10 10 0 0 1 -10 -10 v-40 a10 10 0 0 1 10 -10z" fill="#fffaf0" />
                    <g transform="translate(94 22)">
                      <path d="M8.9 0 h2.2 v15.2 q0 1.4 1.2 2.2 l7.4 4.3 -1 1.8 -8.7 -4.6 -8.7 4.6 -1 -1.8 7.4 -4.3 q1.2 -.8 1.2 -2.2z" fill="#a8412a" />
                      <path d="M7 4 c-7 1 -11 9 -12 17 c-1 5 2 6 7 5 c3 -1 5 -4 5 -7z" fill="#e07f62" />
                      <path d="M13 4 c7 1 11 9 12 17 c1 5 -2 6 -7 5 c-3 -1 -5 -4 -5 -7z" fill="#e07f62" />
                    </g>
                    <g fill="#d9bfa0">
                      <rect x="134" y="28" width="46" height="5" rx="2.5" />
                      <rect x="134" y="39" width="36" height="5" rx="2.5" />
                      <rect x="134" y="50" width="42" height="5" rx="2.5" />
                    </g>
                    <g fill="#a8412a">
                      <circle cx="104" cy="64" r="2" />
                      <circle cx="112" cy="64" r="2" opacity=".6" />
                      <circle cx="120" cy="64" r="2" opacity=".3" />
                    </g>
                  </svg>
                  <p>
                    Pregunta por los datos, los modelos o cómo usar cada página.
                  </p>
                  <div className="chat-chips">
                    {suggestions.map((text) => (
                      <button
                        key={text}
                        type="button"
                        className="chat-chip"
                        onClick={() => ask(text)}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((message, position) => {
                // Número de solicitud: cuenta las preguntas hasta este mensaje.
                const ticket = String(
                  Math.max(
                    1,
                    messages
                      .slice(0, position + 1)
                      .filter((item) => item.role === "user").length,
                  ),
                ).padStart(3, "0");
                const answer = message.parts
                  .flatMap((part) => (part.type === "text" ? [part.text] : []))
                  .join("\n");
                return (
                  answer && (
                    <p
                      className={`chat-message ${message.role === "user" ? "from-user" : "from-bot"}`}
                      key={message.id}
                    >
                      <small className="chat-ticket">
                        {message.role === "user" ? "Solicitud" : "Informe"} n.º{" "}
                        {ticket}
                      </small>
                      <strong>
                        {message.role === "user" ? "Tú" : "ExpoTB"}
                      </strong>
                      <br />
                      {answer.replaceAll("**", "")}
                    </p>
                  )
                );
              })}
              <div ref={end} />
            </div>
            {error && (
              <p role="alert" className="note warning">
                {error.message}
              </p>
            )}
            {busy && (
              <p role="status" className="chat-typing">
                <span aria-hidden className="dots">
                  <i />
                  <i />
                  <i />
                </span>
                Consultando…
              </p>
            )}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const text = input.trim();
                if (text && !busy) {
                  setInput("");
                  void sendMessage({ text });
                }
              }}
            >
              <label className="field">
                Escribe tu pregunta sobre ExpoTB
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      ask(input.trim());
                    }
                  }}
                  rows={2}
                  maxLength={1200}
                />
              </label>
              <div className="actions">
                <button
                  className="button primary"
                  disabled={!input.trim() || busy}
                >
                  Enviar
                </button>
                {busy && (
                  <button
                    type="button"
                    className="button"
                    onClick={() => void stop()}
                  >
                    Detener respuesta
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
