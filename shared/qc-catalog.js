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
      enText: 'Screenshot is in Spanish (must be in English)',
    },
    {
      id: 'missing_timestamp',
      label: 'Sin timestamp visible',
      hint: 'Tabla #2–#3: Reasignar; fecha/hora del sistema deben ser legibles',
      enText: 'Screenshot is missing a visible timestamp',
    },
    {
      id: 'popups_blocking',
      label: 'Pop-ups tapando info / vendedor',
      hint: '02/12: Pop-ups pequeños que NO tapen título, imagen, descripción, PDP ni info del vendedor son aceptables; si bloquean producto o vendedor → reasignar',
      enText: 'Pop-ups/banners are blocking product or seller info',
    },
    {
      id: 'blurry_unreadable',
      label: 'Borroso / cortado / ilegible',
      hint: 'Todos los screenshots deben ser claros y legibles',
      enText: 'Screenshot is blurry, cropped, or unreadable',
    },
    {
      id: 'missing_info',
      label: 'Falta info clave del producto',
      hint: 'Deben verse título, imagen, precio y especificaciones clave',
      enText: 'Key product info (title, image, price, or specs) is not visible',
    },
    {
      id: 'missing_ref_ss',
      label: 'Falta captura de Walmart (Ref)',
      hint: '§12.7: Reference images requeridas en toda tarea',
      enText: 'Missing Walmart reference screenshot',
    },
    {
      id: 'missing_comp_ss',
      label: 'Falta captura de Competidor',
      hint: '§12.7: Competitor images requeridas salvo Reference Page Problem',
      enText: 'Missing competitor screenshot',
    },
    {
      id: 'missing_search_ss',
      label: 'Falta captura de búsqueda (1 Google + 1 OC)',
      hint: '02/12: En Not Found / Not Sure se requiere 1 screenshot de Google y 1 de OC (múltiples de búsqueda NO son requeridas)',
      enText: 'Missing required search screenshot (1 Google screenshot and 1 OC screenshot are needed)',
    },
    {
      id: 'extra_ss_exact',
      label: 'Capturas de más (Exact Match: solo 1 SS)',
      hint: '§12.7: Exact Match solo requiere 1 screenshot del producto competidor (reasignar)',
      enText: 'Only 1 competitor product screenshot is necessary for an Exact Match (remove extra screenshots)',
    },
    {
      id: 'extra_ss_variant',
      label: 'Capturas de más (Variante: solo SS del producto)',
      hint: 'Solo se necesita la imagen del producto competidor que es variante de la referencia (reasignar)',
      enText: 'Only the image of the competing product is necessary, which is a variant of the reference (remove extra screenshots)',
    },
    {
      id: 'extra_ss_not_found_ns',
      label: 'Capturas de más (Not Found / Not Sure: 1 Google + 1 OC)',
      hint: '02/12: En Not Found / Not Sure solo se requiere 1 screenshot de Google y 1 de OC; quitar capturas extra (reasignar)',
      enText: 'Extra screenshots uploaded for Not Found/Not Sure (only 1 Google screenshot and 1 OC screenshot are needed; remove extra screenshots)',
    },
    {
      id: 'extra_ss_general',
      label: 'Imágenes de más / innecesarias',
      hint: 'Se adjuntaron más screenshots de los requeridos o repetidos (reasignar)',
      enText: 'More screenshots than necessary were uploaded; please keep only the required product image(s)',
    },
    {
      id: 'unexpanded_menus',
      label: 'Faltó desplegar menús / especificaciones',
      hint: '02/12: Abrir la publicación exacta y desplegar todos los menús/acordeones relevantes antes de capturar (reasignar)',
      enText: 'Open the exact product listing and expand every relevant drop-down/menu before taking the screenshot',
    },
    {
      id: 'missing_warnings',
      label: 'Faltan advertencias del producto',
      hint: '02/12: Incluir advertencias del producto en el screenshot (detalles de garantía NO son requeridos)',
      enText: 'Product warnings are missing from the screenshot (warranty details are not required)',
    },
    {
      id: 'google_lens_not_fullpage',
      label: 'Google Lens sin pantalla completa',
      hint: '02/12: Al usar Google Lens se requiere captura de página completa',
      enText: 'Google Lens screenshot must be a full-page screenshot',
    },
  ]);

  const REASSIGN_POPUP_TYPES = Object.freeze([
    { id: 'zip', label: 'Código postal (ZIP)', enText: 'ZIP code' },
    { id: 'cookies', label: 'Cookies', enText: 'cookies' },
    { id: 'location', label: 'Ubicación de tienda', enText: 'location banner' },
    { id: 'promo', label: 'Promociones / banners', enText: 'promos' },
    { id: 'login', label: 'Ventana de login / registro', enText: 'login modal' },
  ]);

  const REASSIGN_EXTRA_RECOMMENDATIONS = Object.freeze([
    {
      id: 'recheck_rubric',
      label: 'Revisar también Match Type / rúbrica',
      enText: 'review Match type',
    },
    {
      id: 'recheck_comment_note',
      label: 'Revisar formato de comentarios y Notes',
      enText: 'check Match type comments & Notes format',
    },
    {
      id: 'recheck_newcv',
      label: 'Revisar Competitor Listing Checks',
      enText: 'verify Competitor listing checks',
    },
    {
      id: 'recheck_reason_code',
      label: 'Verificar Blank vs Item Not Available',
      enText: 'check Reason code (Blank for Exact Match/OOS)',
    },
  ]);

  const REJECT_MATCH_REASONS = Object.freeze([
    {
      id: 'exact_even_oos',
      label: 'Exact Match aunque esté Out of Stock',
      enText: 'exact product matches — still Exact Match when Out of Stock',
    },
    {
      id: 'attr_mismatch',
      label: 'Atributos no coinciden (WM vs OC)',
      enText: 'key attributes differ',
    },
    {
      id: 'missing_attr',
      label: 'Atributos faltantes / ambiguos (Not Sure)',
      enText: 'key attributes are missing/ambiguous',
    },
    {
      id: 'condition_mismatch',
      label: 'Condición distinta (New vs Refurbished/Used)',
      enText: 'condition differs — New vs Refurbished/Used/Open Box',
    },
    {
      id: 'brand_vs_seller',
      label: 'Es vendedor/revendedor (Seller), no marca distinta',
      enText: 'competitor is a Seller of the same brand, not a different manufacturer',
    },
    {
      id: 'size_tolerance',
      label: 'Tolerancia de tamaño (§1.1)',
      enText: 'per size tolerance rules',
    },
    {
      id: 'page_404',
      label: 'Página 404 / redirección / búsqueda',
      enText: 'page returns 404/redirect/search results',
    },
    {
      id: 'assembled_vs_product_dim',
      label: '02/12: Product dim vs Assembled dim → Not Sure',
      enText: 'one page lists product dimensions and the other lists only assembled dimensions',
    },
    {
      id: 'unselected_size',
      label: '02/12: Sin talla seleccionada en OC → Not Sure',
      enText: 'no size is selected on the competitor page (Size is critical)',
    },
    {
      id: 'assorted_unconfirmed',
      label: '02/12: Surtido / portadas al azar → Not Sure',
      enText: 'assorted item/cover design where color or design cannot be confirmed on both pages',
    },
  ]);

  const REJECT_ISSUES = Object.freeze([
    // comments
    {
      id: 'pt5_exact_wording',
      group: 'comments',
      label: 'Punto 5: Exact Match texto exacto',
      hint: '"Product and its attributes are matching" sin texto extra (no usar §12.2)',
      enText: 'Match type comments: use exact wording "Product and its attributes are matching" (no extra text)',
    },
    {
      id: 'pt6_comp404_wording',
      group: 'comments',
      label: 'Punto 6: Competitor 404 texto exacto',
      hint: '"Competitor 404 error" sin texto extra',
      enText: 'Match type comments: use exact wording "Competitor 404 error" (no extra text)',
    },
    {
      id: 'pt7_wm404_wording',
      group: 'comments',
      label: 'Punto 7: Walmart 404 texto exacto',
      hint: '"Walmart 404 error" sin texto extra',
      enText: 'Match type comments: use exact wording "Walmart 404 error" (no extra text)',
    },
    {
      id: 'sec3_incorrect_format',
      group: 'comments',
      label: '§3: Formato Incorrect/No Match (WM:/OC:)',
      hint: '"Product attributes are different (WM: ... , OC: ...)" o "Products are Different"',
      enText: 'Match type comments: follow Section 3 format ("Product attributes are different (WM: ..., OC: ...)" / "Products are Different")',
    },
    {
      id: 'not_found_format',
      group: 'comments',
      label: '§3: Formato Not Found estándar',
      hint: '"Item Not Available On Competitor", "Different Model/Size/Color & Count Available On Competitor"',
      enText: 'Match type comments: use standard Not Found format ("Item Not Available On Competitor" or "Different Model/Size/Color & Count Available On Competitor")',
    },
    {
      id: 'not_sure_format',
      group: 'comments',
      label: '§3: Formato Not Sure estándar',
      hint: '"Info not sufficient on competitor/reference page", "No Description...", "Multiple product variants..."',
      enText: 'Match type comments: use standard Not Sure wording (e.g., "Info not sufficient on competitor page")',
    },
    {
      id: 'client_exclusive_comment',
      group: 'comments',
      label: '§4.1: Quitada mención "exclusive"',
      hint: 'No marcar marcas como exclusivas del cliente en el comentario',
      enText: 'Removed "exclusive" brand mention from comment (§4.1)',
    },

    // notes
    {
      id: 'note_exact_na',
      group: 'notes',
      label: 'Punto 5: Note = N/A (Exact Match)',
      hint: 'Exact Match siempre lleva Note = N/A',
      enText: 'Notes: set to "N/A" (Exact Match)',
    },
    {
      id: 'note_comp404',
      group: 'notes',
      label: 'Punto 6: Note = Comp 404',
      hint: 'Competitor 404 error siempre lleva Note = Comp 404',
      enText: 'Notes: set to "Comp 404"',
    },
    {
      id: 'note_wm404',
      group: 'notes',
      label: 'Punto 7: Note = WM 404',
      hint: 'Walmart 404 error siempre lleva Note = WM 404',
      enText: 'Notes: set to "WM 404"',
    },
    {
      id: 'note_not_found_na',
      group: 'notes',
      label: '§3: Note = N/A (Not Found)',
      hint: 'Unavailable / Not found lleva Note = N/A',
      enText: 'Notes: set to "N/A" (Not Found)',
    },
    {
      id: 'note_keyword_format',
      group: 'notes',
      label: '§3.2: Note con keyword oficial (|)',
      hint: 'Color, Size, Model, Count, Pack, etc., unidos con |',
      enText: 'Notes: use official attribute keyword(s) joined with "|"',
    },

    // reason_code
    {
      id: 'rc_exact_blank',
      group: 'reason_code',
      label: 'Lineamiento #5: Exact Match → Blank',
      hint: 'Exact Match (disponible o Out of Stock) usa Blank, NUNCA Item Not Available',
      enText: 'Reason code: set to "Blank" (Exact Match/OOS uses Blank, not Item Not Available)',
    },
    {
      id: 'rc_item_not_available',
      group: 'reason_code',
      label: 'Lineamiento #5: Item Not Available',
      hint: 'Solo cuando no existe el producto exacto en el competidor',
      enText: 'Reason code: set to "Item Not Available" (exact item not found)',
    },
    {
      id: 'rc_variant_available',
      group: 'reason_code',
      label: 'Lineamiento #5: Variant Available',
      hint: 'Existe una variante (talla, color, sabor, aroma, count u onzas)',
      enText: 'Reason code: set to "Variant Available" (only a variant exists)',
    },

    // search_url
    {
      id: 'url_not_direct',
      group: 'search_url',
      label: 'URL de búsqueda → URL directa',
      hint: 'No pegar URL de resultados de búsqueda; usar el enlace directo al producto',
      enText: 'Competitor URL: use direct product URL, not search results',
    },
    {
      id: 'url_not_mx',
      group: 'search_url',
      label: 'Competidor fuera de alcance (solo MX)',
      hint: 'Solo sitios mexicanos permitidos; US/CA/CN están fuera de alcance',
      enText: 'Competitor URL: must be an approved MX competitor (US/CA/CN out of scope)',
    },
    {
      id: 'url_not_google_not_found',
      group: 'search_url',
      label: 'Not Found / Not Sure → Google.com',
      hint: '§12: En CV usar google.com cuando no hay producto exacto ni variante aplicable',
      enText: 'Competitor URL: set to Google.com for Not Found/Not Sure/Ref error',
    },
    {
      id: 'search_query_strategy',
      group: 'search_url',
      label: '02/12: Buscar marca + título exacto primero',
      hint: 'Buscar primero con marca exacta y título original sin traducir (keywords en español SÍ son válidas)',
      enText: 'Search should use exact brand name and original product title first (Spanish keywords are allowed; try related/brand searches only if not found)',
    },
    {
      id: 'search_keyword_use_spanish',
      group: 'search_url',
      label: '02/12: Poner Search keyword en español (original)',
      hint: 'Usar la keyword / título original en español del producto sin traducirlo al inglés',
      enText: 'Search keyword: use the original Spanish product title/brand instead of an English translation',
    },
    {
      id: 'search_source_wrong',
      group: 'search_url',
      label: 'Source of search corregido (§12.4)',
      hint: 'Marcar los métodos reales usados (sin usar LLMs para Exact Match)',
      enText: 'Source of search: updated to match search methods used',
    },
    {
      id: 'explanation_incomplete',
      group: 'search_url',
      label: 'Explanation corregida (§12.6)',
      hint: 'Justificar atributo por atributo en inglés',
      enText: 'Explanation: updated to reflect attribute comparison',
    },

    // policy
    {
      id: 'ignored_non_comparable',
      group: 'policy',
      label: '§4.6: Ignorar precio/reseñas/1P-3P/# imágenes',
      hint: 'No comparar precio, reseñas, 1P/3P ni # de imágenes (dimensiones ensambladas siguen regla 02/12)',
      enText: 'Ignored price, reviews, seller type (1P/3P), and image count/angle (§4.6)',
    },
    {
      id: 'assembled_dimensions_rule',
      group: 'policy',
      label: '02/12: Dimensiones (Product vs Assembled)',
      hint: '1 lado product dim + otro assembled dim → Not Sure; ambos assembled → comparar',
      enText: 'Dimensions rule: product vs assembled-only dimensions is Not Sure; if both pages show assembled dimensions, compare them',
    },
    {
      id: 'val_no_select_option',
      group: 'policy',
      label: '02/12: Val: no seleccionar talla/cantidad',
      hint: 'Validation: no elegir talla/cantidad si no viene seleccionada; CV: permitido (la captura es prueba)',
      enText: 'In Validation tasks, do not manually select unselected size/quantity on the competitor page (allowed in CV tasks; screenshot is proof)',
    },
    {
      id: 'attribute_priority',
      group: 'policy',
      label: '02/12: Prioridad atributo según producto',
      hint: 'Playeras priorizan imagen (diseño); la mayoría priorizan título y descripción',
      enText: 'Attribute priority depends on product type (e.g., T-shirts rely on images for design; most other products rely on title and description)',
    },
    {
      id: 'mandatory_cat_attrs',
      group: 'policy',
      label: '§7: Atributos obligatorios de categoría',
      hint: 'Jewelry, Furniture, Apparel/Shoes, Toys, Tyres, Mattresses, TVs, Cell phones, Grills',
      enText: 'Evaluated per Section 7 mandatory category attributes',
    },
    {
      id: 'brand_manufacturer',
      group: 'policy',
      label: '§4.1: Compatible / repuesto de otro fabricante',
      hint: 'Productos de otra marca ("compatible con" / "repuesto para") son No Match directo',
      enText: "Competitor item is another manufacturer's compatible/replacement product (§4.1)",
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
    'Screenshots en inglés, legibles, con timestamp visible, menús desplegados, advertencias visibles (garantía no requerida) y sin pop-ups que tapen título/imagen/descripción/PDP o vendedor (pop-ups pequeños fuera de esa info son aceptables).',
    'Match Type correcto (Exact Match incluye agotados; 404/redirecciones marcados como Page Problem).',
    'Puntos 5–7 exactos: Exact Match ("Product and its attributes are matching" / N/A), Comp 404 ("Competitor 404 error" / Comp 404), WM 404 ("Walmart 404 error" / WM 404) sin texto extra.',
    'Incorrect / No Match sigue Sección 3 V3 ("WM: ... , OC: ...") y Note usa keyword oficial con "|".',
    'Reason code tags: Blank para Exact Match (incluso Out of Stock); Item Not Available solo si no existe el producto exacto; Variant Available si hay variante.',
    'Checks, URL directa MX, regla de talla/surtido/dimensiones (02/12) correctos; la captura es prueba de la selección y las keywords en español NO son error.',
  ]);

  const APPROVE_TEMPLATES = Object.freeze([
    {
      id: 'approve_standard',
      label: 'Aprobación estándar completa',
      text: 'All screenshots, Match type, comments, Notes, and listing checks are correct.',
    },
    {
      id: 'approve_exact_oos',
      label: 'Aprobado — Exact Match (Out of Stock + Blank)',
      text: 'Verified Exact Match (OOS): Point 5 comment, Note (N/A), Availability (No), Reason code (Blank), and screenshots are correct.',
    },
    {
      id: 'approve_no_match',
      label: 'Aprobado — No Match / Variante correcta',
      text: 'Verified No Match: Section 3 format, Note keyword, checks (NA / Brand check), and search screenshots are complete.',
    },
    {
      id: 'approve_404',
      label: 'Aprobado — 404 (Puntos 6–7)',
      text: 'Verified 404 classification, exact Point 6/7 wording, Note, and error screenshot.',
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
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · Reason code: Item Not Available · 1 SS de Google + 1 SS de OC (02/12)',
    },
    {
      id: 'fix_nf_diff_model',
      category: 'Not Found · §3',
      label: 'Different Model Available On Competitor',
      hint: 'Solo otro modelo en OC · Note: N/A · Reason Code: Item Not Available',
      baseText: 'Different Model Available On Competitor',
      exactWordingOnly: false,
      fixedNote: 'N/A',
      supportsAttributes: true,
      defaultAttributes: [],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · Reason code: Item Not Available · 1 SS Google + 1 SS OC',
    },
    {
      id: 'fix_nf_diff_size',
      category: 'Not Found · §3',
      label: 'Different Size Available On Competitor',
      hint: 'Solo otra talla/tamaño en OC · Note: N/A · Reason Code: Variant Available',
      baseText: 'Different Size Available On Competitor',
      exactWordingOnly: false,
      fixedNote: 'N/A',
      supportsAttributes: true,
      defaultAttributes: [],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · Reason code: Variant Available',
    },
    {
      id: 'fix_nf_diff_color_count',
      category: 'Not Found · §3',
      label: 'Different Color & Count Available On Competitor',
      hint: 'Solo otro color y count en OC · Note: N/A · Reason Code: Variant Available',
      baseText: 'Different Color & Count Available On Competitor',
      exactWordingOnly: false,
      fixedNote: 'N/A',
      supportsAttributes: true,
      defaultAttributes: [],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · Reason code: Variant Available',
    },
    {
      id: 'fix_nf_diff_custom',
      category: 'Not Found · §3',
      label: 'Different [Atributo(s)] Available On Competitor',
      hint: 'Constructor dinámico Not Found (ej. Color, Pack, Color & Pack) · Note: N/A',
      baseText: 'Different Attribute Available On Competitor',
      notFoundDiffTemplate: true,
      exactWordingOnly: false,
      fixedNote: 'N/A',
      supportsAttributes: true,
      defaultAttributes: [{ attr: 'Color', wm: '', oc: '' }],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · Reason code: Variant Available o Item Not Available',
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
      hint: 'Faltan atributos clave o descripción en página competidora · 1 SS de Google + 1 SS de OC (02/12)',
      baseText: 'Info not sufficient on competitor page',
      exactWordingOnly: false,
      supportsAttributes: true,
      defaultAttributes: [{ attr: 'Size', wm: '', oc: '' }],
      newCvGuide: 'Availability: NA · Price point: NA · Brand check: Yes/No · Seller/publisher: NA · 1 SS de Google + 1 SS de OC (02/12)',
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
      text: 'Si el screenshot está en español (Tabla #1), le falta el timestamp (Tabla #2–#3), tiene pop-ups que tapen título/imagen/descripción/PDP o vendedor (pop-ups pequeños fuera de esa info son aceptables), faltan advertencias del producto (garantía no requerida), menús/desplegables sin abrir, Google Lens sin página completa o capturas de más: reasigna sin revisar rúbricas. Al recibir reasignación, el anotador debe revisar TODOS los atributos y observaciones.',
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
      title: '6. Reglas clave del PDF (Alcance MX, Ignorados, Capturas)',
      text: '• Competidores MX permitidos únicamente (US/CA/CN fuera de alcance).\n• URL directa al producto (no URL de búsqueda).\n• Ignorar precio, reseñas, 1P/3P y # de imágenes (§4.6).\n• Not Found / Not Sure: 1 screenshot de Google y 1 de OC son suficientes; múltiples de búsqueda NO son requeridas (02/12).',
    },
    {
      title: '7. Updates 02/12/2026 (Búsqueda · Dimensiones · Surtidos/Ropa · Prioridad)',
      text: '• Búsqueda: buscar primero con marca exacta y título original (SIN traducir). Los QCs NO deben marcar keywords en español como error.\n• Dimensiones: 1 lado product dim + otro assembled dim → Not Sure; ambos assembled → comparar y decidir con los demás atributos.\n• Surtidos/Cuadernos/Ropa: surtido al azar sin confirmar color o portadas variadas → Not Sure; cuaderno liso mismo # páginas y color → Exact Match.\n• Talla: crítica — sin talla seleccionada en OC → Not Sure. Validation: no seleccionar talla/cantidad; CV: sí permitido. El screenshot es prueba de lo seleccionado.\n• Prioridad de atributos: depende del producto (playeras → imagen por el diseño; la mayoría → título y descripción).',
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

  function appendThankYou(text, separator = ' ') {
    const clean = normalizeText(text);
    if (!clean) return '';
    if (/(?:^|\b)(?:thank\s+you|thanks)[.!]?$/i.test(clean)) {
      return clean;
    }
    return `${clean}${separator}Thank you.`;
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
          issuePhrases.push(`Pop-ups/banners (${joinEnglishList(popups)}) are blocking product or seller info`);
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
        issuePhrases.push(`Pop-ups/banners (${joinEnglishList(popups)}) are blocking product or seller info`);
      }
    }

    const sentences = [];
    if (issuePhrases.length > 0) {
      const formattedIssues = issuePhrases.map((phrase, idx) =>
        idx === 0 ? capitalizeFirst(phrase) : phrase.charAt(0).toLowerCase() + phrase.slice(1)
      );
      sentences.push(`${formattedIssues.join('; ')}.`);
    }

    if (includeResubmitReminder && (issuePhrases.length > 0 || extraRecIds.length > 0 || customNote)) {
      sentences.push(
        'Please upload only the required clear English screenshot(s) without pop-ups blocking product or seller info, with the timestamp visible, and re-check all attributes before resubmitting.'
      );
    }

    const extraPhrases = extraRecIds
      .map((id) => REASSIGN_EXTRA_RECOMMENDATIONS.find((r) => r.id === id))
      .filter(Boolean)
      .map((r) => r.enText);
    if (extraPhrases.length > 0) {
      sentences.push(`Also please ${joinEnglishList(extraPhrases)}.`);
    }

    if (customNote) {
      sentences.push(ensurePeriod(customNote));
    }

    return appendThankYou(sentences.join(' '));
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
    const reasons = matchReasonIds
      .map((id) => REJECT_MATCH_REASONS.find((r) => r.id === id))
      .filter(Boolean)
      .map((r) => r.enText);
    const attrDiffs = attributes
      .filter((r) => r.attr || r.wm || r.oc)
      .map((r) => {
        const name = r.attr || 'Attribute';
        if (r.wm || r.oc) {
          return `${name}: WM ${r.wm || 'N/A'} vs OC ${r.oc || 'N/A'}`;
        }
        return name;
      });
    const detailParts = [...reasons, ...attrDiffs];

    if (toType && fromType && fromType !== toType) {
      let clause = `Match type: ${fromType} → ${toType}`;
      if (detailParts.length > 0) {
        clause += ` (${detailParts.join('; ')})`;
      }
      clauses.push(ensurePeriod(clause));
    } else if (detailParts.length > 0) {
      let clause = 'Rubric';
      if (reasons.length > 0 && attrDiffs.length > 0) {
        clause = `Rubric: ${reasons.join('; ')} (${attrDiffs.join('; ')})`;
      } else if (reasons.length > 0) {
        clause = `Rubric: ${reasons.join('; ')}`;
      } else {
        clause = `Attributes: ${attrDiffs.join('; ')}`;
      }
      clauses.push(ensurePeriod(clause));
    }

    // 2. Standard selected issues (comments, notes, reason codes, search/url, policy)
    for (const id of issueIds) {
      const item = REJECT_ISSUES.find((x) => x.id === id);
      if (!item) continue;
      if (id === 'note_keyword_format' && correctedNote) {
        clauses.push(`Notes: set to "${correctedNote}" (official keyword format).`);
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
      clauses.push(`Notes: set to "${correctedNote}".`);
    }

    // 3. Competitor Listing Checks corrections
    const checkParts = [];
    for (const field of CHECK_FIELDS) {
      const corr = checkCorrections[field.id];
      if (!corr) continue;
      const toVal = normalizeText(corr.to);
      const fromVal = normalizeText(corr.from);
      if (!toVal) continue;
      const shortLabel = field.id === 'pricePoint' ? 'Price point' : field.label;
      if (fromVal && fromVal !== toVal) {
        checkParts.push(`${shortLabel} (${fromVal} → ${toVal})`);
      } else {
        checkParts.push(`${shortLabel} → ${toVal}`);
      }
    }
    if (checkParts.length > 0) {
      clauses.push(`Checks: ${checkParts.join(', ')}.`);
    }

    // 4. Custom note
    if (customNote) {
      clauses.push(ensurePeriod(customNote));
    }

    if (!clauses.length) return '';
    if (formatStyle === 'bullets') {
      return appendThankYou(clauses.map((c) => `- ${c}`).join('\n'), '\n');
    }
    return appendThankYou(clauses.join(' '), ' ');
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
    if (!parts.length) return '';
    return appendThankYou(parts.join(' '));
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
    let resolvedBase = tpl.baseText;
    if (tpl.notFoundDiffTemplate) {
      const seenAttr = new Set();
      const attrNames = [];
      for (const r of rows) {
        if (!r.attr) continue;
        const key = r.attr.toLowerCase();
        if (seenAttr.has(key)) continue;
        seenAttr.add(key);
        attrNames.push(r.attr);
      }
      if (attrNames.length > 0) {
        resolvedBase = `Different ${attrNames.join(' & ')} Available On Competitor`;
      }
    }

    let comment = resolvedBase;
    if (!tpl.exactWordingOnly) {
      const comparableRows = rows.filter((r) => r.wm || r.oc);
      if (comparableRows.length > 0) {
        const wmPairs = comparableRows.map((r) => `${r.attr || 'Attribute'} is ${r.wm || 'not mentioned'}`);
        const ocPairs = comparableRows.map((r) => `${r.attr || 'Attribute'} is ${r.oc || 'not mentioned'}`);
        if (outOfStockWm) wmPairs.push('Out of stock');
        if (outOfStockOc) ocPairs.push('Out of stock');

        if (style === 'multi') {
          const baseWithPeriod = ensurePeriod(resolvedBase);
          comment = `WM: ${wmPairs.join(', ')}.\nOC: ${ocPairs.join(', ')}.\n${baseWithPeriod}`;
        } else {
          comment = `${resolvedBase} (WM: ${wmPairs.join(' | ')}, OC: ${ocPairs.join(' | ')})`;
        }
      } else if (outOfStockWm || outOfStockOc) {
        const oosSides = [];
        if (outOfStockWm) oosSides.push('WM: Out of stock');
        if (outOfStockOc) oosSides.push('OC: Out of stock');
        comment = `${resolvedBase} (${oosSides.join(', ')})`;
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
    } else if (
      tpl.id === 'fix_nf_diff_model' ||
      tpl.id === 'fix_nf_diff_size' ||
      tpl.id === 'fix_nf_diff_color_count' ||
      tpl.id === 'fix_nf_diff_custom'
    ) {
      const compParts = rows
        .filter((r) => r.attr && (r.wm || r.oc))
        .map((r) => `${r.attr} (WM: ${r.wm || 'not mentioned'} vs OC: ${r.oc || 'not mentioned'})`);
      const detailLabel =
        tpl.id === 'fix_nf_diff_model'
          ? 'only a different model'
          : tpl.id === 'fix_nf_diff_size'
            ? 'only a different size'
            : tpl.id === 'fix_nf_diff_color_count'
              ? 'only a different color/count'
              : `only a different ${rows.map((r) => r.attr).filter(Boolean).join(' & ') || 'variant/attribute'}`;
      explanation = compParts.length
        ? `Searched competitor site and Google — exact Walmart product was not found; ${detailLabel} is available (${compParts.join(', ')}).`
        : `Searched competitor site and Google — exact Walmart product was not found; ${detailLabel} is available on competitor.`;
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
          'No se detectaron imágenes en Competitor listing images.',
          { tab: 'reassign', reassignIssueId: 'missing_comp_ss' }
        );
      } else if (isExact && compCount > 2) {
        addFinding(
          'error',
          'Capturas de más en Exact Match (02/12)',
          `Se detectaron ${compCount} imágenes en Competitor. Para Exact Match solo se requiere la captura del producto (y como máximo 1 de primeros resultados si aplica).`,
          { tab: 'reassign', reassignIssueId: 'extra_ss_exact' }
        );
      } else if (isExact && compCount === 2) {
        addFinding(
          'warn',
          'Verificar capturas en Exact Match (02/12)',
          'Se detectaron 2 imágenes en Competitor. Verifica si una corresponde a los primeros resultados de búsqueda (permitido: 1 SS de resultados + 1 SS del producto); si son del mismo producto o sobran, reasigna.',
          { tab: 'reassign', reassignIssueId: 'extra_ss_exact' }
        );
      } else if (isNoMatch && reasonLower.includes('variant available') && compCount > 2) {
        addFinding(
          'warn',
          'Posibles capturas de más en Variante',
          `Se detectaron ${compCount} imágenes en Competitor. 1 SS de resultados de búsqueda es suficiente; si hay capturas extra innecesarias, reasigna para limpiarlas.`,
          { tab: 'reassign', reassignIssueId: 'extra_ss_variant' }
        );
      } else if (((isNoMatch && reasonLower.includes('item not available')) || isNotSure) && compCount > 2) {
        addFinding(
          'error',
          'Capturas de más en Not Found / Not Sure (1 Google + 1 OC)',
          `Se detectaron ${compCount} imágenes en Competitor. Para Not Found / Not Sure solo se requiere 1 screenshot de Google y 1 de OC; reasigna para limpiar capturas extra.`,
          { tab: 'reassign', reassignIssueId: 'extra_ss_not_found_ns' }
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
      } else if (
        (commentLower.includes('item not available on competitor') ||
          /^different\s+.+\s+available\s+on\s+competitor/i.test(comment)) &&
        note !== 'N/A' &&
        note !== 'NA'
      ) {
        addFinding(
          'error',
          '§3: Note en Not Found debe ser N/A',
          `Para comentarios estándar de Not Found ("${comment.slice(0, 60)}") la Note debe ser "N/A" (actual: "${note}").`,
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

    // Determine summary & recommendation
    const hasReassignError = findings.some((f) => f.fixAction && f.fixAction.tab === 'reassign' && f.severity === 'error');
    const hasReassignWarn = findings.some((f) => f.fixAction && f.fixAction.tab === 'reassign' && f.severity === 'warn');
    const hasRejectError = findings.some((f) => f.fixAction && f.fixAction.tab === 'reject' && f.severity === 'error');
    const hasRejectWarn = findings.some((f) => f.fixAction && f.fixAction.tab === 'reject' && f.severity === 'warn');

    let recommendedAction = 'approve';
    if (hasReassignError) {
      recommendedAction = 'reassign';
    } else if (hasRejectError || hasRejectWarn) {
      recommendedAction = 'reject';
    } else if (hasReassignWarn) {
      recommendedAction = 'reassign';
    }

    let summary = 'Sin errores automáticos detectados. Verifica manualmente los screenshots (idioma inglés, timestamp visible, menús desplegados, advertencias y sin pop-ups que tapen producto/vendedor) y atributos antes de aprobar.';
    if (recommendedAction === 'reassign') {
      summary = 'Problema detectado en la cantidad de capturas: revisa screenshots y reasigna si aplica.';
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
