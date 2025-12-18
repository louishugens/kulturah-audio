"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Download, Loader2, XCircle, FileText, Play, Save, Volume2, CheckCircle2 } from "lucide-react";
import type { ScriptJob, Script, ScriptJobStatus, ScriptStatus } from "@/lib/types";
import { Message, MessageContent } from "@/components/ai-elements/message";

const POLL_INTERVAL = 2000;

function getStatusBadge(status: ScriptJobStatus) {
  const variants: Record<ScriptJobStatus, { label: string; variant: "default" | "secondary" | "destructive" }> = {
    pending: { label: "Pending", variant: "secondary" },
    generating: { label: "Generating Audio", variant: "secondary" },
    done: { label: "Complete", variant: "default" },
    error: { label: "Error", variant: "destructive" },
  };
  return variants[status] || variants.pending;
}

function getScriptStatusBadge(status: ScriptStatus) {
  const variants: Record<ScriptStatus, { label: string; variant: "default" | "secondary" | "destructive" }> = {
    pending: { label: "Pending", variant: "secondary" },
    generating: { label: "Generating", variant: "secondary" },
    ready: { label: "Ready", variant: "default" },
    error: { label: "Error", variant: "destructive" },
  };
  return variants[status] || variants.pending;
}

export default function ScriptJobPage() {
  const params = useParams();
  const scriptJobId = params.scriptJobId as string;
  const [scriptJob, setScriptJob] = useState<ScriptJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editedScript, setEditedScript] = useState<{ title: string; scriptText: string } | null>(null);
  const [savingIndex, setSavingIndex] = useState<number | null>(null);
  const [generatingIndex, setGeneratingIndex] = useState<number | null>(null);
  const [generatingAll, setGeneratingAll] = useState(false);

  const fetchScriptJob = useCallback(async () => {
    try {
      const response = await fetch(`/api/scripts/${scriptJobId}`);
      if (!response.ok) {
        throw new Error("Failed to fetch script job");
      }
      const data = await response.json();
      setScriptJob(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load script job");
    } finally {
      setLoading(false);
    }
  }, [scriptJobId]);

  useEffect(() => {
    fetchScriptJob();
    const interval = setInterval(fetchScriptJob, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchScriptJob]);

  const handleEdit = (script: Script) => {
    setEditingIndex(script.index);
    setEditedScript({ title: script.title, scriptText: script.scriptText });
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditedScript(null);
  };

  const handleSaveEdit = async (index: number) => {
    if (!editedScript) return;
    
    setSavingIndex(index);
    try {
      const response = await fetch(`/api/scripts/${scriptJobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scriptIndex: index,
          updates: editedScript,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save changes");
      }

      await fetchScriptJob();
      setEditingIndex(null);
      setEditedScript(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSavingIndex(null);
    }
  };

  const handleGenerateSingle = async (index: number) => {
    setGeneratingIndex(index);
    try {
      const response = await fetch(`/api/scripts/${scriptJobId}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scriptIndex: index }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to generate audio");
      }

      await fetchScriptJob();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate audio");
    } finally {
      setGeneratingIndex(null);
    }
  };

  const handleGenerateAll = async () => {
    setGeneratingAll(true);
    try {
      const response = await fetch(`/api/scripts/${scriptJobId}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ generateAll: true }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to generate audio");
      }

      await fetchScriptJob();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate audio");
    } finally {
      setGeneratingAll(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !scriptJob) {
    return (
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-destructive">
              <XCircle className="h-5 w-5" />
              <p>{error || "Script job not found"}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const statusBadge = getStatusBadge(scriptJob.status);
  const completedScripts = scriptJob.scripts.filter((s) => s.status === "ready").length;
  const totalScripts = scriptJob.scripts.length;
  const progress = scriptJob.status === "done" ? 100 : (completedScripts / totalScripts) * 100;
  const isAnyGenerating = scriptJob.scripts.some((s) => s.status === "generating") || generatingAll;
  const pendingScripts = scriptJob.scripts.filter((s) => s.status === "pending" || s.status === "error").length;

  const GenerateAllButton = () => (
    <Button
      onClick={handleGenerateAll}
      disabled={isAnyGenerating || pendingScripts === 0}
      className="w-full sm:w-auto"
    >
      {isAnyGenerating ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Generating...
        </>
      ) : pendingScripts === 0 ? (
        <>
          <CheckCircle2 className="mr-2 h-4 w-4" />
          All Audio Generated
        </>
      ) : (
        <>
          <Volume2 className="mr-2 h-4 w-4" />
          Generate All Audio ({pendingScripts} pending)
        </>
      )}
    </Button>
  );

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle>Scripts: {scriptJobId.slice(0, 8)}...</CardTitle>
              <CardDescription className="mt-2">
                Created: {new Date(scriptJob.createdAt).toLocaleString()}
              </CardDescription>
            </div>
            <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {scriptJob.error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {scriptJob.error}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Progress</span>
              <span>
                {completedScripts} / {totalScripts} scripts ready
              </span>
            </div>
            <Progress value={progress} />
          </div>

          {/* Generate All Button - Top */}
          <GenerateAllButton />

          {scriptJob.scripts.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Scripts</h3>
              <Accordion type="single" collapsible className="w-full">
                {scriptJob.scripts.map((script) => {
                  const scriptBadge = getScriptStatusBadge(script.status);
                  const isEditing = editingIndex === script.index;
                  const isGenerating = generatingIndex === script.index || script.status === "generating";
                  const isSaving = savingIndex === script.index;

                  return (
                    <AccordionItem key={script.index} value={`script-${script.index}`}>
                      <AccordionTrigger>
                        <div className="flex items-center gap-3 flex-1 pr-4">
                          <span className="font-medium text-left">
                            {script.index + 1}. {script.title || "Untitled"}
                          </span>
                          <Badge variant={scriptBadge.variant} className="ml-auto shrink-0">
                            {scriptBadge.label}
                          </Badge>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="space-y-4">
                        {isEditing ? (
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <label className="text-sm font-medium">Title</label>
                              <Input
                                value={editedScript?.title || ""}
                                onChange={(e) =>
                                  setEditedScript((prev) =>
                                    prev ? { ...prev, title: e.target.value } : null
                                  )
                                }
                                placeholder="Script title"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-medium">Script Text</label>
                              <Textarea
                                value={editedScript?.scriptText || ""}
                                onChange={(e) =>
                                  setEditedScript((prev) =>
                                    prev ? { ...prev, scriptText: e.target.value } : null
                                  )
                                }
                                placeholder="Script content..."
                                className="min-h-[200px] font-mono text-sm"
                              />
                            </div>
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleSaveEdit(script.index)}
                                disabled={isSaving}
                              >
                                {isSaving ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Saving...
                                  </>
                                ) : (
                                  <>
                                    <Save className="mr-2 h-4 w-4" />
                                    Save Changes
                                  </>
                                )}
                              </Button>
                              <Button variant="outline" onClick={handleCancelEdit}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div>
                              <h4 className="mb-2 text-sm font-medium flex items-center gap-2">
                                <FileText className="h-4 w-4" />
                                Script Preview
                              </h4>
                              <div className="rounded-lg border p-4">
                                <Message from="assistant">
                                  <MessageContent>{script.scriptText}</MessageContent>
                                </Message>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <Button variant="outline" onClick={() => handleEdit(script)}>
                                Edit Script
                              </Button>
                              
                              {script.status !== "ready" && (
                                <Button
                                  onClick={() => handleGenerateSingle(script.index)}
                                  disabled={isGenerating || isAnyGenerating}
                                >
                                  {isGenerating ? (
                                    <>
                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                      Generating...
                                    </>
                                  ) : (
                                    <>
                                      <Play className="mr-2 h-4 w-4" />
                                      Generate Audio
                                    </>
                                  )}
                                </Button>
                              )}
                            </div>

                            {script.audioBlobUrl && (
                              <div className="space-y-3">
                                <h4 className="text-sm font-medium flex items-center gap-2">
                                  <Volume2 className="h-4 w-4" />
                                  Audio Preview
                                </h4>
                                <audio controls className="w-full">
                                  <source src={script.audioBlobUrl} type="audio/mpeg" />
                                  Your browser does not support the audio element.
                                </audio>
                                <Button asChild className="w-full" variant="default">
                                  <a
                                    href={script.audioBlobUrl}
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

                            {script.error && (
                              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                                {script.error}
                              </div>
                            )}
                          </>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </div>
          )}

          {/* Generate All Button - Bottom */}
          <GenerateAllButton />
        </CardContent>
      </Card>
    </div>
  );
}
