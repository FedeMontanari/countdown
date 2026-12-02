# Static countdown served by unprivileged nginx (runs as uid 101 on port 8080).
# Pinned to an exact stable tag; for full reproducibility pin the digest too:
#   docker buildx imagetools inspect nginxinc/nginx-unprivileged:1.30.6-alpine3.24
#
# Works with both BuildKit and the legacy builder (Portainer's default), so no
# `COPY --chmod`: permissions are set in the RUN step below instead.
FROM nginxinc/nginx-unprivileged:1.30.6-alpine3.24

USER root

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY site/ /usr/share/nginx/html/

# Everything owned by root and read-only to the nginx user (uid 101):
# directories 0755, files 0644. Then validate the config at build time.
RUN chown -R root:root /etc/nginx/conf.d /etc/nginx/snippets /usr/share/nginx/html \
 && find /etc/nginx/conf.d /etc/nginx/snippets /usr/share/nginx/html -type d -exec chmod 0755 {} + \
 && find /etc/nginx/conf.d /etc/nginx/snippets /usr/share/nginx/html -type f -exec chmod 0644 {} + \
 && nginx -t

USER 101

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
