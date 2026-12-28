# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Build stage: compile the Rust backend and embed static assets + samples.
# Works on linux/amd64 and linux/arm64 (Raspberry Pi 4 / 5, 64-bit OS).
# ---------------------------------------------------------------------------
FROM rust:1-bookworm AS builder

WORKDIR /app

# Keep the Rust build comfortable on a Raspberry Pi with limited RAM.
ENV CARGO_BUILD_JOBS=2

# 1. Build dependencies first so code changes reuse the cached dependency layer.
COPY Cargo.toml Cargo.lock ./
RUN mkdir -p src \
    && echo 'fn main() {}' > src/main.rs \
    && cargo build --release --locked \
    && rm -rf src

# 2. Copy the real sources and rebuild only the Stonx crate.
COPY src ./src
COPY static ./static
COPY samples ./samples
RUN touch src/main.rs && cargo build --release --locked

# ---------------------------------------------------------------------------
# Runtime stage: small Debian image, non-root user, persistent /data volume.
# ---------------------------------------------------------------------------
FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl tzdata \
    && rm -rf /var/lib/apt/lists/*

RUN groupadd --system --gid 10001 stonx \
    && useradd --system --uid 10001 --gid stonx --home-dir /data --shell /usr/sbin/nologin stonx \
    && mkdir -p /data \
    && chown -R stonx:stonx /data

COPY --from=builder /app/target/release/stonx /usr/local/bin/stonx

USER stonx
WORKDIR /data

ENV STONX_ADDR=0.0.0.0:2119 \
    STONX_DB_PATH=/data/stonx.db

VOLUME ["/data"]
EXPOSE 2119

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD curl -fsS http://127.0.0.1:2119/api/health || exit 1

CMD ["stonx"]
