import { Controller, Get, Inject } from "@nestjs/common";
import { CHAVES_JWT, type ChavesJwt, type JwkPublico } from "../infrastructure/chaves";
import { CONFIG_JWT, type ConfigJwt } from "../infrastructure/config-jwt";

/** Descoberta pública da chave de assinatura (JWT authorizer do gateway e validação nos serviços). */
@Controller("auth/.well-known")
export class WellKnownController {
	constructor(
		@Inject(CHAVES_JWT) private readonly chaves: ChavesJwt,
		@Inject(CONFIG_JWT) private readonly config: ConfigJwt,
	) {}

	@Get("jwks.json")
	jwks(): { keys: JwkPublico[] } {
		return { keys: [this.chaves.jwkPublico] };
	}

	@Get("openid-configuration")
	openidConfiguration(): { issuer: string; jwks_uri: string } {
		return { issuer: this.config.issuer, jwks_uri: `${this.config.issuer}/.well-known/jwks.json` };
	}
}
