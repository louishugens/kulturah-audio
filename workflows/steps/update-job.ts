import {
  updateJobStatus as kvUpdateJobStatus,
  updateJobLessons as kvUpdateJobLessons,
  updateLesson as kvUpdateLesson,
  addLesson as kvAddLesson,
} from "@/lib/kv";
import type { JobStatus, Lesson } from "@/lib/types";

export async function updateJobStatus(
  jobId: string,
  status: JobStatus,
  error?: string
): Promise<void> {
  "use step";
  console.log(`[updateJobStatus] Job ${jobId} -> ${status}${error ? ` (error: ${error})` : ""}`);
  await kvUpdateJobStatus(jobId, status, error);
}

export async function updateJobLessons(
  jobId: string,
  lessons: Lesson[]
): Promise<void> {
  "use step";
  console.log(`[updateJobLessons] Job ${jobId} - saving ${lessons.length} lessons`);
  await kvUpdateJobLessons(jobId, lessons);
}

export async function addLesson(
  jobId: string,
  lesson: Lesson
): Promise<void> {
  "use step";
  console.log(`[addLesson] Job ${jobId} - adding lesson ${lesson.index}: "${lesson.title}"`);
  await kvAddLesson(jobId, lesson);
}

export async function updateLesson(
  jobId: string,
  lessonIndex: number,
  updates: Partial<Lesson>
): Promise<void> {
  "use step";
  console.log(`[updateLesson] Job ${jobId} Lesson ${lessonIndex} ->`, updates.status || JSON.stringify(updates));
  await kvUpdateLesson(jobId, lessonIndex, updates);
}
