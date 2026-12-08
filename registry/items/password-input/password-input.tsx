import * as React from "react";
import { Input, type InputProps } from "./input";
import { InputGroup, InputGroupAddon, InputGroupButton } from "./input-group";

export interface PasswordInputProps extends Omit<InputProps, "type" | "size"> {
  /** Accessible name of the reveal button (translate it!). It stays constant; aria-pressed carries the state. */
  toggleLabel?: string;
}

const Eye = ({ off }: { off: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M3 3l18 18" />}
  </svg>
);

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { toggleLabel = "Show password", autoComplete = "current-password", ...props },
  ref
) {
  const [visible, setVisible] = React.useState(false);
  return (
    <InputGroup>
      <Input ref={ref} type={visible ? "text" : "password"} autoComplete={autoComplete} {...props} />
      <InputGroupAddon>
        <InputGroupButton aria-label={toggleLabel} aria-pressed={visible} disabled={props.disabled} onClick={() => setVisible((v) => !v)}>
          <Eye off={visible} />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
});
