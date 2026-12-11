# llm-d documentation

This repository pins the 102 upstream repositories that the llm-d architecture guide describes. Each one is a git submodule whose recorded commit is the exact version the guide was written against, so every commit here pairs a version of the documentation with the code it describes.

## Updating to a new upstream version

1. Pull the upstream changes in the submodule: `git -C <submodule> pull --ff-only`
2. Compare what changed since the pinned commit: `git diff --submodule=log <submodule>`
3. Update the documentation to match, then run `node documentation/tools/build.mjs` to point the page's source links at the new commits.
4. Commit the documentation and the new pin together: `git add <submodule> documentation && git commit`
