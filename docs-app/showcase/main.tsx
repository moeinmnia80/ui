import * as React from "react";
import { createRoot } from "react-dom/client";
import "../../build/playground/components/ui/ui.css";
import { Button } from "../../build/playground/components/ui/button";
import { Badge } from "../../build/playground/components/ui/badge";
import { Avatar, AvatarFallback, AvatarGroup } from "../../build/playground/components/ui/avatar";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../../build/playground/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "../../build/playground/components/ui/field";
import { Input } from "../../build/playground/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "../../build/playground/components/ui/select";
import { Switch } from "../../build/playground/components/ui/switch";
import { Checkbox } from "../../build/playground/components/ui/checkbox";
import { Slider } from "../../build/playground/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../build/playground/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../../build/playground/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "../../build/playground/components/ui/alert";
import { Progress } from "../../build/playground/components/ui/progress";
import { Stepper, StepperItem } from "../../build/playground/components/ui/stepper";
import { ToggleGroup, ToggleGroupItem } from "../../build/playground/components/ui/toggle-group";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../../build/playground/components/ui/dialog";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "../../build/playground/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../build/playground/components/ui/tooltip";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger } from "../../build/playground/components/ui/dropdown-menu";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator } from "../../build/playground/components/ui/breadcrumb";
import { Kbd } from "../../build/playground/components/ui/kbd";
import { Toaster, toast } from "../../build/playground/components/ui/toast";

const SKINS = ["default", "violet", "glass", "soft", "brutal", "paper"] as const;
const dots = <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" /></svg>;

const TEAM = [["Sara Ahmadi", "سارا احمدی", "SA", "success", "Owner", "مالک"], ["Liam Chen", "لیام چن", "LC", "info", "Editor", "ویرایشگر"], ["Noor Haddad", "نور حداد", "NH", "warning", "Viewer", "بیننده"]] as const;

function App() {
  const [skin, setSkin] = React.useState<(typeof SKINS)[number]>("violet");
  const [dark, setDark] = React.useState(false);
  const [rtl, setRtl] = React.useState(false);
  const [sharp, setSharp] = React.useState(false);
  const [step, setStep] = React.useState(2);
  const [notify, setNotify] = React.useState(true);
  const t = (en: string, fa: string) => (rtl ? fa : en);

  React.useEffect(() => {
    const h = document.documentElement;
    skin === "default" ? h.removeAttribute("data-ui-skin") : h.setAttribute("data-ui-skin", skin);
    h.setAttribute("data-ui-theme", dark ? "dark" : "light");
    h.dir = rtl ? "rtl" : "ltr";
    h.lang = rtl ? "fa" : "en";
    sharp ? h.setAttribute("data-ui-shape", "sharp") : h.removeAttribute("data-ui-shape");
  }, [skin, dark, rtl, sharp]);

  return (
    <div className="page">
      <header className="bar">
        <div>
          <h1>@moeinmnia/ui</h1>
          <p>{t("Real components, zero runtime dependencies. Switch the look live:", "کامپوننت‌های واقعی، بدون هیچ وابستگی. ظاهر را زنده عوض کن:")}</p>
        </div>
        <div className="controls">
          <ToggleGroup type="single" value={skin} onValueChange={(v) => v && setSkin(v as typeof skin)} aria-label="Skin">
            {SKINS.map((s) => <ToggleGroupItem key={s} value={s}>{s}</ToggleGroupItem>)}
          </ToggleGroup>
          <label><Switch checked={dark} onCheckedChange={setDark} aria-label="Dark" /> {t("Dark", "تیره")}</label>
          <label><Switch checked={rtl} onCheckedChange={setRtl} aria-label="RTL" /> RTL</label>
          <label><Switch checked={sharp} onCheckedChange={setSharp} aria-label="Sharp" /> {t("Sharp", "گوشه‌تیز")}</label>
        </div>
      </header>

      <main className="grid">
        {/* 1 — settings form */}
        <Card>
          <CardHeader>
            <CardTitle>{t("Project settings", "تنظیمات پروژه")}</CardTitle>
            <CardDescription>{t("Name, region and limits for your deployment.", "نام، منطقه و محدودیت‌های استقرار.")}</CardDescription>
          </CardHeader>
          <CardContent className="stack">
            <Field><FieldLabel>{t("Project name", "نام پروژه")}</FieldLabel><Input defaultValue="warehouse-dashboard" /><FieldDescription>{t("Lowercase, no spaces.", "حروف کوچک، بدون فاصله.")}</FieldDescription></Field>
            <Field>
              <FieldLabel>{t("Region", "منطقه")}</FieldLabel>
              <Select defaultValue="fra"><SelectTrigger placeholder={t("Pick a region", "منطقه را انتخاب کن")} /><SelectContent aria-label="Regions">
                <SelectItem value="fra">Frankfurt (eu-central)</SelectItem><SelectItem value="iad">Virginia (us-east)</SelectItem><SelectItem value="sin">Singapore (ap-southeast)</SelectItem>
              </SelectContent></Select>
            </Field>
            <Field><FieldLabel>{t("Memory limit", "حد حافظه")}</FieldLabel><Slider defaultValue={60} aria-label="Memory" /></Field>
            <Field orientation="horizontal"><Switch checked={notify} onCheckedChange={setNotify} /><FieldLabel>{t("Email me on failed deploys", "ایمیل هنگام استقرار ناموفق")}</FieldLabel></Field>
            <Field orientation="horizontal"><Checkbox defaultChecked /><FieldLabel>{t("Preview every pull request", "پیش‌نمایش هر پول‌ریکوئست")}</FieldLabel></Field>
          </CardContent>
          <CardFooter><Button variant="outline">{t("Cancel", "انصراف")}</Button><Button onClick={() => toast.success(t("Settings saved", "ذخیره شد"), { description: t("Applied to 3 environments", "روی ۳ محیط اعمال شد") })}>{t("Save changes", "ذخیره")}</Button></CardFooter>
        </Card>

        {/* 2 — team + floating layers */}
        <Card>
          <CardHeader>
            <CardTitle>{t("Team", "تیم")}</CardTitle>
            <CardDescription>{t("3 people can access this project.", "۳ نفر به این پروژه دسترسی دارند.")}</CardDescription>
            <CardAction>
              <Popover>
                <PopoverTrigger asChild><Button size="sm">{t("Invite", "دعوت")}</Button></PopoverTrigger>
                <PopoverContent>
                  <PopoverTitle>{t("Invite a teammate", "دعوت هم‌تیمی")}</PopoverTitle>
                  <PopoverDescription>{t("They will get an email with a link.", "یک ایمیل با لینک دریافت می‌کنند.")}</PopoverDescription>
                  <Input aria-label="Email" type="email" placeholder="name@company.com" dir="ltr" />
                </PopoverContent>
              </Popover>
            </CardAction>
          </CardHeader>
          <CardContent className="stack">
            <AvatarGroup>{TEAM.map((m) => <Avatar key={m[2]}><AvatarFallback>{m[2]}</AvatarFallback></Avatar>)}</AvatarGroup>
            {TEAM.map((m) => (
              <div className="row" key={m[2]}>
                <Avatar size="sm"><AvatarFallback>{m[2]}</AvatarFallback></Avatar>
                <span className="grow">{t(m[0], m[1])}</span>
                <Badge variant={m[3] as "success"}>{t(m[4], m[5])}</Badge>
                <DropdownMenu>
                  <Tooltip><TooltipTrigger><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={t("Actions", "عملیات")}>{dots}</Button></DropdownMenuTrigger></TooltipTrigger><TooltipContent>{t("Member actions", "عملیات عضو")}</TooltipContent></Tooltip>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>{t(m[0], m[1])}</DropdownMenuLabel>
                    <DropdownMenuItem>{t("Change role", "تغییر نقش")}<DropdownMenuShortcut>R</DropdownMenuShortcut></DropdownMenuItem>
                    <DropdownMenuCheckboxItem checked>{t("Can deploy", "اجازهٔ استقرار")}</DropdownMenuCheckboxItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem destructive>{t("Remove", "حذف")}</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* 3 — deploy pipeline */}
        <Card>
          <CardHeader><CardTitle>{t("Deployment", "استقرار")}</CardTitle><CardDescription>{t("Click a finished step to go back.", "روی مرحلهٔ انجام‌شده بزن تا برگردی.")}</CardDescription></CardHeader>
          <CardContent className="stack">
            <Stepper current={step} onStepClick={setStep}>
              <StepperItem step={1} title={t("Build", "ساخت")} />
              <StepperItem step={2} title={t("Test", "تست")} />
              <StepperItem step={3} title={t("Release", "انتشار")} />
            </Stepper>
            <Progress value={step * 33} getValueLabel={(v) => `${v}%`} />
            <Alert variant={step === 3 ? "success" : "info"}>
              <AlertTitle>{step === 3 ? t("Live in production", "در محیط اصلی فعال شد") : t("Running checks", "در حال اجرای بررسی‌ها")}</AlertTitle>
              <AlertDescription>{t("142 of 142 tests passed.", "۱۴۲ از ۱۴۲ تست موفق بود.")}</AlertDescription>
            </Alert>
          </CardContent>
          <CardFooter><Button variant="outline" onClick={() => setStep(Math.max(1, step - 1))}>{t("Back", "قبلی")}</Button><Button onClick={() => setStep(Math.min(3, step + 1))}>{t("Next step", "مرحلهٔ بعد")}</Button></CardFooter>
        </Card>

        {/* 4 — docs */}
        <Card>
          <CardHeader>
            <Breadcrumb><BreadcrumbItem><BreadcrumbLink href="#">{t("Docs", "مستندات")}</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>{t("Shortcuts", "میان‌برها")}</BreadcrumbPage></BreadcrumbItem></Breadcrumb>
            <CardTitle>{t("Keyboard first", "اول کیبورد")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="nav">
              <TabsList><TabsTrigger value="nav">{t("Navigate", "پیمایش")}</TabsTrigger><TabsTrigger value="edit">{t("Edit", "ویرایش")}</TabsTrigger></TabsList>
              <TabsContent value="nav"><div className="stack"><p><Kbd>↑</Kbd> <Kbd>↓</Kbd> {t("move through menus", "حرکت در منوها")}</p><p><Kbd>Esc</Kbd> {t("closes the top layer only", "فقط بالاترین لایه را می‌بندد")}</p></div></TabsContent>
              <TabsContent value="edit"><div className="stack"><p><Kbd>Ctrl</Kbd> <Kbd>S</Kbd> {t("saves", "ذخیره")}</p></div></TabsContent>
            </Tabs>
            <Accordion type="single" collapsible defaultValue="a">
              <AccordionItem value="a"><AccordionTrigger>{t("Is it accessible?", "آیا قابل‌دسترس است؟")}</AccordionTrigger><AccordionContent>{t("Built on native elements and WAI-ARIA patterns, tested with a real browser.", "بر پایهٔ المان‌های بومی و الگوهای WAI-ARIA، تست‌شده در مرورگر واقعی.")}</AccordionContent></AccordionItem>
              <AccordionItem value="b"><AccordionTrigger>{t("Does it need Tailwind?", "به Tailwind نیاز دارد؟")}</AccordionTrigger><AccordionContent>{t("No. Plain CSS in cascade layers; your CSS always wins.", "نه. CSS ساده در لایه‌های cascade؛ CSS تو همیشه برنده است.")}</AccordionContent></AccordionItem>
            </Accordion>
          </CardContent>
          <CardFooter>
            <Dialog>
              <DialogTrigger asChild><Button variant="destructive">{t("Delete project", "حذف پروژه")}</Button></DialogTrigger>
              <DialogContent role="alertdialog" closeLabel={t("Close", "بستن")}>
                <DialogHeader><DialogTitle>{t("Delete warehouse-dashboard?", "حذف warehouse-dashboard؟")}</DialogTitle><DialogDescription>{t("This cannot be undone.", "این کار قابل بازگشت نیست.")}</DialogDescription></DialogHeader>
                <DialogFooter><DialogClose asChild><Button variant="outline">{t("Keep it", "نگه‌دار")}</Button></DialogClose><DialogClose asChild><Button variant="destructive" onClick={() => toast.error(t("Project deleted", "پروژه حذف شد"))}>{t("Delete", "حذف")}</Button></DialogClose></DialogFooter>
              </DialogContent>
            </Dialog>
          </CardFooter>
        </Card>
      </main>
      <Toaster />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
