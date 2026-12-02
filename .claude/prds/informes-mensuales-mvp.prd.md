# Efectuando — Informes mensuales con control de calidad (MVP demo)

## Problem
Las analistas de Efectuando arman cada informe mensual SG-SST en Word copiando el del mes anterior. En los dos últimos ciclos los informes llegaron a revisión el mismo día de la radicación, con observaciones repetidas (meses y fechas viejas, cifras distintas entre texto y gráficas, correcciones aplicadas en una parte y no en otra). Un informe que no se radica a tiempo puede hacer que el cliente aplace el pago hasta 45 días.

## Evidence
- Propuesta "Herramienta digital para la operación, la gestión comercial y el seguimiento gerencial" (30-sep-2026): observaciones repetidas en los dos últimos ciclos de revisión; informes llegando a revisión el día de radicación.
- Riesgo de cartera: aplazamiento de pago de hasta 45 días por informe no radicado (según la propuesta).
- Cantidad de observaciones por informe, horas de elaboración y días de retraso: **Assumption — needs validation via mapeo con Coordinación (2 semanas comprometidas en la propuesta)**.

## Users
- **Primary**: Analista SST que elabora el informe mensual de cada cliente; lo dispara el cierre de registro del día 20.
- **Secondary**: Coordinación (revisa el día 22) y Gerencia (aprueba el día 23).
- **Audiencia de esta demo**: Marcela (Gerencia), para ver avance real del proyecto aprobado.
- **Not for**: clientes finales de Efectuando (reciben el Word/PDF, no usan la app); consultores de campo (Módulo 1, fase posterior).

## Hypothesis
We believe **generar el informe desde los datos registrados en el mes y validarlo automáticamente antes de revisión** will **eliminar las observaciones repetidas y el retraso de radicación** for **analistas, Coordinación y Gerencia**.
We'll know we're right when **los informes del piloto se radican el día 24 y las observaciones repetidas por informe bajan frente a la línea base del mapeo**.

Para esta demo (hipótesis intermedia): Marcela reconoce el flujo registro → informe → validación → etapas como su proceso real y aprueba pasar al piloto con datos reales.

## Success Metrics
| Metric | Target | How measured |
|---|---|---|
| Informe generado desde datos del mes (demo) | 1 informe completo del cliente de ejemplo, en Word y PDF, sin edición manual de cifras | Demostración en vivo |
| Errores típicos detectados por el validador (demo) | 7 de 7 categorías prometidas (periodo, cifras, fechas, datos completos, contadores, formato, errores conocidos) detectan un error sembrado y bloquean el envío | Caso de demo con errores sembrados |
| Informes radicados el día 24 (piloto) | TBD — needs validation via línea base del mapeo | Historial de etapas en la app |
| Observaciones por informe en revisión (piloto) | TBD — needs validation via línea base del mapeo | Observaciones registradas en la revisión de Coordinación |
| Horas dejadas de gastar pasando informes en limpio (piloto) | TBD — needs validation via entrevista a analistas | Autorreporte antes/después |

## Scope
**MVP** — Para un cliente ficticio marcado como "datos de ejemplo": registrar las actividades SST del mes (capacitaciones, comités, inspecciones, entregas de EPP, ausentismo, pausas activas, tareas de alto riesgo, accidentes), calcular los indicadores mínimos de la Res. 0312/2019 (frecuencia, severidad, mortalidad, prevalencia, incidencia, ausentismo), generar el informe en Word y PDF con una plantilla intercambiable (portada, índice, secciones, tablas, gráficas, análisis), validar el informe y bloquear el envío ante errores críticos, convertir observaciones de revisión en reglas reutilizables, y mostrar las etapas del 20 al 24 con su estado. La base de datos ya contempla las entidades de los cuatro módulos (clientes, visitas, compromisos, tareas, informes, observaciones, roles) aunque solo el Módulo 4 tenga pantallas.

**Out of scope**
- Funcionamiento sin conexión — corresponde a la fase de bitácora de campo (Módulo 1).
- Microsoft 365 (ingreso con cuenta Microsoft, OneDrive/SharePoint, Outlook) — requiere acceso al tenant de Efectuando.
- Pantallas de los Módulos 1, 2 y 3 — fases 2 a 4 de la propuesta.
- Plantilla e indicadores reales de Efectuando — no hay informe real disponible todavía; se sustituyen al llegar.
- Datos reales de clientes o trabajadores — la demo usa solo datos ficticios (Ley 1581 de 2012).
- Proyectos anunciados a Marcela (prospección por zonas, videos con código, sección inspirada en SIAG) — sin alcance ni aprobación escrita.
- Avisos automáticos por correo al incumplir una etapa — se muestran en pantalla en la demo.

## Delivery Milestones
<!-- Status: pending | in-progress | complete -->

| # | Milestone | Outcome | Status | Plan |
|---|---|---|---|---|
| 1 | Demo del informe mensual | Marcela ve un informe del cliente de ejemplo generado desde sus datos, el validador bloqueando errores sembrados y las etapas 20–24 | pending | — |
| 2 | Plantilla y reglas reales | El informe generado se parece al que Efectuando radica hoy y el validador incluye las observaciones reales de Coordinación | pending | — |
| 3 | Piloto de informes | Dos clientes reales durante dos ciclos de informe, con usuarios y roles | pending | — |
| 4 | Bitácora de campo sin conexión | Las visitas alimentan el informe del mes | pending | — |
| 5 | Tableros de gerencia | Tareas, informes y cumplimiento de asesoras inhouse en tiempo real | pending | — |
| 6 | Gestión comercial | Base de clientes con estados, agenda y formulario web | pending | — |

## Open Questions
- [ ] ¿Cuándo llega un informe mensual real ya radicado (Word) de uno de los clientes piloto?
- [ ] ¿Cuáles son las observaciones repetidas de Coordinación, textualmente?
- [ ] ¿Qué indicadores calcula hoy Efectuando además de los mínimos de la Res. 0312/2019 (p. ej. días sin accidentes, cobertura de capacitación, cumplimiento del plan de trabajo)?
- [ ] ¿Un informe por cliente o por cliente y sede?
- [ ] ¿Quiénes son los dos clientes del piloto?
- [ ] ¿Dónde se hospeda la app y quién administra el tenant de Microsoft 365?

## Risks
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| La plantilla de ejemplo difiere mucho del informe real | High | Medium | Plantilla intercambiable; la estructura de datos se separa del formato de entrega |
| La demo se percibe como producto terminado | Medium | High | Marcar "datos de ejemplo" y mostrar explícitamente la hoja de ruta (hitos 2–6) |
| Los indicadores reales usan fórmulas o fuentes distintas | Medium | Medium | Validar fórmulas en el hito 2 con Coordinación |
| Dos días no alcanzan para todo el MVP | Medium | High | Priorizar: generación del informe y validador primero; etapas 20–24 al final |
| Uso accidental de datos personales reales | Low | High | Solo datos ficticios hasta definir roles y permisos (Ley 1581) |

---
*Status: DRAFT — requirements only. Implementation planning pending via /plan.*
