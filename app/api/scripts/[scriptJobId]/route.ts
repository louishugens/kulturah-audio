import { NextRequest, NextResponse } from "next/server";
import { getScriptJob, deleteScriptJob, updateScript, updateScriptJobScripts } from "@/lib/kv";
import type { Script } from "@/lib/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ scriptJobId: string }> }
) {
  try {
    const { scriptJobId } = await params;
    const scriptJob = await getScriptJob(scriptJobId);

    if (!scriptJob) {
      return NextResponse.json(
        { error: "Script job not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(scriptJob);
  } catch (error) {
    console.error("Error fetching script job:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch script job",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ scriptJobId: string }> }
) {
  try {
    const { scriptJobId } = await params;
    const body = await request.json();
    
    const scriptJob = await getScriptJob(scriptJobId);
    if (!scriptJob) {
      return NextResponse.json(
        { error: "Script job not found" },
        { status: 404 }
      );
    }

    // Update a single script
    if (body.scriptIndex !== undefined && body.updates) {
      await updateScript(scriptJobId, body.scriptIndex, body.updates);
      return NextResponse.json({ success: true });
    }

    // Update all scripts
    if (body.scripts && Array.isArray(body.scripts)) {
      const updatedScripts: Script[] = body.scripts.map((script: Script, index: number) => ({
        ...scriptJob.scripts[index],
        ...script,
        index,
      }));
      await updateScriptJobScripts(scriptJobId, updatedScripts);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { error: "Invalid update payload" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error updating script job:", error);
    return NextResponse.json(
      {
        error: "Failed to update script job",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ scriptJobId: string }> }
) {
  try {
    const { scriptJobId } = await params;
    await deleteScriptJob(scriptJobId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting script job:", error);
    return NextResponse.json(
      {
        error: "Failed to delete script job",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
