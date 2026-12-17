import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { configurarApp } from "../../src/app.setup";
import { HASH_SENHA } from "../../src/modules/usuarios/application/hash-senha";
import { USUARIOS_REPOSITORIO } from "../../src/modules/usuarios/application/usuarios.repositorio";
import { UsuariosModule } from "../../src/modules/usuarios/usuarios.module";
import { ISSUER_TESTE, pemDeTeste } from "./chaves";
import { hashSenhaFalso, UsuariosEmMemoriaRepositorio } from "./usuarios-em-memoria.repositorio";

export type AppAuth = { app: INestApplication; repositorio: UsuariosEmMemoriaRepositorio };

/** Sobe o módulo de usuários de verdade, só com o repositório em memória e o hash falso. */
export async function criarAppAuth(): Promise<AppAuth> {
	process.env.JWT_PRIVATE_KEY = pemDeTeste();
	process.env.JWT_ISSUER = ISSUER_TESTE;
	const repositorio = new UsuariosEmMemoriaRepositorio();
	const modulo = await Test.createTestingModule({ imports: [UsuariosModule] })
		.overrideProvider(USUARIOS_REPOSITORIO)
		.useValue(repositorio)
		.overrideProvider(HASH_SENHA)
		.useValue(hashSenhaFalso)
		.compile();
	const app = configurarApp(modulo.createNestApplication({ logger: false }));
	await app.init();
	return { app, repositorio };
}
