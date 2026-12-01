"use client";

import * as Tabs from "@radix-ui/react-tabs";
import * as Slider from "@radix-ui/react-slider";
import type { ReactNode } from "react";
import { tabIcons } from "@/lib/visual";
import { number } from "@/lib/scenario";
import { MaterialIcon } from "../material-icon";

export function TabGroup({
  value,
  change,
  tabs,
  children,
}: {
  value: string;
  change: (id: string) => void;
  tabs: Record<string, string>;
  children: ReactNode;
}) {
  return (
    <Tabs.Root value={value} onValueChange={change}>
      <Tabs.List className="tabs" aria-label="Vistas del módulo">
        {Object.entries(tabs).map(([id, label]) => (
          <Tabs.Trigger key={id} value={id}>
            <MaterialIcon name={tabIcons[id] ?? "info"} size={16} />
            {label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value={value} className="tab-content">
        {children}
      </Tabs.Content>
    </Tabs.Root>
  );
}

export function Range({
  id,
  label,
  value,
  min,
  max,
  change,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  change: (value: number) => void;
}) {
  return (
    <div className="field scenario-range">
      <div className="range-label">
        <span id={id}>{label}</span>
        <span title={`Rango del control: ${min} a ${max}.`}>
          <MaterialIcon name="help" size={14} />
        </span>
      </div>
      <output
        className="range-value"
        style={{
          left: `clamp(1.4rem, ${(100 * (value - min)) / (max - min)}%, calc(100% - 1.4rem))`,
        }}
      >
        {number(value, 2)}
      </output>
      <Slider.Root
        className="slider"
        value={[value]}
        min={min}
        max={max}
        step={0.01}
        onValueChange={([next]) => {
          if (next !== undefined) change(next);
        }}
      >
        <Slider.Track className="slider-track">
          <Slider.Range className="slider-range" />
        </Slider.Track>
        <Slider.Thumb className="slider-thumb" aria-labelledby={id} />
      </Slider.Root>
    </div>
  );
}
export function Select({
  label,
  value,
  change,
  options,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
  options: readonly (readonly [string, string])[];
}) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(event) => change(event.target.value)}>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
