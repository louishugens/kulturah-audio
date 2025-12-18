import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { start } from "workflow/api";
import { generatePdfLessons } from "@/workflows/generate-pdf-lessons";
import { createJob, updateJobStatus } from "@/lib/kv";
import { randomUUID } from "crypto";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    // Validate file type
    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { error: "File must be a PDF" },
        { status: 400 }
      );
    }

    // Generate job ID
    const jobId = randomUUID();

    // Upload PDF to Vercel Blob
    console.log(`[1] Uploading PDF to blob...`);
    const blob = await put(`${jobId}/source.pdf`, file, {
      access: "public",
      contentType: "application/pdf",
    });
    console.log(`[2] PDF uploaded: ${blob.url}`);

    // Create job record in KV
    console.log(`[3] Creating job in KV...`);
    await createJob(jobId, blob.url);
    console.log(`[4] Job created in KV`);

    // Start workflow - this enqueues the workflow for execution
    try {
      console.log(`[5] Starting workflow...`);

      const run = await start(generatePdfLessons, [
        {
          jobId,
          sourceBlobUrl: blob.url,
          targetLessonMinutes: 5,
        },
      ]);

      
      
      // Log the run ID for debugging
      console.log(`Workflow started with runId: ${run.runId}`);
    } catch (workflowError) {
      console.error("Error starting workflow:", workflowError);
      // Update job status to error if workflow fails to start
      await updateJobStatus(jobId, "error", 
        workflowError instanceof Error ? workflowError.message : "Failed to start workflow"
      );
      throw workflowError;
    }

    return NextResponse.json({
      jobId,
    });
  } catch (error) {
    console.error("Error creating job:", error);
    return NextResponse.json(
      {
        error: "Failed to create job",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

