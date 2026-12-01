# ADR 0005: Keep the application English and the overview bilingual

Status: Accepted

## Context

The repository needs to communicate its engineering choices to an international reviewer and remain easy to read for a Persian-speaking audience. The application is currently small, with no product requirement for runtime language switching.

## Decision

Use English for source identifiers, comments, UI labels, validation messages, scripts and technical reference documents. Provide complete English and Persian project overviews as `README.md` and `README.fa.md`, with direct language links at the top of both files.

Keep the same section order and feature claims in the two overview files. Use ordinary GitHub Markdown and copyable code blocks. Write Persian text with regular spaces and keep paths and commands unchanged.

This is documentation localization. It does not claim that the application implements an internationalization framework or a Persian UI.

## Consequences

- Reviewers can start in their preferred overview language without navigating an external site.
- API names, filenames and commands stay consistent across documentation.
- UI strings do not need a translation runtime for the current scope.
- Changes to setup commands or feature claims must update both overview files.

## Revisit when

The product needs localized content, translated form errors, locale-aware formatting, or right-to-left interaction. That change should define a locale-routing and translation strategy rather than copying the current page tree.
