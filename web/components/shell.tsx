"use client";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { ApiError } from "@/lib/api";
import { MaterialIcon } from "./material-icon";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

const Chat = dynamic(() => import("./chat").then((module) => module.Chat), {
  ssr: false,
});
export function Shell({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: (count, error) =>
              count < 2 && !(error instanceof ApiError && error.status < 500),
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <NuqsAdapter>
        <Frame>{children}</Frame>
      </NuqsAdapter>
    </QueryClientProvider>
  );
}
function Frame({ children }: { children: ReactNode }) {
  const [chatLoaded, setChatLoaded] = useState(false);
  return (
    <>
      <a href="#contenido" className="skip">
        Saltar al contenido
      </a>
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
      {chatLoaded ? (
        <Chat />
      ) : (
        <button
          type="button"
          className="button primary chat-launch"
          onClick={() => setChatLoaded(true)}
        >
          <MaterialIcon name="chat" />
          Pregúntale a ExpoTB
        </button>
      )}
    </>
  );
}
