import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { folderName, linksMetadata } = await req.json();

    if (!linksMetadata || linksMetadata.length === 0) {
       return NextResponse.json({ suggestedName: folderName });
    }

    const prompt = `You are an expert taxonomy categorizer. I have a folder of bookmarks.
Current folder name: "${folderName}"
Links inside it:
${linksMetadata.map((l: any, i: number) => `${i + 1}. Title: ${l.title} | URL: ${l.url}`).join('\n')}

Based on these links, suggest a single, short, meaningful tag or category name for this folder.
Return ONLY the suggested string without quotes, explanations, or punctuation. Keep it under 3 words.`;

    // Connect to local Ollama on standard port
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3', // Defaulting to llama3, could be parameterised
        prompt: prompt,
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama connection failed with status ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json({ suggestedName: data.response.trim().replace(/^["']|["']$/g, '') });
  } catch (error: any) {
    console.error("Local LLM Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
