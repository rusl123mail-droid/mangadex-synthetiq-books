# MangaDex for Synthetiq Books (community module scaffold)

This is an authoring package, **not an installable ZIP**. Synthetiq Books reads loose files from a GitHub repository. Publish these files in a public GitHub repository you control, then add that repository URL in Books.

## Features
- Search MangaDex titles
- Romance-tag-focused search and discovery
- English-translated chapter list
- Manga details and covers
- Chapter page-image resolution via MangaDex At-Home API

## Important compatibility note
This scaffold follows Books repository schema 1 / module contract 1 and the documented `fetchv2` bridge. It has **not** been tested inside your installed iOS app. The module uses the current MangaDex public API, which can change. It currently requests up to 100 English chapters per title (MangaDex pagination may require a later enhancement for long-running series).

## Publish and install
1. Create a new **public** GitHub repository.
2. Upload `index.json` and the complete `modules/mangadex/` folder, preserving paths.
3. In Synthetiq Books, choose Sources → Add source and paste your new GitHub repository URL.
4. Open Sources → Extensions, install `MangaDex (English Romance)`, then enable it under Installed/Sources.
5. Test search, details, a chapter list and an actual chapter before relying on it.

Do not paste the ZIP download URL into Books. The ZIP is only for transferring/editing the authoring files.

## API use and attribution
Uses `https://api.mangadex.org` and MangaDex At-Home image delivery. MangaDex requires attribution to MangaDex and scanlation groups when offering chapter reading, and prohibits ads or paid services in clients using its API. Respect group removal requests and MangaDex terms. This module does not bypass login, access controls or DRM.

Official references:
- https://www.synthetiq.uk/books/docs/
- https://api.mangadex.org/docs/
- https://mangadex.org/
