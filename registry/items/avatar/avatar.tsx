import * as React from "react";
import { createContext } from "./primitives/create-context";

type Status = "idle" | "loading" | "loaded" | "error";
interface AvatarContextValue {
  status: Status;
  setStatus: (status: Status) => void;
}
const [AvatarProvider, useAvatar] = createContext<AvatarContextValue>("Avatar");

export interface AvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: "sm" | "md" | "lg" | "xl";
}

export const Avatar = React.forwardRef<HTMLSpanElement, AvatarProps>(function Avatar({ size = "md", ...props }, ref) {
  const [status, setStatus] = React.useState<Status>("idle");
  const value = React.useMemo(() => ({ status, setStatus }), [status]);
  return (
    <AvatarProvider value={value}>
      <span ref={ref} data-ui="avatar" data-size={size} {...props} />
    </AvatarProvider>
  );
});

export interface AvatarImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "alt" | "src"> {
  /** Required. Use "" only if the name is shown next to the avatar. */
  alt: string;
  /** Image URL. A string only (newer @types/react also allow a Blob here). */
  src?: string;
}

/** Preloads the image and renders it only once loaded, so the fallback never flashes a broken image. */
export const AvatarImage = React.forwardRef<HTMLImageElement, AvatarImageProps>(function AvatarImage(
  { src, referrerPolicy, crossOrigin, ...props },
  ref
) {
  const { status, setStatus } = useAvatar("AvatarImage");

  React.useEffect(() => {
    if (!src) return setStatus("error");
    let cancelled = false;
    setStatus("loading");
    const img = new window.Image();
    img.onload = () => !cancelled && setStatus("loaded");
    img.onerror = () => !cancelled && setStatus("error");
    if (referrerPolicy) img.referrerPolicy = referrerPolicy;
    if (crossOrigin) img.crossOrigin = crossOrigin;
    img.src = src;
    return () => {
      cancelled = true;
      img.onload = img.onerror = null;
    };
  }, [src, referrerPolicy, crossOrigin, setStatus]);

  if (status !== "loaded") return null;
  return <img ref={ref} data-ui="avatar-image" src={src} referrerPolicy={referrerPolicy} crossOrigin={crossOrigin} {...props} />;
});

export interface AvatarFallbackProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Wait before showing the fallback, to avoid a flash while a fast image loads. */
  delayMs?: number;
}

export const AvatarFallback = React.forwardRef<HTMLSpanElement, AvatarFallbackProps>(function AvatarFallback(
  { delayMs, ...props },
  ref
) {
  const { status } = useAvatar("AvatarFallback");
  const [ready, setReady] = React.useState(delayMs === undefined);

  React.useEffect(() => {
    if (delayMs === undefined) return;
    const id = setTimeout(() => setReady(true), delayMs);
    return () => clearTimeout(id);
  }, [delayMs]);

  if (!ready || status === "loaded") return null;
  return <span ref={ref} data-ui="avatar-fallback" {...props} />;
});

export const AvatarGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function AvatarGroup(props, ref) {
    return <div ref={ref} role="group" data-ui="avatar-group" {...props} />;
  }
);
