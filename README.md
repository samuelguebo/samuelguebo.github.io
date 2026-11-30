# Samuel Guebo · GitHub Pages

This repository publishes the existing homepage, Barcode, Clavier Wiki Kouman
and the En route public test link. Their URLs remain unchanged.

## En route source moved to Unity

Editable source, bilingual JSON content, assets, game tests and editorial
notes now live in the private **`samuelguebo/unity`** repository at
**`games/aicsa-enroute/`**, alongside Amen Quiz and Puzzle Smash.

Public test link: **https://samuelguebo.github.io/drivers-test/**.

This checkout holds only the generated release:

- `deployments/en-route.bundle.gz`: static game files, exported from Unity.
- `deployments/en-route.json`: source commit, file count and SHA-256 digest.
- `release.mjs`: validates all paths and checksums before writing build output.
- `build.mjs`: preserves the existing homepage and both tools, then extracts
  the release at `_site/drivers-test/`.

Do not edit the bundle by hand. In Unity, follow `games/aicsa-enroute/README.md`:
commit source, run `npm run pages:export -- /path/to/this/checkout`, then commit
and push the two generated release files here. No cross-repository credential
or permission expansion is needed. The pre-migration game remains available
in this repository's Git history.

## Check and preview the public release

```sh
npm run check
npm test
npm start
```

Open http://127.0.0.1:4177/drivers-test/. There are no package dependencies.
The Pages workflow on `master` validates the release, checks that existing
site/tool files are preserved byte-for-byte, then builds and publishes `_site/`.

The game keeps the same origin, path and `en-route-alberta:v1` browser storage
key. Moving its editable source does not clear learner progress or preferences.
