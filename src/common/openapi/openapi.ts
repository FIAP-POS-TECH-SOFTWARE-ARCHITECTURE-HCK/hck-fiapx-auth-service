import type { INestApplication } from "@nestjs/common";
import { ApiProperty, DocumentBuilder, SwaggerModule, type OpenAPIObject } from "@nestjs/swagger";
import type { CorpoErro } from "../errors/filtro-erros";

export const CAMINHO_DOCS = "api/auth/docs";

/** Formato de erro comum, documentado nas respostas de erro de cada rota. */
export class ErroResposta implements CorpoErro {
	@ApiProperty({ example: 401 })
	statusCode!: number;

	@ApiProperty({ example: "CREDENCIAIS_INVALIDAS" })
	codigo!: string;

	@ApiProperty({ example: "E-mail ou senha inválidos" })
	mensagem!: string;

	@ApiProperty({ example: "5f0c9a52-3b1e-4c5d-9d7a-2f1e8b6c4a10" })
	correlacaoId!: string;
}

/** Documento OpenAPI gerado dos controllers e decorators (também exportado em docs/openapi.json). */
export function criarDocumentoOpenApi(app: INestApplication): OpenAPIObject {
	const config = new DocumentBuilder()
		.setTitle("FIAP X — auth-service")
		.setDescription(
			"Cadastro, login e emissão do JWT RS256 usado nas rotas de /api/videos. O `accessToken` do login vai no cabeçalho " +
				"`Authorization: Bearer <token>`; a chave pública fica em /api/auth/.well-known/jwks.json.",
		)
		.setVersion("1")
		.addBearerAuth({ type: "http", scheme: "bearer", bearerFormat: "JWT", description: "accessToken de POST /api/auth/login" })
		.build();
	return SwaggerModule.createDocument(app, config);
}

/** Swagger UI em /api/auth/docs (JSON em /api/auth/docs/json), só com SWAGGER_HABILITADO=true: local e homolog. */
export function configurarSwagger(app: INestApplication, habilitado = process.env.SWAGGER_HABILITADO === "true"): void {
	if (!habilitado) return;
	SwaggerModule.setup(CAMINHO_DOCS, app, () => criarDocumentoOpenApi(app), { jsonDocumentUrl: `${CAMINHO_DOCS}/json` });
}
