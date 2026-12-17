import { generateKeyPairSync } from "node:crypto";
import { pemDeTeste } from "../../../../test/helpers/chaves";
import { carregarChaves } from "./chaves";

describe("carregarChaves", () => {
	it("deriva o JWK público com kid, use sig e alg RS256", () => {
		const { jwkPublico, privada } = carregarChaves(pemDeTeste());

		expect(jwkPublico).toMatchObject({ kty: "RSA", use: "sig", alg: "RS256", e: "AQAB" });
		expect(jwkPublico.kid).toMatch(/^[A-Za-z0-9_-]{16}$/);
		expect(privada.type).toBe("private");
	});

	it("o JWK público não tem a parte privada (d, p, q, dp, dq, qi)", () => {
		const { jwkPublico } = carregarChaves(pemDeTeste());

		for (const campo of ["d", "p", "q", "dp", "dq", "qi"]) expect(jwkPublico).not.toHaveProperty(campo);
	});

	it("o kid é estável para a mesma chave e muda com outra chave", () => {
		const outra = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" }).toString();

		expect(carregarChaves(pemDeTeste()).jwkPublico.kid).toBe(carregarChaves(pemDeTeste()).jwkPublico.kid);
		expect(carregarChaves(outra).jwkPublico.kid).not.toBe(carregarChaves(pemDeTeste()).jwkPublico.kid);
	});

	it.each([
		["lixo", "lixo"],
		["vazia", ""],
		["ausente", undefined],
		[
			"chave pública",
			generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" }).toString(),
		],
		["chave EC", generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" }).toString()],
		[
			"RSA de 1024 bits",
			generateKeyPairSync("rsa", { modulusLength: 1024 }).privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
		],
	])("chave %s → lança JWT_PRIVATE_KEY ausente ou inválida", (_caso, pem) => {
		expect(() => carregarChaves(pem)).toThrow("JWT_PRIVATE_KEY ausente ou inválida");
	});
});
