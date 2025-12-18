import { generateAudioAndUpload } from "./steps/generate-audio";
import { updateLesson, updateJobStatus } from "./steps/update-job";
import { getJob } from "@/lib/kv";

export interface GenerateAudioInput {
  jobId: string;
  lessonIndex: number;
  scriptText: string;
  totalLessons: number;
}

/**
 * Workflow to generate audio for a single lesson.
 * Can be triggered independently to allow parallel audio generation.
 * When the last lesson completes, it marks the job as done.
 */
export async function generateAudioForLesson(input: GenerateAudioInput) {
  "use workflow";

  const { jobId, lessonIndex, scriptText, totalLessons } = input;

  try {
    // Update lesson status to voicing
    await updateLesson(jobId, lessonIndex, { status: "voicing" });

    // Generate audio and upload
    const audioUrl = await generateAudioAndUpload(scriptText, jobId, lessonIndex);

    // Update lesson with audio URL
    await updateLesson(jobId, lessonIndex, {
      status: "ready",
      audioBlobUrl: audioUrl,
    });

    // Check if this was the last lesson to complete
    await checkAndFinalizeJob(jobId, totalLessons);

    return { success: true, audioUrl };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    await updateLesson(jobId, lessonIndex, {
      status: "error",
      error: errorMessage,
    });

    // Still check if all lessons are done (including errors)
    await checkAndFinalizeJob(jobId, totalLessons);

    throw error;
  }
}

/**
 * Check if all lessons are complete and mark job as done
 */
async function checkAndFinalizeJob(jobId: string, totalLessons: number): Promise<void> {
  "use step";
  
  const job = await getJob(jobId);
  if (!job) return;

  const completedOrErrored = job.lessons.filter(
    (l) => l.status === "ready" || l.status === "error"
  ).length;

  console.log(`[checkAndFinalizeJob] ${completedOrErrored}/${totalLessons} lessons complete`);

  if (completedOrErrored >= totalLessons) {
    await updateJobStatus(jobId, "done");
    console.log(`[checkAndFinalizeJob] Job ${jobId} marked as done`);
  }
}
