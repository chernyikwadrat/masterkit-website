# MasterKit. Светлая серия деталей

Светло-серый фон товарного фото в каталоге, выразительный боковой свет и реальные материалы. Из референсов берём объём, повороты в пространстве, плотные кропы и ритм повторяющихся объектов. Форму каждой детали задаёт фотография конкретного артикула.

Для генерации скопируй **общий промпт** и добавь **один сюжет**. Приложи фото детали первым, кадр со светом или ракурсом вторым. Если есть фотография того же артикула с нужной стороны, приложи её тоже. Для сложных узлов это особенно важно при смене ракурса.

## Общий промпт

```text
Create one premium studio product photograph of the exact MasterKit automotive part in Image 1. Image 1 defines the product. Image 2 guides lighting and framing only. Preserve the part's silhouette, proportions, openings, fasteners, finishes and genuine markings. Use additional photos of the same SKU to resolve surfaces visible from the requested angle.

Use a seamless matte light neutral gray background matched to the MasterKit catalog product-photo surface, sRGB #EDEDEE at the outer edges. All parts float visibly in mid-air above any surface. Leave a readable gap under each fully visible silhouette. Any shadow is distant, very soft and detached. Keep the overall image light, including the corners. Light with a broad directional softbox from above and the side, a restrained white bounce and soft negative fill to model the larger planes. Keep steel neutral silver, rubber naturally dark and casting texture visible. Strong silhouette, deep but readable recesses, smooth highlight rolloff. The most striking element is the shape of the product.

Use a broad feathered neutral silver-white reflection across the metal plane. Where a brand accent is specified, add one separate compact, saturated warm MasterKit scarlet specular highlight on a short metal bevel. Keep the red local with a dense core and retain the neutral finish and gray background. Real optical product photography with moderate local contrast. Avoid amber or gold color cast, neon, hard cutout shadows, excessive sharpness, chrome-like surfaces on matte parts, added props, invented markings, logos or captions. One photograph, full bleed.
```

`#EDEDEE` — цвет подложки товарного фото из токена `--mk-color-surface-compat-photo`. Держим его на периферии кадра, а лёгкий перепад светлоты рядом с деталью оставляем для объёма.

## Сюжеты и ракурсы

Для макрокадров со световым пятном на фоне добавь этот пункт в общий промпт.

```text
The light-gray background must read as the illuminated wall of a real studio cyclorama. Let the same large white key on the left feather a clearly visible broad pool across the lower-left and left side of the gray sweep. The pool is soft warm off-white with just a hint of champagne, muted enough to remain light gray around the image edges. Let it fade smoothly toward cooler neutral gray at upper right. Use a gentle luminance gradient with no hard boundary, vignette, mottling, red spill, pink halo, or beige cast. On any visible floor below the floating part, use only a faint detached diffuse gray shadow.
```

### 01. Ступица целиком · 4:5

```text
Photograph the wheel hub in a low front three-quarter view, about 30 degrees off its axis. Turn it just enough to see the central opening, flange thickness and mounting points together. The complete silhouette occupies roughly two thirds of the portrait frame, with gray space around it and visible air beneath the hub and nut. Add one compact saturated scarlet specular highlight on a short section of the flange bevel.
```

### 02. Тормозной диск крупным планом · 3:2

```text
Frame the brake disc from a shallow oblique angle. Keep the center bore and part of the mounting hole pattern readable. Crop the outer arc at the lower and right edges, leaving light gray space in the opposite corner. Raking soft light reveals the fine concentric machining texture and, if present on the reference disc, the ventilated edge. Neutral light throughout.
```

### 03. Генератор снизу в три четверти · 4:5

```text
Set the complete alternator at a slight diagonal and photograph it from just below pulley height. Show depth between the pulley, front housing and rear body. A broad highlight separates the aluminum ribs from the background; the slots remain dark and readable. Leave breathing room around the outline. If the source shows copper windings, preserve their real color. Let a soft neutral silver-white reflection skim the ribs, with one compact saturated scarlet highlight on an outer rib.
```

### 04. Поршень с шатуном по диагонали · 2:1

```text
Use the supplied assembled piston and connecting rod. Compose it diagonally across a wide frame, with the piston crown appearing nearer and the connecting rod leading into depth. Keep the piston rings and big-end opening recognizable, with some pale gray space beside the silhouette. Use neutral clean light and no red accent.
```

### 05. Две тормозные колодки · 3:2

```text
Use two pads from the same photographed kit. Arrange them in staggered depth with partial overlap: one displays its friction face, the other reveals its backing plate and profile. Shoot from slightly above. Preserve the profiles and clip positions shown in the source. Keep material differences obvious with soft directional light and subtle shadows between the pads. Allow one compact saturated scarlet highlight on a metal edge.
```

### 06. Комплект ГРМ сверху · 4:5

```text
Show the exact supplied timing kit in a near-overhead arrangement suspended in mid-air against the light gray background. Let the belt form one large open curve, with the actual rollers and tensioner arranged at different positions within the frame. Use a single directional softbox to reveal the volume of each suspended component. Preserve the exact component count and geometry of the reference set. Neutral light throughout.
```

### 07. Водяная помпа с обратной стороны · 3:2

```text
Use the supplied view of the actual impeller side. Photograph the pump from a high three-quarter angle, close enough to read the impeller and the depth of the casting. Keep the main outline recognizable even if a small portion of the flange leaves the frame. Use a broad neutral highlight over the machined face and a tiny warm scarlet reflection in one metallic bevel.
```

### 08. Турбокомпрессор с уровня стола · 2:1

```text
Photograph the supplied turbocharger close to tabletop level, with the inlet opening clearly visible and the cast housing falling away into depth. Let the product occupy one side of the wide frame, with the other side held in clean gray. Use one broad soft highlight on the housing and deep readable shading inside the inlet. Keep the finish true to the source and use neutral light only.
```

### 09. Три одинаковых натяжителя · 2:1

```text
Use three identical tensioners of the exact same SKU as an editorial composition. Stagger them front to back so the front tensioner is fully readable, the middle one reveals a supported second angle, and the rear one is partly cropped. Keep their scale and construction consistent. Suspend all three against a quiet gray background, with at most one compact saturated scarlet highlight on the foreground part. No additional components.
```

### 10. Разъём датчика в макро · 4:5

```text
Photograph a tight diagonal macro crop of the supplied automotive sensor, focusing on the connector and the transition between its molded housing and the mounting surface. Preserve the connector opening and pin layout exactly as shown in the source. Let the cable leave the frame. Keep a visible patch of light gray behind the dark housing and use shallow but believable depth of field. No colored reflections on the plastic.
```

## Промпты для стилизации готовых фото

### Свет и фон при сохранении исходного кадра

```text
Relight Image 1 as a premium light studio automotive product photograph. Preserve exact part geometry, markings, materials, angle, crop and position. Replace only the setting and lighting. Match the MasterKit product photo backdrop to a seamless matte neutral #EDEDEE at the frame edges. Model depth with a large side softbox, soft white bounce and realistic occlusion in recesses. Keep neutral silver highlights, authentic texture and soft shadow transitions. Keep the scene bright and free of props. Apply no red in this pass.
```

### Поворот и кроп по нескольким фото артикула

```text
Images 1 and 2 show the same automotive SKU from different angles. Preserve its exact construction and finish. Reframe it using the shot direction below, only revealing surfaces supported by the source photos. Keep the scale and perspective believable. Set it in a seamless light gray studio matched to #EDEDEE at the image edges. Model volume with broad directional light and soft falloff. Use the style reference only for composition and lighting.
```

### Мягкий светлый отсвет и плотный красный блик

Широкий светлый отсвет мягко растекается по плоскости или рёбрам. На одной металлической фаске можно добавить компактный насыщенный красный блик MasterKit.

```text
Adjust only the reflections in Image 1. Add a broad neutral silver-white reflection with a soft falloff that follows the metal surface. Add one separate small saturated warm scarlet specular highlight with a dense core on the specified bevel. Keep the gray background neutral and the airborne composition, materials and exposure intact.
```

Для первой пробы взять **01, 02, 05 и 09**. На белом листе рядом с каталогом проверить, совпадает ли фон по оттенку, читаются ли детали в кропах и остаётся ли красный второстепенным на уменьшенных превью.
