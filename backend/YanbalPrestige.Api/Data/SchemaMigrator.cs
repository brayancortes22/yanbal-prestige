using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Data;

/// <summary>
/// Aplica extensiones aditivas 3NF de forma idempotente en MySQL sobre bases ya existentes
/// (campañas temporales, zonas de cobertura rotativas, inventario, promociones y notificaciones),
/// garantizando compatibilidad automática sin pérdida de datos históricos.
/// </summary>
public static class SchemaMigrator
{
    public static async Task EnsureExtendedSchemaAsync(AppDbContext db)
    {
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS `campanas` (
                `id`                   VARCHAR(50)  NOT NULL,
                `codigo`               VARCHAR(30)  NOT NULL,
                `nombre`               VARCHAR(150) NOT NULL,
                `descripcion`          TEXT         NOT NULL,
                `fecha_inicio`         DATETIME     NOT NULL,
                `fecha_fin`            DATETIME     NOT NULL,
                `activa`               TINYINT(1)   NOT NULL DEFAULT 1,
                `desactivar_al_vencer` TINYINT(1)   NOT NULL DEFAULT 1,
                `creado_en`            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
                `actualizado_en`       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (`id`),
                UNIQUE KEY `uk_campanas_codigo` (`codigo`),
                KEY `idx_campanas_activas_fechas` (`activa`, `fecha_inicio`, `fecha_fin`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """);

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS `zonas_cobertura` (
                `id`                   VARCHAR(50)  NOT NULL,
                `nombre`               VARCHAR(100) NOT NULL,
                `ciudad`               VARCHAR(100) NOT NULL,
                `departamento`         VARCHAR(100) NOT NULL DEFAULT '',
                `activa`               TINYINT(1)   NOT NULL DEFAULT 1,
                `ultima_consultora_id` VARCHAR(50)  NULL,
                `orden`                INT          NOT NULL DEFAULT 0,
                PRIMARY KEY (`id`),
                UNIQUE KEY `uk_zonas_nombre` (`nombre`),
                KEY `idx_zonas_ciudad_activa` (`ciudad`, `activa`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """);

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS `productos_relacionados` (
                `id`             VARCHAR(50)  NOT NULL,
                `producto_id`    VARCHAR(50)  NOT NULL,
                `relacionado_id` VARCHAR(50)  NOT NULL,
                `motivo`         VARCHAR(200) NOT NULL DEFAULT '',
                `orden`          INT          NOT NULL DEFAULT 0,
                PRIMARY KEY (`id`),
                UNIQUE KEY `uk_prod_relacionado` (`producto_id`, `relacionado_id`),
                KEY `idx_rel_producto` (`producto_id`),
                CONSTRAINT `fk_rel_producto` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON DELETE CASCADE,
                CONSTRAINT `fk_rel_destino`  FOREIGN KEY (`relacionado_id`) REFERENCES `productos` (`id`) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """);

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS `notificaciones_sistema` (
                `id`            VARCHAR(50)  NOT NULL,
                `usuario_id`    VARCHAR(50)  NULL,
                `rol_destino`   VARCHAR(30)  NULL,
                `tipo`          VARCHAR(40)  NOT NULL,
                `titulo`        VARCHAR(150) NOT NULL,
                `mensaje`       VARCHAR(500) NOT NULL,
                `referencia_id` VARCHAR(80)  NULL,
                `ruta_destino`  VARCHAR(150) NULL,
                `leida`         TINYINT(1)   NOT NULL DEFAULT 0,
                `creado_en`     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (`id`),
                KEY `idx_notif_usuario_leida` (`usuario_id`, `leida`, `creado_en`),
                KEY `idx_notif_rol_leida` (`rol_destino`, `leida`, `creado_en`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """);

        await EnsureColumnAsync(db, "productos", "campana_id", "VARCHAR(50) NULL");
        await EnsureColumnAsync(db, "productos", "es_permanente", "TINYINT(1) NOT NULL DEFAULT 1");
        await EnsureColumnAsync(db, "productos", "stock", "INT NULL");
        await EnsureColumnAsync(db, "productos", "stock_minimo", "INT NOT NULL DEFAULT 3");
        await EnsureColumnAsync(db, "productos", "tipo_promocion", "VARCHAR(30) NOT NULL DEFAULT 'ninguna'");
        await EnsureColumnAsync(db, "productos", "regalo_nombre", "VARCHAR(200) NULL");
        await EnsureColumnAsync(db, "productos", "regalo_sku", "VARCHAR(50) NULL");
        await EnsureColumnAsync(db, "productos", "variantes_json", "LONGTEXT NOT NULL");
        await EnsureColumnAsync(db, "productos", "preguntas_asesoria_json", "LONGTEXT NOT NULL");
        await EnsureColumnAsync(db, "productos", "linea_marca", "VARCHAR(100) NULL");
        await EnsureColumnAsync(db, "productos", "contenido_neto", "DECIMAL(10,2) NULL");
        await EnsureColumnAsync(db, "productos", "unidad_medida", "VARCHAR(20) NULL");
        await EnsureColumnAsync(db, "productos", "pagina_cartilla", "INT NULL");
        await EnsureColumnAsync(db, "productos", "precio_capitalizacion", "DECIMAL(12,2) NULL");
        await EnsureColumnAsync(db, "productos", "condicion_compra_json", "LONGTEXT NOT NULL");
        await EnsureColumnAsync(db, "productos", "variantes_sku_json", "LONGTEXT NOT NULL");
        await EnsureColumnAsync(db, "productos", "ficha_categoria_json", "LONGTEXT NOT NULL");

        await EnsureColumnAsync(db, "clientes_consultora", "alergias", "TEXT NULL");
        await EnsureColumnAsync(db, "clientes_consultora", "preferencia_maquillaje", "VARCHAR(150) NULL");
        await EnsureColumnAsync(db, "clientes_consultora", "subtono_piel", "VARCHAR(40) NULL");
        await EnsureColumnAsync(db, "clientes_consultora", "tipo_cabello", "VARCHAR(60) NULL");
        await EnsureColumnAsync(db, "clientes_consultora", "talla_anillo", "VARCHAR(20) NULL");

        await EnsureColumnAsync(db, "pedidos", "zona_cobertura", "VARCHAR(100) NOT NULL DEFAULT ''");
        await EnsureColumnAsync(db, "pedidos", "zona_id", "VARCHAR(50) NULL");
        await EnsureColumnAsync(db, "pedidos", "constancia_promos_json", "LONGTEXT NOT NULL");

        await EnsureColumnAsync(db, "zonas_cobertura", "tipo_zona", "VARCHAR(30) NOT NULL DEFAULT 'urbana'");
        await EnsureColumnAsync(db, "zonas_cobertura", "lider_responsable_id", "VARCHAR(50) NULL");
        await EnsureColumnAsync(db, "zonas_cobertura", "whatsapp_respaldo", "VARCHAR(30) NULL");

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS `usuario_zonas_cobertura` (
                `usuario_id` VARCHAR(50) NOT NULL,
                `zona_id`    VARCHAR(50) NOT NULL,
                `creado_en`  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (`usuario_id`, `zona_id`),
                KEY `idx_uzc_zona` (`zona_id`),
                CONSTRAINT `fk_uzc_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
                CONSTRAINT `fk_uzc_zona`    FOREIGN KEY (`zona_id`)    REFERENCES `zonas_cobertura` (`id`) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """);

        // Migración exacta sin subcadenas difusas: solo enlaza si el nombre de zona coincide 1:1.
        await db.Database.ExecuteSqlRawAsync("""
            INSERT IGNORE INTO `usuario_zonas_cobertura` (`usuario_id`, `zona_id`)
            SELECT u.`id`, z.`id`
            FROM `usuarios` u
            INNER JOIN `zonas_cobertura` z ON LOWER(TRIM(u.`zona`)) = LOWER(TRIM(z.`nombre`))
            WHERE u.`rol` IN (2, 4);
        """);

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS `configuracion_mantenimiento` (
                `id`                     INT          NOT NULL,
                `activo`                 TINYINT(1)   NOT NULL DEFAULT 0,
                `mensaje`                VARCHAR(400) NOT NULL DEFAULT '',
                `retorno_estimado`       DATETIME     NULL,
                `actualizado_por_id`     VARCHAR(50)  NULL,
                `actualizado_por_nombre` VARCHAR(150) NULL,
                `actualizado_por_correo` VARCHAR(150) NULL,
                `actualizado_en`         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (`id`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """);

        await db.Database.ExecuteSqlRawAsync("""
            INSERT IGNORE INTO `configuracion_mantenimiento` (`id`, `activo`, `mensaje`)
            VALUES (1, 0, 'Estamos realizando mejoras técnicas en ZORVELA para garantizar tu experiencia. Volvemos en breve.');
        """);

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS `registro_actividad_usuarios` (
                `id`            BIGINT        NOT NULL AUTO_INCREMENT,
                `sesion_id`     VARCHAR(64)   NOT NULL DEFAULT 'anon',
                `actor_id`      VARCHAR(50)   NULL,
                `actor_nombre`  VARCHAR(150)  NULL,
                `actor_correo`  VARCHAR(150)  NULL,
                `actor_rol`     VARCHAR(40)   NOT NULL DEFAULT 'Visitante',
                `categoria`     VARCHAR(30)   NOT NULL,
                `severidad`     VARCHAR(16)   NOT NULL DEFAULT 'info',
                `ruta`          VARCHAR(200)  NOT NULL DEFAULT '/',
                `accion`        VARCHAR(100)  NOT NULL,
                `detalle`       VARCHAR(800)  NULL,
                `metadata_json` VARCHAR(2000) NULL,
                `ip`            VARCHAR(45)   NULL,
                `user_agent`    VARCHAR(220)  NULL,
                `creado_en`     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (`id`),
                KEY `idx_act_fecha` (`creado_en`),
                KEY `idx_act_cat_sev` (`categoria`, `severidad`, `creado_en`),
                KEY `idx_act_actor` (`actor_id`, `creado_en`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """);

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS `pdf_ai_extraccion_cache` (
                `page_hash`      VARCHAR(64)  NOT NULL,
                `provider_model` VARCHAR(100) NOT NULL,
                `response_json`  LONGTEXT     NOT NULL,
                `creado_en`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (`page_hash`),
                KEY `idx_pdf_ai_fecha` (`creado_en`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        """);
    }

    private static async Task EnsureColumnAsync(AppDbContext db, string table, string column, string definition)
    {
        var conn = db.Database.GetDbConnection();
        var shouldClose = conn.State != System.Data.ConnectionState.Open;
        if (shouldClose) await conn.OpenAsync();
        try
        {
            await using var checkCmd = conn.CreateCommand();
            checkCmd.CommandText = """
                SELECT COUNT(*)
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                  AND TABLE_NAME = @tbl
                  AND COLUMN_NAME = @col
            """;
            var p1 = checkCmd.CreateParameter();
            p1.ParameterName = "@tbl";
            p1.Value = table;
            checkCmd.Parameters.Add(p1);

            var p2 = checkCmd.CreateParameter();
            p2.ParameterName = "@col";
            p2.Value = column;
            checkCmd.Parameters.Add(p2);

            var exists = Convert.ToInt64(await checkCmd.ExecuteScalarAsync()) > 0;
            if (!exists)
            {
                await using var alterCmd = conn.CreateCommand();
                alterCmd.CommandText = $"ALTER TABLE `{table}` ADD COLUMN `{column}` {definition};";
                await alterCmd.ExecuteNonQueryAsync();
            }
        }
        finally
        {
            if (shouldClose) await conn.CloseAsync();
        }
    }
}
