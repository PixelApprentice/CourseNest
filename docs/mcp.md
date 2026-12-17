# Model Context Protocol (MCP) Server

CourseNest includes an official **Model Context Protocol (MCP) server** (`@coursenest/mcp-server`), enabling AI coding assistants, agents, and desktop companions (such as **Claude Desktop**, **Claude Web**, **Gemini CLI**, **Cursor**, or **Antigravity**) to inspect courses, explore curriculums, search transcripts, and save study notes directly through standardized JSON-RPC stdio.

## Claude Desktop Configuration
Add the CourseNest MCP server to your `claude_desktop_config.json`:
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
- **Linux**: `~/.config/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "coursenest": {
      "command": "node",
      "args": [
        "/absolute/path/to/CourseNest/packages/mcp-server/dist/index.js"
      ]
    }
  }
}
```

## Available MCP Tools & Resources

| Tool / Resource | Type | Description |
| :--- | :--- | :--- |
| `coursenest_list_courses` | Tool | Lists all enrolled courses in the local vault with statistics, lesson counts, and progress |
| `coursenest_get_curriculum` | Tool | Returns the structured chapter and lesson tree for a course with lesson IDs, types, and durations |
| `coursenest_get_lesson` | Tool | Retrieves the full lesson content, lecture notes, video URL, code blocks, and transcript for study |
| `coursenest_search` | Tool | Performs keyword and full-text search across all enrolled courses, lecture notes, and transcripts |
| `coursenest_save_note` | Tool | Creates or updates study notes and markdown summaries for a specific lesson |
| `coursenest_get_notes` | Tool | Retrieves saved study notes and annotations for a specific lesson |
| `coursenest_create_flashcard` | Tool | Generates a new active recall question-answer flashcard for a lesson or topic |
| `coursenest_get_flashcards` | Tool | Lists all generated flashcards for a specific lesson or the entire course |
| `coursenest_get_progress` | Tool | Returns completion status, study time, and percentages across lessons and courses |
| `coursenest://courses` | Resource | Read-only JSON resource containing all enrolled courses and metadata |
| `coursenest://progress` | Resource | Real-time JSON resource containing offline study progress and completion timestamps |
| `coursenest://flashcards` | Resource | Real-time JSON resource containing user active-recall flashcard decks |

## Running MCP Standalone
You can run the MCP server directly via stdio:
```bash
# Build the MCP server
pnpm --filter @coursenest/mcp-server build

# Launch over stdio JSON-RPC
node packages/mcp-server/dist/index.js
```

---
