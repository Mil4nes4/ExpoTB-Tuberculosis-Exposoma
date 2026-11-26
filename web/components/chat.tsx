"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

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
              {messages.map((message) => {
                const answer = message.parts
                  .flatMap((part) => (part.type === "text" ? [part.text] : []))
                  .join("\n");
                return (
                  answer && (
                    <p className="chat-message" key={message.id}>
                      <strong>
                        {message.role === "user" ? "Tú" : "ExpoTB"}
                      </strong>
                      <br />
                      {answer.replaceAll("**", "")}
                    </p>
                  )
                );
              })}
            </div>
            {error && (
              <p role="alert" className="note warning">
                {error.message}
              </p>
            )}
            {busy && <p role="status">Consultando…</p>}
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
