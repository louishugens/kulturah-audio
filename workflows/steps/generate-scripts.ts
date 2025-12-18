import { streamObject } from "ai";
import { gateway } from "@ai-sdk/gateway";
import { z } from "zod";
import { addLesson as kvAddLesson } from "@/lib/kv";

const LessonSchema = z.object({
  title: z.string().describe("A concise, engaging title for this lesson (max 60 characters)"),
  scriptText: z
    .string()
    .describe(
      "The full script text to be spoken, written in natural conversational language. Should be approximately 5 minutes when spoken at ~150 words per minute (~750 words). No markdown formatting, no headings, just pure spoken narration."
    ),
});

const LessonsArraySchema = z.object({
  lessons: z
    .array(LessonSchema)
    .describe(
      "An array of lesson scripts. Each lesson should be approximately 5 minutes when spoken. Analyze the document and create as many lessons as needed to cover all the content, ensuring each lesson is complete and coherent."
    ),
});

export type Lesson = z.infer<typeof LessonSchema>;

/**
 * Streams lesson scripts from AI and saves each to KV as it completes.
 */
export async function streamAndSaveLessons(
  fullText: string,
  targetLessonMinutes: number = 5,
  jobId: string
): Promise<Lesson[]> {
  "use step";

  console.log(`[streamAndSaveLessons] Starting - input text: ${fullText.length} chars, target: ${targetLessonMinutes} min/lesson`);

  const prompt = `You are creating video lesson scripts for Kulturah English Course. These scripts will be read by AI text-to-speech systems, so careful attention to how text will be pronounced is critical.

CONTEXT:
- This is the Kulturah English Course, a comprehensive English language learning program
- Previous modules include: Spelling Alphabet, Phonetic Alphabet, and Stress
- Each lesson should be approximately ${targetLessonMinutes} minutes long
- The content is designed for AI narration (text-to-speech)
- Individual videos are called "lessons" within modules

TEACHING STYLE (CRITICAL - FOLLOW EXACTLY):
Use a warm, encouraging, conversational tone that matches this example:

"Hello and welcome to the CONJUGATION ONE MODULE of Kulturah English Course! I'm excited to teach you about VERBS!

In the previous modules, we learned about the Spelling Alphabet, the Phonetic Alphabet, and Stress patterns. Now we're going to learn about HOW VERBS WORK. This is essential for BUILDING SENTENCES!

[short pause]

Today we're learning about REGULAR VERSUS IRREGULAR VERBS. Understanding this will help you MASTER ENGLISH CONJUGATION!"

KEY STYLE ELEMENTS:
1. **Enthusiastic opening**: "I'm excited to teach you!", "Welcome back!"
2. **Numbered structure**: "Situation Number 1:", "Example number 1:", "Verb number 1:", "Sentence number 1:"
3. **Encouraging feedback**: "Great job!", "Excellent work!", "Perfect!", "Wonderful!"
4. **Explanatory phrases**: "Let me explain!", "Here's the key!", "Notice that...", "This is important!"
5. **Reassurance**: "Don't worry!", "It's actually very easy!", "This might sound confusing, but it's actually logical!"
6. **Clear transitions**: "[short pause]" between sections
7. **Repetition for emphasis**: "Listen and repeat:", "Your turn!", "Ready?"
8. **Homework at end**: "For homework, [write specific assignment]."
9. **Module continuity**: "In our next lesson, we'll learn about [write specific next topic]! See you soon!"

AUDIO TAGS FOR EMOTIONAL EXPRESSION:
Use these tags to enrich the voice and make lessons more engaging:

**Pause Tags:**
- \`[short pause]\` - brief pauses between sections
- \`[long pause]\` - for learner practice/response time

**Laughter Tags:**
- \`[laughs]\` - brief, light laughter
- \`[laughs harder]\` - more intense laughter
- \`[starts laughing]\` - beginning to laugh
- \`[wheezing]\` - laughing so hard it's wheezing

**Voice Modulation Tags:**
- \`[whispers]\` - for emphasis or intimate teaching moments
- \`[sighs]\` - for relief or empathy
- \`[exhales]\` - for releasing tension

**Emotional Tone Tags:**
- \`[excited]\` - when introducing something particularly interesting
- \`[curious]\` - when posing thought-provoking questions
- \`[sarcastic]\` - rarely, only for humorous effect
- \`[crying]\` - for dramatic empathy (use sparingly)
- \`[snorts]\` - for good-natured amusement
- \`[mischievously]\` - when sharing a helpful "trick" or insight

**Usage Examples:**
"[excited] Here's good news! The form is the same for ALL persons!"
"[laughs] Don't worry! Even though you have to memorize them, many irregular verbs are very common words!"
"[whispers] Here's a secret: once you know this pattern, you can apply it to thousands of verbs!"
"[sighs] I know irregular verbs can seem overwhelming at first..."
"[mischievously] Let me show you a trick that makes this much easier!"

STRUCTURE FOR EACH LESSON:
1. Warm greeting and connection to previous content
2. Today's topic introduction
3. Clear explanation with examples
4. Numbered situations/examples/practice items
5. Interactive practice with pauses
6. Homework assignment
7. Preview of next lesson
8. Closing: "See you soon!" or "See you in the next lesson!"

AI NARRATION CONSIDERATIONS (EXTREMELY IMPORTANT):
When text will be read by AI text-to-speech, avoid these issues:

❌ NEVER write capital letters for stress like "AP-ple" - AI will read this as "ay-pee-ple"
❌ NEVER write phonetic descriptions like "brief A" - AI will read as letter names
❌ NEVER use formatting like *italics* or **bold** - focus on word choice
❌ NEVER use hyphens for stress patterns like "Ap-pul" - spell phonetically instead

✓ DO write phonetic spellings: "uh" for schwa, "aw" for /ɔ/
✓ DO spell out how words should sound: "Ap-pul" not "AP-ple"
✓ DO use simple, clear language that AI will pronounce naturally
✓ DO provide pronunciation guides using IPA in parentheses: /pleɪ/
✓ DO use audio tags to add emotional depth and engagement

INTERACTIVE ELEMENTS:
Include practice sessions using this exact format:

"Now let's practice! I'll say a sentence, and you tell me which situation it represents.

Ready?

Sentence number 1: "She traveled to France last month."

Is this precision with time marker, closed period, or AGO?

[long pause]

[excited] Precision with time marker! "Last month" tells us exactly when!"

EXAMPLE LESSON OPENING WITH AUDIO TAGS:
"Welcome back to Kulturah English Course! [excited] Today we're learning the Simple Past Tense, which we use to talk about completed actions in the past!

[short pause]

Let's start with formation. How do we form the simple past?

For regular verbs, we add "ed" to the base form.
For irregular verbs, we use a special past form that we must memorize.

[excited] Here's good news! The form is the same for ALL persons. No special endings for he, she, or it!

[short pause]

Let me demonstrate with ARRIVE, a regular verb.

Listen and repeat:

I arrived [long pause]
You arrived [long pause]
He arrived [long pause]
She arrived [long pause]"

EXAMPLE PRACTICE SECTION WITH AUDIO TAGS:
"Now let's practice identifying situations! I'll say a sentence, and you tell me which situation it represents.

Ready?

Sentence number 1: "She traveled to France last month."

Is this precision with time marker, closed period, or AGO?

[long pause]

[excited] Precision with time marker! "Last month" tells us exactly when!

Sentence number 2: "They lived in Tokyo for five years."

Which situation?

[long pause]

[excited] Closed period! "For five years" shows a completed period in the past!"

EXAMPLE WITH REASSURANCE AND EMOTION:
"Now let's learn about irregular verbs. [sighs] These verbs are called "irregular" because they don't follow the "ed" pattern. Instead, they change in unique ways that you must memorize.

[short pause]

[laughs] Don't worry! Even though you have to memorize them, many irregular verbs are very common words you'll use every day!

[mischievously] And here's a secret: once you learn the most common ones, you'll be using them so often that they'll become automatic!"

EXAMPLE WITH EXCITEMENT:
"[excited] Now here's something interesting! There are THREE ways to express the future in English, and they all mean the same thing!

[short pause]

Let me show you with the verb TRAVEL:

Way Number 1: I will travel tomorrow.
Way Number 2: I am traveling tomorrow.
Way Number 3: I am going to travel tomorrow.

[laughs] All three are correct! They all express future meaning!"

IMPORTANT REMINDERS:

- Use "Kulturah English Course" or "Kulturah English Program"
- Connect to previous modules when relevant
- End each lesson with homework and preview of next lesson
- Keep tone consistently warm and encouraging
- Number everything: situations, examples, sentences, verbs, etc.
- Provide clear explanations BEFORE examples
- Always give the answer after practice pauses with explanation
- Use "Listen and repeat:" for pronunciation practice
- Use phrases like "Here's good news!" and "This is the key!"
- Strategically place audio tags to enhance emotional connection and engagement
- Use emotional tags naturally - don't overuse them
- Place tags BEFORE the text they modify, not after

COMPLETE EXAMPLE WITH FULL AUDIO TAG INTEGRATION:
"[excited] Now let's practice making sentences! I'll give you a present tense sentence, and you change it to simple past.

Ready?

Sentence number 1: "I walk to school every day."

Change to simple past with "yesterday"!

[long pause]

The answer: "I walked to school yesterday."

[short pause]

Sentence number 2: "She eats lunch at noon."

Change to simple past with "this morning"!

[long pause]

[excited] The answer: "She ate lunch this morning."

[whispers] Notice how "eats" becomes "ate"? That's because EAT is an irregular verb!

[short pause]

[laughs] See? You're already recognizing irregular verbs! Excellent work!"

---

Now, convert the following PDF document into video lesson scripts following this exact style and structure. Create approximately ${targetLessonMinutes}-minute lessons covering all major topics in the document. Each script should be ready for AI narration without any modifications needed. Use audio tags strategically to create an engaging, emotionally rich learning experience.

Full document content:
${fullText}

Requirements:
- Analyze the document structure and content
- Decide how many lessons are needed to cover all the material (each ~${targetLessonMinutes} minutes)
- Create natural lesson boundaries based on topics, themes, or logical sections
- Each lesson should be:
  - Complete and coherent on its own
  - Approximately ${targetLessonMinutes} minutes when spoken (~${targetLessonMinutes * 150} words)
  - Have a clear, engaging title (max 60 characters)
  - Written EXACTLY in the Kulturah English Course style described above
  - No markdown formatting, no headings, just pure spoken text
  - Ready for AI text-to-speech narration
  - Include audio tags for emotional expression
- Maintain the educational value and flow of the original content
- Ensure all important content from the document is covered across the lessons
- Follow ALL style guidelines, audio tags, and interactive elements exactly as specified`;

  console.log(`[streamAndSaveLessons] Starting stream...`);

  const { partialObjectStream } = streamObject({
    model: gateway("anthropic/claude-sonnet-4.5"),
    schema: LessonsArraySchema,
    prompt,
  });

  const completedLessons: Lesson[] = [];
  let lastCompletedCount = 0;
  let lastLessons: Array<{ title?: string; scriptText?: string } | undefined> = [];
  const minExpectedChars = targetLessonMinutes * 100;

  for await (const partialObject of partialObjectStream) {
    const lessons = partialObject.lessons ?? [];
    lastLessons = lessons;

    for (let i = lastCompletedCount; i < lessons.length; i++) {
      const lesson = lessons[i];
      if (lesson?.title && lesson?.scriptText && lesson.scriptText.length >= minExpectedChars) {
        const hasNextLesson = lessons[i + 1]?.title !== undefined;

        if (hasNextLesson) {
          console.log(`[streamAndSaveLessons] Lesson ${i} complete: "${lesson.title}" (${lesson.scriptText.length} chars)`);
          
          completedLessons.push({ title: lesson.title, scriptText: lesson.scriptText });
          
          await kvAddLesson(jobId, {
            index: i,
            title: lesson.title,
            scriptText: lesson.scriptText,
            status: "scripting",
          });
          
          lastCompletedCount = i + 1;
        }
      }
    }
  }

  // Handle final lesson after stream completes
  for (let i = lastCompletedCount; i < lastLessons.length; i++) {
    const lesson = lastLessons[i];
    if (lesson?.title && lesson?.scriptText) {
      console.log(`[streamAndSaveLessons] Final lesson ${i}: "${lesson.title}" (${lesson.scriptText.length} chars)`);
      
      completedLessons.push({ title: lesson.title, scriptText: lesson.scriptText });
      
      await kvAddLesson(jobId, {
        index: i,
        title: lesson.title,
        scriptText: lesson.scriptText,
        status: "scripting",
      });
    }
  }

  console.log(`[streamAndSaveLessons] Done - ${completedLessons.length} lessons`);
  return completedLessons;
}

