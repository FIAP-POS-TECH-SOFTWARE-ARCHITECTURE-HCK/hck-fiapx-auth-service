import { Controller, Get, Inject } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CHAVES_JWT, type ChavesJwt, type JwkPublico } from "../infrastructure/chaves";
import { CONFIG_JWT, type ConfigJwt } from "../infrastructure/config-jwt";
import { JwksResposta, OpenidConfigurationResposta } from "./dto/respostas.dto";

/** Descoberta pública da chave de assinatura (JWT authorizer do gateway e validação nos serviços). */
@ApiTags("auth")
@Controller("auth/.well-known")
export class WellKnownController {
	constructor(
		@Inject(CHAVES_JWT) private readonly chaves: ChavesJwt,
		@Inject(CONFIG_JWT) private readonly config: ConfigJwt,
	) {}

	@Get("jwks.json")
	@ApiOperation({ summary: "Chave pública de verificação do JWT (JWKS)" })
	@ApiOkResponse({ type: JwksResposta })
	jwks(): { keys: JwkPublico[] } {
		return { keys: [this.chaves.jwkPublico] };
	}

	@Get("openid-configuration")
	@ApiOperation({ summary: "Issuer e endereço do JWKS (usado pelo JWT authorizer do gateway)" })
	@ApiOkResponse({ type: OpenidConfigurationResposta })
	openidConfiguration(): { issuer: string; jwks_uri: string } {
		return { issuer: this.config.issuer, jwks_uri: `${this.config.issuer}/.well-known/jwks.json` };
	}
}
