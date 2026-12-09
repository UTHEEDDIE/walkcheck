import type { AgentAnalysisSummary, Finding } from './types.js';
import type { UiLanguage } from './ui-locales.js';

export type ReportLanguage = UiLanguage;

interface Copy {
  message: string;
  hint: string;
  limit?: string;
}

const COPY: Record<string, { en: Copy; ru: Copy; limit?: string }> = {
  L0_FILE_TOO_LARGE: {
    en: { message: 'The scene exceeds the safe file-size limit.', hint: 'Reduce the file size or split the scene into smaller assets.' },
    ru: { message: 'Размер сцены превышает безопасный предел.', hint: 'Уменьшите файл или разделите сцену на несколько частей.' },
  },
  L0_INSTANCE_LIMIT: {
    en: { message: 'The scene contains too many GPU instances for a bounded analysis.', hint: 'Reduce instancing density, split the scene into sectors, or analyze a representative section.' },
    ru: { message: 'В сцене слишком много GPU-инстансов для ограниченного анализа.', hint: 'Уменьшите плотность инстансов, разделите сцену на секторы или проверьте представительный участок.' },
  },
  L0_MEMORY_BUDGET: {
    en: { message: 'Available memory is too low for safe scene analysis.', hint: 'Measured and limit values are MiB of estimated additional memory and currently available memory. Close other applications or reduce the scene data; lowering the input cap alone does not create memory.' },
    ru: { message: 'Недостаточно доступной памяти для безопасного анализа сцены.', hint: 'Измеренное значение и предел указаны в МиБ: расчётная потребность и доступная память. Закройте другие приложения или уменьшите данные сцены; снижение входного лимита само по себе не добавляет память.' },
  },
  L0_GLTF_TRANSFORM_READ: {
    en: { message: 'The scene could not be read after structural validation.', hint: 'Check external resources and export the scene again.' },
    ru: { message: 'Сцену не удалось прочитать после структурной проверки.', hint: 'Проверьте внешние ресурсы и повторно экспортируйте сцену.' },
  },
  L0_GLTF_VALIDATION_ERRORS: {
    en: { message: 'The glTF validator found structural errors.', hint: 'Review the validator diagnostics and fix the reported issues.' },
    ru: { message: 'Валидатор glTF обнаружил структурные ошибки.', hint: 'Изучите диагностику валидатора и исправьте найденные проблемы.' },
  },
  L0_INPUT_NOT_FILE: {
    en: { message: 'The supplied path is not a file.', hint: 'Provide a path to a .glb or .gltf scene.' },
    ru: { message: 'Указанный путь не является файлом.', hint: 'Укажите путь к сцене .glb или .gltf.' },
    limit: 'scene file',
  },
  L0_INPUT_UNREADABLE: {
    en: { message: 'The scene file could not be read.', hint: 'Check the path and file access permissions.' },
    ru: { message: 'Не удалось прочитать файл сцены.', hint: 'Проверьте путь и права доступа к файлу.' },
    limit: 'readable .glb or .gltf file',
  },
  L0_RESOURCE_PREFLIGHT: {
    en: { message: 'A resource failed the safety preflight check.', hint: 'Keep resources beside the scene, within the size limits, and inside the scene folder.' },
    ru: { message: 'Ресурс не прошёл предварительную проверку безопасности.', hint: 'Храните ресурсы рядом со сценой, соблюдайте лимиты и не выходите за папку сцены.' },
  },
  L0_UNSUPPORTED_FORMAT: {
    en: { message: 'Only .glb and .gltf files are supported.', hint: 'Export the scene as glTF 2.0.' },
    ru: { message: 'Поддерживаются только файлы .glb и .gltf.', hint: 'Экспортируйте сцену в формате glTF 2.0.' },
    limit: '.glb or .gltf',
  },
  L0_VALIDATOR_FAILED: {
    en: { message: 'The structural validator could not parse the scene.', hint: 'Check that the file was exported as valid glTF 2.0.' },
    ru: { message: 'Структурный валидатор не смог разобрать сцену.', hint: 'Проверьте, что файл корректно экспортирован как glTF 2.0.' },
  },
  L1_DRAW_CALL_BUDGET: {
    en: { message: 'Draw calls exceed the profile budget.', hint: 'Reduce the number of primitives and materials in the active scene.' },
    ru: { message: 'Число draw call превышает бюджет профиля.', hint: 'Сократите число примитивов и материалов в активной сцене.' },
  },
  L1_TEXTURE_SIZE: {
    en: { message: 'A texture exceeds the maximum size allowed by the profile.', hint: 'Resize or re-export the texture within the profile limit.' },
    ru: { message: 'Размер текстуры превышает ограничение профиля.', hint: 'Измените размер текстуры в соответствии с ограничением профиля.' },
  },
  L1_TEXTURE_SIZE_UNKNOWN: {
    en: { message: 'A texture size could not be determined, so its VRAM estimate is incomplete.', hint: 'Check the image format and compressed-texture extensions.' },
    ru: { message: 'Не удалось определить размер текстуры, поэтому оценка VRAM неполная.', hint: 'Проверьте формат изображения и расширения сжатых текстур.' },
    limit: 'known image dimensions',
  },
  L1_TRIANGLE_BUDGET: {
    en: { message: 'Triangle count exceeds the profile budget.', hint: 'Simplify the geometry or reduce the number of visible mesh variants.' },
    ru: { message: 'Число треугольников превышает бюджет профиля.', hint: 'Упростите геометрию или сократите число видимых вариантов меша.' },
  },
  L1_VRAM_BUDGET: {
    en: { message: 'Estimated runtime VRAM exceeds the profile budget.', hint: 'Reduce texture sizes, texture count, or vertex and index data.' },
    ru: { message: 'Оценка VRAM превышает бюджет профиля.', hint: 'Уменьшите размеры или число текстур, а также объём данных вершин и индексов.' },
  },
  L2_CONNECTOR_DIRECTION: {
    en: { message: 'A connector points outside the allowed direction tolerance.', hint: 'Align the connector forward vector with the neighboring slot.' },
    ru: { message: 'Направление коннектора выходит за допустимый допуск.', hint: 'Выровняйте вектор направления коннектора относительно соседнего слота.' },
  },
  L2_CONNECTOR_NODE_DUPLICATE: {
    en: { message: 'A connector node appears more than once in the active scene.', hint: 'Keep exactly one active node for each connector.' },
    ru: { message: 'Нода коннектора повторяется в активной сцене.', hint: 'Оставьте по одной активной ноде для каждого коннектора.' },
  },
  L2_CONNECTOR_NODE_MISSING: {
    en: { message: 'A required connector node is missing.', hint: 'Add the connector node with the exact name configured in the profile.' },
    ru: { message: 'Не найдена обязательная нода коннектора.', hint: 'Добавьте ноду с точным именем из профиля.' },
  },
  L2_CONNECTOR_POSITION: {
    en: { message: 'A connector is outside its configured position tolerance.', hint: 'Move the connector to the profile coordinates.' },
    ru: { message: 'Коннектор вышел за допуск заданной позиции.', hint: 'Переместите коннектор в координаты профиля.' },
  },
  L2_NO_ACTIVE_GEOMETRY: {
    en: { message: 'The active scene contains no geometry with triangles.', hint: 'Add visible mesh geometry to the active scene.' },
    ru: { message: 'В активной сцене нет геометрии с треугольниками.', hint: 'Добавьте видимые меши в активную сцену.' },
    limit: 'active scene geometry with triangles',
  },
  L2_SKINNED_MESH_UNVERIFIED: {
    en: { message: 'Skinned meshes are measured in bind pose, not under animation.', hint: 'Validate maximum deformation and the real collision mesh in the game engine.' },
    ru: { message: 'Скелетные меши измеряются в bind pose, а не под анимацией.', hint: 'Проверьте максимальную деформацию и реальную коллизию в игровом движке.' },
  },
  L2_MORPH_TARGETS_UNVERIFIED: {
    en: { message: 'Morph targets are not applied to bounds or walkability.', hint: 'Check extreme morph states and collision bounds in the engine.' },
    ru: { message: 'Morph targets не применяются к габаритам и проходимости.', hint: 'Проверьте крайние состояния морфов и границы коллизии в движке.' },
  },
  L2_DEGENERATE_GEOMETRY: {
    en: { message: 'The active scene has triangles but zero extent.', hint: 'Check POSITION data, node scale, and the export; a zero-size scene cannot be a game asset.' },
    ru: { message: 'В активной сцене есть треугольники, но нулевой габарит.', hint: 'Проверьте данные POSITION, масштаб узлов и экспорт; сцена нулевого размера не может быть игровым ассетом.' },
    limit: 'geometry with a non-zero extent',
  },
  L2_GROUND_ALIGNMENT: {
    en: { message: 'The asset pivot is not aligned with the ground plane.', hint: 'Place the intended contact point at Y = 0.' },
    ru: { message: 'Пивот объекта не выровнен по плоскости земли.', hint: 'Установите точку опоры на Y = 0.' },
  },
  L2_PIVOT_NODE_DUPLICATE: {
    en: { message: 'The configured pivot node appears more than once.', hint: 'Keep exactly one active pivot node.' },
    ru: { message: 'Нода пивота из профиля встречается несколько раз.', hint: 'Оставьте одну активную ноду пивота.' },
  },
  L2_PIVOT_NODE_MISSING: {
    en: { message: 'The configured pivot node is missing.', hint: 'Add the pivot node using the exact name from the profile.' },
    ru: { message: 'Не найдена нода пивота из профиля.', hint: 'Добавьте ноду с точным именем из профиля.' },
  },
  L2_PIVOT_OFFSET: {
    en: { message: 'The pivot is offset from the configured contact point.', hint: 'Move the pivot to the intended placement point.' },
    ru: { message: 'Пивот смещён относительно заданной точки опоры.', hint: 'Переместите пивот в нужную точку установки объекта.' },
  },
  L2_SCALE_ANOMALY: {
    en: { message: 'The asset scale is outside the expected range.', hint: 'Check the source units and export scale.' },
    ru: { message: 'Масштаб объекта выходит за ожидаемый диапазон.', hint: 'Проверьте единицы исходной сцены и масштаб экспорта.' },
  },
  L2_BOUNDS_OUTLIER: {
    en: { message: 'A small amount of geometry expands the scene bounds away from the compact asset.', hint: 'Review the listed nodes; distant cameras, background meshes, and accidental exports often cause this pattern.' },
    ru: { message: 'Небольшая часть геометрии сильно раздувает габариты сцены.', hint: 'Проверьте указанные ноды: такой эффект часто вызывают дальние камеры, фоновые меши и случайно оставленные объекты.' },
  },
  L2_DETACHED_CLUSTERS: {
    en: { message: 'Spatially detached geometry clusters may be an asset kit or forgotten side objects.', hint: 'Review the instance and triangle counts and the world-space cluster coordinates.' },
    ru: { message: 'Разрозненные скопления геометрии могут быть набором модулей или забытыми объектами сбоку.', hint: 'Сравните число экземпляров, треугольников и мировые координаты скоплений.' },
  },
  L3_SINGLE_SIDED_WALLS: {
    en: { message: 'Large vertical single-sided surfaces have open space behind their reverse faces.', hint: 'Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.' },
    ru: { message: 'За крупными односторонними вертикальными поверхностями обнаружено открытое пространство.', hint: 'Добавьте толщину или обратную грань, включите двусторонний рендеринг либо подтвердите, что поверхность должна быть видна только с одной стороны.' },
  },
  L3_SINGLE_SIDED_ANALYSIS_LIMIT: {
    en: { message: 'Some large structural meshes could not be checked for single-sided wall backing within the safe geometry budget.', hint: 'Split very large meshes or validate the wall geometry in smaller sections.' },
    ru: { message: 'Некоторые крупные структурные меши не удалось проверить на наличие обратной стороны в безопасном лимите геометрии.', hint: 'Разделите слишком крупные меши или проверяйте геометрию стен небольшими секциями.' },
  },
  L3_FLOOR_EDGE: {
    en: { message: 'An elevated walkable surface has a long edge without a geometric barrier.', hint: 'Add a wall or railing, or confirm that the open edge is intentional.' },
    ru: { message: 'У приподнятой проходимой поверхности есть длинный край без ограждения.', hint: 'Добавьте стену или перила либо подтвердите, что открытый край сделан намеренно.' },
    limit: 'continuous edge with a protective barrier',
  },
  L3_FLOOR_HOLE: {
    en: { message: 'A support gap was found inside a horizontal walkable surface.', hint: 'Close the floor opening or mark it as an intentional stair or drop area.' },
    ru: { message: 'Внутри горизонтальной проходимой поверхности найдено отверстие.', hint: 'Закройте отверстие или отметьте его как намеренный проём для лестницы или падения.' },
  },
  L3_GRID_LIMIT: {
    en: { message: 'Floor sampling was skipped because the raycast grid exceeds its safe limit.', hint: 'Use a larger sampling step or split the scene into smaller sections.' },
    ru: { message: 'Проверка пола пропущена: сетка raycast превышает безопасный размер.', hint: 'Увеличьте шаг выборки или разделите сцену на части.' },
  },
  L3_SAMPLE_LIMIT: {
    en: { message: 'Floor sampling was skipped because the geometry exceeds its safe limit.', hint: 'Reduce the scene size or validate smaller sections separately.' },
    ru: { message: 'Проверка пола пропущена: геометрия превышает безопасный предел.', hint: 'Уменьшите сцену или проверяйте её отдельными частями.' },
  },
  L4_BOTTLENECK: {
    en: { message: 'A route bottleneck is narrower than the configured agent clearance.', hint: 'Widen the passage or refine voxel resolution for a more precise estimate.' },
    ru: { message: 'Узкое место маршрута меньше допустимого просвета агента.', hint: 'Расширьте проход или уменьшите размер вокселя для более точной оценки.' },
  },
  L4_CONNECTOR_ROUTE_UNREACHABLE: {
    en: { message: 'A configured route between connectors is unreachable for this agent.', hint: 'Check surface continuity, clearance, and connector alignment at the slot edges.' },
    ru: { message: 'Маршрут между коннекторами недоступен для этого агента.', hint: 'Проверьте непрерывность поверхности, ширину прохода и стыковку краёв.' },
    limit: 'complete path between connectors',
  },
  L4_FALL_TRAP: {
    en: { message: 'A drop leads to a lower walkable area without a return route.', hint: 'Add a return route or guard the drop; mark an intended lower area as a zone.' },
    ru: { message: 'Падение ведёт в нижнюю проходимую зону без обратного маршрута.', hint: 'Добавьте путь назад или ограждение; игровую нижнюю зону отметьте тегом.' },
  },
  L4_GEOMETRY_LIMIT: {
    en: { message: 'Navigation analysis was skipped because structural geometry exceeds its safe limit.', hint: 'Reduce geometry before running walkability analysis.' },
    ru: { message: 'Анализ навигации пропущен: структурная геометрия превышает безопасный предел.', hint: 'Уменьшите геометрию перед проверкой проходимости.' },
  },
  L4_GRID_LIMIT: {
    en: { message: 'Navigation analysis was skipped because the voxel grid exceeds its safe limit.', hint: 'Increase cell size or split the scene into smaller sections.' },
    ru: { message: 'Анализ навигации пропущен: воксельная сетка превышает безопасный предел.', hint: 'Увеличьте размер ячейки или разделите сцену на части.' },
  },
  L4_NAVMESH_BUILD_FAILED: {
    en: { message: 'The layered navigation mesh could not be built.', hint: 'Check world transforms, coordinate ranges, and the agent profile settings.' },
    ru: { message: 'Не удалось построить многослойный navmesh.', hint: 'Проверьте мировые трансформации, диапазон координат и параметры агента.' },
    limit: 'successful CompactHeightfield/NavMesh build',
  },
  L4_VOXEL_LIMIT: {
    en: { message: 'The agent height or step exceeds the voxel span limit.', hint: 'Increase voxel.cellHeight or reduce the agent height/step.' },
    ru: { message: 'Высота или шаг агента превышают диапазон воксельного span.', hint: 'Увеличьте voxel.cellHeight или уменьшите высоту/шаг агента.' },
  },
  L4_NAVMESH_BUILD_WARNINGS: {
    en: { message: 'The navmesh generator reported build warnings.', hint: 'Review the reported warnings; some links or detail may have been dropped.' },
    ru: { message: 'Генератор navmesh сообщил о предупреждениях.', hint: 'Проверьте сообщения: часть связей или детализации могла быть потеряна.' },
  },
  L4_NAVMESH_EMPTY: {
    en: { message: 'No connected navigation mesh remains for the configured agent.', hint: 'Widen passages, raise low ceilings, and check floor orientation.' },
    ru: { message: 'Для заданного агента не осталось связного navmesh.', hint: 'Расширьте проходы, проверьте высоту потолков и ориентацию пола.' },
    limit: 'more than 0 connected polygons',
  },
  L4_NAVMESH_READY: {
    en: { message: 'A layered navigation mesh was built for the configured agent size, step, and slope.', hint: 'Reachability checks are listed separately; add spawn and zone markers to validate gameplay routes.' },
    ru: { message: 'Navmesh построен с учётом размера агента, шага и уклона.', hint: 'Ошибки достижимости указаны отдельно; добавьте SPAWN_ и ZONE_ для проверки маршрутов.' },
    limit: 'navigation mesh built',
  },
  L4_NO_STRUCTURAL_GEOMETRY: {
    en: { message: 'No geometry remained for navigation analysis after filtering.', hint: 'Review the walkability geometry include and exclude prefixes in the profile.' },
    ru: { message: 'После фильтрации не осталось геометрии для анализа навигации.', hint: 'Проверьте префиксы включения и исключения геометрии в профиле.' },
    limit: 'more than 0 triangles',
  },
  L4_NO_WALKABLE_SURFACE: {
    en: { message: 'No horizontal surfaces suitable for walking were found.', hint: 'Add floor surfaces or check their winding and slope.' },
    ru: { message: 'Не найдены горизонтальные поверхности, подходящие для ходьбы.', hint: 'Добавьте полы или проверьте порядок вершин и уклон.' },
    limit: 'more than 0 m²',
  },
  L4_REQUIRED_NODE_NOT_ON_NAVMESH: {
    en: { message: 'A required node is not on a walkable surface.', hint: 'Place the node on the floor and check the clearance above it.' },
    ru: { message: 'Обязательная нода находится вне проходимой поверхности.', hint: 'Поставьте ноду на пол и проверьте зазор над ней.' },
    limit: 'point on navigation mesh',
  },
  L4_REQUIRED_NODE_START_MISSING: {
    en: { message: 'Required nodes cannot be checked because no explicit spawn node exists.', hint: 'Add a SPAWN_ node at the agent start point.' },
    ru: { message: 'Нельзя проверить обязательные ноды: отсутствует явная стартовая точка.', hint: 'Добавьте ноду SPAWN_ в точке появления агента.' },
    limit: 'explicit SPAWN_ node',
  },
  L4_REQUIRED_NODE_UNREACHABLE: {
    en: { message: 'A required node cannot be reached from the spawn point.', hint: 'Check passages, stairs, height changes, and surface continuity.' },
    ru: { message: 'Обязательная нода недостижима от точки SPAWN_.', hint: 'Проверьте проходы, лестницы, перепады высот и непрерывность поверхности.' },
    limit: 'complete path from the start point',
  },
  L4_REQUIRED_NODES_MISSING: {
    en: { message: 'The scene has fewer nodes with a required prefix than the profile requires.', hint: 'Add the required number of nodes using the configured prefix.' },
    ru: { message: 'В сцене меньше нод с нужным префиксом, чем требует профиль.', hint: 'Добавьте нужное число нод с указанным префиксом.' },
  },
  L4_SMALL_GEOMETRY_CULLED: {
    en: { message: 'Some small meshes were excluded from the navigation mesh by profile size thresholds.', hint: 'Review the filtered-instance metric; include important blockers or lower the geometry thresholds.' },
    ru: { message: 'Часть маленьких мешей исключена из navmesh по порогам профиля.', hint: 'Проверьте число отфильтрованных экземпляров; добавьте важные преграды или снизьте пороги.' },
    limit: 'unculled small geometry instances',
  },
  L4_SPAWN_NOT_ON_NAVMESH: {
    en: { message: 'The start point could not be placed on a walkable surface.', hint: 'Move SPAWN_ onto the floor and check agent height and floor geometry.' },
    ru: { message: 'Стартовую точку не удалось привязать к проходимой поверхности.', hint: 'Переместите SPAWN_ на пол и проверьте высоту агента и геометрию пола.' },
    limit: 'point on navigation mesh',
  },
  L4_TAGS_MISSING: {
    en: { message: 'The scene does not contain the full set of explicit spawn and zone markers.', hint: 'Add SPAWN_ and ZONE_ nodes at gameplay locations to check reachability.' },
    ru: { message: 'В сцене нет полного набора явных меток SPAWN_ и ZONE_.', hint: 'Добавьте ноды SPAWN_ и ZONE_ в игровых точках для проверки достижимости.' },
    limit: 'at least one SPAWN_ and one ZONE_ node',
  },
  L4_VEHICLE_CIRCULAR_APPROXIMATION: {
    en: { message: 'Vehicle clearance uses a circular footprint; body length, turning radius, and suspension are not simulated.', hint: 'Use this for preliminary clearance and route connectivity; validate turning and full vehicle dimensions in the game engine.' },
    ru: { message: 'Для машины используется круглый контур; длина кузова, радиус поворота и подвеска не моделируются.', hint: 'Используйте проверку для предварительного просвета и связности, а габариты и повороты проверьте в движке.' },
    limit: 'navmesh agent diameter',
  },
  L4_WALKABLE_AREA_LOW: {
    en: { message: 'The main connected component is less than 20% of the agent-valid navigation-mesh area.', hint: 'Compare raw horizontal surface area with agent-valid navmesh area; then check slope, clearance, voxel resolution, and gaps between floor sections.' },
    ru: { message: 'Основной связный участок занимает меньше 20% площади navmesh, пригодного для агента.', hint: 'Сравните необработанную площадь горизонтальных поверхностей с площадью navmesh для агента; затем проверьте уклон, просвет, размер вокселя и разрывы пола.' },
  },
  L4_DISCONNECTED_ISLANDS: {
    en: { message: 'The agent-valid navigation mesh contains multiple disconnected walkable islands.', hint: 'Check door openings, floor continuity, and whether separate areas should be connected.' },
    ru: { message: 'Navmesh для агента распался на несколько несвязанных проходимых участков.', hint: 'Проверьте дверные проёмы, непрерывность пола и необходимость соединить эти зоны.' },
  },
  L4_ZONE_NOT_ON_NAVMESH: {
    en: { message: 'A zone marker is not on a walkable surface.', hint: 'Place the zone marker on the floor and check its clearance.' },
    ru: { message: 'Метка зоны находится вне проходимой поверхности.', hint: 'Поставьте метку зоны на пол и проверьте зазор над ней.' },
    limit: 'point on navigation mesh',
  },
  L4_ZONE_UNREACHABLE: {
    en: { message: 'A zone cannot be reached from the start point.', hint: 'Check passages, stairs, height changes, and surface continuity.' },
    ru: { message: 'Зона недостижима от стартовой точки.', hint: 'Проверьте проходы, лестницы, перепады высот и непрерывность поверхности.' },
    limit: 'complete path from the start point',
  },
};

const CYRILLIC = /[\u0400-\u04ff]/;

export function findingCopy(finding: Finding, language: ReportLanguage): Copy {
  const copyLanguage = language === 'ru' ? 'ru' : 'en';
  if (finding.ruleId === 'GLTF_UNUSED_OBJECT' && typeof finding.measured === 'number') {
    const details = finding.message.match(/:\s*(.+)\.$/)?.[1] ?? 'object types are listed in the report';
    const pointers = finding.hint.match(/Examples in the glTF JSON:\s*(.+?)\. Remove objects/)?.[1] ?? '';
    return language === 'ru'
      ? {
          message: `Валидатор glTF обнаружил ${finding.measured} неиспользуемых объектов (${details}).`,
          hint: `Примеры путей в glTF JSON: ${pointers || 'пути не переданы'}. Удаляйте объекты только после проверки ссылок и расширений.`,
        }
      : { message: finding.message, hint: finding.hint };
  }
  if (finding.ruleId === 'L1_VRAM_BUDGET' || finding.ruleId === 'L1_TEXTURE_SIZE') {
    const details = finding.hint.match(/\n\nTexture breakdown[\s\S]*$/)?.[0] ?? '';
    const base = COPY[finding.ruleId][copyLanguage];
    return { message: base.message, hint: `${base.hint}${details}`, ...(COPY[finding.ruleId].limit ? { limit: COPY[finding.ruleId].limit } : {}) };
  }
  if (finding.ruleId === 'L2_BOUNDS_OUTLIER') {
    const details = finding.hint.match(/(?:Outlier nodes:|Nodes and coordinates:)\s*(.+?)(?:\. More than|$)/)?.[1] ?? finding.hint;
    const base = COPY.L2_BOUNDS_OUTLIER[copyLanguage];
    return { message: base.message, hint: `${base.hint}\n\nNodes and coordinates: ${details}` };
  }
  if (finding.ruleId === 'L2_DETACHED_CLUSTERS') {
    const count = Number(finding.measured) || 0;
    const details = finding.hint.match(/Main cluster: ([\s\S]+?)\. Detached clusters: ([\s\S]+)\./);
    const base = COPY.L2_DETACHED_CLUSTERS[copyLanguage];
    return language === 'ru'
      ? { message: `Обнаружено ${count} раздельных скоплений геометрии — возможно, в сцену попал набор модулей (asset kit) или забытые объекты в стороне.`, hint: details ? `Основное скопление: ${details[1]}. Побочные скопления: ${details[2]}.` : base.hint }
      : { message: `Detected ${count} spatially detached geometry cluster(s); the scene may include an asset kit or forgotten objects placed aside.`, hint: details ? `Main cluster: ${details[1]}. Detached clusters: ${details[2]}.` : base.hint };
  }
  if (finding.ruleId === 'L3_SINGLE_SIDED_WALLS') {
    const count = Number(String(finding.measured).match(/^(\d+)/)?.[1]) || 0;
    const details = finding.hint.match(/Affected nodes \(up to 5\): ([\s\S]+?)(?:\. Reverse rays were checked|\.$)/)?.[1];
    const base = COPY.L3_SINGLE_SIDED_WALLS[copyLanguage];
    return language === 'ru'
      ? { message: `У ${count} крупных вертикальных односторонних мешей с обратной стороны есть открытое пространство.`, hint: `${base.hint}${details ? `\n\nПроблемные узлы (до 5): ${details}.` : ''}` }
      : { message: `Found ${count} large vertical single-sided mesh node(s) with open space behind their reverse faces.`, hint: `${base.hint}${details ? `\n\nAffected nodes (up to 5): ${details}.` : ''}` };
  }
  if (finding.ruleId === 'L3_SINGLE_SIDED_ANALYSIS_LIMIT') {
    const count = Number(finding.measured) || 0;
    const details = finding.hint.match(/Unverified nodes: ([\s\S]+?)(?:\. Split very large meshes|\.$)/)?.[1];
    const base = COPY.L3_SINGLE_SIDED_ANALYSIS_LIMIT[copyLanguage];
    return language === 'ru'
      ? { message: `Проверка односторонних стен пропущена для ${count} крупного узла сцены из-за безопасного лимита геометрии.`, hint: `${base.hint}${details ? `\n\nНе проверены: ${details}.` : ''}` }
      : { message: `The single-sided wall check could not verify ${count} large structural mesh node(s) within its safe geometry budget.`, hint: `${base.hint}${details ? `\n\nUnverified nodes: ${details}.` : ''}` };
  }
  if (finding.ruleId === 'L4_DISCONNECTED_ISLANDS') {
    const details = finding.hint.match(/Nearest component centers:\s*(.+?)(?:\. This check|\n|$)/)?.[1] ?? finding.hint;
    const base = COPY.L4_DISCONNECTED_ISLANDS[copyLanguage];
    return { message: base.message, hint: `${base.hint}\n\n${language === 'ru' ? 'Ближайшие центры участков' : 'Nearest component centers'}: ${details}` };
  }
  const requiredPrefix = finding.message.match(/(?:префиксом|prefix)\s+([^\s;]+)/i)?.[1];
  if (finding.ruleId === 'L4_REQUIRED_NODES_MISSING' && requiredPrefix) {
    return language === 'ru'
      ? { message: `Для префикса ${requiredPrefix} найдено ${finding.measured} нод; профиль требует не менее ${finding.limit}.`, hint: `Добавьте не менее ${finding.limit} нод с именами, начинающимися на ${requiredPrefix}.` }
      : { message: `The scene has ${finding.measured} node(s) with prefix ${requiredPrefix}; the profile requires at least ${finding.limit}.`, hint: `Add at least ${finding.limit} node(s) whose names start with ${requiredPrefix}.` };
  }
  const startPrefix = finding.message.match(/(?:prefix|префиксом)\s+([^\s:]+):/i)?.[1]
    ?? finding.message.match(/(?:нод|nodes?)\s+([^\s:]+):/i)?.[1];
  if (finding.ruleId === 'L4_REQUIRED_NODE_START_MISSING' && startPrefix) {
    return language === 'ru'
      ? { message: `Нельзя проверить достижимость нод с префиксом ${startPrefix}: отсутствует явная стартовая нода SPAWN_.`, hint: 'Добавьте SPAWN_ в точке появления агента, чтобы проверить достижимость целей.' }
      : { message: `Cannot check reachability for nodes with prefix ${startPrefix}: no explicit SPAWN_ start node is present.`, hint: 'Add a SPAWN_ node at the agent start point to check target reachability.' };
  }
  if (finding.ruleId === 'L4_NAVMESH_READY') {
    const routesChecked = finding.hint.includes('Маршруты от SPAWN_') || finding.hint.includes('Reachability from SPAWN_');
    if (routesChecked) return language === 'ru'
      ? { message: COPY.L4_NAVMESH_READY.ru.message, hint: 'Пути от SPAWN_ проверены; ошибки недостижимости перечислены отдельно.', limit: 'navmesh построен' }
      : { message: COPY.L4_NAVMESH_READY.en.message, hint: 'Reachability from SPAWN_ was checked; unreachable nodes are listed separately.', limit: 'navigation mesh built' };
  }
  if (finding.ruleId.startsWith('L2_CONNECTOR_NODE_')) {
    const connectorId = finding.message.match(/стыка\s+([^\s]+)/i)?.[1] ?? finding.message.match(/connector\s+([^\s]+)/i)?.[1] ?? 'configured';
    const nodeName = finding.message.match(/(?:нода|named)\s+([^\s.]+)/i)?.[1]
      ?? finding.hint.match(/(?:Переместите|Поверните|Move|Align)\s+([^\s:]+)/i)?.[1];
    const missing = finding.ruleId.endsWith('_MISSING');
    const message = language === 'ru'
      ? `Для стыка ${connectorId} ${missing ? 'не найдена' : 'повторяется'} активная нода${nodeName ? ` ${nodeName}` : ''}.`
      : `Connector ${connectorId} ${missing ? 'is missing an active node' : 'has duplicate active nodes'}${nodeName ? ` named ${nodeName}` : ''}.`;
    return { message, hint: COPY[finding.ruleId]?.[copyLanguage].hint ?? COPY.L2_CONNECTOR_NODE_MISSING[copyLanguage].hint };
  }
  if (finding.ruleId === 'L2_CONNECTOR_POSITION' || finding.ruleId === 'L2_CONNECTOR_DIRECTION') {
    const connectorId = finding.message.match(/стыка\s+([^\s.]+)/i)?.[1]
      ?? finding.message.match(/connector\s+([^\s.]+)/i)?.[1]
      ?? 'configured';
    const nodeName = finding.hint.match(/(?:Переместите|Поверните|Move|Align)\s+([^\s:]+)/i)?.[1];
    const message = finding.ruleId === 'L2_CONNECTOR_POSITION'
      ? language === 'ru' ? `Точка стыка ${connectorId} выходит за допуск заданных координат.` : `Connector ${connectorId} is outside its configured position tolerance.`
      : language === 'ru' ? `Ось стыка ${connectorId} выходит за допуск заданного направления.` : `Connector ${connectorId} points outside the allowed direction tolerance.`;
    const hint = finding.ruleId === 'L2_CONNECTOR_POSITION'
      ? language === 'ru' ? `Переместите ${nodeName ?? 'ноду коннектора'} к координатам профиля.` : `Move ${nodeName ?? 'the connector node'} to the profile coordinates.`
      : language === 'ru' ? `Поверните ${nodeName ?? 'ноду коннектора'} по заданному вектору forward.` : `Align ${nodeName ?? 'the connector node'} with the configured forward vector.`;
    return { message, hint };
  }
  if (finding.ruleId.startsWith('L2_PIVOT_NODE_') || finding.ruleId === 'L2_PIVOT_OFFSET') {
    const pivotName = finding.message.match(/имя\s+([^\s.]+)/i)?.[1]
      ?? finding.message.match(/pivot node\s+([^\s.]+)/i)?.[1]
      ?? finding.message.match(/pivot\s+([^\s.]+)/i)?.[1]
      ?? 'configured';
    if (finding.ruleId.endsWith('_MISSING')) return language === 'ru'
      ? { message: `В активной сцене не найдена нода pivot ${pivotName} из профиля.`, hint: `Добавьте одну ноду ${pivotName} в активную сцену или измените имя pivot в профиле.` }
      : { message: `The configured pivot node ${pivotName} is missing from the active scene.`, hint: `Add one ${pivotName} node to the active scene or update the profile.` };
    if (finding.ruleId.endsWith('_DUPLICATE')) return language === 'ru'
      ? { message: `Нода pivot ${pivotName} из профиля встречается несколько раз.`, hint: `Оставьте одну активную ноду ${pivotName}.` }
      : { message: `The configured pivot node ${pivotName} appears more than once.`, hint: `Keep exactly one active ${pivotName} node.` };
    return language === 'ru'
      ? { message: `Точка pivot ${pivotName} смещена от центра основания модели.`, hint: COPY.L2_PIVOT_OFFSET.ru.hint }
      : { message: `Pivot ${pivotName} is offset from the center of the model base.`, hint: COPY.L2_PIVOT_OFFSET.en.hint };
  }
  if (finding.ruleId === 'L2_SCALE_ANOMALY') {
    const range = typeof finding.limit === 'string' ? finding.limit.match(/([\d.]+)\s*[–-]\s*([\d.]+)\s*(?:м|m)/i) : null;
    const limit = range ? `expected dimensions around ${range[1]}–${range[2]} m` : 'expected profile scale';
    return language === 'ru'
      ? { message: COPY.L2_SCALE_ANOMALY.ru.message, hint: COPY.L2_SCALE_ANOMALY.ru.hint, limit: range ? `ожидаемый размер около ${range[1]}–${range[2]} м` : 'ожидаемый масштаб по профилю' }
      : { message: COPY.L2_SCALE_ANOMALY.en.message, hint: COPY.L2_SCALE_ANOMALY.en.hint, limit };
  }
  if (finding.ruleId === 'L1_TRIANGLE_BUDGET' || finding.ruleId === 'L1_DRAW_CALL_BUDGET') {
    const base = COPY[finding.ruleId][copyLanguage];
    return { message: base.message, hint: finding.hint };
  }
  if (finding.ruleId === 'L2_GROUND_ALIGNMENT' || finding.ruleId === 'L3_GRID_LIMIT'
    || finding.ruleId === 'L4_GRID_LIMIT' || finding.ruleId === 'L3_SAMPLE_LIMIT'
    || finding.ruleId === 'L4_WALKABLE_AREA_LOW' || finding.ruleId === 'L3_FLOOR_EDGE') {
    return { message: finding.message, hint: finding.hint };
  }
  const entry = COPY[finding.ruleId];
  const exact = entry?.[copyLanguage];
  if (exact) return { ...exact, ...(language !== 'ru' && entry.limit ? { limit: entry.limit } : {}) };
  if (finding.ruleId.startsWith('L2_BOUNDS_')) {
    return language === 'ru'
      ? { message: 'Размеры объекта выходят за границы профиля.', hint: finding.hint || 'Уменьшите объект или выберите профиль с подходящими размерами.' }
      : { message: 'The asset dimensions exceed the profile bounds.', hint: finding.hint || 'Reduce the asset size or choose a profile with matching bounds.' };
  }
  // Preserve validator and extension-specific diagnostics verbatim. Replacing
  // an unknown rule with a generic sentence silently drops the actual cause.
  return { message: finding.message, hint: finding.hint };
}

export function canonicalFinding(finding: Finding): Finding {
  const copy = findingCopy(finding, 'en');
  const limit = typeof finding.limit === 'string' && CYRILLIC.test(finding.limit)
    ? copy.limit ?? finding.limit
    : finding.limit;
  return { ...finding, message: copy.message, hint: copy.hint, limit };
}

export function canonicalAgentName(agent: AgentAnalysisSummary): string {
  if (agent.type === 'pedestrian') return 'Pedestrian';
  if (agent.type === 'vehicle') return 'Vehicle';
  return agent.id;
}
