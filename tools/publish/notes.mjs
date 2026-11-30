// Release notes: docs/store/release-notes/<version>.<lang>.txt in the game repo.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const LANGUAGES = ["es-419", "en-US"];
export const NOTES_LIMIT = 500; // Play's limit per language

export const notesPath = (version, lang) => `docs/store/release-notes/${version}.${lang}.txt`;

export function readNotes(gameDir, version, { required }) {
  const notes = {};
  const errors = [];
  for (const lang of LANGUAGES) {
    const rel = notesPath(version, lang);
    const file = join(gameDir, rel);
    if (!existsSync(file)) {
      if (required) errors.push(`missing ${rel}`);
      continue;
    }
    const text = readFileSync(file, "utf8").trim();
    if (!text) errors.push(`${rel} is empty`);
    else if ([...text].length > NOTES_LIMIT) errors.push(`${rel} is too long: ${[...text].length}/${NOTES_LIMIT}`);
    else notes[lang] = text;
  }
  return { notes, errors };
}
