# VHF Trainer, web simulator

The original single-page web version of the trainer (before the Expo port). It is published to
GitHub Pages at <https://bernk.github.io/VHF/> by `.github/workflows/pages.yml` whenever `web/` changes
on the default branch.

- Lessons, phrases and channel reference work for anyone, with no key.
- To talk with the AI stations and get a debrief, each visitor pastes their own Anthropic API key.
  It is kept in that browser's localStorage and sent only to `api.anthropic.com`. No key is stored in
  this repository or on the site.
- Push-to-talk uses the browser's speech recognition (Chrome, Edge, Safari). Where that's missing,
  type transmissions instead. Station voices use the browser's speech synthesis.
- Opened on claude.ai as an artifact, the page uses Claude's built-in capabilities instead.
