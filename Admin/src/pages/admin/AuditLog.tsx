import { useEffect, useState } from "react";
import { ClipboardList, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { API_BASE_URL } from "@/lib/api";
import { toast } from "sonner";

type AuditEntry = {
  id: number;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  resource: string;
  details?: string;
  createdAt: string;
};

export default function AuditLog() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/audit-logs/all`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load audit log");
        return response.json();
      })
      .then(setEntries)
      .catch(() => toast.error("Unable to load the activity log."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader title="Activity Log" description="Recent administrative changes. Passwords and OTPs are never recorded." />
      <Card className="shadow-card">
        <CardContent className="p-0">
          {loading ? <div className="flex justify-center p-10"><Loader2 className="h-6 w-6 animate-spin" /></div> : entries.length === 0 ? <div className="p-10 text-center text-muted-foreground">No activity has been recorded yet.</div> : (
            <div className="divide-y divide-border">
              {entries.map((entry) => (
                <div key={entry.id} className="flex gap-3 p-4">
                  <ClipboardList className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><Badge>{entry.action.replaceAll("_", " ")}</Badge><span className="text-sm font-medium">{entry.resource}</span></div>
                    <p className="mt-1 text-sm text-muted-foreground">{entry.details || "Administrative action"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{entry.actorEmail || "System"} · {entry.createdAt ? new Date(entry.createdAt).toLocaleString() : ""}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
