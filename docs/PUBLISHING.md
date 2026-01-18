# Publishing Guide

## Prerequisites
- npm account with 2FA enabled
- Write access to repository
- Clean working directory

## Version Bumping

### Patch Release (0.1.0 -> 0.1.1)
```bash
npm version patch
```

### Minor Release (0.1.0 -> 0.2.0)
```bash
npm version minor
```

### Major Release (0.1.0 -> 1.0.0)
```bash
npm version major
```

## Pre-publish Checklist
- [ ] All tests passing
- [ ] Documentation updated
- [ ] CHANGELOG updated
- [ ] Examples tested
- [ ] Version bumped
- [ ] Git tag created

## Publishing

### Dry Run
```bash
npm publish --dry-run
```

### Publish to NPM
```bash
npm publish --access public
```

### Verify Publication
```bash
npm info @yourusername/live-transcribe
```

## Post-publish
- [ ] Verify on npmjs.com
- [ ] Test installation in new project
- [ ] Announce release
- [ ] Update documentation site
