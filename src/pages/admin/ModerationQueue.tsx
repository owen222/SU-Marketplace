// src/pages/admin/ModerationQueue.tsx
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { mongoService } from "@/integrations/mongo/mongoService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Navbar } from "@/components/Navbar";
import { ArrowLeft, ChevronDown, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/auth/AuthContext";

/* -----------------------------------------------------
 * Type Definitions
 * Typed representations of MongoDB collections used in
 * the moderation workflow.
 * --------------------------------------------------- */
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

type Review = {
  _id: string;
  productId: number;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
};

const AdminModerationQueue = () => {
  const navigate = useNavigate();
  const { user, role } = useAuth();

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Currently selected moderation item shown in modal
  const [detailItem, setDetailItem] = useState<ModerationQueueItem | null>(null);
  
  useEffect(() => {
    if (!user) navigate("/login");
    else if (role !== "admin") navigate("/");
  }, [user, role, navigate]);

  /**
   * Utility: safely truncate long IDs or text fields.
   */
  const truncate = (str: string, maxLength: number) =>
    str.length > maxLength ? str.slice(0, maxLength) + "…" : str;

  /**
   * Query: Load the review referenced by a moderation queue entry.
   * Runs only when detailItem changes.
   */
  const reviewQuery = useQuery<Review | null>({
    queryKey: ["reviews", detailItem?.target.id],
    queryFn: async () => {
      if (!detailItem?.target.id) return null;

      try {
        const result = await mongoService.read("reviews");
        const review = result.find((r: Review) => r._id === detailItem.target.id);

        return review || null;
      } catch (e) {
        return null;
      }
    },
    enabled: !!detailItem?.target.id,
    staleTime: 0,
    refetchOnMount: true,
  });

  const queryClient = useQueryClient();

  /**
   * Mutation: Update moderation status (open → in_review → resolved).
   * UI immediately reflects updates via invalidation.
   */
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string; }) => {
      return await mongoService.update(
        "moderation_queue",
        { _id: id },
        { status }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["moderation-queue"] });
    },
  });

  /**
   * Mutation: Deem review content inappropriate.
   * Overwrites comment text.
   * Marks corresponding moderation queue entry as resolved.
   */
  const updateCommentMutation = useMutation({
    mutationFn: async ({ reviewId }: { reviewId: string }) => {
      await mongoService.update(
        "reviews",
        { _id: reviewId },
        { comment: "This comment is no longer available." }
      );

      await mongoService.update(
        "moderation_queue",
        { "target.id": reviewId },
        { status: "resolved" }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      queryClient.invalidateQueries({ queryKey: ["moderation-queue"] });
    },
  });
  
  /**
   * Mutation: Delete moderation queue item entirely.
   */
  const deleteItemMutation = useMutation({
    mutationFn: async (id: string) => {
      return await mongoService.delete("moderation_queue", { _id: id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["moderation-queue"] });
    }
  });

  /**
   * Query: Load all moderation queue items for admin review.
   */
  const { data: moderationItems, isLoading, isError, error } = useQuery<ModerationQueueItem[]>({
    queryKey: ["moderation-queue"],
    queryFn: async () => {
      return await mongoService.read("moderation_queue", {});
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
                View reports, manage statuses, deem inappropriate content, delete reports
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
                  <TableHead className="min-w-[160px]">User</TableHead>
                  <TableHead className="min-w-[100px]">Reason</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {paginatedItems?.length ? (
                  paginatedItems.map((item) => {
                    const reports = item.reports && item.reports.length > 0 ? item.reports : [{ user_id: "-", reason: "-" }];

                    return reports.map((rpt, idx) => (
                      <TableRow key={`${item._id}-${idx}`} className="hover:bg-muted/40 transition-colors">
                        <TableCell className="font-mono text-sm">{truncate(item.target?.id || "-", 8)}</TableCell>
                        <TableCell>{item.target?.type || "-"}</TableCell>
                        <TableCell>{item.status || "-"}</TableCell>
                        <TableCell>{truncate(rpt.user_id, 15)}</TableCell>
                        <TableCell>{rpt.reason}</TableCell>
                        <TableCell className="text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setDetailItem(item)}
                          >
                            View Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ));
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      No reports found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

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
                    : `${(currentPage - 1) * rowsPerPage + 1}-${Math.min(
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
        
        {detailItem && (
          <AlertDialog open={!!detailItem} onOpenChange={() => {
            setDetailItem(null);
          }}>
          <AlertDialogContent className="max-w-lg">
            <AlertDialogHeader>
              <AlertDialogTitle>Report Details</AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="space-y-4 mt-4">
                    <div>
                      <p className="font-semibold">Review Content:</p>
                      {reviewQuery.isLoading ? (
                        <p className="text-sm text-muted-foreground">Loading review...</p>
                      ) : reviewQuery.isError ? (
                        <p className="text-sm text-red-500">Error loading review</p>
                      ) : (
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {reviewQuery.data?.comment || "No content available."}
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="font-semibold mb-1">Reported by:</p>
                      <ul className="list-disc ml-4 text-sm text-muted-foreground">
                        {detailItem.reports?.map((r, idx) => (
                          <li key={`${r.user_id}-${idx}`}>
                            <strong>User:</strong> {r.user_id}
                          </li>
                        ))}
                        {detailItem.reports?.map((r, idx) => (
                          <li key={`reason-${r.user_id}-${idx}`}>
                            <strong>Reason:</strong> {r.reason}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="font-semibold mb-1">Status:</p>
                      <select
                        className="border rounded px-3 py-1"
                        defaultValue={detailItem.status}
                        onChange={(e) =>
                          updateStatusMutation.mutate({
                            id: detailItem._id,
                            status: e.target.value,
                          })
                        }
                      >
                        <option value="open">Open</option>
                        <option value="in_review">In review</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>

              <AlertDialogFooter className="flex justify-between">
                <Button
                  size="sm"
                  onClick={() => {
                    if (detailItem?.target?.id) {
                      updateCommentMutation.mutate({ reviewId: detailItem.target.id });
                      setDetailItem(null);
                    }
                  }}
                >
                  Deem Inappropriate
                </Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="destructive">
                      Delete
                    </Button>
                  </AlertDialogTrigger>

                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this review?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently remove this item from the moderation queue.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogAction
                        onClick={() => {
                          if (detailItem) deleteItemMutation.mutate(detailItem._id);
                          setDetailItem(null);
                        }}
                      >
                        Yes
                      </AlertDialogAction>
                      <AlertDialogCancel>No</AlertDialogCancel>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                <AlertDialogCancel
                  onClick={() => {
                    setDetailItem(null);
                  }}
                >
                  Cancel
                </AlertDialogCancel>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </div>
  );
};

export default AdminModerationQueue;