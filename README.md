# Spark QC · Comentarios Estandarizados

> Desarrollado por **Jesus Faustino Hernandez Conde** · GitHub: [@jesusfhdzcnd-ML](https://github.com/jesusfhdzcnd-ML) · Repositorio: [spark-qc-comments-extension](https://github.com/jesusfhdzcnd-ML/spark-qc-comments-extension)

Extensión Manifest V3 (Chrome y Edge) diseñada para evaluadores **QC** de **Project Spark** en `https://cosmo.deccanexperts.ai/*`.

## Qué incluye

1. **Reasignar (SS)** — Para errores en screenshots (en español, sin timestamp visible, pop-ups bloqueando producto o vendedor, menús sin desplegar, advertencias del producto faltantes, Google Lens sin página completa, borrosos o capturas faltantes/de más). Recuerda que pop-ups pequeños fuera de título/imagen/descripción/PDP/vendedor son aceptables y 1 SS de resultados de búsqueda es suficiente.
2. **Rechazar** — Para errores en rúbricas, formato de comentarios (Puntos 5–7 y Sección 3 V3), Notes (`N/A`, `Comp 404`, `WM 404`, keywords con `|`), Reason Code (`Blank` vs `Item Not Available` vs `Variant Available`), Competitor Listing Checks (`Availability`, `Price point`, `Brand check`, `Seller / publisher`), URL directa, estrategia de búsqueda (marca + título original; keywords en español válidas), dimensiones (`Product` vs `Assembled`), surtidos/tallas y prioridad de atributos. Soporta formato en párrafo o viñetas y pegado directo en `QC comments`.
3. **Aprobar** — Checklist de 6 puntos antes de aprobar y plantillas rápidas en inglés.
4. **Corregir Campos** — Generador estricto para editar directamente `Match type comments`, `Notes` y `Explanation / supporting comments` en `Annotated answers`:
   - **Punto 5 (Exact Match):** `"Product and its attributes are matching"` / `N/A` (sin texto extra).
   - **Punto 6 (Competitor 404):** `"Competitor 404 error"` / `Comp 404`.
   - **Punto 7 (Walmart 404):** `"Walmart 404 error"` / `WM 404`.
   - **Sección 3 V3:** formato `WM:` / `OC:` en 1 línea o multilínea.
5. **Auditor en vivo (`🔍 Auditar tarea`)** — Lee el formulario actual de Cosmo (`Match type`, `Competitor URL`, `Match type comments`, `Notes`, `Search keyword`, `Availability`, `Price point availability`, `Brand check`, `Seller / publisher`, `Reason code tags` y conteo de capturas) y detecta incumplimientos con botones `+ Agregar` para armar el comentario QC en segundos.

## Instalación en Chrome / Edge

1. Clona o descarga este repositorio (`git clone https://github.com/jesusfhdzcnd-ML/spark-qc-comments-extension.git`).
2. Abre `chrome://extensions` (o `edge://extensions`).
3. Activa **Modo de desarrollador** (*Developer mode*).
4. Haz clic en **Cargar descomprimida** (*Load unpacked*).
5. Selecciona la carpeta del repositorio (`spark-qc-comments-extension`).

## Atajos de teclado

- **`Alt+Shift+Q`**: Abrir o cerrar el panel flotante Spark QC.
- **`Ctrl+Enter`**: Pegar el comentario generado directamente en `QC comments` (o en `Match type comments` si estás en la pestaña *Corregir Campos*).
- **`Esc`**: Cerrar el panel flotante.

## Pruebas automatizadas

```bash
node --test tests/qc-extension.test.mjs
```

---

## Autor

**Jesus Faustino Hernandez Conde**  
GitHub: [https://github.com/jesusfhdzcnd-ML](https://github.com/jesusfhdzcnd-ML)
