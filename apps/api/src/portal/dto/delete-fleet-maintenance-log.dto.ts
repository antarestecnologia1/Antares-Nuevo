import { IsUUID } from "class-validator";

/**
 * POST /portal/fleet/maintenance-logs/delete — baja de una novedad de taller
 * (registros_mantenimiento_vehiculo). Solo viaja el id: el servidor valida el permiso y deja auditoría.
 */
export class DeleteFleetMaintenanceLogDto {
  @IsUUID()
  id!: string;
}
