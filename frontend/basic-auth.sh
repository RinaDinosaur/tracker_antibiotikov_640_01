#!/bin/sh
# Включает вход по паролю, если заданы BASIC_AUTH_USER и BASIC_AUTH_PASSWORD.
set -eu

conf=/etc/nginx/basic-auth.conf
users=/etc/nginx/.htpasswd

if [ -z "${BASIC_AUTH_USER:-}" ] && [ -z "${BASIC_AUTH_PASSWORD:-}" ]; then
    : > "$conf"
    exit 0
fi
if [ -z "${BASIC_AUTH_USER:-}" ] || [ -z "${BASIC_AUTH_PASSWORD:-}" ]; then
    echo "Нужны обе переменные: BASIC_AUTH_USER и BASIC_AUTH_PASSWORD" >&2
    exit 1
fi

hash=$(printf '%s\n' "$BASIC_AUTH_PASSWORD" | cryptpw -m sha512 -P 0)
printf '%s:%s\n' "$BASIC_AUTH_USER" "$hash" > "$users"
chown root:nginx "$users"
chmod 640 "$users"
printf 'auth_basic "Antibiotic tracker";\nauth_basic_user_file %s;\n' "$users" > "$conf"
