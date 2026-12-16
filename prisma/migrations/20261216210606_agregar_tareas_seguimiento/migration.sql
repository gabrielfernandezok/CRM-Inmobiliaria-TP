/*
  Warnings:

  - The primary key for the `representante` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `representante` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `consulta` DROP FOREIGN KEY `Consulta_idCanal_fkey`;

-- DropForeignKey
ALTER TABLE `consulta` DROP FOREIGN KEY `Consulta_idContacto_fkey`;

-- DropForeignKey
ALTER TABLE `consulta` DROP FOREIGN KEY `Consulta_idUsuario_fkey`;

-- DropForeignKey
ALTER TABLE `contratoalquiler` DROP FOREIGN KEY `ContratoAlquiler_idOperacion_fkey`;

-- DropForeignKey
ALTER TABLE `interaccion` DROP FOREIGN KEY `Interaccion_idContacto_fkey`;

-- DropForeignKey
ALTER TABLE `interaccion` DROP FOREIGN KEY `Interaccion_idUsuario_fkey`;

-- DropForeignKey
ALTER TABLE `oferta` DROP FOREIGN KEY `Oferta_idContacto_fkey`;

-- DropForeignKey
ALTER TABLE `oferta` DROP FOREIGN KEY `Oferta_idOperacion_fkey`;

-- DropForeignKey
ALTER TABLE `operacion` DROP FOREIGN KEY `Operacion_idEtapa_fkey`;

-- DropForeignKey
ALTER TABLE `operacion` DROP FOREIGN KEY `Operacion_idPropiedad_fkey`;

-- DropForeignKey
ALTER TABLE `operacion` DROP FOREIGN KEY `Operacion_idUsuario_fkey`;

-- DropForeignKey
ALTER TABLE `propiedad` DROP FOREIGN KEY `Propiedad_idUsuario_fkey`;

-- DropForeignKey
ALTER TABLE `usuario` DROP FOREIGN KEY `Usuario_idPersonaFisica_fkey`;

-- DropForeignKey
ALTER TABLE `visita` DROP FOREIGN KEY `Visita_idContacto_fkey`;

-- DropForeignKey
ALTER TABLE `visita` DROP FOREIGN KEY `Visita_idPropiedad_fkey`;

-- DropForeignKey
ALTER TABLE `visita` DROP FOREIGN KEY `Visita_idUsuario_fkey`;

-- AlterTable
ALTER TABLE `contacto` MODIFY `fechaAlta` DATE NOT NULL DEFAULT (CURRENT_DATE),
    MODIFY `observaciones` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `documentacion` MODIFY `observaciones` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `interaccion` MODIFY `notas` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `operacion` MODIFY `fechaAlta` DATE NOT NULL DEFAULT (CURRENT_DATE);

-- AlterTable
ALTER TABLE `propiedad` MODIFY `descripcion` VARCHAR(191) NULL,
    MODIFY `fechaAlta` DATE NOT NULL DEFAULT (CURRENT_DATE);

-- AlterTable
ALTER TABLE `representante` DROP PRIMARY KEY,
    DROP COLUMN `id`,
    ADD PRIMARY KEY (`idPersonaJuridica`, `idPersonaFisica`);

-- CreateTable
CREATE TABLE `Tarea` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `idUsuario` INTEGER NOT NULL,
    `idContacto` INTEGER NULL,
    `idOperacion` INTEGER NULL,
    `titulo` VARCHAR(150) NOT NULL,
    `descripcion` TEXT NULL,
    `fechaVencimiento` DATE NOT NULL,
    `estado` ENUM('PENDIENTE', 'COMPLETADA', 'CANCELADA') NOT NULL DEFAULT 'PENDIENTE',
    `fechaCompletada` DATETIME(3) NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Tarea_idUsuario_estado_idx`(`idUsuario`, `estado`),
    INDEX `Tarea_idContacto_idx`(`idContacto`),
    INDEX `Tarea_idOperacion_idx`(`idOperacion`),
    INDEX `Tarea_fechaVencimiento_idx`(`fechaVencimiento`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Usuario` ADD CONSTRAINT `Usuario_idPersonaFisica_fkey` FOREIGN KEY (`idPersonaFisica`) REFERENCES `PersonaFisica`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Consulta` ADD CONSTRAINT `Consulta_idContacto_fkey` FOREIGN KEY (`idContacto`) REFERENCES `Contacto`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Consulta` ADD CONSTRAINT `Consulta_idUsuario_fkey` FOREIGN KEY (`idUsuario`) REFERENCES `Usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Consulta` ADD CONSTRAINT `Consulta_idCanal_fkey` FOREIGN KEY (`idCanal`) REFERENCES `Canal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Visita` ADD CONSTRAINT `Visita_idContacto_fkey` FOREIGN KEY (`idContacto`) REFERENCES `Contacto`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Visita` ADD CONSTRAINT `Visita_idPropiedad_fkey` FOREIGN KEY (`idPropiedad`) REFERENCES `Propiedad`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Visita` ADD CONSTRAINT `Visita_idUsuario_fkey` FOREIGN KEY (`idUsuario`) REFERENCES `Usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Interaccion` ADD CONSTRAINT `Interaccion_idContacto_fkey` FOREIGN KEY (`idContacto`) REFERENCES `Contacto`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Interaccion` ADD CONSTRAINT `Interaccion_idUsuario_fkey` FOREIGN KEY (`idUsuario`) REFERENCES `Usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Tarea` ADD CONSTRAINT `Tarea_idUsuario_fkey` FOREIGN KEY (`idUsuario`) REFERENCES `Usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Tarea` ADD CONSTRAINT `Tarea_idContacto_fkey` FOREIGN KEY (`idContacto`) REFERENCES `Contacto`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Tarea` ADD CONSTRAINT `Tarea_idOperacion_fkey` FOREIGN KEY (`idOperacion`) REFERENCES `Operacion`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Propiedad` ADD CONSTRAINT `Propiedad_idUsuario_fkey` FOREIGN KEY (`idUsuario`) REFERENCES `Usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Operacion` ADD CONSTRAINT `Operacion_idPropiedad_fkey` FOREIGN KEY (`idPropiedad`) REFERENCES `Propiedad`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Operacion` ADD CONSTRAINT `Operacion_idUsuario_fkey` FOREIGN KEY (`idUsuario`) REFERENCES `Usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Operacion` ADD CONSTRAINT `Operacion_idEtapa_fkey` FOREIGN KEY (`idEtapa`) REFERENCES `EtapaOperacion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Oferta` ADD CONSTRAINT `Oferta_idOperacion_fkey` FOREIGN KEY (`idOperacion`) REFERENCES `Operacion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Oferta` ADD CONSTRAINT `Oferta_idContacto_fkey` FOREIGN KEY (`idContacto`) REFERENCES `Contacto`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ContratoAlquiler` ADD CONSTRAINT `ContratoAlquiler_idOperacion_fkey` FOREIGN KEY (`idOperacion`) REFERENCES `Operacion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
