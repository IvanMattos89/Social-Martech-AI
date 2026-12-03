FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
RUN groupadd -g 10001 app && useradd -u 10001 -g app -M app && mkdir /data && chown app:app /data
COPY *.py /app/
USER 10001:10001
EXPOSE 8765
CMD ["python","server_rc.py"]
