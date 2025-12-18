export type JobStatus =
  | "queued"
  | "extracting"
  | "scripting"
  | "voicing"
  | "done"
  | "error";

export type LessonStatus = "pending" | "scripting" | "voicing" | "ready" | "error";

export interface Lesson {
  index: number;
  title: string;
  scriptText: string;
  status: LessonStatus;
  audioBlobUrl?: string;
  error?: string;
}

export interface Job {
  jobId: string;
  status: JobStatus;
  sourceBlobUrl: string;
  targetLessonMinutes: number;
  lessons: Lesson[];
  createdAt: string;
  updatedAt: string;
  error?: string;
}

export interface GeneratePdfLessonsInput {
  jobId: string;
  sourceBlobUrl: string;
  targetLessonMinutes: number;
}

// Script Job types for JSON upload flow
export type ScriptJobStatus = "pending" | "generating" | "done" | "error";

export type ScriptStatus = "pending" | "generating" | "ready" | "error";

export interface Script {
  index: number;
  title: string;
  scriptText: string;
  status: ScriptStatus;
  audioBlobUrl?: string;
  error?: string;
}

export interface ScriptJob {
  scriptJobId: string;
  status: ScriptJobStatus;
  scripts: Script[];
  createdAt: string;
  updatedAt: string;
  error?: string;
}

export interface ScriptInput {
  title: string;
  scriptText: string;
}

