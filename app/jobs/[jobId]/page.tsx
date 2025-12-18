"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Download, Loader2, XCircle, FileText } from "lucide-react";
import type { Job, Lesson } from "@/lib/types";
import { Message, MessageContent } from "@/components/ai-elements/message";

const POLL_INTERVAL = 2000; // 2 seconds

function getStatusBadge(status: Job["status"]) {
  const variants: Record<Job["status"], { label: string; variant: "default" | "secondary" | "destructive" }> = {
    queued: { label: "Queued", variant: "secondary" },
    extracting: { label: "Extracting Text", variant: "secondary" },
    scripting: { label: "Generating Scripts", variant: "secondary" },
    voicing: { label: "Generating Audio", variant: "secondary" },
    done: { label: "Complete", variant: "default" },
    error: { label: "Error", variant: "destructive" },
  };
  return variants[status] || variants.queued;
}

function getLessonStatusBadge(status: Lesson["status"]) {
  const variants: Record<Lesson["status"], { label: string; variant: "default" | "secondary" | "destructive" }> = {
    pending: { label: "Pending", variant: "secondary" },
    scripting: { label: "Scripting", variant: "secondary" },
    voicing: { label: "Generating Audio", variant: "secondary" },
    ready: { label: "Ready", variant: "default" },
    error: { label: "Error", variant: "destructive" },
  };
  return variants[status] || variants.pending;
}

export default function JobPage() {
  const params = useParams();
  const jobId = params.jobId as string;
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchJob = async () => {
      try {
        const response = await fetch(`/api/jobs/${jobId}`);
        if (!response.ok) {
          throw new Error("Failed to fetch job");
        }
        const data = await response.json();
        setJob(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load job");
      } finally {
        setLoading(false);
      }
    };

    fetchJob();
    const interval = setInterval(fetchJob, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [jobId]);

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-destructive">
              <XCircle className="h-5 w-5" />
              <p>{error || "Job not found"}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const statusBadge = getStatusBadge(job.status);
  const completedLessons = job.lessons.filter((l) => l.status === "ready").length;
  const totalLessons = job.lessons.length || 1;
  const progress = job.status === "done" ? 100 : (completedLessons / totalLessons) * 100;

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Job: {jobId.slice(0, 8)}...</CardTitle>
              <CardDescription className="mt-2">
                Created: {new Date(job.createdAt).toLocaleString()}
              </CardDescription>
            </div>
            <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {job.error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {job.error}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Progress</span>
              <span>
                {completedLessons} / {totalLessons} lessons ready
              </span>
            </div>
            <Progress value={progress} />
          </div>

          {job.lessons.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Lessons</h3>
              <Accordion type="single" collapsible className="w-full">
                {job.lessons.map((lesson) => {
                  const lessonBadge = getLessonStatusBadge(lesson.status);
                  return (
                    <AccordionItem key={lesson.index} value={`lesson-${lesson.index}`}>
                      <AccordionTrigger>
                        <div className="flex items-center gap-3">
                          <span className="font-medium">
                            Lesson {lesson.index + 1}: {lesson.title || "Untitled"}
                          </span>
                          <Badge variant={lessonBadge.variant} className="ml-auto">
                            {lessonBadge.label}
                          </Badge>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="space-y-4">
                        {lesson.scriptText && (
                          <div>
                            <h4 className="mb-2 text-sm font-medium flex items-center gap-2">
                              <FileText className="h-4 w-4" />
                              Script Preview
                            </h4>
                            <div className="rounded-lg border p-4">
                              <Message from="assistant">
                                <MessageContent>{lesson.scriptText}</MessageContent>
                              </Message>
                            </div>
                          </div>
                        )}

                        {lesson.audioBlobUrl && (
                          <div>
                            <Button
                              asChild
                              className="w-full"
                              variant="default"
                            >
                              <a
                                href={lesson.audioBlobUrl}
                                download
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Download className="mr-2 h-4 w-4" />
                                Download MP3
                              </a>
                            </Button>
                          </div>
                        )}

                        {lesson.error && (
                          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                            {lesson.error}
                          </div>
                        )}

                        {lesson.status === "voicing" && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Generating audio...
                          </div>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </div>
          )}

          {job.lessons.length === 0 && job.status !== "error" && (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Preparing lessons...
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

