(function (root) {
  'use strict';

  const SPARK_NOTE_KEYWORDS = Object.freeze([
    'Color',
    'Color Code',
    'Product type',
    'Size',
    'Model',
    'Count',
    'Pack',
    'Sets',
    'Ounce',
    'Gram',
    'ML',
    'LBs',
    'Scent',
    'Flavor',
    'Design',
    'Gender',
    'Edition',
    'Condition',
    'Hours',
  ]);

  const SPARK_EXTRA_ATTRIBUTES = Object.freeze([
    'Brand',
    'Volume',
    'Capacity',
    'Weight',
    'Material',
    'Finish',
    'Pattern',
    'Format',
    'Shade',
    'Dimension',
    'Platform',
    'Version',
    'Bundle',
    'Polarization',
    'Width',
    'Load index',
    'Tire speed',
    'Grade',
    'Mint mark',
    'UPC',
    'ISBN',
    'No. of stones',
    'Screen size',
    'BTU',
  ]);

  const MATCH_TYPES = Object.freeze([
    'Exact Match',
    'No Match',
    'Incorrect Match',
    'Not Sure',
    'Reference Page Problem',
    'Competitor Page Problem',
    'Line / Variant Match',
    'Ladder Match',
    'Variant Ladder Match',
    'Similar Match',
  ]);

  const MX_IN_SCOPE_COMPETITORS = Object.freeze([
    { name: 'Mercado Libre', domains: ['mercadolibre.com.mx'] },
    { name: 'Amazon México', domains: ['amazon.com.mx'] },
    { name: 'Liverpool', domains: ['liverpool.com.mx'] },
    { name: 'Coppel', domains: ['coppel.com'] },
    { name: 'Bodega Aurrera', domains: ['bodegaaurrera.com.mx'] },
    { name: 'Chedraui', domains: ['chedraui.com.mx'] },
    { name: 'Sears', domains: ['sears.com.mx'] },
    { name: 'Soriana', domains: ['soriana.com'] },
    { name: 'La Comer', domains: ['lacomer.com.mx'] },
    { name: 'Super Aki', domains: ['superaki.mx'] },
    { name: 'Farmacia San Pablo', domains: ['farmaciasanpablo.com.mx'] },
    { name: 'Farmacias del Ahorro', domains: ['fahorro.com'] },
    { name: 'Casa Ley', domains: ['casaley.com.mx'] },
    { name: 'El Palacio de Hierro', domains: ['elpalaciodehierro.com'] },
  ]);

  const REASSIGN_SCREENSHOT_ISSUES = Object.freeze([
    {
      id: 'spanish_ss',
      label: 'Screenshot en español',
      hint: 'Tabla #1: Reasignar sin revisar otros atributos',
      enText: 'the uploaded screenshot is in Spanish (all screenshots must be in English)',
    },
    {
      id: 'missing_timestamp',
      label: 'Sin timestamp visible',
      hint: 'Tabla #2–#3: Reasignar; fecha/hora del sistema deben ser legibles',
      enText: 'the screenshot is missing a clearly visible system date/time timestamp',
    },
    {
      id: 'popups_blocking',
      label: 'Pop-ups / banners tapando',
      hint: 'Lineamiento #1: Eliminar ZIP, cookies, ubicación o promos antes de capturar',
      enText: 'pop-ups or banners are blocking relevant product information',
    },
    {
      id: 'blurry_unreadable',
      label: 'Borroso / cortado / ilegible',
      hint: 'Todos los screenshots deben ser claros y legibles',
      enText: 'the screenshot is blurry, cropped, or unreadable',
    },
    {
      id: 'missing_info',
      label: 'Falta info clave del producto',
      hint: 'Deben verse título, imagen, precio y especificaciones clave',
      enText: 'relevant product information (title, image, price, or key specifications) is not visible in the screenshot',
    },
    {
      id: 'missing_ref_ss',
      label: 'Falta captura de Walmart (Ref)',
      hint: '§12.7: Reference images requeridas en toda tarea',
      enText: 'the required Walmart reference page screenshot is missing',
    },
    {
      id: 'missing_comp_ss',
      label: 'Falta captura de Competidor',
      hint: '§12.7: Competitor images requeridas salvo Reference Page Problem',
      enText: 'the required competitor page screenshot is missing',
    },
    {
      id: 'missing_search_ss',
      label: 'Faltan 2 SS Google + 1 SS Comp',
      hint: '§12.7: Not Found / Not Sure requieren 2 SS de Google + 1 SS de búsqueda en competidor',
      enText: 'the required 2 Google search screenshots and/or 1 competitor search screenshot are missing',
    },
  ]);

  const REASSIGN_POPUP_TYPES = Object.freeze([
    { id: 'zip', label: 'Código postal (ZIP)', enText: 'ZIP/postal code prompts' },
    { id: 'cookies', label: 'Cookies', enText: 'cookie consent banners' },
    { id: 'location', label: 'Ubicación de tienda', enText: 'store location banners' },
    { id: 'promo', label: 'Promociones / banners', enText: 'promotional overlays' },
    { id: 'login', label: 'Ventana de login / registro', enText: 'login/sign-up pop-ups' },
  ]);

  const REASSIGN_EXTRA_RECOMMENDATIONS = Object.freeze([
    {
      id: 'recheck_rubric',
      label: 'Revisar también Match Type / rúbrica',
      enText: 'please also review your Match Type / rubric selection',
    },
    {
      id: 'recheck_comment_note',
      label: 'Revisar formato de comentarios y Notes',
      enText: 'please also verify Match type comments and Notes follow the standard format (Points 5–7 exact wording or Section 3 WM:/OC: format)',
    },
    {
      id: 'recheck_newcv',
      label: 'Revisar Competitor Listing Checks',
      enText: 'please also verify Availability, Price point availability, Brand check, and Seller/publisher fields',
    },
    {
      id: 'recheck_reason_code',
      label: 'Verificar Blank vs Item Not Available',
      enText: 'please also verify Reason code tags (use Blank for Exact Match even when Out of Stock; use Item Not Available only when the exact product does not exist)',
    },
  ]);

  const REJECT_MATCH_REASONS = Object.freeze([
    {
      id: 'exact_even_oos',
      label: 'Exact Match aunque esté Out of Stock',
      enText: 'the exact same product with matching attributes exists on the competitor page (even if Out of Stock, it is still an Exact Match)',
    },
    {
      id: 'attr_mismatch',
      label: 'Atributos no coinciden (WM vs OC)',
      enText: 'key product attributes do not match between Walmart and the competitor listing',
    },
    {
      id: 'missing_attr',
      label: 'Atributos faltantes / ambiguos (Not Sure)',
      enText: 'primary or mandatory product attributes are missing or contradicting on the listing and cannot be verified',
    },
    {
      id: 'condition_mismatch',
      label: 'Condición distinta (New vs Refurbished/Used)',
      enText: 'the product condition does not match (e.g., New vs Refurbished/Used/Open Box)',
    },
    {
      id: 'brand_vs_seller',
      label: 'Es vendedor/revendedor (Seller), no marca distinta',
      enText: 'the competitor name is a reseller/seller of the same brand rather than a different manufacturer',
    },
    {
      id: 'size_tolerance',
      label: 'Tolerancia de tamaño (§1.1)',
      enText: 'the dimension variance is evaluated under the project size tolerance rules',
    },
    {
      id: 'page_404',
      label: 'Página 404 / redirección / búsqueda',
      enText: 'the page returns a 404 error, redirects to the homepage, or shows search results instead of a product page',
    },
  ]);

  const REJECT_ISSUES = Object.freeze([
    // comments
    {
      id: 'pt5_exact_wording',
      group: 'comments',
      label: 'Punto 5: Exact Match texto exacto',
      hint: '"Product and its attributes are matching" sin texto extra (no usar §12.2)',
      enText: 'Updated Match type comments to the exact required Point 5 wording: "Product and its attributes are matching" (no extra explanations or additions)',
    },
    {
      id: 'pt6_comp404_wording',
      group: 'comments',
      label: 'Punto 6: Competitor 404 texto exacto',
      hint: '"Competitor 404 error" sin texto extra',
      enText: 'Updated Match type comments to the exact required Point 6 wording: "Competitor 404 error" (no extra text)',
    },
    {
      id: 'pt7_wm404_wording',
      group: 'comments',
      label: 'Punto 7: Walmart 404 texto exacto',
      hint: '"Walmart 404 error" sin texto extra',
      enText: 'Updated Match type comments to the exact required Point 7 wording: "Walmart 404 error" (no extra text)',
    },
    {
      id: 'sec3_incorrect_format',
      group: 'comments',
      label: '§3: Formato Incorrect/No Match (WM:/OC:)',
      hint: '"Product attributes are different (WM: ... , OC: ...)" o "Products are Different"',
      enText: 'Corrected Match type comments to follow the required Section 3 V3 format specifying differing attributes ("Product attributes are different (WM: [Attribute] is [Value], OC: [Attribute] is [Value])" or "Products are Different")',
    },
    {
      id: 'not_found_format',
      group: 'comments',
      label: '§3: Formato Not Found estándar',
      hint: '"Item Not Available On Competitor" o "Different [Attr] Available On Competitor"',
      enText: 'Corrected Match type comments to the standard Not Found format (e.g., "Item Not Available On Competitor" or "Different [Attribute] Available On Competitor")',
    },
    {
      id: 'not_sure_format',
      group: 'comments',
      label: '§3: Formato Not Sure estándar',
      hint: '"Info not sufficient on competitor/reference page", "No Description...", "Multiple product variants..."',
      enText: 'Corrected Match type comments to the standard Not Sure wording (e.g., "Info not sufficient on competitor page" / "Info not sufficient in reference page")',
    },
    {
      id: 'client_exclusive_comment',
      group: 'comments',
      label: '§4.1: Quitada mención "exclusive"',
      hint: 'No marcar marcas como exclusivas del cliente en el comentario',
      enText: 'Removed client-exclusive brand mention from the comment per Section 4.1 guidelines',
    },

    // notes
    {
      id: 'note_exact_na',
      group: 'notes',
      label: 'Punto 5: Note = N/A (Exact Match)',
      hint: 'Exact Match siempre lleva Note = N/A',
      enText: 'Updated Notes to "N/A" as required for Exact Match (Point 5)',
    },
    {
      id: 'note_comp404',
      group: 'notes',
      label: 'Punto 6: Note = Comp 404',
      hint: 'Competitor 404 error siempre lleva Note = Comp 404',
      enText: 'Updated Notes to "Comp 404" as required for Competitor 404 error (Point 6)',
    },
    {
      id: 'note_wm404',
      group: 'notes',
      label: 'Punto 7: Note = WM 404',
      hint: 'Walmart 404 error siempre lleva Note = WM 404',
      enText: 'Updated Notes to "WM 404" as required for Walmart 404 error (Point 7)',
    },
    {
      id: 'note_not_found_na',
      group: 'notes',
      label: '§3: Note = N/A (Not Found)',
      hint: 'Unavailable / Not found lleva Note = N/A',
      enText: 'Updated Notes to "N/A" as required for Unavailable / Not Found tasks',
    },
    {
      id: 'note_keyword_format',
      group: 'notes',
      label: '§3.2: Note con keyword oficial (|)',
      hint: 'Color, Size, Model, Count, Pack, etc., unidos con |',
      enText: 'Corrected Notes to use the official client attribute keyword(s) (e.g., Color, Size, Model, Pack) joined with "|" instead of free text',
    },

    // reason_code
    {
      id: 'rc_exact_blank',
      group: 'reason_code',
      label: 'Lineamiento #5: Exact Match → Blank',
      hint: 'Exact Match (disponible o Out of Stock) usa Blank, NUNCA Item Not Available',
      enText: 'Corrected Reason code tags to "Blank" — per Guideline #5, an Exact Match (including Out of Stock) must use "Blank", not "Item Not Available"',
    },
    {
      id: 'rc_item_not_available',
      group: 'reason_code',
      label: 'Lineamiento #5: Item Not Available',
      hint: 'Solo cuando no existe el producto exacto en el competidor',
      enText: 'Corrected Reason code tags to "Item Not Available" because the exact product could not be found on the competitor site',
    },
    {
      id: 'rc_variant_available',
      group: 'reason_code',
      label: 'Lineamiento #5: Variant Available',
      hint: 'Existe una variante (talla, color, sabor, aroma, count u onzas)',
      enText: 'Corrected Reason code tags to "Variant Available" because a variant differing in size, color, flavor, scent, count, or ounce exists on the competitor site',
    },

    // search_url
    {
      id: 'url_not_direct',
      group: 'search_url',
      label: 'URL de búsqueda → URL directa',
      hint: 'No pegar URL de resultados de búsqueda; usar el enlace directo al producto',
      enText: 'Corrected Competitor URL to the direct product listing URL rather than a search results page URL',
    },
    {
      id: 'url_not_mx',
      group: 'search_url',
      label: 'Competidor fuera de alcance (solo MX)',
      hint: 'Solo sitios mexicanos permitidos; US/CA/CN están fuera de alcance',
      enText: 'Corrected Competitor URL because listings outside the approved Mexican competitor sites (US/CA/CN) are out of scope',
    },
    {
      id: 'url_not_google_not_found',
      group: 'search_url',
      label: 'Not Found / Not Sure → Google.com',
      hint: '§12: En CV usar google.com cuando no hay producto exacto ni variante aplicable',
      enText: 'Updated Competitor URL to Google.com as specified in Section 12 for Not Found / Not Sure / Reference error tasks',
    },
    {
      id: 'search_keyword_not_en',
      group: 'search_url',
      label: 'Search keyword debe ir en inglés (§12.4)',
      hint: 'El campo Search keyword siempre debe estar en inglés',
      enText: 'Corrected Search keyword to English as required by Section 12.4',
    },
    {
      id: 'search_source_wrong',
      group: 'search_url',
      label: 'Source of search corregido (§12.4)',
      hint: 'Marcar los métodos reales usados (sin usar LLMs para Exact Match)',
      enText: 'Corrected Source of search selections to accurately reflect the search methods used',
    },
    {
      id: 'explanation_incomplete',
      group: 'search_url',
      label: 'Explanation corregida (§12.6)',
      hint: 'Justificar atributo por atributo en inglés',
      enText: 'Updated Explanation / supporting comments to clearly justify the attribute-by-attribute comparison in English',
    },

    // policy
    {
      id: 'ignored_assembled',
      group: 'policy',
      label: '§4.6: Ignorar ensamblado/precio/reseñas',
      hint: 'No comparar precio, dimensiones/peso ensamblado, reseñas, 1P/3P ni # de imágenes',
      enText: 'Corrected evaluation because price, assembled dimensions/weight, reviews, seller type (1P/3P), and image count/angle must be ignored per Section 4.6',
    },
    {
      id: 'mandatory_cat_attrs',
      group: 'policy',
      label: '§7: Atributos obligatorios de categoría',
      hint: 'Jewelry, Furniture, Apparel/Shoes, Toys, Tyres, Mattresses, TVs, Cell phones, Grills',
      enText: 'Corrected evaluation per Section 7 mandatory category attributes (every listed attribute for this category must match or be marked Not Sure if missing)',
    },
    {
      id: 'brand_manufacturer',
      group: 'policy',
      label: '§4.1: Compatible / repuesto de otro fabricante',
      hint: 'Productos de otra marca ("compatible con" / "repuesto para") son No Match directo',
      enText: 'Corrected Match type to No Match / Incorrect Match per Section 4.1 because the competitor item is manufactured by a different brand (compatible/replacement part)',
    },
  ]);

  const CHECK_FIELDS = Object.freeze([
    {
      id: 'availability',
      label: 'Availability',
      options: ['Yes', 'No', 'NA'],
      rule: 'Yes = Exact en stock · No = Exact agotado · NA = sin Exact Match o Ref error',
    },
    {
      id: 'pricePoint',
      label: 'Price point availability',
      options: ['Yes', 'No', 'NA'],
      rule: 'Yes/No = en Exact Match · NA = sin Exact Match o solo variante (no usar precio de variante)',
    },
    {
      id: 'brandCheck',
      label: 'Brand check',
      options: ['Yes', 'No', 'NA'],
      rule: 'Yes = marca vende en OC · No = no vende · NA = solo en Reference Page Problem',
    },
    {
      id: 'sellerPublisher',
      label: 'Seller / publisher',
      options: ['Brand', 'Seller', 'NA'],
      rule: 'Brand/Seller = en Exact Match · NA = en No Match, variante o Ref error',
    },
  ]);

  const APPROVE_CHECKLIST = Object.freeze([
    'Screenshots en inglés, legibles, con timestamp visible y sin pop-ups/banners (ZIP, cookies, promos).',
    'Match Type correcto (Exact Match incluye agotados; 404/redirecciones marcados como Page Problem).',
    'Puntos 5–7 exactos: Exact Match ("Product and its attributes are matching" / N/A), Comp 404 ("Competitor 404 error" / Comp 404), WM 404 ("Walmart 404 error" / WM 404) sin texto extra.',
    'Incorrect / No Match sigue Sección 3 V3 ("WM: ... , OC: ...") y Note usa keyword oficial con "|".',
    'Reason code tags: Blank para Exact Match (incluso Out of Stock); Item Not Available solo si no existe el producto exacto; Variant Available si hay variante.',
    'Competitor Listing Checks (Availability, Price point, Brand check, Seller/publisher) y URL directa MX correctos.',
  ]);

  const APPROVE_TEMPLATES = Object.freeze([
    {
      id: 'approve_standard',
      label: 'Aprobación estándar completa',
      text: 'All screenshots, rubric selection, standardized comments, Notes, and competitor listing checks comply with Project Spark QC guidelines.',
    },
    {
      id: 'approve_exact_oos',
      label: 'Aprobado — Exact Match (Out of Stock + Blank)',
      text: 'Verified Exact Match for an out-of-stock competitor item: Match type, exact Point 5 wording, Note (N/A), Availability (No), Reason code (Blank), and clean screenshots all follow guidelines.',
    },
    {
      id: 'approve_no_match',
      label: 'Aprobado — No Match / Variante correcta',
      text: 'Verified No Match evaluation: differing attributes follow Section 3 format, Note uses the official keyword, competitor listing checks are N/A (Brand check verified), and required search screenshots are complete.',
    },
    {
      id: 'approve_404',
      label: 'Aprobado — 404 (Puntos 6–7)',
      text: 'Verified 404 page error classification with exact required Point 6/7 comment and Note wording and clear error screenshot.',
    },
    {
      id: 'approve_empty',
      label: 'Sin comentario QC (campo vacío)',
      text: '',
    },
  ]);

  const ANNOTATOR_FIX_TEMPLATES = Object.freeze([
    {
      id: 'fix_exact',
      category: 'Punto 5 · Exact Match',
      label: 'Exact Match (texto obligatorio)',
      hint: 'Texto exacto obligatorio: "Product and its attributes are matching" · Note: "N/A" · Reason Code: Blank',
      baseText: 'Product and its attributes are matching',
      exactWordingOnly: true,
      fixedNote: 'N/A',
      supportsAttributes: false,
      defaultAttributes: [],
      newCvGuide: 'Availability: Yes (o No si Out of Stock) · Price point: Yes/No · Brand check: Yes · Seller/publisher: Brand o Seller · Reason code: Blank',
    },
    {
      id: 'fix_diff_attrs',
      category: '§3 · No Match / Incorrect',
      label: 'Atributos diferentes (WM / OC)',
      hint: 'Sección 3 V3: "Product attributes are different (WM: [Attr] is [Val], OC: [Attr] is [Val])"',
      baseText: 'Product attributes are different',
      exactWordingOnly: false,
      supportsAttributes: true,
      defaultAttributes: [{ attr: 'Color', wm: '', oc: '' }],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · Reason code: Variant Available o Item Not Available',
    },
    {
      id: 'fix_diff_products',
      category: '§3 · No Match / Incorrect',
      label: 'Productos diferentes',
      hint: 'Sección 3 V3: "Products are Different" con atributo(s) opcionales',
      baseText: 'Products are Different',
      exactWordingOnly: false,
      supportsAttributes: true,
      defaultAttributes: [],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · Reason code: Item Not Available',
    },
    {
      id: 'fix_not_available',
      category: 'Not Found · §3',
      label: 'Item Not Available On Competitor',
      hint: 'Producto exacto no encontrado en competidor · Note: N/A · Reason Code: Item Not Available',
      baseText: 'Item Not Available On Competitor',
      exactWordingOnly: false,
      fixedNote: 'N/A',
      supportsAttributes: false,
      defaultAttributes: [],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · Reason code: Item Not Available · SS: 2 Google + 1 Comp',
    },
    {
      id: 'fix_diff_variant',
      category: 'Variante · §3',
      label: 'Solo otra variante disponible',
      hint: 'No existe el producto exacto; competidor solo tiene otra variante · Reason Code: Variant Available',
      baseText: 'No match: competitor only sells a different variant',
      exactWordingOnly: false,
      supportsAttributes: true,
      defaultAttributes: [{ attr: 'Size', wm: '', oc: '' }],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · Reason code: Variant Available',
    },
    {
      id: 'fix_ns_comp',
      category: 'Not Sure · §3',
      label: 'Info insuficiente en Competidor',
      hint: 'Faltan atributos clave o descripción en página competidora · 2 SS Google + 1 SS Comp',
      baseText: 'Info not sufficient on competitor page',
      exactWordingOnly: false,
      supportsAttributes: true,
      defaultAttributes: [{ attr: 'Size', wm: '', oc: '' }],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · SS: 2 Google + 1 Comp',
    },
    {
      id: 'fix_ns_ref',
      category: 'Not Sure · §3',
      label: 'Info insuficiente en Walmart (Ref)',
      hint: 'Falta información clave en la página de referencia de Walmart',
      baseText: 'Info not sufficient in reference page',
      exactWordingOnly: false,
      supportsAttributes: true,
      defaultAttributes: [],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA',
    },
    {
      id: 'fix_comp_404',
      category: 'Punto 6 · Comp 404',
      label: 'Competitor 404 error',
      hint: 'Texto exacto obligatorio: "Competitor 404 error" · Note: "Comp 404"',
      baseText: 'Competitor 404 error',
      exactWordingOnly: true,
      fixedNote: 'Comp 404',
      supportsAttributes: false,
      defaultAttributes: [],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · Reason code: Item Not Available',
    },
    {
      id: 'fix_wm_404',
      category: 'Punto 7 · WM 404',
      label: 'Walmart 404 error',
      hint: 'Texto exacto obligatorio: "Walmart 404 error" · Note: "WM 404"',
      baseText: 'Walmart 404 error',
      exactWordingOnly: true,
      fixedNote: 'WM 404',
      supportsAttributes: false,
      defaultAttributes: [],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: NA · Seller/publisher: NA',
    },
  ]);

  const QC_QUICK_GUIDE_SECTIONS = Object.freeze([
    {
      title: '1. Errores en Screenshots → Reasignar automáticamente',
      text: 'Si el screenshot está en español (Tabla #1), le falta el timestamp (Tabla #2–#3), tiene pop-ups/banners (ZIP, cookies, ubicación, promos), está borroso o falta info clave: NO revises rúbricas ni formato; reasigna para que corrijan los screenshots. Al recibir reasignación, el anotador debe revisar TODOS los atributos y observaciones.',
    },
    {
      title: '2. Errores en Rúbricas o Comentarios → Corregir y Rechazar',
      text: 'Si la rúbrica (Match Type), el formato del comentario, Notes, Reason code o Competitor Listing Checks están mal, QC corrige directamente los campos en "Annotated answers", explica qué corrigió y por qué en "QC comments", y rechaza la tarea.',
    },
    {
      title: '3. Puntos 5, 6 y 7 — Texto Exacto Obligatorio (NO seguir §12.2)',
      text: '• Punto 5 Exact Match → Comment: "Product and its attributes are matching" | Note: "N/A".\n• Punto 6 Competitor 404 → Comment: "Competitor 404 error" | Note: "Comp 404".\n• Punto 7 Walmart 404 → Comment: "Walmart 404 error" | Note: "WM 404".\nSin explicaciones ni texto adicional en Match type comments.',
    },
    {
      title: '4. Incorrect / No Match (§3 V3) y Keywords de Note (§3.2)',
      text: 'Mantener formato V3: "Product attributes are different (WM: [Attr] is [Val], OC: [Attr] is [Val])" o "Products are Different". Note oficial: Color, Color Code, Product type, Size, Model, Count, Pack, Sets, Ounce, Gram, ML, LBs, Scent, Flavor, Design, Gender, Edition, Condition, Hours (unidos con "|").',
    },
    {
      title: '5. Item Not Available vs Blank + Competitor Listing Checks',
      text: '• Exact Match disponible → Reason code: Blank, Availability: Yes.\n• Exact Match Out of Stock → sigue siendo Exact Match, Reason code: Blank, Availability: No.\n• Producto exacto NO encontrado → Reason code: Item Not Available, Availability: NA, Price point: NA, Seller/publisher: NA.\n• Variante similar disponible → Reason code: Variant Available, Price point: NA (no validar precio de variante).\n• Brand check: NA solo si hay Reference Page Problem.',
    },
    {
      title: '6. Reglas clave del PDF (Alcance MX, Tolerancias, Condición, §12.7)',
      text: '• Competidores MX permitidos únicamente (US/CA/CN fuera de alcance).\n• URL directa al producto (no URL de búsqueda).\n• Ignorar precio, dimensiones/peso ensamblados, reseñas, 1P/3P y # de imágenes (§4.6).\n• Not Found / Not Sure: 2 SS de Google + 1 SS de búsqueda en competidor (§12.7).',
    },
  ]);

  function normalizeText(value) {
    return String(value || '').trim();
  }

  function normalizeLower(value) {
    return normalizeText(value).toLowerCase();
  }

  function normalizeAttributeRows(attributes) {
    if (!Array.isArray(attributes)) return [];
    return attributes
      .map((row) => ({
        attr: normalizeText(row && row.attr),
        wm: normalizeText(row && row.wm),
        oc: normalizeText(row && row.oc),
      }))
      .filter((row) => row.attr || row.wm || row.oc);
  }

  function joinEnglishList(items) {
    const clean = items.map((s) => normalizeText(s)).filter(Boolean);
    if (!clean.length) return '';
    if (clean.length === 1) return clean[0];
    if (clean.length === 2) return `${clean[0]} and ${clean[1]}`;
    return `${clean.slice(0, -1).join(', ')}, and ${clean[clean.length - 1]}`;
  }

  function capitalizeFirst(str) {
    const s = normalizeText(str);
    if (!s) return '';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function ensurePeriod(str) {
    const s = normalizeText(str);
    if (!s) return '';
    return /[.!?]$/.test(s) ? s : `${s}.`;
  }

  function buildReassignComment(options) {
    const opts = options || {};
    const issueIds = Array.isArray(opts.issueIds) ? opts.issueIds : [];
    const popupIds = Array.isArray(opts.popupIds) ? opts.popupIds : [];
    const includeResubmitReminder = opts.includeResubmitReminder !== false;
    const extraRecIds = Array.isArray(opts.extraRecIds) ? opts.extraRecIds : [];
    const customNote = normalizeText(opts.customNote);

    const issuePhrases = [];
    for (const id of issueIds) {
      const item = REASSIGN_SCREENSHOT_ISSUES.find((x) => x.id === id);
      if (!item) continue;
      if (id === 'popups_blocking' && popupIds.length > 0) {
        const popups = popupIds
          .map((pid) => REASSIGN_POPUP_TYPES.find((p) => p.id === pid))
          .filter(Boolean)
          .map((p) => p.enText);
        if (popups.length > 0) {
          issuePhrases.push(
            `pop-ups or banners (${joinEnglishList(popups)}) are blocking relevant product information`
          );
          continue;
        }
      }
      issuePhrases.push(item.enText);
    }

    if (issueIds.indexOf('popups_blocking') === -1 && popupIds.length > 0) {
      const popups = popupIds
        .map((pid) => REASSIGN_POPUP_TYPES.find((p) => p.id === pid))
        .filter(Boolean)
        .map((p) => p.enText);
      if (popups.length > 0) {
        issuePhrases.push(
          `pop-ups or banners (${joinEnglishList(popups)}) are blocking relevant product information`
        );
      }
    }

    const sentences = [];
    if (issuePhrases.length > 0) {
      sentences.push(
        `Reassigning task due to screenshot error(s): ${joinEnglishList(issuePhrases)}.`
      );
    }

    if (includeResubmitReminder && (issuePhrases.length > 0 || extraRecIds.length > 0 || customNote)) {
      sentences.push(
        'Please remove all pop-ups/banners, re-upload clear screenshots with the timestamp clearly visible and all relevant product information shown, and re-check all attributes before resubmitting.'
      );
    }

    const extraPhrases = extraRecIds
      .map((id) => REASSIGN_EXTRA_RECOMMENDATIONS.find((r) => r.id === id))
      .filter(Boolean)
      .map((r) => capitalizeFirst(r.enText));
    if (extraPhrases.length > 0) {
      sentences.push(`Additionally, ${extraPhrases.map((p) => p.charAt(0).toLowerCase() + p.slice(1)).join('; ')}.`);
    }

    if (customNote) {
      sentences.push(ensurePeriod(customNote));
    }

    return sentences.join(' ');
  }

  function buildRejectComment(options) {
    const opts = options || {};
    const formatStyle = opts.formatStyle === 'bullets' ? 'bullets' : 'paragraph';
    const matchChange = opts.matchChange || null;
    const matchReasonIds = Array.isArray(opts.matchReasonIds) ? opts.matchReasonIds : [];
    const issueIds = Array.isArray(opts.issueIds) ? opts.issueIds : [];
    const checkCorrections = opts.checkCorrections || {};
    const attributes = normalizeAttributeRows(opts.attributes);
    const correctedNote = normalizeText(opts.correctedNote);
    const customNote = normalizeText(opts.customNote);

    const clauses = [];

    // 1. Match Type correction
    const fromType = normalizeText(matchChange && matchChange.from);
    const toType = normalizeText(matchChange && matchChange.to);
    if (toType && fromType && fromType !== toType) {
      let clause = `Corrected Match type from "${fromType}" to "${toType}"`;
      const reasons = matchReasonIds
        .map((id) => REJECT_MATCH_REASONS.find((r) => r.id === id))
        .filter(Boolean)
        .map((r) => r.enText);
      if (reasons.length > 0) {
        clause += ` because ${joinEnglishList(reasons)}`;
      }
      const attrDiffs = attributes
        .filter((r) => r.attr || r.wm || r.oc)
        .map((r) => {
          const name = r.attr || 'Attribute';
          if (r.wm || r.oc) {
            return `${name} (WM: ${r.wm || 'not mentioned'} vs OC: ${r.oc || 'not mentioned'})`;
          }
          return name;
        });
      if (attrDiffs.length > 0) {
        clause += ` [${attrDiffs.join('; ')}]`;
      }
      clauses.push(ensurePeriod(clause));
    } else if (matchReasonIds.length > 0 || attributes.length > 0) {
      const reasons = matchReasonIds
        .map((id) => REJECT_MATCH_REASONS.find((r) => r.id === id))
        .filter(Boolean)
        .map((r) => r.enText);
      const attrDiffs = attributes
        .filter((r) => r.attr || r.wm || r.oc)
        .map((r) => {
          const name = r.attr || 'Attribute';
          if (r.wm || r.oc) {
            return `${name} (WM: ${r.wm || 'not mentioned'} vs OC: ${r.oc || 'not mentioned'})`;
          }
          return name;
        });
      let clause = '';
      if (reasons.length > 0) {
        clause = `Corrected rubric evaluation because ${joinEnglishList(reasons)}`;
      } else {
        clause = 'Corrected attribute comparison';
      }
      if (attrDiffs.length > 0) {
        clause += `: ${attrDiffs.join('; ')}`;
      }
      clauses.push(ensurePeriod(clause));
    }

    // 2. Standard selected issues (comments, notes, reason codes, search/url, policy)
    for (const id of issueIds) {
      const item = REJECT_ISSUES.find((x) => x.id === id);
      if (!item) continue;
      if (id === 'note_keyword_format' && correctedNote) {
        clauses.push(`Corrected Notes to "${correctedNote}" using the official client attribute keyword(s) joined with "|".`);
      } else {
        clauses.push(ensurePeriod(item.enText));
      }
    }

    // If user typed a correctedNote without checking note_keyword_format or other note issue
    const hasNoteIssueSelected = issueIds.some((id) => {
      const item = REJECT_ISSUES.find((x) => x.id === id);
      return item && item.group === 'notes';
    });
    if (correctedNote && !hasNoteIssueSelected) {
      clauses.push(`Updated Notes to "${correctedNote}".`);
    }

    // 3. Competitor Listing Checks corrections
    const checkParts = [];
    for (const field of CHECK_FIELDS) {
      const corr = checkCorrections[field.id];
      if (!corr) continue;
      const toVal = normalizeText(corr.to);
      const fromVal = normalizeText(corr.from);
      if (!toVal) continue;
      if (fromVal && fromVal !== toVal) {
        checkParts.push(`${field.label} (${fromVal} -> ${toVal})`);
      } else {
        checkParts.push(`${field.label} -> ${toVal}`);
      }
    }
    if (checkParts.length > 0) {
      clauses.push(`Corrected Competitor listing checks: ${checkParts.join(', ')}.`);
    }

    // 4. Custom note
    if (customNote) {
      clauses.push(ensurePeriod(customNote));
    }

    if (!clauses.length) return '';
    if (formatStyle === 'bullets') {
      return clauses.map((c) => `- ${c}`).join('\n');
    }
    return clauses.join(' ');
  }

  function buildApproveComment(options) {
    const opts = options || {};
    const templateId = opts.templateId || 'approve_standard';
    const customNote = normalizeText(opts.customNote);
    const tpl = APPROVE_TEMPLATES.find((t) => t.id === templateId) || APPROVE_TEMPLATES[0];
    const parts = [];
    if (tpl && tpl.text) {
      parts.push(ensurePeriod(tpl.text));
    }
    if (customNote) {
      parts.push(ensurePeriod(customNote));
    }
    return parts.join(' ');
  }

  function buildAnnotatorFix(options) {
    const opts = options || {};
    const templateId = opts.templateId || 'fix_exact';
    const style = opts.style === 'multi' ? 'multi' : 'single';
    const attributes = normalizeAttributeRows(opts.attributes);
    const outOfStockWm = Boolean(opts.outOfStockWm);
    const outOfStockOc = Boolean(opts.outOfStockOc);
    const extraDetail = normalizeText(opts.extraDetail);

    const tpl = ANNOTATOR_FIX_TEMPLATES.find((t) => t.id === templateId) || ANNOTATOR_FIX_TEMPLATES[0];
    const rows = tpl.supportsAttributes ? attributes : [];

    // Build Note
    let note = '';
    if (Object.prototype.hasOwnProperty.call(tpl, 'fixedNote') && tpl.fixedNote !== undefined) {
      note = tpl.fixedNote;
    } else {
      const seen = new Set();
      const names = [];
      for (const r of rows) {
        if (!r.attr) continue;
        const key = r.attr.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        names.push(r.attr);
      }
      note = names.length > 0 ? names.join('|') : '';
    }

    // Build Comment
    let comment = tpl.baseText;
    if (!tpl.exactWordingOnly) {
      const comparableRows = rows.filter((r) => r.wm || r.oc);
      if (comparableRows.length > 0) {
        const wmPairs = comparableRows.map((r) => `${r.attr || 'Attribute'} is ${r.wm || 'not mentioned'}`);
        const ocPairs = comparableRows.map((r) => `${r.attr || 'Attribute'} is ${r.oc || 'not mentioned'}`);
        if (outOfStockWm) wmPairs.push('Out of stock');
        if (outOfStockOc) ocPairs.push('Out of stock');

        if (style === 'multi') {
          const baseWithPeriod = ensurePeriod(tpl.baseText);
          comment = `WM: ${wmPairs.join(', ')}.\nOC: ${ocPairs.join(', ')}.\n${baseWithPeriod}`;
        } else {
          comment = `${tpl.baseText} (WM: ${wmPairs.join(' | ')}, OC: ${ocPairs.join(' | ')})`;
        }
      } else if (outOfStockWm || outOfStockOc) {
        const oosSides = [];
        if (outOfStockWm) oosSides.push('WM: Out of stock');
        if (outOfStockOc) oosSides.push('OC: Out of stock');
        comment = `${tpl.baseText} (${oosSides.join(', ')})`;
      }

      if (extraDetail) {
        if (style === 'multi' && comment.indexOf('\n') !== -1) {
          comment = `${comment}\n${ensurePeriod(extraDetail)}`;
        } else {
          const cleanBase = comment.replace(/\.\s*$/, '');
          comment = `${cleanBase}. ${ensurePeriod(extraDetail)}`;
        }
      }
    }

    // Build Explanation (§12.6)
    let explanation = '';
    if (tpl.id === 'fix_exact') {
      explanation = 'Checked Brand, Model, Color, Size, and Condition — all key attributes match the Walmart listing.';
      if (outOfStockOc) {
        explanation += ' Competitor listing is currently out of stock.';
      }
    } else if (tpl.id === 'fix_comp_404') {
      explanation = 'Competitor page returned a 404 error or redirected to homepage/search results; unable to verify product.';
    } else if (tpl.id === 'fix_wm_404') {
      explanation = 'Walmart reference page returned a 404 error or broken link; unable to verify product.';
    } else if (tpl.id === 'fix_not_available') {
      explanation = 'Searched competitor site and Google — exact Walmart product was not found on competitor.';
    } else if (tpl.id === 'fix_ns_comp' || tpl.id === 'fix_ns_ref') {
      const missingNames = rows.map((r) => r.attr).filter(Boolean);
      const side = tpl.id === 'fix_ns_ref' ? 'reference page' : 'competitor page';
      explanation = missingNames.length
        ? `Checked ${side} — key product details (${missingNames.join(', ')}) are insufficient to confirm a match.`
        : `Checked ${side} — key product information is insufficient to confirm a match.`;
    } else {
      const compParts = rows
        .filter((r) => r.attr && (r.wm || r.oc))
        .map((r) => `${r.attr} (WM: ${r.wm || 'not mentioned'} vs OC: ${r.oc || 'not mentioned'})`);
      if (compParts.length > 0) {
        explanation = `Checked ${compParts.join(', ')} — attributes do not match Walmart listing.`;
      } else {
        explanation = 'Checked key attributes — competitor listing does not match Walmart listing.';
      }
    }

    if (tpl.exactWordingOnly && extraDetail) {
      // Exact wording only applies strictly to Match type comments, not explanation if needed,
      // though for Points 5-7 Match type comments MUST stay untouched.
    }

    return {
      comment,
      note,
      explanation,
      newCvGuide: tpl.newCvGuide || '',
      exactWordingOnly: Boolean(tpl.exactWordingOnly),
    };
  }

  function isApprovedMxCompetitorUrl(urlStr) {
    const raw = normalizeText(urlStr);
    if (!raw) return { valid: false, reason: 'empty', isGoogle: false, isSearchUrl: false };
    let parsed = null;
    try {
      parsed = new URL(raw);
    } catch {
      return { valid: false, reason: 'invalid_url', isGoogle: false, isSearchUrl: false };
    }
    const host = parsed.hostname.toLowerCase();
    const full = raw.toLowerCase();
    const isGoogle = host === 'google.com' || host.endsWith('.google.com') || host === 'google.com.mx' || host.endsWith('.google.com.mx');

    const isSearchUrl =
      !isGoogle &&
      (parsed.pathname.includes('/s') && host.includes('amazon.') && !parsed.pathname.includes('/dp/') ||
        host.includes('listado.mercadolibre.') ||
        parsed.pathname.includes('/busqueda') ||
        parsed.pathname.includes('/tienda/') && parsed.search.includes('Ntt=') ||
        /[?&](q|k|query|keyword|search)=/i.test(parsed.search) ||
        /\/search\b/i.test(parsed.pathname));

    if (isGoogle) {
      return { valid: true, reason: 'google', isGoogle: true, isSearchUrl: false };
    }

    const inScope = MX_IN_SCOPE_COMPETITORS.some((comp) =>
      comp.domains.some((d) => host === d || host.endsWith(`.${d}`))
    );

    if (!inScope) {
      return { valid: false, reason: 'out_of_scope', isGoogle: false, isSearchUrl };
    }
    if (isSearchUrl) {
      return { valid: false, reason: 'search_url', isGoogle: false, isSearchUrl: true };
    }
    return { valid: true, reason: 'ok', isGoogle: false, isSearchUrl: false, host, full };
  }

  function hasNonAsciiSpanishKeyword(str) {
    const s = normalizeLower(str);
    if (!s) return false;
    if (/[áéíóúñü¿¡]/i.test(s)) return true;
    const spanishWords = ['para', 'mujer', 'hombre', 'color', 'talla', 'tenis', 'zapatos', 'paquete', 'marca', 'piezas', 'blanco', 'negro'];
    let hits = 0;
    for (const w of spanishWords) {
      if (new RegExp(`\\b${w}\\b`, 'i').test(s)) hits++;
    }
    return hits >= 2;
  }

  function auditCosmoTask(snapshot) {
    const snap = snapshot || {};
    const findings = [];

    const matchType = normalizeText(snap.matchType);
    const matchLower = matchType.toLowerCase();
    const comment = normalizeText(snap.matchTypeComments);
    const commentLower = comment.toLowerCase();
    const note = normalizeText(snap.notes);
    const noteLower = note.toLowerCase();
    const url = normalizeText(snap.competitorUrl);
    const searchKeyword = normalizeText(snap.searchKeyword);
    const availability = normalizeText(snap.availability);
    const pricePoint = normalizeText(snap.pricePoint);
    const brandCheck = normalizeText(snap.brandCheck);
    const sellerPublisher = normalizeText(snap.sellerPublisher);
    const reasonCodes = Array.isArray(snap.reasonCodes) ? snap.reasonCodes.map((r) => normalizeText(r)) : [];
    const reasonLower = reasonCodes.map((r) => r.toLowerCase());
    const explanation = normalizeText(snap.explanation);
    const refCount = typeof snap.refImageCount === 'number' ? snap.refImageCount : null;
    const compCount = typeof snap.compImageCount === 'number' ? snap.compImageCount : null;

    const addFinding = (severity, title, detail, fixAction) => {
      findings.push({ severity, title, detail, fixAction: fixAction || {} });
    };

    const isExact = matchLower === 'exact match';
    const isNoMatch = matchLower === 'no match' || matchLower === 'incorrect match';
    const isNotSure = matchLower === 'not sure';
    const isRefProblem = matchLower === 'reference page problem';
    const isCompProblem = matchLower === 'competitor page problem';

    const isComp404Comment = commentLower === 'competitor 404 error' || noteLower === 'comp 404';
    const isWm404Comment = commentLower === 'walmart 404 error' || noteLower === 'wm 404';

    // 1. Screenshot counts (§12.7)
    if (refCount !== null && refCount === 0) {
      addFinding(
        'error',
        'Falta captura de Walmart (Reference)',
        'No se detectaron imágenes en Reference listing images (§12.7 requiere captura de Walmart).',
        { tab: 'reassign', reassignIssueId: 'missing_ref_ss' }
      );
    }
    if (compCount !== null && !isRefProblem) {
      if (compCount === 0) {
        addFinding(
          'error',
          'Falta captura de Competidor',
          'No se detectaron imágenes en Competitor listing images (§12.7).',
          { tab: 'reassign', reassignIssueId: 'missing_comp_ss' }
        );
      } else if ((isNoMatch || isNotSure) && reasonLower.includes('item not available') && compCount < 3) {
        addFinding(
          'warn',
          'Verificar capturas para Not Found / Not Sure',
          `Se detectaron ${compCount} imagen(es) en Competitor. §12.7 pide 2 SS de Google Search + 1 SS de búsqueda en competidor para Item Not Available / Not Sure.`,
          { tab: 'reassign', reassignIssueId: 'missing_search_ss' }
        );
      }
    }

    // 2. Match Type Comments & Notes (Points 5-7 + §3)
    if (isExact) {
      if (comment !== 'Product and its attributes are matching') {
        addFinding(
          'error',
          'Punto 5: Comentario Exact Match no coincide',
          `En Exact Match debe decir exactamente "Product and its attributes are matching" (actual: "${comment || '(vacío)'}").`,
          { tab: 'reject', rejectIssueId: 'pt5_exact_wording' }
        );
      }
      if (note !== 'N/A' && note !== 'NA') {
        addFinding(
          'error',
          'Punto 5: Note debe ser N/A',
          `En Exact Match la Note obligatoria es "N/A" (actual: "${note || '(vacío)'}").`,
          { tab: 'reject', rejectIssueId: 'note_exact_na' }
        );
      }
    } else if (isRefProblem || isWm404Comment) {
      if (comment !== 'Walmart 404 error') {
        addFinding(
          'error',
          'Punto 7: Comentario Walmart 404 no exacto',
          `En Reference Page Problem (404) debe decir exactamente "Walmart 404 error" (actual: "${comment || '(vacío)'}").`,
          { tab: 'reject', rejectIssueId: 'pt7_wm404_wording' }
        );
      }
      if (note !== 'WM 404') {
        addFinding(
          'error',
          'Punto 7: Note debe ser WM 404',
          `En Walmart 404 la Note obligatoria es "WM 404" (actual: "${note || '(vacío)'}").`,
          { tab: 'reject', rejectIssueId: 'note_wm404' }
        );
      }
    } else if (isCompProblem || isComp404Comment) {
      if (comment !== 'Competitor 404 error') {
        addFinding(
          'error',
          'Punto 6: Comentario Competitor 404 no exacto',
          `En Competitor 404 debe decir exactamente "Competitor 404 error" (actual: "${comment || '(vacío)'}").`,
          { tab: 'reject', rejectIssueId: 'pt6_comp404_wording' }
        );
      }
      if (note !== 'Comp 404') {
        addFinding(
          'error',
          'Punto 6: Note debe ser Comp 404',
          `En Competitor 404 la Note obligatoria es "Comp 404" (actual: "${note || '(vacío)'}").`,
          { tab: 'reject', rejectIssueId: 'note_comp404' }
        );
      }
    } else if (isNoMatch) {
      const hasStandardPrefix =
        commentLower.startsWith('product attributes are different') ||
        commentLower.startsWith('products are different') ||
        commentLower.startsWith('item not available on competitor') ||
        /^different\s+.+\s+available\s+on\s+competitor/i.test(comment);
      const hasWmOcLines = /\bWM\s*:/i.test(comment) && /\bOC\s*:/i.test(comment);

      if (!comment) {
        addFinding(
          'error',
          'Falta Match type comment (§3)',
          'El campo Match type comments está vacío.',
          { tab: 'reject', rejectIssueId: 'sec3_incorrect_format' }
        );
      } else if (!hasStandardPrefix && !hasWmOcLines) {
        addFinding(
          'error',
          '§3: Falta frase estándar de Incorrect / No Match',
          `Debe usar "Product attributes are different" / "Products are Different" con formato WM:/OC: (actual: "${comment.slice(0, 80)}").`,
          { tab: 'reject', rejectIssueId: 'sec3_incorrect_format' }
        );
      } else if (hasWmOcLines && !hasStandardPrefix && !reasonLower.includes('item not available')) {
        addFinding(
          'warn',
          '§3: Sugerencia de encabezado en Match type comments',
          'Incluye "Product attributes are different" o "Products are Different" junto al desglose WM: / OC:.',
          { tab: 'reject', rejectIssueId: 'sec3_incorrect_format' }
        );
      }

      if (!note) {
        addFinding(
          'error',
          'Falta Note (§3.2)',
          'Cuando los productos no coinciden, Notes debe indicar la keyword del atributo (ej. Color, Size, Model) o N/A si es Not Found.',
          { tab: 'reject', rejectIssueId: 'note_keyword_format' }
        );
      } else if (commentLower.includes('item not available on competitor') && note !== 'N/A' && note !== 'NA') {
        addFinding(
          'error',
          '§3: Note en Not Found debe ser N/A',
          `Para "Item Not Available On Competitor" la Note debe ser "N/A" (actual: "${note}").`,
          { tab: 'reject', rejectIssueId: 'note_not_found_na' }
        );
      }
    } else if (isNotSure) {
      const hasNsPhrase =
        commentLower.includes('info not sufficient') ||
        commentLower.includes('no description available') ||
        commentLower.includes('multiple product variants');
      if (!comment || !hasNsPhrase) {
        addFinding(
          'error',
          '§3: Comentario Not Sure no estándar',
          'Usa el formato estándar de Not Sure ("Info not sufficient on competitor page", "Info not sufficient in reference page", "No Description available on Competitor page" o "Multiple product variants info available on competitor").',
          { tab: 'reject', rejectIssueId: 'not_sure_format' }
        );
      }
      if (!note) {
        addFinding(
          'error',
          'Falta Note en Not Sure',
          'Indica en Notes el atributo faltante o contradictorio usando la keyword oficial (ej. Size, Color).',
          { tab: 'reject', rejectIssueId: 'note_keyword_format' }
        );
      }
    }

    if (/\bexclusive\b/i.test(comment) || /\bexclusive\b/i.test(explanation)) {
      addFinding(
        'error',
        '§4.1: No mencionar marca exclusiva',
        'El comentario o explicación menciona "exclusive". §4.1 prohíbe marcar marcas como exclusivas del cliente.',
        { tab: 'reject', rejectIssueId: 'client_exclusive_comment' }
      );
    }

    // 3. Reason Code Tags (Guideline #5)
    if (isExact) {
      if (reasonLower.includes('item not available') || reasonLower.includes('variant available') || !reasonLower.includes('blank')) {
        addFinding(
          'error',
          'Lineamiento #5: Exact Match debe llevar Blank',
          `Exact Match (incluso Out of Stock) debe marcar "Blank" en Reason code tags (actual: ${reasonCodes.join(', ') || '(ninguno)'}).`,
          { tab: 'reject', rejectIssueId: 'rc_exact_blank' }
        );
      }
    } else if (isNoMatch) {
      if (reasonLower.includes('blank') && !reasonLower.includes('item not available') && !reasonLower.includes('variant available')) {
        addFinding(
          'error',
          'Reason Code incorrecto en No Match',
          'En No Match debe marcarse "Variant Available" o "Item Not Available", no "Blank".',
          { tab: 'reject', rejectIssueId: 'rc_variant_available' }
        );
      }
    }

    // 4. Competitor Listing Checks (NEW CV)
    if (isExact) {
      if (availability.toLowerCase() === 'na' || availability.toLowerCase() === 'n/a' || !availability) {
        addFinding(
          'error',
          'NEW CV: Availability en Exact Match',
          `En Exact Match Availability debe ser "Yes" (en stock) o "No" (agotado), no "${availability || 'vacío'}".`,
          { tab: 'reject', checkCorrection: { field: 'availability', from: availability || 'NA', to: 'Yes' } }
        );
      }
      if (pricePoint.toLowerCase() === 'na' || pricePoint.toLowerCase() === 'n/a' || !pricePoint) {
        addFinding(
          'error',
          'NEW CV: Price point en Exact Match',
          `En Exact Match Price point debe ser "Yes" o "No", no "${pricePoint || 'vacío'}".`,
          { tab: 'reject', checkCorrection: { field: 'pricePoint', from: pricePoint || 'NA', to: 'Yes' } }
        );
      }
      if (brandCheck.toLowerCase() !== 'yes') {
        addFinding(
          'warn',
          'NEW CV: Verificar Brand check en Exact Match',
          `En Exact Match la marca suele coincidir (Brand check: Yes; actual: "${brandCheck || 'vacío'}").`,
          { tab: 'reject', checkCorrection: { field: 'brandCheck', from: brandCheck, to: 'Yes' } }
        );
      }
      if (!sellerPublisher || sellerPublisher.toLowerCase() === 'na' || sellerPublisher.toLowerCase() === 'n/a') {
        addFinding(
          'error',
          'NEW CV: Seller / publisher en Exact Match',
          `En Exact Match Seller / publisher debe ser "Brand" o "Seller", no "${sellerPublisher || 'vacío'}".`,
          { tab: 'reject', checkCorrection: { field: 'sellerPublisher', from: sellerPublisher || 'NA', to: 'Seller' } }
        );
      }
    } else if (isNoMatch || isNotSure || isCompProblem) {
      if (availability && availability.toLowerCase() !== 'na' && availability.toLowerCase() !== 'n/a') {
        addFinding(
          'error',
          'NEW CV: Availability debe ser NA',
          `Cuando NO es Exact Match, Availability debe ser "NA" (actual: "${availability}").`,
          { tab: 'reject', checkCorrection: { field: 'availability', from: availability, to: 'NA' } }
        );
      }
      if (pricePoint && pricePoint.toLowerCase() !== 'na' && pricePoint.toLowerCase() !== 'n/a') {
        addFinding(
          'error',
          'NEW CV: Price point debe ser NA',
          `Sin Exact Match (o solo variante) no se valida precio; Price point debe ser "NA" (actual: "${pricePoint}").`,
          { tab: 'reject', checkCorrection: { field: 'pricePoint', from: pricePoint, to: 'NA' } }
        );
      }
      if (brandCheck.toLowerCase() === 'na' || brandCheck.toLowerCase() === 'n/a') {
        addFinding(
          'error',
          'NEW CV: Brand check solo es NA en Ref Error',
          'Brand check debe ser "Yes" o "No" (solo se usa "NA" cuando hay Reference Page Problem).',
          { tab: 'reject', checkCorrection: { field: 'brandCheck', from: brandCheck, to: 'Yes' } }
        );
      }
      if (sellerPublisher && sellerPublisher.toLowerCase() !== 'na' && sellerPublisher.toLowerCase() !== 'n/a') {
        addFinding(
          'error',
          'NEW CV: Seller / publisher debe ser NA',
          `En ${matchType || 'No Match'} (§12.5) Seller / publisher debe ser "NA" (actual: "${sellerPublisher}").`,
          { tab: 'reject', checkCorrection: { field: 'sellerPublisher', from: sellerPublisher, to: 'NA' } }
        );
      }
    } else if (isRefProblem) {
      for (const [label, val, fid] of [
        ['Availability', availability, 'availability'],
        ['Price point availability', pricePoint, 'pricePoint'],
        ['Brand check', brandCheck, 'brandCheck'],
        ['Seller / publisher', sellerPublisher, 'sellerPublisher'],
      ]) {
        if (val && val.toLowerCase() !== 'na' && val.toLowerCase() !== 'n/a') {
          addFinding(
            'error',
            `NEW CV: ${label} debe ser NA en Ref Error`,
            `En Reference Page Problem, ${label} debe ser "NA" (actual: "${val}").`,
            { tab: 'reject', checkCorrection: { field: fid, from: val, to: 'NA' } }
          );
        }
      }
    }

    // 5. Competitor URL check
    if (url) {
      const urlCheck = isApprovedMxCompetitorUrl(url);
      if (!urlCheck.valid) {
        if (urlCheck.reason === 'search_url') {
          addFinding(
            'error',
            'Competitor URL es de búsqueda',
            'Se pegó una URL de resultados de búsqueda; §12 exige pegar la URL directa del producto.',
            { tab: 'reject', rejectIssueId: 'url_not_direct' }
          );
        } else if (urlCheck.reason === 'out_of_scope') {
          addFinding(
            'error',
            'Competidor fuera de alcance (MX)',
            'La URL no pertenece a uno de los competidores mexicanos permitidos en el proyecto.',
            { tab: 'reject', rejectIssueId: 'url_not_mx' }
          );
        }
      }
    }

    // 6. Search keyword language (§12.4)
    if (searchKeyword && hasNonAsciiSpanishKeyword(searchKeyword)) {
      addFinding(
        'warn',
        '§12.4: Search keyword parece estar en español',
        `El campo Search keyword debe escribirse en inglés (detectado: "${searchKeyword.slice(0, 60)}").`,
        { tab: 'reject', rejectIssueId: 'search_keyword_not_en' }
      );
    }

    // Determine summary & recommendation
    const hasMissingSsError = findings.some((f) => f.fixAction && f.fixAction.tab === 'reassign' && f.severity === 'error');
    const hasRejectError = findings.some((f) => f.fixAction && f.fixAction.tab === 'reject' && f.severity === 'error');
    const hasWarn = findings.some((f) => f.severity === 'warn');

    let recommendedAction = 'approve';
    if (hasMissingSsError) {
      recommendedAction = 'reassign';
    } else if (hasRejectError || hasWarn) {
      recommendedAction = 'reject';
    }

    let summary = 'Sin errores automáticos detectados. Verifica manualmente los screenshots (idioma inglés, timestamp visible, sin pop-ups) y atributos antes de aprobar.';
    if (recommendedAction === 'reassign') {
      summary = 'Faltan capturas requeridas: revisa screenshots y reasigna si aplica.';
    } else if (findings.length > 0) {
      const errCount = findings.filter((f) => f.severity === 'error').length;
      const warnCount = findings.filter((f) => f.severity === 'warn').length;
      summary = `Se detectaron ${errCount} error(es) y ${warnCount} advertencia(s) en los campos del anotador. Recuerda también revisar visualmente los screenshots.`;
    }

    return {
      recommendedAction,
      summary,
      findings,
    };
  }

  const api = {
    SPARK_NOTE_KEYWORDS,
    SPARK_EXTRA_ATTRIBUTES,
    MATCH_TYPES,
    MX_IN_SCOPE_COMPETITORS,
    REASSIGN_SCREENSHOT_ISSUES,
    REASSIGN_POPUP_TYPES,
    REASSIGN_EXTRA_RECOMMENDATIONS,
    REJECT_MATCH_REASONS,
    REJECT_ISSUES,
    CHECK_FIELDS,
    APPROVE_CHECKLIST,
    APPROVE_TEMPLATES,
    ANNOTATOR_FIX_TEMPLATES,
    QC_QUICK_GUIDE_SECTIONS,
    buildReassignComment,
    buildRejectComment,
    buildApproveComment,
    buildAnnotatorFix,
    isApprovedMxCompetitorUrl,
    auditCosmoTask,
  };

  root.SparkQcCatalog = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
