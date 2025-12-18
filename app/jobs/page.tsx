"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, FileAudio, Clock, ChevronRight, PlusCircle, Trash2 } from "lucide-react";
import type { Job } from "@/lib/types";

function getStatusBadge(status: Job["status"]) {
  const variants: Record<Job["status"], { label: string; variant: "default" | "secondary" | "destructive" }> = {
    queued: { label: "Queued", variant: "secondary" },
    extracting: { label: "Extracting", variant: "secondary" },
    scripting: { label: "Scripting", variant: "secondary" },
    voicing: { label: "Voicing", variant: "secondary" },
    done: { label: "Complete", variant: "default" },
    error: { label: "Error", variant: "destructive" },
  };
  return variants[status] || variants.queued;
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleDelete = async (e: React.MouseEvent, jobId: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!confirm("Are you sure you want to delete this job?")) return;
    
    setDeleting(jobId);
    try {
      const response = await fetch(`/api/jobs/${jobId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete job");
      setJobs(jobs.filter((job) => job.jobId !== jobId));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete job");
    } finally {
      setDeleting(null);
    }
  };

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await fetch("/api/jobs");
        if (!response.ok) {
          throw new Error("Failed to fetch jobs");
        }
        const data = await response.json();
        setJobs(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load jobs");
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto max-w-4xl py-8 px-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-destructive">{error}</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Jobs</h1>
          <p className="text-muted-foreground">View all your PDF to audio conversion jobs</p>
        </div>
        <Button asChild>
          <Link href="/">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create New
          </Link>
        </Button>
      </div>

      {jobs.length === 0 ? (
        <div className="flex justify-center mb-6">
        <Card >
          <CardContent className="py-12">
            <div className="text-center space-y-4">
              <FileAudio className="mx-auto h-12 w-12 text-muted-foreground" />
              <div>
                <h3 className="font-semibold">No jobs yet</h3>
                <p className="text-sm text-muted-foreground">
                  Upload a PDF to create your first audio lesson job
                </p>
              </div>
              <Button asChild>
                <Link href="/">
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Create Job
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => {
            const statusBadge = getStatusBadge(job.status);
            const completedLessons = job.lessons.filter((l) => l.status === "ready").length;
            const totalLessons = job.lessons.length;

            return (
              <Link key={job.jobId} href={`/jobs/${job.jobId}`} className="mb-3">
                <Card className="transition-colors hover:bg-accent/50 cursor-pointer mb-3">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base font-medium">
                        Job {job.jobId.slice(0, 8)}...
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={(e) => handleDelete(e, job.jobId)}
                          disabled={deleting === job.jobId}
                        >
                          {deleting === job.jobId ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {new Date(job.createdAt).toLocaleDateString()}
                      </div>
                      <div className="flex items-center gap-1">
                        <FileAudio className="h-4 w-4" />
                        {totalLessons > 0 ? (
                          <span>
                            {completedLessons}/{totalLessons} lessons
                          </span>
                        ) : (
                          <span>Processing...</span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
