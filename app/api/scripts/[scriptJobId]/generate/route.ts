import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { getScriptJob, updateScript, updateScriptJobStatus } from "@/lib/kv";

async function generateAudio(
  scriptText: string,
  scriptJobId: string,
  scriptIndex: number
): Promise<string> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID;

  if (!apiKey || !voiceId) {
    throw new Error("ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID must be set");
  }

  console.log(`[generateAudio] Script ${scriptIndex} - Calling ElevenLabs API...`);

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
          enhance_audio_quality: true,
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
  console.log(`[generateAudio] Script ${scriptIndex} - Got audio: ${audioBuffer.byteLength} bytes`);

  // Upload to Vercel Blob
  const blob = await put(
    `scripts/${scriptJobId}/script-${scriptIndex.toString().padStart(2, "0")}.mp3`,
    audioBuffer,
    {
      access: "public",
      contentType: "audio/mpeg",
    }
  );

  console.log(`[generateAudio] Script ${scriptIndex} - Done: ${blob.url}`);

  return blob.url;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ scriptJobId: string }> }
) {
  try {
    const { scriptJobId } = await params;
    const body = await request.json();
    const { scriptIndex, generateAll } = body;

    const scriptJob = await getScriptJob(scriptJobId);
    if (!scriptJob) {
      return NextResponse.json(
        { error: "Script job not found" },
        { status: 404 }
      );
    }

    // Generate audio for all scripts
    if (generateAll) {
      console.log(`[generate] Generating audio for all ${scriptJob.scripts.length} scripts...`);
      await updateScriptJobStatus(scriptJobId, "generating");

      const results: { index: number; success: boolean; error?: string }[] = [];

      for (const script of scriptJob.scripts) {
        // Skip scripts that already have audio
        if (script.audioBlobUrl && script.status === "ready") {
          results.push({ index: script.index, success: true });
          continue;
        }

        try {
          await updateScript(scriptJobId, script.index, { status: "generating" });
          const audioBlobUrl = await generateAudio(script.scriptText, scriptJobId, script.index);
          await updateScript(scriptJobId, script.index, { 
            status: "ready", 
            audioBlobUrl,
            error: undefined 
          });
          results.push({ index: script.index, success: true });
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          await updateScript(scriptJobId, script.index, { 
            status: "error", 
            error: errorMessage 
          });
          results.push({ index: script.index, success: false, error: errorMessage });
        }
      }

      // Check if all scripts are ready
      const updatedScriptJob = await getScriptJob(scriptJobId);
      const allReady = updatedScriptJob?.scripts.every((s) => s.status === "ready");
      const hasErrors = updatedScriptJob?.scripts.some((s) => s.status === "error");
      
      if (allReady) {
        await updateScriptJobStatus(scriptJobId, "done");
      } else if (hasErrors) {
        await updateScriptJobStatus(scriptJobId, "error");
      } else {
        await updateScriptJobStatus(scriptJobId, "pending");
      }

      return NextResponse.json({ 
        success: true, 
        results,
        message: `Generated audio for ${results.filter(r => r.success).length}/${scriptJob.scripts.length} scripts`
      });
    }

    // Generate audio for a single script
    if (scriptIndex !== undefined) {
      const script = scriptJob.scripts[scriptIndex];
      if (!script) {
        return NextResponse.json(
          { error: `Script at index ${scriptIndex} not found` },
          { status: 404 }
        );
      }

      console.log(`[generate] Generating audio for script ${scriptIndex}...`);
      
      try {
        await updateScript(scriptJobId, scriptIndex, { status: "generating" });
        const audioBlobUrl = await generateAudio(script.scriptText, scriptJobId, scriptIndex);
        await updateScript(scriptJobId, scriptIndex, { 
          status: "ready", 
          audioBlobUrl,
          error: undefined 
        });

        return NextResponse.json({ 
          success: true, 
          audioBlobUrl,
          message: `Generated audio for script ${scriptIndex}`
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        await updateScript(scriptJobId, scriptIndex, { 
          status: "error", 
          error: errorMessage 
        });
        return NextResponse.json(
          { error: errorMessage },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      { error: "Either scriptIndex or generateAll must be provided" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error generating audio:", error);
    return NextResponse.json(
      {
        error: "Failed to generate audio",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
