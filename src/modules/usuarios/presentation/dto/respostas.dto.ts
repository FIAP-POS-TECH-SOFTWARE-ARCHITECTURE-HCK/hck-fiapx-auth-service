import { ApiProperty } from "@nestjs/swagger";
import type { TokenAcesso } from "../../application/autenticar-usuario.use-case";
import type { UsuarioCadastrado } from "../../application/cadastrar-usuario.use-case";
import type { PerfilUsuario } from "../../application/consultar-usuario.use-case";

// Classes só para a documentação OpenAPI. Cada uma implementa o tipo que a rota devolve, então um campo
// removido ou renomeado no tipo quebra a compilação aqui.

export class UsuarioCadastradoResposta implements UsuarioCadastrado {
	@ApiProperty({ format: "uuid" })
	id!: string;

	@ApiProperty({ example: "Maria Silva" })
	nome!: string;

	@ApiProperty({ example: "maria@exemplo.com" })
	email!: string;
}

export class TokenAcessoResposta implements TokenAcesso {
	@ApiProperty({ description: "JWT RS256" })
	accessToken!: string;

	@ApiProperty({ enum: ["Bearer"] })
	tokenType!: "Bearer";

	@ApiProperty({ example: 3600, description: "Validade em segundos" })
	expiresIn!: number;
}

export class PerfilUsuarioResposta implements PerfilUsuario {
	@ApiProperty({ format: "uuid" })
	id!: string;

	@ApiProperty({ example: "Maria Silva" })
	nome!: string;

	@ApiProperty({ example: "maria@exemplo.com" })
	email!: string;

	@ApiProperty({ type: String, format: "date-time" })
	criadoEm!: Date;
}

export class JwkResposta {
	@ApiProperty({ enum: ["RSA"] })
	kty!: string;

	@ApiProperty({ description: "Módulo da chave (base64url)" })
	n!: string;

	@ApiProperty({ example: "AQAB" })
	e!: string;

	@ApiProperty({ description: "Os 16 primeiros caracteres do SHA-256 do JWK público" })
	kid!: string;

	@ApiProperty({ enum: ["sig"] })
	use!: string;

	@ApiProperty({ enum: ["RS256"] })
	alg!: string;
}

export class JwksResposta {
	@ApiProperty({ type: [JwkResposta] })
	keys!: JwkResposta[];
}

export class OpenidConfigurationResposta {
	@ApiProperty({ example: "https://<id>.execute-api.us-east-1.amazonaws.com/api/auth" })
	issuer!: string;

	@ApiProperty({ example: "https://<id>.execute-api.us-east-1.amazonaws.com/api/auth/.well-known/jwks.json" })
	jwks_uri!: string;
}
