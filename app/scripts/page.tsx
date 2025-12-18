"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Upload, FileJson } from "lucide-react";

export default function ScriptsUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== "application/json" && !selectedFile.name.endsWith(".json")) {
        setError("Please select a JSON file");
        return;
      }
      setFile(selectedFile);
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      // Read and parse the JSON file
      const fileContent = await file.text();
      let scripts;
      
      try {
        scripts = JSON.parse(fileContent);
      } catch {
        throw new Error("Invalid JSON format. Please check your file.");
      }

      // Validate the structure
      if (!Array.isArray(scripts)) {
        throw new Error("JSON must be an array of scripts");
      }

      if (scripts.length === 0) {
        throw new Error("At least one script is required");
      }

      for (let i = 0; i < scripts.length; i++) {
        if (!scripts[i].title || typeof scripts[i].title !== "string") {
          throw new Error(`Script at index ${i} is missing a valid "title" field`);
        }
        if (!scripts[i].scriptText || typeof scripts[i].scriptText !== "string") {
          throw new Error(`Script at index ${i} is missing a valid "scriptText" field`);
        }
      }

      const response = await fetch("/api/scripts/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(scripts),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to create script job");
      }

      const data = await response.json();
      router.push(`/scripts/${data.scriptJobId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
      setUploading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center gap-2">
            <FileJson className="h-6 w-6" />
            Upload Scripts JSON
          </CardTitle>
          <CardDescription>
            Upload a JSON file containing your scripts to generate audio. Each script should have a &quot;title&quot; and &quot;scriptText&quot; field.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="file" className="text-sm font-medium">
                JSON File
              </label>
              <Input
                id="file"
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                disabled={uploading}
                required
              />
              {file && (
                <p className="text-sm text-muted-foreground">
                  Selected: {file.name} ({(file.size / 1024).toFixed(2)} KB)
                </p>
              )}
            </div>

            {error && (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <Button type="submit" disabled={!file || uploading} className="w-full">
              {uploading ? (
                <>
                  <Upload className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Scripts
                </>
              )}
            </Button>
          </form>

          <div className="rounded-lg border p-4 bg-muted/50">
            <h4 className="font-medium mb-2">Expected JSON Format:</h4>
            <pre className="text-xs overflow-x-auto bg-background rounded p-3">
{`[
  {
    "title": "Lesson 1: Introduction",
    "scriptText": "Welcome to this lesson..."
  },
  {
    "title": "Lesson 2: Deep Dive",
    "scriptText": "In this lesson we will explore..."
  }
]`}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
