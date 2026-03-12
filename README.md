# Word of the Day MCP

An MCP server that provides a random word of the day with full dictionary definitions using free, open-source APIs — no API keys required.

## APIs Used

| Purpose | API |
|---------|-----|
| Random word | `random-word-api.herokuapp.com/word` |
| Definitions | `api.dictionaryapi.dev/api/v2/entries/en/{word}` |

## Tools

### `get_word_of_the_day`
Fetches a fresh random word with its definition, phonetics, part of speech, examples, synonyms, and antonyms.

### `lookup_word`
Look up any single English word. Returns definition, phonetics, part of speech, examples, synonyms, and antonyms.

**Example:** *"What is the definition of ephemeral?"*

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Build
```bash
npm run build
```

### 3. Add to Claude Desktop
Add the following to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "word-of-the-day": {
      "command": "node",
      "args": ["/path/to/MCP/writing-challenge/build/index.js"]
    }
  }
}
```

Then restart Claude Desktop.

## Project Structure

```
├── src/
│   ├── index.ts        # MCP server and tool definitions
│   └── constants.ts    # API endpoint constants
├── build/              # Compiled output (generated)
├── package.json
└── tsconfig.json
```
