# Despliegue

La web es estática: `npm run build` deja todo en `dist/` y basta con servir esa
carpeta. Se publica en el VPS donde corre Zovy Rewards, como un sitio más de su
proxy, **sin pasar por Cloudflare** (ni proxy ni túnel: los bloqueos de LaLiga
a las IP de Cloudflare dejarían la web caída en horario de partido).

```
navegador ──▶ nginx-proxy (80/443, stack loyalty-prod)
                 └─ conf.d/colonblack.conf ──▶ contenedor colon-black ──▶ /opt/colon-black/dist
```

| Archivo | Va a | Qué es |
| --- | --- | --- |
| `docker-compose.yml` | `/opt/colon-black/` | El contenedor `colon-black` (nginx que sirve `dist/`). |
| `site.conf` | `/opt/colon-black/` | Configuración de ese nginx (caché, gzip). |
| `proxy/colonblack-http.conf` | `/opt/loyalty-prod/nginx/conf.d/colonblack.conf` | Provisional, solo para pedir el certificado. |
| `proxy/colonblack.conf` | `/opt/loyalty-prod/nginx/conf.d/colonblack.conf` | Definitivo: HTTPS y paso al contenedor. |
| `../.github/workflows/deploy.yml` | GitHub | Build y subida de `dist/` en cada push a `main`. |

El dominio que aparece en los `.conf` es `colonblack.es`; si acaba siendo otro,
cámbialo ahí antes de empezar. `zovy.conf` no se toca en ningún paso y el proxy
solo se recarga, no se reinicia.

## Puesta en marcha (una vez)

`contabo` es el alias de SSH del VPS. Los comandos con `sudo` piden contraseña.

### 1. DNS

Registros A de `colonblack.es` y `www.colonblack.es` a la IP del VPS. Si el DNS
está en Cloudflare, en modo "solo DNS" (nube gris).

### 2. Carpeta y contenedor

En el VPS:

```sh
sudo mkdir -p /opt/colon-black/dist /opt/colon-black/proxy
sudo chown -R "$USER": /opt/colon-black
```

Desde el repositorio, en local:

```sh
npm run build
scp deploy/docker-compose.yml deploy/site.conf contabo:/opt/colon-black/
scp deploy/proxy/*.conf contabo:/opt/colon-black/proxy/
scp -r dist/. contabo:/opt/colon-black/dist/
ssh contabo 'cd /opt/colon-black && docker compose up -d'
```

### 3. Certificado y proxy

En el VPS. Primero el sitio provisional en el puerto 80:

```sh
sudo cp /opt/colon-black/proxy/colonblack-http.conf /opt/loyalty-prod/nginx/conf.d/colonblack.conf
docker exec nginx-proxy nginx -t && docker exec nginx-proxy nginx -s reload
```

Después el certificado (el contenedor `certbot` ya lo renovará solo):

```sh
docker exec certbot certbot certonly --webroot -w /var/www/certbot \
  -d colonblack.es -d www.colonblack.es
```

Y por último el sitio definitivo:

```sh
sudo cp /opt/colon-black/proxy/colonblack.conf /opt/loyalty-prod/nginx/conf.d/colonblack.conf
docker exec nginx-proxy nginx -t && docker exec nginx-proxy nginx -s reload
```

Si `nginx -t` da error **no se recarga nada** y todo sigue como estaba: borra el
archivo (`sudo rm /opt/loyalty-prod/nginx/conf.d/colonblack.conf`) y revisa.

### 4. Despliegue automático

Una clave SSH solo para esto, limitada en el servidor a escribir en la carpeta
del sitio. En local:

```sh
ssh-keygen -t ed25519 -N "" -C colon-black-deploy -f colonblack_deploy
```

En el VPS, añade a `~/.ssh/authorized_keys` una línea con el contenido de
`colonblack_deploy.pub` precedido de la restricción:

```
command="/usr/bin/rrsync -wo /opt/colon-black/dist",restrict ssh-ed25519 AAAA… colon-black-deploy
```

Y en el repositorio de GitHub (con `gh`, o en Settings → Secrets and variables):

```sh
gh secret set DEPLOY_HOST --body "<IP del VPS>"
gh secret set DEPLOY_USER --body "<usuario>"
gh secret set DEPLOY_PORT --body "<puerto SSH>"
gh secret set DEPLOY_SSH_KEY < colonblack_deploy
ssh-keyscan -p <puerto SSH> <IP del VPS> | gh secret set DEPLOY_KNOWN_HOSTS
gh variable set DEPLOY_ENABLED --body true
```

Borra después `colonblack_deploy` de tu equipo. Mientras la variable
`DEPLOY_ENABLED` no valga `true`, el workflow no hace nada.

## Día a día

- Cada push a `main` construye y sube `dist/`. También se puede lanzar a mano
  desde la pestaña Actions.
- A mano, sin GitHub: `npm run build` y `scp -r dist/. contabo:/opt/colon-black/dist/`.
- Los fotogramas del recorrido se cachean una hora en el navegador; el resto
  de archivos se revalidan en cada visita o llevan hash en el nombre.
- Cuando haya dominio definitivo, descomenta `site` en `astro.config.mjs`.
