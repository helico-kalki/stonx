# Third-party notices and license exceptions

Stonx is released under [CC0 1.0 Universal](LICENSE) to the extent permitted by law. The following items are **not** covered by CC0 and remain under their own terms.

## Bundled fonts

`static/fonts/Geist-Variable.woff2` and `static/fonts/GeistMono-Variable.woff2` are the Geist and Geist Mono fonts.

- Copyright 2026 The Geist Project Authors (https://github.com/vercel/geist-font)
- License: SIL Open Font License, Version 1.1 (full text in [`static/fonts/OFL.txt`](static/fonts/OFL.txt))
- The fonts must stay under the SIL Open Font License 1.1 and may not be sold by themselves.

## Icons

The SVG icons in `static/app.js` are based on [Lucide](https://lucide.dev/). Some Lucide icons are derived from the Feather project.

ISC License:

> Copyright (c) 2026 Lucide Icons and Contributors
>
> Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.
>
> THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

Icons derived from Feather are licensed under the MIT License:

> Copyright (c) 2013-present Cole Bemis
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Rust dependencies

The Rust crates listed in `Cargo.lock` are separate works by their own authors. Each crate keeps its own license (for example MIT, Apache-2.0, or BSD). They are downloaded from crates.io at build time and are not relicensed under CC0. See each crate's license file for its terms.

## External data and services

Market data, quotes, fund data, financial statements, inflation data, and other content shown by Stonx come from external providers at runtime (including Onvista, OpenFIGI, Yahoo Finance, justETF, extraETF, finanzfluss, 8MarketCap, Frankfurter/ECB, Destatis, and Eurostat). That content belongs to its respective owners and is subject to their terms. It is not part of this repository and is not covered by CC0.

The offline country map data in `static/app.js` is derived from Natural Earth (1:110m Admin 0 Countries), which is in the public domain.

## Trademarks and patents

Company names, fund names, ticker symbols, and logos are trademarks of their respective owners. CC0 does not waive or grant any trademark or patent rights (see CC0 1.0 Universal, section 4(a)). The Stonx name and logo are not licensed for use as trademarks.

## Demo data and sample PDFs

The demo workspace seeded by `src/db.rs` and the sample files in `samples/` are original fictional content and are covered by CC0.
