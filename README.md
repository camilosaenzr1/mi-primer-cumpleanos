# Mi primer cumpleaños

Invitación digital interactiva y responsiva con rollo fotográfico horizontal ordenado cronológicamente (de la foto más antigua a la más reciente).

## Cómo agregar o actualizar las fotografías

1. Copia tus fotografías (`.jpg`, `.jpeg`, `.png` o `.webp`) dentro de la carpeta `fotos/`.
2. Ejecuta:
   ```bash
   python actualizar_fotos.py
   ```
   Esto ordenará automáticamente las fotos de la más antigua a la más reciente según su fecha EXIF, las optimizará para cargar rápido en celular y actualizará `fotos/photos.json`.
3. Publica los cambios en GitHub:
   ```bash
   git add .
   git commit -m "Agregar fotos del primer año"
   git push
   ```
