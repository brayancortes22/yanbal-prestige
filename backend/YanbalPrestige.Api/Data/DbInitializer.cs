using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Enums;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Data;

public static class DbInitializer
{
    /// <summary>Contraseña de demostración para los usuarios sembrados.</summary>
    public const string DemoPassword = "yanbal2026";

    public static async Task SeedAsync(AppDbContext context)
    {
        // 0. Garantizar tablas e columnas 3NF agregadas (campañas, zonas, promos, stock, alertas).
        await SchemaMigrator.EnsureExtendedSchemaAsync(context);

        // 1. Semillero de Usuario Administrador (Directora Yuli)
        if (!context.Users.Any())
        {
            var director = new User
            {
                Id = "usr-director-yuli",
                FullName = "Yulieth Ospina (Directora)",
                Email = "yulieth.directora@yanbalprestige.com",
                PasswordHash = PasswordHasher.Hash(DemoPassword),
                Role = UserRole.Director,
                Phone = "+57 312 456 7890",
                DocumentId = "1020304050",
                Zone = "Neiva - Coordinación Central",
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            var consultant = new User
            {
                Id = "usr-consultant-carolina",
                FullName = "Carolina Mejía (Consultora)",
                Email = "carolina.mejia@yanbalprestige.com",
                PasswordHash = PasswordHasher.Hash(DemoPassword),
                Role = UserRole.Consultant,
                Phone = "+57 300 123 4567",
                DocumentId = "1098765432",
                Zone = "Neiva - Zona Sur",
                IsActive = true,
                LeaderId = "usr-leader-andrea",
                CreatedAt = DateTime.UtcNow
            };

            var leader = new User
            {
                Id = "usr-leader-andrea",
                FullName = "Andrea Gómez (Líder de Zona)",
                Email = "andrea.lider@yanbalprestige.com",
                PasswordHash = PasswordHasher.Hash(DemoPassword),
                Role = UserRole.Leader,
                Phone = "+57 320 888 9900",
                DocumentId = "52890123",
                Zone = "Neiva - Centro y Occidente",
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            var consultantTwo = new User
            {
                Id = "usr-consultant-paula",
                FullName = "Paula Ríos (Consultora)",
                Email = "paula.rios@yanbalprestige.com",
                PasswordHash = PasswordHasher.Hash(DemoPassword),
                Role = UserRole.Consultant,
                Phone = "+57 312 555 7788",
                DocumentId = "1017888999",
                Zone = "Neiva - Zona Norte",
                IsActive = true,
                LeaderId = "usr-leader-andrea",
                CreatedAt = DateTime.UtcNow
            };

            var consultantThree = new User
            {
                Id = "usr-consultant-diana",
                FullName = "Diana Salazar (Consultora)",
                Email = "diana.salazar@yanbalprestige.com",
                PasswordHash = PasswordHasher.Hash(DemoPassword),
                Role = UserRole.Consultant,
                Phone = "+57 300 111 2233",
                DocumentId = "1122334455",
                Zone = "Corregimiento El Caguán",
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            var assistant = new User
            {
                Id = "usr-assistant-laura",
                FullName = "Laura Asistente (Administrativa)",
                Email = "laura.asistente@yanbalprestige.com",
                PasswordHash = PasswordHasher.Hash(DemoPassword),
                Role = UserRole.Assistant,
                Phone = "+57 311 444 5566",
                DocumentId = "1033445566",
                Zone = "Sede Neiva",
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            // La líder debe existir antes que las consultoras que la referencian.
            await context.Users.AddRangeAsync(director, leader);
            await context.SaveChangesAsync();
            await context.Users.AddRangeAsync(consultant, consultantTwo, consultantThree, assistant);
            // Persistir antes de sembrar las clientas: sus FK apuntan a estas
            // consultoras y EF no conoce la dependencia entre ambos bloques.
            await context.SaveChangesAsync();
        }
        else
        {
            // Bases creadas antes del hardening: reemplaza hashes de relleno
            // por PBKDF2 real para que el login de demostración funcione.
            var legacyUsers = await context.Users
                .Where(u =>
                    u.Email == "yulieth.directora@yanbalprestige.com" ||
                    u.Email == "carolina.mejia@yanbalprestige.com")
                .ToListAsync();

            foreach (var legacy in legacyUsers.Where(u => PasswordHasher.NeedsRehash(u.PasswordHash)))
            {
                legacy.PasswordHash = PasswordHasher.Hash(DemoPassword);
                legacy.UpdatedAt = DateTime.UtcNow;
            }

            // Bases antiguas: completa cédula y zona si faltan.
            var profiles = new Dictionary<string, (string DocumentId, string Zone)>
            {
                ["yulieth.directora@yanbalprestige.com"] = ("1020304050", "Zona 12 - Bogotá Norte"),
                ["carolina.mejia@yanbalprestige.com"] = ("1098765432", "Zona 12 - Suba"),
                ["andrea.lider@yanbalprestige.com"] = ("52890123", "Zona 15 - Medellín"),
                ["paula.rios@yanbalprestige.com"] = ("1017888999", "Zona 15 - Envigado"),
                ["diana.salazar@yanbalprestige.com"] = ("1122334455", "Zona 12 - Usaquén"),
                ["laura.asistente@yanbalprestige.com"] = ("1033445566", "Zona 12 - Bogotá"),
            };
            var demoEmails = profiles.Keys.ToList();
            var allDemoUsers = await context.Users
                .Where(u => demoEmails.Contains(u.Email))
                .ToListAsync();
            foreach (var demo in allDemoUsers)
            {
                var profile = profiles[demo.Email];
                if (string.IsNullOrWhiteSpace(demo.DocumentId)) demo.DocumentId = profile.DocumentId;
                if (string.IsNullOrWhiteSpace(demo.Zone)) demo.Zone = profile.Zone;
            }
            await context.SaveChangesAsync();

            // Bases antiguas sin jerarquía: crea la líder y asigna a Carolina.
            if (!context.Users.Any(u => u.Role == UserRole.Leader))
            {
                var leader = new User
                {
                    Id = "usr-leader-andrea",
                    FullName = "Andrea Gómez (Líder de Zona)",
                    Email = "andrea.lider@yanbalprestige.com",
                    PasswordHash = PasswordHasher.Hash(DemoPassword),
                    Role = UserRole.Leader,
                    Phone = "+57 320 888 9900",
                    DocumentId = "52890123",
                    Zone = "Zona 15 - Medellín",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                };
                await context.Users.AddAsync(leader);
                await context.SaveChangesAsync();

                var carolina = context.Users.FirstOrDefault(u =>
                    u.Email == "carolina.mejia@yanbalprestige.com");
                if (carolina != null)
                {
                    carolina.LeaderId = leader.Id;
                    await context.SaveChangesAsync();
                }
            }

            // Bases antiguas sin asistente: agrega la cuenta de apoyo.
            if (!context.Users.Any(u => u.Role == UserRole.Assistant))
            {
                await context.Users.AddAsync(new User
                {
                    Id = "usr-assistant-laura",
                    FullName = "Laura Asistente (Administrativa)",
                    Email = "laura.asistente@yanbalprestige.com",
                    PasswordHash = PasswordHasher.Hash(DemoPassword),
                    Role = UserRole.Assistant,
                    Phone = "+57 311 444 5566",
                    DocumentId = "1033445566",
                    Zone = "Zona 12 - Bogotá",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
                await context.SaveChangesAsync();
            }
        }

        // Cuenta de soporte del equipo desarrollador. Solo se crea o actualiza
        // si SUPPORT_EMAIL y SUPPORT_PASSWORD están definidas en el entorno;
        // nunca se guarda una contraseña fija en el repositorio.
        await SeedSupportAccountAsync(context);

        // 2. Cartera de clientas de ejemplo (CRM por consultora).
        if (!context.ConsultantClients.Any())
        {
            await context.ConsultantClients.AddRangeAsync(
                new ConsultantClient
                {
                    Id = "cli-1",
                    ConsultantId = "usr-consultant-carolina",
                    FullName = "Camila Restrepo",
                    Phone = "+57 312 456 7890",
                    SkinType = "Mixta",
                    FavoriteCategory = "Tratamiento Facial",
                    Notes = "Usa Suero Extracto Divino cada noche. Le encanta la textura no grasa.",
                    LastContactDate = DateTime.UtcNow.AddDays(-2),
                },
                new ConsultantClient
                {
                    Id = "cli-2",
                    ConsultantId = "usr-consultant-carolina",
                    FullName = "Valentina Morales",
                    Phone = "+57 318 999 1122",
                    SkinType = "Normal",
                    FavoriteCategory = "Perfumería",
                    Notes = "Fanática de Ccori Cristal. Comprar en fechas especiales.",
                    LastContactDate = DateTime.UtcNow.AddDays(-5),
                },
                new ConsultantClient
                {
                    Id = "cli-3",
                    ConsultantId = "usr-consultant-paula",
                    FullName = "Laura Cárdenas",
                    Phone = "+57 301 444 8899",
                    SkinType = "Seca",
                    FavoriteCategory = "Protección Solar",
                    Notes = "Piel sensible al sol. Prefiere texturas ligeras.",
                    LastContactDate = DateTime.UtcNow.AddDays(-1),
                },
                new ConsultantClient
                {
                    Id = "cli-4",
                    ConsultantId = "usr-leader-andrea",
                    FullName = "Sofía Betancur",
                    Phone = "+57 310 777 1122",
                    SkinType = "Grasa",
                    FavoriteCategory = "Maquillaje",
                    Notes = "Clienta de la líder. Busca base de cobertura media.",
                    LastContactDate = DateTime.UtcNow.AddDays(-3),
                }
            );
            await context.SaveChangesAsync();
        }

        // 3. Categorías base C12 (3FN) y limpieza de datos sintéticos k6/batch.
        await C12CatalogSeed.EnsureCategoriesAndCleanLegacyAsync(context);

        // 4. Semillero de Campaña C12, Zonas de Cobertura y Productos C12.
        await C12CatalogExtensions.EnsureDefaultCampaignAndZonesAsync(context);
        await C12CatalogSeed.SeedC12ProductsAsync(context);
        await C12CatalogExtensions.EnrichC12PromosAndRelationsAsync(context);

        // 5. Limpieza de basura k6 en CMS/prospectos y semillero vigente C12.
        await CmsSeedExtensions.EnsureCleanCmsSeedAsync(context);

        await context.SaveChangesAsync();
    }

    /// <summary>
    /// Crea o actualiza la cuenta de soporte del equipo desarrollador a partir
    /// de <c>SUPPORT_EMAIL</c> y <c>SUPPORT_PASSWORD</c>. Si las variables no
    /// existen, no se crea nada. La contraseña se re-hashea solo cuando cambia,
    /// de modo que rotarla en el entorno se aplica en el siguiente arranque.
    /// </summary>
    private static async Task SeedSupportAccountAsync(AppDbContext context)
    {
        var email = Environment.GetEnvironmentVariable("SUPPORT_EMAIL")?.Trim().ToLowerInvariant();
        var password = Environment.GetEnvironmentVariable("SUPPORT_PASSWORD");

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            return;

        const string supportId = "usr-developer-bscl";
        var user = await context.Users.FirstOrDefaultAsync(u => u.Email == email);

        if (user == null)
        {
            user = new User
            {
                Id = supportId,
                FullName = "Soporte BSCL (Desarrollador)",
                Email = email,
                Role = UserRole.Developer,
                Phone = "",
                DocumentId = "SOPORTE-BSCL",
                Zone = "Soporte técnico",
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };
            await context.Users.AddAsync(user);
        }
        else if (user.Role != UserRole.Developer && user.Id != supportId)
        {
            // No se secuestra una cuenta existente que use ese correo.
            Console.WriteLine(
                $"[SUPPORT] El correo {email} ya pertenece a otra cuenta; no se convirtió en soporte.");
            return;
        }

        user.Role = UserRole.Developer;
        user.IsActive = true;
        user.UpdatedAt = DateTime.UtcNow;

        if (!PasswordHasher.Verify(password, user.PasswordHash))
            user.PasswordHash = PasswordHasher.Hash(password);

        await context.SaveChangesAsync();
        Console.WriteLine($"[SUPPORT] Cuenta de soporte lista para {email}.");
    }
}
