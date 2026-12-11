# CLAUDE.md

Las instrucciones son las mismas para todos los agentes y viven en
`AGENTS.md`. El contexto del proyecto (decisiones, líneas, hoja de ruta) está
en `CONTEXT.md`. Ambos se importan aquí:

@AGENTS.md
@CONTEXT.md

## Específico de Claude Code

- Vista previa: `.claude/launch.json` define el servidor `cartilla`
  (`python -m http.server 8080 --directory public`). Úsalo con la vista
  previa del navegador en vez de lanzarlo por Bash.
- Para probar en móvil, emula 375 × 812 y vuelve a escritorio al terminar.
  Si el navegador guarda CSS viejo, fuerza la recarga (`styles.css?v=...`).
- Al editar documentación, mantén `AGENTS.md` como fuente única de las
  reglas. No dupliques reglas en este archivo.
