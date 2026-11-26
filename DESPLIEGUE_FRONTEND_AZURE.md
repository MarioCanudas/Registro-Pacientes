# Actualizar y desplegar el frontend en Azure

Esta guía actualiza el frontend React/Vite y lo publica en la misma Web App de App Service que ya sirve FastAPI:

- Web App: `api-macz-registro-pacientes`
- Grupo de recursos: `rg-macz-proyecto-pacientes`
- Dominio: `https://api-macz-registro-pacientes.azurewebsites.net`
- Frontend: `/`
- API: `/api/v1`
- Documentación: `/docs`
- Healthcheck: `/health`

FastAPI sirve los archivos de `front/dist` cuando ese directorio se incluye en el paquete. El frontend debe compilarse con `VITE_API_URL` apuntando al mismo dominio; al compartir origen, no se necesita agregar un origen CORS para el frontend.

> **Datos clínicos:** las rutas del API no implementan autenticación de usuarios. No uses expedientes reales ni expongas datos clínicos hasta proteger el acceso al API.

## 1. Actualizar la rama antes de integrar

Ejecuta estos comandos desde el repositorio:

```zsh
git fetch origin
git status --short --branch
git branch --all --verbose
```

Antes de fusionar, conserva cualquier trabajo local: el árbol debe estar limpio o los cambios deben estar guardados en una rama/commit propio. No descartes cambios para limpiar el árbol.

Actualiza `main` y fusiona la rama remota que contiene los cambios del frontend:

```zsh
git switch main
git pull --ff-only origin main
git merge origin/<rama-frontend>
```

Reemplaza `<rama-frontend>` por el nombre real de la rama. Si Git informa conflictos, resuélvelos antes de continuar. No despliegues hasta que las pruebas y el build pasen.

## 2. Validar y compilar

Desde la raíz del proyecto:

```zsh
uv run pytest -v

# Solo si faltan las dependencias de Node:
npm --prefix front ci

VITE_API_URL="https://api-macz-registro-pacientes.azurewebsites.net" \
  npm --prefix front run build

test -s front/dist/index.html
```

`VITE_API_URL` se incorpora al JavaScript durante el build; no pongas secretos en variables `VITE_*`. No incluyas `.env` en el ZIP.

## 3. Confirmar la suscripción y la Web App

```zsh
az login --tenant "2b83ac9e-2448-45df-9319-48d86236a5ea" --use-device-code
az account set --subscription "a2153dd4-5461-4453-b0d3-4fe0965243f0"

az webapp show \
  --resource-group rg-macz-proyecto-pacientes \
  --name api-macz-registro-pacientes \
  --query '{name:name,state:state,host:defaultHostName,location:location}' \
  -o table
```

Completa el acceso en el navegador y espera a que `az login` termine antes de ejecutar los comandos siguientes.

## 4. Crear un ZIP nuevo

Empaqueta el código del API junto con el build del frontend. Este comando toma el árbol de trabajo actual, incluido `front/dist`; no uses `git archive HEAD` para este despliegue porque omitiría archivos generados/ignorados.

```zsh
ZIP_PATH="/tmp/registro-pacientes-appservice-$(date +%Y%m%d%H%M%S).zip"

zip -r "$ZIP_PATH" \
  app \
  front/dist \
  requirements.txt \
  pyproject.toml \
  uv.lock \
  -x '*/__pycache__/*' '*.pyc'
```

## 5. Desplegar el ZIP

El despliegue es síncrono: espera a que Azure informe que el sitio inició correctamente.

```zsh
az webapp deploy \
  --resource-group rg-macz-proyecto-pacientes \
  --name api-macz-registro-pacientes \
  --src-path "$ZIP_PATH" \
  --type zip
```

No agregues `--async true` si quieres que la CLI espere el resultado final.

## 6. Verificar el despliegue

```zsh
curl -sS -o /dev/null -w 'Frontend: HTTP %{http_code}\n' \
  https://api-macz-registro-pacientes.azurewebsites.net/

curl -sS -o /dev/null -w 'Swagger: HTTP %{http_code}\n' \
  https://api-macz-registro-pacientes.azurewebsites.net/docs

curl -sS -w '\nHealth: HTTP %{http_code}\n' \
  https://api-macz-registro-pacientes.azurewebsites.net/health
```

La raíz y `/docs` deben responder `200`; `/health` debe responder `200` e indicar que la conexión a MongoDB está disponible.

## Referencias

- [README del proyecto](./README.md)
- [Guía oficial de Azure App Service ZIP deploy](https://learn.microsoft.com/azure/app-service/deploy-zip)
- [Documentación de `az webapp deploy`](https://learn.microsoft.com/cli/azure/webapp#az-webapp-deploy)
