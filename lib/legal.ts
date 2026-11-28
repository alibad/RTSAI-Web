/**
 * Who runs RTS AI and how to reach them, for /terms and /privacy. One place, because both pages must say the same.
 * Written 1 November 2026 for the owner's review (not legal advice). On 28 November 2026 the owner corrected the
 * operator: Human Quest is a US company, HUMAN QUEST LLC, a Washington State LLC (UBI 604 518 326, formed while the
 * owner lived in Seattle), so the terms follow Washington law, not Qatar's. The draft label is off.
 */
export const LEGAL = {
  draft: false,
  updated: "28 November 2026",
  /** The company that runs RTS AI and decides what happens to player data. */
  operator: "Human Quest LLC",
  /** The mailbox for privacy and account questions (today the team email's sender address). */
  contactEmail: "info@humanquest.net",
  /** Where the operator is organized. */
  basedIn: "Washington State, United States",
  /** The youngest age that may create an account (13, the US children's privacy line). */
  minimumAge: 13,
  /** Whose law applies to the terms: the state where the LLC is organized. */
  governingLaw: "the State of Washington, United States",
} as const;
