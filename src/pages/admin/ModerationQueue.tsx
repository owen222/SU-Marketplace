import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { mongoService } from "@/integrations/mongo/mongoService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { ArrowLeft, ChevronDown, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/auth/AuthContext";

type Report = {
  user_id: string;
  reason: string;
  timestamp: string;
};

type ModerationQueueItem = {
  _id: string;
  target: { type: string; id: string };
  status: string;
  reports: Report[];
};

const AdminModerationQueue = () => {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  useEffect(() => {
    if (!user) navigate("/login");
    else if (role !== "admin") navigate("/");
  }, [user, role, navigate]);

  const { data: moderationItems, isLoading, isError, error } = useQuery<ModerationQueueItem[]>({
    queryKey: ["moderation-queue"],
    queryFn: async () => {
      return await mongoService.read("moderationQueue", {}, 100);
    },
    enabled: !!role && role === "admin",
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading moderation queue...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-500">
        Error loading moderation queue: {(error as Error).message}
      </div>
    );
  }
  const totalItems = moderationItems?.length ?? 0;
  const totalPages = Math.ceil(totalItems / rowsPerPage);
  const paginatedItems = moderationItems?.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar showSearch={false} />
      <div className="p-8 container mx-auto max-w-7xl">
        <Button variant="ghost" onClick={() => navigate("/admin")} className="mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <h1 className="text-3xl font-bold mb-8">Moderation Queue</h1>

        <Card className="shadow-sm border">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle className="text-xl font-semibold">All Reports</CardTitle>
              <p className="text-sm text-muted-foreground">
                View moderation items
              </p>
            </div>
          </CardHeader>

          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b">
                  <TableHead className="w-[120px]">Review ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {paginatedItems?.length ? (
                  paginatedItems.flatMap((item) =>
                    (item.reports || []).length
                      ? item.reports.map((rpt, idx) => (
                          <TableRow key={`${item._id}-${idx}`} className="hover:bg-muted/40 transition-colors">
                            <TableCell className="font-mono text-sm">{item.target?.id || "-"}</TableCell>
                            <TableCell>{item.target?.type || "-"}</TableCell>
                            <TableCell>{item.status || "-"}</TableCell>
                            <TableCell>{rpt.user_id || "-"}</TableCell>
                            <TableCell>{rpt.reason || "-"}</TableCell>
                          </TableRow>
                        ))
                      : [
                          <TableRow key={item._id} className="hover:bg-muted/40 transition-colors">
                            <TableCell className="font-mono text-sm">{item.target?.id || "-"}</TableCell>
                            <TableCell>{item.target?.type || "-"}</TableCell>
                            <TableCell>{item.status || "-"}</TableCell>
                            <TableCell>-</TableCell>
                            <TableCell>-</TableCell>
                          </TableRow>,
                        ]
                  )
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                      No moderation items found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4 text-sm">
              <div className="flex items-center gap-2">
                <label htmlFor="rowsPerPage" className="text-muted-foreground">
                  Rows per page:
                </label>
                <div className="relative inline-block">
                  <select
                    id="rowsPerPage"
                    className="border rounded px-2 py-1 pr-6 text-sm bg-white appearance-none"
                    value={rowsPerPage}
                    onChange={(e) => {
                      setRowsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                  </select>
                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                  />
                </div>
                <span className="text-muted-foreground">
                  {totalItems === 0
                    ? "0 of 0 items"
                    : `${(currentPage - 1) * rowsPerPage + 1}–${Math.min(
                        currentPage * rowsPerPage,
                        totalItems
                      )} of ${totalItems} rows`}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(1)}
                >
                  <ChevronsLeft size={18} />
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                >
                  <ChevronLeft size={18} /> Previous
                </Button>

                <div className="flex items-center gap-1 mx-2">
                  <input
                    type="number"
                    min={1}
                    max={totalPages || 1}
                    value={currentPage}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!isNaN(val)) {
                        setCurrentPage(val < 1 ? 1 : val > totalPages ? totalPages : val);
                      }
                    }}
                    className="w-12 border rounded px-2 py-1 text-center 
                      [-moz-appearance:textfield] 
                      [&::-webkit-outer-spin-button]:appearance-none 
                      [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <span className="text-muted-foreground">of {totalPages || 1}</span>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === totalPages || totalPages === 0}
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                >
                  Next <ChevronRight size={18} />
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === totalPages || totalPages === 0}
                  onClick={() => setCurrentPage(totalPages)}
                >
                  <ChevronsRight size={18} />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminModerationQueue;