import { SignJWT } from "jose";
import type { EmissorToken } from "../application/emissor-token";
import type { Usuario } from "../domain/usuario";
import type { ChavesJwt } from "./chaves";
import { AUDIENCIA_JWT, type ConfigJwt } from "./config-jwt";

/** JWT RS256 com as claims do contrato §7: iss, aud, sub, email, nome, iat, exp (+1 h). */
export class EmissorTokenJose implements EmissorToken {
	readonly expiraEmSegundos = 3600;

	constructor(
		private readonly chaves: ChavesJwt,
		private readonly config: ConfigJwt,
	) {}

	emitir(usuario: Usuario): Promise<string> {
		const agora = Math.floor(Date.now() / 1000);
		return new SignJWT({ email: usuario.email, nome: usuario.nome })
			.setProtectedHeader({ alg: "RS256", kid: this.chaves.jwkPublico.kid, typ: "JWT" })
			.setIssuer(this.config.issuer)
			.setAudience(AUDIENCIA_JWT)
			.setSubject(usuario.id)
			.setIssuedAt(agora)
			.setExpirationTime(agora + this.expiraEmSegundos)
			.sign(this.chaves.privada);
	}
}
