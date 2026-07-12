import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useFirewall, type FirewallRule, type RuleAction, type RuleType } from "@/lib/firewall-store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Pencil, Plus, Search, Trash2, ArrowUpDown } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/rules")({
  head: () => ({
    meta: [
      { title: "Rules — Cybira Firewall" },
      { name: "description", content: "Create, edit and manage firewall rules for apps, IPs, ports and domains." },
      { property: "og:title", content: "Cybira Firewall — Rules" },
      { property: "og:description", content: "Manage firewall rules with full CRUD, search and filtering." },
    ],
  }),
  component: RulesPage,
});

const RULE_TYPES: RuleType[] = ["APP", "IP", "PORT", "DOMAIN"];
const ACTIONS: RuleAction[] = ["ALLOW", "BLOCK"];

const ruleSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(60),
  type: z.enum(["APP", "IP", "PORT", "DOMAIN"]),
  target: z.string().trim().min(1, "Target is required").max(200),
  action: z.enum(["ALLOW", "BLOCK"]),
  priority: z.coerce.number().int().min(1).max(9999),
  enabled: z.boolean(),
  description: z.string().trim().max(300).optional().default(""),
});

type RuleForm = z.infer<typeof ruleSchema>;

const emptyForm: RuleForm = {
  name: "",
  type: "APP",
  target: "",
  action: "BLOCK",
  priority: 100,
  enabled: true,
  description: "",
};

type SortKey = "priority" | "name" | "createdAt";

function RulesPage() {
  const { rules, createRule, updateRule, deleteRule, toggleRule } = useFirewall();

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<RuleType | "ALL">("ALL");
  const [actionFilter, setActionFilter] = useState<RuleAction | "ALL">("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("priority");
  const [sortAsc, setSortAsc] = useState(true);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FirewallRule | null>(null);
  const [form, setForm] = useState<RuleForm>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState<FirewallRule | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = rules.filter((r) => {
      if (typeFilter !== "ALL" && r.type !== typeFilter) return false;
      if (actionFilter !== "ALL" && r.action !== actionFilter) return false;
      if (q && !`${r.name} ${r.target} ${r.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "priority") cmp = a.priority - b.priority;
      else if (sortKey === "name") cmp = a.name.localeCompare(b.name);
      else cmp = a.createdAt.localeCompare(b.createdAt);
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [rules, query, typeFilter, actionFilter, sortKey, sortAsc]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setOpen(true);
  };
  const openEdit = (r: FirewallRule) => {
    setEditing(r);
    setForm({
      name: r.name,
      type: r.type,
      target: r.target,
      action: r.action,
      priority: r.priority,
      enabled: r.enabled,
      description: r.description,
    });
    setErrors({});
    setOpen(true);
  };

  const save = () => {
    const parsed = ruleSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const iss of parsed.error.issues) errs[iss.path.join(".")] = iss.message;
      setErrors(errs);
      return;
    }
    if (editing) {
      updateRule(editing.id, parsed.data);
      toast.success("Rule updated");
    } else {
      createRule(parsed.data);
      toast.success("Rule created");
    }
    setOpen(false);
  };

  const doDelete = () => {
    if (!confirmDelete) return;
    deleteRule(confirmDelete.id);
    toast.success("Rule deleted");
    setConfirmDelete(null);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((s) => !s);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  return (
    <AppLayout title="Firewall Rules">
      <Card className="glass-card mb-4">
        <CardContent className="p-4 flex flex-col md:flex-row gap-3 md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, target or description…"
              className="pl-9"
            />
          </div>
          <div className="flex gap-2">
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as RuleType | "ALL")}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All types</SelectItem>
                {RULE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={actionFilter} onValueChange={(v) => setActionFilter(v as RuleAction | "ALL")}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All actions</SelectItem>
                {ACTIONS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4 mr-1" /> New rule
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[90px]">
                  <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => toggleSort("priority")}>
                    Priority <ArrowUpDown className="w-3 h-3" />
                  </button>
                </TableHead>
                <TableHead>
                  <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => toggleSort("name")}>
                    Name <ArrowUpDown className="w-3 h-3" />
                  </button>
                </TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Enabled</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                    No rules match your filters.
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((r) => (
                <TableRow key={r.id} className={r.enabled ? "" : "opacity-60"}>
                  <TableCell className="font-mono text-sm">{r.priority}</TableCell>
                  <TableCell>
                    <div className="font-medium">{r.name}</div>
                    {r.description && (
                      <div className="text-xs text-muted-foreground line-clamp-1">{r.description}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{r.type}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs max-w-[240px] truncate">{r.target}</TableCell>
                  <TableCell>
                    <Badge
                      className={
                        r.action === "ALLOW"
                          ? "bg-success/15 text-success hover:bg-success/20"
                          : "bg-destructive/15 text-destructive hover:bg-destructive/20"
                      }
                    >
                      {r.action}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Switch checked={r.enabled} onCheckedChange={() => toggleRule(r.id)} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(r)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => setConfirmDelete(r)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create / edit dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit rule" : "New firewall rule"}</DialogTitle>
            <DialogDescription>
              Rules are evaluated by priority (lower runs first).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as RuleType })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RULE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Action</Label>
                <Select value={form.action} onValueChange={(v) => setForm({ ...form, action: v as RuleAction })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ACTIONS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="target">Target</Label>
              <Input
                id="target"
                value={form.target}
                placeholder={form.type === "PORT" ? "e.g. 443" : form.type === "IP" ? "e.g. 10.0.0.1" : form.type === "DOMAIN" ? "e.g. example.com" : "e.g. chrome.exe"}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
              />
              {errors.target && <p className="text-xs text-destructive mt-1">{errors.target}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3 items-end">
              <div>
                <Label htmlFor="priority">Priority</Label>
                <Input
                  id="priority"
                  type="number"
                  min={1}
                  max={9999}
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
                />
                {errors.priority && <p className="text-xs text-destructive mt-1">{errors.priority}</p>}
              </div>
              <div className="flex items-center gap-2 pb-2">
                <Switch checked={form.enabled} onCheckedChange={(v) => setForm({ ...form, enabled: v })} />
                <Label>Enabled</Label>
              </div>
            </div>
            <div>
              <Label htmlFor="desc">Description</Label>
              <Textarea id="desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save}>{editing ? "Save changes" : "Create rule"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this rule?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove "{confirmDelete?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
