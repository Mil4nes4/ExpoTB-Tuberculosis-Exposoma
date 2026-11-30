"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { exposomeItem, homeLink, navGroups } from "@/lib/nav";
import { NavArt } from "./nav-art";

type Indicator = { left: number; width: number } | null;

// Encabezado: transparente sobre la portada, se compacta al bajar, menú
// ampliado por grupos y pantalla completa en móvil.
export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [indicator, setIndicator] = useState<Indicator>(null);
  const header = useRef<HTMLElement>(null);
  const nav = useRef<HTMLElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const sheetNode = useRef<HTMLDivElement>(null);
  const firstRoute = useRef(true);
  const origin = useRef<[number, number] | null>(null);
  const atTop = pathname === "/" && !scrolled;
  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(href + "/");

  // Progreso de lectura y estado compacto
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        const range = document.documentElement.scrollHeight - innerHeight;
        setScrolled(y > 30);
        setProgress(range > 0 ? Math.min(1, y / range) : 0);
      });
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, [pathname]);

  // Altura del encabezado, usada por la portada para no quedar tapada
  useEffect(() => {
    const node = header.current;
    if (!node) return;
    const sync = () =>
      document.documentElement.style.setProperty(
        "--head-h",
        node.offsetHeight + "px",
      );
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Marca deslizante bajo el enlace activo o el enlace señalado
  const place = (element: Element | null) => {
    const box = nav.current;
    if (!box || !element) return setIndicator(null);
    const a = box.getBoundingClientRect();
    const b = element.getBoundingClientRect();
    setIndicator({ left: b.left - a.left, width: b.width });
  };
  const placeActive = () =>
    place(nav.current?.querySelector('[data-active="true"]') ?? null);
  useEffect(() => {
    const frame = requestAnimationFrame(placeActive);
    addEventListener("resize", placeActive);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", placeActive);
    };
    // placeActive solo lee el DOM
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, atTop]);

  // Cierre con Escape o con un clic fuera del menú
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(null);
      if (sheet) {
        setSheet(false);
        burger.current?.focus();
      }
    };
    const outside = (event: MouseEvent) => {
      if (!(event.target as Element).closest(".sh-group")) setOpen(null);
    };
    addEventListener("keydown", key);
    addEventListener("click", outside);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("click", outside);
    };
  }, [sheet]);

  // Bloqueo de scroll y foco al abrir el menú móvil
  useEffect(() => {
    document.body.style.overflow = sheet ? "hidden" : "";
    if (sheet) sheetNode.current?.querySelector("a")?.focus();
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheet]);

  // Cortina circular entre páginas, desde el punto del clic
  useEffect(() => {
    const click = (event: MouseEvent) => {
      const link = (event.target as Element).closest('a[href^="/"]');
      if (!link || event.button || event.metaKey || event.ctrlKey) return;
      origin.current = event.detail ? [event.clientX, event.clientY] : null;
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, []);
  useEffect(() => {
    if (firstRoute.current) {
      firstRoute.current = false;
      return;
    }
    const main = document.getElementById("contenido");
    if (!main || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [x, y] = origin.current ?? [innerWidth / 2, 0];
    main.style.setProperty("--origin", `${x}px ${y}px`);
    main.classList.remove("route-reveal");
    void main.offsetWidth;
    main.classList.add("route-reveal");
    origin.current = null;
    const done = () => main.classList.remove("route-reveal");
    main.addEventListener("animationend", done, { once: true });
    return () => main.removeEventListener("animationend", done);
  }, [pathname]);

  const toggleSheet = () => {
    if (!sheet && burger.current) {
      const r = burger.current.getBoundingClientRect();
      sheetNode.current?.style.setProperty("--ox", r.left + r.width / 2 + "px");
      sheetNode.current?.style.setProperty("--oy", r.top + r.height / 2 + "px");
    }
    setSheet(!sheet);
  };
  const close = () => {
    setOpen(null);
    setSheet(false);
  };
  // Al pasar el puntero a otro elemento del menú se cierra lo que quedó abierto
  // por un clic o por el foco del teclado.
  const release = (keep?: HTMLElement | null, group?: string) => {
    const focused = document.activeElement;
    if (
      focused instanceof HTMLElement &&
      nav.current?.contains(focused) &&
      !keep?.contains(focused)
    )
      focused.blur();
    setOpen((current) => (current === group ? current : null));
  };
  const link = (href: string, label: string) => (
    <Link
      key={href}
      href={href}
      className="sh-link"
      data-nav
      data-active={isActive(href)}
      aria-current={isActive(href) ? "page" : undefined}
      onPointerEnter={(event) => {
        release();
        place(event.currentTarget);
      }}
      onFocus={(event) => place(event.currentTarget)}
      onClick={close}
    >
      {label}
    </Link>
  );

  return (
    <>
      <header
        ref={header}
        className="site-head"
        data-top={atTop}
        data-scrolled={scrolled}
        data-sheet={sheet}
        style={{ "--sp": progress } as CSSProperties}
      >
        <div className="site-head-in">
          <Link href="/" className="sh-brand" onClick={close}>
            <span className="sh-mark" aria-hidden />
            ExpoTB
          </Link>
          <nav
            ref={nav}
            className="sh-nav"
            aria-label="Principal"
            onPointerLeave={placeActive}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                placeActive();
            }}
          >
            {link(homeLink.href, homeLink.label)}
            {link(exposomeItem.href, exposomeItem.label)}
            {navGroups.map((group) => {
              const current = group.items.some((item) => isActive(item.href));
              return (
                <div
                  className="sh-group"
                  key={group.label}
                  data-open={open === group.label}
                  onPointerEnter={(event) =>
                    release(event.currentTarget, group.label)
                  }
                >
                  <button
                    type="button"
                    className="sh-link sh-trigger"
                    data-nav
                    data-active={current}
                    aria-expanded={open === group.label}
                    aria-controls={"panel-" + group.label}
                    onPointerEnter={(event) => place(event.currentTarget)}
                    onFocus={(event) => place(event.currentTarget)}
                    onClick={() =>
                      setOpen(open === group.label ? null : group.label)
                    }
                  >
                    {group.label}
                    <span className="sh-caret" aria-hidden />
                  </button>
                  <div
                    className="sh-panel"
                    id={"panel-" + group.label}
                    style={{ "--n": group.items.length } as CSSProperties}
                  >
                    {group.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={isActive(item.href) ? "page" : undefined}
                        style={{ "--c": item.color } as CSSProperties}
                        onClick={close}
                      >
                        <span className="sh-art" aria-hidden>
                          <NavArt kind={item.art} />
                        </span>
                        <span className="sh-txt">
                          <b>{item.label}</b>
                          <small>{item.text}</small>
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
            <Link href="/prediccion" className="sh-cta" onClick={close}>
              Estimar un escenario
            </Link>
            <i
              className="sh-ind"
              aria-hidden
              style={
                indicator
                  ? {
                      width: indicator.width,
                      transform: `translate(${indicator.left}px,-50%)`,
                      opacity: 1,
                    }
                  : undefined
              }
            />
          </nav>
          <button
            ref={burger}
            type="button"
            className="sh-burger"
            aria-expanded={sheet}
            aria-controls="sh-sheet"
            aria-label={sheet ? "Cerrar menú" : "Menú"}
            onClick={toggleSheet}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>
      <div
        id="sh-sheet"
        ref={sheetNode}
        className="sh-sheet"
        data-open={sheet}
        inert={!sheet}
      >
        <nav aria-label="Menú principal">
          <p className="sh-h">Visión general</p>
          <Link
            href="/"
            aria-current={isActive("/") ? "page" : undefined}
            style={{ "--c": "#d9732f" } as CSSProperties}
            onClick={close}
          >
            <i aria-hidden />
            Inicio
          </Link>
          <Link
            href={exposomeItem.href}
            aria-current={isActive(exposomeItem.href) ? "page" : undefined}
            style={{ "--c": exposomeItem.color } as CSSProperties}
            onClick={close}
          >
            <i aria-hidden />
            {exposomeItem.label}
            <small>{exposomeItem.text}</small>
          </Link>
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="sh-h">{group.label}</p>
              {group.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  style={{ "--c": item.color } as CSSProperties}
                  onClick={close}
                >
                  <i aria-hidden />
                  {item.label}
                  <small>{item.text}</small>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <Link href="/prediccion" className="sh-cta" onClick={close}>
          Estimar un escenario
        </Link>
      </div>
    </>
  );
}
