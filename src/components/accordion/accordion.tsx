import * as React from "react";
import { createContext } from "./primitives/create-context";
import { useControllableState } from "./primitives/use-controllable-state";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible";

type HeadingLevel = 2 | 3 | 4 | 5 | 6;

interface AccordionContextValue {
  values: string[];
  setItem: (value: string, open: boolean) => void;
  headingLevel: HeadingLevel;
  disabled: boolean;
}
const [AccordionProvider, useAccordion] = createContext<AccordionContextValue>("Accordion");

interface CommonProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  /** Heading level wrapped around each trigger (WAI-ARIA accordion pattern). Default: 3. */
  headingLevel?: HeadingLevel;
  disabled?: boolean;
}
interface SingleProps extends CommonProps {
  type: "single";
  value?: string;
  defaultValue?: string;
  /** "" means everything is closed. */
  onValueChange?: (value: string) => void;
  /** Allow closing the open item. Default: false (one item always stays open once opened). */
  collapsible?: boolean;
}
interface MultipleProps extends CommonProps {
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}
export type AccordionProps = SingleProps | MultipleProps;

const toArray = (v: string | string[] | undefined) => (v === undefined ? undefined : Array.isArray(v) ? v : v ? [v] : []);

const TRIGGER = '[data-ui="accordion-trigger"]:not(:disabled):not([aria-disabled="true"])';

export const Accordion = React.forwardRef<HTMLDivElement, AccordionProps>(function Accordion(props, ref) {
  const { type, value, defaultValue, onValueChange, headingLevel = 3, disabled = false, onKeyDown, collapsible: collapsibleProp, ...rest } =
    props as AccordionProps & { collapsible?: boolean };
  const collapsible = type === "single" ? !!collapsibleProp : true;

  const [values, setValues] = useControllableState<string[]>({
    value: toArray(value),
    defaultValue: toArray(defaultValue) ?? [],
    onChange: (next) =>
      type === "single" ? (onValueChange as SingleProps["onValueChange"])?.(next[0] ?? "") : (onValueChange as MultipleProps["onValueChange"])?.(next),
  });

  const setItem = React.useCallback(
    (item: string, open: boolean) =>
      setValues((prev) => {
        if (type === "single") return open ? [item] : collapsible ? [] : prev;
        return open ? (prev.includes(item) ? prev : [...prev, item]) : prev.filter((v) => v !== item);
      }),
    [type, collapsible, setValues]
  );

  const ctx = React.useMemo(() => ({ values, setItem, headingLevel, disabled }), [values, setItem, headingLevel, disabled]);

  return (
    <AccordionProvider value={ctx}>
      <div
        ref={ref}
        data-ui="accordion"
        {...rest}
        // WAI-ARIA (optional but expected): Up/Down/Home/End move between headers; Tab still visits each one
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          const current = (event.target as HTMLElement).closest<HTMLElement>(TRIGGER);
          if (!current) return;
          const triggers = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(TRIGGER));
          const i = triggers.indexOf(current);
          const next =
            event.key === "ArrowDown" ? triggers[(i + 1) % triggers.length]
            : event.key === "ArrowUp" ? triggers[(i - 1 + triggers.length) % triggers.length]
            : event.key === "Home" ? triggers[0]
            : event.key === "End" ? triggers[triggers.length - 1]
            : undefined;
          if (next) {
            event.preventDefault();
            next.focus();
          }
        }}
      />
    </AccordionProvider>
  );
});

const ItemContext = React.createContext<string | null>(null);

export interface AccordionItemProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  value: string;
  disabled?: boolean;
}

export const AccordionItem = React.forwardRef<HTMLDivElement, AccordionItemProps>(function AccordionItem(
  { value, disabled, ...props },
  ref
) {
  const accordion = useAccordion("AccordionItem");
  return (
    <ItemContext.Provider value={value}>
      <Collapsible
        ref={ref}
        data-ui="accordion-item"
        open={accordion.values.includes(value)}
        onOpenChange={(open) => accordion.setItem(value, open)}
        disabled={disabled ?? accordion.disabled}
        {...props}
      />
    </ItemContext.Provider>
  );
});

const Chevron = () => (
  <svg data-ui="accordion-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const AccordionTrigger = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  function AccordionTrigger({ children, ...props }, ref) {
    const { headingLevel } = useAccordion("AccordionTrigger");
    const Heading = `h${headingLevel}` as "h3";
    return (
      <Heading data-ui="accordion-header">
        <CollapsibleTrigger ref={ref} data-ui="accordion-trigger" {...props}>
          {children}
          <Chevron />
        </CollapsibleTrigger>
      </Heading>
    );
  }
);

export const AccordionContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function AccordionContent({ children, ...props }, ref) {
    return (
      <CollapsibleContent ref={ref} {...props}>
        <div data-ui="accordion-body">{children}</div>
      </CollapsibleContent>
    );
  }
);
