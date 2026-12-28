# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `toWhatsAppLink(input, text?)` builds a chat URL with an optional message.

## [0.1.0] - 2026-12-27

### Added

- Initial release.
- `parseEgyptianMobile`, `validateEgyptianMobile` (with machine-readable
  failure reasons), `isValidEgyptianMobile`.
- `normalizeEgyptianMobile` / `cleanEgyptianMobile`, `toE164`, `toNational`,
  `formatEgyptianMobile` (national, international, E.164, IDD styles).
- `getOperator` / `detectOperator` for prefixes 010/011/012/015, always
  carrying a mobile-number-portability warning.
- `maskEgyptianMobile` with configurable visible digits, mask character
  and national/E.164 style.
- `equalsEgyptianMobile` and `normalizeDigits` (Arabic-Indic, Eastern
  Arabic and full-width digits).
- ESM + CommonJS builds with TypeScript declarations, zero runtime
  dependencies.
