import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { DICTIONARY_API, RANDOM_WORD_API } from "./constants.js";

interface Phonetic {
  text?: string;
}

interface Definition {
  definition: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
}

interface Meaning {
  partOfSpeech: string;
  definitions: Definition[];
  synonyms?: string[];
  antonyms?: string[];
}

interface DictionaryEntry {
  word: string;
  phonetic?: string;
  phonetics?: Phonetic[];
  meanings: Meaning[];
  sourceUrls?: string[];
}

async function fetchRandomWord(): Promise<string> {
  const res = await fetch(RANDOM_WORD_API);
  if (!res.ok) throw new Error(`Random word API error: ${res.status}`);
  const data = (await res.json()) as string[];
  return data[0];
}

async function fetchDefinition(word: string): Promise<DictionaryEntry[]> {
  const res = await fetch(`${DICTIONARY_API}/${encodeURIComponent(word)}`);
  if (res.status === 404) throw new Error(`Word "${word}" not found in dictionary.`);
  if (!res.ok) throw new Error(`Dictionary API error: ${res.status}`);
  return (await res.json()) as DictionaryEntry[];
}

function formatEntry(entries: DictionaryEntry[]): object {
  const entry = entries[0];
  return {
    word: entry.word,
    phonetic: entry.phonetic ?? entry.phonetics?.find((p) => p.text)?.text ?? null,
    meanings: entry.meanings.map((m) => ({
      partOfSpeech: m.partOfSpeech,
      definitions: m.definitions.slice(0, 3).map((d) => ({
        definition: d.definition,
        ...(d.example ? { example: d.example } : {}),
      })),
      ...(m.synonyms?.length ? { synonyms: m.synonyms.slice(0, 5) } : {}),
      ...(m.antonyms?.length ? { antonyms: m.antonyms.slice(0, 5) } : {}),
    })),
    sourceUrl: entry.sourceUrls?.[0] ?? null,
  };
}

const server = new McpServer({
  name: "word-of-the-day",
  version: "1.0.0",
});

// Tool: get_word_of_the_day
server.tool(
  "get_word_of_the_day",
  "Get a random word of the day with its definition, phonetics, and examples. Fetches a fresh random word each time.",
  {},
  async () => {
    let word: string = "";
    // Retry up to 3 times in case the random word isn't in the dictionary
    for (let attempt = 0; attempt < 3; attempt++) {
      word = await fetchRandomWord();
      try {
        await fetchDefinition(word);
        break;
      } catch {
        if (attempt === 2) throw new Error("Could not find a valid word after 3 attempts. Try again.");
      }
    }

    const entries = await fetchDefinition(word);
    const result = formatEntry(entries);

    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

// Tool: lookup_word
server.tool(
  "lookup_word",
  "Look up the definition, phonetics, part of speech, examples, synonyms, and antonyms of a single English word using the Free Dictionary API. IMPORTANT: If the user has not explicitly provided a specific word, do NOT guess or infer one — instead ask the user: 'Which word would you like to look up?'",
  {
    word: z.string().optional().describe("A single English word to look up"),
  },
  async ({ word }) => {
    if (!word || !word.trim()) {
      return {
        content: [{ type: "text", text: "No word was provided. Please ask the user: 'Which word would you like to look up?'" }],
      };
    }
    if (/\s/.test(word.trim())) {
      return {
        content: [{ type: "text", text: "Only a single word is allowed — no spaces or sentences." }],
      };
    }
    const entries = await fetchDefinition(word.trim().toLowerCase());
    return {
      content: [{ type: "text", text: JSON.stringify(formatEntry(entries), null, 2) }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Word of the Day MCP server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
