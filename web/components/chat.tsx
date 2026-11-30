"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, X } from "lucide-react";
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
              className="button"
              type="button"
              onClick={() => {
                void stop();
                setMessages([]);
                clearError();
                setInput("");
              }}
            >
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
                  <svg viewBox="0 0 64 64" aria-hidden>
                    <circle cx="32" cy="32" r="26" />
                    <path d="M20 40c4-10 8-14 12-14s8 4 12 14" />
                    <circle cx="25" cy="25" r="2.5" />
                    <circle cx="39" cy="25" r="2.5" />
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
              {messages.map((message) => {
                const answer = message.parts
                  .flatMap((part) => (part.type === "text" ? [part.text] : []))
                  .join("\n");
                return (
                  answer && (
                    <p
                      className={`chat-message ${message.role === "user" ? "from-user" : "from-bot"}`}
                      key={message.id}
                    >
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
