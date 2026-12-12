import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../../build/playground/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../../build/playground/components/ui/dialog";
import { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger } from "../../build/playground/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../build/playground/components/ui/tooltip";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../build/playground/components/ui/dropdown-menu";

function App() {
  const [log, setLog] = React.useState<string[]>([]);
  const note = (m: string) => setLog((l) => [...l, m]);
  const [bold, setBold] = React.useState(false);
  return (
    <main style={{ minHeight: "200vh", padding: "7rem 1rem 1rem 12rem", fontFamily: "system-ui" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Popover onOpenChange={(o) => note(`pop:${o}`)}>
          <PopoverTrigger asChild><Button id="pop">Popover</Button></PopoverTrigger>
          <PopoverContent data-testid="pop-content">
            <PopoverTitle>Dimensions</PopoverTitle>
            <input id="pop-input" aria-label="Width" />
            <PopoverClose asChild><Button id="pop-done" size="sm">Done</Button></PopoverClose>
          </PopoverContent>
        </Popover>

        <Tooltip delayDuration={100} closeDelay={150}>
          <TooltipTrigger><Button id="tip" variant="outline">Hover me</Button></TooltipTrigger>
          <TooltipContent data-testid="tip-content">Saves your work</TooltipContent>
        </Tooltip>

        <DropdownMenu onOpenChange={(o) => note(`menu:${o}`)}>
          <DropdownMenuTrigger asChild><Button id="menu" variant="secondary">Actions</Button></DropdownMenuTrigger>
          <DropdownMenuContent data-testid="menu-content">
            <DropdownMenuItem onSelect={() => note("edit")}>Edit</DropdownMenuItem>
            <DropdownMenuItem>Duplicate</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={bold} onCheckedChange={setBold}>Bold</DropdownMenuCheckboxItem>
            <DropdownMenuItem destructive>Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Dialog>
          <DialogTrigger asChild><Button id="dlg">Dialog</Button></DialogTrigger>
          <DialogContent data-testid="dlg-content">
            <DialogTitle>Inside</DialogTitle>
            <Popover>
              <PopoverTrigger asChild><Button id="dlg-pop">Nested popover</Button></PopoverTrigger>
              <PopoverContent data-testid="dlg-pop-content"><PopoverTitle>Nested</PopoverTitle></PopoverContent>
            </Popover>
          </DialogContent>
        </Dialog>
      </div>
      {/* near the bottom edge: must flip upward */}
      <div style={{ position: "fixed", insetBlockEnd: 8, insetInlineStart: 16 }}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button id="menu-low">Low menu</Button></DropdownMenuTrigger>
          <DropdownMenuContent data-testid="menu-low-content">
            {Array.from({ length: 6 }, (_, i) => <DropdownMenuItem key={i}>Item {i + 1}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <pre id="log" hidden>{JSON.stringify(log)}</pre>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
