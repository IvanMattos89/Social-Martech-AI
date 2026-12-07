FROM python:3.12-slim@sha256:5b5fe805d367f8f5a359ded6ab2652b7f9a206453ee6ee789c0045ba6ec15016
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
RUN groupadd -g 10001 app && useradd -u 10001 -g app -M app && mkdir /data && chown app:app /data
COPY app.py ai.py bi.py db.py hardening.py monitor.py rag.py server_rc.py server_v07.py server_v08.py server_v09.py social_public.py instagram_oauth.py /app/
USER 10001:10001
EXPOSE 8765
HEALTHCHECK --interval=15s --timeout=5s --retries=5 CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8765/healthz', timeout=3)"
CMD ["python","server_rc.py"]
