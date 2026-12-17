import { INestApplication } from "@nestjs/common";
import { createLocalJWKSet, jwtVerify, type JSONWebKeySet } from "jose";
import request from "supertest";
import { criarAppAuth } from "../../../../test/helpers/app-auth";
import { ISSUER_TESTE } from "../../../../test/helpers/chaves";

describe("Login, JWKS e openid-configuration (HTTP)", () => {
	let app: INestApplication;

	beforeEach(async () => {
		({ app } = await criarAppAuth());
		await request(app.getHttpServer())
			.post("/api/auth/cadastro")
			.send({ nome: "Maria Silva", email: " Maria@Exemplo.com ", senha: "segredo123" })
			.expect(201);
	});

	afterEach(async () => {
		await app.close();
	});

	const login = (email: string, senha: string, xff?: string) => {
		const req = request(app.getHttpServer()).post("/api/auth/login");
		if (xff) req.set("X-Forwarded-For", xff);
		return req.send({ email, senha });
	};

	it("login certo → token que valida no JWKS do próprio serviço, com iss/aud/sub/email/nome", async () => {
		const resposta = await login("maria@exemplo.com", "segredo123");
		const jwks = (await request(app.getHttpServer()).get("/api/auth/.well-known/jwks.json")).body as JSONWebKeySet;

		expect(resposta.status).toBe(200);
		expect(resposta.body).toEqual({ accessToken: expect.any(String), tokenType: "Bearer", expiresIn: 3600 });
		const { payload } = await jwtVerify(resposta.body.accessToken, createLocalJWKSet(jwks), {
			issuer: ISSUER_TESTE,
			audience: "fiapx-api",
		});
		expect(payload).toMatchObject({ sub: expect.any(String), email: "maria@exemplo.com", nome: "Maria Silva" });
	});

	it("senha errada e e-mail inexistente → o mesmo 401 CREDENCIAIS_INVALIDAS", async () => {
		const senhaErrada = await login("maria@exemplo.com", "errada1234", "198.51.100.1");
		const inexistente = await login("ninguem@exemplo.com", "segredo123", "198.51.100.2");

		for (const resposta of [senhaErrada, inexistente]) {
			expect(resposta.status).toBe(401);
			expect(resposta.body).toMatchObject({ statusCode: 401, codigo: "CREDENCIAIS_INVALIDAS", mensagem: "E-mail ou senha inválidos" });
		}
	});

	it("6ª tentativa no minuto para o mesmo ip + e-mail → 429 MUITAS_TENTATIVAS, mesmo com a senha certa", async () => {
		for (let i = 0; i < 5; i++)
			expect((await login(i % 2 ? " MARIA@exemplo.com" : "maria@exemplo.com", "errada1234")).status).toBe(401);

		const sexta = await login("maria@exemplo.com", "segredo123");

		expect(sexta.status).toBe(429);
		expect(sexta.body).toMatchObject({ statusCode: 429, codigo: "MUITAS_TENTATIVAS" });
	});

	it("X-Forwarded-For diferentes com o mesmo e-mail contam separado", async () => {
		for (let i = 0; i < 5; i++) await login("maria@exemplo.com", "errada1234", "198.51.100.10");

		expect((await login("maria@exemplo.com", "errada1234", "198.51.100.10")).status).toBe(429);
		expect((await login("maria@exemplo.com", "segredo123", "198.51.100.11")).status).toBe(200);
	});

	it("o limite não vale para o cadastro", async () => {
		for (let i = 0; i < 7; i++) {
			const resposta = await request(app.getHttpServer())
				.post("/api/auth/cadastro")
				.send({ nome: "Maria Silva", email: `m${i}@exemplo.com`, senha: "segredo123" });
			expect(resposta.status).toBe(201);
		}
	});

	it("JWKS público só com a parte pública da chave", async () => {
		const resposta = await request(app.getHttpServer()).get("/api/auth/.well-known/jwks.json");

		expect(resposta.status).toBe(200);
		expect(resposta.body.keys).toHaveLength(1);
		expect(resposta.body.keys[0]).toMatchObject({ kty: "RSA", use: "sig", alg: "RS256", kid: expect.any(String) });
		for (const campo of ["d", "p", "q", "dp", "dq", "qi"]) expect(resposta.body.keys[0]).not.toHaveProperty(campo);
	});

	it("openid-configuration com issuer e jwks_uri", async () => {
		const resposta = await request(app.getHttpServer()).get("/api/auth/.well-known/openid-configuration");

		expect(resposta.status).toBe(200);
		expect(resposta.body).toEqual({ issuer: ISSUER_TESTE, jwks_uri: `${ISSUER_TESTE}/.well-known/jwks.json` });
	});
});
