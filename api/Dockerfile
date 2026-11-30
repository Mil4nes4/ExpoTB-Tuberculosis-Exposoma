FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt pyproject.toml README.md ./
COPY src ./src
RUN pip install --no-cache-dir -r requirements.txt
COPY api ./api
# Los modelos y el dataset van dentro de la imagen para poder desplegarla sin volúmenes (Render, Hugging Face).
# Con docker compose los volúmenes los reemplazan por los de la carpeta local.
COPY models ./models
COPY data/processed ./data/processed
RUN useradd --create-home expo
USER expo
EXPOSE 8000
CMD ["python", "-m", "uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]
