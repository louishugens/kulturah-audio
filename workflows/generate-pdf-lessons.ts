import type { GeneratePdfLessonsInput } from "@/lib/types";
import { extractPdfText } from "./steps/extract-pdf-text";
import { streamAndSaveLessons } from "./steps/generate-scripts";
import { generateAudioAndUpload } from "./steps/generate-audio";
import { updateJobStatus, updateLesson } from "./steps/update-job";

export async function generatePdfLessons(input: GeneratePdfLessonsInput) {
  "use workflow";

  const { jobId, sourceBlobUrl, targetLessonMinutes } = input;

  try {
    // Step 1: Extract text from PDF
    await updateJobStatus(jobId, "extracting");
    const extractedText = await extractPdfText(sourceBlobUrl);

    // Step 2: Stream and save lesson scripts
    // Saves each lesson to KV as it completes during streaming
    await updateJobStatus(jobId, "scripting");
    const lessons = await streamAndSaveLessons(extractedText, targetLessonMinutes, jobId);

    // Step 3: Generate audio for all lessons
    // Process in batches for parallel generation with concurrency control
    await updateJobStatus(jobId, "voicing");

    const concurrencyLimit = 3;
    for (let i = 0; i < lessons.length; i += concurrencyLimit) {
      const batch = lessons.slice(i, i + concurrencyLimit);
      await Promise.all(
        batch.map(async (lesson, batchIndex) => {
          const index = i + batchIndex;
          try {
            await updateLesson(jobId, index, { status: "voicing" });

            const audioUrl = await generateAudioAndUpload(
              lesson.scriptText,
              jobId,
              index
            );

            await updateLesson(jobId, index, {
              status: "ready",
              audioBlobUrl: audioUrl,
            });
          } catch (error) {
            await updateLesson(jobId, index, {
              status: "error",
              error: error instanceof Error ? error.message : "Unknown error",
            });
          }
        })
      );
    }

    // Mark job as done
    await updateJobStatus(jobId, "done");
  } catch (error) {
    await updateJobStatus(
      jobId,
      "error",
      error instanceof Error ? error.message : "Unknown error"
    );
    throw error;
  }
}

