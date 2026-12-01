import { Card, CardContent, CardHeader } from "@/components/signature-generator/ui/card";
import { Skeleton } from "@/components/signature-generator/ui/skeleton";

/**
 * Shown instantly while an admin page loads (Next.js shows loading.tsx while the
 * server works). The sidebar from layout.tsx stays in place, so clicks feel immediate.
 */
export default function AdminLoading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
