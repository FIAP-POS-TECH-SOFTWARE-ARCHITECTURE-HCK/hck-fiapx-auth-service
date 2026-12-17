import type { ExecutionContext } from "@nestjs/common";
import { createLocalJWKSet, SignJWT } from "jose";
import { generateKeyPairSync } from "node:crypto";
import { ISSUER_TESTE, pemDeTeste } from "../../../../test/helpers/chaves";
import { ErroDominio } from "../../../common/errors/erro-dominio";
import { carregarChaves } from "../infrastructure/chaves";
import { JwtGuard, type RequisicaoAutenticada } from "./jwt.guard";

const chaves = carregarChaves(pemDeTeste());
const guard = new JwtGuard(createLocalJWKSet({ keys: [chaves.jwkPublico] }), { issuer: ISSUER_TESTE });
const SUB = "3f6c2a1e-8b4d-4c7a-9e2f-1a2b3c4d5e6f";

type Ajustes = { issuer?: string; audience?: string; exp?: number; privada?: Parameters<SignJWT["sign"]>[0]; sub?: string | null };

function token(ajustes: Ajustes = {}): Promise<string> {
	const agora = Math.floor(Date.now() / 1000);
	const jwt = new SignJWT({ email: "maria@exemplo.com", nome: "Maria" })
		.setProtectedHeader({ alg: "RS256", kid: chaves.jwkPublico.kid })
		.setIssuer(ajustes.issuer ?? ISSUER_TESTE)
		.setAudience(ajustes.audience ?? "fiapx-api")
		.setIssuedAt(agora - 10)
		.setExpirationTime(ajustes.exp ?? agora + 3600);
	if (ajustes.sub !== null) jwt.setSubject(ajustes.sub ?? SUB);
	return jwt.sign(ajustes.privada ?? chaves.privada);
}

function contexto(authorization?: string): { ctx: ExecutionContext; req: RequisicaoAutenticada } {
	const req = { headers: authorization ? { authorization } : {} } as RequisicaoAutenticada;
	const ctx = { switchToHttp: () => ({ getRequest: () => req }) } as unknown as ExecutionContext;
	return { ctx, req };
}

async function erroDe(authorization?: string): Promise<unknown> {
	return guard.canActivate(contexto(authorization).ctx).then(
		() => undefined,
		(erro: unknown) => erro,
	);
}

describe("JwtGuard", () => {
	it("token válido → libera e põe o usuário na requisição", async () => {
		const { ctx, req } = contexto(`Bearer ${await token()}`);

		await expect(guard.canActivate(ctx)).resolves.toBe(true);
		expect(req.usuario).toEqual({ id: SUB, email: "maria@exemplo.com", nome: "Maria" });
	});

	it("aceita token vencido há menos de 30 s (tolerância de relógio)", async () => {
		const { ctx } = contexto(`Bearer ${await token({ exp: Math.floor(Date.now() / 1000) - 20 })}`);

		await expect(guard.canActivate(ctx)).resolves.toBe(true);
	});

	it.each<[string, () => Promise<string | undefined>]>([
		["sem cabeçalho", async () => undefined],
		["esquema Basic", async () => "Basic abc"],
		["token lixo", async () => "Bearer lixo"],
		["issuer errado", async () => `Bearer ${await token({ issuer: "http://outro" })}`],
		["audience errada", async () => `Bearer ${await token({ audience: "outra-api" })}`],
		["vencido há mais de 30 s", async () => `Bearer ${await token({ exp: Math.floor(Date.now() / 1000) - 60 })}`],
		[
			"assinado por outra chave",
			async () => `Bearer ${await token({ privada: generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey })}`,
		],
		["sem sub", async () => `Bearer ${await token({ sub: null })}`],
	])("%s → 401 NAO_AUTENTICADO", async (_caso, cabecalho) => {
		const erro = await erroDe(await cabecalho());

		expect(erro).toBeInstanceOf(ErroDominio);
		expect(erro).toMatchObject({ codigo: "NAO_AUTENTICADO", statusCode: 401 });
	});
});
