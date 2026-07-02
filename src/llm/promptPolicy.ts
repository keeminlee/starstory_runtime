export function shouldInjectIdentityContext(args: {
  personaId: string;
  modeAtStart?: string | null;
  isMetaPrompt?: boolean;
}): boolean {
  const diegeticPersonaIds = new Set([
    "diegetic_meepo",
    "xoblob",
    "rei",
    "meepo",
  ]);

  if (diegeticPersonaIds.has(args.personaId)) {
    return false;
  }

  // voice_rei is a meta-scoped persona that supplies its own identity via the rei-card.
  // Suppress DM identity injection so DM_DISPLAY_NAME_KEY does not leak into Voice-Rei prompts.
  if (args.personaId === "voice_rei") {
    return false;
  }

  if (args.isMetaPrompt || args.personaId === "meta_meepo") {
    return true;
  }

  if (args.modeAtStart === "canon") {
    return true;
  }

  return false;
}
