# Study Plan and Profile Design

## Goal

Make YomuLab's study mode follow a clear daily FSRS plan, add a personal
profile with selectable built-in avatars, and make the study screen compact
enough for normal desktop use.

## Scope

The first version is an Anki-like core, not a full Anki client. It keeps the
existing per-list FSRS settings and adds visible daily progress, local-day
boundaries, and clear completion states. Burying siblings, leeches, filtered
decks, custom study, and collection synchronization remain future modules.

Profile data is user-owned and consists of display name, short bio, and one
of a fixed set of built-in avatar identifiers. No arbitrary image upload is
introduced in this version.

## Architecture

`User` stores profile fields. A protected `/api/profile` endpoint reads and
updates only the current user. The protected layout passes the profile data to
the sidebar, while `/settings` presents profile editing and review settings as
separate sections.

The review API keeps FSRS state and review logs as the source of truth. Daily
counts use the configured local-day boundary and are returned as progress
metadata for the study page. The study page displays the plan before the card
and uses compact, scoped CSS rules so other pages are unaffected.

## Acceptance Criteria

- A user can choose a built-in avatar, edit display name and bio, save, refresh,
  and see the result in the sidebar and personal center.
- A user sees today's new/review limits, completed counts, remaining counts,
  and a clear completed state in study mode.
- Reviews are not counted against the next local day.
- Long Japanese expressions stay on one line in the study prompt.
- The desktop study card and revealed answer fit in one viewport under normal
  content; mobile remains usable without horizontal overflow.
- Profile and review data remain isolated between users.
