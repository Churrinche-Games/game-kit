// Reads and bumps the Android presets in a game's export_presets.cfg (Godot's INI-like format).

// Splits the file into presets: [{name, platform, start, end}] where start/end are line indexes
// covering the [preset.N] section and its [preset.N.options] section.
function sections(lines) {
  const presets = [];
  let current = null;
  lines.forEach((line, i) => {
    const header = line.match(/^\[preset\.(\d+)(\.options)?\]$/);
    if (header) {
      if (!header[2]) {
        current = { index: header[1], start: i, end: lines.length, fields: {} };
        if (presets.length) presets[presets.length - 1].end = i;
        presets.push(current);
      }
      return;
    }
    const field = current && line.match(/^([\w/]+)=(.*)$/);
    if (field) current.fields[field[1]] = { value: field[2], line: i };
  });
  return presets;
}

const unquote = (v) => (v && v.startsWith('"') ? JSON.parse(v) : v);

const isAndroid = (p) => unquote(p.fields.platform?.value) === "Android";

export function androidPresets(text) {
  return sections(text.split("\n"))
    .filter(isAndroid)
    .map((p) => ({
      name: unquote(p.fields.name?.value),
      code: Number(p.fields["version/code"]?.value),
      versionName: unquote(p.fields["version/name"]?.value),
      pkg: unquote(p.fields["package/unique_name"]?.value),
    }));
}

export function setAndroidVersion(text, code, versionName) {
  const lines = text.split("\n");
  for (const p of sections(lines).filter(isAndroid)) {
    const c = p.fields["version/code"];
    const n = p.fields["version/name"];
    if (!c || !n) throw new Error(`preset ${unquote(p.fields.name?.value)} has no version/code or version/name`);
    lines[c.line] = `version/code=${code}`;
    lines[n.line] = `version/name=${JSON.stringify(versionName)}`;
  }
  return lines.join("\n");
}
