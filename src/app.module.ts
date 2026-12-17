import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { LoggerModule } from "./common/logging/logger.module";
import { MetricsModule } from "./common/metrics/metrics.module";
import { PrismaModule } from "./common/prisma/prisma.module";
import { HealthModule } from "./modules/health/health.module";
import { UsuariosModule } from "./modules/usuarios/usuarios.module";

@Module({
	imports: [ConfigModule.forRoot({ isGlobal: true }), LoggerModule, MetricsModule, PrismaModule, HealthModule, UsuariosModule],
})
export class AppModule {}
