-- ============================================================================
-- 008_strict_zone_whatsapp_routing.sql
-- Aislamiento geográfico estricto en 3FN para asignación de pedidos y WhatsApp
-- Evita mezclar sectores urbanos con veredas/corregimientos del mismo municipio
-- (ej. Neiva - Sur vs. Corregimiento El Caguán).
-- ============================================================================

CREATE TABLE IF NOT EXISTS `usuario_zonas_cobertura` (
    `usuario_id` VARCHAR(50) NOT NULL,
    `zona_id`    VARCHAR(50) NOT NULL,
    `creado_en`  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`usuario_id`, `zona_id`),
    KEY `idx_uzc_zona` (`zona_id`),
    CONSTRAINT `fk_uzc_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_uzc_zona`    FOREIGN KEY (`zona_id`)    REFERENCES `zonas_cobertura` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Columnas aditivas en zonas_cobertura y pedidos (aplicadas también por SchemaMigrator.cs)
-- tipo_zona: 'urbana' | 'periferica' | 'rural' | 'municipio'
-- lider_responsable_id: líder opcional para escalar si el sector no tiene consultoras activas
-- whatsapp_respaldo: línea opcional de coordinación para ese sector
