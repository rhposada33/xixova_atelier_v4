# Añadir un edificio al visor

El registro visual está en `xixova/data/demo_buildings.json`. Declara el modelo GLB, su hash, el perfil visual, la cámara y el número de plantas. No contiene inventario ni datos comerciales.

Para añadir otro modelo:

1. Colocar el GLB en `xixova/maquette_web/public/building/` y registrar su SHA-256 y encuadre en `demo_buildings.json`.
2. Añadir una opción con ID único, nombre, plantas, modelos y perfil visual (`v2`, `standard` o `coastal`).
3. Declarar un entorno con su hash solo cuando el modelo costero lo requiera. Mantener `interiorEnabled: false` si no hay un interior ilustrativo válido.
4. Abrir `/demo?edificio=<id>` y revisar la cámara, la iluminación y la navegación en escritorio y móvil.

Sin el parámetro `edificio`, el visor abre el edificio predeterminado. El catálogo exportado conserva los modelos y metadatos visuales; no incluye disponibilidad, precios ni datos de unidades.

## Canto do Forte

Concepto arquitectónico ilustrativo inspirado en referencias visuales del usuario: una torre residencial con vestíbulo de doble altura, balcones curvos, jardines, piscina y pérgola en la cubierta. El modelo no es una oferta inmobiliaria ni una representación de un edificio existente.

- URL local: `/demo?edificio=canto-do-forte`.
- Fuente reproducible: `proyectos/canto_do_forte/build_canto_do_forte.py`. Ejecutar su contenido mediante Blender MCP; ajustar `ROOT` al mover el repositorio. Solo reconstruye su escena `CANTO_DO_FORTE` y conserva las otras escenas. El `.blend` local se guarda junto al script.
- Las texturas de piedra/madera, fronda, grupos tropicales y panorama se generaron con ImageGen para este concepto. Los interiores de fachada reutilizan `assets/promoven/window-atlas-optimized.jpg`, ya presente en el proyecto, junto con su normal de hormigón. No se descargaron modelos externos.
- GLB con geometría comprimida con Draco y texturas empacadas. El decodificador se empaqueta localmente con Three; no depende de un CDN.
- El perfil `coastal` conserva sus materiales, añade iluminación de acceso y un halo moderado a luminarias. El panorama es un fondo ilustrativo fijo y también aporta reflejos; no representa una ubicación geográfica exacta.
- El panorama externo tiene ruta y hash en el registro y se valida antes de exportar. Después de aprobar un nuevo GLB, actualizar su SHA-256 en el registro y repetir el preflight.

Para mantener la interacción ligera, la oclusión ambiental se calcula en reposo en desktop; al girar o acercar se suspende y vuelve al detenerse. En móvil se utiliza un límite de resolución menor y se omite ese pase.
