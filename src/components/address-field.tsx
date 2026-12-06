import { useEffect, useId, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { countryName } from "@/data/countries";
import { suggestAddresses, type AddressSuggestion } from "@/lib/address";

const MIN_CHARS = 3;
const DEBOUNCE_MS = 250;

/**
 * Street field with live address suggestions. Typing is never blocked: with no match,
 * a slow lookup or the lookup being down, the customer just keeps typing the address.
 */
export function AddressField({
  label,
  value,
  onChange,
  onPick,
  country,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onPick: (suggestion: AddressSuggestion) => void;
  /** ISO code of the selected country, used to rank results. */
  country: string;
  autoComplete: string;
}) {
  const uid = useId();
  const inputId = `pay-address-${uid}`;
  const listId = `${inputId}-list`;
  const [items, setItems] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const skip = useRef(false);
  const seq = useRef(0);

  useEffect(() => {
    if (skip.current) {
      skip.current = false;
      return;
    }
    const query = value.trim();
    const ticket = ++seq.current;
    if (query.length < MIN_CHARS) {
      setItems([]);
      setOpen(false);
      return;
    }
    const timer = window.setTimeout(() => {
      suggestAddresses({ data: { q: query, country } })
        .then((found) => {
          if (ticket !== seq.current) return;
          setItems(found);
          setActive(-1);
          setOpen(found.length > 0 && document.activeElement === inputRef.current);
        })
        .catch(() => {
          if (ticket === seq.current) {
            setItems([]);
            setOpen(false);
          }
        });
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [value, country]);

  // Keep the list inside what is actually visible: the phone keyboard covers the lower half of the screen.
  useEffect(() => {
    if (!open) return;
    const fit = () => {
      const input = inputRef.current;
      const list = listRef.current;
      if (!input || !list) return;
      const view = window.visualViewport;
      const bottom = view ? view.offsetTop + view.height : window.innerHeight;
      const space = bottom - input.getBoundingClientRect().bottom - 12;
      if (space < 170) {
        input.scrollIntoView({ block: "start" });
      }
      const room = bottom - input.getBoundingClientRect().bottom - 12;
      list.style.maxHeight = `${Math.max(120, Math.min(340, room))}px`;
    };
    fit();
    window.visualViewport?.addEventListener("resize", fit);
    return () => window.visualViewport?.removeEventListener("resize", fit);
  }, [open, items]);

  function pick(item: AddressSuggestion) {
    seq.current += 1;
    skip.current = item.line !== value;
    setOpen(false);
    setItems([]);
    onPick(item);
    // A bare street keeps the cursor here so the number can be added; a full address closes the keyboard.
    if (item.complete) inputRef.current?.blur();
    else {
      skip.current = false;
      inputRef.current?.focus();
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || items.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index <= 0 ? items.length - 1 : index - 1));
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      pick(items[active]);
    } else if (event.key === "Escape") {
      event.stopPropagation();
      setOpen(false);
    }
  }

  return (
    <div className="relative mt-4">
      <label htmlFor={inputId} className="block">
        <span className="text-[11px] tracking-wide text-mute">{label}</span>
      </label>
      <input
        ref={inputRef}
        id={inputId}
        value={value}
        autoComplete={autoComplete}
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => {
          if (items.length > 0) setOpen(true);
        }}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        className="pay-field mt-1"
      />
      {open && items.length > 0 ? (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Address suggestions"
          className="address-list"
        >
          {items.map((item, index) => (
            <li
              key={item.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              data-active={index === active}
              className="address-option"
              // pointerdown keeps focus in the input so the list doesn't close before the tap lands.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => pick(item)}
              onMouseEnter={() => setActive(index)}
            >
              <MapPin className="mt-0.5 size-4 shrink-0 text-mute" strokeWidth={1.25} aria-hidden="true" />
              <span className="min-w-0">
                <span className="block truncate text-[15px] text-ink">{item.line}</span>
                <span className="block truncate text-[13px] text-mute">
                  {[[item.postcode, item.city].filter(Boolean).join(" "), item.state, countryName(item.countryCode)]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </span>
            </li>
          ))}
          <li role="presentation" className="address-credit">
            Suggestions from OpenStreetMap contributors
          </li>
        </ul>
      ) : null}
    </div>
  );
}
