-- =========================================================================
-- MIGRACIÓN 007 — CAMPANAS TEMPORALES, ZONAS ROTATIVAS, PROMOCIONES,
-- STOCK/AGOTADOS, PRODUCTOS RELACIONADOS Y NOTIFICACIONES DEL SISTEMA
-- Motor: MySQL 8.0+ / InnoDB / utf8mb4
-- =========================================================================

USE `yanbal_prestige`;
SET NAMES utf8mb4;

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
