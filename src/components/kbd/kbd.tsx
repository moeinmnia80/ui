import * as React from "react";

export const Kbd = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(function Kbd(props, ref) {
  return <kbd ref={ref} data-ui="kbd" {...props} />;
});
