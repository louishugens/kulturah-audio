export interface LessonSlice {
  index: number;
  text: string;
}

export async function segmentInto5MinLessons(
  text: string,
  targetMinutes: number = 5
): Promise<LessonSlice[]> {
  "use step";

  // Heuristic: ~150 words per minute for spoken content
  // Target ~750 words per 5-minute lesson
  const wordsPerMinute = 150;
  const targetWordsPerLesson = wordsPerMinute * targetMinutes;

  // Split text into words
  const words = text.split(/\s+/).filter((w) => w.length > 0);
  const totalWords = words.length;

  // Calculate number of lessons needed
  const numLessons = Math.max(1, Math.min(30, Math.ceil(totalWords / targetWordsPerLesson)));

  // Split text into lesson slices
  const slices: LessonSlice[] = [];
  const wordsPerSlice = Math.ceil(totalWords / numLessons);

  for (let i = 0; i < numLessons; i++) {
    const startIdx = i * wordsPerSlice;
    const endIdx = Math.min((i + 1) * wordsPerSlice, totalWords);
    const sliceWords = words.slice(startIdx, endIdx);
    const sliceText = sliceWords.join(" ");

    slices.push({
      index: i,
      text: sliceText.trim(),
    });
  }

  return slices;
}

