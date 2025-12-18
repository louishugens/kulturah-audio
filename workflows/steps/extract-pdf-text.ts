export async function extractPdfText(blobUrl: string): Promise<string> {
  "use step";

  console.log(`[extractPdfText] Starting - downloading PDF from ${blobUrl}`);

  // Download PDF from Blob
  const response = await fetch(blobUrl);
  if (!response.ok) {
    throw new Error(`Failed to download PDF: ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  console.log(`[extractPdfText] PDF downloaded - ${arrayBuffer.byteLength} bytes`);

  // Dynamic import to avoid loading in workflow sandbox context
  // Using unpdf which is designed for serverless environments
  const { extractText } = await import("unpdf");
  
  console.log(`[extractPdfText] Extracting text from PDF...`);
  const { text } = await extractText(new Uint8Array(arrayBuffer));
  
  // text is an array of strings (one per page), join them
  const result = Array.isArray(text) ? text.join("\n\n") : text;
  console.log(`[extractPdfText] Done - extracted ${result.length} characters`);
  
  return result;
}

