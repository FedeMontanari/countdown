# Static countdown served by unprivileged nginx (runs as uid 101 on port 8080).
# Pinned to an exact stable tag; for full reproducibility pin the digest too:
#   docker buildx imagetools inspect nginxinc/nginx-unprivileged:1.30.6-alpine3.24
FROM nginxinc/nginx-unprivileged:1.30.6-alpine3.24

# Replace the default site config; add the shared security-header snippet.
COPY --chown=root:root --chmod=0644 nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --chown=root:root --chmod=0644 nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf

# Site files are owned by root and read-only to the nginx user.
COPY --chown=root:root --chmod=0755 site/ /usr/share/nginx/html/
USER root
RUN chmod 0755 /etc/nginx/snippets \
 && find /usr/share/nginx/html -type f -exec chmod 0644 {} + \
 && nginx -t
USER 101

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
