import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";
import { createLocalJWKSet } from "jose";
import { AutenticarUsuarioUseCase } from "./application/autenticar-usuario.use-case";
import { CadastrarUsuarioUseCase } from "./application/cadastrar-usuario.use-case";
import { ConsultarUsuarioUseCase } from "./application/consultar-usuario.use-case";
import { ExcluirUsuarioUseCase } from "./application/excluir-usuario.use-case";
import { EMISSOR_TOKEN } from "./application/emissor-token";
import { HASH_SENHA } from "./application/hash-senha";
import { USUARIOS_REPOSITORIO } from "./application/usuarios.repositorio";
import { CHAVES_JWT, carregarChaves, type ChavesJwt } from "./infrastructure/chaves";
import { CONFIG_JWT, type ConfigJwt, lerConfigJwt } from "./infrastructure/config-jwt";
import { EmissorTokenJose } from "./infrastructure/emissor-token.jose";
import { HashSenhaArgon2 } from "./infrastructure/hash-senha.argon2";
import { UsuariosPrismaRepositorio } from "./infrastructure/usuarios.prisma.repositorio";
import { AuthController } from "./presentation/auth.controller";
import { CHAVE_VERIFICACAO_JWT } from "./presentation/jwt.guard";
import { LIMITE_LOGIN } from "./presentation/limite-login.guard";
import { WellKnownController } from "./presentation/well-known.controller";

@Module({
	imports: [ThrottlerModule.forRoot([LIMITE_LOGIN])],
	controllers: [AuthController, WellKnownController],
	providers: [
		CadastrarUsuarioUseCase,
		AutenticarUsuarioUseCase,
		ConsultarUsuarioUseCase,
		ExcluirUsuarioUseCase,
		{ provide: CHAVES_JWT, useFactory: (): ChavesJwt => carregarChaves(process.env.JWT_PRIVATE_KEY) },
		{ provide: CONFIG_JWT, useFactory: lerConfigJwt },
		{
			provide: CHAVE_VERIFICACAO_JWT,
			useFactory: (chaves: ChavesJwt) => createLocalJWKSet({ keys: [chaves.jwkPublico] }),
			inject: [CHAVES_JWT],
		},
		{
			provide: EMISSOR_TOKEN,
			useFactory: (chaves: ChavesJwt, config: ConfigJwt) => new EmissorTokenJose(chaves, config),
			inject: [CHAVES_JWT, CONFIG_JWT],
		},
		{ provide: USUARIOS_REPOSITORIO, useClass: UsuariosPrismaRepositorio },
		{ provide: HASH_SENHA, useClass: HashSenhaArgon2 },
	],
})
export class UsuariosModule {}
