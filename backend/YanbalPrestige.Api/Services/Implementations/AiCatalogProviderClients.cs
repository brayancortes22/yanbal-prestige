using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace YanbalPrestige.Api.Services.Implementations;

/// <summary>
/// Adaptadores HTTP ligeros para proveedores multimodales (Gemini, Anthropic Claude, OpenAI).
/// Permite cambiar de proveedor únicamente mediante variables de entorno sin tocar código.
/// </summary>
internal static class AiCatalogProviderClients
{
    public const string SystemInstruction = """
        Eres un extractor experto de catálogos de belleza Yanbal en español (Colombia, precios en COP).
        Analiza la imagen de la página y el texto extraído. Devuelve ÚNICAMENTE JSON válido (sin markdown) con esta estructura:
        {
          "pageKind": "portada_editorial" | "indice_legal" | "promocion_combo" | "producto_simple",
          "products": [
            {
              "code": "SKU alfanumérico exacto del texto (ej: 2042, 43859)",
              "name": "Nombre comercial limpio y completo del producto (NUNCA frases promocionales como 'A TAN SOLO', 'OFERTA', ni fragmentos de descripción)",
              "category": "rostro" | "solar" | "perfumes" | "maquillaje" | "joyeria" | "cuidado" | "hombre" | "ninos",
              "brandLine": "Línea o marca interna (ej: Cielo, Sentiva, Yanbal Baby, Mix & Chic)",
              "price": 101000,
              "originalPrice": 202000,
              "netContentValue": 50,
              "netContentUnit": "ml",
              "promoType": "ninguna" | "descuento" | "combo" | "dos_por_uno" | "con_obsequio" | "compra_especial",
              "badge": "50% DSCTO",
              "giftName": null,
              "description": "Resumen breve del beneficio del producto"
            }
          ]
        }
        Reglas críticas:
        1) Precios en pesos colombianos enteros (ej. $ 29.000 -> 29000).
        2) Nunca pongas 'hombre' solo por la frase 'A TAN SOLO'; 'hombre' es únicamente para fragancias/cuidado masculino.
        3) PÁGINAS MULTI-PRODUCTO: revisa los números señaladores sobre las fotos (1, 2, 3, ..., 13) y las listas de tonos/tallas; extrae TODOS los productos y variantes con CÓD. (incluyendo SKUs de 1 dígito como CÓD. 8 y listas de letras como CÓD. A 43560, B 43561...). Nunca te detengas en el primer producto.
        4) Si un producto tiene varios tonos/aromas/letras con CÓD. distintos (ej: 4. Apple CÓD. 2187, o tonos bajo un precio "$ 19.500 c/u"), combina nombre padre + variante (ej: "Esmalte de Uñas - Red Cava") y asigna el precio compartido correspondiente a su sección numerada.
        5) Si la página es solo portada, índice/destacados que remiten a otras páginas o editorial, devuelve products: [].
        """;

    public static async Task<string> CallAsync(
        HttpClient http,
        string provider,
        string apiKey,
        string model,
        string userPrompt,
        string? mimeType,
        string? base64Image,
        CancellationToken ct)
    {
        return provider switch
        {
            "anthropic" or "claude" => await CallAnthropicAsync(http, apiKey, model, userPrompt, mimeType, base64Image, ct),
            "openai" => await CallOpenAiAsync(http, apiKey, model, userPrompt, mimeType, base64Image, ct),
            _ => await CallGeminiAsync(http, apiKey, model, userPrompt, mimeType, base64Image, ct),
        };
    }

    private static async Task<string> CallGeminiAsync(
        HttpClient http, string apiKey, string model, string userPrompt, string? mimeType, string? base64Image, CancellationToken ct)
    {
        var parts = new List<object> { new { text = userPrompt } };
        if (!string.IsNullOrWhiteSpace(base64Image) && !string.IsNullOrWhiteSpace(mimeType))
            parts.Add(new { inline_data = new { mime_type = mimeType, data = base64Image } });

        var payload = new
        {
            system_instruction = new { parts = new[] { new { text = SystemInstruction } } },
            contents = new[] { new { role = "user", parts } },
            generationConfig = new { temperature = 0.1, responseMimeType = "application/json" }
        };

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/{Uri.EscapeDataString(model)}:generateContent?key={Uri.EscapeDataString(apiKey)}";
        using var req = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
        using var res = await http.SendAsync(req, ct);
        var body = await res.Content.ReadAsStringAsync(ct);
        if (!res.IsSuccessStatusCode)
            throw new InvalidOperationException($"Gemini respondió HTTP {(int)res.StatusCode}");

        using var doc = JsonDocument.Parse(body);
        return doc.RootElement.GetProperty("candidates")[0]
            .GetProperty("content").GetProperty("parts")[0]
            .GetProperty("text").GetString() ?? "{}";
    }

    private static async Task<string> CallAnthropicAsync(
        HttpClient http, string apiKey, string model, string userPrompt, string? mimeType, string? base64Image, CancellationToken ct)
    {
        var content = new List<object>();
        if (!string.IsNullOrWhiteSpace(base64Image) && !string.IsNullOrWhiteSpace(mimeType))
        {
            content.Add(new
            {
                type = "image",
                source = new { type = "base64", media_type = mimeType, data = base64Image }
            });
        }
        content.Add(new { type = "text", text = userPrompt });

        var payload = new
        {
            model,
            max_tokens = 2500,
            temperature = 0.1,
            system = SystemInstruction,
            messages = new[] { new { role = "user", content } }
        };

        using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.anthropic.com/v1/messages")
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
        req.Headers.Add("x-api-key", apiKey);
        req.Headers.Add("anthropic-version", "2023-06-01");

        using var res = await http.SendAsync(req, ct);
        var body = await res.Content.ReadAsStringAsync(ct);
        if (!res.IsSuccessStatusCode)
            throw new InvalidOperationException($"Anthropic respondió HTTP {(int)res.StatusCode}");

        using var doc = JsonDocument.Parse(body);
        return doc.RootElement.GetProperty("content")[0].GetProperty("text").GetString() ?? "{}";
    }

    private static async Task<string> CallOpenAiAsync(
        HttpClient http, string apiKey, string model, string userPrompt, string? mimeType, string? base64Image, CancellationToken ct)
    {
        var content = new List<object> { new { type = "text", text = userPrompt } };
        if (!string.IsNullOrWhiteSpace(base64Image) && !string.IsNullOrWhiteSpace(mimeType))
            content.Add(new { type = "image_url", image_url = new { url = $"data:{mimeType};base64,{base64Image}" } });

        var payload = new
        {
            model,
            temperature = 0.1,
            response_format = new { type = "json_object" },
            messages = new object[]
            {
                new { role = "system", content = SystemInstruction },
                new { role = "user", content }
            }
        };

        using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.openai.com/v1/chat/completions")
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

        using var res = await http.SendAsync(req, ct);
        var body = await res.Content.ReadAsStringAsync(ct);
        if (!res.IsSuccessStatusCode)
            throw new InvalidOperationException($"OpenAI respondió HTTP {(int)res.StatusCode}");

        using var doc = JsonDocument.Parse(body);
        return doc.RootElement.GetProperty("choices")[0]
            .GetProperty("message").GetProperty("content").GetString() ?? "{}";
    }
}
