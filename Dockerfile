# HuggingFace Docker Space - Elena Real Estate Backend
# HF Spaces expose port 7860 by default

FROM python:3.11-slim

# HF requires this label for Docker spaces
LABEL maintainer="kumardhruv88"

# Create non-root user (HF requirement)
RUN useradd -m -u 1000 user
WORKDIR /app

# Install dependencies first (Docker layer cache)
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source
COPY backend/ .

# Create writable data dirs (HF filesystem is ephemeral)
RUN mkdir -p data/chroma data/real/normalized data/properties \
    && chown -R user:user /app

USER user

# HF Spaces uses port 7860
ENV PORT=7860
ENV HOST=0.0.0.0
ENV ENV=production
ENV PYTHONPATH=/app

EXPOSE 7860

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860", "--workers", "1"]
