# Vendored research files

Source repository: https://github.com/cp0x-org/cp0x-defi-token-value-research
Commit: 597d1749f870b29445fb93ed964d183e93c5e115 (2026-10-14T10:49:19+07:00), cloned 2026-10-19.
Study: `06-dao-resource-allocation` (Research 6), version 1.0, published 2026-10-08.

Files under `06-dao-resource-allocation/` are byte-for-byte copies. Hashes can be checked against
`06-dao-resource-allocation/MANIFEST.sha256` (the pipeline does this before parsing). Decision tables and the goal map
were frozen by CP0x on 2026-10-07T15:06:47Z (`data/decisions/all_frozen.sha256`); the method on 2026-10-07T13:55:26Z
(`method/METHOD_R6.sha256`).

Licence: data and text CC BY 4.0 (`LICENSE-DATA.md`), code MIT (`LICENSE-CODE`). Suggested attribution:
"Source: cp0x DeFi token value research (2026), https://github.com/cp0x-org/cp0x-defi-token-value-research, CC BY 4.0".
DefiLlama-derived values are included as published by DefiLlama; CoinGecko-derived values (token vs ETH) are derived
statistics included for verification only, with attribution to CoinGecko.

To update: re-clone the repository, copy the same file list, update the commit above, run `pnpm data:build`, and review
`src/data/generated/validation-report.json` (reconciliation against `data/annotations/published_figures.json` must pass
or the figures file must be updated with the new published values).
