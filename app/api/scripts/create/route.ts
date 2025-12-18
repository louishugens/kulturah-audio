import { NextRequest, NextResponse } from "next/server";
import { createScriptJob } from "@/lib/kv";
import { randomUUID } from "crypto";
import type { Script, ScriptInput } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate that body is an array
    if (!Array.isArray(body)) {
      return NextResponse.json(
        { error: "Request body must be an array of scripts" },
        { status: 400 }
      );
    }

    // Validate each script
    const validatedScripts: Script[] = body.map((item: ScriptInput, index: number) => {
      if (!item.title || typeof item.title !== "string") {
        throw new Error(`Script at index ${index} is missing a valid title`);
      }
      if (!item.scriptText || typeof item.scriptText !== "string") {
        throw new Error(`Script at index ${index} is missing valid scriptText`);
      }
      
      return {
        index,
        title: item.title,
        scriptText: item.scriptText,
        status: "pending" as const,
      };
    });

    if (validatedScripts.length === 0) {
      return NextResponse.json(
        { error: "At least one script is required" },
        { status: 400 }
      );
    }

    // Generate script job ID
    const scriptJobId = randomUUID();

    // Create script job record in KV
    console.log(`[createScriptJob] Creating script job with ${validatedScripts.length} scripts...`);
    await createScriptJob(scriptJobId, validatedScripts);
    console.log(`[createScriptJob] Script job created: ${scriptJobId}`);

    return NextResponse.json({
      scriptJobId,
      scriptsCount: validatedScripts.length,
    });
  } catch (error) {
    console.error("Error creating script job:", error);
    return NextResponse.json(
      {
        error: "Failed to create script job",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
