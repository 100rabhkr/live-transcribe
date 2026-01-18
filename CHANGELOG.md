# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-01-18

### Added
- **Language Switching**: Change language mid-transcription with `setLanguage()`
- New `getLanguage()` method to get current language
- New `languageChange` event emitted when language changes
- Automatic stop/restart handling when switching languages during active transcription
- Session-level language switching support
- Documentation for language switching feature
- Tests for language switching functionality (6 new tests)

## [0.1.0] - 2026-01-17

### Added
- Initial release
- Web Speech API provider
- Deepgram provider
- AssemblyAI provider
- Session management
- Audio processing utilities
- Voice Activity Detection
- Multiple export formats (JSON, Text, SRT, VTT, CSV)
- TypeScript support
- Comprehensive documentation
- React and Vue examples

### Changed
- N/A

### Deprecated
- N/A

### Removed
- N/A

### Fixed
- N/A

### Security
- N/A

[Unreleased]: https://github.com/100rabhkr/live-transcribe/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/100rabhkr/live-transcribe/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/100rabhkr/live-transcribe/releases/tag/v0.1.0
