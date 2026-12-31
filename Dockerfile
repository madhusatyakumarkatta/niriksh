# Stage 1: Build Python wheels (keeps build-essential out of runtime image)
FROM python:3.12-slim AS builder

ENV PIP_NO_CACHE_DIR=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /wheels

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.lock .
RUN pip wheel --wheel-dir=/wheels -r requirements.lock

# Stage 2: Minimal non-root runtime image
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000 \
    ENV=production \
    ENABLE_DOCS=false

WORKDIR /app

# Create dedicated non-root user
RUN groupadd --system --gid 10001 appgroup \
    && useradd --system --uid 10001 --gid appgroup --home /app --shell /sbin/nologin appuser

COPY --from=builder /wheels /wheels
COPY requirements.lock .
RUN pip install --no-cache-dir --no-index --find-links=/wheels -r requirements.lock \
    && rm -rf /wheels

COPY --chown=appuser:appgroup src ./src
COPY --chown=appuser:appgroup data ./data
COPY --chown=appuser:appgroup backend_app.py .

RUN mkdir -p /app/data/lancedb && chown -R appuser:appgroup /app/data/lancedb

USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)" || exit 1

CMD ["sh", "-c", "uvicorn backend_app:app --host 0.0.0.0 --port ${PORT:-8000} --timeout-keep-alive 5 --limit-concurrency 100 --no-server-header"]
