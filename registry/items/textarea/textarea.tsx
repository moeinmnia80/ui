import * as React from "react";
import { useFieldControl } from "./primitives/field-context";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Grow with content using CSS `field-sizing: content` (no JS). Ignored by browsers without support. */
  autoResize?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { autoResize = false, ...props },
  ref
) {
  const control = useFieldControl(props);
  return <textarea ref={ref} data-ui="textarea" data-auto-resize={autoResize || undefined} {...props} {...control} />;
});
