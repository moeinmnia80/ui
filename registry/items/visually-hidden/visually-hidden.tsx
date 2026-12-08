import * as React from "react";

const style: React.CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
};

/** Hidden visually, still read by screen readers. Inline styles: works without any CSS. */
export const VisuallyHidden = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  function VisuallyHidden({ style: userStyle, ...props }, ref) {
    return <span ref={ref} style={{ ...style, ...userStyle }} {...props} />;
  }
);
