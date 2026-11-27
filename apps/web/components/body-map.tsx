"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { ZONES, type ZoneId } from "@/lib/zones";

type View = "front" | "back";

type Props = {
  selected: ZoneId[];
  onToggle: (zone: ZoneId) => void;
  view: View;
  onViewChange: (view: View) => void;
  onClear: () => void;
};

/**
 * The figure is a pointer shortcut and is hidden from screen readers; the chip
 * buttons below it are the accessible controls (one tab stop per zone, with
 * aria-pressed), so keyboard and screen-reader users get the same choices.
 */
export function BodyMap({ selected, onToggle, view, onViewChange, onClear }: Props) {
  const [hovered, setHovered] = useState<ZoneId | null>(null);
  const zone = (id: ZoneId) => ({
    className: selected.includes(id) ? "zone is-on" : "zone",
    onClick: () => onToggle(id),
    onPointerEnter: () => setHovered(id),
    onPointerLeave: () => setHovered((current) => (current === id ? null : current)),
  });
  const hoveredZone = ZONES.find((item) => item.id === hovered);

  return (
    <div className="bodymap">
      <div className="seg" role="group" aria-label="Вид тела">
        <button type="button" aria-pressed={view === "front"} onClick={() => onViewChange("front")}>Спереди</button>
        <button type="button" aria-pressed={view === "back"} onClick={() => onViewChange("back")}>Сзади</button>
      </div>

      <div className="bodymap__canvas">
        <svg viewBox="0 0 320 620" aria-hidden="true">
          <g {...zone("head")}>
            <ellipse cx="160" cy="55" rx="39" ry="46" />
            {view === "front" && <path className="detail" d="M143 57c5 4 10 5 17 5s12-1 17-5" />}
          </g>
          <g {...zone("neck")}>
            <path d="M142 96v31l-14 13h64l-14-13V96c-10 9-26 9-36 0Z" />
          </g>
          <g {...zone("shoulders_arms")}>
            <path d="M127 132c-25 3-42 11-51 29-8 16-14 50-18 83l-12 106c-1 13 6 21 16 22 10 0 16-7 18-19l18-98 20-71 19-41Z" />
            <path d="M193 132c25 3 42 11 51 29 8 16 14 50 18 83l12 106c1 13-6 21-16 22-10 0-16-7-18-19l-18-98-20-71-19-41Z" />
            <circle cx="58" cy="378" r="15" />
            <circle cx="262" cy="378" r="15" />
          </g>
          {view === "front" ? (
            <>
              <g {...zone("chest")}>
                <path d="M126 132c11 7 57 7 68 0 13 13 19 38 18 66l-5 63H113l-5-63c-1-28 5-53 18-66Z" />
                <path className="detail" d="M160 146v104M119 195c21-8 61-8 82 0" />
              </g>
              <g {...zone("abdomen")}>
                <path d="M113 258c3 31 8 51 16 70h62c8-19 13-39 16-70-25 8-69 8-94 0Z" />
                <path className="detail" d="M160 274v39m-23-20h46" />
              </g>
            </>
          ) : (
            <g {...zone("lower_back")}>
              <path d="M126 132c11 7 57 7 68 0 13 13 19 38 18 66l-5 68h-94l-5-68c-1-28 5-53 18-66Z" />
              <path className="detail" d="M160 143v110m-20-86 20 9 20-9m-40 36 20 9 20-9m-35 36 15 8 15-8" />
            </g>
          )}
          <g {...zone("pelvis")}>
            <path d="M129 324c-8 22-10 43-4 65l35 16 35-16c6-22 4-43-4-65-18 8-44 8-62 0Z" />
          </g>
          <g {...zone("knees_legs")}>
            <path d="M126 383c-3 47-1 91 5 124l3 57h37l-2-58-9-105Z" />
            <path d="M194 383c3 47 1 91-5 124l-3 57h-37l2-58 9-105Z" />
          </g>
          <g {...zone("ankles_feet")}>
            <path d="M133 554h38l1 36c-4 12-52 12-54 2 0-8 8-15 15-21Z" />
            <path d="M187 554h-38l-1 36c4 12 52 12 54 2 0-8-8-15-15-21Z" />
          </g>
        </svg>
      </div>

      <div className="bodymap__foot">
        <p className="bodymap__hint">
          {hoveredZone ? <b>{hoveredZone.full}</b> : selected.length ? <>Выбрано зон: <b>{selected.length}</b></> : "Наведите на зону или выберите из списка"}
        </p>
        {selected.length > 0 && <button type="button" className="btn btn--ghost btn--sm" onClick={onClear}>Сбросить</button>}
      </div>

      <div className="chips" role="group" aria-label="Зоны тела">
        {ZONES.map((item) => {
          const isOn = selected.includes(item.id);
          return (
            <button key={item.id} type="button" className="chip" aria-pressed={isOn} onClick={() => onToggle(item.id)} title={item.full}>
              {isOn && <Check aria-hidden="true" />}
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
