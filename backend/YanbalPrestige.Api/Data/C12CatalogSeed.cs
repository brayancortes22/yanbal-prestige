using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Data;

/// <summary>
/// Semillero oficial Campaña C12 | 2026 ("Navidad Yanbal: Donde florecen los sueños")
/// y limpieza segura de referencias sintéticas de pruebas de estrés (k6 / batch).
/// </summary>
public static class C12CatalogSeed
{
    private record C12Item(
        string Code,
        string Name,
        string Category,
        decimal Price,
        decimal? OriginalPrice,
        string Image,
        string Description,
        string? Badge,
        string UsageStepsJson,
        string ConsultantTip
    );

    public static async Task EnsureCategoriesAndCleanLegacyAsync(AppDbContext context)
    {
        var desiredCategories = new List<ProductCategory>
        {
            new() { Code = "rostro", Label = "Tratamiento Facial", Order = 1, IsActive = true },
            new() { Code = "solar", Label = "Protección Solar", Order = 2, IsActive = true },
            new() { Code = "perfumes", Label = "Perfumería Fina", Order = 3, IsActive = true },
            new() { Code = "maquillaje", Label = "Maquillaje", Order = 4, IsActive = true },
            new() { Code = "joyeria", Label = "Joyería Fina", Order = 5, IsActive = true },
            new() { Code = "cuidado", Label = "Cuidado Personal", Order = 6, IsActive = true },
            new() { Code = "hombre", Label = "Mundo Hombre", Order = 7, IsActive = true },
            new() { Code = "ninos", Label = "Bebés & Niños", Order = 8, IsActive = true }
        };

        var existingCats = await context.ProductCategories.ToDictionaryAsync(c => c.Code);
        foreach (var cat in desiredCategories)
        {
            if (existingCats.TryGetValue(cat.Code, out var existing))
            {
                existing.Label = cat.Label;
                existing.Order = cat.Order;
                existing.IsActive = true;
            }
            else
            {
                await context.ProductCategories.AddAsync(cat);
            }
        }
        await context.SaveChangesAsync();

        // Normalizar categorías antiguas si existieran en MySQL.
        var legacySolar = await context.Products.Where(p => p.Category == "solares").ToListAsync();
        foreach (var p in legacySolar) p.Category = "solar";

        var legacyPerf = await context.Products.Where(p => p.Category == "perfumeria").ToListAsync();
        foreach (var p in legacyPerf) p.Category = "perfumes";

        // Limpiar referencias sintéticas de carga (SKU-BAT-*, SKU-K6-*) y demo vieja
        // respetando estrictamente la FK fk_items_producto.
        var dummyCandidates = await context.Products
            .Where(p =>
                p.Code.StartsWith("SKU-BAT-") ||
                p.Code.StartsWith("SKU-K6-") ||
                p.Id.StartsWith("batch-") ||
                p.Id.StartsWith("k6-") ||
                p.Id == "extracto-divino" ||
                p.Id == "suero-antioxidante" ||
                p.Id == "libertage-nocturne")
            .ToListAsync();

        if (dummyCandidates.Count > 0)
        {
            var candidateIds = dummyCandidates.Select(p => p.Id).ToHashSet(StringComparer.OrdinalIgnoreCase);
            var referencedIds = (await context.OrderItems
                .AsNoTracking()
                .Where(oi => candidateIds.Contains(oi.ProductId))
                .Select(oi => oi.ProductId)
                .Distinct()
                .ToListAsync())
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            var toDelete = dummyCandidates.Where(p => !referencedIds.Contains(p.Id)).ToList();
            var toDeactivate = dummyCandidates.Where(p => referencedIds.Contains(p.Id)).ToList();

            if (toDelete.Count > 0) context.Products.RemoveRange(toDelete);
            foreach (var oldRef in toDeactivate) oldRef.IsActive = false;
        }

        await context.SaveChangesAsync();
    }

    public static async Task SeedC12ProductsAsync(AppDbContext context)
    {
        // Si ya existen productos reales en BD (ej. importados desde PDF C12), no insertar semilla base ni chocar por SKU único.
        if (await context.Products.AnyAsync())
            return;

        const string imgRostro1 = "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80";
        const string imgRostro2 = "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80";
        const string imgRostro3 = "https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=800&q=80";
        const string imgSolar = "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80";
        const string imgPerf1 = "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80";
        const string imgPerf2 = "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80";
        const string imgMaq1 = "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80";
        const string imgMaq2 = "https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=800&q=80";
        const string imgMaq3 = "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=800&q=80";
        const string imgJoy1 = "https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=800&q=80";
        const string imgJoy2 = "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80";
        const string imgJoy3 = "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80";
        const string imgCuid1 = "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80";
        const string imgCuid2 = "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=800&q=80";
        const string imgHom1 = "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80";
        const string imgHom2 = "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80";
        const string imgKids1 = "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=800&q=80";

        var items = new List<C12Item>
        {
            // PERFUMERIA FINA
            new("2042", "Cielo EDL Eau de Parfum 50 ml", "perfumes", 101000, 202000, imgPerf1,
                "Aroma floral luminoso de alta duración con notas frescas y elegantes. Referencia destacada de Campaña C12.",
                "50% dscto.", "[\"Aplicar en puntos de pulso como cuello y muñecas\",\"No frotar después de atomizar para conservar las notas\"]",
                "Oferta estrella de Navidad C12 a mitad de precio."),
            new("236", "Liberatta Parfum 50 ml + Hydra-Lip Gratis", "perfumes", 132000, 264000, imgPerf2,
                "Parfum floral amaderado de lujo francés. En Campaña C12 incluye gratis labial Hydra-Lip Caramel Nude.",
                "50% + GRATIS", "[\"Atomizar a 15 cm sobre piel limpia\",\"Combinar con el labial Hydra-Lip incluido\"]",
                "Incluye regalo exclusivo Hydra-Lip Caramel Nude."),
            new("79968", "Set Ccori (Parfum + Loción + Desodorante)", "perfumes", 146500, 327000, imgPerf1,
                "Estuche de regalo Navidad con fragancia oriental floral Ccori Parfum, loción perfumada y desodorante.",
                "Set 55% dscto.", "[\"Aplicar la loción hidratante después del baño\",\"Sellar el aroma con Ccori Parfum\"]",
                "El set más completo para regalo con 55% de ahorro."),
            new("2035", "Ccori Rubí Parfum 50 ml + Loción Gratis", "perfumes", 121000, 242000, imgPerf2,
                "Fragancia oriental floral intensa con frutos rojos. Incluye gratis loción perfumada de 200 ml.",
                "50% + GRATIS", "[\"Aplicar la loción corporal sobre piel húmeda\",\"Reforzar con Ccori Rubí Parfum\"]",
                "Alta fijación ideal para noche y ocasiones especiales."),
            new("2197", "Gaïa Elixir Parfum 50 ml", "perfumes", 157000, 242000, imgPerf1,
                "Exquisita fragancia floral frutal con orquídea y flor de jacarandá en concentración Parfum.",
                "35% dscto.", "[\"Rociar en cuello y detrás de las orejas\"]",
                "También disponible en versión clásica Gaïa (Cód. 230) y Eternal (Cód. 849)."),
            new("2200", "Temptation Mystic Eau de Parfum + Loción", "perfumes", 94500, 189000, imgPerf2,
                "Aroma frutal floral seductor de gran fijación. En C12 incluye loción corporal 200 ml gratis.",
                "50% + GRATIS", "[\"Aplicar loción en brazos y escote\",\"Atomizar Temptation Mystic encima\"]",
                "Excelente opción juvenil con obsequio incluido."),
            new("2202", "Ícono Intense Eau de Parfum + Labial Gratis", "perfumes", 101000, 202000, imgPerf1,
                "Eau de Parfum moderno de notas cálidas y sofisticadas. Incluye gratis labial líquido Iconic 67.",
                "50% + GRATIS", "[\"Atomizar sobre piel hidratada\"]",
                "Incluye regalo de labial Iconic 67 en Campaña C12."),
            new("249", "Xiss Eau de Toilette 110 ml (Promo 2x1)", "perfumes", 130000, 260000, imgPerf2,
                "Colonia fresca frutal con toque chispeante. Promoción 2x1 de Campaña C12 combinable con Xiss Active (Cód. 2214).",
                "Promo 2x1", "[\"Usar a diario después de la ducha\",\"Indicar si deseas combinar con Xiss Active\"]",
                "Al pedir especifica si deseas 2 iguales o combinados con Xiss Active (2214)."),
            new("261", "Eau Vitale Lavanda Colonia 200 ml", "perfumes", 43000, 86000, imgPerf1,
                "Colonia relajante de aromaterapia con esencia natural de lavanda en presentación de 200 ml.",
                "50% dscto.", "[\"Aplicar libremente en cuerpo y cuello después del baño\"]",
                "También disponible en Té Verde (Cód. 262)."),

            // JOYERIA FINA
            new("43844", "Collar Verena Baño Oro 24K", "joyeria", 317900, 397400, imgJoy1,
                "Diseño exclusivo de alta bijouterie con baño de oro de 24 quilates y acabado artesanal brillante.",
                "Oro 24K", "[\"Colocar después de aplicar perfume o crema\",\"Limpiar con paño seco de microfibra\"]",
                "Pieza protagonista de Navidad C12 pág. 33."),
            new("43850", "Collar Verena Cristal", "joyeria", 177500, 221900, imgJoy2,
                "Collar elegante adornado con cristales europeos traslúcidos y baño metálico de larga duración.",
                "Cristales", "[\"Guardar en su estuche individual tras cada uso\"]",
                "Combina perfecto con los Aretes Verena Cristal (Cód. 43851)."),
            new("43875", "Colección Verena (Collar + Aretes)", "joyeria", 92900, 154900, imgJoy3,
                "Juego coordinado de collar fino y aretes a juego con cristales y baño dorado hipoalergénico.",
                "40% dscto.", "[\"Evitar contacto directo con agua de mar o piscina\"]",
                "Set listo para regalar con 40% de descuento en C12."),
            new("43865", "Collar Brilia Doré", "joyeria", 151900, 189900, imgJoy1,
                "Collar delicado línea Brilia con baño brillante dorado y diseño femenino contemporáneo.",
                "Edición C12", "[\"Colocar como último paso al vestirte\"]",
                "Ideal para combinar con la Sortija Brilia."),
            new("43866", "Aretes Brilia Doré", "joyeria", 55000, 91700, imgJoy3,
                "Aretes livianos e hipoalergénicos de colección Brilia con 40% de descuento en campaña.",
                "40% dscto.", "[\"Limpiar postes suavemente antes de guardar\"]",
                "Excelente precio de entrada en joyería fina."),
            new("43846", "Sortija Brilia Baño Oro 24K (Tallas 6 a 9)", "joyeria", 107900, 134900, imgJoy2,
                "Anillo elegante línea Brilia con cristales brillantes. Disponible en Talla 6 (43846), Talla 7 (43847), Talla 8 (43848) y Talla 9 (43849).",
                "Elegir Talla", "[\"Seleccionar tu talla exacta (6, 7, 8 o 9) antes de confirmar\",\"No usar con detergentes abrasivos\"]",
                "Indica la talla deseada (6, 7, 8 o 9) en el selector o en notas."),
            new("43560", "Dije Dorezzi Inicial Personalizada (A-Z)", "joyeria", 59900, 74900, imgJoy1,
                "Dije con inicial dorada baño oro 24K personalizable con letras de la A a la Z (Códs. 43560 a 43584).",
                "Inicial A-Z", "[\"Indicar la letra deseada (A-Z) al agregar al pedido\"]",
                "Especifica la letra inicial exacta (A-Z) en las variantes del pedido."),

            // MAQUILLAJE
            new("6326", "Perlas Bronceadoras Golden Night", "maquillaje", 60500, 110000, imgMaq3,
                "Perlas iluminadoras y bronceadoras cocidas que aportan calidez y destellos dorados naturales al rostro.",
                "45% dscto.", "[\"Pasar una brocha amplia sobre las perlas\",\"Aplicar en pómulos, sienes y puente de la nariz\"]",
                "Favoritas de temporada festiva con 45% de descuento."),
            new("781", "Perfect Lip Dúo (Delineador + Suero Crayón)", "maquillaje", 62500, 114000, imgMaq2,
                "Dúo de maquillaje para labios definidos, hidratados y con volumen natural.",
                "45% dscto.", "[\"Perfilar el contorno con el delineador\",\"Rellenar suavemente con el suero crayón\"]",
                "Indica tu tono favorito si deseas una tonalidad específica."),
            new("5187", "Base Líquida Hidratante / Matificante (1N-6N)", "maquillaje", 60500, 110000, imgMaq1,
                "Base de maquillaje de cobertura modulable y larga duración. Disponible en fórmula Hidratante o Matificante en tonos 1N a 6N.",
                "45% dscto.", "[\"Indicar tono (1N a 6N) y acabado (Hidratante o Matificante)\",\"Difuminar del centro hacia afuera con brocha o esponja\"]",
                "Especifica tu tono exacto (1N, 2N, 3N, 4N, 5N o 6N) y acabado."),
            new("5106", "Base Antiedad con Resveratrol y Péptidos", "maquillaje", 82500, 138000, imgMaq1,
                "Nueva base tratamiento que unifica el tono al instante mientras aporta firmeza con resveratrol y péptidos.",
                "¡NUEVO! 40%", "[\"Agitar suavemente antes de aplicar\",\"Especificar tono deseado (1N-6N / 2C-5C)\"]",
                "Lanzamiento C12 pág. 59. Ideal para pieles que buscan acabado luminoso joven."),
            new("4725", "Max Impact Rímel Máximo Volumen", "maquillaje", 29500, 54000, imgMaq2,
                "Máscara de pestañas de alto impacto que aporta volumen extremo y alargamiento desde la raíz.",
                "¡NUEVO! 45%", "[\"Aplicar en zigzag desde la raíz hacia las puntas\",\"Dar una segunda capa si buscas mayor drama\"]",
                "Nuevo lanzamiento de Campaña C12 al mejor precio."),
            new("6249", "Crece Extreme Máscara A Prueba de Agua (2x1)", "maquillaje", 62000, 124000, imgMaq2,
                "Máscara fortalecedora que estimula el crecimiento real de pestañas. Promoción 2x1 combinable con Fácil Retirado (Cód. 4681).",
                "Promo 2x1", "[\"Indicar si quieres 2 A Prueba de Agua o combinada con Fácil Retirado (4681)\"]",
                "Especifica en la variante cómo quieres armar tu 2x1."),
            new("4718", "Hydra-Lip Labial Larga Duración (2x1)", "maquillaje", 52000, 104000, imgMaq2,
                "Labial cremoso ultra pigmentado e hidratante. En Campaña C12 llévate 2x1 indicando tus dos tonos.",
                "Promo 2x1", "[\"Escribir los 2 tonos deseados de la línea Hydra-Lip\"]",
                "Gran oportunidad 2x1 para combinar un tono nude de día y un rojo navideño."),
            new("4894", "Hydra-Lip Labial Líquido Mate", "maquillaje", 37000, 62000, imgMaq2,
                "Labial líquido aterciopelado que no reseca los labios. Tonos populares: Amore Rojo, Capuccino, Oh My Wine.",
                "40% dscto.", "[\"Aplicar una capa fina y esperar unos segundos para fijar\",\"Indicar el tono deseado\"]",
                "Pregunta o especifica el tono elegido en tu carrito."),
            new("752", "Ya! Instamate Base Full Cobertura", "maquillaje", 38500, 70000, imgMaq1,
                "Base juvenil efecto mate instantáneo sin sensación pesada. Tonos Claro (752), Mediano Claro (753) y Mediano (754).",
                "¡NUEVO!", "[\"Especificar tono: Claro (752), Mediano Claro (753) o Mediano (754)\"]",
                "Control de brillo durante todo el día a precio especial Ya!."),

            // TRATAMIENTO FACIAL
            new("33", "Genactive Sérum Reafirmante Antigravedad 30 ml", "rostro", 170000, 262000, imgRostro1,
                "Sérum facial biotecnológico que redefine el óvalo facial y combate la flacidez en rostro y cuello.",
                "35% dscto.", "[\"Aplicar 3 gotas mañana y noche en rostro y cuello con movimientos ascendentes\"]",
                "Complemento perfecto junto al nuevo Sérum Filler Genactive (780)."),
            new("780", "Genactive Sérum Filler Antiarrugas 15 ml", "rostro", 141000, 217000, imgRostro2,
                "Lanzamiento C12: concentrado rellenador de líneas de expresión con Ácido Hialurónico biotecnológico.",
                "¡NUEVO! 35%", "[\"Aplicar directamente sobre arrugas y líneas finas antes de tu crema\"]",
                "Novedad pág. 83 con alta demanda antiedad."),
            new("80875", "Set Mini Esenciales Extracto Divino", "rostro", 116500, 212000, imgRostro1,
                "Kit de rutina reactivadora con Cáliz de Uvilla en formato práctico de regalo o viaje.",
                "45% dscto.", "[\"Limpiar el rostro\",\"Aplicar el concentrado y sellar con crema\"]",
                "Regalo premium ideal para pieles maduras."),
            new("143", "Extracto Divino Crema Reparadora Intensiva 45 g", "rostro", 145000, 290000, imgRostro3,
                "Crema antiedad global con Cáliz de Uvilla que reduce arrugas profundas y devuelve densidad a la piel.",
                "50% dscto.", "[\"Aplicar por la mañana o noche con masaje ascendente\"]",
                "Mitad de precio oficial en Campaña C12."),
            new("79701", "Set Elixir de Vida (Limpiador + Hidratante)", "rostro", 97000, 194000, imgRostro2,
                "Dúo antiedad con Resveratrol para limpiar e hidratar previniendo primeros signos de la edad.",
                "Set 50% dscto.", "[\"Lavar con el limpiador en gel\",\"Aplicar la crema hidratante sobre piel seca\"]",
                "Set ideal para pieles desde los 25 años."),
            new("169", "Aqua Fix Suero Ultra Hidratante Relleno 30 ml", "rostro", 126000, 210000, imgRostro3,
                "Suero con ácido hialurónico multi-molecular para hidratación intensiva 72 horas y efecto relleno.",
                "40% dscto.", "[\"Aplicar 3 gotas sobre piel ligeramente húmeda\"]",
                "Apto para todo tipo de piel, incluso grasa deshidratada."),
            new("1809", "Aqua Fix Gel Ultra Hidratante + Limpiador Gratis", "rostro", 96000, 175000, imgRostro3,
                "Gel facial refrescante oil-free con limpiador Aqua Fix gratis incluido en campaña.",
                "45% + GRATIS", "[\"Limpiar con el obsequio incluido\",\"Hidratar rostro y cuello con el gel\"]",
                "Incluye limpiador facial de regalo en C12."),
            new("1802", "Pigment Control Suero Antimanchas 30 ml", "rostro", 136500, 210000, imgRostro1,
                "Tratamiento despigmentante intensivo con niacinamida y activos botánicos para unificar el tono.",
                "35% dscto.", "[\"Aplicar mañana y noche focalizado o en todo el rostro\",\"Usar Total Block SPF 100 durante el día\"]",
                "Combinar siempre con la crema día o Total Block SPF 100."),

            // PROTECCION SOLAR
            new("517", "Total Block Ultraprotección SPF 100 Jumbo 140 g", "solar", 101000, 156000, imgSolar,
                "Protector solar familiar tamaño Jumbo 140 g con defensa contra UVB, UVA, Luz Azul e Infrarrojo.",
                "35% dscto.", "[\"Aplicar 20 minutos antes de exposición solar o pantallas\",\"Reaplicar cada 2-4 horas\"]",
                "Presentación económica para toda la familia."),
            new("331", "Total Block Ultraprotección SPF 100 80 g", "solar", 54500, 109000, imgSolar,
                "Fórmula clínica clásica sin residuo blanco, resistente al agua y sudor con Vitamina E.",
                "50% dscto.", "[\"Usar la regla de los dos dedos para rostro y cuello\"]",
                "Bestseller absoluto con 50% de descuento en C12."),
            new("725", "Total Block Sport SPF 100 + Mini Gratis", "solar", 78000, 156000, imgSolar,
                "Alta resistencia al sudor y agua para deportistas. En C12 incluye versión Mini de 30 g gratis.",
                "50% + GRATIS", "[\"Aplicar antes de entrenar al aire libre\"]",
                "Incluye presentación viajera 30 g sin costo."),
            new("748", "Total Block Matificante con Color + Mini Gratis", "solar", 47000, 94000, imgSolar,
                "Protector solar facial SPF 100 con toque de color adaptable que controla el brillo + Mini 30 g gratis.",
                "50% + GRATIS", "[\"Aplicar uniformemente como último paso de skincare en lugar de base ligera\"]",
                "Unifica el tono suavemente y viene con Mini gratis."),

            // CUIDADO PERSONAL
            new("802", "Biomilk L'Essence Orquídea Exótica Crema 750 ml", "cuidado", 44500, 89000, imgCuid1,
                "Crema corporal nutritiva con proteínas de yogurt probiótico y delicado aroma a orquídea en tamaño litro económico.",
                "50% dscto.", "[\"Aplicar en todo el cuerpo después del baño con piel seca\"]",
                "Tamaño gigante 750 ml a mitad de precio."),
            new("670", "Biomilk Intensive Crema Corporal 750 ml", "cuidado", 48500, 89000, imgCuid2,
                "Hidratación intensiva para piel seca a extra seca con proteínas de yogurt y textura cremosa.",
                "45% dscto.", "[\"Masajear en codos, rodillas, brazos y piernas\"]",
                "Ideal para clima frío y pieles secas."),
            new("800", "Mix & Chic Batido Hidratante Apple 400 ml", "cuidado", 50500, 92000, imgCuid1,
                "Nuevo batido corporal texturizado con aroma refrescante a manzana verde y acabado sedoso.",
                "¡NUEVO! 45%", "[\"Aplicar una pequeña porción después de la ducha\"]",
                "Novedad joven de cuidado corporal pág. 114."),
            new("727", "Blum Sérum Nutri-Control Cabello 90 ml", "cuidado", 33000, 66000, imgCuid2,
                "Elixir capilar anti-frizz con aceites botánicos que sella puntas abiertas y aporta brillo espejo.",
                "50% dscto.", "[\"Aplicar 2 gotas de medios a puntas sobre cabello húmedo o seco\"]",
                "Uno de los productos más pedidos por su precio y rendimiento."),
            new("60121", "Bolsa de Regalo Navidad Zorvela (18x26x7 cm)", "cuidado", 3000, null, imgCuid1,
                "Bolsa de regalo temática navideña oficial (18x26x7 cm) para entregar obsequios con presentación premium.",
                "Empaque Regalo", "[\"Agregar junto a tus perfumes, sets o joyas de regalo\"]",
                "Material promocional Cód. 60121 pág. 5."),

            // MUNDO HOMBRE
            new("2043", "Solo EDL Parfum Hombre 80 ml", "hombre", 119000, 238000, imgHom1,
                "Fragancia masculina moderna amaderada especiada con gran estela y fijación prolongada.",
                "50% dscto.", "[\"Atomizar en cuello, pecho y muñecas\"]",
                "Aroma masculino top ventas a mitad de precio."),
            new("205", "43°N Paralel Parfum Hombre 75 ml", "hombre", 185500, 286000, imgHom2,
                "Parfum masculino aromático amaderado inspirado en la alta sastrería y maderas nobles.",
                "35% dscto.", "[\"Aplicar 2-3 atomizaciones para eventos o uso ejecutivos\"]",
                "Elegante y sofisticado, excelente regalo navideño."),
            new("212", "Zentro Eau de Parfum Hombre 75 ml", "hombre", 165000, 254000, imgHom1,
                "Eau de Parfum amaderado cítrico con nota de yuzu japonés, cedro y haba tonka.",
                "35% dscto.", "[\"Rociar sobre piel limpia sin frotar\"]",
                "Fragancia versátil fresca y elegante."),
            new("2037", "Ohm Now Parfum + Desodorante Gratis", "hombre", 136000, 272000, imgHom2,
                "Fragancia cítrica aromática vibrante con cardamomo e incluye desodorante Ohm Now gratis.",
                "50% + GRATIS", "[\"Usar el desodorante diario y reforzar con Ohm Now Parfum\"]",
                "Regalo práctico para hombre con desodorante obsequio."),
            new("201", "Ohm Black Parfum 100 ml", "hombre", 136000, 272000, imgHom1,
                "Parfum intenso oriental maderoso con madera de oud, lavanda y pimienta negra.",
                "50% dscto.", "[\"Aplicar en puntos de pulso para salidas nocturnas\"]",
                "Clásico masculino de máxima fijación en oferta 50%."),
            new("208", "Temptation Hombre Eau de Parfum 100 ml", "hombre", 115000, 230000, imgHom2,
                "Aroma herbal maderoso seductor con notas frescas de menta y sándalo.",
                "50% dscto.", "[\"Atomizar a 15 cm en cuello y hombros\"]",
                "Frasco icónico de 100 ml al 50%."),

            // BEBES & NINOS
            new("736", "Yanbal Baby Colonia Libre de Alcohol 200 ml", "ninos", 34000, 68000, imgKids1,
                "Colonia hipoalergénica ultraligera sin alcohol ni parabenos, con extracto de manzanilla y lavanda para bebés.",
                "50% dscto.", "[\"Aplicar suavemente sobre la ropita o piel después del baño\"]",
                "Testada dermatológicamente para recién nacidos."),
            new("43882", "Colección Verena Petitte Niñas", "ninos", 104000, 130100, imgJoy3,
                "Delicado juego de collar y aretes diseñados especialmente para niñas con acabado hipoalergénico.",
                "Edición Niñas", "[\"Guardar en su caja protectora tras su uso\"]",
                "Regalo tierno de joyería pág. 142."),
            new("60099", "Bolsa de Regalo Yanbal Kids & Baby", "ninos", 3000, null, imgKids1,
                "Bolsa especial línea infantil (Cód. Kids 60099 / Baby 60100) ideal para armar detalles navideños.",
                "Empaque Kids", "[\"Indicar si prefieres diseño Kids (60099) o Baby (60100)\"]",
                "Acompaña tus compras de la línea infantil.")
        };

        var entities = items.Select(i => new Product
        {
            Id = $"c12-{i.Code.ToLowerInvariant()}",
            Code = i.Code,
            Name = i.Name,
            Category = i.Category,
            Price = i.Price,
            OriginalPrice = i.OriginalPrice,
            Image = i.Image,
            MediaJson = "[]",
            Description = i.Description,
            Badge = i.Badge,
            UsageStepsJson = i.UsageStepsJson,
            ConsultantTip = i.ConsultantTip,
            BotanicalTitle = "Calidad Certificada",
            BotanicalDesc = "Ingredientes botánicos y controles dermatológicos",
            WarrantyTitle = "100% Original Yanbal",
            WarrantyDesc = "Distribuidora independiente autorizada Zorvela",
            CommitmentTitle = "Compromiso Zorvela",
            CommitmentText = "Asesoría personalizada antes y después de tu compra.",
            IsActive = true
        });

        await context.Products.AddRangeAsync(entities);
        await context.SaveChangesAsync();
    }
}
