import { put } from "@vercel/blob";

export async function generateAudioAndUpload(
  scriptText: string,
  jobId: string,
  lessonIndex: number
): Promise<string> {
  "use step";

  console.log(`[generateAudio] Lesson ${lessonIndex} - Starting (${scriptText.length} chars)`);

  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID;

  if (!apiKey || !voiceId) {
    throw new Error("ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID must be set");
  }

  console.log(`[generateAudio] Lesson ${lessonIndex} - Calling ElevenLabs API...`);

  // Call ElevenLabs TTS API
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      method: "POST",
      headers: {
        Accept: "audio/mpeg",
        "Content-Type": "application/json",
        "xi-api-key": apiKey,
      },
      body: JSON.stringify({
        text: scriptText,
        model_id: "eleven_v3",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`ElevenLabs API error: ${response.status} - ${errorText}`);
  }

  // Get audio as ArrayBuffer
  const audioBuffer = await response.arrayBuffer();
  console.log(`[generateAudio] Lesson ${lessonIndex} - Got audio: ${audioBuffer.byteLength} bytes`);

  console.log(`[generateAudio] Lesson ${lessonIndex} - Uploading to Blob...`);

  // Upload to Vercel Blob
  const blob = await put(
    `${jobId}/lesson-${lessonIndex.toString().padStart(2, "0")}.mp3`,
    audioBuffer,
    {
      access: "public",
      contentType: "audio/mpeg",
    }
  );

  console.log(`[generateAudio] Lesson ${lessonIndex} - Done: ${blob.url}`);

  return blob.url;
}

