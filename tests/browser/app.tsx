import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../../build/playground/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../../build/playground/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger } from "../../build/playground/components/ui/select";
import { Toaster, toast } from "../../build/playground/components/ui/toast";

function App() {
  const [log, setLog] = React.useState<string[]>([]);
  const note = (m: string) => setLog((l) => [...l, m]);
  return (
    <main style={{ minHeight: "300vh", padding: "1rem", fontFamily: "system-ui" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Dialog onOpenChange={(o) => note(`dialog:${o}`)}>
          <DialogTrigger asChild><Button id="dlg-open">Open dialog</Button></DialogTrigger>
          <DialogContent data-testid="dlg">
            <DialogHeader><DialogTitle>Rename</DialogTitle><DialogDescription>Pick a new name.</DialogDescription></DialogHeader>
            <input id="dlg-input" aria-label="name" style={{ padding: 8 }} />
            <DialogFooter><DialogClose asChild><Button id="dlg-cancel" variant="outline">Cancel</Button></DialogClose><Button id="dlg-ok">Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
        <Dialog open={false} onOpenChange={(o) => note(`ctrl:${o}`)}>
          <DialogTrigger asChild><Button id="ctrl-open" variant="outline">Controlled (refuses)</Button></DialogTrigger>
          <DialogContent data-testid="ctrl-dlg"><DialogHeader><DialogTitle>Never shown</DialogTitle></DialogHeader></DialogContent>
        </Dialog>
        <Button id="toast-btn" variant="secondary" onClick={() => toast.success("Saved", { description: "All good" })}>Toast</Button>
        <div style={{ inlineSize: 220 }}>
          <Select onValueChange={(v) => note(`select:${v}`)}>
            <SelectTrigger id="sel-top" aria-label="Top" placeholder="Pick" />
            <SelectContent aria-label="Top options" data-testid="sel-top-list">
              {["Apple", "Banana", "Cherry", "Dragonfruit", "Elderberry"].map((f) => <SelectItem key={f} value={f.toLowerCase()}>{f}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      {/* near the bottom of the viewport: the list must flip upwards */}
      <div style={{ position: "fixed", insetBlockEnd: 16, insetInlineStart: 16, inlineSize: 220 }}>
        <Select>
          <SelectTrigger id="sel-bottom" aria-label="Bottom" placeholder="Pick" />
          <SelectContent aria-label="Bottom options" data-testid="sel-bottom-list">
            {Array.from({ length: 12 }, (_, i) => <SelectItem key={i} value={`o${i}`}>Option {i + 1}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <pre id="log" hidden>{JSON.stringify(log)}</pre>
      <Toaster />
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
