# Gatekeeper Benchmark Report

Generated: 2026-12-05T21:57:14.477Z

- Repository: `C:\Users\magno\OneDrive\Desktop\Игра\Smogport\walkcheck`
- Git commit: `0b72654b0bdcbae2ae61452a8a864fe440d4f5bb`
- Node: `v22.14.0`; CPU: Intel(R) Core(TM) i5-8250U CPU @ 1.60GHz; RAM: 8,072 MB
- Profile: `smogport-slot-50x50`
- Memory guard on this host: headroom `128` MB, working-set multiplier `1.5` (defaults remain 384 MB / 3x; this only lowers the host-safety margin for the benchmark).
- Files: **78** (Group A: 38, Group B: 33, clean controls: 5, edge cases: 2)
- Reports: `benchmark_summary.csv`, `benchmark_raw.json`

## Раздел 1. Аудит здоровья самого Gatekeeper (QA инструмента)

Прогнано файлов: **78** (бенчмарк A/B: 71; clean controls: 5; edge cases: 2). Процессных крашей/таймаутов: **0**. Стабильность A/B (файл обработан, включая корректный L0-отказ): **100%**.

| Показатель | A/B | Clean controls | Все |
|---|---:|---:|---:|
| Всего файлов | 71 | 5 | 78 |
| OK (разбор дошёл до L1–L4) | 62 | 5 | 67 |
| ERROR (чистый L0-отказ, процесс жив) | 9 | 0 | 11 |
| CRASH | 0 | 0 | 0 |
| TIMEOUT | 0 | 0 | 0 |
| Стабильность процесса | 100% | 100% | 100% |

**PASS controls:** 5/5 чистых эталонов вернули `PASS` и exit 0; это отдельная группа с профилями `prop-asset`, `indie-interior` и `smogport-street-slot-50x50`, а не смесь с A/B.

| Control | Profile | Verdict | Exit |
|---|---|---|---:|
| 01_prop-box.glb | `prop-asset` | **PASS** | 0 |
| 02_room-clear-door.glb | `indie-interior` | **PASS** | 0 |
| 04_street-clear.glb | `smogport-street-slot-50x50` | **PASS** | 0 |
| 05_textured_tiled_room.glb | `indie-interior` | **PASS** | 0 |
| 06_textured_tiled_prop.glb | `prop-asset` | **PASS** | 0 |

**CLI extras proof:** SARIF 2.1.0 (1 results); SVG map 22825 bytes; safe fix actions ["ground-align:-2m"] → PASS; diff {"fixed":1,"remaining":0,"regressions":0}.

**Agent repair loop:** 5/5 controlled GLB defects went REJECT → PASS in 1–2 remediation iterations (ground shift, negative scale, missing SPAWN_/ZONE_, 4K texture, 200k-triangle extra node). This is a real file-mutating loop, not a unit mock.

| Defect fixture | Initial | Final | Iterations |
|---|---|---|---:|
| 01_ground_shift | REJECT | **PASS** | 1 |
| 02_negative_scale | REJECT | **PASS** | 1 |
| 03_missing_tags | REJECT | **PASS** | 1 |
| 04_big_texture | REJECT | **PASS** | 2 |
| 05_triangle_budget | REJECT | **PASS** | 2 |

### Найденные баги, падения и странности

- **Утечка walkableMesh в agent JSON:** не обнаружена (проверено 78 отчётов).
- **stdout при --json:** 6/6 запусков — ровно один JSON-документ; лишний текст: 0.
- **Exit codes:** 0/1/2/strict verified live.
- **targets:** 368/600 actionable findings имеют targets (61.3%); L1: 147/147; L3 single-sided: 13/13.
- **L2_DETACHED_CLUSTERS targets:** 2/2 finding(s) с targets.
- **Структурированная починка:** 466/600 actionable findings содержат объект `remediation` (action + target nodes/position/limit).
- **Почему у части L4 targets пустые:** `L4_REQUIRED_NODES_MISSING` и `L4_WALKABLE_AREA_LOW` умышленно не обвиняют случайный меш; вместо этого `remediation.suggestedPosition` / `position` указывает, где создать маркер или добавить площадь. `L2_BOUNDS_*` не имеет node-target, но имеет `remediation.fix_bounds` с осью и текущим/допустимым значением. `L1_ORPHAN_RESOURCE` теперь перечисляет mesh/material/texture names.
- **Доказательство независимости L0:** `destroyed_cars.glb` — внешний gltf-validator **pass** (0 errors), но Gatekeeper даёт `L0_TEXTURE_BYTES_LIMIT` (42.5 MB texture > 32 MB safety limit); `city.glb` — внешний validator **64 errors**, Gatekeeper тоже L0. Это не копия вердикта и не hardcoded fallback.
- **Исправлено: L1 targets.** `L1_TRIANGLE_BUDGET` — 23/23 с `nodeNames`; `L1_VRAM_BUDGET` — 27/27; `L1_DRAW_CALL_BUDGET` — 15/15; `L1_TEXTURE_SIZE` — 19/19. Неправильный тип targets: **0**.
- **Исправлено: severity и пороги.** `L3_SINGLE_SIDED_WALLS` с существенной площадью, `L4_REQUIRED_NODES_MISSING`, `L3/L4_GRID_LIMIT` теперь `ERROR`; добавлены `minWalkableAreaM2` (12 м² для слота 50×50) и минимальный габарит 4 м; VRAM считается в режиме `compressed-engine` (4:1), а не только сырой RGBA8.
- **Исправлено: UV false positives.** `L1_UV_OUT_OF_RANGE` срабатывает только при `CLAMP_TO_EDGE`; UV > 1 с `REPEAT` больше не считается ошибкой. В финальном прогоне — **0** срабатываний; два текстурных REPEAT-эталона (`05_textured_tiled_room`, `06_textured_tiled_prop`) прошли PASS.
- **Исправлено: doubleSided area.** `L1_DOUBLE_SIDED_LARGE` считает мировую площадь в м², а не локальные треугольники; 25-см модели больше не попадают в правило.
- **Исправлено: спам.** Повторяющиеся ошибки `gltf-validator` группируются по коду/сообщению; `L3_FLOOR_EDGE` агрегируется по поверхности и 10-метровым зонам, максимум 5 групп. `city (1).glb` сократился с 181k до 126k raw-токенов, `abandoned_warehouse` — с 73k до 33k.
- **Остаточный риск L3:** дыры всё ещё ищутся геометрически по горизонтальным слоям. Верхние полки/потолки могут попасть в отчёт; теперь targets указывают на меши кромки, а `minWalkableAreaM2` отсекает крошечные «крыши». Для полной семантики этажей нужен отдельный слой/этажный тег — это следующий шаг, не скрытый баг.
- **Граница agent loop:** 5/5 controlled GLB-дефектов исправлены до PASS, но это не 5 произвольных production-сцен. Цикл доказан на контролируемых дефектах; для реальных загрузок всё ещё нужен прогон на 5–10 живых сценах.
- **0% connected navmesh при ненулевом navmesh:** не обнаружено.
- **Битые входы:** 00_empty_0byte.glb → ERROR/REJECT, exit 1; 01_malformed_text.glb → ERROR/REJECT, exit 1. Все обработаны как L0-отказ; batch продолжился.
- **Исправлено: точные L0-коды.** 0-byte и текстовый `.glb` теперь дают `L0_GLB_INVALID_HEADER` с измеренной длиной (0 / 22 bytes) и явным сообщением, а не общий `L0_RESOURCE_PREFLIGHT`. Для больших текстур — `L0_TEXTURE_BYTES_LIMIT` с фактическим размером (42,513,789 bytes у `destroyed_cars.glb`).
- **Отрицательная экономия токенов:** на 4 крошечных L0-отказах compact JSON оказался больше полного (destroyed_cars.glb: 325 vs 312; sellers_mansion.glb: 326 vs 313; vandalized_car.glb: 325 vs 312; livingroom_furniture_set_-_ai_slop.glb: 365 vs 352). Причина — поля totalFindings/findingsTruncated и отсутствие геометрии, которую можно вырезать.
- **Тяжёлые/битые файлы:** парсер и L4 не упали ни на одном файле; тяжёлые сцены либо доходили до L4, либо корректно останавливались на L0.
- **Cold start:** `node dist/cli.js profiles --json` — **360 ms**, `--help` — **153 ms**; тяжёлые `three/navcat/gltf-validator` импортируются лениво внутри `check`. `npx` добавляет overhead npm: profiles 5.891 s, check 18.172 s.
- **`npx gatekeeper`:** JSON валиден, имена профилей теперь ASCII (`50 x 50`, без `×`), поэтому CP866-мойибак в PowerShell-редиректе больше не воспроизводится. Цена `npx` — только npm-старт: 5.891 s против 360 ms у прямого `node dist/cli.js`. Для бенчмарка использовался прямой Node-запуск.

### Экономия контекста для AI-агентов

| Срез | Полный JSON, медиана | Agent `--json`, медиана | Экономия | Полный JSON, max | Agent, max |
|---|---:|---:|---:|---:|---:|
| Все A/B файлы | 3,595 | 3,195 | 11.1% | 335,110 | 5,850 |
| OK (дошли до L1–L4) | 4,172 | 3,407 | 18.3% | 335,110 | 5,850 |
| Scene-like (без выбросов) | 15,768 | 4,437 | 71.9% | 335,110 | 5,850 |

Средние значения: все A/B — 21,455 → 3,042 токенов (85.8%); OK — 24,508 → 3,433 (86%).

Живой пример из QA: `pack_-_low_poly_-_15_building.glb` — полный JSON **335,110** токенов против **3,615** у agent JSON, экономия **98.9%**.

Медианное время проверки: **6,271 ms**, максимум **33,876 ms** (A/B, agent-прогон).

### Контракт CLI: живые проверки

| Проверка | Результат |
|---|---|
| profiles --json (node) | valid JSON, 5 profiles, exit 0, 360 ms |
| profiles --json (npx) | valid JSON, 5 profiles, exit 0, 5891 ms |
| stdout purity | 6/6 runs returned exactly one JSON document; extra text: 0 |
| project config | layers L0–L2 → PASS; waiver → PASS (waived 1); rule:error → REJECT |
| walkableMesh in compact JSON | removed from top level and agentResults |
| walkableMesh in full report | present (top level), as expected for report.html |
| exit codes | 0 PASS / 1 REJECT / 2 missing file / 1 strict WARN — all correct |
| targets | 368/600 actionable findings have targets across 78 saved reports; wrong-type L1_TRIANGLE_BUDGET texture targets: 0 |
| remediation | 466/600 actionable findings include a structured remediation object |
| independent glTF-Validator | 65 A/B scenes pass gltf-validator but Gatekeeper rejects; 0 inverse cases; 5/5 clean controls PASS |
| edge cases | 00_empty_0byte.glb: exit 1, REJECT, L0_GLB_INVALID_HEADER; 01_malformed_text.glb: exit 1, REJECT, L0_GLB_INVALID_HEADER |
| batch continuation | edge cases ran first; Group A/B rows followed |

## Раздел 2. Сводная аналитика: Группа A vs Группа B

> Контекст: профиль `smogport-slot-50x50` — это игровой слот 50 × 50 м с бюджетами 150k треугольников, 80 draw calls, 48 MB VRAM и 2048 px textures. Городские карты, наборы зданий и машины из обеих папок проверяются тем же профилем, но по определению выходят за его bounds. Поэтому 0% PASS в A и B — это не только качество ассетов, но и несовпадение формата; Sanity Check в Разделе 3 отделяет такие выбросы.
>
> `Group B` — это имя вашей папки, а не доказательство, что каждый файл сгенерирован ИИ. В исходной папке остаются Sketchfab-подобные модели и дубликаты (`sample.glb` / `sample (1).glb`); они не удалялись, чтобы не менять входные данные. Отдельная группа `Clean control` ниже доказывает PASS на пяти эталонных фикстурах, включая две текстурированные с REPEAT-тайлингом (`05_textured_tiled_room`, `06_textured_tiled_prop`).

| Метрика | Group A (подготовленные) | Group B (AI slop) |
|---|---:|---:|
| Всего сцен | 38 | 33 |
| Прошли стандартный glTF-Validator | 34 (89.5%) | 31 (93.9%) |
| Прошли Gatekeeper без ERROR (PASS/WARN) | 0 (0%) | 0 (0%) |
| REJECT | 38 (100%) | 33 (100%) |
| ERROR на L0 (не дошли до метрик) | 7 (18.4%) | 2 (6.1%) |
| Медиана Triangles | 59,920 | 63,960 |
| Максимум Triangles | 2,500,000 | 3,543,337 |
| Медиана Draw Calls | 45 | 14 |
| Максимум Draw Calls | 1,357 | 512 |
| Медиана VRAM, MB | 47.6 | 17.3 |
| Максимум VRAM, MB | 574.2 | 169.6 |
| Медиана Connected Navmesh, % | 20.6 | 19.6 |
| Максимум Connected Navmesh, % | 100 | 100 |
| Медиана времени, ms | 6,448 | 5,464 |
| Максимум времени, ms | 33,876 | 33,852 |

Медианы и максимумы метрик считаются только по сценам, где Gatekeeper дошёл до L1–L4 (31 из 38 в A, 31 из 33 в B). L0-отказы не подменяются нулями.

VRAM в этой версии — `compressed-engine` (4:1), то есть ближе к Godot/Unity/BPTC, а не сырой RGBA8 WebGL. Raw RGBA8 остаётся в `textureVramRawMB` и в breakdown, поэтому обе оценки можно сравнивать.

### Рейтинг причин провала (доля сцен группы, где встретилось правило)

| Причина | Group A | Group B | Δ (B − A) |
|---|---:|---:|---:|
| glTF Validator fatal | 4 (10.5%) | 2 (6.1%) | -4.4 pp |
| L0 safety / preflight | 3 (7.9%) | 0 (0%) | -7.9 pp |
| VRAM > budget | 15 (39.5%) | 12 (36.4%) | -3.1 pp |
| Draw calls > budget | 12 (31.6%) | 3 (9.1%) | -22.5 pp |
| Triangles > budget | 11 (28.9%) | 12 (36.4%) | 7.5 pp |
| Texture > 2048 px | 11 (28.9%) | 8 (24.2%) | -4.7 pp |
| Bounds / scale | 19 (50%) | 20 (60.6%) | 10.6 pp |
| Negative scale | 2 (5.3%) | 0 (0%) | -5.3 pp |
| Invalid / degenerate geometry | 0 (0%) | 6 (18.2%) | 18.2 pp |
| Orphan resources | 0 (0%) | 3 (9.1%) | 9.1 pp |
| UV / material traps | 27 (71.1%) | 9 (27.3%) | -43.8 pp |
| NPOT / texel density | 3 (7.9%) | 13 (39.4%) | 31.5 pp |
| Godot suffix budget | 0 (0%) | 0 (0%) | 0 pp |
| Detached clusters | 2 (5.3%) | 0 (0%) | -5.3 pp |
| Single-sided walls | 5 (13.2%) | 8 (24.2%) | 11 pp |
| Floor holes | 3 (7.9%) | 4 (12.1%) | 4.2 pp |
| Floor edges | 13 (34.2%) | 13 (39.4%) | 5.2 pp |
| Walkability / L4 | 31 (81.6%) | 31 (93.9%) | 12.3 pp |

### Главные выводы

- Стандартный glTF-Validator пропускает **89.5%** Group A и **93.9%** Group B, а Gatekeeper — **0%** и **0%** соответственно.
- Разрыв «формально валидный glTF → игровой REJECT»: **34** сцен в A и **31** в B.
- Медиана треугольников: A **59,920**, B **63,960**; медиана draw calls: A **45**, B **14**.
- Медиана VRAM: A **47.6 MB**, B **17.3 MB**.
- Если убрать универсальный L4, в A лидируют **UV / material traps** (71.1%) и **Bounds / scale** (50%); в B — **Bounds / scale** (60.6%) и **NPOT / texel density** (39.4%).

## Раздел 3. Проверка качества выборки (Sanity Check)

Критерии выброса: пустая сцена/нет метрик, одиночный проп < 1 м, малые габариты < 4 м, `SCALE_ANOMALY_ERROR`, «взорванный» масштаб > 500 м, плоский 2.5D-рельеф (Y < 2 м при X/Z > 10 м), крошечный navmesh < 1 м², нет navmesh, либо сработал safety/preflight-лимит Gatekeeper.

Выбросов: **43** из 71 (edge cases не входят).

| Файл | Группа | Флаг | Triangles | Габарит, м | Connected % |
|---|---|---|---:|---:|---:|
| 2024_porsche_992_gt3_r.glb | Group A | SMALL_PROP_LT_1M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 489,304 | 0.1 | 0 |
| apocalyptic_city.glb | Group A | EXPLODED_SCALE_GT_500M;NO_NAVMESH | 23,115 | 7,508.5 | 0 |
| asia_building.glb | Group A | NO_NAVMESH | 14,336 | 175.1 | 0 |
| bench_-__street_furniture.glb | Group A | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 5,220 | 1.9 | 0 |
| building_test_phantom_4_pro_-_20mp_cam.glb | Group A | SMALL_PROP_LT_1M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 1,000,000 | 0.3 | 0 |
| building.glb | Group A | NO_METRICS | — | — | — |
| car_scene.glb | Group A | NO_NAVMESH | 56,422 | 458.2 | 0 |
| ccity_building_set_1.glb | Group A | EXPLODED_SCALE_GT_500M;NO_NAVMESH | 31,050 | 55,800 | 0 |
| city-_shanghai-sandboxie.glb | Group A | SMALL_BOUNDS_LT_4M;SCALE_ANOMALY_ERROR | 417,252 | 2.4 | 100 |
| city.glb | Group A | NO_METRICS | — | — | — |
| destroyed_car_07_raw_scan.glb | Group A | NO_NAVMESH | 2,500,000 | 15.6 | 0 |
| destroyed_cars.glb | Group A | NO_METRICS;GATEKEEPER_INPUT_LIMIT | — | — | — |
| free_london_skyscraper.glb | Group A | NO_METRICS | — | — | — |
| low-poly_city_buildings.glb | Group A | TINY_NAVMESH_LT_1M2 | 7,150 | 5.7 | 78.4 |
| lowpoly_city_street_pack_buildings_stylized.glb | Group A | NO_METRICS | — | — | — |
| modern_apartment_interior.glb | Group A | EXPLODED_SCALE_GT_500M;NO_NAVMESH | 59,920 | 7,349.1 | 0 |
| persian_city.glb | Group A | EXPLODED_SCALE_GT_500M;NO_NAVMESH | 736,772 | 6,797.4 | 0 |
| postwar_city_-_exterior_scene.glb | Group A | NO_NAVMESH | 166,600 | 168.1 | 0 |
| san_francisco_city.glb | Group A | EXPLODED_SCALE_GT_500M;NO_NAVMESH | 92,578 | 5,282.5 | 0 |
| sellers_mansion.glb | Group A | NO_METRICS;GATEKEEPER_INPUT_LIMIT | — | — | — |
| tavern_furniture.glb | Group A | TINY_NAVMESH_LT_1M2 | 2,700 | 9.2 | 52 |
| vandalized_car.glb | Group A | NO_METRICS;GATEKEEPER_INPUT_LIMIT | — | — | — |
| warehouse_building.glb | Group A | EXPLODED_SCALE_GT_500M;NO_NAVMESH | 89,406 | 559.2 | 0 |
| algkai.glb | Group B | NO_NAVMESH | 14,156 | 200 | 0 |
| antique_french_wooden_dresser.glb | Group B | SMALL_PROP_LT_1M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 1,957,884 | 1 | 0 |
| cartoon_building_7.glb | Group B | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 661,999 | 1.9 | 0 |
| city_ruins_1.glb | Group B | SMALL_PROP_LT_1M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 4,000 | 0.3 | 0 |
| city.glb | Group B | NO_METRICS | — | — | — |
| dalle3xtripo3d_stalker_furniture_benchmark.glb | Group B | SMALL_PROP_LT_1M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 350,272 | 0.9 | 0 |
| destroyed_x_building_3.glb | Group B | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 1,000,086 | 1 | 0 |
| digimon_adv_02_steel_city.glb | Group B | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 2,970,486 | 1.9 | 0 |
| futuristic_x_building-i.glb | Group B | SMALL_BOUNDS_LT_4M;TINY_NAVMESH_LT_1M2;SCALE_ANOMALY_ERROR | 101,734 | 1.8 | 100 |
| humber_armoured_car1941-1960s.glb | Group B | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 3,543,337 | 1.9 | 0 |
| livingroom_furniture_set_-_ai_slop.glb | Group B | NO_METRICS | — | — | — |
| low_poly_classical_new_york_city_homes.glb | Group B | NO_NAVMESH | 8,146 | 187.8 | 0 |
| old_soviet_apartment_building.glb | Group B | SMALL_BOUNDS_LT_4M;TINY_NAVMESH_LT_1M2;SCALE_ANOMALY_ERROR | 22,027 | 2 | 100 |
| old_urban_motel_building.glb | Group B | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 36,816 | 1.2 | 0 |
| sample (1).glb | Group B | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 33,987 | 1 | 0 |
| sample.glb | Group B | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 33,987 | 1 | 0 |
| white_mesh.glb | Group B | SMALL_BOUNDS_LT_4M;TINY_NAVMESH_LT_1M2;SCALE_ANOMALY_ERROR | 789,246 | 2 | 100 |
| x-city-part--13-.glb | Group B | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 937,243 | 1 | 0 |
| x-city-part--6-.glb | Group B | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 1,904,292 | 1 | 0 |
| x-city-part--7-.glb | Group B | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR | 1,959,681 | 1.3 | 0 |

| Статистика | Все с метриками | Без выбросов |
|---|---:|---:|
| Сцен с метриками | 62 | 28 |
| glTF-Validator pass | 65 (91.5%) | 28 (100%) |
| Gatekeeper PASS/WARN | 0 (0%) | 0 (0%) |
| Медиана Triangles | 62,398 | 51,992 |
| Медиана Draw Calls | 23 | 39 |
| Медиана VRAM, MB | 40.9 | 15.2 |
| Медиана Connected % | 20.1 | 59.9 |
| Медиана времени, ms | 6,271 | 8,541 |

### Дубликаты и загрязнение исходной выборки

- Метрически идентичные файлы: sample (1).glb / sample.glb. Оставлены в исходной папке; считать их независимыми доказательствами нельзя.
- Group B — исходная папка пользователя. В ней остаются Sketchfab-подобные и ручные модели; отчёт не выдаёт их за AI-генерации.

### Что именно выпало из «честной» комнатной статистики

- NO_NAVMESH: 28
- SCALE_ANOMALY_ERROR: 20
- SMALL_BOUNDS_LT_4M: 15
- NO_METRICS: 9
- EXPLODED_SCALE_GT_500M: 6
- SMALL_PROP_LT_1M: 5
- TINY_NAVMESH_LT_1M2: 5
- GATEKEEPER_INPUT_LIMIT: 3

## Раздел 4. Топ-5 самых зрелищных кейсов для постов в X

Отбор: внешний glTF-Validator без ERROR + Gatekeeper REJECT + максимум игровых ошибок (L4, дыры, односторонние стены, бюджет).

Для X-Ray PNG/WebM: batch шёл с `--no-html`, поэтому HTML не сохранялся. Сгенерируйте его для выбранного файла командой `node dist/cli.js check "<путь>" --profile smogport-slot-50x50 --out benchmark_results/_xray/<имя>`; координаты ниже — это мировые позиции для наведения камеры.

### 1. free_sci-fi_flying_car_cyberpunk_edition.glb (Group B)

- Verdict: **REJECT**, exit 1; glTF-Validator: **pass**.
- Triangles **444,173**, draw calls **75**, VRAM **56.1 MB**, connected navmesh **45.3%**, размер **64.3 m**.
- Время проверки: **25,528 ms**; файл **14.14 MB**.
- Почему смотреть: score 194; ошибки: L3_FLOOR_HOLE;L4_REQUIRED_NODES_MISSING;L1_TRIANGLE_BUDGET;L1_VRAM_BUDGET;L2_BOUNDS_Z;L4_BOTTLENECK.

| Rule | Measured | Position | Target | Message |
|---|---:|---|---|---|
| L4_REQUIRED_NODES_MISSING | 0 | [-2.44, 4.02, -30.49] | — | The scene has 0 node(s) with prefix SPAWN_; the profile requires at least 1. |
| L4_REQUIRED_NODES_MISSING | 0 | [-2.44, 4.02, -30.49] | — | The scene has 0 node(s) with prefix ZONE_; the profile requires at least 1. |
| L1_TRIANGLE_BUDGET | 444173 | — | Object_27 | Triangle count exceeds the profile budget. |
| L1_VRAM_BUDGET | 56.0641 | — | Object_27 / Texture 1 [texture 0] 2048x2048 21.28 MiB | Estimated runtime VRAM exceeds the profile budget. |
| L2_BOUNDS_Z | 64.3275 | — | — | The asset dimensions exceed the profile bounds. |
| L3_FLOOR_HOLE | 0.1 | [5.34, 7.99, -22.27] | Object_27 | A support gap was found inside a horizontal walkable surface. |

### 2. model (1).glb (Group B)

- Verdict: **REJECT**, exit 1; glTF-Validator: **pass**.
- Triangles **5,668**, draw calls **7**, VRAM **4.8 MB**, connected navmesh **71.8%**, размер **12.3 m**.
- Время проверки: **3,851 ms**; файл **5.66 MB**.
- Почему смотреть: score 175; ошибки: L3_FLOOR_HOLE;L4_REQUIRED_NODES_MISSING.

| Rule | Measured | Position | Target | Message |
|---|---:|---|---|---|
| L4_REQUIRED_NODES_MISSING | 0 | [-3.78, 0.02, -2.74] | — | The scene has 0 node(s) with prefix SPAWN_; the profile requires at least 1. |
| L4_REQUIRED_NODES_MISSING | 0 | [-3.78, 0.02, -2.74] | — | The scene has 0 node(s) with prefix ZONE_; the profile requires at least 1. |
| L3_FLOOR_HOLE | 0.29 | [-4.46, 3.12, -2.32] | wood | A support gap was found inside a horizontal walkable surface. |
| L3_FLOOR_HOLE | 0.17 | [-4.94, 3.14, -2.08] | wood | A support gap was found inside a horizontal walkable surface. |
| L3_FLOOR_HOLE | 0.19 | [4.84, 3.13, -1.48] | rust | A support gap was found inside a horizontal walkable surface. |
| L3_FLOOR_HOLE | 0.14 | [-5.06, 3.13, -1.12] | wood | A support gap was found inside a horizontal walkable surface. |

### 3. the_bathroom_free.glb (Group A)

- Verdict: **REJECT**, exit 1; glTF-Validator: **pass**.
- Triangles **62,123**, draw calls **106**, VRAM **205.5 MB**, connected navmesh **58.6%**, размер **22.5 m**.
- Время проверки: **8,497 ms**; файл **160.93 MB**.
- Почему смотреть: score 162; ошибки: L4_REQUIRED_NODES_MISSING;L1_DRAW_CALL_BUDGET;L1_TEXTURE_SIZE;L1_VRAM_BUDGET;L3_FLOOR_HOLE;L4_BOTTLENECK;L4_WALKABLE_AREA_LOW.

| Rule | Measured | Position | Target | Message |
|---|---:|---|---|---|
| L4_REQUIRED_NODES_MISSING | 0 | [-0.11, 0.02, 0.06] | — | The scene has 0 node(s) with prefix SPAWN_; the profile requires at least 1. |
| L4_REQUIRED_NODES_MISSING | 0 | [-0.11, 0.02, 0.06] | — | The scene has 0 node(s) with prefix ZONE_; the profile requires at least 1. |
| L4_WALKABLE_AREA_LOW | 7.93 | [-0.22, 0.07, -1.1] | — | The total agent-valid navmesh area is only 7.93 m², below the profile minimum of 12 m². |
| L1_TEXTURE_SIZE | 4096 | — | Texture 23 [texture 22] 4096x4096 85.12 MiB | A texture exceeds the maximum size allowed by the profile. |
| L1_DRAW_CALL_BUDGET | 106 | — | Bath_Bath_0 / Wall_Trim | Draw calls exceed the profile budget. |
| L1_VRAM_BUDGET | 205.4529 | — | Curtain_flat_Door and windows_0 / Texture 23 [texture 22] 4096x4096 85.12 MiB | Estimated runtime VRAM exceeds the profile budget. |

### 4. pool_room_furniture_scene_-_for_client.glb (Group A)

- Verdict: **REJECT**, exit 1; glTF-Validator: **pass**.
- Triangles **347,849**, draw calls **35**, VRAM **24.8 MB**, connected navmesh **48.2%**, размер **52.4 m**.
- Время проверки: **17,884 ms**; файл **14.34 MB**.
- Почему смотреть: score 134; ошибки: L4_REQUIRED_NODES_MISSING;L1_TRIANGLE_BUDGET;L2_BOUNDS_Z;L2_GROUND_ALIGNMENT;L2_NEGATIVE_SCALE;L3_SINGLE_SIDED_WALLS;L4_BOTTLENECK.

| Rule | Measured | Position | Target | Message |
|---|---:|---|---|---|
| L2_GROUND_ALIGNMENT | -4.7974 | — | Sketchfab_model | The scene bottom is 4.7974 m below Y = 0. |
| L2_NEGATIVE_SCALE | 1 | — | Cube.011_0 | Found 1 mesh node(s) with a negative world-matrix determinant. Mirrored transforms invert normals and backface winding. |
| L4_REQUIRED_NODES_MISSING | 0 | [2.85, -1.2, 5.92] | — | The scene has 0 node(s) with prefix SPAWN_; the profile requires at least 1. |
| L4_REQUIRED_NODES_MISSING | 0 | [2.85, -1.2, 5.92] | — | The scene has 0 node(s) with prefix ZONE_; the profile requires at least 1. |
| L1_TRIANGLE_BUDGET | 347849 | — | Cube.011_0 | Triangle count exceeds the profile budget. |
| L2_BOUNDS_Z | 52.3954 | — | — | The asset dimensions exceed the profile bounds. |

### 5. pack_-_low_poly_-_15_building.glb (Group A)

- Verdict: **REJECT**, exit 1; glTF-Validator: **pass**.
- Triangles **85,313**, draw calls **12**, VRAM **21.8 MB**, connected navmesh **7.9%**, размер **112 m**.
- Время проверки: **22,663 ms**; файл **15.52 MB**.
- Почему смотреть: score 133; ошибки: L4_REQUIRED_NODES_MISSING;L2_BOUNDS_X;L2_BOUNDS_Z;L3_GRID_LIMIT;L3_SINGLE_SIDED_WALLS;L4_BOTTLENECK.

| Rule | Measured | Position | Target | Message |
|---|---:|---|---|---|
| L3_GRID_LIMIT | 770550 | — | — | Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed. |
| L4_REQUIRED_NODES_MISSING | 0 | [-2.84, 4.83, -32.56] | — | The scene has 0 node(s) with prefix SPAWN_; the profile requires at least 1. |
| L4_REQUIRED_NODES_MISSING | 0 | [-2.84, 4.83, -32.56] | — | The scene has 0 node(s) with prefix ZONE_; the profile requires at least 1. |
| L2_BOUNDS_X | 99 | — | — | The asset dimensions exceed the profile bounds. |
| L2_BOUNDS_Z | 112 | — | — | The asset dimensions exceed the profile bounds. |
| L3_SINGLE_SIDED_WALLS | 6 node(s); 12324.77 / 13490.14 m² sampled open | [10.77, 10.25, -9.73] | Object_13 / SU_WALL_03 | Found 6 large vertical single-sided mesh node(s) with open space behind their reverse faces. |


## Раздел 5. Готовые заготовки тезисов и данных для графиков в X

### 5.1. glTF-Validator vs Gatekeeper

| Label | Value |
|---|---:|
| Group A: glTF-Validator pass, % | 89.5 |
| Group A: Gatekeeper PASS/WARN, % | 0 |
| Group A: Gatekeeper REJECT, % | 100 |
| Group B: glTF-Validator pass, % | 93.9 |
| Group B: Gatekeeper PASS/WARN, % | 0 |
| Group B: Gatekeeper REJECT, % | 100 |
| Clean controls: Gatekeeper PASS, % | 100 |

### 5.2. Топ причин провала

| Label | Group A, % | Group B, % |
|---|---:|---:|
| glTF Validator fatal | 10.5 | 6.1 |
| L0 safety / preflight | 7.9 | 0 |
| VRAM > budget | 39.5 | 36.4 |
| Draw calls > budget | 31.6 | 9.1 |
| Triangles > budget | 28.9 | 36.4 |
| Texture > 2048 px | 28.9 | 24.2 |
| Bounds / scale | 50 | 60.6 |
| Negative scale | 5.3 | 0 |
| Invalid / degenerate geometry | 0 | 18.2 |
| Orphan resources | 0 | 9.1 |
| UV / material traps | 71.1 | 27.3 |
| NPOT / texel density | 7.9 | 39.4 |
| Godot suffix budget | 0 | 0 |
| Detached clusters | 5.3 | 0 |
| Single-sided walls | 13.2 | 24.2 |
| Floor holes | 7.9 | 12.1 |
| Floor edges | 34.2 | 39.4 |
| Walkability / L4 | 81.6 | 93.9 |

### 5.3. Токены и скорость CLI

| Label | Value |
|---|---:|
| Raw report tokens, median (OK scenes) | 4,172 |
| Agent JSON tokens, median (OK scenes) | 3,407 |
| Context savings, median (OK scenes), % | 18.3 |
| Raw report tokens, median (all A/B) | 3,595 |
| Agent JSON tokens, median (all A/B) | 3,195 |
| Context savings, median (all A/B), % | 11.1 |
| Agent JSON tokens, max | 5,850 |
| Raw report tokens, max | 335,110 |
| Check duration, median, ms | 6,271 |
| Check duration, max, ms | 33,876 |
| npx gatekeeper startup, ms | 5891 |

### Готовые тезисы

1. «Стандартный glTF-Validator пропускает 89.5% подготовленных сцен и 93.9% AI-сцен. Gatekeeper пропускает 0% и 0% — разрыв в 34 и 31 сцен; при этом 5/5 чистых эталонов проходят с exit 0.»
2. «На сценах, дошедших до L1–L4, медиана agent JSON — 3,407 токенов против 4,172 у полного отчёта: экономия 18.3% контекста.»
3. «Если не считать универсальный L4, главные причины — UV / material traps (71.1% в A) и Bounds / scale (50% в A); в B — Bounds / scale (60.6%) и NPOT / texel density (39.4%).»
4. «Медиана проверки — 6,271 ms, максимум — 33,876 ms; 0 процессных падений на 71 файлов.»

## Полная таблица всех проверенных файлов

Колонки: статус, exit code, verdict, внешний glTF-Validator, треугольники, draw calls, VRAM, connected navmesh, время, токены. Полная версия со всеми полями — в `benchmark_summary.csv`.

| Group | File | Status | Exit | GK | glTF | Tris | Draws | VRAM MB | Conn % | ms | Agent tok | Raw tok | Suspicious |
|---|---|---|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| Group A | 2024_porsche_992_gt3_r.glb | OK | 1 | REJECT | pass | 489,304 | 151 | 70.5 | 0 | 6,842 | 4,108 | 4,319 | SMALL_PROP_LT_1M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group A | apocalyptic_city.glb | OK | 1 | REJECT | pass | 23,115 | 27 | 85.5 | 0 | 2,545 | 3,722 | 3,745 | EXPLODED_SCALE_GT_500M;NO_NAVMESH |
| Group A | asia_building.glb | OK | 1 | REJECT | pass | 14,336 | 53 | 7.4 | 0 | 2,843 | 2,712 | 2,809 | NO_NAVMESH |
| Group A | bench_-__street_furniture.glb | OK | 1 | REJECT | pass | 5,220 | 3 | 48.1 | 0 | 1,760 | 2,003 | 2,026 | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group A | building__interior_effect.glb | OK | 1 | REJECT | pass | 42,776 | 25 | 12.9 | 20.6 | 12,363 | 4,341 | 118,157 | — |
| Group A | building_test_phantom_4_pro_-_20mp_cam.glb | OK | 1 | REJECT | pass | 1,000,000 | 12 | 118.7 | 0 | 8,835 | 1,895 | 1,918 | SMALL_PROP_LT_1M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group A | building.glb | ERROR | 1 | REJECT | fail | — | — | — | — | 1,395 | 359 | 420 | NO_METRICS |
| Group A | car_scene.glb | OK | 1 | REJECT | pass | 56,422 | 47 | 52.5 | 0 | 2,440 | 3,545 | 3,723 | NO_NAVMESH |
| Group A | ccity_building_set_1.glb | OK | 1 | REJECT | pass | 31,050 | 1,357 | 12 | 0 | 4,842 | 3,527 | 3,803 | EXPLODED_SCALE_GT_500M;NO_NAVMESH |
| Group A | city (1).glb | OK | 1 | REJECT | pass | 409,394 | 372 | 152.3 | 86.8 | 33,876 | 5,433 | 127,020 | — |
| Group A | city_scene_tokyo.glb | OK | 1 | REJECT | pass | 53,071 | 85 | 40 | 18.6 | 6,560 | 4,994 | 44,758 | — |
| Group A | city-_shanghai-sandboxie.glb | OK | 1 | REJECT | pass | 417,252 | 24 | 45.7 | 100 | 7,608 | 2,542 | 3,069 | SMALL_BOUNDS_LT_4M;SCALE_ANOMALY_ERROR |
| Group A | city.glb | ERROR | 1 | REJECT | fail | — | — | — | — | 3,598 | 377 | 526 | NO_METRICS |
| Group A | cyberpunk_city.glb | OK | 1 | REJECT | pass | 1,257,909 | 68 | 574.2 | 54.9 | 19,480 | 5,348 | 47,782 | — |
| Group A | destroyed_car_07_raw_scan.glb | OK | 1 | REJECT | pass | 2,500,000 | 32 | 177.7 | 0 | 12,441 | 2,585 | 2,608 | NO_NAVMESH |
| Group A | destroyed_cars.glb | ERROR | 1 | REJECT | pass | — | — | — | — | 2,296 | 325 | 312 | NO_METRICS;GATEKEEPER_INPUT_LIMIT |
| Group A | employee_set_-_office_furniture.glb | OK | 1 | REJECT | pass | 858,582 | 42 | 44.8 | 38.9 | 18,532 | 3,256 | 245,562 | — |
| Group A | free_gmc_motorhome_reimagined_low_poly.glb | OK | 1 | REJECT | pass | 43,400 | 11 | 139.9 | 61.3 | 10,261 | 4,577 | 6,521 | — |
| Group A | free_loft_17_interior_floors_view_of_the_city..glb | OK | 1 | REJECT | pass | 45,420 | 119 | 22.2 | 46 | 8,584 | 4,789 | 39,748 | — |
| Group A | free_london_skyscraper.glb | ERROR | 1 | REJECT | fail | — | — | — | — | 1,862 | 382 | 530 | NO_METRICS |
| Group A | free_simple_storefront_interior_pack.glb | OK | 1 | REJECT | pass | 4,777 | 3 | 5.5 | 90.2 | 11,443 | 3,288 | 35,362 | — |
| Group A | general_supermarket_-_furniture.glb | OK | 1 | REJECT | pass | 19,377 | 98 | 17.4 | 40.3 | 4,552 | 4,608 | 13,160 | — |
| Group A | low_poly_building.glb | OK | 1 | REJECT | pass | 4,664 | 297 | 3.2 | 85.2 | 1,839 | 3,970 | 5,851 | — |
| Group A | low_poly_furniture_pack.glb | OK | 1 | REJECT | pass | 29,810 | 109 | 2.1 | 50 | 2,717 | 3,832 | 4,816 | — |
| Group A | low-poly_city_buildings.glb | OK | 1 | REJECT | pass | 7,150 | 22 | 67.3 | 78.4 | 2,012 | 3,195 | 4,024 | TINY_NAVMESH_LT_1M2 |
| Group A | lowpoly_city_street_pack_buildings_stylized.glb | ERROR | 1 | REJECT | fail | — | — | — | — | 1,496 | 332 | 481 | NO_METRICS |
| Group A | modern_apartment_interior.glb | OK | 1 | REJECT | pass | 59,920 | 45 | 11.1 | 0 | 2,772 | 3,170 | 3,417 | EXPLODED_SCALE_GT_500M;NO_NAVMESH |
| Group A | new_york_city._manhattan.glb | OK | 1 | REJECT | pass | 336,574 | 15 | 53 | 62.9 | 6,590 | 4,311 | 9,445 | — |
| Group A | pack_-_low_poly_-_15_building.glb | OK | 1 | REJECT | pass | 85,313 | 12 | 21.8 | 7.9 | 22,663 | 3,615 | 335,110 | — |
| Group A | persian_city.glb | OK | 1 | REJECT | pass | 736,772 | 160 | 47.6 | 0 | 7,680 | 3,561 | 3,584 | EXPLODED_SCALE_GT_500M;NO_NAVMESH |
| Group A | pool_room_furniture_scene_-_for_client.glb | OK | 1 | REJECT | pass | 347,849 | 35 | 24.8 | 48.2 | 17,884 | 4,974 | 35,285 | — |
| Group A | postwar_city_-_exterior_scene.glb | OK | 1 | REJECT | pass | 166,600 | 81 | 181.8 | 0 | 8,219 | 4,753 | 4,937 | NO_NAVMESH |
| Group A | san_francisco_city.glb | OK | 1 | REJECT | pass | 92,578 | 20 | 209.8 | 0 | 6,336 | 3,572 | 3,595 | EXPLODED_SCALE_GT_500M;NO_NAVMESH |
| Group A | sellers_mansion.glb | ERROR | 1 | REJECT | pass | — | — | — | — | 3,079 | 326 | 313 | NO_METRICS;GATEKEEPER_INPUT_LIMIT |
| Group A | tavern_furniture.glb | OK | 1 | REJECT | pass | 2,700 | 225 | 0.3 | 52 | 3,490 | 3,635 | 4,679 | TINY_NAVMESH_LT_1M2 |
| Group A | the_bathroom_free.glb | OK | 1 | REJECT | pass | 62,123 | 106 | 205.5 | 58.6 | 8,497 | 5,328 | 9,090 | — |
| Group A | vandalized_car.glb | ERROR | 1 | REJECT | pass | — | — | — | — | 2,866 | 325 | 312 | NO_METRICS;GATEKEEPER_INPUT_LIMIT |
| Group A | warehouse_building.glb | OK | 1 | REJECT | pass | 89,406 | 16 | 124.5 | 0 | 8,568 | 3,258 | 3,355 | EXPLODED_SCALE_GT_500M;NO_NAVMESH |
| Group B | abandoned_warehouse.glb | OK | 1 | REJECT | pass | 86,568 | 14 | 1.7 | 83.5 | 12,627 | 4,552 | 33,926 | — |
| Group B | algkai.glb | OK | 1 | REJECT | pass | 14,156 | 331 | 3.8 | 0 | 3,461 | 3,189 | 3,450 | NO_NAVMESH |
| Group B | antique_french_wooden_dresser.glb | OK | 1 | REJECT | pass | 1,957,884 | 18 | 163.1 | 0 | 31,498 | 2,858 | 3,029 | SMALL_PROP_LT_1M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | automotive_workshop.glb | OK | 1 | REJECT | pass | 62,672 | 19 | 1.2 | 99.7 | 8,728 | 3,001 | 17,089 | — |
| Group B | cartoon_building_7.glb | OK | 1 | REJECT | pass | 661,999 | 6 | 41.9 | 0 | 13,204 | 1,483 | 1,506 | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | city_ruins_1.glb | OK | 1 | REJECT | pass | 4,000 | 1 | 85.2 | 0 | 2,391 | 1,710 | 1,733 | SMALL_PROP_LT_1M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | city.glb | ERROR | 1 | REJECT | fail | — | — | — | — | 4,706 | 377 | 550 | NO_METRICS |
| Group B | dalle3xtripo3d_stalker_furniture_benchmark.glb | OK | 1 | REJECT | pass | 350,272 | 4 | 81.7 | 0 | 8,741 | 2,479 | 2,638 | SMALL_PROP_LT_1M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | destroyed_x_building_3.glb | OK | 1 | REJECT | pass | 1,000,086 | 9 | 84.5 | 0 | 15,508 | 2,896 | 3,073 | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | digimon_adv_02_steel_city.glb | OK | 1 | REJECT | pass | 2,970,486 | 27 | 169.6 | 0 | 33,852 | 2,745 | 2,916 | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | free_hyper-realistic_model_of_bmw_m8_competition.glb | OK | 1 | REJECT | pass | 1,190,862 | 55 | 53.3 | 100 | 17,242 | 4,592 | 5,501 | — |
| Group B | free_sci-fi_flying_car_cyberpunk_edition.glb | OK | 1 | REJECT | pass | 444,173 | 75 | 56.1 | 45.3 | 25,528 | 5,850 | 55,485 | — |
| Group B | futuristic_x_building-i.glb | OK | 1 | REJECT | pass | 101,734 | 1 | 19.1 | 100 | 3,476 | 2,079 | 2,311 | SMALL_BOUNDS_LT_4M;TINY_NAVMESH_LT_1M2;SCALE_ANOMALY_ERROR |
| Group B | humber_armoured_car1941-1960s.glb | OK | 1 | REJECT | pass | 3,543,337 | 41 | 101.8 | 0 | 18,983 | 2,076 | 2,099 | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | interior_15__minimalist_panoramic_viem.glb | OK | 1 | REJECT | pass | 12,471 | 50 | 75.1 | 75.7 | 18,472 | 4,323 | 139,973 | — |
| Group B | livingroom_furniture_set_-_ai_slop.glb | ERROR | 1 | REJECT | fail | — | — | — | — | 1,462 | 365 | 352 | NO_METRICS |
| Group B | low_poly_classical_new_york_city_homes.glb | OK | 1 | REJECT | pass | 8,146 | 6 | 34.4 | 0 | 2,035 | 2,342 | 2,450 | NO_NAVMESH |
| Group B | model (1).glb | OK | 1 | REJECT | pass | 5,668 | 7 | 4.8 | 71.8 | 3,851 | 4,897 | 22,655 | — |
| Group B | model.glb | OK | 1 | REJECT | pass | 22,004 | 15 | 8.9 | 48.5 | 3,132 | 3,907 | 5,910 | — |
| Group B | neon_alley_3d_detailed.glb | OK | 1 | REJECT | pass | 8,106 | 512 | 3.7 | 29 | 3,714 | 5,449 | 8,791 | — |
| Group B | neon_alley_3d.glb | OK | 1 | REJECT | pass | 2,702 | 126 | 2 | 19.6 | 2,340 | 4,532 | 7,324 | — |
| Group B | neon_alley_full_3d_v3.glb | OK | 1 | REJECT | pass | 63,960 | 15 | 1.2 | 95.4 | 6,468 | 3,681 | 8,332 | — |
| Group B | old_soviet_apartment_building.glb | OK | 1 | REJECT | pass | 22,027 | 1 | 17.3 | 100 | 2,275 | 2,665 | 3,036 | SMALL_BOUNDS_LT_4M;TINY_NAVMESH_LT_1M2;SCALE_ANOMALY_ERROR |
| Group B | old_urban_motel_building.glb | OK | 1 | REJECT | pass | 36,816 | 1 | 5.4 | 0 | 2,291 | 1,173 | 1,196 | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | sample (1).glb | OK | 1 | REJECT | pass | 33,987 | 1 | 2.2 | 0 | 2,181 | 1,084 | 1,323 | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | sample.glb | OK | 1 | REJECT | pass | 33,987 | 1 | 2.2 | 0 | 2,190 | 1,083 | 1,322 | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | tipoca_city_interior.glb | OK | 1 | REJECT | pass | 87,058 | 14 | 4 | 100 | 4,694 | 2,648 | 9,619 | — |
| Group B | two_story_brick_interior.glb | OK | 1 | REJECT | pass | 50,912 | 14 | 1 | 66.7 | 5,015 | 3,475 | 13,940 | — |
| Group B | underground_speakeasy_passage.glb | OK | 1 | REJECT | pass | 46,984 | 23 | 0.9 | 98 | 5,464 | 3,338 | 14,447 | — |
| Group B | white_mesh.glb | OK | 1 | REJECT | pass | 789,246 | 1 | 13.5 | 100 | 6,271 | 1,815 | 2,151 | SMALL_BOUNDS_LT_4M;TINY_NAVMESH_LT_1M2;SCALE_ANOMALY_ERROR |
| Group B | x-city-part--13-.glb | OK | 1 | REJECT | pass | 937,243 | 9 | 112.2 | 0 | 10,100 | 2,898 | 3,069 | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | x-city-part--6-.glb | OK | 1 | REJECT | pass | 1,904,292 | 20 | 123.3 | 0 | 15,132 | 2,737 | 2,908 | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Group B | x-city-part--7-.glb | OK | 1 | REJECT | pass | 1,959,681 | 18 | 126.3 | 0 | 14,956 | 2,845 | 3,023 | SMALL_BOUNDS_LT_4M;NO_NAVMESH;SCALE_ANOMALY_ERROR |
| Clean control | 01_prop-box.glb | OK | 0 | PASS | pass | 12 | 1 | 0 | — | 1,631 | 471 | 458 | SMALL_BOUNDS_LT_4M;NO_NAVMESH |
| Clean control | 02_room-clear-door.glb | OK | 0 | PASS | pass | 86 | 1 | 0 | 100 | 2,079 | 728 | 2,170 | — |
| Clean control | 04_street-clear.glb | OK | 0 | PASS | pass | 2 | 1 | 0 | 100 | 5,429 | 879 | 13,413 | FLAT_2_5D |
| Clean control | 05_textured_tiled_room.glb | OK | 0 | PASS | pass | 86 | 1 | 0 | 100 | 2,158 | 771 | 2,214 | — |
| Clean control | 06_textured_tiled_prop.glb | OK | 0 | PASS | pass | 12 | 1 | 0 | — | 1,264 | 516 | 503 | SMALL_BOUNDS_LT_4M;NO_NAVMESH |
| Edge cases | 00_empty_0byte.glb | ERROR | 1 | REJECT | fail | — | — | — | — | 1,001 | 324 | 311 | NO_METRICS |
| Edge cases | 01_malformed_text.glb | ERROR | 1 | REJECT | fail | — | — | — | — | 757 | 326 | 313 | NO_METRICS |

---

### Воспроизведение

```bash
npm run build
npx tsx scripts/run-benchmark.ts --a "файлы на обработку/более струтурированные" --b "файлы на обработку/чистый AI slop" --edge-dir "benchmark_results/_edge_inputs" --profile smogport-slot-50x50 --out benchmark_results
node scripts/qa-contract.mjs benchmark_results
node scripts/build-report.mjs benchmark_results
```

Методика: каждый файл проверялся в отдельном процессе `node dist/cli.js`; agent-прогон (`--json --no-html --max-findings 1000`) и полный прогон (без `--json`) выполнялись последовательно. `l0GlTFValidatorPassed` — независимый `gltf-validator` в отдельном процессе, не результат Gatekeeper. `connectedNavmeshPercent` — это `metrics.walkableAreaPercent` (площадь главной связной компоненты / вся площадь navmesh × 100). Время — wall-clock agent-прогона, включает запуск Node и запись отчёта. Исходные `.glb` не изменялись. `Gatekeeper` source не менялся: коммит `049a261`.

