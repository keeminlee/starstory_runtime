// Planning doc template generator for Forge session creation.
// Returns the markdown scaffold pre-filled with session metadata.
// No external deps — pure string construction.

/**
 * Returns the 5-section planning doc template for a new session.
 * Session number is zero-padded to 2 digits (e.g. session 3 → "03").
 */
export function buildPlanningTemplate(sessionNumber: number, title: string): string {
  const nn = String(sessionNumber).padStart(2, "0");
  return `# Session ${nn}: ${title}

## Objectives
- (what do you want to accomplish this session)

## NPCs expected
- (characters likely to appear)

## Locations
- (scenes / places)

## Encounter sketches
- (combat / skill / roleplay beats)

## Notes
- (anything else)
`;
}

/**
 * Returns the canonical planning doc filename for a session number.
 * e.g. sessionNumber=3 → "session_03.md"
 */
export function planningDocFilename(sessionNumber: number): string {
  const nn = String(sessionNumber).padStart(2, "0");
  return `session_${nn}.md`;
}

/**
 * Returns the relative doc path (as stored in documents.file_path) for a session.
 * e.g. sessionNumber=3 → "planning/session_03.md"
 */
export function planningDocPath(sessionNumber: number): string {
  return `planning/${planningDocFilename(sessionNumber)}`;
}
