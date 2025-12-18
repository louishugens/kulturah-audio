import { kv } from "@vercel/kv";
import type { Job, JobStatus, Lesson, ScriptJob, ScriptJobStatus, Script } from "./types";

const JOB_KEY_PREFIX = "job:";
const SCRIPT_JOB_KEY_PREFIX = "scriptjob:";

export async function createJob(jobId: string, sourceBlobUrl: string): Promise<void> {
  const job: Job = {
    jobId,
    status: "queued",
    sourceBlobUrl,
    targetLessonMinutes: 5,
    lessons: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await kv.set(`${JOB_KEY_PREFIX}${jobId}`, job);
}

export async function getJob(jobId: string): Promise<Job | null> {
  const job = await kv.get<Job>(`${JOB_KEY_PREFIX}${jobId}`);
  return job;
}

export async function updateJobStatus(
  jobId: string,
  status: JobStatus,
  error?: string
): Promise<void> {
  const job = await getJob(jobId);
  if (!job) throw new Error(`Job ${jobId} not found`);
  
  job.status = status;
  job.updatedAt = new Date().toISOString();
  if (error) job.error = error;
  
  await kv.set(`${JOB_KEY_PREFIX}${jobId}`, job);
}

export async function updateJobLessons(jobId: string, lessons: Lesson[]): Promise<void> {
  const job = await getJob(jobId);
  if (!job) throw new Error(`Job ${jobId} not found`);
  
  job.lessons = lessons;
  job.updatedAt = new Date().toISOString();
  
  await kv.set(`${JOB_KEY_PREFIX}${jobId}`, job);
}

export async function addLesson(jobId: string, lesson: Lesson): Promise<void> {
  const job = await getJob(jobId);
  if (!job) throw new Error(`Job ${jobId} not found`);
  
  // Insert lesson at the correct index position
  job.lessons[lesson.index] = lesson;
  job.updatedAt = new Date().toISOString();
  
  await kv.set(`${JOB_KEY_PREFIX}${jobId}`, job);
}

export async function updateLesson(
  jobId: string,
  lessonIndex: number,
  updates: Partial<Lesson>
): Promise<void> {
  const job = await getJob(jobId);
  if (!job) throw new Error(`Job ${jobId} not found`);
  
  const lesson = job.lessons[lessonIndex];
  if (!lesson) throw new Error(`Lesson ${lessonIndex} not found`);
  
  Object.assign(lesson, updates);
  job.updatedAt = new Date().toISOString();
  
  await kv.set(`${JOB_KEY_PREFIX}${jobId}`, job);
}

export async function getAllJobs(): Promise<Job[]> {
  const keys = await kv.keys(`${JOB_KEY_PREFIX}*`);
  if (keys.length === 0) return [];
  
  const jobs = await Promise.all(
    keys.map(async (key) => {
      const job = await kv.get<Job>(key);
      return job;
    })
  );
  
  return jobs
    .filter((job): job is Job => job !== null)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function deleteJob(jobId: string): Promise<void> {
  await kv.del(`${JOB_KEY_PREFIX}${jobId}`);
}

// Script Job functions
export async function createScriptJob(scriptJobId: string, scripts: Script[]): Promise<void> {
  const scriptJob: ScriptJob = {
    scriptJobId,
    status: "pending",
    scripts,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await kv.set(`${SCRIPT_JOB_KEY_PREFIX}${scriptJobId}`, scriptJob);
}

export async function getScriptJob(scriptJobId: string): Promise<ScriptJob | null> {
  const scriptJob = await kv.get<ScriptJob>(`${SCRIPT_JOB_KEY_PREFIX}${scriptJobId}`);
  return scriptJob;
}

export async function updateScriptJobStatus(
  scriptJobId: string,
  status: ScriptJobStatus,
  error?: string
): Promise<void> {
  const scriptJob = await getScriptJob(scriptJobId);
  if (!scriptJob) throw new Error(`ScriptJob ${scriptJobId} not found`);
  
  scriptJob.status = status;
  scriptJob.updatedAt = new Date().toISOString();
  if (error) scriptJob.error = error;
  
  await kv.set(`${SCRIPT_JOB_KEY_PREFIX}${scriptJobId}`, scriptJob);
}

export async function updateScriptJobScripts(scriptJobId: string, scripts: Script[]): Promise<void> {
  const scriptJob = await getScriptJob(scriptJobId);
  if (!scriptJob) throw new Error(`ScriptJob ${scriptJobId} not found`);
  
  scriptJob.scripts = scripts;
  scriptJob.updatedAt = new Date().toISOString();
  
  await kv.set(`${SCRIPT_JOB_KEY_PREFIX}${scriptJobId}`, scriptJob);
}

export async function updateScript(
  scriptJobId: string,
  scriptIndex: number,
  updates: Partial<Script>
): Promise<void> {
  const scriptJob = await getScriptJob(scriptJobId);
  if (!scriptJob) throw new Error(`ScriptJob ${scriptJobId} not found`);
  
  const script = scriptJob.scripts[scriptIndex];
  if (!script) throw new Error(`Script ${scriptIndex} not found`);
  
  Object.assign(script, updates);
  scriptJob.updatedAt = new Date().toISOString();
  
  // Check if all scripts are ready
  const allReady = scriptJob.scripts.every((s) => s.status === "ready");
  if (allReady) {
    scriptJob.status = "done";
  }
  
  await kv.set(`${SCRIPT_JOB_KEY_PREFIX}${scriptJobId}`, scriptJob);
}

export async function getAllScriptJobs(): Promise<ScriptJob[]> {
  const keys = await kv.keys(`${SCRIPT_JOB_KEY_PREFIX}*`);
  if (keys.length === 0) return [];
  
  const scriptJobs = await Promise.all(
    keys.map(async (key) => {
      const scriptJob = await kv.get<ScriptJob>(key);
      return scriptJob;
    })
  );
  
  return scriptJobs
    .filter((scriptJob): scriptJob is ScriptJob => scriptJob !== null)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function deleteScriptJob(scriptJobId: string): Promise<void> {
  await kv.del(`${SCRIPT_JOB_KEY_PREFIX}${scriptJobId}`);
}

