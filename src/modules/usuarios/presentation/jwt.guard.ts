import { CanActivate, createParamDecorator, ExecutionContext, Inject, Injectable } from "@nestjs/common";
import { jwtVerify, type JWTVerifyGetKey } from "jose";
import { ErroDominio } from "../../../common/errors/erro-dominio";
import { AUDIENCIA_JWT, CONFIG_JWT, type ConfigJwt } from "../infrastructure/config-jwt";

/** Resolve a chave de verificação: JWKS local no auth (`createLocalJWKSet`), remoto nos outros (`createRemoteJWKSet(JWKS_URL)`). */
export const CHAVE_VERIFICACAO_JWT = Symbol("ChaveVerificacaoJwt");

export type UsuarioAutenticado = { id: string; email: string; nome: string };
export type RequisicaoAutenticada = { headers: Record<string, string | string[] | undefined>; usuario?: UsuarioAutenticado };

const TOLERANCIA_RELOGIO_SEGUNDOS = 30;
const naoAutenticado = () => new ErroDominio("NAO_AUTENTICADO", "Token ausente ou inválido", 401);

/** Exige `Authorization: Bearer <JWT RS256>` com iss, aud e exp do contrato §7 e põe o usuário em `req.usuario`. */
@Injectable()
export class JwtGuard implements CanActivate {
	constructor(
		@Inject(CHAVE_VERIFICACAO_JWT) private readonly chave: JWTVerifyGetKey,
		@Inject(CONFIG_JWT) private readonly config: ConfigJwt,
	) {}

	async canActivate(contexto: ExecutionContext): Promise<boolean> {
		const req = contexto.switchToHttp().getRequest<RequisicaoAutenticada>();
		const [esquema, token] = String(req.headers.authorization ?? "").split(" ");
		if (esquema !== "Bearer" || !token) throw naoAutenticado();
		try {
			const { payload } = await jwtVerify(token, this.chave, {
				issuer: this.config.issuer,
				audience: AUDIENCIA_JWT,
				algorithms: ["RS256"],
				clockTolerance: TOLERANCIA_RELOGIO_SEGUNDOS,
				requiredClaims: ["sub", "exp"],
			});
			req.usuario = { id: payload.sub!, email: String(payload.email), nome: String(payload.nome) };
			return true;
		} catch {
			throw naoAutenticado();
		}
	}
}

/** Usuário do token validado pelo JwtGuard. */
export const UsuarioAtual = createParamDecorator(
	(_dado: unknown, contexto: ExecutionContext): UsuarioAutenticado =>
		contexto.switchToHttp().getRequest<RequisicaoAutenticada>().usuario!,
);
