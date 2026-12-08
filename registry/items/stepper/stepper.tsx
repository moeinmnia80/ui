import * as React from "react";
import { createContext } from "./primitives/create-context";
import { VisuallyHidden } from "./primitives/visually-hidden";

interface StepperContextValue {
  current: number;
  onStepClick?: (step: number) => void;
  labels: { completed: string; current: string; upcoming: string };
}
const [StepperProvider, useStepper] = createContext<StepperContextValue>("Stepper");

export interface StepperProps extends Omit<React.HTMLAttributes<HTMLOListElement>, "onChange"> {
  /** The step the person is on, 1-based. Earlier steps are complete, later ones upcoming. */
  current: number;
  orientation?: "horizontal" | "vertical";
  /** Makes COMPLETED steps buttons, so people can go back. */
  onStepClick?: (step: number) => void;
  /** Screen-reader status text (translate it!). */
  labels?: Partial<StepperContextValue["labels"]>;
}

/** An ordered list of steps: the structure is real, so assistive tech announces "list, 4 items" and the position. */
export const Stepper = React.forwardRef<HTMLOListElement, StepperProps>(function Stepper(
  { current, orientation = "horizontal", onStepClick, labels, ...props },
  ref
) {
  const value = React.useMemo(
    () => ({ current, onStepClick, labels: { completed: "completed", current: "current step", upcoming: "not started", ...labels } }),
    [current, onStepClick, labels]
  );
  return (
    <StepperProvider value={value}>
      <ol ref={ref} data-ui="stepper" data-orientation={orientation} {...props} />
    </StepperProvider>
  );
});

export interface StepperItemProps extends Omit<React.LiHTMLAttributes<HTMLLIElement>, "title"> {
  /** Position of this step, 1-based. */
  step: number;
  title: React.ReactNode;
  description?: React.ReactNode;
}

const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12l5 5L20 7" />
  </svg>
);

export const StepperItem = React.forwardRef<HTMLLIElement, StepperItemProps>(function StepperItem(
  { step, title, description, ...props },
  ref
) {
  const { current, onStepClick, labels } = useStepper("StepperItem");
  const status = step < current ? "complete" : step === current ? "current" : "upcoming";
  const interactive = status === "complete" && !!onStepClick;
  const statusText = status === "complete" ? labels.completed : status === "current" ? labels.current : labels.upcoming;

  const content = (
    <>
      <span data-ui="stepper-marker" aria-hidden="true">{status === "complete" ? <Check /> : step}</span>
      <span data-ui="stepper-text">
        <span data-ui="stepper-title">{title}</span>
        {description !== undefined && <span data-ui="stepper-description">{description}</span>}
        <VisuallyHidden>{`, ${statusText}`}</VisuallyHidden>
      </span>
    </>
  );

  return (
    <li ref={ref} data-ui="stepper-item" data-status={status} aria-current={status === "current" ? "step" : undefined} {...props}>
      {interactive ? (
        <button type="button" data-ui="stepper-trigger" onClick={() => onStepClick?.(step)}>{content}</button>
      ) : (
        <div data-ui="stepper-trigger">{content}</div>
      )}
    </li>
  );
});
